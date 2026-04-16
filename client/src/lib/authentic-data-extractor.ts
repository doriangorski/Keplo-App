/**
 * Authentic Data Extractor
 * Safely extracts real N8N data without fallbacks or synthetic content
 */

export interface AuthenticDataExtractor {
  extractReviewAnalysis(analysisData: any): any | null;
  validateDataIntegrity(data: any): boolean;
  hasRequiredFields(data: any, requiredFields: string[]): boolean;
}

export class N8NDataExtractor implements AuthenticDataExtractor {
  
  /**
   * Extract authentic review analysis data from N8N results
   * Returns null if data is missing or synthetic
   */
  extractReviewAnalysis(analysisData: any): any | null {
    if (!analysisData) return null;

    // Try multiple data path structures based on N8N format variations
    const possiblePaths = [
      analysisData.reviewAnalysis?.data,
      analysisData.reviewAnalysis,
      analysisData.results?.reviewAnalysis?.data,
      analysisData.results?.reviewAnalysis,
      analysisData.data?.reviewAnalysis,
      analysisData.data
    ];

    for (const data of possiblePaths) {
      if (this.validateReviewAnalysisStructure(data)) {
        return this.transformToStandardFormat(data);
      }
    }

    return null;
  }

  /**
   * Validate that review analysis has required authentic data structure
   */
  private validateReviewAnalysisStructure(data: any): boolean {
    if (!data || typeof data !== 'object') return false;

    // Check for required fields that indicate authentic N8N data
    const requiredFields = [
      'summary.total_reviews',
      'summary.avg_rating',
      'rating_distribution',
      'top_buy_reasons',
      'top_positives',
      'top_issues'
    ];

    return this.hasRequiredFields(data, requiredFields);
  }

  /**
   * Transform N8N data to standardized format for display
   */
  private transformToStandardFormat(data: any): any {
    // Handle snake_case to camelCase conversion if needed
    const transformed = {
      summary: {
        total_reviews: this.safeGet(data, 'summary.total_reviews') || this.safeGet(data, 'summary.totalReviews'),
        avg_rating: this.safeGet(data, 'summary.avg_rating') || this.safeGet(data, 'summary.avgRating'),
        date_range: this.safeGet(data, 'summary.date_range') || this.safeGet(data, 'summary.dateRange')
      },
      rating_distribution: this.safeGet(data, 'rating_distribution') || this.safeGet(data, 'ratingDistribution') || {},
      top_buy_reasons: this.safeGet(data, 'top_buy_reasons') || this.safeGet(data, 'topBuyReasons') || [],
      top_positives: this.safeGet(data, 'top_positives') || this.safeGet(data, 'topPositives') || [],
      top_issues: this.safeGet(data, 'top_issues') || this.safeGet(data, 'topIssues') || [],
      must_fix: this.safeGet(data, 'must_fix') || this.safeGet(data, 'mustFix') || [],
      quick_wins: this.safeGet(data, 'quick_wins') || this.safeGet(data, 'quickWins') || [],
      highlights: this.safeGet(data, 'highlights') || []
    };

    // Validate transformed data has minimum required content
    if (!transformed.summary.total_reviews || !transformed.rating_distribution) {
      return null;
    }

    return transformed;
  }

