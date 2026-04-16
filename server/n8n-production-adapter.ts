/**
 * N8N Production Data Adapter
 * Alternative solution for N8N data retrieval in production environment
 * Handles multiple data sources and fallback mechanisms
 */

import { storage } from './storage';

interface N8NProductionConfig {
  enablePolling: boolean;
  enableWebhooks: boolean;
  enableGoogleSheets: boolean;
  enableDirectAPI: boolean;
}

interface AnalysisDataSource {
  type: 'webhook' | 'sheets' | 'api' | 'polling';
  priority: number;
  enabled: boolean;
}

class N8NProductionAdapter {
  private config: N8NProductionConfig;
  private dataSources: AnalysisDataSource[];

  constructor() {
    this.config = {
      enablePolling: true,
      enableWebhooks: true,
      enableGoogleSheets: true,
      enableDirectAPI: false
    };

    this.dataSources = [
      { type: 'webhook', priority: 1, enabled: true },
      { type: 'sheets', priority: 2, enabled: true },
      { type: 'api', priority: 3, enabled: false },
      { type: 'polling', priority: 4, enabled: true }
    ];
  }

  /**
   * Google Sheets Based Data Retrieval
   * Alternative method when webhooks fail in production
   */
  async retrieveFromGoogleSheets(analysisId: number): Promise<any> {
    try {
      console.log(`📊 Attempting Google Sheets retrieval for analysis ${analysisId}`);
      
      // Import Google Sheets service
      const { fetchCompletedAnalysisData } = await import('./googleSheets');
      
      // Fetch data from designated results sheet
      const sheetData = await fetchCompletedAnalysisData(analysisId);
      
      if (sheetData && Object.keys(sheetData).length > 0) {
        console.log(`✅ Retrieved analysis data from Google Sheets for ${analysisId}`);
        return {
          source: 'google_sheets',
          data: sheetData,
          retrievedAt: new Date().toISOString(),
          analysisId
        };
      }
      
      return null;
    } catch (error) {
      console.error(`❌ Google Sheets retrieval failed for analysis ${analysisId}:`, error);
      return null;
    }
  }

  /**
   * Polling-based Data Retrieval
   * Polls external N8N status endpoints for completion
   */
  async retrieveByPolling(analysisId: number): Promise<any> {
    try {
      console.log(`🔄 Starting polling retrieval for analysis ${analysisId}`);
      
      const maxAttempts = 36; // 18 minutes at 30-second intervals
      const pollInterval = 30000; // 30 seconds
      
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
          // Check multiple N8N status endpoints
          const statusEndpoints = [
            `https://keplo.app.n8n.cloud/webhook/status/${analysisId}`,
            `https://keplo.app.n8n.cloud/api/executions/status/${analysisId}`,
            `https://api.n8n.cloud/workflows/status/${analysisId}`
          ];

          for (const endpoint of statusEndpoints) {
            try {
              const response = await fetch(endpoint, {
                method: 'GET',
                headers: {
                  'Content-Type': 'application/json',
                  'User-Agent': 'Keplo-Production-Adapter/1.0'
                },
                timeout: 10000
              });

              if (response.ok) {
                const data = await response.json();
                if (data.status === 'completed' && data.results) {
                  console.log(`✅ Polling retrieval successful for analysis ${analysisId}`);
                  return {
                    source: 'polling',
                    data: data.results,
                    retrievedAt: new Date().toISOString(),
                    analysisId,
                    endpoint
                  };
                }
              }
            } catch (endpointError) {
              console.log(`Polling endpoint ${endpoint} failed, trying next...`);
            }
          }

          // Wait before next attempt
          if (attempt < maxAttempts) {
            await new Promise(resolve => setTimeout(resolve, pollInterval));
          }
        } catch (attemptError) {
          console.log(`Polling attempt ${attempt} failed:`, attemptError.message);
        }
      }
      
      console.log(`❌ Polling retrieval timed out for analysis ${analysisId}`);
      return null;
    } catch (error) {
      console.error(`❌ Polling retrieval failed for analysis ${analysisId}:`, error);
      return null;
    }
  }

  /**
   * Database-based Data Check
   * Checks if data was already received through other means
   */
  async checkDatabaseForCompletion(analysisId: number): Promise<any> {
    try {
      const analysis = await storage.getAnalysis(analysisId);
      
      if (analysis && analysis.status === 'completed' && analysis.results) {
        console.log(`✅ Analysis ${analysisId} already completed in database`);
        return {
          source: 'database',
          data: analysis.results,
          retrievedAt: new Date().toISOString(),
          analysisId
        };
      }
      
      return null;
    } catch (error) {
      console.error(`❌ Database check failed for analysis ${analysisId}:`, error);
      return null;
    }
  }

  /**
   * Multi-source Data Retrieval
   * Attempts multiple methods in priority order
   */
  async retrieveAnalysisData(analysisId: number): Promise<any> {
    console.log(`🔍 Starting multi-source data retrieval for analysis ${analysisId}`);
    
    const enabledSources = this.dataSources
      .filter(source => source.enabled)
      .sort((a, b) => a.priority - b.priority);

    for (const source of enabledSources) {
      try {
        let result = null;

        switch (source.type) {
          case 'webhook':
            // Check if webhook already delivered data
            result = await this.checkDatabaseForCompletion(analysisId);
            break;
            
          case 'sheets':
            result = await this.retrieveFromGoogleSheets(analysisId);
            break;
            
          case 'polling':
            result = await this.retrieveByPolling(analysisId);
            break;
            
          case 'api':
            // Direct API calls to N8N (if enabled)
            break;
        }

        if (result && result.data) {
          console.log(`✅ Successfully retrieved data via ${source.type} for analysis ${analysisId}`);
          
          // Update analysis in database if not already completed
          if (source.type !== 'webhook') {
            await storage.updateAnalysisStatus(analysisId, 'completed', result.data);
          }
          
          return result;
        }
      } catch (sourceError) {
        console.error(`❌ ${source.type} retrieval failed:`, sourceError);
      }
    }

    console.log(`❌ All retrieval methods failed for analysis ${analysisId}`);
    return null;
  }

  /**
   * Background Data Sync
   * Continuously checks for pending analyses and attempts retrieval
   */
  async startBackgroundSync(): Promise<void> {
    console.log('🔄 Starting N8N production background sync...');
    
    const syncInterval = 60000; // 1 minute
    
    setInterval(async () => {
      try {
        // Get all processing analyses
        const processingAnalyses = await storage.getProcessingAnalyses();
        
        for (const analysis of processingAnalyses) {
          // Skip if analysis is too recent (< 5 minutes)
          const analysisAge = Date.now() - new Date(analysis.createdAt || analysis.processingStartedAt).getTime();
          if (analysisAge < 300000) continue; // 5 minutes
          
          console.log(`🔍 Background sync checking analysis ${analysis.id}`);
          const result = await this.retrieveAnalysisData(analysis.id);
          
          if (result) {
            console.log(`✅ Background sync completed analysis ${analysis.id} via ${result.source}`);
          }
        }
      } catch (syncError) {
        console.error('❌ Background sync error:', syncError);
      }
    }, syncInterval);
  }
}

// Export singleton instance
export const n8nProductionAdapter = new N8NProductionAdapter();

// Export individual functions for direct use
export async function retrieveN8NDataProduction(analysisId: number) {
  return n8nProductionAdapter.retrieveAnalysisData(analysisId);
}

export async function startN8NBackgroundSync() {
  return n8nProductionAdapter.startBackgroundSync();
}