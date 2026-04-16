#!/usr/bin/env node

/**
 * Test script to verify content plan to design brief mapping
 * Tests that:
 * 1. Content plan "Main" image maps to Hero element (index 0)
 * 2. Content plan images 2-7 map to Listing images 1-6 (indexes 1-6)
 */

import fetch from 'node-fetch';

const API_BASE = 'http://localhost:5000/api';

// Test user credentials - using admin user session for testing
const TEST_EMAIL = 'dorian@keplo.com';
const TEST_USER_ID = '42850877';

async function testContentPlanMapping() {
  console.log('=== Testing Content Plan to Design Brief Mapping ===\n');
  
  try {
    // Step 1: Find an analysis with content plan
    console.log('Step 1: Finding analysis with content plan...');
    const analysesRes = await fetch(`${API_BASE}/analyses`, {
      headers: {
        'Authorization': `Bearer ${TEST_TOKEN}`
      }
    });
    
    if (!analysesRes.ok) {
      throw new Error(`Failed to fetch analyses: ${analysesRes.status}`);
    }
    
    const { analyses } = await analysesRes.json();
    
    // Find an analysis with content plan
    const analysisWithPlan = analyses.find(a => 
      a.results?.contentPlan?.listing_images?.length > 0
    );
    
    if (!analysisWithPlan) {
      console.log('❌ No analysis found with content plan');
      return;
    }
    
    console.log(`✅ Found analysis ${analysisWithPlan.id} with content plan`);
    console.log(`   Product: ${analysisWithPlan.productTitle}`);
    
    // Step 2: Check content plan structure
    console.log('\nStep 2: Analyzing content plan structure...');
    const contentPlan = analysisWithPlan.results.contentPlan;
    const listingImages = contentPlan.listing_images || [];
    
    console.log(`   Found ${listingImages.length} images in content plan:`);
    listingImages.forEach((img, idx) => {
      console.log(`   ${idx + 1}. Type: "${img.type}" - ${img.title || 'No title'}`);
    });
    
    // Find Main image
    const mainImage = listingImages.find(img => img.type === 'Main');
    const mainIndex = listingImages.findIndex(img => img.type === 'Main');
    
    if (mainImage) {
      console.log(`\n✅ Main image found at position ${mainIndex + 1}:`);
      console.log(`   Content: ${mainImage.content?.substring(0, 100)}...`);
    } else {
      console.log('❌ No Main image found in content plan');
    }
    
    // Step 3: Create design brief from analysis
    console.log('\nStep 3: Creating design brief from analysis...');
    const createRes = await fetch(`${API_BASE}/analyses/${analysisWithPlan.id}/create-brief`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${TEST_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (!createRes.ok) {
      const error = await createRes.text();
      throw new Error(`Failed to create brief: ${createRes.status} - ${error}`);
    }
    
    const { brief } = await createRes.json();
    console.log(`✅ Created design brief ${brief.id}`);
    
    // Step 4: Fetch brief elements to verify mapping
    console.log('\nStep 4: Fetching brief elements to verify mapping...');
    const elementsRes = await fetch(`${API_BASE}/design-briefs/${brief.id}/elements`, {
      headers: {
        'Authorization': `Bearer ${TEST_TOKEN}`
      }
    });
    
    if (!elementsRes.ok) {
      throw new Error(`Failed to fetch elements: ${elementsRes.status}`);
    }
    
    const { elements } = await elementsRes.json();
    console.log(`   Found ${elements.length} elements in brief`);
    
    // Sort by elementIndex to see correct order
    elements.sort((a, b) => a.elementIndex - b.elementIndex);
    
    // Step 5: Verify mapping correctness
    console.log('\nStep 5: Verifying content plan to brief mapping...\n');
    console.log('ELEMENT MAPPING:');
    console.log('================');
    
    // Check Hero element (index 0)
    const heroElement = elements.find(e => e.elementIndex === 0);
    if (heroElement) {
      console.log(`\n[INDEX 0] HERO ELEMENT:`);
      console.log(`  Type: ${heroElement.elementType}`);
      console.log(`  Title: ${heroElement.title}`);
      console.log(`  Direction: ${heroElement.aiImageDirection?.substring(0, 200)}...`);
      
      // Check if it contains Main image content
      if (mainImage && heroElement.aiImageDirection) {
        const containsMainContent = heroElement.aiImageDirection.includes(mainImage.content?.substring(0, 50) || '');
        const containsMainType = heroElement.aiImageDirection.includes('Type: Main');
        
        if (containsMainContent || containsMainType) {
          console.log(`  ✅ Hero correctly uses content plan's Main image`);
        } else {
          console.log(`  ❌ Hero does NOT contain Main image content!`);
        }
      }
    } else {
      console.log('❌ No Hero element found at index 0!');
    }
    
    // Check Listing images (indexes 1-6)
    console.log('\n[INDEXES 1-6] LISTING IMAGES:');
    for (let i = 1; i <= 6; i++) {
      const element = elements.find(e => e.elementIndex === i);
      if (element) {
        console.log(`\n  Slot ${i}: ${element.title}`);
        
        // Calculate which content plan image this should use
        // If Main is at position 0, then slot 1 should use position 1, etc.
        let expectedContentIndex;
        if (mainIndex === 0) {
          expectedContentIndex = i; // Skip Main, use next images
        } else {
          expectedContentIndex = i - 1; // Use images in order
        }
        
        const expectedImage = listingImages[expectedContentIndex];
        if (expectedImage) {
          console.log(`    Expected: ${expectedImage.type} - ${expectedImage.title || 'No title'}`);
          
          // Check if direction contains expected content
          if (element.aiImageDirection && expectedImage.visual) {
            const containsExpectedContent = element.aiImageDirection.includes(expectedImage.visual.substring(0, 30));
            if (containsExpectedContent) {
              console.log(`    ✅ Correctly mapped to content plan image ${expectedContentIndex + 1}`);
            } else {
              console.log(`    ⚠️  May not match expected content`);
            }
          }
        }
      } else {
        console.log(`\n  ❌ Missing listing element at index ${i}`);
      }
    }
    
    // Check A+ modules (indexes 7+)
    const aplusElements = elements.filter(e => e.elementIndex >= 7);
    if (aplusElements.length > 0) {
      console.log(`\n[INDEXES 7+] A+ MODULES:`);
      aplusElements.forEach(element => {
        console.log(`  Index ${element.elementIndex}: ${element.title}`);
      });
    }
    
    console.log('\n=== Test Complete ===');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Run the test
testContentPlanMapping();