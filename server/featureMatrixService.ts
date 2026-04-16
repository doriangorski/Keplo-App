import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export interface ProductFeature {
  feature: string;
  category: "quality" | "usability" | "design" | "pricing" | "performance" | "other";
  isPresent: boolean;
  mentions: number;
  sentiment: "positive" | "negative" | "neutral";
  impact: "high" | "medium" | "low";
  examples?: string[];
}

export interface ProductMetrics {
  asin: string;
  title: string;
  price: string;
  rating: number;
  totalReviews: number;
  bsr?: string;
  revenue?: string;
  reviewVelocity?: number;
  pricePoint: "budget" | "mid-range" | "premium";
}

export interface FeatureCorrelation {
  feature: string;
  category: string;
  salesImpact: number; // -1 to 1 correlation with revenue/BSR
  reviewImpact: number; // -1 to 1 correlation with rating
  significanceLevel: "critical" | "important" | "moderate" | "minimal";
  explanation: string;
  recommendedAction: string;
}

export interface FeatureMatrixAnalysis {
  products: Array<{
    metrics: ProductMetrics;
    features: ProductFeature[];
  }>;
  featureCorrelations: FeatureCorrelation[];
  keyInsights: {
    criticalSuccessFactors: string[];
    competitiveAdvantages: string[];
    marketGaps: string[];
    pricingInsights: string[];
  };
  recommendations: {
    featurePriorities: string[];
    competitiveStrategies: string[];
    marketingFocus: string[];
  };
}

export class FeatureMatrixService {
  
