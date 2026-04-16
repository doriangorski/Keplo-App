import { storage } from './server/storage.ts';

async function checkAnalysis1192() {
  try {
    console.log('🔍 Checking Analysis #1192 data structure...');
    
    const analysis = await storage.getAnalysis(1192);
    if (!analysis) {
      console.log('❌ Analysis #1192 not found');
      return;
    }
    
    console.log('📊 Analysis #1192 basic info:');
    console.log(`- ID: ${analysis.id}`);
    console.log(`- ASIN: ${analysis.asin}`);
    console.log(`- Status: ${analysis.status}`);
    
    if (analysis.results && analysis.results.reviewAnalysis) {
      console.log('\n🔍 ReviewAnalysis structure:');
      const reviewAnalysis = analysis.results.reviewAnalysis;
      console.log('- ReviewAnalysis keys:', Object.keys(reviewAnalysis));
      
      if (reviewAnalysis.reviewAnalysis) {
        console.log('\n📊 Nested ReviewAnalysis:');
        const nestedReviewAnalysis = reviewAnalysis.reviewAnalysis;
        console.log('- Nested ReviewAnalysis keys:', Object.keys(nestedReviewAnalysis));
        
        // Show the full nested structure 
        console.log('\n🔍 Full nested reviewAnalysis content:');
        console.log(JSON.stringify(nestedReviewAnalysis, null, 2));
        
        if (nestedReviewAnalysis.analysis_results) {
          console.log('\n📊 Analysis Results found in nested structure!');
          const analysisResults = nestedReviewAnalysis.analysis_results;
          console.log('- Analysis Results keys:', Object.keys(analysisResults));
          
          // Check positive analysis
          if (analysisResults.positive_analysis) {
            const positive = analysisResults.positive_analysis;
            console.log(`\n🟢 Positive Analysis:`);
            console.log(`- purchase_drivers: ${positive.purchase_drivers?.length || 0} items`);
            console.log(`- product_strengths: ${positive.product_strengths?.length || 0} items`);
            console.log(`- value_perceptions: ${positive.value_perceptions?.length || 0} items`);
          }
        } else {
          console.log('\n❌ No analysis_results found in nested reviewAnalysis');
        }
      } else {
        console.log('\n❌ No nested reviewAnalysis found');
      }
    } else {
      console.log('❌ No reviewAnalysis found in results');
    }
    
  } catch (error) {
    console.error('❌ Error checking analysis:', error);
  }
}

checkAnalysis1192();