# N8N Sequential Analysis Integration Guide

## Overview
The backend now supports sequential analysis processing to prevent data loss and improve reliability. Instead of sending all 7 analyses in one large request, n8n should send each analysis type individually.

## Primary Endpoint (Recommended)
**URL:** `POST /api/webhook/processed`

This endpoint handles the updated n8n workflow with form-encoded data structure.

## Legacy Endpoint (Backward Compatibility)
**URL:** `POST /api/webhook/sequential`

## Request Format

### New Format (POST /api/webhook/processed)
Each analysis should be sent as form-encoded data with these fields:

```
webhookId: "1eito4WoDiB97dSm7720L"      // Original webhook request ID
requestId: "1eito4WoDiB97dSm7720L"      // Same as webhookId
analysisType: "reviewAnalysis"           // Type of analysis
analysisNumber: "1"                      // Sequential number (1-7)
totalAnalyses: "7"                       // Always 7
data: "{...}"                           // JSON string with analysis results
asin: "B098WNQ44M"                      // Product ASIN
title: "Product Title Here"              // Product title
imageUrl: "https://..."                  // Main product image URL
marketplace: "us"                        // Marketplace code
callbackUrl: "https://..."              // Optional callback URL
```

### Legacy Format (POST /api/webhook/sequential)
JSON format for backward compatibility:

```json
{
  "requestId": "unique_identifier_from_n8n",
  "analysisType": "reviewAnalysis",
  "analysisNumber": 1,
  "totalAnalyses": 7,
  "data": {
    // Analysis-specific content
  },
  "productInfo": {
    "asin": "B098WNQ44M",
    "title": "Product Title",
    "imageUrl": "https://...",
    "marketplace": "us"
  }
}
```

## Analysis Types (Send in Any Order)
1. **reviewAnalysis** - Customer review insights and rating distribution
2. **demographics** - Customer profile and demographic data  
3. **deepResearch** - Market analysis and purchase barriers
4. **imageAnalysis** - Product image assessment and recommendations
5. **rufusAnalysis** - Amazon Rufus AI accuracy analysis
6. **priorityActions** - Top conversion improvements and quick wins
7. **contentPlan** - Content strategy and listing optimization

## Expected Response
```json
{
  "success": true,
  "message": "Analysis 3 of 7 received",
  "analysisType": "deepResearch",
  "isComplete": false
}
```

When the final analysis is received:
```json
{
  "success": true,
  "message": "Analysis 7 of 7 received", 
  "analysisType": "contentPlan",
  "isComplete": true
}
```

## N8N Workflow Configuration

### 1. Generate Unique Request ID
At the start of your workflow, generate a unique identifier:
```javascript
// In a Code node
const requestId = $node["Webhook"].json["id"] || Date.now().toString();
return { requestId };
```

### 2. Send Each Analysis Individually
For each analysis type, create a separate HTTP Request node:

**HTTP Request Node Configuration:**
- Method: POST
- URL: `https://your-domain.replit.app/api/webhook/sequential`
- Headers: `Content-Type: application/json`
- Body:
```json
{
  "requestId": "{{ $node['Generate ID'].json.requestId }}",
  "analysisType": "reviewAnalysis",
  "analysisNumber": 1,
  "totalAnalyses": 7,
  "data": {{ $node['Review Analysis'].json }}
}
```

### 3. Error Handling
Each HTTP request should have error handling:
- If response.success === false, retry the request
- Log the error message for debugging
- Continue with remaining analyses even if one fails

### 4. Sequential Execution
Configure n8n to send analyses one at a time:
- Use "Wait" nodes between requests (optional, but recommended for reliability)
- Ensure each request completes before sending the next
- The backend will automatically detect when all 7 analyses are received

## Data Structure Examples

### Review Analysis
```json
{
  "summary": {
    "totalReviews": 150,
    "avgRating": 4.2,
    "dateRange": "01/2025 - 06/2025"
  },
  "ratingDistribution": { "5": 45, "4": 60, "3": 30, "2": 10, "1": 5 },
  "topBuyReasons": [
    {
      "reason": "Great value",
      "count": 45,
      "examples": ["Excellent price point", "Worth every penny"]
    }
  ],
  "topPositives": ["Easy to use", "Fast shipping"],
  "topIssues": ["Packaging issues", "Size confusion"]
}
```

