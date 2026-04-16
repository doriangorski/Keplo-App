#!/usr/bin/env node

/**
 * Script to rerun timed-out analyses with fresh processing timestamps
 * This fixes the timeout issue by updating processing_started_at to current time
 */

const { Pool } = require('pg');

// Database connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

async function rerunWithFreshTimestamps() {
  try {
    console.log('🔍 Finding analyses to restart with fresh timestamps...');
    
    // Get the specific analyses that need restarting
    const analysesToRestart = [1482, 1481, 1480, 1479, 1477, 1476, 1475, 1474, 1473, 1472, 1471, 1470, 1469, 1468, 1467, 1466, 1465, 1464, 1463, 1462, 1432];
    
    const analysesQuery = `
      SELECT id, asin, marketplace, user_id, status, webhook_id
      FROM analyses 
      WHERE id = ANY($1)
      ORDER BY id DESC
    `;
    
    const { rows: analyses } = await pool.query(analysesQuery, [analysesToRestart]);
    
    if (analyses.length === 0) {
      console.log('✅ No analyses found to restart');
      return;
    }
    
    console.log(`📊 Found ${analyses.length} analyses to restart with fresh timestamps:`);
    
    // Display the analyses that will be rerun
    analyses.forEach((analysis, index) => {
      console.log(`${index + 1}. Analysis #${analysis.id}: ${analysis.asin} (${analysis.marketplace.toUpperCase()}) - Status: ${analysis.status}`);
    });
    
    console.log('\n🚀 Starting restart process with fresh timestamps...');
    
    let successCount = 0;
    let errorCount = 0;
    
    for (const analysis of analyses) {
      try {
        console.log(`\n📡 Restarting Analysis #${analysis.id} (${analysis.asin})...`);
        
        // Generate new webhook ID for tracking
        const newWebhookId = `fresh-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        
        // Reset analysis with FRESH processing timestamp to avoid immediate timeout
        await pool.query(`
          UPDATE analyses 
          SET status = 'processing', 
              webhook_id = $1,
              results = NULL,
              error_message = NULL,
              processing_started_at = NOW(),
              updated_at = NOW()
          WHERE id = $2
        `, [newWebhookId, analysis.id]);
        
        console.log(`✅ Updated Analysis #${analysis.id} with fresh processing timestamp`);
        
        // Prepare webhook payload for N8N
        const webhookPayload = {
          asin: analysis.asin,
          marketplace: analysis.marketplace,
          analysisId: analysis.id,
          userId: analysis.user_id,
          webhookId: newWebhookId,
          callbackUrl: `https://keploscraper.com/api/webhook/processed`
        };
        
        // Send to N8N webhook
        const webhookUrl = "https://keplo.app.n8n.cloud/webhook/e12344db-9351-47e0-ae69-58ee0b627979";
        
        const response = await fetch(webhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(webhookPayload)
        });
        
        if (!response.ok) {
          throw new Error(`N8N webhook failed: ${response.status} - ${await response.text()}`);
        }
        
        const responseText = await response.text();
        console.log(`✅ Analysis #${analysis.id} successfully sent to N8N`);
        console.log(`🎯 N8N Response: ${responseText}`);
        
        successCount++;
        
        // Small delay between requests
        await new Promise(resolve => setTimeout(resolve, 300));
        
      } catch (error) {
        console.error(`❌ Failed to restart Analysis #${analysis.id}:`, error.message);
        
        // Mark as failed if N8N call fails
        await pool.query(`
          UPDATE analyses 
          SET status = 'failed', 
              error_message = $1,
              updated_at = NOW()
          WHERE id = $2
        `, [`Fresh restart failed: ${error.message}`, analysis.id]);
        
        errorCount++;
      }
    }
    
    console.log('\n📊 Fresh Restart Summary:');
    console.log(`✅ Successfully restarted: ${successCount} analyses`);
    console.log(`❌ Failed to restart: ${errorCount} analyses`);
    console.log(`📈 Total processed: ${successCount + errorCount} analyses`);
    
    if (successCount > 0) {
      console.log('\n⏱️  Processing Time: 10-15 minutes with FRESH timestamps');
      console.log('🔔 Users will receive email notifications when analyses complete');
      console.log('🎯 Key Fix: processing_started_at set to NOW() to prevent immediate timeout');
    }
    
  } catch (error) {
    console.error('💥 Fatal error during fresh restart process:', error);
  } finally {
    await pool.end();
  }
}

// Run the script
if (require.main === module) {
  rerunWithFreshTimestamps()
    .then(() => {
      console.log('\n🏁 Fresh restart process completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Script failed:', error);
      process.exit(1);
    });
}

module.exports = { rerunWithFreshTimestamps };