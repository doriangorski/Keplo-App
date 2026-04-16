/**
 * Brief #163 Issue Resolution Script
 * Fixes completion detection and generates missing A+ Content image
 */

// 1. Clear any stuck loading states for all generators
function clearStuckLoadingStates() {
  console.log('🔧 Clearing stuck loading states...');
  
  // Clear localStorage for all Brief 163 elements
  const briefId = 163;
  const elementIds = [1839, 1849, 1851]; // Hero, Listing, A+ Content
  
  elementIds.forEach(elementId => {
    localStorage.removeItem(`hero_generation_${elementId}`);
    localStorage.removeItem(`listing_generation_${elementId}`);
    localStorage.removeItem(`aplus_generation_${elementId}`);
    console.log(`✅ Cleared state for element ${elementId}`);
  });
}

// 2. Generate missing 5th A+ Content image
async function generateMissingAplusImage() {
  console.log('🎨 Generating missing 5th A+ Content image...');
  
  const webhookData = {
    elementId: "1851",
    elementType: "aplus_module",
    productTitle: "Potent Longjack - Tongkat Ali & Fadogia Agrestis Supplement for Men & Womens Energy, T Support, Lean Muscle Growth & Recovery, Hormonal Balance, Pre-Workout with Vegan NAC Liver Detox & Cleanse",
    asin: "B0BRYKLHJF",
    marketplace: "us",
    aiImageDirection: "A+ CONTENT MODULE 5 - Final CTA\n\nReady to Transform Your Health?\n\nFinal conversion module with money-back guarantee badge, customer testimonials, and order now CTA. Text: 'Risk-free 90-day guarantee'\n\nVISUAL DIRECTION:\nFinal conversion module with money-back guarantee badge, customer testimonials, and order now CTA. Text: 'Risk-free 90-day guarantee'",
    mainImageUrl: "/uploads/hero_1839_brief163_Potent_Longjack_Tongkat_Ali_Fa_1750930872328.png",
    briefId: 163,
    briefID: 163,
    userId: "42850877",
    batchIndex: 5,
    batchSize: 1,
    expectedImageId: `img_1851_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    webhookUrl: "https://a1f983bf-2bf2-4f9c-9266-c540c8cc925c-00-11nm3327qfgoa.picard.replit.dev/api/webhook/image-completed",
    executionMode: "production"
  };

  try {
    const response = await fetch('https://keplo.app.n8n.cloud/webhook/51f470a3-dee6-4fb7-89c8-bbc76aa3dd8b', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(webhookData)
    });

    const result = await response.json();
    console.log('✅ A+ Content image 5 generation triggered:', result);
    return result;
  } catch (error) {
    console.error('❌ Failed to generate missing A+ image:', error);
    throw error;
  }
}

// 3. Check current image status
async function checkImageStatus() {
  console.log('📊 Checking current image status for Brief 163...');
  
  const elements = [
    { id: 1839, type: 'hero', expected: 3 },
    { id: 1849, type: 'listing', expected: 3 },
    { id: 1851, type: 'aplus', expected: 5 }
  ];

  for (const element of elements) {
    try {
      const response = await fetch(`/api/brief-elements/${element.id}/images`);
      const data = await response.json();
      const imageCount = data.images ? data.images.length : 0;
      
      console.log(`${element.type.toUpperCase()} (${element.id}): ${imageCount}/${element.expected} images`);
      
      if (imageCount < element.expected) {
        console.log(`⚠️  Missing ${element.expected - imageCount} ${element.type} images`);
      } else {
        console.log(`✅ ${element.type} images complete`);
      }
    } catch (error) {
      console.error(`❌ Failed to check ${element.type} images:`, error);
    }
  }
}

// Execute the fixes
async function main() {
  console.log('🚀 Starting Brief #163 Issue Resolution...');
  
  try {
    // Step 1: Clear stuck states
    clearStuckLoadingStates();
    
    // Step 2: Check current status
    await checkImageStatus();
    
    // Step 3: Generate missing A+ image
    await generateMissingAplusImage();
    
    console.log('✅ Brief #163 fixes completed successfully!');
    console.log('⏱️  Allow 2-3 minutes for N8N to process the missing A+ image');
    
  } catch (error) {
    console.error('❌ Fix process failed:', error);
  }
}

// Run the fixes
main();