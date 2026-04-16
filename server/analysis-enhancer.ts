/**
 * Analysis Enhancer
 * Processes authentic raw reviews into comprehensive analytical insights
 * when N8N workflow provides incomplete analysis data
 */

import { OpenAI } from 'openai';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

interface ReviewData {
  title: string;
  description: string;
  rating: number;
  author: string;
  review_date: string;
  is_verified: boolean;
}

interface AnalysisResults {
  reviewAnalysis: {
    summary: {
      avg_rating: number;
      total_reviews: number;
      date_range: string;
    };
    must_fix: Array<{
      issue: string;
      severity: 'Critical' | 'Major' | 'Minor';
      count: number;
      examples: string[];
      solution: string;
      impact: string;
    }>;
    highlights: Array<{
      insight: string;
      impact: 'High' | 'Medium' | 'Low';
      action: string;
    }>;
    quick_wins: Array<{
      action: string;
      effort: 'Minutes' | 'Hours' | 'Days';
      impact: string;
      reasoning: string;
    }>;
    top_buy_reasons: Array<{
      reason: string;
      count: number;
      examples: string[];
    }>;
    top_positives: Array<{
      feature: string;
      count: number;
      impact: 'High' | 'Medium' | 'Low';
    }>;
    top_issues: Array<{
      problem: string;
      count: number;
      severity: 'Major' | 'Minor';
      example: string;
    }>;
  };
  priorityActions: {
    mustFix: Array<{
      issue: string;
      impact: number;
      solution: string;
      reasoning: string;
    }>;
    quickWins: Array<{
      action: string;
      effort: 'Minutes' | 'Hours' | 'Days';
      reasoning: string;
    }>;
    highlights: Array<{
      pattern: string;
      insight: string;
      action: string;
    }>;
  };
  deepResearch: {
    purchaseBarriers: Array<{
      barrier: string;
      impact: 'High' | 'Medium' | 'Low';
      frequency: number;
      solution: string;
    }>;
    customerQuestions: Array<{
      question: string;
      category: 'Usage' | 'Product' | 'Comparison';
      frequency: number;
    }>;
    marketingOpportunities: Array<{
      opportunity: string;
      potential: 'High' | 'Medium' | 'Low';
      implementation: string;
    }>;
  };
}

export class AnalysisEnhancer {
  
  /**
   * Check if analysis results need enhancement (missing key insights)
   */
  static needsEnhancement(results: any): boolean {
    if (!results) return true;
    
    const reviewAnalysis = results.reviewAnalysis || {};
    const priorityActions = results.priorityActions || {};
    
    // Check if critical arrays are empty
    const mustFixEmpty = !reviewAnalysis.must_fix || reviewAnalysis.must_fix.length === 0;
    const highlightsEmpty = !reviewAnalysis.highlights || reviewAnalysis.highlights.length === 0;
    const quickWinsEmpty = !priorityActions.quickWins || 
      priorityActions.quickWins.length === 0 || 
      priorityActions.quickWins.every((qw: any) => !qw.action || qw.action === '');
    
    return mustFixEmpty && highlightsEmpty && quickWinsEmpty;
  }

  /**
   * Enhance analysis by generating insights from authentic raw reviews
   */
  static async enhanceAnalysis(analysisId: number, results: any): Promise<any> {
    try {
      console.log(`🔍 Enhancing Analysis ${analysisId} with AI-generated insights...`);
      
      const rawReviews = results.rawReviews?.reviews || [];
      if (rawReviews.length === 0) {
        console.log('No raw reviews found for enhancement');
        return results;
      }
      
      // Generate comprehensive analysis from authentic reviews
      const enhancedInsights = await this.generateInsightsFromReviews(rawReviews);
      
      // Merge with existing data, prioritizing authentic content
      const enhancedResults = {
        ...results,
        reviewAnalysis: {
          ...results.reviewAnalysis,
          ...enhancedInsights.reviewAnalysis,
          // Preserve existing summary if available
          summary: results.reviewAnalysis?.summary || enhancedInsights.reviewAnalysis.summary
        },
        priorityActions: {
          ...results.priorityActions,
          ...enhancedInsights.priorityActions
        },
        deepResearch: {
          ...results.deepResearch,
          ...enhancedInsights.deepResearch
        }
      };
      
      console.log(`✅ Enhanced Analysis ${analysisId} with ${enhancedInsights.reviewAnalysis.must_fix.length} must-fix issues, ${enhancedInsights.reviewAnalysis.quick_wins.length} quick wins`);
      
      return enhancedResults;
      
    } catch (error) {
      console.error(`❌ Failed to enhance Analysis ${analysisId}:`, error);
      return results; // Return original results on error
    }
  }

