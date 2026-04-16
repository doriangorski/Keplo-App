#!/usr/bin/env node

/**
 * Script to recover completed analysis data from N8N for the 21 timed-out analyses
 * Uses the built-in data recovery system that triggers N8N to resend completed data
 */

async function recoverCompletedAnalyses() {
  try {
    console.log('🔍 Starting data recovery for 21 completed analyses...');
    
    // The 21 analysis IDs that need data recovery
    const analysesToRecover = [1482, 1481, 1480, 1479, 1477, 1476, 1475, 1474, 1473, 1472, 1471, 1470, 1469, 1468, 1467, 1466, 1465, 1464, 1463, 1462, 1432];
    
    console.log(`📊 Recovery list: ${analysesToRecover.length} analyses`);
    
    let successCount = 0;
    let errorCount = 0;
    
    for (const analysisId of analysesToRecover) {
      try {
        console.log(`\n📡 Recovering data for Analysis #${analysisId}...`);
        
        // Use the admin data recovery endpoint
        const response = await fetch("https://keploscraper.com/api/admin/recover-analysis-data", {
          method: "POST",
          headers: { 
            "Content-Type": "application/json",
            "Cookie": "connect.sid=s%3AesCoZBP5djlg0pVMXODXT9QDNsMdlNQI.TtcLwW5zytLmIp6D8AB%2Fj7v4zQD8cvJpemS4nn5VbTM"
          },
          body: JSON.stringify({ analysisId })
        });
        
        if (!response.ok) {
          throw new Error(`Recovery failed: ${response.status} - ${await response.text()}`);
        }
        
        const result = await response.json();
        console.log(`✅ Analysis #${analysisId} recovery initiated`);
        console.log(`🎯 Response: ${result.message}`);
        
        successCount++;
        
        // Small delay between requests
        await new Promise(resolve => setTimeout(resolve, 500));
        
      } catch (error) {
        console.error(`❌ Failed to recover Analysis #${analysisId}:`, error.message);
        errorCount++;
      }
    }
    
    console.log('\n📊 Data Recovery Summary:');
    console.log(`✅ Successfully initiated recovery: ${successCount} analyses`);
    console.log(`❌ Failed to initiate recovery: ${errorCount} analyses`);
    console.log(`📈 Total processed: ${successCount + errorCount} analyses`);
    
    if (successCount > 0) {
      console.log('\n⏱️  Recovery Time: 2-5 minutes for N8N to deliver data');
      console.log('🔔 Users will receive completion emails once data is delivered');
      console.log('📍 Monitor webhook logs for incoming data delivery');
    }
    
  } catch (error) {
    console.error('💥 Fatal error during data recovery process:', error);
  }
}

// Run the script
if (require.main === module) {
  recoverCompletedAnalyses()
    .then(() => {
      console.log('\n🏁 Data recovery process completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Script failed:', error);
      process.exit(1);
    });
}

module.exports = { recoverCompletedAnalyses };