// ======================================================================
// COMPREHENSIVE N8N REVIEW ANALYSIS NODE - FINAL VERSION
// ======================================================================
// This node replaces the current "Process All Reviews" node (ID: 451f1f3f-0a36-4f5a-839e-7aaabeb9bc6c)
// Position: [480, 820] 
// 
// CRITICAL: The current node only does basic review aggregation and ignores 
// all the rich analysis data from specialized Anthropic nodes!
// 
// This fixed version collects ALL analysis data from connected nodes:
// - Positive Mentions → purchase_drivers, product_strengths, value_perceptions
// - Negative Mentions2 → product_defects, service_issues, unmet_expectations  
// - Usage Patterns → primary_use_cases, customer_segments, usage_frequency
// - Buyer Intent → purchase_motivations, decision_factors, research_behavior
//
// WORKFLOW CONNECTIONS (from lines 1111-1144):
// "Process All Reviews" connects to:
// - "Positive Mentions" (index 0)
// - "Negative Mentions2" (index 0) 
// - "Usage Patterns" (index 0)
// - "Buyer Intent" (index 0)
// - "Merge3" (index 1)
// - "Merge5" (index 4)
// ======================================================================

function findAIResponse(inputData) {
  // Robust AI response detection across multiple input formats
  const possiblePaths = [
    inputData?.text,
    inputData?.aiResponse, 
    inputData?.response,
    inputData?.content,
    inputData?.output,
    inputData?.choices?.[0]?.message?.content,
    inputData?.data?.text,
    inputData?.json?.text,
    inputData?.json?.aiResponse,
    inputData?.json?.response
  ];
  
  for (const path of possiblePaths) {
    if (path && typeof path === 'string' && path.trim().length > 0) {
      return path.trim();
    }
  }
  return null;
}

function parseAnalysisJSON(rawText, analysisType) {
  try {
    if (!rawText) {
      console.warn(`No ${analysisType} response found`);
      return null;
    }
    
    let cleanText = rawText;
    
    // Remove markdown code blocks
    cleanText = cleanText.replace(/```json\s*/gi, '');
    cleanText = cleanText.replace(/```\s*/g, '');
    
    // Extract JSON object
    const jsonStart = cleanText.indexOf('{');
    const jsonEnd = cleanText.lastIndexOf('}') + 1;
    
    if (jsonStart === -1 || jsonEnd === 0) {
      console.warn(`No JSON found in ${analysisType} response`);
      return null;
    }
    
    cleanText = cleanText.substring(jsonStart, jsonEnd);
    const parsedJSON = JSON.parse(cleanText);
    
    console.log(`✅ Successfully parsed ${analysisType} JSON with keys:`, Object.keys(parsedJSON));
    return parsedJSON;
    
  } catch (error) {
    console.error(`❌ Failed to parse ${analysisType} JSON:`, error.message);
    return null;
  }
}

function safeArray(value) {
  if (Array.isArray(value)) return value;
  if (typeof value === 'object' && value !== null) {
    return Object.values(value);
  }
  return [];
}

function safeObject(value) {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    return value;
  }
  return {};
}

// ======================================================================
// MAIN PROCESSING LOGIC - COLLECT ALL ANALYSIS DATA
// ======================================================================

