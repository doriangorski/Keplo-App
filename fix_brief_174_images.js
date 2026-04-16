/**
 * Brief #174 Image Generation Recovery Script
 * Triggers N8N webhooks for elements missing images
 */

import fetch from 'node-fetch';

const MISSING_ELEMENTS = [
  { id: 1993, type: 'aplus_module', index: 2 },
  { id: 1982, type: 'listing_image', index: 3 },
  { id: 1992, type: 'aplus_module', index: 3 },
  { id: 1989, type: 'aplus_module', index: 4 },
  { id: 1987, type: 'listing_image', index: 4 },
  { id: 1991, type: 'aplus_module', index: 5 },
  { id: 1986, type: 'listing_image', index: 5 },
  { id: 1990, type: 'aplus_module', index: 6 },
  { id: 1984, type: 'listing_image', index: 6 },
  { id: 1988, type: 'listing_image', index: 7 }
];

async function triggerImageGeneration(element) {
  const webhookUrl = element.type === 'listing_image' 
    ? 'https://n8n.keplo.dev/webhook/323ae4c8-492c-40ba-b7f5-392cf4817322'
    : 'https://keplo.app.n8n.cloud/webhook/51f470a3-dee6-4fb7-89c8-bbc76aa3dd8b';

  const payload = {
    elementId: element.id,
    elementType: element.type,
    elementTitle: `${element.type === 'listing_image' ? 'Listing Image' : 'A+ Content Module'} ${element.index}`,
    productTitle: 'Vantamo Crescent Bags For Women with RFID Protection',
    asin: 'B0DGTX63JV',
    aiImageDirection: `AI image direction for ${element.type} ${element.index}`,
    mainImageUrl: 'https://m.media-amazon.com/images/I/71QJ6FxZGhL._AC_SL1500_.jpg',
    briefId: 174,
    briefID: 174,
    userId: 1, // Admin user
    batchIndex: 1,
    batchSize: 3,
    expectedImageId: `img_${element.id}_${Date.now()}_recovery`,
    webhookUrl: 'https://keplo-analytics.replit.app/api/webhook/image-completed',
    executionMode: 'manual'
  };

  try {
    console.log(`🚀 Triggering ${element.type} generation for element ${element.id}...`);
    
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    if (response.ok) {
      const result = await response.text();
      console.log(`✅ Element ${element.id}: ${result}`);
    } else {
      console.log(`❌ Element ${element.id}: ${response.status} ${response.statusText}`);
    }
  } catch (error) {
    console.log(`❌ Element ${element.id}: ${error.message}`);
  }
}

async function main() {
  console.log('🔧 Starting Brief #174 Image Recovery...\n');
  
  for (const element of MISSING_ELEMENTS) {
    await triggerImageGeneration(element);
    // Wait 2 seconds between requests to avoid overloading N8N
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
  
  console.log('\n🎯 Recovery script completed. Check Brief #174 in 2-3 minutes for new images.');
}

main().catch(console.error);