### Demographics
```json
[
  {
    "primary_customer": {
      "profile_summary": "Passionate home cooks aged 35-54 who regularly prepare fresh meals and value quality kitchen tools",
      "demographics": {
        "age": "35-44",
        "gender_skew": "Female",
        "income": "$50k-$100k",
        "location": "Suburban",
        "family": "Parents"
      },
      "psychographics": {
        "lifestyle": "Health-conscious meal preppers who cook 5+ times weekly",
        "core_values": [
          "Fresh ingredients",
          "Kitchen efficiency",
          "Family meals"
        ],
        "pain_points": [
          "Garlic smell on hands",
          "Weak presses that break",
          "Difficult cleanup"
        ]
      },
      "buying_behavior": {
        "purchase_driver": "Need",
        "research_style": "Moderate",
        "price_sensitivity": "Medium",
        "loyalty": "Repeat"
      }
    },
    "secondary_customers": [
      {
        "segment": "Young professionals (25-34)",
        "key_difference": "Cook less frequently but want premium tools for occasional use",
        "percentage": 20
      },
      {
        "segment": "Gift buyers",
        "key_difference": "Focus on presentation and brand reputation over personal use",
        "percentage": 15
      },
      {
        "segment": "Senior cooks (65+)",
        "key_difference": "Need ergonomic design due to arthritis/grip strength issues",
        "percentage": 10
      }
    ],
    "key_insights": {
      "primary_motivation": "Eliminate tedious garlic prep while keeping hands odor-free",
      "biggest_concern": "Will it actually be easy to clean and last longer than cheap alternatives",
      "decision_trigger": "Previous garlic press broke or reading about dishwasher-safe feature",
      "ideal_message": "Professional-grade garlic press that actually works and cleans in seconds"
    },
    "marketing_focus": {
      "target_emotions": [
        "Frustration with current tools",
        "Pride in cooking",
        "Time-saving relief"
      ],
      "value_props": [
        "37 studs for maximum extraction",
        "Dishwasher safe convenience",
        "Heavy-duty zinc construction"
      ],
      "channels": [
        "Amazon reviews",
        "Food blogs",
        "Facebook cooking groups"
      ],
      "avoid": [
        "Overly technical language",
        "Cheap/budget positioning",
        "Generic kitchen tool messaging"
      ]
    }
  }
```

### Priority Actions
```json
[
  {
    "key_patterns": [
      {
        "issue": "Weight/heavy-duty construction doubts",
        "found_in": ["Rufus", "Reviews"],
        "impact": "Critical",
        "frequency": 32
      },
      {
        "issue": "Cleaning difficulty concerns",
        "found_in": ["Rufus", "Reviews", "FAQs"],
        "impact": "High",
        "frequency": 33
      },
      {
        "issue": "Uncertainty about included cleaning brush",
        "found_in": ["Rufus"],
        "impact": "High",
        "frequency": 7
      }
    ],
    "top_5_improvements": [
      {
        "rank": 1,
        "title": "Add Weight & Chamber Size to Title",
        "impact_score": 9.5,
        "problem": {
          "what": "Buyers doubt heavy-duty claims and fear small chamber",
          "why_matters": "32 buyers specifically want weight confirmation before purchase",
          "evidence": "28 positive reviews mention heavy construction as buy reason"
        },
        "solution": {
          "action": "Update title with specific weight and size",
          "where": "Title",
          "content": "1.2lb Heavy Duty Garlic Press - 37 Studs, XL Chamber Fits 3 Cloves"
        },
        "expected_result": "10-15% conversion increase from weight/size clarity"
      },
      {
        "rank": 2,
        "title": "Create 30-Second Clean Demo Badge",
        "impact_score": 8.5,
        "problem": {
          "what": "33 mentions of cleaning concerns across all data",
          "why_matters": "Top negative review issue preventing purchases",
          "evidence": "15 negative reviews specifically about cleaning difficulty"
        },
        "solution": {
          "action": "Add cleaning demo callout with timer",
          "where": "Image 3",
          "content": "30-SEC CLEAN ⏱️ Rinse & Done - See Demo"
        },
        "expected_result": "Address #1 purchase barrier directly on mobile view"
      }
    ],
    "quick_wins": [
      {
        "fix": "Add '& Brush' to end of current title",
        "location": "Title",
        "effort": "Minutes"
      },
      {
        "fix": "Change Bullet 2 to 'Fits 3 Large Cloves - XL Chamber Design'",
        "location": "Bullet 2",
        "effort": "Minutes"
      },
      {
        "fix": "Add 'Dishwasher Safe' icon to Image 1",
        "location": "Image 1",
        "effort": "Hours"
      }
    ],
    "implementation_order": [
      "Update title with weight & chamber size (5 min)",
      "Edit bullets 1 & 2 with specific benefits (5 min)",
      "Add cleaning brush badge to Image 2 (30 min)",
      "Create 30-sec clean callout for Image 3 (1 hour)",
      "Design stud comparison overlay for Image 4 (2 hours)"
    ]
  }
]
```

