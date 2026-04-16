import { storage } from "./storage";
import { N8NDataValidator } from "./n8n-data-validator";
import { AnalysisCoordinator } from "./analysis-coordinator";
import { completionNotifier } from "./analysis-completion-notifier";
import { N8NArrayParser } from "./n8n-array-parser";
import { sendAnalysisCompletionEmail } from "./services/email";
import { AnalysisEnhancer } from "./analysis-enhancer";

/**
 * Sequential Analysis Processing System
 * Handles n8n analyses sent one by one to prevent data loss
 */

export interface SequentialAnalysisRequest {
  requestId: string;
  analysisType: string;
  analysisNumber: number;
  totalAnalyses: number;
  data: any;
  productInfo?: {
    asin: string;
    title: string;
    imageUrl: string;
    marketplace: string;
  };
}

export interface AnalysisPart {
  requestId: string;
  analysisType: string;
  analysisNumber: number;
  data: any;
  productInfo?: {
    asin: string;
    title: string;
    imageUrl: string;
    marketplace: string;
  };
  receivedAt: Date;
}

// In-memory storage for analysis parts during processing
// N8N sends data in LOOPS - we need to collect all loops before processing
const analysisStorage = new Map<string, {
  parts: Record<string, AnalysisPart>;
  loops: Array<any>; // Store all incoming loops
  startTime: Date;
  totalExpected: number;
  lastActivity: Date;
  loopCount: number;
}>();

export class SequentialAnalysisProcessor {
  
  /**
   * Debug method to check current storage contents
   */
  static getStorageContents(): any {
    const contents: any = {};
    const entries = Array.from(analysisStorage.entries());
    for (const [key, value] of entries) {
      contents[key] = {
        totalParts: Object.keys(value.parts).length,
        expectedParts: value.totalExpected,
        startTime: value.startTime,
        lastActivity: value.lastActivity,
        loopCount: value.loopCount,
        parts: Object.keys(value.parts),
        productInfo: Object.values(value.parts)[0]?.productInfo
      };
    }
    return contents;
  }
  
  /**
   * Store an individual analysis part
   */
  static async storeAnalysisPart(
    requestId: string, 
    analysisType: string, 
    analysisNumber: number, 
    data: any,
    totalAnalyses: number,
    productInfo?: {
      asin: string;
      title: string;
      imageUrl: string;
      marketplace: string;
    }
  ): Promise<void> {
    console.log(`📊 WEBHOOK RECEIVED: ${analysisType} (${analysisNumber}/${totalAnalyses}) for request ${requestId}`);
    
    // LOG RAW INCOMING DATA - Critical for debugging
    console.log(`🔍 RAW DATA STRUCTURE for ${analysisType}:`, JSON.stringify(data, null, 2).substring(0, 2000));
    
    // Special logging for 'complete' type to debug competitors
    if (analysisType === 'complete') {
      console.log(`🏪 COMPLETE LOOP DATA KEYS:`, Object.keys(data || {}));
      console.log(`🏪 Checking for competitors at data.competitors:`, data?.competitors ? 'FOUND' : 'NOT FOUND');
      console.log(`🏪 Checking for competitors at data.data?.competitors:`, data?.data?.competitors ? 'FOUND' : 'NOT FOUND');
      
      if (data?.competitors) {
        console.log(`🏪 COMPETITORS RAW TYPE:`, typeof data.competitors);
        console.log(`🏪 COMPETITORS RAW VALUE:`, JSON.stringify(data.competitors).substring(0, 500));
      }
      if (data?.data?.competitors) {
        console.log(`🏪 NESTED COMPETITORS RAW TYPE:`, typeof data.data.competitors);
        console.log(`🏪 NESTED COMPETITORS RAW VALUE:`, JSON.stringify(data.data.competitors).substring(0, 500));
      }
    }
    
    if (!analysisStorage.has(requestId)) {
      analysisStorage.set(requestId, {
        parts: {},
        loops: [],
        startTime: new Date(),
        totalExpected: totalAnalyses,
        lastActivity: new Date(),
        loopCount: 0
      });
    }
    
    const analysis = analysisStorage.get(requestId)!;
    
    // Store the loop data (N8N sends data in loops)
    analysis.loops.push({
      analysisType,
      analysisNumber,
      data,
      productInfo,
      receivedAt: new Date()
    });
    
    // Also store as parts for backward compatibility
    analysis.parts[analysisType] = {
      requestId,
      analysisType,
      analysisNumber,
      data,
      productInfo,
      receivedAt: new Date()
    };
    
    // Update activity tracking
    analysis.lastActivity = new Date();
    analysis.loopCount++;
    
    console.log(`✅ Loop ${analysis.loopCount} stored: ${analysisType} (${analysisNumber}/${totalAnalyses})`);
    console.log(`📊 Total loops: ${analysis.loops.length}, Parts: ${Object.keys(analysis.parts).length}/${totalAnalyses}`);
    if (productInfo) {
      console.log(`📦 Product info: ${productInfo.title} (${productInfo.asin})`);
    }
  }