  /**
   * Extract product features from analysis data using AI
   */
  async extractProductFeatures(analysis: any): Promise<ProductFeature[]> {
    if (!analysis?.reviewAnalysis && !analysis?.rawReviews) {
      return [];
    }

    // Combine all available analysis data for comprehensive feature extraction
    const analysisContext = {
      positiveAnalysis: analysis.analysis_results?.positive_analysis || {},
      negativeAnalysis: analysis.analysis_results?.negative_analysis || {},
      usageAnalysis: analysis.analysis_results?.usage_analysis || {},
      buyerIntentAnalysis: analysis.analysis_results?.buyer_intent_analysis || {},
      reviewAnalysis: analysis.reviewAnalysis || {},
      priorityActions: analysis.priorityActions || {},
      deepResearch: analysis.deepResearch || {}
    };

    const prompt = `Analyze the following product data and extract ALL specific product features mentioned by customers. Focus on tangible, measurable attributes and capabilities.

Product Analysis Data:
${JSON.stringify(analysisContext, null, 2)}

Extract features in these categories:
- Quality: Build materials, durability, construction
- Usability: Ease of use, ergonomics, functionality
- Design: Aesthetics, size, form factor
- Performance: Effectiveness, speed, reliability
- Other: Any unique selling points or capabilities

For each feature, determine:
1. Feature name (be specific, e.g. "Stainless steel construction" not "Good quality")
2. Category
3. Mention frequency (how often discussed)
4. Overall sentiment (positive/negative/neutral)
5. Perceived impact on purchase decision (high/medium/low)
6. Example customer quotes if available

Return a JSON array of features with this structure:
{
  "features": [
    {
      "feature": "Specific feature name",
      "category": "quality|usability|design|performance|other",
      "isPresent": true,
      "mentions": number_of_mentions,
      "sentiment": "positive|negative|neutral",
      "impact": "high|medium|low",
      "examples": ["quote1", "quote2"]
    }
  ]
}

Be comprehensive but precise. Focus on features that actually influence customer decisions.`;

    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" },
        temperature: 0.3,
      });

      const result = JSON.parse(response.choices[0].message.content || '{"features": []}');
      return result.features || [];
    } catch (error) {
      console.error('Error extracting product features:', error);
      return [];
    }
  }

  /**
   * Generate product metrics from analysis data
   */
  generateProductMetrics(analysis: any): ProductMetrics {
    const title = analysis.productTitle || analysis.title || `Product ${analysis.asin}`;
    const price = this.extractPrice(analysis);
    const rating = analysis.reviewAnalysis?.summary?.avgRating || analysis.rating || 0;
    const totalReviews = analysis.reviewAnalysis?.summary?.totalReviews || analysis.totalReviews || 0;
    
    return {
      asin: analysis.asin,
      title: title.substring(0, 80) + (title.length > 80 ? '...' : ''),
      price,
      rating,
      totalReviews,
      bsr: analysis.bsr,
      revenue: analysis.revenue,
      reviewVelocity: this.calculateReviewVelocity(analysis),
      pricePoint: this.categorizePricePoint(price)
    };
  }

  /**
   * Perform comprehensive feature correlation analysis
   */
  async analyzeFeatureCorrelations(
    products: Array<{ metrics: ProductMetrics; features: ProductFeature[] }>
  ): Promise<{ correlations: FeatureCorrelation[]; insights: any; recommendations: any }> {
    
    // Create feature matrix data for analysis
    const matrixData = this.createFeatureMatrix(products);
    
    const prompt = `Analyze this product feature matrix to identify correlations between features and business success metrics.

Product Matrix Data:
${JSON.stringify(matrixData, null, 2)}

Business Metrics Available:
- Rating (1-5 stars)
- Total Reviews (volume indicator)
- Revenue (when available)
- BSR (Best Seller Rank - lower is better)
- Price Point (budget/mid-range/premium)

Perform statistical and logical analysis to determine:

1. FEATURE CORRELATIONS:
For each unique feature across all products, calculate:
- Sales Impact: How does this feature correlate with revenue/BSR success?
- Review Impact: How does this feature correlate with higher ratings?
- Significance Level: How critical is this feature for success?

2. KEY INSIGHTS:
- Critical Success Factors: Features that strongly correlate with success
- Competitive Advantages: Features that differentiate top performers
- Market Gaps: Missing features that could be opportunities
- Pricing Insights: How features justify price premiums

3. STRATEGIC RECOMMENDATIONS:
- Feature Priorities: What to focus on for product development
- Competitive Strategies: How to position against competitors
- Marketing Focus: Which features to emphasize in marketing

Return comprehensive analysis in this JSON structure:
{
  "featureCorrelations": [
    {
      "feature": "feature name",
      "category": "category",
      "salesImpact": -1 to 1 correlation score,
      "reviewImpact": -1 to 1 correlation score,
      "significanceLevel": "critical|important|moderate|minimal",
      "explanation": "detailed explanation of correlation",
      "recommendedAction": "specific action recommendation"
    }
  ],
  "keyInsights": {
    "criticalSuccessFactors": ["factor1", "factor2"],
    "competitiveAdvantages": ["advantage1", "advantage2"],
    "marketGaps": ["gap1", "gap2"],
    "pricingInsights": ["insight1", "insight2"]
  },
  "recommendations": {
    "featurePriorities": ["priority1", "priority2"],
    "competitiveStrategies": ["strategy1", "strategy2"],
    "marketingFocus": ["focus1", "focus2"]
  }
}

Be data-driven and specific in your analysis. Focus on actionable insights.`;

    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" },
        temperature: 0.2,
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');
      return {
        correlations: result.featureCorrelations || [],
        insights: result.keyInsights || {},
        recommendations: result.recommendations || {}
      };
    } catch (error) {
      console.error('Error analyzing feature correlations:', error);
      return {
        correlations: [],
        insights: {},
        recommendations: {}
      };
    }
  }

  /**
   * Generate complete feature matrix analysis
   */
  async generateFeatureMatrix(analyses: any[]): Promise<FeatureMatrixAnalysis> {
    if (!analyses || analyses.length === 0) {
      throw new Error('No analysis data provided');
    }

    // Process each product
    const products = await Promise.all(
      analyses.map(async (analysis) => {
        const metrics = this.generateProductMetrics(analysis);
        const features = await this.extractProductFeatures(analysis);
        return { metrics, features };
      })
    );

    // Analyze correlations and generate insights
    const { correlations, insights, recommendations } = await this.analyzeFeatureCorrelations(products);

    return {
      products,
      featureCorrelations: correlations,
      keyInsights: insights,
      recommendations
    };
  }

  // Helper methods
  private extractPrice(analysis: any): string {
    if (analysis.price) return analysis.price;
    
    // Try to extract from various possible locations
    const priceFields = [
      analysis.productPrice,
      analysis.deepResearch?.marketAnalysis?.pricePoint,
      analysis.reviewAnalysis?.pricing
    ];
    
    for (const field of priceFields) {
      if (field && typeof field === 'string') {
        return field;
      }
    }
    
    return 'N/A';
  }

  private calculateReviewVelocity(analysis: any): number {
    // Simple approximation - in real scenario, would use date analysis
    const totalReviews = analysis.reviewAnalysis?.summary?.totalReviews || analysis.totalReviews || 0;
    return Math.round(totalReviews / 12); // Reviews per month estimate
  }

  private categorizePricePoint(price: string): "budget" | "mid-range" | "premium" {
    const numericPrice = parseFloat(price.replace(/[^0-9.]/g, ''));
    
    if (isNaN(numericPrice)) return "mid-range";
    
    if (numericPrice < 15) return "budget";
    if (numericPrice > 30) return "premium";
    return "mid-range";
  }

  private createFeatureMatrix(products: Array<{ metrics: ProductMetrics; features: ProductFeature[] }>) {
    return {
      totalProducts: products.length,
      averageRating: products.reduce((sum, p) => sum + p.metrics.rating, 0) / products.length,
      averageReviews: products.reduce((sum, p) => sum + p.metrics.totalReviews, 0) / products.length,
      priceDistribution: {
        budget: products.filter(p => p.metrics.pricePoint === 'budget').length,
        midRange: products.filter(p => p.metrics.pricePoint === 'mid-range').length,
        premium: products.filter(p => p.metrics.pricePoint === 'premium').length
      },
      products: products.map(p => ({
        asin: p.metrics.asin,
        title: p.metrics.title,
        price: p.metrics.price,
        rating: p.metrics.rating,
        totalReviews: p.metrics.totalReviews,
        bsr: p.metrics.bsr,
        revenue: p.metrics.revenue,
        pricePoint: p.metrics.pricePoint,
        features: p.features.map(f => ({
          feature: f.feature,
          category: f.category,
          isPresent: f.isPresent,
          mentions: f.mentions,
          sentiment: f.sentiment,
          impact: f.impact
        }))
      }))
    };
  }
}