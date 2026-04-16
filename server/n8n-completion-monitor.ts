/**
 * N8N Completion Monitor
 * Robust automated system to detect N8N completion and handle webhook failures
 */

import { storage } from "./storage";
import { sendAdminAnalysisFailureEmail } from "./services/email";
import { SequentialAnalysisProcessor } from "./sequential-analysis-processor";

interface N8NCheckResult {
  analysisId: number;
  asin: string;
  status: 'completed' | 'failed' | 'still_processing';
  dataSize?: number;
  executionId?: string;
  completedAt?: Date;
}

interface MonitorStats {
  checked: number;
  completed: number;
  failed: number;
  synced: number;
  errors: number;
}

export class N8NCompletionMonitor {
  private isRunning = false;
  private stats: MonitorStats = {
    checked: 0,
    completed: 0,
    failed: 0,
    synced: 0,
    errors: 0
  };

  /**
   * Start continuous monitoring of processing analyses
   */
  async startMonitoring(): Promise<void> {
    if (this.isRunning) {
      console.log("🔍 N8N Monitor already running");
      return;
    }

    this.isRunning = true;
    console.log("🚀 Starting N8N Completion Monitor");

    // Run checks every 2 minutes
    const interval = setInterval(async () => {
      if (!this.isRunning) {
        clearInterval(interval);
        return;
      }

      try {
        await this.checkProcessingAnalyses();
      } catch (error) {
        console.error("❌ N8N Monitor error:", error);
        this.stats.errors++;
      }
    }, 2 * 60 * 1000); // 2 minutes
  }

  /**
   * Stop monitoring
   */
  stopMonitoring(): void {
    this.isRunning = false;
    console.log("⏹️ N8N Completion Monitor stopped");
  }

  /**
   * Check all processing analyses for completion
   */
  async checkProcessingAnalyses(): Promise<void> {
    console.log("🔍 N8N Monitor: Checking processing analyses...");

    // Get all processing analyses older than 3 minutes
    const processingAnalyses = await this.getStuckProcessingAnalyses();
    
    if (processingAnalyses.length === 0) {
      console.log("✅ N8N Monitor: No stuck processing analyses found");
      return;
    }

    console.log(`🔍 N8N Monitor: Found ${processingAnalyses.length} potentially stuck analyses`);

    for (const analysis of processingAnalyses) {
      this.stats.checked++;
      
      try {
        const result = await this.checkN8NCompletion(analysis);
        await this.handleCheckResult(result);
      } catch (error) {
        console.error(`❌ N8N Monitor: Error checking analysis ${analysis.id}:`, error);
        this.stats.errors++;
        
        // If analysis has been stuck for more than 10 minutes, mark it as failed
        const stuckTime = new Date().getTime() - new Date(analysis.processing_started_at).getTime();
        if (stuckTime > 10 * 60 * 1000) { // 10 minutes
          try {
            await this.markAnalysisAsFailed(analysis.id, 'Stuck in processing for over 10 minutes');
          } catch (markError) {
            console.error(`❌ N8N Monitor: Error marking analysis ${analysis.id} as failed:`, markError);
          }
        }
      }
    }

    this.logStats();
  }

  /**
   * Mark an analysis as failed
   */
  private async markAnalysisAsFailed(analysisId: number, reason: string): Promise<void> {
    try {
      const query = `
        UPDATE analyses 
        SET status = 'failed', 
            error_message = $1,
            completed_at = NOW()
        WHERE id = $2
      `;
      
      await storage.query(query, [reason, analysisId]);
      console.log(`✅ N8N Monitor: Marked analysis ${analysisId} as failed: ${reason}`);
    } catch (error) {
      console.error(`❌ N8N Monitor: Error marking analysis ${analysisId} as failed:`, error);
      throw error;
    }
  }

