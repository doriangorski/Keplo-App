import { storage } from "./storage";

/**
 * Analysis Coordinator - Single Source of Truth for Analysis Creation
 * Prevents duplicate analyses by coordinating between all webhook endpoints
 */

// Global analysis creation lock to prevent race conditions
const creationLocks = new Map<string, Promise<any>>();

export class AnalysisCoordinator {
  
  /**
   * Get or create analysis with comprehensive duplicate prevention
   * This is the ONLY method that should create new analyses
   */
  static async getOrCreateAnalysis(params: {
    userId: string;
    webhookId?: string;
    n8nId?: string;
    asin?: string;
    productInfo?: {
      asin: string;
      title: string;
      imageUrl: string;
      marketplace: string;
    };
  }): Promise<any> {
    const { userId, webhookId, n8nId, asin, productInfo } = params;
    const searchId = webhookId || n8nId || asin;
    
    // Prevent race conditions with locks
    if (searchId && creationLocks.has(searchId)) {
      console.log(`COORDINATOR: Waiting for existing creation process for ${searchId}`);
      return await creationLocks.get(searchId);
    }
    
    const creationPromise = this._internalGetOrCreate(params);
    if (searchId) {
      creationLocks.set(searchId, creationPromise);
    }
    
    try {
      const result = await creationPromise;
      return result;
    } finally {
      if (searchId) {
        creationLocks.delete(searchId);
      }
    }
  }
  
