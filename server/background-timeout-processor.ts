/**
 * Background Timeout Processor
 * Persistent system to handle analysis timeouts that survives server restarts
 */
import { storage } from "./storage";
import { sendEmail, sendAdminAnalysisFailureEmail } from "./services/email";
import { WebSocketService } from "./websocket-service";
import { ConsecutiveTimeoutMonitor } from "./consecutive-timeout-monitor";
import fetch from "node-fetch";

const DEFAULT_TIMEOUT_MINUTES = 18; // Default 18-minute timeout for 100 reviews
const EXTENDED_TIMEOUT_MINUTES = 35; // Extended 35-minute timeout for 500 reviews (40min effective with pending buffer)
const CHECK_INTERVAL_MINUTES = 1; // Check every minute

class BackgroundTimeoutProcessor {
  private intervalId: NodeJS.Timeout | null = null;
  private isRunning = false;

  start() {
    if (this.isRunning) {
      console.log("Background timeout processor already running");
      return;
    }

    console.log(`Starting aggressive background processor (checks every ${CHECK_INTERVAL_MINUTES} minute)`);
    this.isRunning = true;

    // Don't run immediately on start to avoid startup connection issues
    // Wait 30 seconds before first check to allow database connections to stabilize
    setTimeout(() => {
      this.checkTimeouts();
    }, 30000);

    // Then run every minute for aggressive checking
    this.intervalId = setInterval(() => {
      this.checkTimeouts();
    }, CHECK_INTERVAL_MINUTES * 60 * 1000);
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isRunning = false;
    console.log("Background timeout processor stopped");
  }