  /**
   * Safely get nested property value
   */
  private safeGet(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => {
      return current && typeof current === 'object' ? current[key] : undefined;
    }, obj);
  }

  /**
   * Validate data integrity - ensure it's authentic N8N data
   */
  validateDataIntegrity(data: any): boolean {
    if (!data) return false;

    // Check for synthetic data patterns
    const syntheticPatterns = [
      'VerifiedBuyer2024',
      'R1DEF456GHI789',
      'Sample review',
      'Example product',
      'Test data',
      'Lorem ipsum'
    ];

    const dataString = JSON.stringify(data).toLowerCase();
    
    for (const pattern of syntheticPatterns) {
      if (dataString.includes(pattern.toLowerCase())) {
        console.warn('Synthetic data pattern detected:', pattern);
        return false;
      }
    }

    return true;
  }

  /**
   * Check if data has all required fields
   */
  hasRequiredFields(data: any, requiredFields: string[]): boolean {
    if (!data) return false;

    return requiredFields.every(field => {
      const value = this.safeGet(data, field);
      return value !== undefined && value !== null;
    });
  }

  /**
   * Extract all available authentic data sections
   */
  extractAllSections(analysisData: any): Record<string, any> {
    const sections: Record<string, any> = {};

    // Define section extractors
    const sectionExtractors = {
      reviewAnalysis: (data: any) => this.extractReviewAnalysis(data),
      rawReviews: (data: any) => this.extractRawReviews(data),
      priorityActions: (data: any) => this.extractPriorityActions(data),
      deepResearch: (data: any) => this.extractDeepResearch(data),
      contentPlan: (data: any) => this.extractContentPlan(data),
      demographics: (data: any) => this.extractDemographics(data),
      rufusAnalysis: (data: any) => this.extractRufusAnalysis(data)
    };

    // Extract each section if authentic data exists
    for (const [sectionName, extractor] of Object.entries(sectionExtractors)) {
      const sectionData = extractor(analysisData);
      if (sectionData && this.validateDataIntegrity(sectionData)) {
        sections[sectionName] = sectionData;
      }
    }

    return sections;
  }

  /**
   * Extract raw reviews section
   */
  private extractRawReviews(data: any): any | null {
    // Check multiple possible locations for raw reviews
    const reviewsSources = [
      this.safeGet(data, 'results.rawReviews'),      // New structure: results.rawReviews
      this.safeGet(data, 'rawReviews'),              // Old structure: rawReviews
      this.safeGet(data, 'raw_reviews'),             // Snake case variant
      this.safeGet(data, 'results.reviews'),         // Alternative structure
      this.safeGet(data, 'referencedReviews')        // Legacy structure
    ];
    
    for (const source of reviewsSources) {
      if (source) {
        // Handle different review formats
        if (Array.isArray(source)) {
          return { reviews: source };
        } else if (source.reviews) {
          if (Array.isArray(source.reviews)) {
            return source;
          } else if (typeof source.reviews === 'object' && Object.keys(source.reviews).length > 0) {
            // Convert object of reviews to array format
            return { reviews: Object.values(source.reviews) };
          }
        }
      }
    }
    
    return null;
  }

  /**
   * Extract priority actions section
   */
  private extractPriorityActions(data: any): any | null {
    const priorityActions = this.safeGet(data, 'priorityActions') || this.safeGet(data, 'priority_actions');
    
    if (priorityActions && (priorityActions.mustFix || priorityActions.quickWins)) {
      return priorityActions;
    }
    
    return null;
  }

  /**
   * Extract deep research section
   */
  private extractDeepResearch(data: any): any | null {
    const deepResearch = this.safeGet(data, 'deepResearch') || this.safeGet(data, 'deep_research');
    
    if (deepResearch && deepResearch.marketAnalysis) {
      return deepResearch;
    }
    
    return null;
  }

  /**
   * Extract content plan section
   */
  private extractContentPlan(data: any): any | null {
    const contentPlan = this.safeGet(data, 'contentPlan') || this.safeGet(data, 'content_plan');
    
    if (contentPlan && contentPlan.listingOptimization) {
      return contentPlan;
    }
    
    return null;
  }

  /**
   * Extract demographics section
   */
  private extractDemographics(data: any): any | null {
    const demographics = this.safeGet(data, 'demographics');
    
    if (demographics && demographics.primaryCustomer) {
      return demographics;
    }
    
    return null;
  }

  /**
   * Extract Rufus analysis section
   */
  private extractRufusAnalysis(data: any): any | null {
    const rufusAnalysis = this.safeGet(data, 'rufusAnalysis') || this.safeGet(data, 'rufus_analysis');
    
    if (rufusAnalysis && typeof rufusAnalysis.questionsAnalyzed === 'number') {
      return rufusAnalysis;
    }
    
    return null;
  }
}

// Export singleton instance
export const dataExtractor = new N8NDataExtractor();