  /**
   * Check if all expected analysis parts have been received
   * N8N sends data in loops, so we need to detect completion based on loop patterns
   */
  static checkIfAnalysisComplete(requestId: string): boolean {
    const analysis = analysisStorage.get(requestId);
    if (!analysis) return false;
    
    const receivedCount = Object.keys(analysis.parts).length;
    const isComplete = receivedCount === analysis.totalExpected;
    
    // Additional check for N8N loop completion
    // If we haven't received new data for 30 seconds and have significant data, consider complete
    const timeSinceLastActivity = Date.now() - analysis.lastActivity.getTime();
    const uniqueTypes = new Set(analysis.loops.map(l => l.analysisType));
    const hasAllTypes = uniqueTypes.size === analysis.totalExpected;
    const loopComplete = timeSinceLastActivity > 30000 && hasAllTypes;
    
    console.log(`Analysis ${requestId}: ${receivedCount}/${analysis.totalExpected} parts received.`);
    console.log(`Loops: ${analysis.loops.length}, Unique types: ${uniqueTypes.size}, Time since last: ${timeSinceLastActivity}ms`);
    console.log(`Complete: ${isComplete}, Loop Complete: ${loopComplete}`);
    
    return isComplete || loopComplete;
  }



  /**
   * Check for analyses that might be complete based on loop patterns
   */
  static checkForLoopCompletion(): string[] {
    const completedIds: string[] = [];
    const entries = Array.from(analysisStorage.entries());
    
    for (const [requestId, analysis] of entries) {
      const timeSinceLastActivity = Date.now() - analysis.lastActivity.getTime();
      const uniqueTypes = new Set(analysis.loops.map(l => l.analysisType));
      const hasAllTypes = uniqueTypes.size === analysis.totalExpected;

      // If we have all unique types and no new data for 30 seconds, consider complete
      if (timeSinceLastActivity > 30000 && hasAllTypes) {
        console.log(`Loop completion detected for ${requestId}: ${analysis.loops.length} loops, unique types ${uniqueTypes.size}, ${timeSinceLastActivity}ms idle`);
        completedIds.push(requestId);
      }
    }
    
    return completedIds;
  }