  private async checkTimeouts() {
    try {
      console.log("🔍 Checking for timed-out analyses and active completions...");
      
      // Check for consecutive timeouts and handle auto-blocking
      const timeoutMonitor = ConsecutiveTimeoutMonitor.getInstance();
      await timeoutMonitor.checkAndHandleConsecutiveTimeouts();
      
      // Get all processing AND pending analyses (to catch stuck ones)
      const processingAnalyses = await storage.getProcessingAnalyses();
      const pendingAnalyses = await storage.getPendingAnalyses();
      const allAnalysesToCheck = [...processingAnalyses, ...pendingAnalyses];
      const timedOutAnalyses = [];
      const completionCheckAnalyses = [];
      
      for (const analysis of allAnalysesToCheck) {
        // Use processingStartedAt for processing analyses, createdAt for pending ones
        const startTime = analysis.status === 'pending' 
          ? (analysis.createdAt ? new Date(analysis.createdAt) : null)
          : (analysis.processingStartedAt ? new Date(analysis.processingStartedAt) : 
             (analysis.createdAt ? new Date(analysis.createdAt) : null));
        if (!startTime) continue;
        
        const actualMinutesWaiting = (Date.now() - startTime.getTime()) / (60 * 1000);
        const retryCount = analysis.retryCount || 0;
        
        // Determine timeout based on reviewAmount (stored in results)
        const reviewAmount = (analysis.results as any)?.reviewAmount || 100;
        const timeoutMinutes = reviewAmount === 500 ? EXTENDED_TIMEOUT_MINUTES : DEFAULT_TIMEOUT_MINUTES;
        
        // For pending analyses, add a grace period before timing out (5 minutes to start processing)
        const effectiveTimeout = analysis.status === 'pending' ? timeoutMinutes + 5 : timeoutMinutes;
        
        console.log(`Analysis ${analysis.id} (${analysis.status}): ${Math.round(actualMinutesWaiting * 10) / 10}min waiting (retry: ${retryCount}, timeout: ${effectiveTimeout}min for ${reviewAmount} reviews)`);
        
        // Check for timeout - both pending and processing analyses
        if (actualMinutesWaiting > effectiveTimeout) {
          console.log(`❌ Analysis ${analysis.id} will be marked as timeout - ${analysis.status} for ${Math.round(actualMinutesWaiting * 10) / 10} minutes (timeout: ${effectiveTimeout}min for ${reviewAmount} reviews)`);
          timedOutAnalyses.push({ ...analysis, timeoutMinutes: effectiveTimeout, actualMinutesProcessing: actualMinutesWaiting });
        }
        // Check for active completion (3+ minutes) - only for processing analyses
        else if (actualMinutesWaiting > 3 && analysis.status === 'processing') {
          console.log(`🔍 Analysis ${analysis.id} ready for active completion check after ${Math.round(actualMinutesWaiting * 10) / 10} minutes`);
          completionCheckAnalyses.push({ ...analysis, actualMinutesProcessing: actualMinutesWaiting });
        }
      }

      // Process active completion checks first (fastest resolution)
      if (completionCheckAnalyses.length > 0) {
        console.log(`🔍 Found ${completionCheckAnalyses.length} analyses ready for completion checking`);
        await this.processCompletionChecks(completionCheckAnalyses);
      }
      
      if (timedOutAnalyses.length === 0) {
        console.log("✅ No timed-out analyses found");
        return;
      }

      console.log(`⚠️ Found ${timedOutAnalyses.length} analyses ready for timeout processing`);

      for (const analysis of timedOutAnalyses) {
        try {
          const reviewAmount = (analysis.results as any)?.reviewAmount || 100;
          const retryCount = analysis.retryCount || 0;
          
          // For 500-review analyses, restart up to 2 times instead of failing
          if (reviewAmount === 500 && retryCount < 2) {
            console.log(`🔄 Restarting 500-review analysis ${analysis.id} (restart ${retryCount + 1}/2)`);
            
            // Restart the analysis by sending a new webhook
            await this.restartAnalysis(analysis);
            
            // Notify frontend via WebSocket about restart
            WebSocketService.broadcastAnalysisUpdate(analysis.userId, {
              analysisId: analysis.id,
              status: 'restarting',
              asin: analysis.asin,
              message: `Analysis is taking longer than expected. Automatically restarting (attempt ${retryCount + 2}/3)...`,
              retryCount: retryCount + 1
            });
            
            console.log(`✅ Analysis ${analysis.id} restarted successfully`);
            continue;
          }
          
          console.log(`🚨 Timing out analysis ${analysis.id} (webhook: ${analysis.webhookId || 'none'})`);
          
          // Get user to check Conversion Club status
          const user = await storage.getUser(analysis.userId);
          if (!user) {
            console.error(`User not found for analysis ${analysis.id}`);
            continue;
          }

          const isAiClub = user.isAiClubMember || false;
          const shouldRefund = !isAiClub;

          // Refund tokens based on review amount
          const tokensToRefund = reviewAmount === 500 ? 5 : 1;
          if (shouldRefund) {
            await storage.updateUserTokens(user.id, (user.tokens || 0) + tokensToRefund);
            console.log(`💰 Refunded ${tokensToRefund} token(s) to user ${user.email}`);
          }

          // Mark analysis as timeout (not failed) so retry button appears
          const timeoutMessage = reviewAmount === 500 && retryCount >= 2 
            ? `Analysis failed after ${analysis.timeoutMinutes} minutes and 2 automatic restarts${shouldRefund ? ` - ${tokensToRefund} tokens refunded` : ''}. The product may have insufficient reviews or there may be a temporary issue with data collection.`
            : `Analysis timed out after ${analysis.timeoutMinutes} minutes${shouldRefund ? ` - ${tokensToRefund} token(s) refunded` : ''}. This is usually due to insufficient active customer reviews (need 100+ reviews, not just ratings) or incorrect marketplace selection. Please verify the product has active written reviews and try again.`;
          
          await storage.updateAnalysisStatus(
            analysis.id, 
            "timeout", 
            null, 
            timeoutMessage
          );

          // Notify frontend via WebSocket about timeout
          WebSocketService.broadcastAnalysisUpdate(analysis.userId, {
            analysisId: analysis.id,
            status: 'timeout',
            asin: analysis.asin,
            errorMessage: timeoutMessage
          });

          sendAdminAnalysisFailureEmail({
            analysisId: analysis.id, asin: analysis.asin, marketplace: analysis.marketplace,
            userEmail: user.email || undefined, userName: user.firstName || undefined,
            status: 'timeout', errorMessage: timeoutMessage,
            reviewAmount: reviewAmount
          }).catch(err => console.error('Admin failure email error:', err));

          console.log(`✅ Analysis ${analysis.id} timed out and cleaned up`);

        } catch (error) {
          console.error(`Error timing out analysis ${analysis.id}:`, error);
        }
      }

    } catch (error) {
      console.error("Error in background timeout processor:", error);
      // Don't crash the app on database connection errors
      // The processor will retry on the next interval
    }
  }

