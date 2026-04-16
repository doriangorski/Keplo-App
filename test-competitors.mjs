#!/usr/bin/env node

import fetch from 'node-fetch';

// Test competitors feature by updating an existing analysis with sample competitor data
async function testCompetitorsFeature() {
  console.log('🔄 Testing Competitors Feature...\n');

  // Sample competitor data that would come from N8N
  const competitorsData = [
    {
      asin: "B08N5WRWNW",
      title: "Echo Dot (4th Gen) | Smart speaker with Alexa | Glacier White",
      imageUrl: "https://m.media-amazon.com/images/I/71Q9d6N7xkL._AC_SL1000_.jpg",
      price: "$49.99",
      rating: 4.7,
      reviewCount: 335809,
      bestSellerRank: "#1 in Smart Home",
      isPrimeEligible: true
    },
    {
      asin: "B07HZLHPKP",
      title: "Google Nest Mini 2nd Generation Smart Speaker with Google Assistant",
      imageUrl: "https://m.media-amazon.com/images/I/71gn2HYJ5NL._AC_SL1500_.jpg",
      price: "$29.99",
      rating: 4.6,
      reviewCount: 18542,
      bestSellerRank: "#5 in Smart Home",
      isPrimeEligible: true
    },
    {
      asin: "B08KJN3333",
      title: "Apple HomePod mini - Space Gray",
      imageUrl: "https://m.media-amazon.com/images/I/71nytMAkQeL._AC_SL1500_.jpg",
      price: "$99.00",
      rating: 4.5,
      reviewCount: 12894,
      bestSellerRank: "#12 in Smart Home",
      isPrimeEligible: false
    },
    {
      asin: "B07PFFMP9P",
      title: "Echo Show 5 (2nd Gen) | Smart display with Alexa | Charcoal",
      imageUrl: "https://m.media-amazon.com/images/I/61azAVCnb0L._AC_SL1000_.jpg",
      price: "$84.99",
      rating: 4.4,
      reviewCount: 95234,
      bestSellerRank: "#3 in Smart Displays",
      isPrimeEligible: true
    },
    {
      asin: "B0BLS7M5B8",
      title: "JBL Charge 5 - Portable Bluetooth Speaker with IP67 Waterproof",
      imageUrl: "https://m.media-amazon.com/images/I/71+avmRnpQL._AC_SL1500_.jpg",
      price: "$139.95",
      rating: 4.5,
      reviewCount: 23456,
      bestSellerRank: "#8 in Bluetooth Speakers",
      isPrimeEligible: true
    }
  ];

  // Simulate a webhook request with competitors data
  const webhookPayload = {
    webhookId: "test-competitors-" + Date.now(),
    n8nId: "test-competitors-" + Date.now(),
    asin: "B08N5WRWNW",
    marketplace: "us",
    productInfo: {
      asin: "B08N5WRWNW",
      title: "Echo Dot (4th Gen)",
      imageUrl: "https://m.media-amazon.com/images/I/71Q9d6N7xkL._AC_SL1000_.jpg",
      marketplace: "us"
    },
    isCompleteAnalysis: true,
    analysisType: "complete",
    analysisNumber: "1",
    totalAnalyses: 1,
    data: {
      // Include minimal analysis data
      analysis_results: {
        positive_analysis: {
          summary: "Test analysis"
        },
        negative_analysis: {
          summary: "Test analysis"
        }
      },
      summary: "Test summary",
      // Add competitors data here
      competitors: competitorsData
    }
  };

  try {
    // First, create a test user and analysis
    console.log('📝 Creating test user and analysis...');
    
    // Get or create a test user
    const userResponse = await fetch('http://localhost:5000/api/auth/user', {
      method: 'GET',
      headers: {
        'Cookie': 'connect.sid=test-session'
      }
    });
    
    if (!userResponse.ok) {
      console.log('⚠️ No authenticated user found. Using test webhook directly.');
    }

    // Send webhook with competitors data
    console.log('📤 Sending webhook with competitors data...\n');
    console.log('Competitors being sent:', competitorsData.length, 'products\n');

    const webhookResponse = await fetch('http://localhost:5000/api/webhook/processed', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(webhookPayload)
    });

    const webhookResult = await webhookResponse.json();
    console.log('📥 Webhook Response:', webhookResult);

    if (webhookResult.success) {
      console.log('\n✅ Competitors data successfully processed!');
      console.log(`Analysis ID: ${webhookResult.analysisId || 'N/A'}`);
      console.log('\nTo view the competitors tab:');
      console.log(`1. Go to http://localhost:5000/analysis/${webhookResult.analysisId || '[ID]'}`);
      console.log('2. Click on the "Compete" tab to see the competitor products');
    } else {
      console.log('\n❌ Failed to process webhook:', webhookResult.message);
    }

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Run the test
testCompetitorsFeature();