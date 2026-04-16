// Debug script to test production image API
import fetch from 'node-fetch';

async function testProductionImages() {
  try {
    const response = await fetch('https://a1f983bf-2bf2-4f9c-9266-c540c8cc925c-00-11nm3327qfgoa.picard.replit.dev/api/brief-elements/1711/images');
    const data = await response.json();
    
    console.log('Production Image API Response:');
    console.log(JSON.stringify(data, null, 2));
    
    if (data.images && data.images.length > 0) {
      console.log('\nTesting image URL accessibility:');
      for (let i = 0; i < Math.min(3, data.images.length); i++) {
        const imageUrl = data.images[i];
        const fullUrl = `https://a1f983bf-2bf2-4f9c-9266-c540c8cc925c-00-11nm3327qfgoa.picard.replit.dev${imageUrl}`;
        
        try {
          const imgResponse = await fetch(fullUrl);
          console.log(`${imageUrl}: ${imgResponse.status} ${imgResponse.statusText}`);
          
          if (imgResponse.status === 200) {
            const contentType = imgResponse.headers.get('content-type');
            const contentLength = imgResponse.headers.get('content-length');
            console.log(`  Content-Type: ${contentType}, Size: ${contentLength} bytes`);
          }
        } catch (err) {
          console.log(`${imageUrl}: ERROR - ${err.message}`);
        }
      }
    }
  } catch (error) {
    console.error('Error testing production images:', error);
  }
}

testProductionImages();