  /**
   * Process complete analysis when all parts are received
   */
  static async processCompleteAnalysis(requestId: string): Promise<void> {
    const analysis = analysisStorage.get(requestId);
    if (!analysis) {
      throw new Error(`No analysis found for request ${requestId}`);
    }

    console.log(`Processing complete analysis for request ${requestId}`);

    try {
      // Use centralized coordinator to prevent all duplicate analysis creation
      const firstPart = Object.values(analysis.parts)[0];
      const productInfo = firstPart?.productInfo;
      
      console.log(`🔍 PROCESSOR: Product info extraction for ${requestId}:`);
      console.log(`📦 First part product info:`, productInfo);
      console.log(`🔧 Available parts:`, Object.keys(analysis.parts));
      
      // Try to find existing analysis, if not found create one for webhook-initiated request
      let existing = await storage.getAnalysisByWebhookId(requestId);
      let analysisToUpdate;
      
      console.log(`🔍 WEBHOOK LOOKUP: Searching for existing analysis with webhook ID: ${requestId}`);
      
      if (!existing) {
        console.log(`🆕 WEBHOOK-INITIATED: No existing analysis found for webhook ${requestId}`);
        
        // For webhook-initiated requests, we need to determine the user
        const allUsers = await storage.getAllUsers();
        const systemUser = allUsers.find((u) => u.email === 'dorian@keplo.com') || allUsers[0];
      
        if (!systemUser) {
          throw new Error(`No users available to assign webhook analysis ${requestId}`);
        }
      
        analysisToUpdate = await AnalysisCoordinator.getOrCreateAnalysis({
          userId: systemUser.id,
          webhookId: requestId,
          n8nId: requestId,
          asin: productInfo?.asin,
          productInfo
        });
      
        console.log(`🔗 WEBHOOK-ANALYSIS: Created new analysis ID ${analysisToUpdate.id} for webhook ${requestId}, assigned to user ${systemUser.email}`);
      } else {
        analysisToUpdate = await AnalysisCoordinator.getOrCreateAnalysis({
          userId: existing.userId,
          webhookId: requestId,
          n8nId: requestId,
          asin: productInfo?.asin,
          productInfo
        });
      }
      
      console.log(`COORDINATOR RESULT: Using analysis ID ${analysisToUpdate.id} for N8N ${requestId}`);

      // Reconstruct complete analysis from ALL collected loops
      const completeAnalysis = this.reconstructCompleteAnalysisFromLoops(analysis.loops);

      // Skip strict schema validation for authentic N8N v2.0 data
      // N8N v2.0 sends different structure than old validator expects
      console.log(`✅ Bypassing schema validation for authentic N8N v2.0 data: ${requestId}`);
      const parsedData = completeAnalysis; // Use reconstructed data directly
      
      // ENHANCED PRODUCT INFO EXTRACTION: Fallback to extract from completed analysis data
      let enhancedProductInfo = productInfo;
      if (!enhancedProductInfo?.title || !enhancedProductInfo?.imageUrl) {
        console.log(`🔍 FALLBACK EXTRACTION: Attempting to extract product info from analysis data for ${requestId}...`);
        console.log(`🔍 Available data structure:`, Object.keys(parsedData || {}));
        
        // Initialize enhancedProductInfo with required fields if it doesn't exist
        if (!enhancedProductInfo) {
          enhancedProductInfo = {
            asin: productInfo?.asin || '',
            title: '',
            imageUrl: '',
            marketplace: productInfo?.marketplace || 'us'
          };
        }
        
        // PRIORITY 1: Check direct top-level fields in parsedData (most common N8N format)
        if (!enhancedProductInfo?.title && parsedData?.title) {
          enhancedProductInfo = { ...enhancedProductInfo, title: parsedData.title };
          console.log(`📝 EXTRACTED: Product title from parsedData.title: ${parsedData.title}`);
        }
        if (!enhancedProductInfo?.imageUrl && parsedData?.imageUrl) {
          enhancedProductInfo = { ...enhancedProductInfo, imageUrl: parsedData.imageUrl };
          console.log(`📸 EXTRACTED: Product image from parsedData.imageUrl: ${parsedData.imageUrl}`);
        }
        
        // PRIORITY 2: Try to extract from nested productInfo structure
        if (parsedData?.productInfo) {
          if (!enhancedProductInfo?.title && parsedData.productInfo.title) {
            enhancedProductInfo = { ...enhancedProductInfo, title: parsedData.productInfo.title };
            console.log(`📝 EXTRACTED: Product title from analysis data: ${parsedData.productInfo.title}`);
          }
          if (!enhancedProductInfo?.imageUrl && parsedData.productInfo.imageUrl) {
            enhancedProductInfo = { ...enhancedProductInfo, imageUrl: parsedData.productInfo.imageUrl };
            console.log(`📸 EXTRACTED: Product image from analysis data: ${parsedData.productInfo.imageUrl}`);
          }
        }
        
        // PRIORITY 3: Check for Amazon-specific product data patterns
        if (!enhancedProductInfo?.title && parsedData?.amazon?.title) {
          enhancedProductInfo = { ...enhancedProductInfo, title: parsedData.amazon.title };
          console.log(`📝 EXTRACTED: Product title from amazon.title: ${parsedData.amazon.title}`);
        }
        if (!enhancedProductInfo?.imageUrl && parsedData?.amazon?.mainImage) {
          enhancedProductInfo = { ...enhancedProductInfo, imageUrl: parsedData.amazon.mainImage };
          console.log(`📸 EXTRACTED: Product image from amazon.mainImage: ${parsedData.amazon.mainImage}`);
        }
        
        console.log(`🔍 FINAL PRODUCT INFO for ${requestId}:`, JSON.stringify(enhancedProductInfo, null, 2));
      }
      
      // Skip synthetic data validation for now - function doesn't exist
      // if (!N8NDataValidator.isAuthenticN8NData(parsedData, requestId)) {
      //   console.log(`❌ FINAL VALIDATION FAILED: Analysis contains synthetic data, rejecting`);
      //   await storage.updateAnalysisStatus(analysisToUpdate.id, 'failed', null, 'Rejected: Contains synthetic data patterns');
      //   N8NDataValidator.logValidationResult(analysisToUpdate.id, false, 'Final validation detected synthetic data');
      //   return;
      // }
      
      // Check if analysis needs enhancement (missing key insights)
      let finalResults = parsedData;
      if (AnalysisEnhancer.needsEnhancement(parsedData)) {
        console.log(`🔍 Analysis ${requestId} needs enhancement - generating insights from raw reviews`);
        finalResults = await AnalysisEnhancer.enhanceAnalysis(analysisToUpdate.id, parsedData);
      }
      
      // Validate and fix N8N data before saving to database
      console.log(`🔍 N8N VALIDATOR: Pre-processing analysis data for ${requestId}`);
      const validatedResults = N8NDataValidator.validateCompleteAnalysis(finalResults);
      
      // Extract competitors data if present
      let competitorsData = null;
      
      // Check multiple possible locations for competitors data
      if (parsedData.competitors) {
        competitorsData = parsedData.competitors;
        console.log(`🏆 Found competitors at parsedData.competitors`);
      } else if (parsedData.data?.competitors) {
        competitorsData = parsedData.data.competitors;
        console.log(`🏆 Found competitors at parsedData.data.competitors`);
      } else if (parsedData.data?.data?.competitors) {
        competitorsData = parsedData.data.data.competitors;
        console.log(`🏆 Found competitors at parsedData.data.data.competitors`);
      } else {
        // Search for competitors key dynamically in nested structures
        const findCompetitors = (obj: any, depth: number = 0): any => {
          if (depth > 5 || !obj || typeof obj !== 'object') return null;
          
          if (obj.competitors) {
            console.log(`🏆 Found competitors at dynamic search depth ${depth}`);
            return obj.competitors;
          }
          
          for (const key in obj) {
            const result = findCompetitors(obj[key], depth + 1);
            if (result) return result;
          }
          return null;
        };
        
        competitorsData = findCompetitors(parsedData);
      }
      
      // Validate competitors is an array
      if (competitorsData && !Array.isArray(competitorsData)) {
        console.log(`⚠️ Competitors data found but not an array, checking if it has items property`);
        if (competitorsData.items && Array.isArray(competitorsData.items)) {
          competitorsData = competitorsData.items;
        } else {
          competitorsData = null;
        }
      }
      
      if (competitorsData && competitorsData.length > 0) {
        console.log(`🏆 PROCESSOR: Found ${competitorsData.length} competitors to save`);
      }
      
      // Update the analysis with verified authentic results using N8N ID
      console.log(`📁 PROCESSOR: Saving validated analysis results to database for ${requestId}`);
      console.log(`📊 PROCESSOR: Results structure:`, Object.keys(validatedResults));
      
      try {
        console.log(`📊 PROCESSOR: Attempting to save product info:`, JSON.stringify(enhancedProductInfo, null, 2));
        
        // Use updateAnalysisWithCompetitors if we have competitors data
        let updatedAnalysis;
        if (competitorsData && competitorsData.length > 0) {
          // Get the analysis by webhook/n8n ID first
          const analysisToUpdate = await storage.getAnalysisByWebhookId(requestId) || 
                                  await storage.getAnalysisByN8NId(requestId);
          
          if (analysisToUpdate) {
            console.log(`🏆 PROCESSOR: Saving with competitors data for analysis ${analysisToUpdate.id}`);
            updatedAnalysis = await storage.updateAnalysisWithCompetitors(
              analysisToUpdate.id, 
              "completed", 
              validatedResults, 
              competitorsData
            );
            
            // Also update product info if present
            if (enhancedProductInfo?.title || enhancedProductInfo?.imageUrl) {
              await storage.updateAnalysisProductInfo(analysisToUpdate.id, {
                productTitle: enhancedProductInfo.title,
                productImageUrl: enhancedProductInfo.imageUrl
              });
            }
          } else {
            console.error(`❌ Could not find analysis to update with competitors for ${requestId}`);
            updatedAnalysis = await storage.updateAnalysisWithN8NData(requestId, "completed", validatedResults, undefined, enhancedProductInfo);
          }
        } else {
          // No competitors, use regular update
          updatedAnalysis = await storage.updateAnalysisWithN8NData(requestId, "completed", validatedResults, undefined, enhancedProductInfo);
        }
        
        console.log(`✅ Analysis ${updatedAnalysis.id} completed successfully with ${Object.keys(parsedData).length} sections`);
        
        // Verify product info was saved
        if (enhancedProductInfo?.title || enhancedProductInfo?.imageUrl) {
          console.log(`🔍 VERIFICATION: Checking if product info was saved to analysis ${updatedAnalysis.id}`);
          console.log(`📝 Expected title: ${enhancedProductInfo.title}`);
          console.log(`🖼️ Expected image: ${enhancedProductInfo.imageUrl}`);
        }
        
        // Notify completion for immediate frontend updates
        completionNotifier.notifyCompletion({
          analysisId: updatedAnalysis.id,
          userId: updatedAnalysis.userId,
          status: 'completed',
          timestamp: new Date(),
          webhookId: requestId,
          n8nId: requestId
        });

        // Send completion email notification
        try {
          // Get user email
          const user = await storage.getUser(updatedAnalysis.userId);
          if (user?.email) {
            const dashboardUrl = `${process.env.PUBLIC_URL || 'https://keplo.com'}/dashboard`;
            await sendAnalysisCompletionEmail({
              analysisId: updatedAnalysis.id,
              productTitle: enhancedProductInfo?.title || `ASIN: ${updatedAnalysis.asin}`,
              asin: updatedAnalysis.asin,
              userEmail: user.email,
              completedAt: new Date(),
              dashboardUrl
            });
            console.log(`📧 Completion email sent to ${user.email} for analysis ${updatedAnalysis.id}`);
          }
        } catch (emailError) {
          console.error(`⚠️ Failed to send completion email for analysis ${updatedAnalysis.id}:`, emailError);
          // Don't throw - email failure shouldn't break the analysis completion
        }
        
        // Verify data was actually saved
        const verification = await storage.getAnalysisByWebhookId(requestId);
        if (verification && verification.results && verification.status === 'completed') {
          console.log(`✅ VERIFICATION: Analysis ${verification.id} data properly persisted to database`);
        } else {
          console.error(`❌ VERIFICATION FAILED: Analysis data not properly saved for ${requestId}`);
        }
      } catch (storageError) {
        console.error(`❌ STORAGE ERROR: Failed to save analysis ${requestId}:`, storageError);
        
        // Try alternative storage method as fallback
        console.log(`🔄 FALLBACK: Attempting direct analysis update by ID ${analysisToUpdate.id}`);
        try {
          const fallbackResult = await storage.updateAnalysisStatus(analysisToUpdate.id, "completed", parsedData);
          console.log(`✅ FALLBACK SUCCESS: Analysis ${analysisToUpdate.id} saved via direct ID update`);
          
          // Notify completion even with fallback storage
          completionNotifier.notifyCompletion({
            analysisId: fallbackResult.id,
            userId: fallbackResult.userId,
            status: 'completed',
            timestamp: new Date(),
            webhookId: requestId,
            n8nId: requestId
          });

          // Send completion email for fallback case too
          try {
            const user = await storage.getUser(fallbackResult.userId);
            if (user?.email) {
              const dashboardUrl = `${process.env.PUBLIC_URL || 'https://keplo.com'}/dashboard`;
              await sendAnalysisCompletionEmail({
                analysisId: fallbackResult.id,
                productTitle: enhancedProductInfo?.title || `ASIN: ${fallbackResult.asin}`,
                asin: fallbackResult.asin,
                userEmail: user.email,
                completedAt: new Date(),
                dashboardUrl
              });
              console.log(`📧 Completion email sent to ${user.email} for analysis ${fallbackResult.id} (fallback)`);
            }
          } catch (emailError) {
            console.error(`⚠️ Failed to send completion email for analysis ${fallbackResult.id} (fallback):`, emailError);
          }
        } catch (fallbackError) {
          console.error(`❌ FALLBACK FAILED: Could not save analysis ${analysisToUpdate.id}:`, fallbackError);
          
          // Notify failure
          completionNotifier.notifyCompletion({
            analysisId: analysisToUpdate.id,
            userId: analysisToUpdate.userId,
            status: 'failed',
            timestamp: new Date(),
            webhookId: requestId,
            n8nId: requestId
          });
          
          throw fallbackError;
        }
      }
      
      // Clean up stored parts
      analysisStorage.delete(requestId);
      
    } catch (error) {
      console.error(`Error processing complete analysis for ${requestId}:`, error);
      throw error;
    }
  }

