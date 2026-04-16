#!/usr/bin/env node

import fetch from 'node-fetch';

// Test the complete competitors integration with a more robust flow

const webhookId = `test-competitors-${Date.now()}`;

async function runTest() {
  console.log('🔄 Testing Complete Competitors Integration...');
  console.log('Webhook ID:', webhookId);
  
  // First, let's ensure there's an existing analysis to associate with
  const createResponse = await fetch('http://localhost:5000/api/analyses', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer test_zapier_user_token'
    },
    body: JSON.stringify({
      asin: 'B08N5WRWNW',
      marketplace: 'us',
      reviewCount: 100
    })
  });
  
  let analysisId = null;
  if (createResponse.ok) {
    const data = await createResponse.json();
    analysisId = data.analysisId;
    console.log('📝 Created test analysis:', analysisId);
  } else {
    console.log('⚠️ Could not create test analysis, will use webhook only');
  }

  // Now send the webhook with competitors data
  const webhookPayload = {
    webhookId: webhookId,
    n8nId: webhookId,
    analysisType: 'complete',
    analysisId: analysisId,
    totalParts: 1,
    currentPart: 1,
    results: {
      reviewAnalysis: {
        productName: "Echo Show 8 (3rd Gen, 2023 release)",
        asin: "B08N5WRWNW",
        marketplace: "us",
        totalReviews: "15,789",
        overallRating: "4.4",
        insights: {
          strengths: ["Great display", "Good sound"],
          weaknesses: ["Setup issues", "Privacy concerns"],
          opportunities: ["Better instructions", "Privacy features"]
        }
      },
      rawReviews: {
        reviews: []
      },
      priorityActions: {
        actions: []
      },
      deepResearch: {
        findings: []
      },
      contentPlan: {
        plan: []
      },
      demographics: {
        breakdown: []
      },
      rufusAnalysis: {
        analysis: []
      },
      competitors: [
        {
          id: "1",
          asin: "B08N5LNQCX",
          title: "Echo Show 5 (2nd Gen, 2021 release)",
          price: 84.99,
          rating: 4.3,
          reviewCount: 12543,
          imageUrl: "https://m.media-amazon.com/images/I/61J0UFhpl5L._AC_SX679_.jpg",
          salesRank: "#5 in Smart Displays",
          prime: true
        },
        {
          id: "2", 
          asin: "B08KJN3333",
          title: "Echo Show 10 (3rd Gen)",
          price: 249.99,
          rating: 4.2,
          reviewCount: 8932,
          imageUrl: "https://m.media-amazon.com/images/I/51EVETDOOeL._AC_SX679_.jpg",
          salesRank: "#12 in Smart Displays",
          prime: true
        },
        {
          id: "3",
          asin: "B07PF1Y28C", 
          title: "Google Nest Hub (2nd Gen)",
          price: 99.99,
          rating: 4.5,
          reviewCount: 18234,
          imageUrl: "https://m.media-amazon.com/images/I/71D7bVo099L._AC_SX679_.jpg",
          salesRank: "#3 in Smart Displays",
          prime: true
        },
        {
          id: "4",
          asin: "B086YJGKFM",
          title: "Facebook Portal Go",
          price: 149.99,
          rating: 4.1,
          reviewCount: 3456,
          imageUrl: "https://m.media-amazon.com/images/I/61VsYjOIXsL._AC_SX679_.jpg",
          salesRank: "#28 in Smart Displays",
          prime: false
        }
      ]
    }
  };

  console.log('\n📤 Sending webhook with competitors data...');
  console.log(`Competitors count: ${webhookPayload.results.competitors.length}`);
  
  const webhookResponse = await fetch('http://localhost:5000/n8n-webhook/b427b50b-5a02-4c75-86f1-59e08c0a63c4', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(webhookPayload)
  });

  const webhookResult = await webhookResponse.json();
  console.log('\n📥 Webhook Response:', webhookResult);
  
  // Wait a moment for processing
  await new Promise(resolve => setTimeout(resolve, 3000));
  
  // Check the database directly
  console.log('\n🔍 Checking database for competitors data...');
  
  const checkQuery = `
    SELECT 
      id,
      asin,
      marketplace,
      status,
      has_competitors,
      (results->'competitors') IS NOT NULL as competitors_in_results,
      CASE 
        WHEN results->'competitors' IS NOT NULL 
        THEN jsonb_array_length(results->'competitors')
        ELSE 0 
      END as competitor_count,
      webhook_id
    FROM analyses 
    WHERE webhook_id = '${webhookId}'
    OR (asin = 'B08N5WRWNW' AND marketplace = 'us')
    ORDER BY id DESC
    LIMIT 1
  `;
  
  // Use the existing database check script
  const { execSync } = await import('child_process');
  try {
    const result = execSync(`node -e "
      const { Pool } = require('pg');
      const pool = new Pool({
        connectionString: process.env.DATABASE_URL
      });
      
      pool.query(\\\`${checkQuery}\\\`).then(result => {
        if (result.rows.length > 0) {
          const row = result.rows[0];
          console.log('✅ Database Check Results:');
          console.log('Analysis ID:', row.id);
          console.log('Status:', row.status);
          console.log('Has Competitors Flag:', row.has_competitors);
          console.log('Competitors in Results:', row.competitors_in_results);
          console.log('Competitor Count:', row.competitor_count);
          console.log('Webhook ID:', row.webhook_id);
        } else {
          console.log('❌ No analysis found in database');
        }
        pool.end();
      }).catch(err => {
        console.error('Database error:', err);
        pool.end();
      });
    "`, { stdio: 'inherit' });
  } catch (error) {
    console.error('❌ Database check failed:', error.message);
  }
  
  console.log('\n✨ Test complete!');
  console.log('Webhook ID used:', webhookId);
  console.log('\nTo verify in UI:');
  console.log(`1. Go to http://localhost:5000/analysis/${analysisId || '[ID]'}`);
  console.log('2. Click on the "Compete" tab to see the competitor products');
}

runTest().catch(console.error);