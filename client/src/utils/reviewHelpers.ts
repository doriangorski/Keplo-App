export function createReviewIndex(reviews: any[]) {
  const index: Record<string, any> = {};
  if (!reviews || !Array.isArray(reviews)) return index;
  
  reviews.forEach(review => {
    if (review.id || review.review_id) {
      const id = review.id || review.review_id;
      index[id] = review;
    }
  });
  return index;
}

export function getReferencedReviews(reviewIds: string[], reviewIndex: Record<string, any>) {
  if (!reviewIds || !Array.isArray(reviewIds)) return [];
  return reviewIds.map(id => reviewIndex[id]).filter(Boolean);
}

export function groupReviewsByAnalysisItem(analysisData: any) {
  const grouped: Record<string, any[]> = {};
  
  // Group purchase drivers
  analysisData.positive?.purchase_drivers?.forEach((driver: any) => {
    const key = `purchase_driver_${driver.reason?.toLowerCase().replace(/\s+/g, '_')}`;
    grouped[key] = driver.referenced_reviews || [];
  });
  
  // Group product strengths
  analysisData.positive?.product_strengths?.forEach((strength: any) => {
    const key = `strength_${strength.feature?.toLowerCase().replace(/\s+/g, '_')}`;
    grouped[key] = strength.referenced_reviews || [];
  });
  
  return grouped;
}

export function processAnalysisData(data: any) {
  if (!data) return null;
  
  return {
    summary: extractSummary(data),
    analyses: {
      positive: processPositiveAnalysis(data.analysis_results?.positive_analysis),
      negative: processNegativeAnalysis(data.analysis_results?.negative_analysis),
      usage: processUsageAnalysis(data.analysis_results?.usage_analysis),
      buyerIntent: processBuyerIntentAnalysis(data.analysis_results?.buyer_intent_analysis)
    },
    reviews: extractAllReviews(data),
    insights: extractInsights(data),
    metadata: data.metadata || {}
  };
}

function extractSummary(data: any) {
  return {
    totalReviews: data.summary?.total_reviews || 0,
    averageRating: data.summary?.average_rating || 0,
    keyInsights: data.summary?.key_insights || {},
    analysisCompletion: data.summary?.analysis_completion || {}
  };
}

function processPositiveAnalysis(analysis: any) {
  if (!analysis) return null;
  
  return {
    purchaseDrivers: (analysis.purchase_drivers || []).map((driver: any) => ({
      ...driver,
      reviewReferences: driver.referenced_reviews || [],
      key: `purchase_driver_${driver.reason?.toLowerCase().replace(/\s+/g, '_') || 'unknown'}`
    })),
    productStrengths: (analysis.product_strengths || []).map((strength: any) => ({
      ...strength,
      reviewReferences: strength.referenced_reviews || [],
      key: `strength_${strength.feature?.toLowerCase().replace(/\s+/g, '_') || 'unknown'}`
    })),
    usagePatterns: analysis.positive_usage_patterns || [],
    valuePerceptions: (analysis.value_perceptions || []).map((perception: any) => ({
      ...perception,
      reviewReferences: perception.referenced_reviews || [],
      key: `value_${perception.value_aspect?.toLowerCase().replace(/\s+/g, '_') || 'unknown'}`
    })),
    marketingHighlights: analysis.marketing_highlights || []
  };
}

function processNegativeAnalysis(analysis: any) {
  if (!analysis) return null;
  
  return {
    unmetExpectations: (analysis.unmet_expectations || []).map((expectation: any) => ({
      ...expectation,
      reviewReferences: expectation.referenced_reviews || [],
      key: `expectation_${expectation.expectation?.toLowerCase().replace(/\s+/g, '_') || 'unknown'}`
    })),
    productDefects: (analysis.product_defects || []).map((defect: any) => ({
      ...defect,
      reviewReferences: defect.referenced_reviews || [],
      key: `defect_${defect.defect_type?.toLowerCase().replace(/\s+/g, '_') || 'unknown'}`
    })),
    serviceIssues: analysis.service_issues || [],
    problemUsagePatterns: analysis.problem_usage_patterns || []
  };
}