  private async processCompletionChecks(completionAnalyses: any[]) {
    try {
      for (const analysis of completionAnalyses) {
        try {
          console.log(`🔍 Checking N8N completion status for analysis ${analysis.id} (webhook: ${analysis.webhookId})`);
          
          if (!analysis.webhookId) {
            console.log(`⚠️ Analysis ${analysis.id} has no webhook ID, skipping completion check`);
            continue;
          }

          // Check N8N execution status directly
          const completionResult = await this.checkN8NExecution(analysis.webhookId);
          
          if (completionResult.status === 'completed') {
            console.log(`✅ N8N execution ${analysis.webhookId} completed! Retrieving data for analysis ${analysis.id}`);
            
            // Try to retrieve the completed data from N8N
            const dataResult = await this.retrieveN8NData(analysis.webhookId, analysis.asin);
            
            if (dataResult.success && dataResult.data) {
              console.log(`🎉 Successfully retrieved completion data for analysis ${analysis.id} (${dataResult.dataSize} characters)`);
              
              // Update analysis with completed data
              await storage.updateAnalysisStatus(
                analysis.id,
                "completed",
                JSON.stringify(dataResult.data),
                ""
              );
              
              // Completion emails disabled - users only receive analysis started emails
              
              console.log(`✨ Analysis ${analysis.id} completed via active monitoring instead of waiting for webhook!`);
            } else {
              console.log(`⚠️ N8N execution completed but data retrieval failed for analysis ${analysis.id}: ${dataResult.error}`);
            }
            
          } else if (completionResult.status === 'failed') {
            console.log(`❌ N8N execution ${analysis.webhookId} failed, will handle via normal timeout process`);
          } else {
            console.log(`⏳ N8N execution ${analysis.webhookId} still processing (${completionResult.status})`);
          }
          
        } catch (error) {
          console.error(`❌ Error checking completion for analysis ${analysis.id}:`, error);
        }
      }
    } catch (error) {
      console.error("Error in completion check processor:", error);
    }
  }

  private async checkN8NExecution(webhookId: string): Promise<{status: string, executionId?: string}> {
    try {
      // Try to check execution status via N8N API or webhook query
      // This is a placeholder - would need actual N8N API integration
      const n8nApiUrl = `https://keplo.app.n8n.cloud/api/v1/executions?filter={"id":"${webhookId}"}`;
      
      const response = await fetch(n8nApiUrl, {
        method: 'GET',
        headers: {
          'X-N8N-API-KEY': process.env.N8N_API_KEY || '',
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.data && data.data.length > 0) {
          const execution = data.data[0];
          return {
            status: execution.finished ? (execution.success ? 'completed' : 'failed') : 'running',
            executionId: execution.id
          };
        }
      }
      
      return { status: 'unknown' };
    } catch (error) {
      console.error('Error checking N8N execution:', error);
      return { status: 'error' };
    }
  }

  private async retrieveN8NData(webhookId: string, asin: string): Promise<{success: boolean, data?: any, error?: string, dataSize?: number}> {
    try {
      // Try to retrieve the completed data from N8N
      // This would use the N8N API to get execution results
      const n8nDataUrl = `https://keplo.app.n8n.cloud/api/v1/executions/${webhookId}/data`;
      
      const response = await fetch(n8nDataUrl, {
        method: 'GET',
        headers: {
          'X-N8N-API-KEY': process.env.N8N_API_KEY || '',
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const executionData = await response.json();
        
        // Extract the analysis data from the execution result
        if (executionData.data && executionData.data.resultData) {
          const analysisData = executionData.data.resultData.runData;
          const dataString = JSON.stringify(analysisData);
          
          return {
            success: true,
            data: analysisData,
            dataSize: dataString.length
          };
        }
      }
      
      return {
        success: false,
        error: `Failed to retrieve data: ${response.status} ${response.statusText}`
      };
      
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // Completion email method removed - users only receive analysis started emails

  private async restartAnalysis(analysis: any): Promise<void> {
    try {
      // Increment retry count
      const newRetryCount = (analysis.retryCount || 0) + 1;
      
      // Update the analysis with new retry count and reset processing_started_at
      await storage.updateAnalysis(analysis.id, {
        retryCount: newRetryCount,
        processingStartedAt: new Date()
      });
      
      // Send new webhook to N8N to restart the analysis
      const webhookUrl = `https://keplo.app.n8n.cloud/webhook-test/58c64a38-6971-4cdb-ad67-12bdfef0743b?asin=${analysis.asin}&marketplace=${analysis.marketplace}&userId=${analysis.userId}&analysisId=${analysis.id}&reviewAmount=500`;
      
      const response = await fetch(webhookUrl, {
        method: 'GET',
        headers: {
          'User-Agent': 'Keplo-Analysis-Restart/1.0'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        
        // Update with new webhook ID if provided
        if (data.webhookId) {
          await storage.updateAnalysisWebhookId(analysis.id, data.webhookId);
        }
        
        console.log(`✅ Successfully restarted analysis ${analysis.id} with new webhook`);
      } else {
        throw new Error(`Failed to restart analysis: ${response.status}`);
      }
      
    } catch (error) {
      console.error(`❌ Error restarting analysis ${analysis.id}:`, error);
      throw error;
    }
  }

}

// Export singleton instance
export const backgroundTimeoutProcessor = new BackgroundTimeoutProcessor();