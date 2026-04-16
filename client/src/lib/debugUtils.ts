// Debug utilities for data validation and error handling
export const DEBUG_MODE = import.meta.env.DEV || false;

export interface DataValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  data?: any;
}

export function validateAnalysisData(data: any): DataValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!data) {
    errors.push("Analysis data is null or undefined");
    return { isValid: false, errors, warnings };
  }

  // Check for required fields
  if (!data.asin) {
    errors.push("Missing ASIN field");
  }

  if (!data.results) {
    warnings.push("No results data available");
  } else {
    // Validate results structure
    try {
      const results = typeof data.results === 'string' ? JSON.parse(data.results) : data.results;
      
      // Check for critical sections
      const expectedSections = ['reviewAnalysis', 'rawReviews', 'contentPlan', 'demographics'];
      expectedSections.forEach(section => {
        if (!results[section]) {
          warnings.push(`Missing ${section} data`);
        }
      });

      // Validate review analysis structure
      if (results.reviewAnalysis) {
        if (!results.reviewAnalysis.summary) {
          warnings.push("Missing review analysis summary");
        }
        if (!results.reviewAnalysis.top_buy_reasons) {
          warnings.push("Missing top buy reasons");
        }
      }

      // Validate raw reviews structure
      if (results.rawReviews) {
        if (!Array.isArray(results.rawReviews.reviews)) {
          warnings.push("Reviews data is not an array");
        }
        if (!results.rawReviews.totalReviewsCollected) {
          warnings.push("Missing total reviews count");
        }
      }

    } catch (parseError) {
      errors.push(`Failed to parse results JSON: ${parseError}`);
    }
  }

  const isValid = errors.length === 0;
  return { isValid, errors, warnings, data };
}

export function debugLog(component: string, message: string, data?: any) {
  if (DEBUG_MODE) {
    console.group(`🐛 [${component}] ${message}`);
    if (data) {
      console.log("Data:", data);
    }
    console.groupEnd();
  }
}

export function logDataValidation(component: string, validation: DataValidationResult) {
  if (DEBUG_MODE) {
    console.group(`📊 [${component}] Data Validation`);
    console.log("Valid:", validation.isValid);
    
    if (validation.errors.length > 0) {
      console.error("Errors:", validation.errors);
    }
    
    if (validation.warnings.length > 0) {
      console.warn("Warnings:", validation.warnings);
    }
    
    console.groupEnd();
  }
}

export function createFallbackData(asin: string) {
  // Fallback data disabled - only use real N8N analysis results
  debugLog("FallbackData", `Fallback data disabled for ASIN: ${asin} - using real N8N data only`);
  
  return null;
}

export function withErrorBoundary<T>(
  fn: () => T,
  fallback: T,
  component: string
): T {
  try {
    return fn();
  } catch (error) {
    debugLog(component, `Error caught: ${error}`, error);
    console.error(`[${component}] Error:`, error);
    return fallback;
  }
}