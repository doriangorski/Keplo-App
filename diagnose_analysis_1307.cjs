// Diagnostic script to check analysis #1307 and its A+ modules
const { DatabaseStorage } = require('./server/storage.ts');
const dotenv = require('dotenv');

dotenv.config();

async function diagnoseAnalysis1307() {
  const storage = new DatabaseStorage();
  
  try {
    console.log('=== DIAGNOSING ANALYSIS #1307 ===\n');
    
    // 1. Check if analysis exists
    const analysis = await storage.getAnalysis(1307);
    if (!analysis) {
      console.log('❌ Analysis #1307 not found in database');
      return;
    }
    
    console.log('✅ Analysis #1307 found');
    console.log(`   ASIN: ${analysis.asin}`);
    console.log(`   Title: ${analysis.productTitle || 'No title'}`);
    console.log(`   User ID: ${analysis.userId}`);
    console.log(`   Created: ${analysis.createdAt}\n`);
    
    // 2. Check for associated design briefs
    const allBriefs = await storage.getDesignBriefsByUserId(analysis.userId);
    const relatedBriefs = allBriefs.filter(brief => 
      brief.analysisIds && brief.analysisIds.includes(1307)
    );
    
    if (relatedBriefs.length === 0) {
      console.log('⚠️ No design briefs found for analysis #1307');
      return;
    }
    
    console.log(`📋 Found ${relatedBriefs.length} design brief(s) for analysis #1307\n`);
    
    // 3. Check each brief for A+ modules
    for (const brief of relatedBriefs) {
      console.log(`\n📘 Design Brief #${brief.id}`);
      console.log(`   Brief ID: ${brief.briefId}`);
      console.log(`   Title: ${brief.title || 'No title'}`);
      console.log(`   Status: ${brief.status}`);
      console.log(`   Created: ${brief.createdAt}`);
      
      // Get all elements for this brief
      const elements = await storage.getBriefElements(brief.id);
      console.log(`   Total elements: ${elements.length}`);
      
      // Filter for A+ modules
      const aplusModules = elements.filter(el => el.elementType === 'aplus_module');
      console.log(`   A+ Modules: ${aplusModules.length}`);
      
      if (aplusModules.length > 0) {
        console.log('\n   A+ Module Details:');
        aplusModules.forEach((module, index) => {
          console.log(`   
   Module ${index + 1} (ID: ${module.id}):
     - Index: ${module.elementIndex}
     - Title: ${module.title || 'No title'}
     - Description: ${module.description ? module.description.substring(0, 100) + '...' : 'No description'}
     - Has AI Direction: ${!!module.aiImageDirection}
     - Has AI Prompt: ${!!module.aiImagePrompt}
     - Generated Images: ${module.generatedImages ? JSON.parse(JSON.stringify(module.generatedImages)).length : 0}
     - Uploaded Image: ${module.uploadedImageUrl ? 'Yes' : 'No'}
     - Created: ${module.createdAt}`);
        });
      }
      
      // Check other element types
      const heroElements = elements.filter(el => el.elementType === 'hero');
      const listingImages = elements.filter(el => el.elementType === 'listing_image');
      
      console.log(`\n   Other Elements:`);
      console.log(`     - Hero images: ${heroElements.length}`);
      console.log(`     - Listing images: ${listingImages.length}`);
      
      // Check if there's data in the brief's JSON fields that might contain A+ content
      if (brief.creativeDirection) {
        const creativeDirKeys = Object.keys(brief.creativeDirection);
        console.log(`\n   Creative Direction Keys: ${creativeDirKeys.join(', ')}`);
        
        // Check specifically for A+ content in creative direction
        if (brief.creativeDirection.aplusContent) {
          console.log('   ✅ A+ Content found in Creative Direction');
          const aplusContent = brief.creativeDirection.aplusContent;
          if (Array.isArray(aplusContent)) {
            console.log(`   A+ Content modules in Creative Direction: ${aplusContent.length}`);
          }
        }
      }
      
      if (brief.contentPlan) {
        const contentPlanKeys = Object.keys(brief.contentPlan);
        console.log(`   Content Plan Keys: ${contentPlanKeys.join(', ')}`);
        
        // Check for A+ modules in content plan
        if (brief.contentPlan.aplusModules) {
          console.log('   ✅ A+ Modules found in Content Plan');
          const modules = brief.contentPlan.aplusModules;
          if (Array.isArray(modules)) {
            console.log(`   A+ Modules in Content Plan: ${modules.length}`);
            modules.forEach((mod, idx) => {
              console.log(`     Module ${idx + 1}: ${mod.title || mod.name || 'Untitled'}`);
            });
          }
        }
      }
    }
    
    console.log('\n=== DIAGNOSIS COMPLETE ===');
    
  } catch (error) {
    console.error('Error during diagnosis:', error);
  } finally {
    process.exit(0);
  }
}

diagnoseAnalysis1307();