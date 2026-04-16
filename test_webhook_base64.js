#!/usr/bin/env node

/**
 * Test N8N webhook base64 storage functionality
 */

import FormData from 'form-data';
import fs from 'fs';

const WEBHOOK_URL = 'http://localhost:5000/api/webhook/image-completed';

// Create a minimal test PNG image (1x1 pixel)
const testImageBuffer = Buffer.from([
  0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D,
  0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
  0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53, 0xDE, 0x00, 0x00, 0x00,
  0x0C, 0x49, 0x44, 0x41, 0x54, 0x08, 0x1D, 0x01, 0x01, 0x00, 0x00, 0xFF,
  0xFF, 0x00, 0x00, 0x00, 0x02, 0x00, 0x01, 0x73, 0x75, 0x01, 0x18, 0x00,
  0x00, 0x00, 0x00, 0x49, 0x45, 0x4E, 0x44, 0xAE, 0x42, 0x60, 0x82
]);

async function testWebhookBase64Storage() {
  console.log('🧪 Testing N8N webhook base64 storage...');
  
  try {
    // Create form data with test image
    const form = new FormData();
    form.append('elementId', '258'); // Known element ID
    form.append('briefID', '31');
    form.append('userId', '42850877');
    form.append('elementType', 'hero');
    form.append('productTitle', 'Test Product');
    form.append('asin', 'TEST123');
    form.append('status', 'completed');
    form.append('timestamp', new Date().toISOString());
    form.append('image', testImageBuffer, {
      filename: 'test_image.png',
      contentType: 'image/png'
    });

    console.log('📤 Sending test webhook request...');
    
    const response = await fetch(WEBHOOK_URL, {
      method: 'POST',
      body: form,
      headers: form.getHeaders()
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.log('❌ Webhook request failed:', response.status, errorText);
      return false;
    }

    const result = await response.json();
    console.log('✅ Webhook response:', JSON.stringify(result, null, 2));

    // Verify base64 storage by checking the API
    console.log('\n🔍 Checking image API for base64 data...');
    const imageResponse = await fetch(`http://localhost:5000/api/brief-elements/258/images`);
    
    if (imageResponse.ok) {
      const imageData = await imageResponse.json();
      console.log('📊 Image API response:');
      console.log(`   Total images: ${imageData.totalImages}`);
      console.log(`   Source: ${imageData.source}`);
      console.log(`   Base64 images: ${imageData.databaseBase64Images || 0}`);
      console.log(`   URL images: ${imageData.databaseUrlImages || 0}`);
      console.log(`   Production ready: ${imageData.productionReady || false}`);
      
      if (imageData.images && imageData.images.length > 0) {
        const hasBase64 = imageData.images.some(img => img.startsWith('data:'));
        console.log(`   Contains base64 images: ${hasBase64}`);
        
        if (hasBase64) {
          console.log('🚀 SUCCESS: Base64 image storage is working!');
          return true;
        }
      }
    }

    console.log('⚠️  Base64 storage may not be working correctly');
    return false;

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    return false;
  }
}

// Run test
testWebhookBase64Storage()
  .then(success => {
    console.log(`\n🎯 Test result: ${success ? 'PASS' : 'FAIL'}`);
    process.exit(success ? 0 : 1);
  })
  .catch(console.error);