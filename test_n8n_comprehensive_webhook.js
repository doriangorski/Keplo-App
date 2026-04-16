/**
 * N8N Comprehensive Webhook Test Script
 * Tests the enhanced webhook endpoint with comprehensive data structure
 */

import fetch from 'node-fetch';

// Test data structure matching the N8N specification
const comprehensiveTestData = {
  briefId: "421",
  userId: "42850877",
  revisionId: "rev_test_1234567890",
  webhookId: "webhook_test_abcd1234",
  submissionTimestamp: "2025-07-16T12:35:54.513Z",
  totalImages: 10,
  processedImages: {
    listingImages_1_3: {
      success: true,
      processedCount: 3,
      processingTime: "45.2s",
      images: [
        {
          imageId: "5134",
          imageType: "listing",
          imageTitle: "Listing Image 1 (Hero)",
          processedCreativeDirection: "Professional product photo of organic vitamin D3 K2 drops bottle on clean white background with natural lighting, highlighting the amber glass dropper and premium label design. Sharp focus on product details, minimal shadows, crisp edges for Amazon marketplace visibility.",
          revisionApplied: true,
          processingMetadata: {
            aiModel: "dall-e-3",
            processingTime: "15.1s",
            revisionInstructions: "Make the background pure white and increase product visibility",
            qualityScore: 0.95
          }
        },
        {
          imageId: "5135",
          imageType: "listing",
          imageTitle: "Listing Image 2",
          processedCreativeDirection: "Lifestyle scene showing the vitamin D3 K2 drops being used by a health-conscious person in a bright, modern kitchen setting. Natural morning light streaming through windows, emphasizing daily wellness routine and supplement benefits.",
          revisionApplied: true,
          processingMetadata: {
            aiModel: "dall-e-3",
            processingTime: "18.3s",
            revisionInstructions: "Add more natural lighting and make the setting more relatable",
            qualityScore: 0.92
          }
        },
        {
          imageId: "5136",
          imageType: "listing",
          imageTitle: "Listing Image 3",
          processedCreativeDirection: "Scientific diagram explaining the synergistic benefits of vitamin D3 and K2 combination, featuring molecular structures, absorption pathways, and health benefits with clean infographic-style presentation suitable for Amazon listing.",
          revisionApplied: true,
          processingMetadata: {
            aiModel: "dall-e-3",
            processingTime: "12.8s",
            revisionInstructions: "Simplify the scientific content for general audience",
            qualityScore: 0.89
          }
        }
      ]
    },
    listingImages_4_7: {
      success: true,
      processedCount: 4,
      processingTime: "52.8s",
      images: [
        {
          imageId: "5137",
          imageType: "listing",
          imageTitle: "Listing Image 4",
          processedCreativeDirection: "Product benefits comparison chart showing vitamin D3 K2 drops vs competitors, highlighting superior absorption, purity, and value proposition with professional graphic design elements.",
          revisionApplied: true,
          processingMetadata: {
            aiModel: "dall-e-3",
            processingTime: "14.2s",
            revisionInstructions: "Make the comparison more visually appealing",
            qualityScore: 0.91
          }
        },
        {
          imageId: "5138",
          imageType: "listing", 
          imageTitle: "Listing Image 5",
          processedCreativeDirection: "Ingredient sourcing story showing natural vitamin D3 from lanolin and vitamin K2 MK-7 from fermented natto, emphasizing premium quality and natural origins with earthy, organic visual elements.",
          revisionApplied: true,
          processingMetadata: {
            aiModel: "dall-e-3",
            processingTime: "16.1s",
            revisionInstructions: "Emphasize natural and organic aspects",
            qualityScore: 0.93
          }
        },
        {
          imageId: "5139",
          imageType: "listing",
          imageTitle: "Listing Image 6", 
          processedCreativeDirection: "Dosage and usage instructions with clear visual guide showing recommended daily intake, timing, and administration method with professional medical-style presentation.",
          revisionApplied: true,
          processingMetadata: {
            aiModel: "dall-e-3",
            processingTime: "11.9s",
            revisionInstructions: "Make dosage instructions clearer and more professional",
            qualityScore: 0.87
          }
        },
        {
          imageId: "5140",
          imageType: "listing",
          imageTitle: "Listing Image 7",
          processedCreativeDirection: "Customer testimonial section featuring authentic reviews and health transformation stories with professional layout design suitable for Amazon marketplace trust-building.",
          revisionApplied: true,
          processingMetadata: {
            aiModel: "dall-e-3",
            processingTime: "10.6s",
            revisionInstructions: "Enhance trustworthiness and authenticity",
            qualityScore: 0.88
          }
        }
      ]
    },
    aplusPages_8_10: {
      success: true,
      processedCount: 3,
      processingTime: "38.9s",
      images: [
        {
          imageId: "5141",
          imageType: "aplus",
          imageTitle: "A+ Content Module 1",
          processedCreativeDirection: "Premium brand story section highlighting the company's commitment to health and wellness, featuring founder information, quality standards, and manufacturing excellence with sophisticated design elements.",
          revisionApplied: true,
          processingMetadata: {
            aiModel: "dall-e-3",
            processingTime: "13.4s",
            revisionInstructions: "Make the brand story more compelling and trustworthy",
            qualityScore: 0.94
          }
        },
        {
          imageId: "5142",
          imageType: "aplus",
          imageTitle: "A+ Content Module 2",
          processedCreativeDirection: "Scientific research and clinical studies supporting vitamin D3 K2 efficacy, presented with academic credibility and easy-to-understand visual summaries for consumer education.",
          revisionApplied: true,
          processingMetadata: {
            aiModel: "dall-e-3",
            processingTime: "15.7s",
            revisionInstructions: "Balance scientific accuracy with accessibility",
            qualityScore: 0.90
          }
        },
        {
          imageId: "5143",
          imageType: "aplus",
          imageTitle: "A+ Content Module 3",
          processedCreativeDirection: "Quality assurance and testing protocols showcase featuring third-party lab testing, purity verification, and quality control measures with professional certification imagery.",
          revisionApplied: true,
          processingMetadata: {
            aiModel: "dall-e-3",
            processingTime: "9.8s",
            revisionInstructions: "Emphasize quality control and safety measures",
            qualityScore: 0.92
          }
        }
      ]
    },
    aplusPages_11_13: {
      success: false,
      processedCount: 0,
      processingTime: "0s",
      errors: ["Timeout during processing", "AI model temporarily unavailable"],
      images: []
    }
  },
  dataIntegrity: {
    dataValidated: true,
    validationTimestamp: "2025-07-16T12:38:22.156Z",
    checksumVerified: true,
    totalProcessingTime: "136.9s"
  }
};

