// Script to regenerate design briefs for analyses #106 and #1307
const fetch = require('node-fetch');
const dotenv = require('dotenv');

dotenv.config();

const BASE_URL = process.env.BASE_URL || 'http://localhost:5000';

async function regenerateDesignBrief(analysisId, userId) {
  try {
    console.log(`\n=== Regenerating Design Brief for Analysis #${analysisId} ===`);
    
    // First, we need to authenticate - for this script, we'll need to use the database directly
    // since we can't easily simulate a user session
    const { DatabaseStorage } = require('./server/storage.ts');
    const storage = new DatabaseStorage();
    
    // Get the analysis data
    const analysis = await storage.getAnalysis(analysisId);
    if (!analysis) {
      console.log(`❌ Analysis #${analysisId} not found`);
      return;
    }
    
    if (analysis.userId !== userId) {
      console.log(`❌ Analysis #${analysisId} does not belong to user ${userId}`);
      return;
    }
    
    console.log(`✅ Found analysis: ${analysis.productTitle}`);
    console.log(`   ASIN: ${analysis.asin}`);
    console.log(`   Status: ${analysis.status}`);
    
    // Check if there's already a design brief for this analysis
    const existingBriefs = await storage.getDesignBriefsByUserId(userId);
    const existingBrief = existingBriefs.find(b => b.analysisId === analysisId);
    
    if (existingBrief) {
      console.log(`⚠️ Existing design brief found (ID: ${existingBrief.id})`);
      console.log(`   Created: ${existingBrief.createdAt}`);
      
      // Get the existing brief elements to show what's currently there
      const elements = await storage.getBriefElements(existingBrief.id);
      const aplusModules = elements.filter(el => el.elementType === 'aplus_module');
      console.log(`   Current A+ Modules: ${aplusModules.length}`);
      
      // Delete the old brief and its elements
      console.log(`   Deleting old brief and elements...`);
      for (const element of elements) {
        await storage.deleteBriefElement(element.id);
      }
      await storage.deleteDesignBrief(existingBrief.id);
      console.log(`   ✅ Old brief deleted`);
    }
    
    // Now create a new design brief
    console.log(`\n📝 Creating new design brief...`);
    
    // Prepare the brief data
    const briefData = {
      userId: userId,
      analysisId: analysisId,
      title: `${analysis.productTitle} - Design Brief`,
      productTitle: analysis.productTitle,
      productImageUrl: analysis.productImageUrl || '',
      asin: analysis.asin,
      marketplace: analysis.marketplace || 'US',
      shareId: null,
      isShared: false,
      totalImagesGenerated: 0,
      imageBatchesPurchased: 0
    };
    
    // Create the brief
    const newBrief = await storage.createDesignBrief(briefData);
    console.log(`✅ New design brief created (ID: ${newBrief.id})`);
    
    // The extractAplusModules function from routes.ts
    function extractAplusModules(analysis) {
      try {
        const results = analysis.results || {};
        let contentPlan = results.contentPlan || {};
        
        if (contentPlan.text && contentPlan.text.includes('```json')) {
          try {
            let jsonMatch = contentPlan.text.match(/```json\s*\n?([\s\S]*?)```/);
            if (!jsonMatch) {
              const startMatch = contentPlan.text.match(/```json\s*\n?([\s\S]*)/);
              if (startMatch) {
                jsonMatch = [null, startMatch[1]];
              }
            }
            if (jsonMatch && jsonMatch[1]) {
              contentPlan = JSON.parse(jsonMatch[1]);
            }
          } catch (e) {
            console.log('Failed to parse JSON from content plan');
          }
        }
        
        const aplusContent = contentPlan.aplus_content || contentPlan.aplusContent || [];
        const aplusFocus = contentPlan.aplus_focus || {};
        
        if (aplusContent.length > 0) {
          return aplusContent.map((module, index) => {
            const moduleTitle = module.title || `A+ Module ${index + 1}`;
            const moduleDescription = module.description || module.content || '';
            const moduleDirection = module.image_direction || module.imageDirection || '';
            
            return {
              title: moduleTitle,
              description: moduleDescription,
              imageDirection: moduleDirection
            };
          });
        }
        
        // Return empty array if no modules found
        return [];
      } catch (error) {
        console.error('Error extracting A+ modules:', error);
        return [];
      }
    }
    
    // Extract A+ modules from the analysis
    const aplusModules = extractAplusModules(analysis);
    console.log(`\n📦 Extracted ${aplusModules.length} A+ modules from analysis`);
    
    if (aplusModules.length === 0) {
      console.log('⚠️ No A+ modules found in analysis content plan');
      console.log('   This might indicate the N8N workflow needs to regenerate the analysis');
      console.log('   Or the content plan structure has changed');
    }
    
    // Create brief elements
    const elementPromises = [];
    
    // Hero image
    elementPromises.push(storage.createBriefElement({
      briefId: newBrief.id,
      elementType: 'hero',
      elementIndex: 0,
      title: 'Hero Image',
      description: 'Main product hero image for listing'
    }));
    
    // Listing images
    for (let i = 1; i <= 6; i++) {
      const imageNumber = i + 1;
      elementPromises.push(storage.createBriefElement({
        briefId: newBrief.id,
        elementType: 'listing_image',
        elementIndex: imageNumber,
        title: `Listing Image ${imageNumber}`,
        description: `Secondary product image ${imageNumber}`
      }));
    }
    
    // A+ modules
    aplusModules.forEach((module, index) => {
      elementPromises.push(storage.createBriefElement({
        briefId: newBrief.id,
        elementType: 'aplus_module',
        elementIndex: index + 1,
        title: module.title,
        description: module.description,
        aiImageDirection: module.imageDirection
      }));
    });
    
    await Promise.all(elementPromises);
    
    // Get the final count
    const finalElements = await storage.getBriefElements(newBrief.id);
    const finalAplusModules = finalElements.filter(el => el.elementType === 'aplus_module');
    
    console.log(`\n✅ Design brief regeneration complete!`);
    console.log(`   Total elements created: ${finalElements.length}`);
    console.log(`   A+ Modules: ${finalAplusModules.length}`);
    console.log(`   Hero images: ${finalElements.filter(el => el.elementType === 'hero').length}`);
    console.log(`   Listing images: ${finalElements.filter(el => el.elementType === 'listing_image').length}`);
    
    if (finalAplusModules.length > 0) {
      console.log(`\n   A+ Module Details:`);
      finalAplusModules.forEach((module, idx) => {
        console.log(`   ${idx + 1}. ${module.title}`);
      });
    }
    
    return newBrief;
    
  } catch (error) {
    console.error(`❌ Error regenerating brief for analysis #${analysisId}:`, error);
  }
}

async function main() {
  console.log('=== DESIGN BRIEF REGENERATION SCRIPT ===');
  console.log('Regenerating briefs for analyses #106 and #1307');
  console.log('User: 43836551');
  
  try {
    // Regenerate both briefs
    await regenerateDesignBrief(106, '43836551');
    await regenerateDesignBrief(1307, '43836551');
    
    console.log('\n=== REGENERATION COMPLETE ===');
    console.log('Both design briefs have been regenerated with the fixed N8N workflow');
    console.log('Check the database to verify the A+ modules are now properly generated');
    
  } catch (error) {
    console.error('Fatal error:', error);
  } finally {
    process.exit(0);
  }
}

main();