/**
 * Test N8N Revision Completion Webhook
 * Tests the webhook endpoint with the exact format your N8N sends
 */

async function testRevisionWebhook() {
  const testData = [
    {
      "briefId": "434",
      "userId": "42850877",
      "webhookId": "test-webhook-id",
      "imageUpdates": [
        {
          "imageId": "5304",
          "revisedCreativeDirection": "TEST: Updated hero image direction with enhanced messaging"
        },
        {
          "imageId": "5310",
          "revisedCreativeDirection": "TEST: Updated listing image with improved copy"
        }
      ]
    }
  ];

  try {
    console.log('🧪 Testing N8N revision webhook...');
    console.log('📤 Sending data:', JSON.stringify(testData, null, 2));

    const response = await fetch('http://localhost:5000/api/webhook/revision-completed', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testData)
    });

    const result = await response.json();
    
    console.log('📥 Response status:', response.status);
    console.log('📥 Response data:', JSON.stringify(result, null, 2));

    if (response.ok && result.success) {
      console.log('✅ Webhook test successful!');
    } else {
      console.log('❌ Webhook test failed');
    }

  } catch (error) {
    console.error('❌ Test error:', error);
  }
}

testRevisionWebhook();