/**
 * Analysis Receiver System for Individual Analysis Types
 * Handles separate HTTP requests for each analysis type from N8N
 */

import { storage } from './storage';

export interface AnalysisTypeData {
  analysisId: string;
  asin: string;
  marketplace: string;
  analysisType: 'positive' | 'negative' | 'usage' | 'buyer_intent' | 'demographics' | 'deep_research' | 'rufus' | 'image_analysis' | 'priorities' | 'content_plan';
  data: any;
  metadata?: {
    processingTime?: number;
    nodeId?: string;
    timestamp?: string;
  };
}

export interface AnalysisProgress {
  analysisId: string;
  receivedTypes: string[];
  expectedTypes: string[];
  isComplete: boolean;
  startedAt: Date;
  completedAt?: Date;
}

// In-memory tracking of analysis progress
const analysisProgressMap = new Map<string, AnalysisProgress>();

// Expected analysis types for a complete analysis
const EXPECTED_ANALYSIS_TYPES = [
  'positive',
  'negative', 
  'usage',
  'buyer_intent',
  'demographics',
  'deep_research',
  'rufus',
  'image_analysis',
  'priorities',
  'content_plan'
];

/**
 * Initialize tracking for a new analysis
 */
export function initializeAnalysisTracking(analysisId: string): AnalysisProgress {
  const progress: AnalysisProgress = {
    analysisId,
    receivedTypes: [],
    expectedTypes: [...EXPECTED_ANALYSIS_TYPES],
    isComplete: false,
    startedAt: new Date()
  };
  
  analysisProgressMap.set(analysisId, progress);
  console.log(`🔄 Analysis tracking initialized for ${analysisId}`);
  return progress;
}

/**
 * Process incoming analysis type data
 */
export async function processAnalysisType(data: AnalysisTypeData): Promise<{
  success: boolean;
  progress: AnalysisProgress;
  message: string;
}> {
  try {
    const { analysisId, analysisType, data: analysisData } = data;
    
    console.log(`📨 Received ${analysisType} analysis for ${analysisId}`);
    
    // Get or create progress tracking
    let progress = analysisProgressMap.get(analysisId);
    if (!progress) {
      progress = initializeAnalysisTracking(analysisId);
    }
    
    // Store the analysis data
    await storeAnalysisTypeData(analysisId, analysisType, analysisData);
    
    // Update progress tracking
    if (!progress.receivedTypes.includes(analysisType)) {
      progress.receivedTypes.push(analysisType);
    }
    
    // Check if analysis is complete
    const isComplete = progress.expectedTypes.every(type => 
      progress.receivedTypes.includes(type)
    );
    
    if (isComplete && !progress.isComplete) {
      progress.isComplete = true;
      progress.completedAt = new Date();
      
      // Compile and finalize the complete analysis
      await finalizeCompleteAnalysis(analysisId);
      
      console.log(`✅ Analysis ${analysisId} completed with all ${progress.receivedTypes.length} types`);
      
      // Clean up progress tracking
      analysisProgressMap.delete(analysisId);
      
      return {
        success: true,
        progress,
        message: `Analysis completed successfully with all ${progress.receivedTypes.length} analysis types`
      };
    }
    
    console.log(`🔄 Analysis ${analysisId} progress: ${progress.receivedTypes.length}/${progress.expectedTypes.length} types received`);
    
    return {
      success: true,
      progress,
      message: `Analysis type ${analysisType} processed. ${progress.receivedTypes.length}/${progress.expectedTypes.length} types completed.`
    };
    
  } catch (error) {
    console.error('❌ Error processing analysis type:', error);
    return {
      success: false,
      progress: analysisProgressMap.get(data.analysisId) || initializeAnalysisTracking(data.analysisId),
      message: `Error processing ${data.analysisType}: ${error.message}`
    };
  }
}

/**
 * Store individual analysis type data
 */
async function storeAnalysisTypeData(analysisId: string, analysisType: string, data: any): Promise<void> {
  try {
    // Store in analysis_type_data table
    await storage.storeAnalysisTypeData({
      analysisId,
      analysisType,
      data: data
    });
    
    console.log(`💾 Stored ${analysisType} data for analysis ${analysisId}`);
  } catch (error) {
    console.error(`❌ Failed to store ${analysisType} data:`, error);
    throw error;
  }
}

/**
 * Compile all analysis types into final comprehensive analysis
 */
