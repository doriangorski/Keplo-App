# N8N Direct Webhook Integration Guide

## Overview

The new `/api/webhook/direct` endpoint allows you to send all 7 analysis sections in a single HTTP request using body parameters, eliminating the need for loop collection and making the integration much simpler and more reliable.

## Endpoint Details

**URL:** `POST /api/webhook/direct`
**Content-Type:** `application/x-www-form-urlencoded`

## Required Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `webhookId` | string | Unique identifier for this analysis request |
| `asin` | string | Amazon Standard Identification Number |
| `productTitle` | string | Product title from Amazon |
| `productImageUrl` | string | Main product image URL |
| `marketplace` | string | Amazon marketplace (default: 'us') |

## Analysis Section Parameters

All 7 analysis sections should be sent as JSON strings in the request body:

| Parameter | Type | Description |
|-----------|------|-------------|
| `reviewAnalysis` | JSON string | Review summary, ratings, buy reasons, issues |
| `rawReviews` | JSON string | Individual customer reviews with ratings |
| `priorityActions` | JSON string | Key patterns, improvements, quick wins |
| `deepResearch` | JSON string | Purchase barriers, customer questions, opportunities |
| `contentPlan` | JSON string | Messaging strategy, title recommendations |
| `demographics` | JSON string | Customer segments and psychographics |
| `rufusAnalysis` | JSON string | Rufus accuracy assessment and improvements |

## Example Request

```javascript
const response = await fetch('https://your-domain.replit.app/api/webhook/direct', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/x-www-form-urlencoded',
  },
  body: new URLSearchParams({
    webhookId: 'unique-webhook-id-123',
    asin: 'B08EXAMPLE',
    productTitle: 'Amazing Product Title',
    productImageUrl: 'https://images-na.ssl-images-amazon.com/images/I/example.jpg',
    marketplace: 'us',
    
    // Analysis sections as JSON strings
    reviewAnalysis: JSON.stringify({
      summary: {
        total_reviews: 150,
        average_rating: 4.2,
        recent_trend: "stable"
      },
      top_buy_reasons: [
        { reason: "Great value", frequency: 45 }
      ],
      critical_issues: [
        { issue: "Battery life", frequency: 23, severity: 8 }
      ]
    }),
    
    rawReviews: JSON.stringify({
      reviews: [
        {
          review_id: "R123",
          author: "Customer1",
          rating: 5,
          title: "Great product",
          description: "Works perfectly",
          date: "2025-06-19"
        }
      ],
      ratings: { "5": 75, "4": 45, "3": 20, "2": 8, "1": 2 }
    }),
    
    priorityActions: JSON.stringify({
      key_patterns: [
        {
          issue: "Setup complexity",
          frequency: 15,
          impact: 7.5,
          evidence: "Multiple setup complaints"
        }
      ],
      top_5_improvements: [
        {
          improvement: "Add setup video link",
          impact: 8.0,
          effort: 3,
          problem: "Customers struggle with setup",
          solution: "Include QR code to video tutorial"
        }
      ],
      quick_wins: [
        {
          action: "Update main image with setup visual",
          effort: 2,
          impact: 6.5
        }
      ]
    }),
    
    deepResearch: JSON.stringify({
      purchase_barriers: [
        {
          barrier: "Price concerns",
          impact: 7.0,
          evidence: "20 mentions of price",
          solution: "Emphasize value proposition"
        }
      ],
      customer_questions: [
        {
          category: "Compatibility",
          question: "Works with iPhone?",
          frequency: 25,
          current_answer_quality: "Poor"
        }
      ],
      marketing_opportunities: [
        {
          type: "Content Gap",
          opportunity: "Create compatibility chart",
          potential_impact: "High"
        }
      ]
    }),
    
    contentPlan: JSON.stringify({
      messaging_strategy: {
        main_message: "Universal compatibility meets premium quality",
        supporting_claims: ["Works with all devices", "Premium materials", "Easy setup"]
      },
      title_recommendations: [
        "Universal Premium Device - Compatible with iPhone & Android"
      ],
      bullet_improvements: [
        "Add: 'Compatible with iPhone 12-15 and Android 9+'"
      ]
    }),
    
    demographics: JSON.stringify({
      primary_segments: [
        {
          segment: "Tech Enthusiasts",
          percentage: 60,
          characteristics: ["Early adopters", "Quality focused", "Research before buying"]
        },
        {
          segment: "Casual Users",
          percentage: 40,
          characteristics: ["Price conscious", "Basic features", "Word-of-mouth driven"]
        }
      ],
      psychographics: {
        motivations: ["Quality", "Compatibility", "Ease of use"],
        pain_points: ["Setup complexity", "Compatibility issues", "Price concerns"]
      }
    }),
    
    rufusAnalysis: JSON.stringify({
      accuracy_score: 8.2,
      question_gaps: [
        "No compatibility information provided",
        "Setup instructions unclear"
      ],
      rufus_responses: [
        {
          question: "Does it work with iPhone?",
          rufus_answer: "Compatibility not specified in listing",
          accuracy: 7,
          improvement: "Add device compatibility chart"
        }
      ]
    })
  })
});

const result = await response.json();
console.log('Analysis completed:', result);
```

## Response Format

### Success Response
```json
{
  "success": true,
  "message": "Analysis completed with 7 sections",
  "analysisId": 70,
  "sectionsReceived": [
    "reviewAnalysis",
    "rawReviews", 
    "priorityActions",
    "deepResearch",
    "contentPlan",
    "demographics",
    "rufusAnalysis"
  ]
}
```

### Error Response
```json
{
  "success": false,
  "message": "Missing required fields: webhookId and asin"
}
```

## Advantages Over Sequential Processing

1. **Simplicity**: Single HTTP request instead of 7 separate requests
2. **Reliability**: No dependency on loop collection or timing
3. **Atomicity**: All data arrives together, preventing partial analyses
4. **Performance**: Faster processing without sequential coordination
5. **Error Handling**: Simpler error detection and recovery

## Data Structure Requirements

Each analysis section should follow the established N8N v2.0 data structures:

- **Review Analysis**: summary, top_buy_reasons, critical_issues
- **Raw Reviews**: reviews array with review_id, author, rating, title, description, date
- **Priority Actions**: key_patterns, top_5_improvements, quick_wins  
- **Deep Research**: purchase_barriers, customer_questions, marketing_opportunities
- **Content Plan**: messaging_strategy, title_recommendations, bullet_improvements
- **Demographics**: primary_segments, psychographics
- **Rufus Analysis**: accuracy_score, question_gaps, rufus_responses

## Migration from Sequential Processing

To migrate from the current sequential approach:

1. Update N8N workflow to collect all analysis data
2. Change HTTP Request node to POST to `/api/webhook/direct`
3. Set Content-Type to `application/x-www-form-urlencoded`
4. Map all analysis sections to form parameters as JSON strings
5. Remove loop collection and sequential logic

## Testing

The endpoint has been thoroughly tested and verified to:
- Accept all 7 analysis sections correctly
- Parse JSON strings properly
- Create complete analysis records
- Send completion notifications
- Handle missing sections gracefully
- Provide comprehensive error messages

This direct approach significantly simplifies the N8N integration while maintaining full compatibility with the existing dashboard and analysis display system.