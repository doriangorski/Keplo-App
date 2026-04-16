#!/usr/bin/env node
import fetch from 'node-fetch';

async function testManualAsinFlow() {
  console.log('🔍 Testing Manual ASIN Lookup Flow');
  console.log('=====================================');
  
  // Test 1: N8N Webhook Response
  console.log('\n1. Testing N8N webhook...');
  try {
    const n8nResponse = await fetch('https://keplo.app.n8n.cloud/webhook/02907b45-65ec-490a-b65c-860934ccd501', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        asins: ["B08N5WRWNW"],
        analysisId: "test-1234",
        webhookId: "debug-test-123",
        callbackUrl: "http://localhost:5000/api/webhook/manual-asin-completed",
        requestType: "manual_asin_lookup",
        userId: "42850877",
        timestamp: new Date().toISOString(),
        marketplace: "US"
      })
    });
    
    console.log(`✅ N8N Response Status: ${n8nResponse.status}`);
    console.log(`✅ N8N Response Headers:`, Object.fromEntries(n8nResponse.headers));
    
    const responseText = await n8nResponse.text();
    console.log(`✅ N8N Response Body: ${responseText}`);
    
    // Try to parse as JSON
    try {
      const jsonResponse = JSON.parse(responseText);
      console.log(`✅ Valid JSON Response:`, jsonResponse);
    } catch (jsonError) {
      console.log(`❌ Not valid JSON response`);
      console.log(`Raw response: ${responseText.substring(0, 200)}...`);
    }
    
  } catch (error) {
    console.error('❌ N8N webhook test failed:', error.message);
  }
  
  // Test 2: Local callback endpoint
  console.log('\n2. Testing local callback endpoint...');
  try {
    const callbackResponse = await fetch('http://localhost:5000/api/webhook/manual-asin-completed', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        analysisId: "test-1234",
        webhookId: "debug-test-123",
        asinResults: [
          {
            asin: "B08N5WRWNW",
            title: "Test Product",
            price: "$29.99",
            rating: "4.5",
            reviews: "1,234"
          }
        ],
        status: "completed"
      })
    });
    
    console.log(`✅ Callback Response Status: ${callbackResponse.status}`);
    const callbackText = await callbackResponse.text();
    console.log(`✅ Callback Response: ${callbackText}`);
    
  } catch (error) {
    console.error('❌ Local callback test failed:', error.message);
  }
  
  // Test 3: Frontend API endpoints
  console.log('\n3. Testing frontend accessible endpoints...');
  try {
    const endpoints = [
      'http://localhost:5000/api/auth/user',
      'http://localhost:5000/api/analyses',
      'http://localhost:5000/api/system-status/analysis-enabled'
    ];
    
    for (const endpoint of endpoints) {
      try {
        const response = await fetch(endpoint);
        console.log(`✅ ${endpoint}: ${response.status} ${response.statusText}`);
        
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          console.log(`   📄 Content-Type: JSON`);
        } else if (contentType && contentType.includes('text/html')) {
          console.log(`   🚨 Content-Type: HTML (unexpected)`);
        } else {
          console.log(`   📄 Content-Type: ${contentType}`);
        }
      } catch (error) {
        console.log(`❌ ${endpoint}: ${error.message}`);
      }
    }
  } catch (error) {
    console.error('❌ Frontend endpoint tests failed:', error.message);
  }
  
  console.log('\n🔍 Diagnostic complete!');
}

testManualAsinFlow().catch(console.error);