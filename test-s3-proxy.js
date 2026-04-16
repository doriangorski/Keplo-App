// Test script to verify S3 image proxy fix
const fetch = require('node-fetch');

const testUrls = [
  // S3 URL from our database
  'https://keploreplit.s3.eu-north-1.amazonaws.com/images/hero_14423_brief1151_Red_Bandana_for_Men_Women_Cott_1762773726374.png',
  // Regular Amazon product image
  'https://m.media-amazon.com/images/I/81XYhFgYqkL._AC_UL320_.jpg',
  // Test S3 patterns
  'https://keplo-images.s3.amazonaws.com/test.jpg',
  'https://example.cloudfront.net/image.png'
];

async function testImageProxy() {
  console.log('🧪 Testing S3 image proxy fix...\n');
  
  for (const url of testUrls) {
    try {
      console.log(`📋 Testing: ${url}`);
      
      // Test via our proxy endpoint
      const proxyResponse = await fetch('http://localhost:5000/api/images-to-base64', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ imageUrls: [url] })
      });
      
      if (!proxyResponse.ok) {
        console.log(`❌ Proxy failed with status: ${proxyResponse.status}`);
        continue;
      }
      
      const result = await proxyResponse.json();
      const imageResult = result.results[0];
      
      if (imageResult.success) {
        const base64Size = imageResult.base64 ? imageResult.base64.length : 0;
        console.log(`✅ Success! Base64 size: ${base64Size} chars`);
        
        // Check if it's actually image data (not placeholder)
        if (base64Size < 100) {
          console.log(`⚠️  WARNING: Suspiciously small base64, might be placeholder`);
        }
      } else {
        console.log(`❌ Failed: ${imageResult.error}`);
      }
      
    } catch (error) {
      console.log(`❌ Error: ${error.message}`);
    }
    
    console.log('---');
  }
  
  console.log('\n✨ Test complete!');
}

// Run the test
testImageProxy().catch(console.error);