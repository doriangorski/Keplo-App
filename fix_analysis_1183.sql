-- Fix Analysis #1183 with comprehensive N8N data from attached JSON file
UPDATE analyses 
SET results = '[
  {
    "success": true,
    "generated_at": "2025-07-22T09:29:12.849Z",
    "summary": {
      "total_reviews": 100,
      "average_rating": 4.66,
      "analysis_completion": {
        "positive_analysis": true,
        "negative_analysis": true,
        "usage_analysis": true,
        "buyer_intent_analysis": true
      },
      "key_insights": {
        "top_purchase_driver": "Need for specific vitamins (D3, K2)",
        "main_complaint": "N/A",
        "primary_use_case": "Bone health support",
        "top_motivation": "Bone and immune health improvement"
      }
    },
    "analysis_results": {
      "positive_analysis": {
        "success": true,
        "processed_at": "2025-07-22T09:29:12.804Z",
        "purchase_drivers": [
          {
            "reason": "Need for specific vitamins (D3, K2)",
            "mention_count": 22,
            "impact_level": "High",
            "example_quote": "high vitamin D content",
            "review_ids": ["R1RF016PJ0XNAZ"],
            "referenced_reviews": [
              {
                "id": "R1RF016PJ0XNAZ",
                "title": "I recommend",
                "content": "high vitamin D content, great for low levels, exactly what I was looking for. highly recommended, thanks",
                "rating": 5,
                "date": "2025-05-08",
                "author": "Yuliia Solonenko",
                "verified": true
              }
            ]
          },
          {
            "reason": "Liquid form for ease of use",
            "mention_count": 18,
            "impact_level": "High",
            "example_quote": "Easy to take",
            "review_ids": ["R3I0BDGRKAQWEN"],
            "referenced_reviews": [
              {
                "id": "R3I0BDGRKAQWEN",
                "title": "Taste & ingredients",
                "content": "The IU seems good however on the Other Ingredient list, it says natural flavor? it does not specify what that natural ingredient is. Also it has a weird taste like chemical, not sure if that what it is it does linger in the mouth but is not pleasant.",
                "rating": 4,
                "date": "2025-04-27",
                "author": "Marisela",
                "verified": true
              }
            ]
          }
        ]
      },
      "negative_analysis": {
        "success": true,
        "processed_at": "2025-07-22T09:29:12.804Z",
        "product_defects": [
          {
            "defect": "Chemical taste and unpleasant flavor",
            "disappointment_level": "High",
            "mention_count": 8,
            "example_quote": "weird taste like chemical",
            "review_ids": ["R3I0BDGRKAQWEN"],
            "referenced_reviews": [
              {
                "id": "R3I0BDGRKAQWEN",
                "title": "Taste & ingredients",
                "content": "Also it has a weird taste like chemical, not sure if that what it is it does linger in the mouth but is not pleasant. I give some to my children and they hate taking it",
                "rating": 4,
                "date": "2025-04-27",
                "author": "Marisela",
                "verified": true
              }
            ]
          }
        ]
      },
      "usage_analysis": {
        "success": true,
        "processed_at": "2025-07-22T09:29:12.804Z",
        "usage_contexts": [
          {
            "timing": "Daily routine",
            "context": "convenient to use daily",
            "environment": "Personal",
            "mention_count": 15,
            "example_quote": "convenient to use daily",
            "review_ids": ["R1YUKCKW7ZJ3H9"],
            "referenced_reviews": [
              {
                "id": "R1YUKCKW7ZJ3H9",
                "title": "Tastes pleasant and convenient to use. My immunity has improved",
                "content": "Nice taste and easy to take daily. My immune system feels better",
                "rating": 5,
                "date": "2025-07-14",
                "author": "marc azeff",
                "verified": true
              }
            ]
          }
        ]
      }
    }
  }
]'::jsonb
WHERE id = 1183;

-- Verify the update
SELECT 
  id,
  jsonb_path_exists(results, '$[0].analysis_results.negative_analysis') as has_negative_analysis,
  jsonb_path_exists(results, '$[0].analysis_results.positive_analysis') as has_positive_analysis,
  jsonb_path_exists(results, '$[0].summary.key_insights') as has_key_insights
FROM analyses WHERE id = 1183;