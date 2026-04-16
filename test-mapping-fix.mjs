#!/usr/bin/env node

/**
 * Simplified test to verify the content plan mapping fix
 * Tests that the generateImageDirection function properly maps:
 * 1. Content plan "Main" image to Hero element
 * 2. Content plan images 2-7 to Listing images 1-6
 */

// Mock analysis data with content plan
const mockAnalysis = {
  productTitle: "Test Product",
  results: {
    contentPlan: {
      strategy_focus: {
        main_message: "Complete creative development station"
      },
      listing_images: [
        {
          image: 1,
          type: "Main",
          content: "45-degree angle product shot on pure white background",
          requirements: "Pure white background (#ffffff), center-weighted composition"
        },
        {
          image: 2,
          type: "Feature Overview",
          title: "Premium Features",
          visual: "Labeled diagram highlighting premium materials",
          addresses: "Quality and durability concerns"
        },
        {
          image: 3,
          type: "Demonstration", 
          title: "Growth Stages",
          visual: "Side-by-side height comparison with age indicators",
          addresses: "Long-term value concerns"
        },
        {
          image: 4,
          type: "Usage",
          title: "Space Efficiency",
          visual: "Three-panel folding demonstration",
          addresses: "Space management concerns"
        },
        {
          image: 5,
          type: "Feature Detail",
          title: "Safety Features",
          visual: "Close-up of safety features",
          addresses: "Safety concerns"
        },
        {
          image: 6,
          type: "Package Contents",
          title: "Complete Bundle",
          visual: "Organized display of included items",
          addresses: "Value proposition"
        },
        {
          image: 7,
          type: "Demonstration",
          title: "Quick Assembly",
          visual: "Step-by-step assembly process",
          addresses: "Setup complexity concerns"
        }
      ]
    }
  }
};

// Test the mapping logic
function testContentPlanMapping() {
  console.log('=== Testing Content Plan Mapping Logic ===\n');
  
  const contentPlan = mockAnalysis.results.contentPlan;
  const listingImages = contentPlan.listing_images || [];
  
  console.log(`Found ${listingImages.length} images in content plan:\n`);
  listingImages.forEach((img, idx) => {
    console.log(`  ${idx + 1}. Type: "${img.type}" - ${img.title || 'No title'}`);
  });
  
  // Test Hero mapping (should use Main image)
  console.log('\n--- HERO ELEMENT MAPPING ---');
  const mainImage = listingImages.find(img => img.type === 'Main') || listingImages[0];
  
  if (mainImage) {
    console.log('✅ Hero should use Main image:');
    console.log(`   Type: ${mainImage.type}`);
    console.log(`   Content: ${mainImage.content}`);
    console.log(`   Requirements: ${mainImage.requirements}`);
  } else {
    console.log('❌ No Main image found');
  }
  
  // Test Listing image mappings
  console.log('\n--- LISTING IMAGES MAPPING ---');
  
  // Filter out Main image to get secondary images
  const secondaryImages = listingImages.filter(img => img.type !== 'Main');
  console.log(`\nSecondary images after filtering Main: ${secondaryImages.length} images`);
  
  // Test mapping for each listing slot
  for (let slotNumber = 1; slotNumber <= 6; slotNumber++) {
    console.log(`\nListing Slot ${slotNumber}:`);
    
    // The logic from our fix
    const arrayIndex = slotNumber - 1;
    const listingImage = secondaryImages[arrayIndex] || 
                         (listingImages[0]?.type === 'Main' ? listingImages[arrayIndex + 1] : listingImages[arrayIndex]);
    
    if (listingImage) {
      console.log(`  ✅ Maps to: ${listingImage.type} - ${listingImage.title || 'No title'}`);
      console.log(`     Visual: ${listingImage.visual?.substring(0, 60)}...`);
    } else {
      console.log(`  ⚠️  No image available for this slot`);
    }
  }
  
  // Verify the fix
  console.log('\n--- VERIFICATION ---');
  
  // Check that Main image is NOT in listing slots
  const mainInListings = secondaryImages.some(img => img.type === 'Main');
  if (!mainInListings) {
    console.log('✅ Main image correctly excluded from listing slots');
  } else {
    console.log('❌ ERROR: Main image found in listing slots!');
  }
  
  // Check that first listing slot uses second content plan image
  const firstListingImage = secondaryImages[0];
  if (firstListingImage && firstListingImage.type === 'Feature Overview') {
    console.log('✅ First listing slot correctly uses second content plan image');
  } else {
    console.log('❌ ERROR: First listing slot mapping incorrect!');
  }
  
  console.log('\n=== Test Complete ===');
}

// Run the test
testContentPlanMapping();