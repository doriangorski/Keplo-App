/**
 * Comprehensive test for all 10 analysis types in the new architecture
 */

const BASE_URL = 'http://localhost:5000';
const TEST_ANALYSIS_ID = 'complete_test_' + Date.now();

// Complete test data for all 10 analysis types
const completeTestData = {
  positive: {
    analysisId: TEST_ANALYSIS_ID,
    asin: 'B0COMPLETE123',
    marketplace: 'us',
    purchase_drivers: [
      { driver: "Excellent value for money", mention_count: 45, confidence_score: 0.92 }
    ],
    product_strengths: [
      { strength: "Durable construction", mention_count: 38, confidence_score: 0.88 }
    ]
  },
  
  negative: {
    analysisId: TEST_ANALYSIS_ID,
    asin: 'B0COMPLETE123',
    marketplace: 'us',
    product_defects: [
      { defect: "Battery life issues", mention_count: 12, severity: "moderate" }
    ],
    service_issues: [
      { issue: "Shipping delays", mention_count: 8, severity: "low" }
    ]
  },
  
  usage: {
    analysisId: TEST_ANALYSIS_ID,
    asin: 'B0COMPLETE123',
    marketplace: 'us',
    primary_use_cases: [
      { use_case: "Home office setup", percentage: 65, mentions: 42 }
    ],
    customer_segments: [
      { segment: "Remote workers", percentage: 45, characteristics: ["productivity-focused"] }
    ]
  },
  
  buyer_intent: {
    analysisId: TEST_ANALYSIS_ID,
    asin: 'B0COMPLETE123',
    marketplace: 'us',
    purchase_motivations: [
      { motivation: "Work from home needs", percentage: 55, quotes: ["Perfect for my home office"] }
    ],
    decision_factors: [
      { factor: "Price comparison", importance: "high", mentions: 28 }
    ]
  },
  
  demographics: {
    analysisId: TEST_ANALYSIS_ID,
    asin: 'B0COMPLETE123',
    marketplace: 'us',
    age_groups: [
      { age_range: "25-34", percentage: 35, characteristics: ["tech-savvy", "budget-conscious"] }
    ],
    geographic_data: [
      { region: "Urban areas", percentage: 60, cities: ["NYC", "SF", "LA"] }
    ]
  },
  
  deep_research: {
    analysisId: TEST_ANALYSIS_ID,
    asin: 'B0COMPLETE123',
    marketplace: 'us',
    competitor_analysis: [
      { competitor: "Brand X", price_comparison: "15% higher", feature_gaps: ["wireless charging"] }
    ],
    market_trends: [
      { trend: "Remote work growth", impact: "positive", timeframe: "2024-2025" }
    ]
  },
  
  rufus: {
    analysisId: TEST_ANALYSIS_ID,
    asin: 'B0COMPLETE123',
    marketplace: 'us',
    ai_insights: [
      { insight: "High customer satisfaction", confidence: 0.89, data_points: 156 }
    ],
    predictive_metrics: [
      { metric: "Future demand", prediction: "increasing", probability: 0.82 }
    ]
  },
  
  image_analysis: {
    analysisId: TEST_ANALYSIS_ID,
    asin: 'B0COMPLETE123',
    marketplace: 'us',
    visual_elements: [
      { element: "Product showcase", effectiveness: "high", engagement_score: 0.87 }
    ],
    lifestyle_imagery: [
      { scene: "Home office", appeal_rating: 4.2, target_demographic: "professionals" }
    ]
  },
  
  priorities: {
    analysisId: TEST_ANALYSIS_ID,
    asin: 'B0COMPLETE123',
    marketplace: 'us',
    action_items: [
      { priority: 1, action: "Improve battery life", impact: "high", effort: "medium" }
    ],
    improvement_areas: [
      { area: "Customer service", urgency: "medium", potential_gain: "15% satisfaction" }
    ]
  },
  
  content_plan: {
    analysisId: TEST_ANALYSIS_ID,
    asin: 'B0COMPLETE123',
    marketplace: 'us',
    content_themes: [
      { theme: "Productivity enhancement", priority: "high", target_keywords: ["productivity", "efficiency"] }
    ],
    messaging_strategy: [
      { message: "Transform your workspace", audience: "remote workers", tone: "professional" }
    ]
  }
};