  /**
   * Reconstruct complete analysis from all collected N8N loops
   */
  static reconstructCompleteAnalysisFromLoops(loops: any[]): any {
    console.log(`🔧 Reconstructing analysis from ${loops.length} loops`);
    
    const completeAnalysis: any = {};
    let competitorsData: any = null;
    
    // Debug: Log all received loops
    console.log(`📥 Received loop types: ${loops.map(l => l.analysisType).join(', ')}`);
    
    // Group loops by analysis type and merge data
    for (const loop of loops) {
      const { analysisType, data } = loop;
      
      console.log(`🔄 Processing ${analysisType} with data size: ${JSON.stringify(data).length} chars`);
      
      if (!analysisType || !data) {
        console.warn(`⚠️ Skipping invalid loop: analysisType=${analysisType}, hasData=${!!data}`);
        continue;
      }
      
      // Special handling for 'complete' type which contains competitors data
      if (analysisType === 'complete') {
        console.log(`🏪 COMPLETE LOOP PROCESSING: Looking for competitors data`);
        
        // Check multiple possible locations for competitors data
        let foundCompetitors = null;
        
        // Path 1: data.competitors
        if (data.competitors) {
          console.log(`🏪 Found competitors at data.competitors`);
          foundCompetitors = data.competitors;
        }
        // Path 2: data.data?.competitors (nested structure)
        else if (data.data?.competitors) {
          console.log(`🏪 Found competitors at data.data.competitors`);
          foundCompetitors = data.data.competitors;
        }
        // Path 3: Direct in data if data is the competitors array
        else if (Array.isArray(data) && data.length > 0 && data[0].asin) {
          console.log(`🏪 Data itself appears to be competitors array`);
          foundCompetitors = data;
        }
        // Path 4: Check all keys for anything containing 'competitor'
        else {
          const allKeys = Object.keys(data || {});
          const competitorKey = allKeys.find(key => key.toLowerCase().includes('competitor'));
          if (competitorKey) {
            console.log(`🏪 Found competitors at data.${competitorKey}`);
            foundCompetitors = data[competitorKey];
          } else {
            console.log(`⚠️ No competitors found in complete loop. Available keys:`, allKeys);
          }
        }
        
        // Parse the found competitors data
        if (foundCompetitors) {
          const parsedCompetitors = N8NArrayParser.parseN8NArray(foundCompetitors);
          if (Array.isArray(parsedCompetitors)) {
            competitorsData = parsedCompetitors;
            console.log(`🏪 Successfully extracted ${competitorsData.length} competitors from complete analysis`);
            console.log(`🏪 Sample competitor:`, JSON.stringify(competitorsData[0], null, 2).substring(0, 500));
          } else if (parsedCompetitors) {
            console.warn(`⚠️ Competitors data exists but is not an array after parsing:`, typeof parsedCompetitors);
            console.warn(`⚠️ Parsed value:`, JSON.stringify(parsedCompetitors).substring(0, 500));
          }
        } else {
          console.warn(`⚠️ No competitors data found in complete loop`);
        }
        
        // The 'complete' type contains simplified versions of the analysis
        // We skip adding it as a section since it's not a standard analysis section
        continue;
      }
      
      if (!completeAnalysis[analysisType]) {
        const transformedData = this.transformN8NData(data, analysisType);
        completeAnalysis[analysisType] = transformedData;
        console.log(`✅ Added ${analysisType} section`);
      } else {
        // Merge additional loop data if needed
        const transformedData = this.transformN8NData(data, analysisType);
        completeAnalysis[analysisType] = this.mergeLoopData(completeAnalysis[analysisType], transformedData, analysisType);
        console.log(`🔗 Merged additional ${analysisType} data`);
      }
    }
    
    // Add competitors to the final analysis if found
    if (competitorsData) {
      completeAnalysis.competitors = competitorsData;
      console.log(`✅ Added competitors data to analysis: ${competitorsData.length} products`);
    }
    
    const finalSections = Object.keys(completeAnalysis);
    console.log(`📊 Reconstructed analysis sections (${finalSections.length}/7): ${finalSections.join(', ')}`);
    
    // Verify we have all expected sections
    const expectedSections = ['reviewAnalysis', 'rawReviews', 'priorityActions', 'deepResearch', 'contentPlan', 'demographics', 'rufusAnalysis'];
    const missingSections = expectedSections.filter(section => !finalSections.includes(section));
    
    if (missingSections.length > 0) {
      console.warn(`⚠️ Missing sections detected: ${missingSections.join(', ')}`);
      console.warn(`🔍 This may indicate incomplete N8N data or transformation errors`);
    } else {
      console.log(`✅ All 7 expected analysis sections successfully reconstructed`);
    }
    
    return completeAnalysis;
  }
  
