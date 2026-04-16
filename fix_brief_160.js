/**
 * Brief #160 Image Generation Recovery Script
 * Fixes the N8N FormData error by manually triggering image generation
 */

import https from 'https';
import http from 'http';

const BRIEF_160_ELEMENTS = [
  { id: 1800, type: 'hero', webhook: 'https://keplo.app.n8n.cloud/webhook/39018867-94f1-499c-a8b7-8dfdcbc9ffad' },
  { id: 1801, type: 'listing_image', webhook: 'https://n8n.keplo.dev/webhook/323ae4c8-492c-40ba-b7f5-392cf4817322' },
  { id: 1802, type: 'listing_image', webhook: 'https://n8n.keplo.dev/webhook/323ae4c8-492c-40ba-b7f5-392cf4817322' },
  { id: 1803, type: 'listing_image', webhook: 'https://n8n.keplo.dev/webhook/323ae4c8-492c-40ba-b7f5-392cf4817322' },
  { id: 1804, type: 'aplus_module', webhook: 'https://keplo.app.n8n.cloud/webhook/51f470a3-dee6-4fb7-89c8-bbc76aa3dd8b' },
  { id: 1805, type: 'aplus_module', webhook: 'https://keplo.app.n8n.cloud/webhook/51f470a3-dee6-4fb7-89c8-bbc76aa3dd8b' },
  { id: 1806, type: 'aplus_module', webhook: 'https://keplo.app.n8n.cloud/webhook/51f470a3-dee6-4fb7-89c8-bbc76aa3dd8b' },
  { id: 1807, type: 'aplus_module', webhook: 'https://keplo.app.n8n.cloud/webhook/51f470a3-dee6-4fb7-89c8-bbc76aa3dd8b' },
  { id: 1808, type: 'aplus_module', webhook: 'https://keplo.app.n8n.cloud/webhook/51f470a3-dee6-4fb7-89c8-bbc76aa3dd8b' },
  { id: 1809, type: 'listing_image', webhook: 'https://n8n.keplo.dev/webhook/323ae4c8-492c-40ba-b7f5-392cf4817322' },
  { id: 1810, type: 'listing_image', webhook: 'https://n8n.keplo.dev/webhook/323ae4c8-492c-40ba-b7f5-392cf4817322' },
  { id: 1811, type: 'aplus_module', webhook: 'https://keplo.app.n8n.cloud/webhook/51f470a3-dee6-4fb7-89c8-bbc76aa3dd8b' },
  { id: 1812, type: 'listing_image', webhook: 'https://n8n.keplo.dev/webhook/323ae4c8-492c-40ba-b7f5-392cf4817322' }
];

const PRODUCT_DATA = {
  title: "Potent Longjack - Tongkat Ali & Fadogia Agrestis Supplement for Men & Womens Energy, T Support, Lean Muscle Growth & Recovery, Hormonal Balance, Pre-Workout with Vegan NAC Liver Detox & Cleanse",
  asin: "B0BRYKLHJF",
  mainImageUrl: "https://m.media-amazon.com/images/I/71b7-wi+65L.jpg"
};

async function triggerImageGeneration(element) {
  const timestamp = Date.now();
  const expectedImageId = `img_${element.id}_${timestamp}_recovery`;
  
  const webhookData = {
    elementId: element.id,
    elementTitle: `Brief 160 ${element.type}`,
    productTitle: PRODUCT_DATA.title,
    asin: PRODUCT_DATA.asin,
    marketplace: "us",
    aiImageDirection: `Recovery generation for ${element.type} element ${element.id}`,
    mainImageUrl: PRODUCT_DATA.mainImageUrl,
    elementType: element.type,
    briefId: 160,
    briefID: 160,
    userId: "recovery-script",
    batchIndex: 1,
    batchSize: 1,
    expectedImageId: expectedImageId,
    webhookUrl: element.webhook,
    executionMode: "recovery"
  };

  return new Promise((resolve, reject) => {
    const postData = JSON.stringify(webhookData);
    
    const webhookUrl = new URL(element.webhook);
    const options = {
      hostname: webhookUrl.hostname,
      path: webhookUrl.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData),
        'User-Agent': 'Brief-160-Recovery-Script'
      }
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        console.log(`✅ Element ${element.id} (${element.type}): ${res.statusCode} - ${data}`);
        resolve({ elementId: element.id, status: res.statusCode, response: data });
      });
    });

    req.on('error', (error) => {
      console.error(`❌ Element ${element.id} (${element.type}): ${error.message}`);
      reject(error);
    });

    req.write(postData);
    req.end();
  });
}

async function checkWebhookStatus() {
  return new Promise((resolve) => {
    const options = {
      hostname: 'localhost',
      port: 5000,
      path: '/api/brief-elements/1800/images',
      method: 'GET'
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          const result = JSON.parse(data);
          console.log(`📊 Current images for element 1800: ${result.totalImages}`);
          resolve(result);
        } catch (e) {
          console.log('📊 Could not parse response:', data);
          resolve(null);
        }
      });
    });

    req.on('error', () => {
      console.log('📊 Local server not accessible');
      resolve(null);
    });

    req.end();
  });
}

async function main() {
  console.log('🔧 Starting Brief #160 Image Generation Recovery');
  console.log(`📋 Processing ${BRIEF_160_ELEMENTS.length} elements`);
  
  // Check current status
  await checkWebhookStatus();
  
  console.log('\n🚀 Triggering N8N webhooks...');
  
  // Process elements in batches to avoid overwhelming N8N
  for (let i = 0; i < BRIEF_160_ELEMENTS.length; i += 3) {
    const batch = BRIEF_160_ELEMENTS.slice(i, i + 3);
    console.log(`\n📦 Processing batch ${Math.floor(i/3) + 1}/${Math.ceil(BRIEF_160_ELEMENTS.length/3)}`);
    
    const promises = batch.map(element => triggerImageGeneration(element));
    
    try {
      await Promise.all(promises);
    } catch (error) {
      console.error('❌ Batch error:', error.message);
    }
    
    // Wait between batches
    if (i + 3 < BRIEF_160_ELEMENTS.length) {
      console.log('⏳ Waiting 5 seconds before next batch...');
      await new Promise(resolve => setTimeout(resolve, 5000));
    }
  }
  
  console.log('\n✅ Recovery script completed');
  console.log('📝 Check webhook logs for N8N responses');
  console.log('🔍 Monitor /api/webhook/image-completed for incoming images');
}

main().catch(console.error);