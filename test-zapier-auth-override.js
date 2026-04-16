const fetch = require('node-fetch');

async function testZapierAuthOverride() {
  const DOMAIN = 'https://keploscraper.com';
  const ZAPIER_TOKEN = 'Bearer zapier_4273b75e58e04cf69c143ec6d4ce311c';
  const BRIEF_ID = '1027';
  
  console.log('Testing Zapier Auth Override with Session Cookie...\n');

  // Test 1: GET /api/auth/user with Bearer token AND session cookie
  console.log('Test 1: Checking user authentication with both token and session cookie');
  try {
    const response = await fetch(`${DOMAIN}/api/auth/user`, {
      headers: {
        'Authorization': ZAPIER_TOKEN,
        'Cookie': 'connect.sid=s%3AvUlbqoiEREJyjh0TmAxYc6Mx50i2zYCm.3HoW0UgLOaDHQmLRzQEZwM1O7FIhGma5p9sQXItTUiI', // Dorian's session
        'Content-Type': 'application/json'
      }
    });
    
    const data = await response.json();
    console.log('Response status:', response.status);
    console.log('Authenticated as:', data.email, '(ID:', data.id, ')');
    
    if (data.id === 'zapier_support_keplo_com_1759575080784') {
      console.log('✅ SUCCESS: Token authentication overrode session cookie!\n');
    } else {
      console.log('❌ FAILED: Still authenticating as session user\n');
    }
  } catch (error) {
    console.error('Error:', error.message);
  }

  // Test 2: Access design brief with both token and session
  console.log('Test 2: Accessing design brief 1027 with both token and session');
  try {
    const response = await fetch(`${DOMAIN}/api/design-briefs/${BRIEF_ID}`, {
      headers: {
        'Authorization': ZAPIER_TOKEN,
        'Cookie': 'connect.sid=s%3AvUlbqoiEREJyjh0TmAxYc6Mx50i2zYCm.3HoW0UgLOaDHQmLRzQEZwM1O7FIhGma5p9sQXItTUiI',
        'Content-Type': 'application/json'
      }
    });
    
    const data = await response.json();
    console.log('Response status:', response.status);
    if (response.status === 200) {
      console.log('✅ SUCCESS: Can access brief owned by Zapier user\n');
    } else {
      console.log('❌ FAILED: Cannot access brief -', data.error || data.message, '\n');
    }
  } catch (error) {
    console.error('Error:', error.message);
  }

  // Test 3: Upload custom image with both token and session
  console.log('Test 3: Testing custom image upload with both token and session');
  console.log('(This would normally upload an image, simulating with URL update)');
  
  const testImageData = {
    customImages: [
      {
        url: 'https://example.com/test-zapier-auth-override.jpg',
        name: 'test-zapier-auth-override.jpg'
      }
    ]
  };

  try {
    const response = await fetch(`${DOMAIN}/api/briefs/${BRIEF_ID}/custom-images`, {
      method: 'POST',
      headers: {
        'Authorization': ZAPIER_TOKEN,
        'Cookie': 'connect.sid=s%3AvUlbqoiEREJyjh0TmAxYc6Mx50i2zYCm.3HoW0UgLOaDHQmLRzQEZwM1O7FIhGma5p9sQXItTUiI',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(testImageData)
    });
    
    const data = await response.json();
    console.log('Response status:', response.status);
    
    if (response.status === 200) {
      console.log('✅ SUCCESS: Token auth allowed custom image upload despite session!\n');
      console.log('Response:', JSON.stringify(data, null, 2));
    } else {
      console.log('❌ FAILED:', data.error || data.message || 'Could not upload image\n');
    }
  } catch (error) {
    console.error('Error:', error.message);
  }
}

testZapierAuthOverride();
