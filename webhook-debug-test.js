/**
 * External Webhook Debugging Test
 * Simulates exactly what Zapier would send
 */

import https from 'https';

async function testExternalWebhook() {
  console.log('Testing external webhook with Zapier-like request...');
  
  const testData = JSON.stringify({
    email: 'test@stanstore.com',
    first_name: 'Test',
    last_name: 'Customer',
    product_name: 'AI Club Membership',
    purchase_date: '2025-06-19'
  });

  const options = {
    hostname: 'keplo-analytics.replit.app',
    port: 443,
    path: '/ai-club-webhook',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(testData),
      'User-Agent': 'Zapier/1.0'
    },
    timeout: 30000
  };

  try {
    const result = await new Promise((resolve, reject) => {
      const req = https.request(options, (res) => {
        let data = '';
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => {
          resolve({ 
            status: res.statusCode, 
            headers: res.headers,
            body: data 
          });
        });
      });

      req.on('error', (error) => reject(error));
      req.on('timeout', () => {
        req.abort();
        reject(new Error('Timeout'));
      });

      req.write(testData);
      req.end();
    });

    console.log(`Status: ${result.status}`);
    console.log(`Response: ${result.body}`);
    
    if (result.status === 200) {
      console.log('✅ External webhook is working');
    } else {
      console.log('❌ External webhook failed');
      console.log('This confirms the Replit routing issue');
    }
    
  } catch (error) {
    console.log('❌ Request failed:', error.message);
    console.log('External routing is blocked during development');
  }
}

testExternalWebhook();