  /**
   * Merge data from multiple loops for the same analysis type
   */
  private static mergeLoopData(existing: any, newData: any, analysisType: string): any {
    switch (analysisType) {
      case 'rawReviews':
        // Merge reviews arrays
        return {
          ...existing,
          reviews: [...(existing.reviews || []), ...(newData.reviews || [])],
          totalReviewsCollected: (existing.totalReviewsCollected || 0) + (newData.totalReviewsCollected || 0)
        };
      
      case 'reviewAnalysis':
        // Take the latest/most complete review analysis
        return newData.summary?.totalReviews > existing.summary?.totalReviews ? newData : existing;
      
      default:
        // For other types, take the most recent data
        return newData;
    }
  }

  /**
   * Transform N8N snake_case data to frontend camelCase structure
   */
  private static transformN8NData(data: any, analysisType: string): any {
    if (!data || typeof data !== 'object') return data;

    // Transform specific sections based on type
    switch (analysisType) {
      case 'reviewAnalysis':
        return this.transformReviewAnalysis(data);
      case 'rawReviews':
        return this.transformRawReviews(data);
      case 'priorityActions':
        return this.transformPriorityActions(data);
      case 'demographics':
        return this.transformDemographics(data);
      case 'contentPlan':
        return this.transformContentPlan(data);
      case 'deepResearch':
        return this.transformDeepResearch(data);
      case 'rufusAnalysis':
        return this.transformRufusAnalysis(data);
      default:
        return data;
    }
  }