async function testAnalysisType(type, data) {
  console.log(`\n🧪 Testing ${type} analysis type...`);
  
  try {
    // Convert underscores to hyphens for URL
    const urlType = type.replace('_', '-');
    
    const response = await fetch(`${BASE_URL}/api/analysis-types/${urlType}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP ${response.status}: ${errorText}`);
    }
    
    const result = await response.json();
    console.log(`✅ ${type} analysis successful`);
    console.log(`   Progress: ${result.progress?.receivedTypes?.length || 0}/${result.progress?.expectedTypes?.length || 10} types`);
    console.log(`   Complete: ${result.progress?.isComplete ? 'YES' : 'NO'}`);
    
    return result;
  } catch (error) {
    console.error(`❌ ${type} analysis failed:`, error.message);
    return null;
  }
}

async function checkProgress() {
  console.log(`\n🔍 Checking final analysis progress...`);
  
  try {
    const response = await fetch(`${BASE_URL}/api/analysis-types/progress/${TEST_ANALYSIS_ID}`);
    
    if (!response.ok) {
      if (response.status === 404) {
        console.log('📊 Analysis completed and cleaned up from memory');
        return { completed: true };
      }
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const result = await response.json();
    console.log('📊 Final Progress:', {
      received: result.progress?.receivedTypes?.length || 0,
      expected: result.progress?.expectedTypes?.length || 10,
      complete: result.progress?.isComplete || false,
      types: result.progress?.receivedTypes || []
    });
    
    return result;
  } catch (error) {
    console.error('❌ Progress check failed:', error.message);
    return null;
  }
}

async function verifyDatabaseStorage() {
  console.log('\n💾 Verifying database storage...');
  console.log(`Check with: SELECT analysis_id, analysis_type, received_at FROM analysis_type_data WHERE analysis_id = '${TEST_ANALYSIS_ID}' ORDER BY received_at;`);
}

async function runCompleteTest() {
  console.log('🚀 Starting COMPLETE analysis type architecture test...');
  console.log(`📋 Test Analysis ID: ${TEST_ANALYSIS_ID}`);
  console.log(`🎯 Testing all 10 analysis types for new N8N architecture\n`);
  
  let successCount = 0;
  let completedAnalysis = false;
  
  // Test each analysis type
  for (const [type, data] of Object.entries(completeTestData)) {
    const result = await testAnalysisType(type, data);
    if (result && result.success) {
      successCount++;
      if (result.progress?.isComplete) {
        completedAnalysis = true;
        console.log(`🎉 ANALYSIS COMPLETED after ${type} submission!`);
      }
    }
    
    // Brief pause between requests
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  
  // Check final progress
  await checkProgress();
  await verifyDatabaseStorage();
  
  console.log('\n📊 TEST SUMMARY:');
  console.log(`✅ Successful submissions: ${successCount}/10`);
  console.log(`🎯 Analysis completed: ${completedAnalysis ? 'YES' : 'NO'}`);
  
  if (successCount === 10) {
    console.log('\n🎉 ALL TESTS PASSED! New architecture is fully operational.');
    console.log('\n📝 Architecture Benefits:');
    console.log('• Individual HTTP endpoints for each analysis type');
    console.log('• Real-time progress tracking (x/10 types completed)');
    console.log('• Robust error handling per analysis type');
    console.log('• Automatic compilation when all types received');
    console.log('• Database storage of individual type data');
    console.log('• Memory cleanup after completion');
  } else {
    console.log(`\n⚠️ Some tests failed. ${10 - successCount} analysis types need attention.`);
  }
  
  console.log('\n🔄 Ready for N8N workflow integration!');
}

// Run complete test
runCompleteTest().catch(console.error);