// Legacy test data for backward compatibility
const legacyTestData = {
  userID: "42850877",
  briefId: "421",
  webhookId: "webhook_legacy_test_123",
  imageId: ["5134", "5135", "5136"],
  revisedCreativeDirection: [
    "Professional product photo of organic vitamin D3 K2 drops bottle on white background with natural lighting...",
    "Lifestyle scene showing vitamin D3 K2 drops usage in modern kitchen setting...",
    "Scientific diagram explaining vitamin D3 and K2 synergistic benefits..."
  ]
};

async function testWebhookEndpoint(endpoint, testData, testName) {
  console.log(`\n🧪 Testing ${testName}...`);
  console.log(`📡 Endpoint: ${endpoint}`);
  console.log(`📊 Data size: ${JSON.stringify(testData).length} characters`);
  
  try {
    const response = await fetch(`http://localhost:5000${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(testData)
    });
    
    const responseData = await response.json();
    
    console.log(`✅ Status: ${response.status}`);
    console.log(`📋 Response:`, JSON.stringify(responseData, null, 2));
    
    return responseData;
    
  } catch (error) {
    console.error(`❌ Test failed:`, error.message);
    return { error: error.message };
  }
}

async function runAllTests() {
  console.log('🚀 N8N Comprehensive Webhook Test Suite');
  console.log('='.repeat(50));
  
  // Test 1: Validation endpoint with comprehensive data
  await testWebhookEndpoint('/api/webhook/revision-test', comprehensiveTestData, 'Comprehensive Data Validation');
  
  // Test 2: Validation endpoint with legacy data
  await testWebhookEndpoint('/api/webhook/revision-test', legacyTestData, 'Legacy Data Validation');
  
  // Test 3: Main webhook endpoint with comprehensive data
  await testWebhookEndpoint('/api/webhook/revision-completed', comprehensiveTestData, 'Comprehensive Webhook Processing');
  
  // Test 4: Main webhook endpoint with legacy data
  await testWebhookEndpoint('/api/webhook/revision-completed', legacyTestData, 'Legacy Webhook Processing');
  
  // Test 5: Invalid data structure
  const invalidData = {
    someInvalidField: "test",
    missingRequiredFields: true
  };
  await testWebhookEndpoint('/api/webhook/revision-test', invalidData, 'Invalid Data Structure');
  
  console.log('\n🎉 Test suite completed!');
  console.log('📋 Review the logs above to verify webhook functionality');
}

// Run tests if this script is executed directly
runAllTests().catch(console.error);

export { runAllTests, testWebhookEndpoint, comprehensiveTestData, legacyTestData };