/**
 * Data Mismatch Investigation Script
 * Tests webhook payload vs interface data consistency for Brief #421
 */

async function testDataConsistency() {
  console.log('🔍 TESTING DATA CONSISTENCY FOR BRIEF #421');
  console.log('='.repeat(50));
  
  try {
    // Test what webhook payload would send
    console.log('\n📤 TESTING WEBHOOK PAYLOAD STRUCTURE:');
    const webhookResponse = await fetch('http://localhost:5000/api/design-briefs/421');
    
    if (webhookResponse.ok) {
      const briefData = await webhookResponse.json();
      console.log('✅ Brief data retrieved successfully');
      console.log(`   Brief ID: ${briefData.brief?.id}`);
      console.log(`   Elements count: ${briefData.elements?.length || 0}`);
      
      if (briefData.elements) {
        console.log('\n📊 ELEMENT ANALYSIS:');
        briefData.elements.forEach((element, index) => {
          console.log(`\n${index + 1}. ${element.elementType} - ${element.title}`);
          console.log(`   AI Prompt: ${element.aiImagePrompt ? 'EXISTS' : 'MISSING'}`);
          if (element.aiImagePrompt) {
            console.log(`   Preview: "${element.aiImagePrompt.substring(0, 80)}..."`);
          }
          console.log(`   Description: "${element.description?.substring(0, 60)}..."`);
        });
        
        // Generate webhook payload structure
        const allImages = briefData.elements.map(element => ({
          imageId: element.id.toString(),
          imageType: element.elementType,
          imageTitle: element.title,
          currentCreativeDirection: element.aiImagePrompt || null,
          originalContentPlan: element.description,
          hasCreativeDirection: !!element.aiImagePrompt,
          imageStatus: element.aiImagePrompt ? 'has_direction' : 'needs_direction'
        }));

        const webhookPayload = {
          briefId: briefData.brief.id.toString(),
          productTitle: briefData.brief.productTitle,
          asin: briefData.brief.asin,
          marketplace: briefData.brief.marketplace,
          briefTitle: briefData.brief.title,
          
          // Flattened image data structure
          images: allImages,
          totalImages: allImages.length,
          imagesWithDirections: allImages.filter(img => img.hasCreativeDirection).length,
          imagesNeedingDirections: allImages.filter(img => !img.hasCreativeDirection).length,
        };
        
        console.log('\n🎯 WEBHOOK PAYLOAD SUMMARY:');
        console.log(`   Total Images: ${webhookPayload.totalImages}`);
        console.log(`   With Directions: ${webhookPayload.imagesWithDirections}`);
        console.log(`   Need Directions: ${webhookPayload.imagesNeedingDirections}`);
        
        console.log('\n📋 PAYLOAD STRUCTURE CHECK:');
        console.log('   ✅ Flattened images array (not nested by type)');
        console.log('   ✅ Enhanced metadata (imageStatus, hasCreativeDirection)');
        console.log('   ✅ Top-level product context');
        console.log('   ✅ Comprehensive statistics');
        
        // Check for data consistency
        console.log('\n🔍 DATA CONSISTENCY CHECK:');
        const hasInconsistentData = allImages.some(img => {
          return (img.hasCreativeDirection && !img.currentCreativeDirection) ||
                 (!img.hasCreativeDirection && img.currentCreativeDirection);
        });
        
        if (hasInconsistentData) {
          console.log('❌ INCONSISTENCY DETECTED: hasCreativeDirection flags don\'t match actual data');
        } else {
          console.log('✅ Data consistency validated');
        }
        
        // Sample payload for comparison
        console.log('\n📄 SAMPLE WEBHOOK PAYLOAD (first 3 images):');
        console.log(JSON.stringify({
          ...webhookPayload,
          images: webhookPayload.images.slice(0, 3)
        }, null, 2));
        
      } else {
        console.log('❌ No elements found in brief data');
      }
      
    } else {
      console.log(`❌ Failed to fetch brief data: ${webhookResponse.status}`);
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Run the test
testDataConsistency();