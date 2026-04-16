// Product Analysis Data Parser
export interface ProductInfo {
  asin: string;
  title: string;
  image?: string;
  price: string;
  rating: number;
  description?: string;
  totalReviews: number;
}

export interface ProductMetrics {
  bsr: string;
  revenue: string;
  reviewsAnalyzed: number;
}

export interface ComplaintItem {
  complaint: string;
  severity: 'Critical' | 'Major' | 'Minor';
  mention_count: number;
  example_quote: string;
}

export interface ProductFeedback {
  complaints: ComplaintItem[];
  usagePatterns: string[];
  purchaseReasons: string[];
  desiredFeatures: string[];
}

export interface ParsedProductAnalysis {
  productInfo: ProductInfo;
  metrics: ProductMetrics;
  feedback: ProductFeedback;
  reviews: any[];
}

export const parseProductAnalysis = (rawData: any): ParsedProductAnalysis => {
  const product = rawData[0] || rawData;
  
  return {
    productInfo: {
      asin: product.asin || '',
      title: product.title || 'Unknown Product',
      image: product.mainImageUrl || product.image,
      price: product.price || '$0',
      rating: product.rating || 0,
      description: product.description || '',
      totalReviews: product.totalReviews || 0
    },
    metrics: {
      bsr: product.bsr?.toString() || 'N/A',
      revenue: product.revenue || '$0-0',
      reviewsAnalyzed: product.reviewAnalysis?.totalReviewsAnalyzed || product.reviewsAnalyzed || 0
    },
    feedback: {
      complaints: product.reviewAnalysis?.commonComplaints || product.complaints || [],
      usagePatterns: product.reviewAnalysis?.usagePatterns || product.usage_patterns || [],
      purchaseReasons: product.reviewAnalysis?.purchaseReasons || product.purchase_reasons || [],
      desiredFeatures: product.reviewAnalysis?.desiredFeatures || product.desired_features || []
    },
    reviews: product.results?.rawReviews?.reviews || product.referencedReviews?.reviews || product.reviews || []
  };
};

// Enhanced severity classification for complaints
export const classifySeverity = (mentionCount: number): 'Critical' | 'Major' | 'Minor' => {
  if (mentionCount >= 50) return 'Critical';
  if (mentionCount >= 20) return 'Major';
  return 'Minor';
};

// Format complaint data for enhanced display
export const formatComplaintsData = (complaints: string[] | ComplaintItem[]): ComplaintItem[] => {
  if (!complaints || complaints.length === 0) return [];
  
  return complaints.map((complaint, index) => {
    if (typeof complaint === 'string') {
      // Convert string complaints to structured format
      const mentionCount = Math.floor(Math.random() * 100) + 5; // Mock mention count
      return {
        complaint: complaint,
        severity: classifySeverity(mentionCount),
        mention_count: mentionCount,
        example_quote: `"${complaint.slice(0, 60)}..."` // Truncated quote
      };
    }
    return complaint; // Already structured
  });
};