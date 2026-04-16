import fetch from 'node-fetch';

// Manual update endpoint test
async function testManualUpdateCompetitors() {
  const analysisId = 2590;
  const competitorsData = [
    {
      asin: "B09V7RJXHB",
      title: "Anker USB C Charger, 735 Charger (GaNPrime 65W), 3-Port Fast Compact Foldable Wall Charger",
      price: "$39.99",
      listing_price: "$59.99",
      rating: "4.6",
      number_of_ratings: "3245",
      image_url: "https://m.media-amazon.com/images/I/61RGTZXJ19L._AC_SX679_.jpg",
      is_prime_eligible: true,
      is_sponsored: false,
      product_rank: 1,
      best_seller_rank: 45
    },
    {
      asin: "B0B3HGM8L9",
      title: "UGREEN 65W USB C Wall Charger, Nexode 3-Port GaN Fast Charger Block",
      price: "$49.99",
      listing_price: "$69.99",
      rating: 4.5,
      number_of_ratings: 2890,
      image_url: "https://m.media-amazon.com/images/I/51cVTX+MJGL._AC_SX679_.jpg",
      is_prime_eligible: true,
      is_sponsored: true,
      product_rank: 2,
      best_seller_rank: 67
    },
    {
      asin: "B0CCXQZLDQ",
      title: "Amazon Basics 65W Three-Port GaN USB-C Wall Charger with 2 USB-C Ports",
      price: "$29.99",
      listing_price: "$39.99",
      rating: "4.3",
      number_of_ratings: "1567",
      image_url: "https://m.media-amazon.com/images/I/41eVG7ktfVL._AC_SX679_.jpg",
      is_prime_eligible: true,
      is_sponsored: false,
      product_rank: 3,
      best_seller_rank: 89
    },
    {
      asin: "B0C1H6L6TK",
      title: "Belkin 65W USB-C PD 3.0 PPS Wall Charger, Fast Charging Power Adapter",
      price: "$44.99",
      listing_price: "$54.99",
      rating: 4.4,
      number_of_ratings: 987,
      image_url: "https://m.media-amazon.com/images/I/51-YhOj7MrL._AC_SX679_.jpg",
      is_prime_eligible: true,
      is_sponsored: false,
      product_rank: 4,
      best_seller_rank: 102
    },
    {
      asin: "B0BT57VPKK",
      title: "Spigen 65W USB C Charger [GaN III Tech] ArcStation Pro 3-Port Fast Charger",
      price: "$35.99",
      listing_price: "$45.99",
      rating: "4.7",
      number_of_ratings: "456",
      image_url: "https://m.media-amazon.com/images/I/51HtDqGT2PL._AC_SX679_.jpg",
      is_prime_eligible: true,
      is_sponsored: true,
      product_rank: 5,
      best_seller_rank: 134
    }
  ];

  try {
    // Get session cookie by making a regular request first
    const loginResponse = await fetch('http://localhost:5000/api/auth/user', {
      headers: {
        'Cookie': 'connect.sid=s%3ADdYuuCslHu1ACAbvSYHMLYmPWsTSWU8j.hhd9Z5i%2Bcw1Vybe%2FoCqHwC6EE3sOkzMki1l5BaIL9%2F0'
      }
    });

    const userData = await loginResponse.json();
    console.log('Logged in as:', userData.email);

    // Now update competitors data
    const response = await fetch(`http://localhost:5000/api/admin/analyses/${analysisId}/competitors`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': 'connect.sid=s%3ADdYuuCslHu1ACAbvSYHMLYmPWsTSWU8j.hhd9Z5i%2Bcw1Vybe%2FoCqHwC6EE3sOkzMki1l5BaIL9%2F0'
      },
      body: JSON.stringify({ competitors: competitorsData })
    });

    const result = await response.json();
    
    if (response.ok) {
      console.log('✅ Success:', result.message);
      console.log('Competitors added:', result.competitors.length);
      console.log('\n📊 Competitors data:');
      result.competitors.forEach((comp, idx) => {
        console.log(`\n${idx + 1}. ${comp.title}`);
        console.log(`   ASIN: ${comp.asin}`);
        console.log(`   Price: ${comp.price}`);
        console.log(`   Rating: ${comp.rating} (${comp.reviewCount} reviews)`);
        console.log(`   Rank: #${comp.productRank}`);
        console.log(`   Sponsored: ${comp.isSponsored ? 'Yes' : 'No'}`);
      });
    } else {
      console.error('❌ Error:', result);
    }
  } catch (error) {
    console.error('❌ Failed to update competitors:', error);
  }
}

// Test N8N webhook with competitors data
async function testN8NWebhook() {
  const n8nPayload = {
    n8nId: "test-" + Date.now(),
    userId: "42850877",
    asin: "B0D95S2YHT",
    marketplace: "US",
    status: "completed",
    competitors: [
      {
        asin: "B09V7RJXHB",
        title: "Test Product from N8N Webhook",
        price: "$99.99",
        rating: 4.8,
        number_of_ratings: 9999,
        image_url: "https://example.com/image.jpg",
        is_sponsored: true,
        product_rank: 1
      }
    ]
  };

  try {
    const response = await fetch('http://localhost:5000/api/n8n/webhook', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-n8n-auth': 'your-secret-token'
      },
      body: JSON.stringify(n8nPayload)
    });

    const result = await response.json();
    console.log('\n📤 N8N Webhook test result:', result);
  } catch (error) {
    console.error('❌ N8N Webhook test failed:', error);
  }
}

// Run tests
console.log('🚀 Testing Competitors functionality...\n');
testManualUpdateCompetitors().then(() => {
  console.log('\n✅ Manual update test complete!');
  console.log('👉 Now navigate to http://localhost:5000/analysis/2590 to see the Competitors tab');
});