try {
  console.log('🚀 Starting comprehensive review analysis data collection...');
  
  // In N8N workflows, this node receives inputs from connected nodes:
  // - Index 0: Raw review data from the merge node 
  // - Connected nodes: Positive Mentions, Negative Mentions2, Usage Patterns, Buyer Intent
  // We need to access data from ALL connected nodes to build comprehensive analysis
  
  const allInputs = $input.all();
  console.log(`📥 Processing ${allInputs.length} input sources`);
  
  // Get data from connected analysis nodes (they may come through different connection paths)
  // In N8N, we can access specific node outputs using $("NodeName") syntax
  let positiveAnalysisData = null;
  let negativeAnalysisData = null;
  let usagePatternsData = null;
  let buyerIntentData = null;
  
  // Try to get data from connected specialized analysis nodes
  try {
    positiveAnalysisData = $("Positive Mentions").all();
    console.log('✅ Found Positive Mentions data:', positiveAnalysisData?.length || 0, 'items');
  } catch (error) {
    console.log('⚠️ Positive Mentions node not accessible directly');
  }
  
  try {
    negativeAnalysisData = $("Negative Mentions2").all();
    console.log('✅ Found Negative Mentions data:', negativeAnalysisData?.length || 0, 'items');
  } catch (error) {
    console.log('⚠️ Negative Mentions2 node not accessible directly');
  }
  
  try {
    usagePatternsData = $("Usage Patterns").all();
    console.log('✅ Found Usage Patterns data:', usagePatternsData?.length || 0, 'items');
  } catch (error) {
    console.log('⚠️ Usage Patterns node not accessible directly');
  }
  
  try {
    buyerIntentData = $("Buyer Intent").all();
    console.log('✅ Found Buyer Intent data:', buyerIntentData?.length || 0, 'items');
  } catch (error) {
    console.log('⚠️ Buyer Intent node not accessible directly');
  }
  
  // Initialize comprehensive analysis structure
  const reviewAnalysis = {
    totalReviewsCollected: 0,
    reviewsUsedForAnalysis: 0,
    summary: {
      total_reviews: 0,
      avg_rating: 0,
      rating_distribution: {},
      key_insights: [],
      authenticity_score: 0
    },
    analysis_results: {
      positive_analysis: {
        purchase_drivers: [],
        product_strengths: [],
        value_perceptions: [],
        marketing_highlights: []
      },
      negative_analysis: {
        product_defects: [],
        service_issues: [],
        unmet_expectations: [],
        problem_usage_patterns: []
      },
      usage_analysis: {
        primary_use_cases: [],
        customer_segments: [],
        usage_frequency: {},
        usage_contexts: []
      },
      buyer_intent: {
        purchase_motivations: [],
        decision_factors: [],
        research_behavior: [],
        competitive_considerations: [],
        buyer_personas: []
      }
    },
    rawReviews: {
      reviews: [],
      ratings: {}
    },
    processing_metadata: {
      processed_at: new Date().toISOString(),
      analysis_types_completed: [],
      data_sources: [],
      success: true
    }
  };
  
  // ======================================================================
  // STEP 1: COLLECT RAW REVIEWS DATA
  // ======================================================================
  
  let rawReviewsData = null;
  let totalReviews = 0;
  
  // Find raw reviews in input data
  for (const input of allInputs) {
    if (input.json?.reviews && Array.isArray(input.json.reviews)) {
      rawReviewsData = input.json;
      totalReviews = input.json.reviews.length;
      console.log(`📊 Found ${totalReviews} raw reviews`);
      break;
    }
  }
  
  if (rawReviewsData && rawReviewsData.reviews) {
    reviewAnalysis.rawReviews.reviews = rawReviewsData.reviews;
    reviewAnalysis.totalReviewsCollected = totalReviews;
    reviewAnalysis.reviewsUsedForAnalysis = Math.min(totalReviews, 100); // First 100 for analysis
    
    // Calculate rating distribution
    const ratingCounts = { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0 };
    let totalRating = 0;
    
    rawReviewsData.reviews.forEach(review => {
      const rating = review.rating || review.stars || 0;
      if (rating >= 1 && rating <= 5) {
        ratingCounts[rating.toString()]++;
        totalRating += rating;
      }
    });
    
    reviewAnalysis.rawReviews.ratings = ratingCounts;
    reviewAnalysis.summary.rating_distribution = ratingCounts;
    reviewAnalysis.summary.total_reviews = totalReviews;
    reviewAnalysis.summary.avg_rating = totalReviews > 0 ? (totalRating / totalReviews) : 0;
    
    console.log(`📈 Rating distribution calculated: avg ${reviewAnalysis.summary.avg_rating.toFixed(2)}`);
    reviewAnalysis.processing_metadata.data_sources.push('raw_reviews');
  }
  
  // ======================================================================
  // STEP 2: COLLECT SPECIALIZED ANALYSIS DATA FROM ANTHROPIC NODES
  // ======================================================================
  
  // Look for specialized analysis data in inputs
  const analysisNodes = [
    { name: 'positive_mentions', expectedKeys: ['purchase_drivers', 'product_strengths', 'value_perceptions'] },
    { name: 'negative_mentions', expectedKeys: ['product_defects', 'service_issues', 'unmet_expectations'] },
    { name: 'usage_patterns', expectedKeys: ['primary_use_cases', 'customer_segments', 'usage_frequency'] },
    { name: 'buyer_intent', expectedKeys: ['purchase_motivations', 'decision_factors', 'research_behavior'] }
  ];
  
  for (const input of allInputs) {
    const responseText = findAIResponse(input.json || input);
    
    if (responseText) {
      // Try to determine analysis type based on content
      const lowerText = responseText.toLowerCase();
      
      // ======================================================================
      // POSITIVE ANALYSIS DETECTION & PROCESSING
      // ======================================================================
      if (lowerText.includes('purchase_drivers') || lowerText.includes('product_strengths') || lowerText.includes('value_perceptions')) {
        const positiveData = parseAnalysisJSON(responseText, 'positive_analysis');
        if (positiveData) {
          console.log('🟢 Processing positive analysis data...');
          
          // Purchase Drivers
          if (positiveData.purchase_drivers) {
            reviewAnalysis.analysis_results.positive_analysis.purchase_drivers = safeArray(positiveData.purchase_drivers);
          }
          
          // Product Strengths
          if (positiveData.product_strengths) {
            reviewAnalysis.analysis_results.positive_analysis.product_strengths = safeArray(positiveData.product_strengths);
          }
          
          // Value Perceptions
          if (positiveData.value_perceptions) {
            reviewAnalysis.analysis_results.positive_analysis.value_perceptions = safeArray(positiveData.value_perceptions);
          }
          
          // Marketing Highlights
          if (positiveData.marketing_highlights) {
            reviewAnalysis.analysis_results.positive_analysis.marketing_highlights = safeArray(positiveData.marketing_highlights);
          }
          
          reviewAnalysis.processing_metadata.analysis_types_completed.push('positive_analysis');
          reviewAnalysis.processing_metadata.data_sources.push('positive_mentions_node');
        }
      }
      
      // ======================================================================
      // NEGATIVE ANALYSIS DETECTION & PROCESSING
      // ======================================================================
      else if (lowerText.includes('product_defects') || lowerText.includes('service_issues') || lowerText.includes('unmet_expectations')) {
        const negativeData = parseAnalysisJSON(responseText, 'negative_analysis');
        if (negativeData) {
          console.log('🔴 Processing negative analysis data...');
          
          // Product Defects
          if (negativeData.product_defects) {
            reviewAnalysis.analysis_results.negative_analysis.product_defects = safeArray(negativeData.product_defects);
          }
          
          // Service Issues
          if (negativeData.service_issues) {
            reviewAnalysis.analysis_results.negative_analysis.service_issues = safeArray(negativeData.service_issues);
          }
          
          // Unmet Expectations
          if (negativeData.unmet_expectations) {
            reviewAnalysis.analysis_results.negative_analysis.unmet_expectations = safeArray(negativeData.unmet_expectations);
          }
          
          // Problem Usage Patterns
          if (negativeData.problem_usage_patterns) {
            reviewAnalysis.analysis_results.negative_analysis.problem_usage_patterns = safeArray(negativeData.problem_usage_patterns);
          }
          
          reviewAnalysis.processing_metadata.analysis_types_completed.push('negative_analysis');
          reviewAnalysis.processing_metadata.data_sources.push('negative_mentions_node');
        }
      }
      
      // ======================================================================
      // USAGE PATTERNS DETECTION & PROCESSING
      // ======================================================================
      else if (lowerText.includes('primary_use_cases') || lowerText.includes('customer_segments') || lowerText.includes('usage_frequency')) {
        const usageData = parseAnalysisJSON(responseText, 'usage_analysis');
        if (usageData) {
          console.log('🎯 Processing usage patterns data...');
          
          // Primary Use Cases
          if (usageData.primary_use_cases) {
            reviewAnalysis.analysis_results.usage_analysis.primary_use_cases = safeArray(usageData.primary_use_cases);
          }
          
          // Customer Segments
          if (usageData.customer_segments) {
            reviewAnalysis.analysis_results.usage_analysis.customer_segments = safeArray(usageData.customer_segments);
          }
          
          // Usage Frequency
          if (usageData.usage_frequency) {
            reviewAnalysis.analysis_results.usage_analysis.usage_frequency = safeObject(usageData.usage_frequency);
          }
          
          // Usage Contexts
          if (usageData.usage_contexts) {
            reviewAnalysis.analysis_results.usage_analysis.usage_contexts = safeArray(usageData.usage_contexts);
          }
          
          reviewAnalysis.processing_metadata.analysis_types_completed.push('usage_analysis');
          reviewAnalysis.processing_metadata.data_sources.push('usage_patterns_node');
        }
      }
      
      // ======================================================================
      // BUYER INTENT DETECTION & PROCESSING
      // ======================================================================
      else if (lowerText.includes('purchase_motivations') || lowerText.includes('decision_factors') || lowerText.includes('research_behavior')) {
        const buyerData = parseAnalysisJSON(responseText, 'buyer_intent');
        if (buyerData) {
          console.log('🧠 Processing buyer intent data...');
          
          // Purchase Motivations
          if (buyerData.purchase_motivations) {
            reviewAnalysis.analysis_results.buyer_intent.purchase_motivations = safeArray(buyerData.purchase_motivations);
          }
          
          // Decision Factors
          if (buyerData.decision_factors) {
            reviewAnalysis.analysis_results.buyer_intent.decision_factors = safeArray(buyerData.decision_factors);
          }
          
          // Research Behavior
          if (buyerData.research_behavior) {
            reviewAnalysis.analysis_results.buyer_intent.research_behavior = safeArray(buyerData.research_behavior);
          }
          
          // Competitive Considerations
          if (buyerData.competitive_considerations) {
            reviewAnalysis.analysis_results.buyer_intent.competitive_considerations = safeArray(buyerData.competitive_considerations);
          }
          
          // Buyer Personas
          if (buyerData.buyer_personas) {
            reviewAnalysis.analysis_results.buyer_intent.buyer_personas = safeArray(buyerData.buyer_personas);
          }
          
          reviewAnalysis.processing_metadata.analysis_types_completed.push('buyer_intent');
          reviewAnalysis.processing_metadata.data_sources.push('buyer_intent_node');
        }
      }
    }
  }
  
  // ======================================================================
  // STEP 3: GENERATE SUMMARY INSIGHTS
  // ======================================================================
  
  const insights = [];
  const analysisTypes = reviewAnalysis.processing_metadata.analysis_types_completed;
  
  if (analysisTypes.includes('positive_analysis')) {
    const drivers = reviewAnalysis.analysis_results.positive_analysis.purchase_drivers;
    if (drivers.length > 0) {
      insights.push(`Top purchase driver: ${drivers[0]?.driver || drivers[0]?.reason || 'Quality and reliability'}`);
    }
  }
  
  if (analysisTypes.includes('negative_analysis')) {
    const defects = reviewAnalysis.analysis_results.negative_analysis.product_defects;
    if (defects.length > 0) {
      insights.push(`Main concern: ${defects[0]?.defect || defects[0]?.issue || 'Product quality issues'}`);
    }
  }
  
  if (analysisTypes.includes('usage_analysis')) {
    const useCases = reviewAnalysis.analysis_results.usage_analysis.primary_use_cases;
    if (useCases.length > 0) {
      insights.push(`Primary use: ${useCases[0]?.use_case || useCases[0]?.usage || 'Daily usage'}`);
    }
  }
  
  if (analysisTypes.includes('buyer_intent')) {
    const motivations = reviewAnalysis.analysis_results.buyer_intent.purchase_motivations;
    if (motivations.length > 0) {
      insights.push(`Key motivation: ${motivations[0]?.motivation || motivations[0]?.reason || 'Need fulfillment'}`);
    }
  }
  
  reviewAnalysis.summary.key_insights = insights;
  reviewAnalysis.summary.authenticity_score = analysisTypes.length * 25; // 25 points per completed analysis type
  
  // ======================================================================
  // STEP 4: FINAL VALIDATION & OUTPUT
  // ======================================================================
  
  console.log('📋 Analysis Summary:');
  console.log(`- Total reviews: ${reviewAnalysis.totalReviewsCollected}`);
  console.log(`- Analysis types completed: ${analysisTypes.join(', ')}`);
  console.log(`- Data sources: ${reviewAnalysis.processing_metadata.data_sources.join(', ')}`);
  console.log(`- Key insights: ${insights.length}`);
  
  // Validate we have meaningful data
  const hasValidData = (
    reviewAnalysis.totalReviewsCollected > 0 ||
    analysisTypes.length > 0
  );
  
  if (!hasValidData) {
    console.warn('⚠️ Limited analysis data collected');
    reviewAnalysis.processing_metadata.success = false;
  }
  
  console.log('✅ Comprehensive review analysis data collection complete!');
  
  // Return the comprehensive analysis data
  return [{
    json: {
      reviewAnalysis: reviewAnalysis,
      rawReviews: reviewAnalysis.rawReviews,
      summary: reviewAnalysis.summary,
      analysis_results: reviewAnalysis.analysis_results,
      _metadata: reviewAnalysis.processing_metadata
    }
  }];
  
} catch (error) {
  console.error('❌ Critical error in review analysis processing:', error);
  
  // Return error state but continue workflow
  return [{
    json: {
      error: error.message,
      reviewAnalysis: {
        totalReviewsCollected: 0,
        summary: {
          total_reviews: 0,
          avg_rating: 0,
          key_insights: ['Error processing analysis data']
        },
        analysis_results: {
          positive_analysis: { purchase_drivers: [], product_strengths: [], value_perceptions: [] },
          negative_analysis: { product_defects: [], service_issues: [], unmet_expectations: [] },
          usage_analysis: { primary_use_cases: [], customer_segments: [], usage_frequency: {} },
          buyer_intent: { purchase_motivations: [], decision_factors: [], research_behavior: [] }
        }
      },
      processing_metadata: {
        success: false,
        error: error.message,
        processed_at: new Date().toISOString()
      }
    }
  }];
}