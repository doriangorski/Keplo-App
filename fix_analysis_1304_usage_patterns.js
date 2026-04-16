// Fix Analysis #1304 usage patterns data by recovering from malformed JSON
import { storage } from './server/storage.ts';

// Robust JSON parser that fixes malformed review IDs from N8N
function parseWithReviewIdFix(jsonString) {
  try {
    // First, try normal JSON parsing
    return JSON.parse(jsonString);
  } catch (initialError) {
    console.log(`🔧 JSON parsing failed, attempting review ID cleanup...`);
    
    try {
      // Fix malformed review IDs by adding quotes around unquoted review IDs
      let fixedJson = jsonString;
      
      // More aggressive review ID pattern matching and fixing
      // Match patterns like: "R1F6PYW074DMD7", R25LET7IEVGI0D", R2L52TT3MDF4D1]
      
      // First fix: unquoted IDs in the middle of arrays
      fixedJson = fixedJson.replace(
        /,\s*([A-Z0-9]{10,20})\s*,/g,
        (match, unquotedId) => {
          console.log(`🔧 Fixing middle unquoted review ID: ${unquotedId}`);
          return `, "${unquotedId}",`;
        }
      );
      
      // Second fix: unquoted IDs followed by quoted IDs
      fixedJson = fixedJson.replace(
        /,\s*([A-Z0-9]{10,20})\s*",/g,
        (match, unquotedId) => {
          console.log(`🔧 Fixing unquoted review ID before quoted: ${unquotedId}`);
          return `, "${unquotedId}",`;
        }
      );
      
      // Third fix: unquoted IDs at the end of arrays
      fixedJson = fixedJson.replace(
        /,\s*([A-Z0-9]{10,20})\s*(\])/g,
        (match, unquotedId, bracket) => {
          console.log(`🔧 Fixing trailing unquoted review ID: ${unquotedId}`);
          return `, "${unquotedId}"${bracket}`;
        }
      );
      
      // Fourth fix: Handle the specific case where there's a broken quote pattern
      // Fix: R25LET7IEVGI0D", R2L52TT3MDF4D1]
      fixedJson = fixedJson.replace(
        /([A-Z0-9]{10,20})"\s*,\s*([A-Z0-9]{10,20})\s*\]/g,
        (match, firstId, secondId) => {
          console.log(`🔧 Fixing broken quote pattern: ${firstId} and ${secondId}`);
          return `"${firstId}", "${secondId}"]`;
        }
      );
      
      // Try parsing the fixed JSON
      const result = JSON.parse(fixedJson);
      console.log(`✅ Successfully parsed JSON after review ID cleanup`);
      return result;
      
    } catch (secondError) {
      console.error(`❌ JSON parsing failed even after cleanup:`, secondError.message);
      throw secondError;
    }
  }
}

async function fixAnalysis1304() {
  console.log('🔧 Starting recovery process for Analysis #1304...');
  
  try {
    const analysis = await storage.getAnalysisById('1304');
    if (!analysis) {
      console.log(`❌ Analysis 1304 not found`);
      return false;
    }
    
    const results = analysis.results;
    let hasRecoveredData = false;
    const recoveredData = { ...results };
    
    // Check each analysis field for parsing errors and attempt recovery
    const fieldsToCheck = ['positiveMentions', 'negativeMentions', 'usagePatterns', 'buyerIntent'];
    
    for (const field of fieldsToCheck) {
      if (results[field]?.error && results[field]?.raw_response) {
        console.log(`🔧 Attempting to recover ${field} data...`);
        
        try {
          const recoveredFieldData = parseWithReviewIdFix(results[field].raw_response);
          
          if (recoveredFieldData && !recoveredFieldData.error) {
            recoveredData[field] = recoveredFieldData;
            hasRecoveredData = true;
            console.log(`✅ Successfully recovered ${field} data`);
          } else {
            console.log(`❌ Failed to recover ${field} data`);
          }
        } catch (error) {
          console.log(`❌ Recovery failed for ${field}:`, error.message);
        }
      }
    }
    
    if (hasRecoveredData) {
      // Update the analysis with recovered data
      await storage.updateAnalysisResults('1304', recoveredData);
      console.log(`✅ Analysis 1304 updated with recovered data`);
      return true;
    } else {
      console.log(`⚠️ No recoverable data found for analysis 1304`);
      return false;
    }
    
  } catch (error) {
    console.error(`❌ Error recovering analysis 1304:`, error);
    return false;
  }
}

// Run the fix
fixAnalysis1304().then((success) => {
  if (success) {
    console.log('✅ Analysis #1304 usage patterns data successfully recovered!');
    console.log('🎯 Usage patterns analysis is now available in the dashboard');
  } else {
    console.log('❌ Failed to recover Analysis #1304 data');
  }
  console.log('🏁 Recovery process completed');
  process.exit(0);
}).catch(error => {
  console.error('❌ Fatal error:', error);
  process.exit(1);
});