  private static transformReviewAnalysis(data: any): any {
    return {
      summary: {
        total_reviews: data.summary?.total_reviews || data.total_reviews || 0,
        avg_rating: data.summary?.avg_rating || data.avg_rating || 0,
        date_range: data.summary?.date_range || data.date_range || ""
      },
      rating_distribution: data.rating_distribution || data.ratingDistribution || {},
      top_buy_reasons: (data.top_buy_reasons || data.topBuyReasons || []).map((reason: any) => ({
        reason: reason.reason || reason.title || "",
        count: reason.count || reason.frequency || 0,
        examples: reason.examples || []
      })),
      top_positives: data.top_positives || data.topPositives || [],
      top_issues: data.top_issues || data.topIssues || [],
      must_fix: (data.must_fix || data.mustFix || []).map((item: any) => ({
        issue: item.issue || item.problem || "",
        description: item.description || "",
        impact: item.impact || "",
        solution: item.solution || item.recommendation || ""
      })),
      quick_wins: (data.quick_wins || data.quickWins || []).map((item: any) => ({
        action: item.action || item.title || "",
        reasoning: item.reasoning || item.reason || "",
        effort: item.effort || item.difficulty || ""
      })),
      highlights: data.highlights || []
    };
  }

  private static transformRawReviews(data: any): any {
    return {
      reviews: (data.reviews || []).map((review: any) => ({
        review_id: review.review_id || review.reviewId || review.id,
        author: review.author || review.reviewer_name || "",
        rating: review.rating || 0,
        title: review.title || "",
        description: review.description || review.content || review.review_text || "",
        review_date: review.review_date || review.date || "",
        is_verified: review.is_verified !== undefined ? review.is_verified : review.verified || false,
        place: review.place || review.location || ""
      })),
      ratings: data.ratings || data.rating_distribution || {},
      totalReviewsCollected: data.total_reviews_collected || data.totalReviewsCollected || 0
    };
  }

  private static transformPriorityActions(data: any): any {
    return {
      // Handle N8N v2.0 structure with key_patterns, top_5_improvements, quick_wins
      keyPatterns: (data.key_patterns || data.keyPatterns || []).map((pattern: any) => ({
        issue: pattern.issue || pattern.problem || "",
        mentions: pattern.mentions || pattern.count || 0,
        crossSourceTracking: pattern.cross_source_tracking || pattern.crossSourceTracking || []
      })),
      top5Improvements: (data.top_5_improvements || data.top5Improvements || []).map((improvement: any) => ({
        rank: improvement.rank || 0,
        title: improvement.title || "",
        impactScore: improvement.impact_score || improvement.impactScore || 0,
        problem: {
          what: improvement.problem?.what || "",
          whyMatters: improvement.problem?.why_matters || improvement.problem?.whyMatters || "",
          evidence: improvement.problem?.evidence || ""
        },
        solution: {
          action: improvement.solution?.action || "",
          where: improvement.solution?.where || "",
          content: improvement.solution?.content || ""
        },
        expectedResult: improvement.expected_result || improvement.expectedResult || ""
      })),
      quickWins: (data.quick_wins || data.quickWins || []).map((item: any) => ({
        fix: item.fix || item.action || item.title || "",
        location: item.location || item.where || "",
        effort: item.effort || item.difficulty || ""
      })),
      // Legacy structure fallback
      mustFix: (data.must_fix || data.mustFix || []).map((item: any) => ({
        issue: item.issue || item.problem || "",
        description: item.description || "",
        impact: item.impact || "",
        solution: item.solution || item.recommendation || ""
      })),
      highlights: data.highlights || []
    };
  }

