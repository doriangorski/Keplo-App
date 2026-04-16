import { storage } from './server/storage.ts';

async function debugAnalysisStructure() {
  try {
    console.log('🔍 Debugging Analysis #1192 exact data structure...');
    
    const analysis = await storage.getAnalysis(1192);
    if (!analysis) {
      console.log('❌ Analysis #1192 not found');
      return;
    }
    
    console.log('📊 Analysis #1192 Raw Results Structure:');
    console.log('- Top-level keys:', Object.keys(analysis.results));
    
    if (analysis.results.reviewAnalysis) {
      console.log('\n🔍 reviewAnalysis found! Keys:', Object.keys(analysis.results.reviewAnalysis));
      
      if (analysis.results.reviewAnalysis.reviewAnalysis) {
        console.log('\n🎯 NESTED reviewAnalysis.reviewAnalysis found!');
        const nested = analysis.results.reviewAnalysis.reviewAnalysis;
        console.log('- Nested keys:', Object.keys(nested));
        
        if (nested.positive_analysis) {
          console.log('\n🟢 Nested positive_analysis found!');
          console.log('- Positive analysis keys:', Object.keys(nested.positive_analysis));
          
          if (nested.positive_analysis.purchase_drivers) {
            console.log(`\n📈 Purchase drivers found: ${nested.positive_analysis.purchase_drivers.length} items`);
            console.log('- First purchase driver:', JSON.stringify(nested.positive_analysis.purchase_drivers[0], null, 2));
          }
        }
        
        if (nested.negative_analysis) {
          console.log('\n🔴 Nested negative_analysis found!');
          console.log('- Negative analysis keys:', Object.keys(nested.negative_analysis));
        }
        
        if (nested.usage_analysis) {
          console.log('\n🔧 Nested usage_analysis found!');
          console.log('- Usage analysis keys:', Object.keys(nested.usage_analysis));
        }
        
        if (nested.buyer_intent_analysis) {
          console.log('\n🎯 Nested buyer_intent_analysis found!');
          console.log('- Buyer intent keys:', Object.keys(nested.buyer_intent_analysis));
        }
      } else {
        console.log('\n❌ No nested reviewAnalysis.reviewAnalysis found');
        console.log('- Direct reviewAnalysis structure:', Object.keys(analysis.results.reviewAnalysis));
      }
    } else {
      console.log('\n❌ No reviewAnalysis found in results');
    }
    
    // Also check if comprehensiveAnalysis was added by transformation
    if (analysis.results.comprehensiveAnalysis) {
      console.log('\n✅ comprehensiveAnalysis field exists (added by transformation)');
      console.log('- Comprehensive keys:', Object.keys(analysis.results.comprehensiveAnalysis));
      
      if (analysis.results.comprehensiveAnalysis.analysis_results) {
        const ar = analysis.results.comprehensiveAnalysis.analysis_results;
        console.log('📊 Transformation results:');
        console.log(`- Positive purchase drivers: ${ar.positive_analysis?.purchase_drivers?.length || 0}`);
        console.log(`- Positive product strengths: ${ar.positive_analysis?.product_strengths?.length || 0}`);
      }
    }
    
  } catch (error) {
    console.error('❌ Error debugging analysis structure:', error);
  }
}

debugAnalysisStructure();