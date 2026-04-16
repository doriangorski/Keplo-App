import { createStorage } from './server/storage.js';

async function updateAnalysis1409() {
  const storage = createStorage();
  
  try {
    // Get current analysis
    const analysis = await storage.getAnalysisById(1409);
    console.log('Current Analysis #1409 structure:');
    console.log('Has bullets:', !!analysis.results.bullets);
    console.log('Bullets keys:', analysis.results.bullets ? Object.keys(analysis.results.bullets) : []);
    
    if (analysis.results.bullets && analysis.results.bullets.bullets) {
      console.log('✅ Analysis #1409 already has bullets.bullets structure');
      console.log('Bullet points count:', analysis.results.bullets.bullets.length);
      
      // Also ensure flat structure is available for compatibility
      const updatedResults = {
        ...analysis.results,
        // Keep the nested structure
        bullets: analysis.results.bullets,
        // Also add flat structure for compatibility
        bulletPoints: analysis.results.bullets,
        bulletpoints: analysis.results.bullets
      };
      
      await storage.updateAnalysisResults(1409, updatedResults);
      console.log('✅ Updated Analysis #1409 with enhanced bullet points compatibility');
      
      // Verify the update
      const verifyAnalysis = await storage.getAnalysisById(1409);
      console.log('Verification - bullets field exists:', !!verifyAnalysis.results.bullets);
      console.log('Verification - bulletPoints field exists:', !!verifyAnalysis.results.bulletPoints);
      console.log('Verification - bulletpoints field exists:', !!verifyAnalysis.results.bulletpoints);
      
    } else {
      console.log('❌ No bullets structure found in Analysis #1409');
    }
    
  } catch (error) {
    console.error('Error:', error);
  }
  
  process.exit(0);
}

updateAnalysis1409();