async function finalizeCompleteAnalysis(analysisId: string): Promise<void> {
  try {
    console.log(`🔄 Finalizing complete analysis for ${analysisId}`);
    
    // Retrieve all analysis type data
    const allTypeData = await storage.getAnalysisTypeData(analysisId);
    
    // Get raw reviews data for review ID transformation
    const analysis = await storage.getAnalysis(analysisId);
    const rawReviews = analysis?.results?.rawReviews || [];
    console.log(`📝 Found ${rawReviews.length} raw reviews for review ID transformation`);
    
    // Transform into comprehensive analysis format with review ID to review content mapping
    const comprehensiveAnalysis = compileAnalysisData(allTypeData, rawReviews);
    
    // Update the main analysis record (if it exists)
    const updateResult = await storage.updateAnalysisResults(analysisId, {
      status: 'completed',
      results: {
        comprehensiveAnalysis,
        receivedAt: new Date().toISOString(),
        compiledFromSeparateTypes: true
      }
    });
    
    if (updateResult) {
      console.log(`✅ Main analysis record ${analysisId} updated successfully`);
    } else {
      console.log(`⚠️ Analysis ${analysisId} finalized but main record not updated (test case)`);
    }
    
    console.log(`✅ Analysis ${analysisId} finalized and saved to database`);
    
  } catch (error) {
    console.error(`❌ Failed to finalize analysis ${analysisId}:`, error);
    throw error;
  }
}

/**
 * Transform review_ids to referenced_reviews using raw review data
 */
function transformReviewIds(analysisData: any, rawReviews: any[]): any {
  if (!analysisData || !rawReviews || rawReviews.length === 0) {
    return analysisData;
  }
  
  // Create review lookup map
  const reviewMap = new Map();
  rawReviews.forEach(review => {
    if (review.id) {
      reviewMap.set(review.id, review);
    }
  });
  
  // Recursive function to transform any object with review_ids
  function transformObject(obj: any): any {
    if (Array.isArray(obj)) {
      return obj.map(transformObject);
    }
    
    if (obj && typeof obj === 'object') {
      const transformed = { ...obj };
      
      // Transform review_ids to referenced_reviews
      if (obj.review_ids && Array.isArray(obj.review_ids)) {
        transformed.referenced_reviews = obj.review_ids
          .map((reviewId: string) => reviewMap.get(reviewId))
          .filter(Boolean) // Remove any null/undefined reviews
          .map((review: any) => ({
            id: review.id,
            content: review.content || review.text || '',
            author: review.author || 'Amazon Customer',
            rating: review.rating || 5,
            verified: review.verified || false,
            date: review.date,
            title: review.title || ''
          }));
        
        console.log(`🔄 Transformed ${obj.review_ids.length} review IDs to ${transformed.referenced_reviews.length} referenced reviews`);
      }
      
      // Recursively transform nested objects
      for (const key in transformed) {
        if (key !== 'review_ids') { // Skip the original review_ids array
          transformed[key] = transformObject(transformed[key]);
        }
      }
      
      return transformed;
    }
    
    return obj;
  }
  
  return transformObject(analysisData);
}

/**
 * Compile separate analysis types into comprehensive format
 */
function compileAnalysisData(typeDataArray: any[], rawReviews: any[] = []): any {
  const compiledData: any = {
    analysis_results: {},
    processing_metadata: {
      compiled_from_separate_types: true,
      received_types: [],
      compilation_timestamp: new Date().toISOString()
    }
  };
  
  for (const typeData of typeDataArray) {
    const { analysisType, data } = typeData;
    compiledData.processing_metadata.received_types.push(analysisType);
    
    try {
      let parsedData;
      if (typeof data === 'string') {
        // Implement robust JSON parsing with malformed review ID cleanup
        parsedData = parseWithReviewIdFix(data);
      } else {
        parsedData = data;
      }
      
      // Transform review_ids to referenced_reviews before storing
      const transformedData = transformReviewIds(parsedData, rawReviews);
      
      // Map analysis types to comprehensive analysis structure
      switch (analysisType) {
        case 'positive':
          compiledData.analysis_results.positive_analysis = transformedData;
          break;
        case 'negative':
          compiledData.analysis_results.negative_analysis = transformedData;
          break;
        case 'usage':
          compiledData.analysis_results.usage_analysis = transformedData;
          break;
        case 'buyer_intent':
          compiledData.analysis_results.buyer_intent_analysis = transformedData;
          break;
        case 'demographics':
          compiledData.demographics = transformedData;
          break;
        case 'deep_research':
          compiledData.deep_research = transformedData;
          break;
        case 'rufus':
          compiledData.rufus_analysis = transformedData;
          break;
        case 'image_analysis':
          compiledData.image_analysis = transformedData;
          break;
        case 'priorities':
          compiledData.priority_actions = transformedData;
          break;
        case 'content_plan':
          compiledData.content_plan = transformedData;
          break;
        default:
          console.warn(`⚠️ Unknown analysis type: ${analysisType}`);
          compiledData.analysis_results[analysisType] = transformedData;
      }
    } catch (error) {
      console.error(`❌ Failed to parse data for ${analysisType}:`, error);
    }
  }
  
  return compiledData;
}

