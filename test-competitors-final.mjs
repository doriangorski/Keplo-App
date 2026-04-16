#!/usr/bin/env node

import fetch from 'node-fetch';

// Final test to verify competitors feature is working
const webhookId = `test-competitors-final-${Date.now()}`;

async function runTest() {
  console.log('🔄 Testing Competitors Feature - Final Test...');
  console.log('Webhook ID:', webhookId);

  // Send webhook with competitors data
  const webhookPayload = {
    webhookId: webhookId,
    n8nId: webhookId,
    analysisType: 'complete',
    analysisId: null,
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
          strengths: ["Great display", "Good sound", "Easy setup"],
          weaknesses: ["Privacy concerns", "Limited app selection"],
          opportunities: ["Better privacy features", "More app integrations"]
        }
      },
      rawReviews: {
        reviews: [
          {
            id: "1",
            rating: 5,
            title: "Great device!",
            content: "Love my Echo Show 8",
            verified: true
          }
        ]
      },
      priorityActions: {
        actions: [
          {
            priority: "high",
            action: "Address privacy concerns",
            impact: "Increase trust and sales"
          }
        ]
      },
      deepResearch: {
        findings: [
          {
            topic: "Usage patterns",
            insight: "Most users use for video calls and smart home control"
          }
        ]
      },
      contentPlan: {
        plan: [
          {
            section: "Hero",
            content: "Focus on smart home integration"
          }
        ]
      },
      demographics: {
        breakdown: [
          {
            segment: "Tech enthusiasts",
            percentage: 45
          }
        ]
      },
      rufusAnalysis: {
        analysis: [
          {
            question: "Is this good for video calls?",
            answer: "Yes, excellent for video calls with 8-inch HD screen"
          }
        ]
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
        },
        {
          id: "5",
          asin: "B09B8W5FW7",
          title: "Lenovo Smart Display 7",
          price: 69.99,
          rating: 4.0,
          reviewCount: 2871,
          imageUrl: "https://m.media-amazon.com/images/I/71kJp9cPCGL._AC_SX679_.jpg",
          salesRank: "#18 in Smart Displays",
          prime: true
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

  const responseText = await webhookResponse.text();
  console.log('\n📥 Webhook Response:', responseText);
  
  // Wait for processing
  console.log('\n⏳ Waiting for webhook processing...');
  await new Promise(resolve => setTimeout(resolve, 3000));
  
  // Check the database for the analysis with competitors
  console.log('\n🔍 Checking database for competitors data...');
  
  const { execSync } = await import('child_process');
  try {
    const result = execSync(`node -e "
      const { Pool } = require('pg');
      const pool = new Pool({
        connectionString: process.env.DATABASE_URL
      });
      
      pool.query(\\\`
        SELECT 
          id,
          asin,
          marketplace,
          status,
          (results->'competitors') IS NOT NULL as has_competitors,
          CASE 
            WHEN results->'competitors' IS NOT NULL 
            THEN jsonb_array_length(results->'competitors')
            ELSE 0 
          END as competitor_count,
          webhook_id,
          TO_CHAR(created_at, 'HH24:MI:SS') as created_time
        FROM analyses 
        WHERE webhook_id = '${webhookId}'
        OR webhook_id LIKE 'test-competitors-%'
        ORDER BY id DESC
        LIMIT 3
      \\\`).then(result => {
        if (result.rows.length > 0) {
          console.log('\\n📊 Database Results:');
          result.rows.forEach((row, idx) => {
            console.log('\\n' + (idx === 0 ? '✅ LATEST:' : 'Previous:'));
            console.log('  Analysis ID:', row.id);
            console.log('  Status:', row.status);
            console.log('  Has Competitors:', row.has_competitors);
            console.log('  Competitor Count:', row.competitor_count);
            console.log('  Webhook ID:', row.webhook_id);
            console.log('  Created:', row.created_time);
          });
        } else {
          console.log('❌ No analysis found in database');
        }
        pool.end();
      }).catch(err => {
        console.error('Database error:', err.message);
        pool.end();
      });
    "`, { stdio: 'inherit' });
  } catch (error) {
    console.error('❌ Database check failed:', error.message);
  }
  
  console.log('\n✨ Test complete!');
  console.log('Webhook ID used:', webhookId);
  console.log('\n📌 To verify in the UI:');
  console.log('1. Go to http://localhost:5000');
  console.log('2. Look for the analysis with ASIN B08N5WRWNW');
  console.log('3. Click on the analysis');
  console.log('4. Navigate to the "Compete" tab to see the competitor products');
}

runTest().catch(console.error);