### Rufus Analysis
```json
[
  {
    "conversion_impact": {
      "questions_analyzed": 5,
      "conversion_barriers": 4,
      "estimated_impact": "10-20%",
      "urgency": "Immediate"
    },
    "purchase_blockers": [
      {
        "customer_concern": "Heavy duty claim but asking if it's heavy",
        "rufus_gap": "No actual weight specification provided",
        "lost_sales_reason": "Buyers fear it's too light/flimsy to work properly",
        "conversion_fix": "Add '1.2 lb heavy-duty construction' to title",
        "impact_score": 9
      },
      {
        "customer_concern": "Is it really easy to clean?",
        "rufus_gap": "No specific cleaning time or method mentioned",
        "lost_sales_reason": "Past bad experiences with hard-to-clean garlic presses",
        "conversion_fix": "Add '30-Second Rinse Clean' to Bullet1",
        "impact_score": 8
      }
    ],
    "trust_builders": [
      {
        "buyer_question": "Is it really rust proof?",
        "missing_proof": "No material certification or warranty info",
        "add_location": "Bullet1",
        "trust_content": "Premium Zinc Alloy - Lifetime Rust-Free Guarantee",
        "conversion_lift": "High"
      },
      {
        "buyer_question": "Will it actually last?",
        "missing_proof": "No durability testing or usage stats",
        "add_location": "Image2",
        "trust_content": "Tested 10,000+ Presses - Built to Last Years",
        "conversion_lift": "High"
      }
    ],
    "conversion_boosters": {
      "title_power_words": [
        "Heavy-Duty",
        "Professional",
        "37-Spike",
        "Multi-Use"
      ],
      "bullet_benefits": [
        {
          "position": 1,
          "benefit": "37 Spikes = 3X More Garlic Per Press",
          "addresses": "Efficiency concern"
        },
        {
          "position": 2,
          "benefit": "Ergonomic Design - No Hand Strain Even After 20 Cloves",
          "addresses": "Ease of use doubt"
        },
        {
          "position": 3,
          "benefit": "30-Second Clean + Bonus Brush = Zero Garlic Smell",
          "addresses": "Cleaning hassle fear"
        }
      ],
      "image_callouts": [
        {
          "image_num": 2,
          "callout": "37 Precision Spikes vs Competitor's 20",
          "overcomes": "Quality comparison concern"
        },
        {
          "image_num": 3,
          "callout": "Dishwasher Safe - Top Rack Certified",
          "overcomes": "Cleaning difficulty fear"
        }
      ]
    },
    "revenue_actions": [
      {
        "action": "Add '1.2lb Heavy-Duty' + 'Brush Included' to title",
        "fixes_concern": "Weight uncertainty and included accessories",
        "conversion_gain": "5-10%",
        "effort": "5min"
      },
      {
        "action": "Create comparison chart overlay on Image2",
        "fixes_concern": "Quality doubts vs competitors",
        "conversion_gain": "3-5%",
        "effort": "30min"
      }
    ]
  }
]
```

