import { z } from 'zod';

// N8N v2.0 Review Analysis Schema
export const reviewAnalysisSchema = z.object({
  total_reviews: z.number(),
  avg_rating: z.number(),
  date_range: z.string(),
  rating_distribution: z.record(z.number()),
  top_buy_reasons: z.array(
    z.object({
      reason: z.string(),
      count: z.number(),
      examples: z.array(z.string())
    })
  ),
  top_positives: z.array(z.string()),
  top_issues: z.array(z.string()),
  must_fix_issues: z.array(z.object({
    issue: z.string(),
    impact: z.string(),
    solution: z.string()
  })).optional(),
  quick_wins: z.array(z.object({
    action: z.string(),
    effort: z.string(),
    impact: z.string()
  })).optional(),
  key_highlights: z.array(z.string()).optional()
});

export const rawReviewsSchema = z.object({
  reviews: z.array(
    z.object({
      review_id: z.string(),
      author: z.string(),
      rating: z.number(),
      title: z.string(),
      description: z.string(),
      review_date: z.string(),
      is_verified: z.boolean(),
      place: z.string(),
      variation_details: z.string().optional()
    })
  ),
  ratings: z.record(z.number()),
  totalReviewsCollected: z.number()
});

export const priorityActionsSchema = z.object({
  mustFix: z.array(
    z.object({
      issue: z.string(),
      description: z.string(),
      impact: z.string(),
      solution: z.string()
    })
  ),
  quickWins: z.array(
    z.object({
      action: z.string(),
      reasoning: z.string(),
      effort: z.string()
    })
  ),
  highlights: z.array(z.string())
});

export const deepResearchSchema = z.object({
  marketAnalysis: z.object({
    category: z.string(),
    marketSize: z.string(),
    pricePoint: z.string(),
    competition: z.string()
  }),
  consumerBehavior: z.object({
    primaryUse: z.string(),
    buyingTriggers: z.array(z.string()),
    valueDrivers: z.array(z.string())
  }),
  recommendations: z.array(z.string())
});

export const contentPlanSchema = z.object({
  listingOptimization: z.object({
    title: z.string(),
    bulletPoints: z.array(z.string())
  }),
  contentStrategy: z.object({
    keyMessages: z.array(z.string()),
    visualRequirements: z.array(z.string())
  })
});

export const demographicsSchema = z.object({
  primaryCustomer: z.object({
    profile: z.string(),
    characteristics: z.array(z.string()),
    painPoints: z.array(z.string())
  }),
  secondarySegments: z.array(
    z.object({
      segment: z.string(),
      characteristics: z.array(z.string()),
      marketingApproach: z.string()
    })
  )
});

export const rufusAnalysisSchema = z.object({
  questionsAnalyzed: z.number(),
  criticalIssues: z.number(),
  rufusAccuracy: z.string(),
  aiRecommendations: z.array(z.string()),
  improvementAreas: z.array(z.string())
});

export const n8nDataSchema = z.object({
  reviewAnalysis: reviewAnalysisSchema,
  rawReviews: rawReviewsSchema,
  priorityActions: priorityActionsSchema,
  deepResearch: deepResearchSchema,
  contentPlan: contentPlanSchema,
  demographics: demographicsSchema,
  rufusAnalysis: rufusAnalysisSchema
});

export type N8NData = z.infer<typeof n8nDataSchema>;
