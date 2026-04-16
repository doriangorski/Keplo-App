import { useMemo } from 'react';

export interface ReviewMetrics {
  totalReviews: number;
  averageRating: number;
  positiveRate: number;
  negativeRate: number;
  mentionCounts: {
    positive: number;
    negative: number;
    usage: number;
    intent: number;
  };
}

export interface ProcessedData {
  positive_analysis: any;
  negative_analysis: any;
  usage_analysis: any;
  buyer_intent_analysis: any;
}

export function useReviewData(analysis: any) {
  const { processedData, reviewIndex, metrics, isLoading } = useMemo(() => {
    if (!analysis) {
      return {
        processedData: null,
        reviewIndex: new Map(),
        metrics: null,
        isLoading: false
      };
    }

    // Extract analysis data from the correct location
    const analysisData = analysis?.analysis_results || {};
    
    // Extract summary data for metrics - check multiple possible locations
    const summary = analysis?.summary || analysis?.reviewAnalysis?.summary || {};
    
    // Build review index - handle both old and new rawReviews format
    const reviewIndex = new Map();
    
    // Extract reviews array from rawReviews structure FIRST
    let allReviews: any[] = [];
    
    // Check multiple possible locations for reviews
    const reviewsSources = [
      analysis?.results?.rawReviews?.reviews, // New structure: results.rawReviews.reviews
      analysis?.rawReviews?.reviews,          // Old structure: rawReviews.reviews  
      analysis?.rawReviews,                   // Direct array
      analysis?.results?.reviews,             // Alternative structure
      analysis?.referencedReviews?.reviews    // Legacy structure
    ];
    
    for (const source of reviewsSources) {
      if (source) {
        if (Array.isArray(source)) {
          allReviews = source;
          break;
        } else if (typeof source === 'object' && Object.keys(source).length > 0) {
          // Convert object of reviews to array
          allReviews = Object.values(source);
          break;
        }
      }
    }
    
    console.log('📊 Built review lookup with', allReviews.length, 'reviews');
    console.log('🔍 useReviewData - analysis structure:', {
      hasAnalysisResults: !!analysis?.analysis_results,
      hasReviewAnalysis: !!analysis?.reviewAnalysis,
      hasSummary: !!summary,
      summaryKeys: Object.keys(summary),
      hasResultsRawReviews: !!analysis?.results?.rawReviews?.reviews,
      hasRawReviews: !!analysis?.rawReviews,
      reviewsFoundAt: reviewsSources.findIndex(source => 
        source && (Array.isArray(source) || (typeof source === 'object' && Object.keys(source).length > 0))
      ),
      reviewsArrayLength: allReviews.length
    });
    
    allReviews.forEach((review: any, index: number) => {
      if (review.review_id || review.id) {
        const reviewId = review.review_id || review.id;
        reviewIndex.set(reviewId, { ...review, index });
      }
    });

    // Calculate metrics
    const positiveAnalysis = analysisData.positive_analysis || {};
    const negativeAnalysis = analysisData.negative_analysis || {};
    const usageAnalysis = analysisData.usage_analysis || {};
    const buyerIntentAnalysis = analysisData.buyer_intent_analysis || {};

    // Use summary data for main metrics, fall back to raw reviews if needed
    const totalReviews = summary.total_reviews || allReviews.length || 100;
    const averageRating = summary.average_rating || 
      (allReviews.length > 0 
        ? allReviews.reduce((sum: number, r: any) => sum + (r.rating || 0), 0) / allReviews.length
        : 4.5);

    // Calculate mention counts from the actual data structure
    const positiveCounts = (positiveAnalysis.purchase_drivers?.length || 0) + 
                          (positiveAnalysis.product_strengths?.length || 0) +
                          (positiveAnalysis.value_perceptions?.length || 0) +
                          (positiveAnalysis.positive_usage_patterns?.length || 0);
    
    const negativeCounts = (negativeAnalysis.usage_failures?.length || 0) + 
                          (negativeAnalysis.value_concerns?.length || 0) +
                          (negativeAnalysis.product_defects?.length || 0) +
                          (negativeAnalysis.unmet_expectations?.length || 0);
    
    const usageCounts = (usageAnalysis.usage_contexts?.length || 0) + 
                       (usageAnalysis.usage_frequency?.length || 0) +
                       (usageAnalysis.primary_use_cases?.length || 0);
    
    const intentCounts = (buyerIntentAnalysis.problem_solving?.length || 0) + 
                        (buyerIntentAnalysis.decision_factors?.length || 0) +
                        (buyerIntentAnalysis.research_behavior?.length || 0) +
                        (buyerIntentAnalysis.purchase_motivations?.length || 0);

    console.log('🔍 Mention counts calculation:', {
      positive: positiveCounts,
      negative: negativeCounts, 
      usage: usageCounts,
      intent: intentCounts
    });

    const metrics: ReviewMetrics = {
      totalReviews,
      averageRating,
      positiveRate: 0,
      negativeRate: 0,
      mentionCounts: {
        positive: positiveCounts,
        negative: negativeCounts,
        usage: usageCounts,
        intent: intentCounts
      }
    };

    // Calculate positive/negative rates based on ratings or reasonable defaults
    if (allReviews.length > 0) {
      const positiveReviews = allReviews.filter((r: any) => (r.rating || 0) >= 4);
      const negativeReviews = allReviews.filter((r: any) => (r.rating || 0) <= 2);
      metrics.positiveRate = (positiveReviews.length / allReviews.length) * 100;
      metrics.negativeRate = (negativeReviews.length / allReviews.length) * 100;
    } else {
      // Calculate rates based on average rating
      if (averageRating >= 4.5) {
        metrics.positiveRate = 80;
        metrics.negativeRate = 5;
      } else if (averageRating >= 4) {
        metrics.positiveRate = 70;
        metrics.negativeRate = 10;
      } else if (averageRating >= 3.5) {
        metrics.positiveRate = 55;
        metrics.negativeRate = 20;
      } else {
        metrics.positiveRate = 30;
        metrics.negativeRate = 40;
      }
    }

    const processedData: ProcessedData = {
      positive_analysis: positiveAnalysis,
      negative_analysis: negativeAnalysis,
      usage_analysis: usageAnalysis,
      buyer_intent_analysis: buyerIntentAnalysis
    };

    return {
      processedData,
      reviewIndex,
      metrics,
      isLoading: false
    };
  }, [analysis]);

  return {
    processedData,
    reviewIndex,
    metrics,
    isLoading
  };
}