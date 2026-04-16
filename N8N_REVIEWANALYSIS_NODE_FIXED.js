// ======================================================================
// FIXED N8N REVIEWANALYSIS NODE - Data Collection from Merge5
// ======================================================================
// Node ID: 770d4a29-dcbd-4f75-86b5-9b8a62a0b324
// Position: [2360, 480]
// 
// DATA FLOW: 
// Process All Reviews → Merge5 (index 0)
// Positive Mentions1 → Merge5 (index 0) 
// Negative Mentions → Merge5 (index 0)
// Usage Patterns1 → Merge5 (index 0)
// Buyer Intent1 → Merge5 (index 0)
// Merge5 → reviewAnalysis (this node)
//
// PROBLEM: Current code tries to access individual nodes directly with $(nodeName)
// SOLUTION: Process the merged input data from Merge5 that contains ALL analysis data
// ======================================================================

try {
  console.log('🚀 Starting reviewAnalysis node - processing Merge5 input data...');
  
  // Get all input data from Merge5 (contains merged analysis from 5 nodes)
  const allInputs = $input.all();
  console.log(`📥 Processing ${allInputs.length} input items from Merge5`);
  
  // Initialize comprehensive analysis structure
  let reviewAnalysis = {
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
      input_count: allInputs.length,
      success: true
    }
  };
  
  // Helper function to safely extract text from AI response
  const extractAIText = (item) => {
    if (!item || !item.json) return null;
    
    const possiblePaths = [
      item.json.text,
      item.json.response,
      item.json.content,
      item.json.output,
      item.json.aiResponse,
      item.json.choices?.[0]?.message?.content
    ];
    
    for (const path of possiblePaths) {
      if (path && typeof path === 'string' && path.trim().length > 0) {
        return path.trim();
      }
    }
    return null;
  };
  
  // Helper function to parse JSON from AI response
  const parseAnalysisJSON = (text, analysisType) => {
    if (!text) return null;
    
    try {
      // Remove markdown code blocks
      let cleanText = text.replace(/```json\s*/gi, '').replace(/```\s*/g, '');
      
      // Extract JSON object
      const jsonStart = cleanText.indexOf('{');
      const jsonEnd = cleanText.lastIndexOf('}') + 1;
      
      if (jsonStart === -1 || jsonEnd === 0) {
        console.warn(`No JSON found in ${analysisType}`);
        return null;
      }
      
      cleanText = cleanText.substring(jsonStart, jsonEnd);
      const parsed = JSON.parse(cleanText);
      console.log(`✅ Parsed ${analysisType} JSON with keys:`, Object.keys(parsed));
      return parsed;
      
    } catch (error) {
      console.error(`❌ Failed to parse ${analysisType} JSON:`, error.message);
      return null;
    }
  };
  
  // Helper function to ensure array format
  const ensureArray = (value) => {
    if (Array.isArray(value)) return value;
    if (typeof value === 'object' && value !== null) {
      return Object.values(value);
    }
    return [];
  };
  
  // Process each input from Merge5
  allInputs.forEach((input, index) => {
    console.log(`📊 Processing input ${index + 1}:`, Object.keys(input.json || {}));
    
    // Check if this is raw reviews data (from Process All Reviews)
    if (input.json && input.json.reviews && Array.isArray(input.json.reviews)) {
      console.log('🔍 Found raw reviews data');
      reviewAnalysis.rawReviews.reviews = input.json.reviews;
      reviewAnalysis.totalReviewsCollected = input.json.totalReviewsCollected || input.json.reviews.length;
      reviewAnalysis.reviewsUsedForAnalysis = input.json.reviewsUsedForAnalysis || Math.min(input.json.reviews.length, 100);
      reviewAnalysis.rawReviews.ratings = input.json.ratings || {};
      reviewAnalysis.summary.total_reviews = reviewAnalysis.totalReviewsCollected;
      reviewAnalysis.summary.avg_rating = parseFloat(input.json.averageRating) || 0;
      reviewAnalysis.summary.rating_distribution = input.json.ratings || {};
      reviewAnalysis.processing_metadata.data_sources.push('raw_reviews');
      return;
    }
    
    // Extract AI analysis text
    const aiText = extractAIText(input);
    if (!aiText) {
      console.log(`⚠️ No AI text found in input ${index + 1}`);
      return;
    }
    
    const lowerText = aiText.toLowerCase();
    
    // Process Positive Analysis (from Positive Mentions1)
    if (lowerText.includes('purchase_drivers') || lowerText.includes('product_strengths') || lowerText.includes('value_perceptions')) {
      console.log('🟢 Processing Positive Analysis data...');
      const positiveData = parseAnalysisJSON(aiText, 'positive_analysis');
      if (positiveData) {
        if (positiveData.purchase_drivers) {
          reviewAnalysis.analysis_results.positive_analysis.purchase_drivers = ensureArray(positiveData.purchase_drivers);
        }
        if (positiveData.product_strengths) {
          reviewAnalysis.analysis_results.positive_analysis.product_strengths = ensureArray(positiveData.product_strengths);
        }
        if (positiveData.value_perceptions) {
          reviewAnalysis.analysis_results.positive_analysis.value_perceptions = ensureArray(positiveData.value_perceptions);
        }
        if (positiveData.marketing_highlights) {
          reviewAnalysis.analysis_results.positive_analysis.marketing_highlights = ensureArray(positiveData.marketing_highlights);
        }
        reviewAnalysis.processing_metadata.analysis_types_completed.push('positive_analysis');
        reviewAnalysis.processing_metadata.data_sources.push('positive_mentions1');
      }
    }
    
    // Process Negative Analysis (from Negative Mentions)
    else if (lowerText.includes('product_defects') || lowerText.includes('service_issues') || lowerText.includes('unmet_expectations')) {
      console.log('🔴 Processing Negative Analysis data...');
      const negativeData = parseAnalysisJSON(aiText, 'negative_analysis');
      if (negativeData) {
        if (negativeData.product_defects) {
          reviewAnalysis.analysis_results.negative_analysis.product_defects = ensureArray(negativeData.product_defects);
        }
        if (negativeData.service_issues) {
          reviewAnalysis.analysis_results.negative_analysis.service_issues = ensureArray(negativeData.service_issues);
        }
        if (negativeData.unmet_expectations) {
          reviewAnalysis.analysis_results.negative_analysis.unmet_expectations = ensureArray(negativeData.unmet_expectations);
        }
        if (negativeData.problem_usage_patterns) {
          reviewAnalysis.analysis_results.negative_analysis.problem_usage_patterns = ensureArray(negativeData.problem_usage_patterns);
        }
        reviewAnalysis.processing_metadata.analysis_types_completed.push('negative_analysis');
        reviewAnalysis.processing_metadata.data_sources.push('negative_mentions');
      }
    }
    
    // Process Usage Analysis (from Usage Patterns1)
    else if (lowerText.includes('primary_use_cases') || lowerText.includes('customer_segments') || lowerText.includes('usage_frequency')) {
      console.log('🎯 Processing Usage Patterns data...');
      const usageData = parseAnalysisJSON(aiText, 'usage_analysis');
      if (usageData) {
        if (usageData.primary_use_cases) {
          reviewAnalysis.analysis_results.usage_analysis.primary_use_cases = ensureArray(usageData.primary_use_cases);
        }
        if (usageData.customer_segments) {
          reviewAnalysis.analysis_results.usage_analysis.customer_segments = ensureArray(usageData.customer_segments);
        }
        if (usageData.usage_frequency) {
          reviewAnalysis.analysis_results.usage_analysis.usage_frequency = usageData.usage_frequency || {};
        }
        if (usageData.usage_contexts) {
          reviewAnalysis.analysis_results.usage_analysis.usage_contexts = ensureArray(usageData.usage_contexts);
        }
        reviewAnalysis.processing_metadata.analysis_types_completed.push('usage_analysis');
        reviewAnalysis.processing_metadata.data_sources.push('usage_patterns1');
      }
    }
    
    // Process Buyer Intent Analysis (from Buyer Intent1)
    else if (lowerText.includes('purchase_motivations') || lowerText.includes('decision_factors') || lowerText.includes('research_behavior')) {
      console.log('🧠 Processing Buyer Intent data...');
      const buyerData = parseAnalysisJSON(aiText, 'buyer_intent');
      if (buyerData) {
        if (buyerData.purchase_motivations) {
          reviewAnalysis.analysis_results.buyer_intent.purchase_motivations = ensureArray(buyerData.purchase_motivations);
        }
        if (buyerData.decision_factors) {
          reviewAnalysis.analysis_results.buyer_intent.decision_factors = ensureArray(buyerData.decision_factors);
        }
        if (buyerData.research_behavior) {
          reviewAnalysis.analysis_results.buyer_intent.research_behavior = ensureArray(buyerData.research_behavior);
        }
        if (buyerData.competitive_considerations) {
          reviewAnalysis.analysis_results.buyer_intent.competitive_considerations = ensureArray(buyerData.competitive_considerations);
        }
        if (buyerData.buyer_personas) {
          reviewAnalysis.analysis_results.buyer_intent.buyer_personas = ensureArray(buyerData.buyer_personas);
        }
        reviewAnalysis.processing_metadata.analysis_types_completed.push('buyer_intent');
        reviewAnalysis.processing_metadata.data_sources.push('buyer_intent1');
      }
    }
  });
  
  // Generate summary insights from collected data
  const insights = [];
  const analysisTypes = reviewAnalysis.processing_metadata.analysis_types_completed;
  
  if (analysisTypes.includes('positive_analysis')) {
    const drivers = reviewAnalysis.analysis_results.positive_analysis.purchase_drivers;
    if (drivers.length > 0) {
      const firstDriver = drivers[0];
      const driverText = firstDriver.driver || firstDriver.reason || firstDriver.motivation || 'Quality and reliability';
      insights.push(`Top purchase driver: ${driverText}`);
    }
  }
  
  if (analysisTypes.includes('negative_analysis')) {
    const defects = reviewAnalysis.analysis_results.negative_analysis.product_defects;
    if (defects.length > 0) {
      const firstDefect = defects[0];
      const defectText = firstDefect.defect || firstDefect.issue || firstDefect.problem || 'Product quality issues';
      insights.push(`Main concern: ${defectText}`);
    }
  }
  
  if (analysisTypes.includes('usage_analysis')) {
    const useCases = reviewAnalysis.analysis_results.usage_analysis.primary_use_cases;
    if (useCases.length > 0) {
      const firstUseCase = useCases[0];
      const useCaseText = firstUseCase.use_case || firstUseCase.usage || firstUseCase.context || 'Daily usage';
      insights.push(`Primary use: ${useCaseText}`);
    }
  }
  
  if (analysisTypes.includes('buyer_intent')) {
    const motivations = reviewAnalysis.analysis_results.buyer_intent.purchase_motivations;
    if (motivations.length > 0) {
      const firstMotivation = motivations[0];
      const motivationText = firstMotivation.motivation || firstMotivation.reason || firstMotivation.driver || 'Need fulfillment';
      insights.push(`Key motivation: ${motivationText}`);
    }
  }
  
  reviewAnalysis.summary.key_insights = insights;
  reviewAnalysis.summary.authenticity_score = analysisTypes.length * 25; // 25 points per completed analysis type
  
  // Final logging
  console.log('📋 ReviewAnalysis Processing Complete:');
  console.log(`- Total reviews collected: ${reviewAnalysis.totalReviewsCollected}`);
  console.log(`- Analysis types completed: ${analysisTypes.join(', ')}`);
  console.log(`- Data sources: ${reviewAnalysis.processing_metadata.data_sources.join(', ')}`);
  console.log(`- Key insights generated: ${insights.length}`);
  console.log(`- Authenticity score: ${reviewAnalysis.summary.authenticity_score}%`);
  
  // Validate we have meaningful data
  const hasValidData = (
    reviewAnalysis.totalReviewsCollected > 0 ||
    analysisTypes.length > 0
  );
  
  if (!hasValidData) {
    console.warn('⚠️ Limited analysis data collected - check Merge5 input connections');
    reviewAnalysis.processing_metadata.success = false;
  }
  
  console.log('✅ ReviewAnalysis node processing complete!');
  
  // Return the comprehensive analysis data
  return [{
    json: reviewAnalysis
  }];
  
} catch (error) {
  console.error('❌ Critical error in reviewAnalysis node:', error);
  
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
        },
        processing_metadata: {
          success: false,
          error: error.message,
          processed_at: new Date().toISOString()
        }
      }
    }
  }];
}