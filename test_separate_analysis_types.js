/**
 * Test script for new separate analysis type architecture
 * Tests individual HTTP endpoints for each analysis type
 */

const BASE_URL = 'http://localhost:5000';
const TEST_ANALYSIS_ID = 'test_analysis_' + Date.now();

// Sample data for each analysis type
const testData = {
  positive: {
    analysisId: TEST_ANALYSIS_ID,
    asin: 'B0TEST123',
    marketplace: 'us',
    purchase_drivers: [
      {
        driver: "Professional quality at affordable price",
        mention_count: 45,
        confidence_score: 0.92
      }
    ],
    product_strengths: [
      {
        strength: "Magnetic diffuser design",
        mention_count: 38,
        confidence_score: 0.88
      }
    ]
  },
  
  negative: {
    analysisId: TEST_ANALYSIS_ID,
    asin: 'B0TEST123',
    marketplace: 'us',
    product_defects: [
      {
        defect: "Short battery life",
        mention_count: 12,
        severity: "moderate"
      }
    ],
    service_issues: [
      {
        issue: "Delayed shipping",
        mention_count: 8,
        severity: "low"
      }
    ]
  },
  
  usage: {
    analysisId: TEST_ANALYSIS_ID,
    asin: 'B0TEST123',
    marketplace: 'us',
    primary_use_cases: [
      {
        use_case: "Home aromatherapy",
        percentage: 65,
        mentions: 42
      }
    ],
    customer_segments: [
      {
        segment: "Young professionals",
        percentage: 45,
        characteristics: ["health-conscious", "budget-aware"]
      }
    ]
  },
  
  buyer_intent: {
    analysisId: TEST_ANALYSIS_ID,
    asin: 'B0TEST123',
    marketplace: 'us',
    purchase_motivations: [
      {
        motivation: "Health and wellness benefits",
        percentage: 55,
        quotes: ["Great for relaxation after work"]
      }
    ],
    decision_factors: [
      {
        factor: "Price comparison",
        importance: "high",
        mentions: 28
      }
    ]
  }
};

async function testAnalysisType(type, data) {
  console.log(`\n🧪 Testing ${type} analysis type...`);
  
  try {
    const response = await fetch(`${BASE_URL}/api/analysis-types/${type}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const result = await response.json();
    console.log(`✅ ${type} analysis successful:`, result.message);
    console.log(`   Progress: ${result.progress?.receivedTypes?.length || 0}/${result.progress?.expectedTypes?.length || 10} types`);
    
    return result;
  } catch (error) {
    console.error(`❌ ${type} analysis failed:`, error.message);
    return null;
  }
}

async function checkProgress() {
  console.log(`\n🔍 Checking analysis progress for ${TEST_ANALYSIS_ID}...`);
  
  try {
    const response = await fetch(`${BASE_URL}/api/analysis-types/progress/${TEST_ANALYSIS_ID}`);
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const result = await response.json();
    console.log('📊 Progress:', result.progress);
    
    return result;
  } catch (error) {
    console.error('❌ Progress check failed:', error.message);
    return null;
  }
}

async function runTests() {
  console.log('🚀 Starting separate analysis type tests...');
  console.log(`📋 Test Analysis ID: ${TEST_ANALYSIS_ID}`);
  
  // Test each analysis type individually
  for (const [type, data] of Object.entries(testData)) {
    await testAnalysisType(type, data);
    await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second between tests
  }
  
  // Check final progress
  await checkProgress();
  
  console.log('\n🎉 All tests completed!');
  console.log('\n📝 Next steps:');
  console.log('1. Check server logs for processing details');
  console.log('2. Verify data storage in analysis_type_data table');
  console.log('3. Test with remaining analysis types (demographics, deep_research, etc.)');
  console.log('4. Update N8N workflow to use these endpoints');
}

// Run tests
runTests().catch(console.error);