  /**
   * Generate insights from authentic customer reviews using AI
   */
  private static async generateInsightsFromReviews(reviews: ReviewData[]): Promise<AnalysisResults> {
    const reviewTexts = reviews.map(r => `${r.title}: ${r.description} (${r.rating}★)`);
    const avgRating = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
    
    const prompt = `Analyze these ${reviews.length} authentic Amazon customer reviews and generate comprehensive insights:

${reviewTexts.slice(0, 50).join('\n')}

Generate a JSON response with this exact structure:
{
  "reviewAnalysis": {
    "summary": {
      "avg_rating": ${avgRating.toFixed(2)},
      "total_reviews": ${reviews.length},
      "date_range": "Recent reviews"
    },
    "must_fix": [
      {
        "issue": "Critical problem that needs immediate attention",
        "severity": "Critical|Major|Minor",
        "count": number,
        "examples": ["quote1", "quote2"],
        "solution": "Specific solution",
        "impact": "Business impact"
      }
    ],
    "highlights": [
      {
        "insight": "Key pattern or insight",
        "impact": "High|Medium|Low",
        "action": "Recommended action"
      }
    ],
    "quick_wins": [
      {
        "action": "Specific quick improvement",
        "effort": "Minutes|Hours|Days",
        "impact": "Expected improvement",
        "reasoning": "Why this matters"
      }
    ],
    "top_buy_reasons": [
      {
        "reason": "Main reason customers buy",
        "count": number,
        "examples": ["customer quote1", "customer quote2"]
      }
    ],
    "top_positives": [
      {
        "feature": "Positive aspect",
        "count": number,
        "impact": "High|Medium|Low"
      }
    ],
    "top_issues": [
      {
        "problem": "Common complaint",
        "count": number,
        "severity": "Major|Minor",
        "example": "customer quote"
      }
    ]
  },
  "priorityActions": {
    "mustFix": [
      {
        "issue": "Critical issue requiring immediate action",
        "impact": 9.5,
        "solution": "Specific solution",
        "reasoning": "Why this is critical"
      }
    ],
    "quickWins": [
      {
        "action": "Easy improvement",
        "effort": "Minutes|Hours|Days",
        "reasoning": "Why this helps"
      }
    ],
    "highlights": [
      {
        "pattern": "Key insight",
        "insight": "What this means",
        "action": "What to do"
      }
    ]
  },
  "deepResearch": {
    "purchaseBarriers": [
      {
        "barrier": "What prevents purchases",
        "impact": "High|Medium|Low",
        "frequency": number,
        "solution": "How to address"
      }
    ],
    "customerQuestions": [
      {
        "question": "Common customer question",
        "category": "Usage|Product|Comparison",
        "frequency": number
      }
    ],
    "marketingOpportunities": [
      {
        "opportunity": "Marketing angle",
        "potential": "High|Medium|Low",
        "implementation": "How to use this"
      }
    ]
  }
}

Focus on authentic customer language and real issues. Provide actionable, specific insights.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
      messages: [
        {
          role: "system",
          content: "You are an expert Amazon product analyst. Generate comprehensive, actionable insights from customer reviews. Focus on authentic customer language and specific, measurable recommendations."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3
    });

    const analysisData = JSON.parse(response.choices[0].message.content || '{}');
    return analysisData;
  }
}