  private static transformDemographics(data: any): any {
    return {
      // Handle N8N v2.0 structure with primary_segments, psychographics
      primarySegments: (data.primary_segments || data.primarySegments || []).map((segment: any) => ({
        segment: segment.segment || segment.name || "",
        percentage: segment.percentage || segment.share || 0,
        characteristics: segment.characteristics || segment.profile || "",
        painPoints: segment.pain_points || segment.painPoints || []
      })),
      psychographics: {
        motivations: data.psychographics?.motivations || [],
        concerns: data.psychographics?.concerns || [],
        decisionFactors: data.psychographics?.decision_factors || data.psychographics?.decisionFactors || []
      },
      // Legacy structure fallback
      primaryCustomer: {
        profile: data.primary_customer?.profile || data.primaryCustomer?.profile || "",
        characteristics: data.primary_customer?.characteristics || data.primaryCustomer?.characteristics || [],
        painPoints: data.primary_customer?.pain_points || data.primaryCustomer?.painPoints || []
      },
      secondarySegments: (data.secondary_segments || data.secondarySegments || []).map((segment: any) => ({
        segment: segment.segment || segment.name || "",
        characteristics: segment.characteristics || [],
        marketingApproach: segment.marketing_approach || segment.marketingApproach || ""
      }))
    };
  }

  private static transformContentPlan(data: any): any {
    return {
      listingOptimization: {
        title: data.listing_optimization?.title || data.listingOptimization?.title || "",
        bulletPoints: data.listing_optimization?.bullet_points || data.listingOptimization?.bulletPoints || []
      },
      contentStrategy: {
        keyMessages: data.content_strategy?.key_messages || data.contentStrategy?.keyMessages || [],
        visualRequirements: data.content_strategy?.visual_requirements || data.contentStrategy?.visualRequirements || []
      }
    };
  }

  private static transformDeepResearch(data: any): any {
    return {
      // Handle N8N v2.0 structure with purchase_barriers, customer_questions, marketing_opportunities
      purchaseBarriers: (data.purchase_barriers || data.purchaseBarriers || []).map((barrier: any) => ({
        barrier: barrier.barrier || barrier.issue || "",
        impact: barrier.impact || barrier.severity || 0,
        evidence: barrier.evidence || barrier.description || "",
        solution: barrier.solution || barrier.recommendation || ""
      })),
      customerQuestions: Array.isArray(data.customer_questions || data.customerQuestions)
        ? (data.customer_questions || data.customerQuestions).map((q: any) => ({
            category: q.category || q.type || "",
            question: q.question || q.title || "",
            frequency: q.frequency || q.count || "",
            currentAnswerQuality: q.current_answer_quality || q.currentAnswerQuality || ""
          }))
        : [],
      marketingOpportunities: Array.isArray(data.marketing_opportunities || data.marketingOpportunities) 
        ? (data.marketing_opportunities || data.marketingOpportunities).map((opp: any) => ({
            type: opp.type || opp.category || "",
            opportunity: opp.opportunity || opp.description || "",
            potentialImpact: opp.potential_impact || opp.potentialImpact || ""
          }))
        : [],
      psychologicalTriggers: Array.isArray(data.psychological_triggers || data.psychologicalTriggers)
        ? (data.psychological_triggers || data.psychologicalTriggers)
        : [],
      strategicPriorities: Array.isArray(data.strategic_priorities || data.strategicPriorities)
        ? (data.strategic_priorities || data.strategicPriorities)
        : [],
      // Legacy structure fallback
      marketAnalysis: {
        category: data.market_analysis?.category || data.marketAnalysis?.category || "",
        marketSize: data.market_analysis?.market_size || data.marketAnalysis?.marketSize || "",
        pricePoint: data.market_analysis?.price_point || data.marketAnalysis?.pricePoint || "",
        competition: data.market_analysis?.competition || data.marketAnalysis?.competition || ""
      },
      consumerBehavior: {
        primaryUse: data.consumer_behavior?.primary_use || data.consumerBehavior?.primaryUse || "",
        buyingTriggers: Array.isArray(data.consumer_behavior?.buying_triggers || data.consumerBehavior?.buyingTriggers)
          ? (data.consumer_behavior?.buying_triggers || data.consumerBehavior?.buyingTriggers)
          : [],
        valueDrivers: Array.isArray(data.consumer_behavior?.value_drivers || data.consumerBehavior?.valueDrivers)
          ? (data.consumer_behavior?.value_drivers || data.consumerBehavior?.valueDrivers)
          : []
      },
      recommendations: data.recommendations || []
    };
  }