### Content Plan
```json
[
  {
    "strategy_focus": {
      "main_message": "Professional 1.2lb heavy-duty garlic press with XL chamber that cleans in 30 seconds",
      "top_3_benefits": [
        "1.2lb heavy construction that won't break",
        "XL chamber fits 3 large cloves",
        "30-second rinse clean with included brush"
      ],
      "addresses_concerns": [
        "Weight/durability doubts",
        "Small chamber complaints",
        "Cleaning difficulty fears",
        "What's included uncertainty"
      ]
    },
    "listing_images": [
      {
        "image": 1,
        "type": "Main",
        "content": "Garlic press on white background at angle showing studs and chamber",
        "requirements": "Pure white, no text, packaging visible"
      },
      {
        "image": 2,
        "title": "Heavy-Duty Build Quality",
        "type": "Feature",
        "visual": "Close-up of 37 studs with weight comparison to standard press",
        "text_overlay": {
          "headline": "1.2LB HEAVY-DUTY ZINC",
          "points": [
            "37 STUDS vs 20",
            "✓ CLEANING BRUSH INCLUDED",
            "Won't Break Like Aluminum"
          ]
        },
        "addresses": "Weight uncertainty and durability concerns"
      },
      {
        "image": 3,
        "title": "Easy 30-Second Clean",
        "type": "Feature",
        "visual": "Split screen: garlic press under running water with timer showing 30 seconds",
        "text_overlay": {
          "headline": "30-SECOND RINSE CLEAN",
          "points": [
            "Dishwasher Safe",
            "No Stuck Garlic",
            "Brush Included",
            "Zero Odor"
          ]
        },
        "addresses": "Top complaint about cleaning difficulty"
      }
    ],
    "bullets": [
      {
        "bullet": 1,
        "text": "37 PRECISION STUDS extract 40% more garlic than standard 20-stud presses - XL chamber fits 3 large cloves at once for faster meal prep",
        "targets": "Efficiency seekers and chamber size concerns",
        "keyword": "garlic press"
      },
      {
        "bullet": 2,
        "text": "1.2LB HEAVY-DUTY ZINC construction won't bend or break - Premium weight provides leverage for effortless pressing without hand strain",
        "targets": "Durability doubts and force concerns",
        "keyword": "heavy duty garlic mincer"
      },
      {
        "bullet": 3,
        "text": "30-SECOND RINSE CLEAN design with included cleaning brush - Dishwasher safe top rack, no more digging out stuck garlic bits",
        "targets": "Cleaning difficulty fears",
        "keyword": "easy to clean"
      }
    ],
    "aplus_focus": {
      "module_1": {
        "type": "Comparison",
        "headline": "Why Professional Chefs Choose 37-Stud Design",
        "content": "Side-by-side efficiency test: Our 37-stud design vs standard 20-stud. Show garlic output difference, pressing force required, and cleanup time. Include chamber size comparison showing 3 cloves vs 1 clove capacity."
      },
      "module_2": {
        "type": "Features",
        "headline": "Built for a Lifetime of Daily Use",
        "content": "Detailed breakdown: 1.2lb zinc alloy construction, rust-proof coating, reinforced hinge mechanism. Include care instructions and video demonstration of pressing unpeeled garlic, ginger, and herbs."
      }
    },
    "compliance": {
      "no_reviews": true,
      "no_warranties": true,
      "no_prices": true,
      "amazon_compliant": true
    }
  }
]
```

## Benefits
- **Reliability**: Each analysis is confirmed before sending the next
- **Error Recovery**: If one analysis fails, others still succeed
- **Debugging**: Clear visibility into which analysis failed
- **Scalability**: Smaller payloads are easier to process
- **Progress Tracking**: Backend knows exactly how much data received

## Testing
Use the debug endpoint to check analysis status:
`GET /api/webhook/sequential/status/{requestId}`

## Migration Notes
- Legacy endpoints still work for backward compatibility
- New workflows should use the sequential endpoint
- Monitor both approaches during transition period
- Switch completely once confirmed working

## Support
If you encounter issues:
1. Check the response from each HTTP request
2. Use the status endpoint to debug
3. Verify all 7 analysis types are being sent
4. Ensure requestId is consistent across all requests