  /**
   * Get processing analyses that might be stuck
   */
  private async getStuckProcessingAnalyses(): Promise<any[]> {
    try {
      // Get analyses that have been processing for more than 3 minutes
      const query = `
        SELECT id, asin, marketplace, user_id, processing_started_at, webhook_id, n8n_execution_id
        FROM analyses 
        WHERE status = 'processing' 
        AND processing_started_at IS NOT NULL
        AND processing_started_at < NOW() - INTERVAL '3 minutes'
        ORDER BY processing_started_at ASC
      `;

      const result = await storage.query(query);
      return result || [];
    } catch (error) {
      console.error("❌ N8N Monitor: Error fetching stuck analyses:", error);
      return [];
    }
  }

  /**
   * Check if N8N has completed an analysis using multiple methods
   */
  private async checkN8NCompletion(analysis: any): Promise<N8NCheckResult> {
    console.log(`🔍 N8N Monitor: Checking analysis ${analysis.id} (${analysis.asin})`);

    const result: N8NCheckResult = {
      analysisId: analysis.id,
      asin: analysis.asin,
      status: 'still_processing'
    };

    try {
      // Method 1: Check N8N execution status via API
      if (analysis.n8n_execution_id) {
        const executionStatus = await this.checkN8NExecution(analysis.n8n_execution_id);
        if (executionStatus) {
          result.status = executionStatus.status;
          result.executionId = analysis.n8n_execution_id;
          if (executionStatus.completed_at) {
            result.completedAt = new Date(executionStatus.completed_at);
          }
        }
      }

      // Method 2: Try direct webhook ping to see if N8N responds
      if (result.status === 'still_processing') {
        const webhookStatus = await this.pingN8NWebhook(analysis.webhook_id, analysis.asin);
        if (webhookStatus === 'completed') {
          result.status = 'completed';
        }
      }

      // Method 3: Check if analysis suddenly has data (webhook delivered late)
      const currentAnalysis = await storage.getAnalysis(analysis.id);
      if (currentAnalysis?.results) {
        result.status = 'completed';
        result.dataSize = JSON.stringify(currentAnalysis.results).length;
        console.log(`✅ N8N Monitor: Analysis ${analysis.id} has data (${result.dataSize} chars)`);
      }

    } catch (error) {
      console.error(`❌ N8N Monitor: Error checking N8N completion for ${analysis.id}:`, error);
      result.status = 'failed';
    }

    return result;
  }

  /**
   * Check N8N execution status via API
   */
  private async checkN8NExecution(executionId: string): Promise<any> {
    try {
      // This would require N8N API credentials
      // For now, we'll implement a placeholder that could be enhanced
      console.log(`🔍 N8N Monitor: Would check execution ${executionId} via N8N API`);
      return null;
    } catch (error) {
      console.error(`❌ N8N Monitor: Failed to check execution ${executionId}:`, error);
      return null;
    }
  }

