// Test script to simulate a creative direction update via WebSocket
// This simulates what happens when N8N webhook updates creative direction

import fetch from 'node-fetch';

async function testCreativeDirectionUpdate() {
  console.log('🧪 Testing Creative Direction Update WebSocket Flow...\n');
  
  // Simulate what the N8N webhook would send
  const testPayload = {
    briefId: 1151,
    userId: '42850877',
    webhookId: 'test-webhook-' + Date.now(),
    imageUpdates: [
      {
        imageId: 14423, // Hero element ID from the brief
        revisedCreativeDirection: 'TEST UPDATE: ' + new Date().toISOString() + ' - New creative direction with vibrant red bandana as the centerpiece. The bandana should be displayed flat against a pure white background, with perfect lighting that highlights the intricate paisley pattern. No text or graphics, just the product itself in stunning clarity.'
      }
    ]
  };
  
  console.log('📤 Sending test payload to webhook endpoint...');
  console.log('Brief ID:', testPayload.briefId);
  console.log('Element ID:', testPayload.imageUpdates[0].imageId);
  console.log('New Direction Preview:', testPayload.imageUpdates[0].revisedCreativeDirection.substring(0, 100) + '...\n');
  
  try {
    const response = await fetch('http://localhost:5000/api/webhook/revision-completed', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Test-Request': 'true'
      },
      body: JSON.stringify(testPayload)
    });
    
    const result = await response.json();
    
    if (response.ok) {
      console.log('✅ Webhook processed successfully!');
      console.log('Response:', JSON.stringify(result, null, 2));
      console.log('\n🎯 Expected results:');
      console.log('1. Database updated with new creative direction');
      console.log('2. WebSocket broadcast sent to user 42850877');
      console.log('3. Frontend should show:');
      console.log('   - Toast notification about update');
      console.log('   - Golden pulse animation on Generate Hero Image button');
      console.log('   - New direction auto-populated in dialog');
    } else {
      console.error('❌ Webhook failed:', result);
    }
  } catch (error) {
    console.error('❌ Error calling webhook:', error.message);
  }
}

// Run the test
testCreativeDirectionUpdate();