  private static async _internalGetOrCreate(params: {
    userId: string;
    webhookId?: string;
    n8nId?: string;
    asin?: string;
    productInfo?: {
      asin: string;
      title: string;
      imageUrl: string;
      marketplace: string;
    };
  }): Promise<any> {
    const { userId, webhookId, n8nId, asin, productInfo } = params;
    
    console.log(`COORDINATOR: Searching for analysis - WebhookID: ${webhookId}, N8NID: ${n8nId}, ASIN: ${asin}`);
    
    // 1. Search by webhook ID
    if (webhookId) {
      try {
        const existing = await storage.getAnalysisByWebhookId(webhookId);
        if (existing) {
          console.log(`COORDINATOR: Found existing analysis by webhook ID: ${existing.id}`);
          existing._isNewAnalysis = false;
          return existing;
        }
      } catch (error) {
        console.log("Webhook ID search failed, continuing");
      }
    }
    
    // 2. Search by N8N ID
    if (n8nId) {
      try {
        const existing = await storage.getAnalysisByN8NId(n8nId);
        if (existing) {
          console.log(`COORDINATOR: Found existing analysis by N8N ID: ${existing.id}`);
          existing._isNewAnalysis = false;
          return existing;
        }
      } catch (error) {
        console.log("N8N ID search failed, continuing");
      }
    }
    
    // 3. Search for any processing analysis OR same ASIN analysis for this user
    const userAnalyses = await storage.getAnalysesByUser(userId);
    
    // Only link to processing analyses if ASIN matches (for bulk uploads)
    const processingAnalysis = userAnalyses.find(a => 
      a.status === "processing" && (!asin || a.asin === asin)
    );
    if (processingAnalysis && asin && processingAnalysis.asin === asin) {
      console.log(`COORDINATOR: Found existing processing analysis for same ASIN: ${processingAnalysis.id}, linking to webhook`);
      
      // Update with webhook/N8N IDs
      if (webhookId) {
        await storage.updateAnalysisWebhookId(Number(processingAnalysis.id), webhookId);
      }
      if (n8nId) {
        try {
          await storage.updateAnalysisWithN8NId(Number(processingAnalysis.id), "processing", {}, n8nId);
        } catch (error) {
          console.log("N8N ID update method not available");
        }
      }
      
      processingAnalysis._isNewAnalysis = false;
      return processingAnalysis;
    }
    
    // ENHANCED: Check for same ASIN analysis created within last 30 minutes (extended window)
    if (asin && asin !== "PENDING_ASIN") {
      const recentSameAsin = userAnalyses.filter(a => {
        if (a.asin !== asin) return false;
        const createdTime = new Date(a.createdAt || 0).getTime();
        const now = new Date().getTime();
        const eighteenMinutes = 18 * 60 * 1000; // 18 minute timeout for consistency
        return (now - createdTime) < eighteenMinutes;
      });
      
      if (recentSameAsin.length > 0) {
        const mostRecent = recentSameAsin.sort((a, b) => 
          new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
        )[0];
        
        console.log(`COORDINATOR: Found recent same ASIN analysis ${mostRecent.id} for ${asin} within 13 minutes, preventing duplicate`);
        console.log(`COORDINATOR: Recent ASIN analyses for ${asin}: ${recentSameAsin.map(a => `ID:${a.id} Status:${a.status}`).join(', ')}`);
        
        // Update webhook ID and return existing analysis
        if (webhookId && !mostRecent.webhookId) {
          console.log(`COORDINATOR: Linking webhook ${webhookId} to existing analysis ${mostRecent.id} (no existing webhook)`);
          await storage.updateAnalysisWebhookId(Number(mostRecent.id), webhookId);
          mostRecent.webhookId = webhookId; // Update local object
        } else if (webhookId && mostRecent.webhookId) {
          console.log(`COORDINATOR: Analysis ${mostRecent.id} already has webhook ${mostRecent.webhookId}, not overwriting with ${webhookId}`);
        } else if (!webhookId) {
          console.log(`COORDINATOR: WARNING - No webhook ID provided for existing analysis ${mostRecent.id}`);
        }
        
        mostRecent._isNewAnalysis = false;
        return mostRecent;
      }
    }
    
    // Check for recently failed analyses (within last 13 minutes) that might be retrying
    const recentFailures = userAnalyses.filter(a => {
      if (a.status !== "failed") return false;
      const createdTime = new Date(a.createdAt || 0).getTime();
      const now = new Date().getTime();
      const thirteenMinutes = 13 * 60 * 1000;
      return (now - createdTime) < thirteenMinutes;
    });
    
    if (recentFailures.length > 0) {
      console.log(`COORDINATOR: Found ${recentFailures.length} recent failed analyses, preventing duplicate creation`);
      console.log(`COORDINATOR: Recent failures: ${recentFailures.map(a => a.id).join(', ')}`);
      
      // Return the most recent failed analysis and restart it
      const mostRecentFailure = recentFailures.sort((a, b) => 
        new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      )[0];
      
      console.log(`COORDINATOR: Restarting failed analysis ${mostRecentFailure.id} instead of creating duplicate`);
      
      // Update status back to processing and add webhook ID
      if (webhookId && !mostRecentFailure.webhookId) {
        console.log(`COORDINATOR: Assigning webhook ${webhookId} to restarted failed analysis ${mostRecentFailure.id}`);
        await storage.updateAnalysisWebhookId(Number(mostRecentFailure.id), webhookId);
        mostRecentFailure.webhookId = webhookId; // Update local object
      } else if (webhookId && mostRecentFailure.webhookId) {
        console.log(`COORDINATOR: Failed analysis ${mostRecentFailure.id} already has webhook ${mostRecentFailure.webhookId}`);
      }
      
      // Update status to processing (restart the analysis)
      try {
        await storage.updateAnalysisStatus(Number(mostRecentFailure.id), "processing");
      } catch (error) {
        console.log("Analysis status update method not available");
      }
      
      mostRecentFailure._isNewAnalysis = false;
      return mostRecentFailure;
    }
    
    // 4. ONLY NOW create new analysis - no existing ones found
    console.log(`COORDINATOR: Creating new analysis - no existing processing analysis found`);
    console.log(`COORDINATOR: Webhook ID for new analysis: ${webhookId || 'NULL'}`);
    
    const newAnalysis = await storage.createAnalysis({
      userId,
      asin: productInfo?.asin || asin || `NEW_${Date.now()}`,
      marketplace: productInfo?.marketplace || "us",
      status: "processing",
      webhookId: webhookId, // Ensure webhook ID is included in creation
      productTitle: productInfo?.title,
      productImageUrl: productInfo?.imageUrl,
      reviewAmount: productInfo?.reviewAmount || 100,
      results: { reviewAmount: productInfo?.reviewAmount || 100 }
    });
    
    console.log(`COORDINATOR: Created new analysis ID: ${newAnalysis.id}`);
    // Mark this analysis as newly created for token deduction
    newAnalysis._isNewAnalysis = true;
    return newAnalysis;
  }
  
  /**
   * Check if user has any processing analyses
   */
  static async hasProcessingAnalysis(userId: string): Promise<boolean> {
    const userAnalyses = await storage.getAnalysesByUser(userId);
    return userAnalyses.some(a => a.status === "processing");
  }
  
  /**
   * Get most recent processing analysis for user
   */
  static async getMostRecentProcessingAnalysis(userId: string): Promise<any | null> {
    const userAnalyses = await storage.getAnalysesByUser(userId);
    const processing = userAnalyses.filter(a => a.status === "processing");
    
    if (processing.length === 0) return null;
    
    // Return most recent
    return processing.sort((a, b) => 
      new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    )[0];
  }
}