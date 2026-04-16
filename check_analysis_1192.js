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
    console.log(`- Created: ${analysis.createdAt}`);
    console.log(`- Updated: ${analysis.updatedAt}`);
    
    if (analysis.results) {
      console.log('\n📋 Results structure:');
      console.log('- Results keys:', Object.keys(analysis.results));
      
      if (analysis.results.reviewAnalysis) {
        console.log('\n🔍 ReviewAnalysis structure:');
        const reviewAnalysis = analysis.results.reviewAnalysis;
        console.log('- ReviewAnalysis keys:', Object.keys(reviewAnalysis));
        
        if (reviewAnalysis.reviewAnalysis) {
          console.log('\n📊 Nested ReviewAnalysis:');
          const nestedReviewAnalysis = reviewAnalysis.reviewAnalysis;
          console.log('- Nested ReviewAnalysis keys:', Object.keys(nestedReviewAnalysis));
          console.log('- Nested ReviewAnalysis content:', JSON.stringify(nestedReviewAnalysis).substring(0, 500) + '...');
          
          if (nestedReviewAnalysis.analysis_results) {
            console.log('\n📊 Analysis Results (nested):');
            const analysisResults = nestedReviewAnalysis.analysis_results;
            console.log('- Analysis Results keys:', Object.keys(analysisResults));
          
          // Check each analysis type
          ['positive_analysis', 'negative_analysis', 'usage_analysis', 'buyer_intent'].forEach(type => {
            if (analysisResults[type]) {
              console.log(`\n🔍 ${type}:`);
              const typeData = analysisResults[type];
              console.log(`- Keys: [${Object.keys(typeData).join(', ')}]`);
              
              // Check for empty arrays
              Object.keys(typeData).forEach(key => {
                const value = typeData[key];
                if (Array.isArray(value)) {
                  console.log(`  - ${key}: ${value.length} items`);
                  if (value.length > 0) {
                    console.log(`    First item: ${JSON.stringify(value[0]).substring(0, 100)}...`);
                  }
                } else {
                  console.log(`  - ${key}: ${typeof value} (${JSON.stringify(value).substring(0, 50)}...)`);
                }
              });
            }
          });
        }
        
        if (reviewAnalysis.summary) {
          console.log('\n📋 Summary:');
          console.log('- Total reviews:', reviewAnalysis.summary.total_reviews);
          console.log('- Average rating:', reviewAnalysis.summary.average_rating);
          console.log('- Key insights:', reviewAnalysis.summary.key_insights);
        }
        
        if (reviewAnalysis.processing_metadata) {
          console.log('\n🔧 Processing Metadata:');
          console.log('- Analysis types completed:', reviewAnalysis.processing_metadata.analysis_types_completed);
          console.log('- Data sources:', reviewAnalysis.processing_metadata.data_sources);
          console.log('- Success:', reviewAnalysis.processing_metadata.success);
        }
      }
      
      if (analysis.results.rawReviews) {
        console.log('\n📝 Raw Reviews:');
        const rawReviews = analysis.results.rawReviews;
        console.log('- Reviews count:', rawReviews.reviews ? rawReviews.reviews.length : 0);
        console.log('- Ratings:', Object.keys(rawReviews.ratings || {}));
      }
    } else {
      console.log('❌ No results found in analysis');
    }
    
  } catch (error) {
    console.error('❌ Error checking analysis:', error);
  }
}

checkAnalysis1192();