  /**
   * Ping N8N webhook to see if it responds with completion data
   */
  private async pingN8NWebhook(webhookId: string, asin: string): Promise<string> {
    try {
      // Send a status check request to N8N
      const statusPayload = {
        action: 'status_check',
        webhook_id: webhookId,
        asin: asin
      };

      const response = await fetch("https://keplo.app.n8n.cloud/webhook/status-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(statusPayload),
        timeout: 10000 // 10 second timeout
      });

      if (response.ok) {
        const data = await response.json();
        return data.status || 'still_processing';
      }

      return 'still_processing';
    } catch (error) {
      // Webhook ping failed, which is normal if N8N is still processing
      return 'still_processing';
    }
  }

  /**
   * Handle the result of checking N8N completion
   */
  private async handleCheckResult(result: N8NCheckResult): Promise<void> {
    try {
      if (result.status === 'completed') {
        // Analysis completed but webhook failed - sync it
        await this.syncCompletedAnalysis(result);
        this.stats.completed++;
        this.stats.synced++;
        
        console.log(`✅ N8N Monitor: Synced completed analysis ${result.analysisId}`);
        
      } else if (result.status === 'failed') {
        // Mark as failed if N8N actually failed
        await storage.updateAnalysisStatus(result.analysisId, "failed", undefined, "N8N execution failed");
        this.stats.failed++;
        
        const failedAnalysis = await storage.getAnalysis(result.analysisId);
        const failedUser = failedAnalysis ? await storage.getUser(failedAnalysis.userId) : null;
        sendAdminAnalysisFailureEmail({
          analysisId: result.analysisId, asin: result.asin, marketplace: failedAnalysis?.marketplace,
          userEmail: failedUser?.email || undefined, userName: failedUser?.firstName || undefined,
          status: 'failed', errorMessage: 'N8N execution failed',
          reviewAmount: failedAnalysis?.reviewAmount || 100
        }).catch(err => console.error('Admin failure email error:', err));

        console.log(`❌ N8N Monitor: Marked analysis ${result.analysisId} as failed`);
        
      } else {
        // Still processing - check if it's been too long
        const analysis = await storage.getAnalysis(result.analysisId);
        if (analysis?.processing_started_at) {
          const processingMinutes = (Date.now() - new Date(analysis.processing_started_at).getTime()) / (1000 * 60);
          
          if (processingMinutes > 15) { // 15 minute absolute timeout
            await storage.updateAnalysisStatus(result.analysisId, "timeout", undefined, "N8N processing timeout");
            
            const timeoutUser = analysis ? await storage.getUser(analysis.userId) : null;
            sendAdminAnalysisFailureEmail({
              analysisId: result.analysisId, asin: result.asin, marketplace: analysis?.marketplace,
              userEmail: timeoutUser?.email || undefined, userName: timeoutUser?.firstName || undefined,
              status: 'timeout', errorMessage: `N8N processing timeout after ${processingMinutes.toFixed(1)} minutes`,
              reviewAmount: analysis?.reviewAmount || 100
            }).catch(err => console.error('Admin failure email error:', err));

            console.log(`⏰ N8N Monitor: Analysis ${result.analysisId} timed out after ${processingMinutes.toFixed(1)} minutes`);
          }
        }
      }
    } catch (error) {
      console.error(`❌ N8N Monitor: Error handling result for analysis ${result.analysisId}:`, error);
      this.stats.errors++;
    }
  }

  /**
   * Sync a completed analysis (mark as completed without data)
   */
  private async syncCompletedAnalysis(result: N8NCheckResult): Promise<void> {
    try {
      // Mark as completed
      await storage.updateAnalysisStatus(result.analysisId, "completed", new Date(), undefined);
      
      // Completion emails disabled - users only receive analysis started emails
      console.log(`✅ N8N Monitor: Analysis ${result.analysisId} completed (no email sent)`);
      
    } catch (error) {
      console.error(`❌ N8N Monitor: Error syncing analysis ${result.analysisId}:`, error);
      throw error;
    }
  }

  /**
   * Log monitoring statistics
   */
  private logStats(): void {
    console.log(`📊 N8N Monitor Stats: Checked: ${this.stats.checked}, Completed: ${this.stats.completed}, Failed: ${this.stats.failed}, Synced: ${this.stats.synced}, Errors: ${this.stats.errors}`);
  }

  /**
   * Get current monitoring statistics
   */
  getStats(): MonitorStats {
    return { ...this.stats };
  }

  /**
   * Reset statistics
   */
  resetStats(): void {
    this.stats = {
      checked: 0,
      completed: 0,
      failed: 0,
      synced: 0,
      errors: 0
    };
    console.log("📊 N8N Monitor: Stats reset");
  }

  /**
   * Manual check of a specific analysis
   */
  async checkSpecificAnalysis(analysisId: number): Promise<N8NCheckResult> {
    try {
      const analysis = await storage.getAnalysis(analysisId);
      if (!analysis) {
        throw new Error(`Analysis ${analysisId} not found`);
      }

      if (analysis.status !== 'processing') {
        throw new Error(`Analysis ${analysisId} is not in processing status`);
      }

      const result = await this.checkN8NCompletion(analysis);
      await this.handleCheckResult(result);
      
      return result;
    } catch (error) {
      console.error(`❌ N8N Monitor: Error checking specific analysis ${analysisId}:`, error);
      throw error;
    }
  }
}

// Export singleton instance
export const n8nMonitor = new N8NCompletionMonitor();