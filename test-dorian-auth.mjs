import fetch from 'node-fetch';

async function testDorianAsZapierUser() {
  const DOMAIN = 'https://keploscraper.com';
  const DORIAN_SESSION = 'connect.sid=s%3AvUlbqoiEREJyjh0TmAxYc6Mx50i2zYCm.3HoW0UgLOaDHQmLRzQEZwM1O7FIhGma5p9sQXItTUiI';
  const BRIEF_ID = '1027'; // Owned by support@keplo.com (zapier_support_keplo_com_1759575080784)
  
  console.log('Testing if dorian@keplo.com is correctly recognized as a Zapier user...\n');

  // Test 1: Check authentication response
  console.log('Test 1: Checking authentication as dorian@keplo.com');
  try {
    const response = await fetch(`${DOMAIN}/api/auth/user`, {
      headers: {
        'Cookie': DORIAN_SESSION,
        'Content-Type': 'application/json'
      }
    });
    
    const data = await response.json();
    console.log('Response status:', response.status);
    console.log('User data:', JSON.stringify(data, null, 2));
    
    if (data.isZapierUser) {
      console.log('✅ SUCCESS: dorian@keplo.com is recognized as a Zapier user!\n');
    } else {
      console.log('❌ FAILED: dorian@keplo.com is NOT recognized as a Zapier user\n');
    }
  } catch (error) {
    console.error('Error:', error.message);
  }

  // Test 2: Try to access Brief 1027 (owned by support@keplo.com)
  console.log('Test 2: Attempting to access Brief 1027 as dorian@keplo.com');
  try {
    const response = await fetch(`${DOMAIN}/api/design-briefs/${BRIEF_ID}`, {
      headers: {
        'Cookie': DORIAN_SESSION,
        'Content-Type': 'application/json'
      }
    });
    
    const data = await response.json();
    console.log('Response status:', response.status);
    
    if (response.status === 200) {
      console.log('✅ SUCCESS: Can access brief owned by support@keplo.com!\n');
      console.log('Brief title:', data.designBrief?.projectTitle);
    } else {
      console.log('❌ FAILED: Cannot access brief -', data.error || data.message, '\n');
    }
  } catch (error) {
    console.error('Error:', error.message);
  }

  // Test 3: Try to upload custom image to Brief 1027
  console.log('Test 3: Attempting to upload custom image to Brief 1027');
  const testImageData = {
    customImages: [
      {
        url: 'https://example.com/test-dorian-zapier.jpg',
        name: 'test-dorian-zapier.jpg'
      }
    ]
  };

  try {
    const response = await fetch(`${DOMAIN}/api/briefs/${BRIEF_ID}/custom-images`, {
      method: 'POST',
      headers: {
        'Cookie': DORIAN_SESSION,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(testImageData)
    });
    
    const data = await response.json();
    console.log('Response status:', response.status);
    
    if (response.status === 200) {
      console.log('✅ SUCCESS: dorian@keplo.com can upload images to any brief!\n');
    } else {
      console.log('❌ FAILED:', data.error || data.message || 'Cannot upload image\n');
    }
  } catch (error) {
    console.error('Error:', error.message);
  }
}

testDorianAsZapierUser();
