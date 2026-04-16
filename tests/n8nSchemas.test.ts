import assert from 'assert';
import { N8NDataValidator } from '../server/n8n-data-validator';

const validPayload = {
  reviewAnalysis: {
    summary: { totalReviews: 5, avgRating: 4.5, dateRange: '1y' },
    ratingDistribution: { '5': 4, '4': 1 },
    topBuyReasons: [ { reason: 'quality', count: 2, examples: ['great','nice'] } ],
    topPositives: ['good'],
    topIssues: ['bad']
  },
  rawReviews: {
    reviews: [
      {
        review_id: 'R1234567890123',
        author: 'RealUser',
        rating: 5,
        title: 'title',
        description: 'desc',
        review_date: '2024-01-01',
        is_verified: true,
        place: 'US'
      }
    ],
    ratings: { '5': 1 },
    totalReviewsCollected: 1
  },
  priorityActions: {
    mustFix: [ { issue: 'issue', description: 'desc', impact: 'high', solution: 'fix' } ],
    quickWins: [ { action: 'act', reasoning: 'why', effort: 'low' } ],
    highlights: []
  },
  deepResearch: {
    marketAnalysis: { category: 'cat', marketSize: 'big', pricePoint: 'high', competition: 'low' },
    consumerBehavior: { primaryUse: 'use', buyingTriggers: ['t'], valueDrivers: ['v'] },
    recommendations: []
  },
  contentPlan: {
    listingOptimization: { title: 't', bulletPoints: ['b'] },
    contentStrategy: { keyMessages: ['k'], visualRequirements: ['v'] }
  },
  demographics: {
    primaryCustomer: { profile: 'p', characteristics: ['c'], painPoints: ['pp'] },
    secondarySegments: [ { segment: 's', characteristics: ['c'], marketingApproach: 'm' } ]
  },
  rufusAnalysis: {
    questionsAnalyzed: 1,
    criticalIssues: 0,
    rufusAccuracy: 'good',
    aiRecommendations: [],
    improvementAreas: []
  }
};

const parsed = N8NDataValidator.parseN8NData(validPayload);
assert(parsed, 'Valid payload should parse');

const invalidPayload = {
  ...validPayload,
  reviewAnalysis: undefined
} as any;

const invalid = N8NDataValidator.parseN8NData(invalidPayload);
assert(!invalid, 'Invalid payload should fail');

console.log('N8N data schema validation tests passed');
