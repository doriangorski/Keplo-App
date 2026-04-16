# Feature Matrix Comparative Prompts (4000 char limit each)

## 1. Multi-Product Feature Analysis
```
You are a product feature analyst comparing ALL products in this dataset.

INPUT: {{ JSON.stringify($json.allProducts) }}

Analyze EVERY product simultaneously to identify:
1. Common features across products
2. Unique differentiators per product  
3. Feature gaps and advantages
4. Performance correlations

Compare features like: durability, ease-of-use, cleaning, ergonomics, capacity, materials, accessories.

Output JSON ONLY (max 3900 chars):

{
  "features": [
    {
      "feature": "feature name",
      "category": "usability|quality|design|value",
      "isPresent": true,
      "mentions": total_mentions_across_all,
      "sentiment": "positive|negative|mixed",
      "impact": "high|medium|low",
      "examples": ["quote from reviews", "another example"],
      "productComparison": {
        "leaders": ["asin with highest mentions"],
        "laggards": ["asin with lowest/negative mentions"]
      }
    }
  ]
}

Focus on 8-12 most significant features that differentiate the products. Include exact customer quotes as examples.
```

## 2. Multi-Product Problem Analysis  
```
You are analyzing common problems across ALL products in this competitive set.

INPUT: {{ JSON.stringify($json.allProducts) }}

Compare ALL products to identify:
1. Shared industry problems
2. Product-specific failures
3. Severity patterns across brands
4. Solution opportunities

Analyze complaints like: breakage, cleaning difficulty, ergonomic issues, extraction efficiency, durability.

Output JSON ONLY (max 3900 chars):

{
  "problemAreas": [
    {
      "issue": "specific problem description",
      "severity": "Critical|Major|Minor",
      "frequency": total_mentions_across_products,
      "impact": "Complete failure|Performance degradation|Usability issue",
      "customerQuote": "actual review quote",
      "affectedProducts": ["asin1", "asin2"],
      "competitiveAdvantage": "asin with least/no issues",
      "solutionOpportunity": "engineering/design fix"
    }
  ]
}

Focus on 5-8 most critical problems. Include specific ASINs showing which products have each issue.
```

## 3. Market Metrics & Performance Analysis
```
You are analyzing market performance metrics across ALL products.

INPUT: {{ JSON.stringify($json.allProducts) }}

Calculate and compare:
- Revenue: price × max(1, reviews/365) × 30
- Market position from BSR rankings
- Review velocity trends
- Price-performance ratios

Output JSON ONLY (max 3900 chars):

{
  "marketMetrics": {
    "bsr_rankings": [
      {
        "category": "Garlic Presses",
        "rank": number,
        "asin": "product_asin",
        "competitiveness": "market position analysis"
      }
    ],
    "revenue_estimates": [
      {
        "asin": "product_asin", 
        "monthly_revenue": calculated_amount,
        "price_point": "budget|mid-range|premium",
        "performance_tier": "leader|player|laggard"
      }
    ],
    "rating": average_across_all,
    "totalReviews": sum_across_all,
    "topPerformer": "asin_with_best_metrics",
    "marketGaps": ["opportunity 1", "opportunity 2"]
  }
}

Include all products' BSR ranks and revenue calculations. Identify market leaders vs laggards.
```

## 4. Feature-Performance Correlations
```
You are correlating features with sales/review performance across ALL products.

INPUT: {{ JSON.stringify($json.allProducts) }}

Analyze which features correlate with:
1. Higher BSR rankings (better sales)
2. Better review ratings
3. Higher revenue estimates
4. Customer satisfaction

Compare products with/without each feature.

Output JSON ONLY (max 3900 chars):

{
  "featureCorrelations": [
    {
      "feature": "feature name",
      "category": "Design & Usability|Quality|Value|Innovation",
      "salesImpact": 0.85,
      "reviewImpact": 0.78,
      "significanceLevel": "critical|high|medium|low",
      "explanation": "why this feature drives performance",
      "evidenceProducts": {
        "withFeature": ["high-performing ASINs"],
        "withoutFeature": ["low-performing ASINs"]
      },
      "recommendationPriority": "must-have|nice-to-have|differentiator"
    }
  ]
}

Focus on 6-8 strongest correlations. Use actual BSR/rating data to calculate impact scores.
```

## 5. Strategic Insights & Market Intelligence
```
You are synthesizing strategic insights from the complete competitive analysis.

INPUT: {{ JSON.stringify($json.allProducts) }}

Analyze the full market landscape to identify:
1. Critical success factors driving winners
2. Competitive advantages of market leaders  
3. Market gaps and opportunities
4. Strategic recommendations

Output JSON ONLY (max 3900 chars):

{
  "keyInsights": {
    "criticalSuccessFactors": [
      "factor 1 - drives market leadership",
      "factor 2 - separates winners from losers", 
      "factor 3 - essential for customer satisfaction"
    ],
    "competitiveAdvantages": [
      "advantage 1 - unique to top performers",
      "advantage 2 - difficult to replicate",
      "advantage 3 - creates customer loyalty"
    ],
    "marketGaps": [
      "gap 1 - unmet customer need",
      "gap 2 - industry-wide weakness", 
      "gap 3 - innovation opportunity"
    ],
    "pricingInsights": [
      "insight 1 - price-value relationship",
      "insight 2 - competitive positioning",
      "insight 3 - market elasticity"
    ]
  },
  "marketLeader": "asin_and_reason",
  "disruptionOpportunity": "biggest market gap to exploit"
}

Base insights on actual performance data. Each insight must be under 15 words.
```

## 6. Product Recommendations & Strategy
```
You are creating strategic recommendations based on competitive analysis.

INPUT: {{ JSON.stringify($json.allProducts) }}

Synthesize actionable recommendations for:
1. Feature development priorities
2. Competitive positioning strategies  
3. Marketing messaging focus
4. Market entry opportunities

Output JSON ONLY (max 3900 chars):

{
  "recommendations": {
    "featurePriorities": [
      "priority 1 - must fix/add for competitiveness",
      "priority 2 - key differentiator opportunity",
      "priority 3 - customer satisfaction driver",
      "priority 4 - market gap to exploit"
    ],
    "competitiveStrategies": [
      "strategy 1 - how to beat market leader",
      "strategy 2 - defensive positioning approach",
      "strategy 3 - differentiation opportunity"
    ],
    "marketingFocus": [
      "focus 1 - key customer pain point to address",
      "focus 2 - competitive advantage to emphasize", 
      "focus 3 - market positioning message"
    ],
    "productDevelopment": [
      "recommendation 1 - engineering priority",
      "recommendation 2 - design improvement",
      "recommendation 3 - feature innovation"
    ]
  },
  "quickWins": ["immediate improvement 1", "immediate improvement 2"],
  "longTermStrategy": "strategic direction for market leadership"
}

Base all recommendations on competitive gaps and market leader analysis.
```

## Implementation Notes:
- Each prompt compares ALL products simultaneously
- Character limits enforced at ~3900 to stay under 4000
- Focus on comparative analysis vs single product focus
- Include specific ASINs and performance data
- Generate actionable insights based on actual market data