/**
 * Robust JSON parser that fixes malformed review IDs from N8N
 */
function parseWithReviewIdFix(jsonString: string): any {
  try {
    // First, try normal JSON parsing
    return JSON.parse(jsonString);
  } catch (initialError) {
    console.log(`🔧 JSON parsing failed, attempting review ID cleanup...`);
    
    try {
      // Fix malformed review IDs by adding quotes around unquoted review IDs
      // Pattern: finds array elements that look like review IDs but aren't quoted
      let fixedJson = jsonString;
      
      // Fix pattern: ["quoted_id", unquoted_id, "another_quoted"] -> ["quoted_id", "unquoted_id", "another_quoted"]
      // This regex finds review IDs in arrays that are missing quotes
      fixedJson = fixedJson.replace(
        /(\[(?:"[^"]*",?\s*)*\s*)([A-Z0-9]{10,20})(\s*(?:,\s*(?:"[^"]*"|[A-Z0-9]{10,20}))*\s*\])/g,
        (match, before, unquotedId, after) => {
          console.log(`🔧 Fixing unquoted review ID: ${unquotedId}`);
          return before + `"${unquotedId}"` + after;
        }
      );
      
      // Additional pattern for review IDs at the end of arrays without trailing comma
      fixedJson = fixedJson.replace(
        /,\s*([A-Z0-9]{10,20})\s*(\])/g,
        (match, unquotedId, bracket) => {
          console.log(`🔧 Fixing trailing unquoted review ID: ${unquotedId}`);
          return `, "${unquotedId}"${bracket}`;
        }
      );
      
      // Try parsing the fixed JSON
      const result = JSON.parse(fixedJson);
      console.log(`✅ Successfully parsed JSON after review ID cleanup`);
      return result;
      
    } catch (secondError) {
      console.error(`❌ JSON parsing failed even after cleanup:`, secondError.message);
      console.error(`Original error:`, initialError.message);
      
      // Return error object with raw data for manual inspection
      return {
        error: `JSON parsing failed: ${secondError.message}`,
        success: false,
        processed_at: new Date().toISOString(),
        raw_response: jsonString,
        analysis_type: 'parsing_failed'
      };
    }
  }
}

/**
 * Recovery function to fix analyses with malformed JSON parsing errors
 */
export async function recoverMalformedAnalysisData(analysisId: string): Promise<boolean> {
  try {
    console.log(`🔧 Attempting to recover malformed data for analysis ${analysisId}`);
    
    const analysis = await storage.getAnalysisById(analysisId.toString());
    if (!analysis) {
      console.log(`❌ Analysis ${analysisId} not found`);
      return false;
    }
    
    const results = analysis.results;
    let hasRecoveredData = false;
    const recoveredData: any = { ...results };
    
    // Check each analysis field for parsing errors and attempt recovery
    const fieldsToCheck = ['positiveMentions', 'negativeMentions', 'usagePatterns', 'buyerIntent'];
    
    for (const field of fieldsToCheck) {
      if (results[field]?.error && results[field]?.raw_response) {
        console.log(`🔧 Attempting to recover ${field} data...`);
        
        try {
          const recoveredFieldData = parseWithReviewIdFix(results[field].raw_response);
          
          if (recoveredFieldData && !recoveredFieldData.error) {
            recoveredData[field] = recoveredFieldData;
            hasRecoveredData = true;
            console.log(`✅ Successfully recovered ${field} data`);
          } else {
            console.log(`❌ Failed to recover ${field} data`);
          }
        } catch (error) {
          console.log(`❌ Recovery failed for ${field}:`, error.message);
        }
      }
    }
    
    if (hasRecoveredData) {
      // Update the analysis with recovered data
      await storage.updateAnalysisResults(analysisId.toString(), recoveredData);
      console.log(`✅ Analysis ${analysisId} updated with recovered data`);
      return true;
    } else {
      console.log(`⚠️ No recoverable data found for analysis ${analysisId}`);
      return false;
    }
    
  } catch (error) {
    console.error(`❌ Error recovering analysis ${analysisId}:`, error);
    return false;
  }
}

/**
 * Get analysis progress status
 */
export function getAnalysisProgress(analysisId: string): AnalysisProgress | null {
  return analysisProgressMap.get(analysisId) || null;
}

/**
 * Clean up stale progress tracking (older than 2 hours)
 */
export function cleanupStaleProgress(): void {
  const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
  
  for (const [analysisId, progress] of analysisProgressMap.entries()) {
    if (progress.startedAt < twoHoursAgo) {
      console.log(`🧹 Cleaning up stale progress for analysis ${analysisId}`);
      analysisProgressMap.delete(analysisId);
    }
  }
}

// Clean up stale progress every hour
setInterval(cleanupStaleProgress, 60 * 60 * 1000);