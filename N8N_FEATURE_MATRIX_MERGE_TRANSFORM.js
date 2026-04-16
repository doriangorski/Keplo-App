// N8N Code Node: Feature Matrix Data Merge & Transform
// Transforms raw text array from AI nodes into frontend-ready payload

const inputs = $input.all();

try {
  // N8N Merge node passes data as separate inputs, each containing the AI response
  console.log('Processing', inputs.length, 'merged inputs');
  
  // Initialize the final structure for frontend
  let featureMatrixData = {
    products: [],
    featureCorrelations: [],
    keyInsights: {
      criticalSuccessFactors: [],
      competitiveAdvantages: [],
      marketGaps: [],
      pricingInsights: []
    },
    recommendations: {
      featurePriorities: [],
      competitiveStrategies: [],
      marketingFocus: []
    }
  };

  // Helper function to extract JSON from markdown text
  function extractJSON(text) {
    if (!text || typeof text !== 'string') return null;
    
    // Look for multiple JSON blocks in the text
    const matches = text.match(/```json\s*([\s\S]*?)\s*```/g);
    const results = [];
    
    if (matches) {
      matches.forEach((match, index) => {
        let jsonStr = match.replace(/```json\s*/, '').replace(/\s*```/, '').trim();
        
        // Handle truncation markers more aggressively
        if (jsonStr.includes('...[Truncated]')) {
          // Find the last complete structure before truncation
          const truncatedIndex = jsonStr.indexOf('...[Truncated]');
          let workingStr = jsonStr.substring(0, truncatedIndex);
          
          // Find last complete item (array element or object property)
          const lastCompletePositions = [
            workingStr.lastIndexOf('",'),
            workingStr.lastIndexOf('"}'),
            workingStr.lastIndexOf('},'),
            workingStr.lastIndexOf('],'),
            workingStr.lastIndexOf(']'),
            workingStr.lastIndexOf('}')
          ].filter(pos => pos > 0);
          
          if (lastCompletePositions.length > 0) {
            const lastComplete = Math.max(...lastCompletePositions);
            workingStr = workingStr.substring(0, lastComplete + 1);
            
            // Balance braces and brackets
            let openBraces = (workingStr.match(/{/g) || []).length;
            let closeBraces = (workingStr.match(/}/g) || []).length;
            let openBrackets = (workingStr.match(/\[/g) || []).length;
            let closeBrackets = (workingStr.match(/\]/g) || []).length;
            
            while (openBrackets > closeBrackets) {
              workingStr += ']';
              closeBrackets++;
            }
            while (openBraces > closeBraces) {
              workingStr += '}';
              closeBraces++;
            }
            
            jsonStr = workingStr;
          }
        }
        
        // Clean up escaped newlines
        jsonStr = jsonStr.replace(/\\n/g, '\n');
        
        try {
          const parsed = JSON.parse(jsonStr);
          results.push(parsed);
          console.log(`Successfully parsed JSON block ${index + 1}:`, Object.keys(parsed));
        } catch (error) {
          console.log(`JSON parse error for block ${index + 1}:`, error.message);
          console.log('Failed JSON preview:', jsonStr.substring(0, 300) + '...');
        }
      });
    }
    
    // Return merged results or single result
    if (results.length === 0) return null;
    if (results.length === 1) return results[0];
    
    // Merge multiple JSON objects
    const merged = {};
    results.forEach(result => {
      Object.assign(merged, result);
    });
    return merged;
  }

  // Extract data from each merged input
  inputs.forEach((input, i) => {
    console.log(`Processing input ${i}:`, typeof input?.json);
    
    // Each input from the merge should contain the AI response text
    let aiText = input?.json?.text || input?.json?.response || input?.json?.content || '';
    
    if (typeof aiText === 'string') {
      const data = extractJSON(aiText);
      if (!data) {
        console.log(`No valid JSON found in input ${i}`);
        return;
      }
      
      console.log(`Extracted from input ${i}:`, Object.keys(data));

      // Handle the various data types that might be in each input
      
      // Handle complete product data (from final integration node)
      if (data.products && Array.isArray(data.products)) {
        console.log(`Found complete product data with ${data.products.length} products`);
        featureMatrixData.products = data.products;
        
        // Also extract other data from this complete structure
        if (data.featureCorrelations) {
          featureMatrixData.featureCorrelations = data.featureCorrelations;
        }
        if (data.keyInsights) {
          featureMatrixData.keyInsights = data.keyInsights;
        }
        if (data.recommendations) {
          featureMatrixData.recommendations = data.recommendations;
        }
        return; // Skip other processing if we have complete data
      }
      
      // Handle individual features array
      if (data.features && Array.isArray(data.features)) {
        console.log(`Found ${data.features.length} features`);
        
        if (!featureMatrixData.products[0]) {
          featureMatrixData.products[0] = {
            metrics: {
              asin: "EXTRACTED_FROM_ANALYSIS",
              title: "Product Analysis Result",
              price: "TBD",
              rating: 0,
              totalReviews: 0,
              pricePoint: "mid-range"
            },
            features: [],
            problemAreas: [],
            customerInsights: "Analysis-based customer insights"
          };
        }
        
        // Transform feature data to match expected frontend format
        const transformedFeatures = data.features.map(feature => ({
          name: feature.feature || feature.name,
          mentions: feature.mentions || 0,
          sentiment: feature.sentiment || 'neutral',
          impact: feature.impact || 'medium',
          example: feature.examples ? feature.examples[0] : (feature.example || '')
        }));
        
        featureMatrixData.products[0].features.push(...transformedFeatures);
      }
      
      // Handle problem areas
      if (data.problemAreas && Array.isArray(data.problemAreas)) {
        console.log(`Found ${data.problemAreas.length} problem areas`);
        
        if (!featureMatrixData.products[0]) {
          featureMatrixData.products[0] = {
            metrics: {
              asin: "EXTRACTED_FROM_ANALYSIS",
              title: "Product Analysis Result",
              price: "TBD",
              rating: 0,
              totalReviews: 0,
              pricePoint: "mid-range"
            },
            features: [],
            problemAreas: [],
            customerInsights: "Analysis-based customer insights"
          };
        }
        
        // Transform problem areas to match expected frontend format
        const transformedProblems = data.problemAreas.map(problem => ({
          issue: problem.issue || problem.problem,
          severity: problem.severity?.toLowerCase() || 'medium',
          frequency: problem.frequency || 0,
          example: problem.customerQuote || problem.example || '',
          solution: problem.solution || problem.recommendation || ''
        }));
        
        featureMatrixData.products[0].problemAreas.push(...transformedProblems);
      }
      
      // Handle feature correlations
      if (data.featureCorrelations && Array.isArray(data.featureCorrelations)) {
        console.log(`Found ${data.featureCorrelations.length} correlations`);
        
        // Transform correlations to match expected frontend format
        const transformedCorrelations = data.featureCorrelations.map(corr => ({
          feature: corr.feature,
          salesCorrelation: corr.salesImpact || corr.salesCorrelation || 0,
          reviewCorrelation: corr.reviewImpact || corr.reviewCorrelation || 0,
          significance: corr.significanceLevel || corr.significance || 'medium',
          explanation: corr.explanation || corr.recommendation || ''
        }));
        
        featureMatrixData.featureCorrelations.push(...transformedCorrelations);
      }
      
      // Handle key insights
      if (data.keyInsights && typeof data.keyInsights === 'object') {
        console.log('Found key insights');
        Object.keys(data.keyInsights).forEach(key => {
          if (featureMatrixData.keyInsights[key] && Array.isArray(data.keyInsights[key])) {
            featureMatrixData.keyInsights[key].push(...data.keyInsights[key]);
          }
        });
      }
      
      // Handle recommendations
      if (data.recommendations && typeof data.recommendations === 'object') {
        console.log('Found recommendations');
        Object.keys(data.recommendations).forEach(key => {
          if (featureMatrixData.recommendations[key] && Array.isArray(data.recommendations[key])) {
            featureMatrixData.recommendations[key].push(...data.recommendations[key]);
          }
        });
      }
      
      // Handle market metrics (update product metrics if exists)
      if (data.marketMetrics && featureMatrixData.products[0]) {
        console.log('Found market metrics');
        
        if (data.marketMetrics.bsr_rankings && data.marketMetrics.bsr_rankings.length > 0) {
          const primaryBSR = data.marketMetrics.bsr_rankings[0];
          featureMatrixData.products[0].metrics.bsr = `${primaryBSR.rank} in ${primaryBSR.category}`;
        }
        
        if (data.marketMetrics.revenue_estimate) {
          featureMatrixData.products[0].metrics.revenue = data.marketMetrics.revenue_estimate;
        }
        
        if (data.marketMetrics.rating) {
          featureMatrixData.products[0].metrics.rating = data.marketMetrics.rating;
        }
        
        if (data.marketMetrics.totalReviews) {
          featureMatrixData.products[0].metrics.totalReviews = data.marketMetrics.totalReviews;
        }
      }
    }
  });

// Clean up and deduplicate if we built the data incrementally
if (featureMatrixData.products[0] && featureMatrixData.products[0].features) {
  // Remove duplicate features
  const uniqueFeatures = [];
  const featureNames = new Set();
  
  featureMatrixData.products[0].features.forEach(feature => {
    if (!featureNames.has(feature.feature)) {
      featureNames.add(feature.feature);
      uniqueFeatures.push(feature);
    }
  });
  
  featureMatrixData.products[0].features = uniqueFeatures;
  console.log(`Final product has ${uniqueFeatures.length} unique features`);
}

// Remove duplicate correlations
if (featureMatrixData.featureCorrelations.length > 0) {
  const uniqueCorrelations = [];
  const correlationNames = new Set();

  featureMatrixData.featureCorrelations.forEach(correlation => {
    if (!correlationNames.has(correlation.feature)) {
      correlationNames.add(correlation.feature);
      uniqueCorrelations.push(correlation);
    }
  });

  featureMatrixData.featureCorrelations = uniqueCorrelations;
}

// Clean up insights and recommendations (remove duplicates)
Object.keys(featureMatrixData.keyInsights).forEach(key => {
  if (Array.isArray(featureMatrixData.keyInsights[key])) {
    featureMatrixData.keyInsights[key] = [...new Set(featureMatrixData.keyInsights[key])];
  }
});

Object.keys(featureMatrixData.recommendations).forEach(key => {
  if (Array.isArray(featureMatrixData.recommendations[key])) {
    featureMatrixData.recommendations[key] = [...new Set(featureMatrixData.recommendations[key])];
  }
});

// Ensure we have at least one product for the frontend
if (featureMatrixData.products.length === 0) {
  featureMatrixData.products.push({
    metrics: {
      asin: "ANALYSIS_RESULT",
      title: "Feature Matrix Analysis",
      price: "N/A",
      rating: 0,
      totalReviews: 0,
      pricePoint: "analysis"
    },
    features: [],
    problemAreas: []
  });
}

  // Create final frontend payload structure
  const frontendPayload = {
    status: "success",
    type: "feature_matrix",
    timestamp: new Date().toISOString(),
    data: featureMatrixData
  };

  console.log('Final Feature Matrix Summary:');
  console.log(`- Products: ${featureMatrixData.products.length}`);
  console.log(`- Features: ${featureMatrixData.products[0]?.features?.length || 0}`);
  console.log(`- Problem Areas: ${featureMatrixData.products[0]?.problemAreas?.length || 0}`);
  console.log(`- Correlations: ${featureMatrixData.featureCorrelations.length}`);
  console.log(`- Success Factors: ${featureMatrixData.keyInsights.criticalSuccessFactors.length}`);

  return [{ json: frontendPayload }];
  
} catch (error) {
  return [{
    json: {
      status: "error",
      type: "feature_matrix",
      timestamp: new Date().toISOString(),
      error: 'Feature Matrix merge failed',
      message: error.message,
      debug: {
        input_count: inputs.length,
        input_types: inputs.map(inp => typeof inp?.json)
      }
    }
  }];
}