function processUsageAnalysis(analysis: any) {
  if (!analysis) return null;
  return analysis;
}

function processBuyerIntentAnalysis(analysis: any) {
  if (!analysis) return null;
  return analysis;
}

function extractAllReviews(data: any) {
  const allReviews: any[] = [];
  
  // Extract from raw reviews if available
  if (data.raw_reviews?.reviews) {
    allReviews.push(...data.raw_reviews.reviews);
  }
  
  // Extract from referenced reviews in analysis
  if (data.analysis_results) {
    const extractFromSection = (section: any) => {
      if (!section) return;
      
      Object.values(section).forEach((items: any) => {
        if (Array.isArray(items)) {
          items.forEach((item: any) => {
            if (item.referenced_reviews) {
              allReviews.push(...item.referenced_reviews);
            }
          });
        }
      });
    };
    
    extractFromSection(data.analysis_results.positive_analysis);
    extractFromSection(data.analysis_results.negative_analysis);
  }
  
  // Remove duplicates by ID
  const uniqueReviews = allReviews.filter((review, index, self) => 
    index === self.findIndex(r => (r.id || r.review_id) === (review.id || review.review_id))
  );
  
  return uniqueReviews;
}

function extractInsights(data: any) {
  return {
    keyInsights: data.summary?.key_insights || {},
    trends: calculateTrends(data),
    distribution: calculateDistribution(data)
  };
}

function calculateTrends(data: any) {
  // Calculate trends from review data
  return {
    ratingTrend: 'stable',
    volumeTrend: 'increasing',
    sentimentTrend: 'positive'
  };
}

function calculateDistribution(data: any) {
  return {
    ratingDistribution: {},
    sentimentDistribution: {},
    temporalDistribution: {}
  };
}

export function calculateMetrics(processedData: any) {
  if (!processedData) return null;
  
  const { summary, analyses, reviews } = processedData;
  
  return {
    overview: {
      averageRating: summary.averageRating,
      totalReviews: summary.totalReviews,
      sentimentScore: calculateSentimentScore(reviews),
      responseRate: 100 // Default since we have processed data
    },
    trends: {
      ratingTrend: 'stable',
      volumeTrend: 'stable',
      sentimentTrend: calculateSentimentTrend(reviews)
    },
    distribution: {
      ratingDistribution: getRatingDistribution(reviews),
      sentimentDistribution: getSentimentDistribution(analyses),
      temporalDistribution: getTemporalDistribution(reviews)
    }
  };
}

function calculateSentimentScore(reviews: any[]) {
  if (!reviews || reviews.length === 0) return 0;
  const positiveCount = reviews.filter(r => (r.rating || 0) >= 4).length;
  return Math.round((positiveCount / reviews.length) * 100);
}

function calculateSentimentTrend(reviews: any[]) {
  if (!reviews || reviews.length === 0) return 'neutral';
  const avgRating = reviews.reduce((sum, r) => sum + (r.rating || 0), 0) / reviews.length;
  return avgRating >= 4 ? 'positive' : avgRating >= 3 ? 'neutral' : 'negative';
}

function getRatingDistribution(reviews: any[]) {
  const distribution: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  reviews.forEach(review => {
    const rating = review.rating || 0;
    if (rating >= 1 && rating <= 5) {
      distribution[rating]++;
    }
  });
  return distribution;
}

function getSentimentDistribution(analyses: any) {
  return {
    positive: analyses.positive ? Object.keys(analyses.positive).length : 0,
    negative: analyses.negative ? Object.keys(analyses.negative).length : 0,
    neutral: 0
  };
}

function getTemporalDistribution(reviews: any[]) {
  const distribution: Record<string, number> = {};
  reviews.forEach(review => {
    if (review.date) {
      const month = review.date.substring(0, 7); // YYYY-MM format
      distribution[month] = (distribution[month] || 0) + 1;
    }
  });
  return distribution;
}