// Test script for the Wild Card creative directions API endpoint

async function testWildCardEndpoint() {
  try {
    // Test data
    const testData = {
      productTitle: "Professional Kitchen Garlic Press - Stainless Steel Premium Crusher",
      asin: "B0TEST12345",
      marketplace: "us",
      baseDirection: "Show the garlic press in action crushing fresh garlic in a modern kitchen",
      count: 10
    };

    console.log('🧪 Testing Wild Card Creative Directions Endpoint...');
    console.log('📦 Test Data:', JSON.stringify(testData, null, 2));
    console.log('');

    // Make the API call
    const response = await fetch('http://localhost:5000/api/ai/generate-wild-card-directions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // Using a test session cookie for authentication - you may need to update this
        'Cookie': 'connect.sid=s%3ADdYuuCslHu1ACAbvSYHMLYmPWsTSWU8j.t5iBJA%2Fb7vxLZjdBbCK8%2FqQMR7a0HHa9vj%2BGfMWJiD8'
      },
      body: JSON.stringify(testData)
    });

    const result = await response.json();

    if (response.ok) {
      console.log('✅ Success! Received response:');
      console.log(`📊 Number of directions generated: ${result.directions ? result.directions.length : 0}`);
      console.log('');
      
      if (result.directions && Array.isArray(result.directions)) {
        console.log('🎨 Generated Creative Directions:');
        console.log('================================');
        result.directions.forEach((direction, index) => {
          console.log(`\n${index + 1}. ${direction}`);
        });
      }
      
      // Verify we got exactly 10 unique directions
      if (result.directions && result.directions.length === 10) {
        console.log('\n✅ Test PASSED: Got exactly 10 creative directions');
        
        // Check for uniqueness
        const uniqueDirections = new Set(result.directions);
        if (uniqueDirections.size === 10) {
          console.log('✅ Test PASSED: All directions are unique');
        } else {
          console.log(`⚠️ Warning: Found ${10 - uniqueDirections.size} duplicate directions`);
        }
      } else {
        console.log(`\n❌ Test FAILED: Expected 10 directions, got ${result.directions ? result.directions.length : 0}`);
      }
      
    } else {
      console.log('❌ Error Response:', response.status, response.statusText);
      console.log('Error Details:', result);
    }

  } catch (error) {
    console.error('❌ Test failed with error:', error);
  }
}

// Run the test
testWildCardEndpoint();