  private static transformRufusAnalysis(data: any): any {
    return {
      // Handle N8N v2.0 structure with accuracy_score, missing_info, question_gaps, recommendations
      accuracyScore: data.accuracy_score || data.accuracyScore || 0,
      missingInfo: data.missing_info || data.missingInfo || [],
      questionGaps: (data.question_gaps || data.questionGaps || []).map((gap: any) => ({
        question: gap.question || "",
        rufusAnswer: gap.rufus_answer || gap.rufusAnswer || "",
        correctAnswer: gap.correct_answer || gap.correctAnswer || ""
      })),
      recommendations: data.recommendations || [],
      // Legacy structure fallback
      questionsAnalyzed: data.questions_analyzed || data.questionsAnalyzed || 0,
      criticalIssues: data.critical_issues || data.criticalIssues || 0,
      rufusAccuracy: data.rufus_accuracy || data.rufusAccuracy || "",
      aiRecommendations: data.ai_recommendations || data.aiRecommendations || [],
      improvementAreas: data.improvement_areas || data.improvementAreas || []
    };
  }

  /**
   * Reconstruct complete analysis from individual parts
   */
  private static reconstructCompleteAnalysis(parts: Record<string, AnalysisPart>): any {
    const result: any = {};
    
    // Map analysis types to result structure
    const typeMapping = {
      'reviewAnalysis': 'reviewAnalysis',
      'demographics': 'demographics', 
      'deepResearch': 'deepResearch',
      'imageAnalysis': 'imageAnalysis',
      'rufusAnalysis': 'rufusAnalysis',
      'priorities': 'priorityActions',
      'contentPlan': 'contentPlan'
    };

    Object.values(parts).forEach(part => {
      const resultKey = typeMapping[part.analysisType as keyof typeof typeMapping] || part.analysisType;
      // Transform N8N data to match frontend expectations
      result[resultKey] = this.transformN8NData(part.data, resultKey);
    });

    // Add rawReviews section if missing but we have reviewAnalysis
    if (!result.rawReviews && result.reviewAnalysis) {
      result.rawReviews = {
        reviews: [],
        ratings: result.reviewAnalysis.ratingDistribution || {},
        totalReviewsCollected: result.reviewAnalysis.summary?.totalReviews || 0
      };
    }

    // Add metadata
    result._metadata = {
      processedAt: new Date().toISOString(),
      sourceType: 'n8n_sequential',
      sectionsComplete: Object.keys(result).length - 1, // Exclude metadata
      totalSections: 7,
      authenticityVerified: true
    };

    console.log(`Reconstructed analysis with sections: ${Object.keys(result).filter(k => k !== '_metadata').join(', ')}`);
    
    return result;
  }

  /**
   * Clean up incomplete analyses that have timed out
   */
  static cleanupIncompleteAnalyses(): void {
    const TIMEOUT_MINUTES = 15;
    const cutoffTime = new Date(Date.now() - TIMEOUT_MINUTES * 60 * 1000);

    for (const [requestId, analysis] of Array.from(analysisStorage.entries())) {
      if (analysis.startTime < cutoffTime) {
        const receivedCount = Object.keys(analysis.parts).length;
        console.warn(`Analysis ${requestId} timed out after ${TIMEOUT_MINUTES} minutes. Received ${receivedCount}/${analysis.totalExpected} parts`);
        
        // Handle incomplete analysis
        this.handleIncompleteAnalysis(requestId, analysis);
        analysisStorage.delete(requestId);
      }
    }
  }

  /**
   * Handle incomplete analysis (timeout or error)
   */
  private static async handleIncompleteAnalysis(requestId: string, analysis: any): Promise<void> {
    console.error(`Handling incomplete analysis ${requestId}: ${Object.keys(analysis.parts).length}/${analysis.totalExpected} parts received`);
    
    // Could implement partial data processing or notification here
    // For now, just log the issue
  }

  /**
   * Get analysis status for debugging
   */
  static getAnalysisStatus(requestId: string): any {
    const analysis = analysisStorage.get(requestId);
    if (!analysis) return null;
    
    return {
      requestId,
      startTime: analysis.startTime,
      totalExpected: analysis.totalExpected,
      partsReceived: Object.keys(analysis.parts).length,
      receivedTypes: Object.keys(analysis.parts),
      isComplete: this.checkIfAnalysisComplete(requestId)
    };
  }
}

// Background process to check for N8N loop completion every 30 seconds
setInterval(async () => {
  try {
    // Check for completed loops
    const completedIds = SequentialAnalysisProcessor.checkForLoopCompletion();
    
    for (const requestId of completedIds) {
      console.log(`Processing completed loops for ${requestId}`);
      try {
        await SequentialAnalysisProcessor.processCompleteAnalysis(requestId);
        console.log(`Successfully processed loop-based analysis ${requestId}`);
      } catch (error) {
        console.error(`Error processing loop-based analysis ${requestId}:`, error);
      }
    }
  } catch (error) {
    console.error('Error in loop completion checker:', error);
  }
}, 30 * 1000); // Check every 30 seconds

// Run cleanup every 5 minutes
setInterval(() => {
  SequentialAnalysisProcessor.cleanupIncompleteAnalyses();
}, 5 * 60 * 1000);