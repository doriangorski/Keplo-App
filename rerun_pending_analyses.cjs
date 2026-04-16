#!/usr/bin/env node

/**
 * Script to rerun all pending analyses from the past 2 days
 * This will restart the analyses that are stuck in pending status
 */

const { Pool } = require('pg');

// Database connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

async function rerunPendingAnalyses() {
  try {
    console.log('🔍 Finding pending analyses from the past 2 days...');
    
    // Get all pending analyses from the past 2 days
    const pendingAnalysesQuery = `
      SELECT id, asin, marketplace, user_id, created_at
      FROM analyses 
      WHERE status = 'pending' 
      AND created_at >= CURRENT_DATE - INTERVAL '2 days'
      ORDER BY created_at DESC
    `;
    
    const { rows: pendingAnalyses } = await pool.query(pendingAnalysesQuery);
    
    if (pendingAnalyses.length === 0) {
      console.log('✅ No pending analyses found to rerun');
      return;
    }
    
    console.log(`📊 Found ${pendingAnalyses.length} pending analyses to rerun:`);
    
    // Display the analyses that will be rerun
    pendingAnalyses.forEach((analysis, index) => {
      console.log(`${index + 1}. Analysis #${analysis.id}: ${analysis.asin} (${analysis.marketplace.toUpperCase()}) - Created: ${analysis.created_at}`);
    });
    
    console.log('\n🚀 Starting rerun process...');
    
    let successCount = 0;
    let errorCount = 0;
    
    for (const analysis of pendingAnalyses) {
      try {
        console.log(`\n📡 Restarting Analysis #${analysis.id} (${analysis.asin})...`);
        
        // Generate new webhook ID for tracking
        const newWebhookId = `rerun-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        
        // Reset analysis to processing status with new webhook ID
        await pool.query(`
          UPDATE analyses 
          SET status = 'processing', 
              webhook_id = $1,
              results = NULL,
              error_message = NULL,
              updated_at = NOW()
          WHERE id = $2
        `, [newWebhookId, analysis.id]);
        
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
        console.log(`✅ Analysis #${analysis.id} successfully restarted`);
        console.log(`🎯 N8N Response: ${responseText}`);
        
        successCount++;
        
        // Small delay between requests to avoid overwhelming N8N
        await new Promise(resolve => setTimeout(resolve, 1000));
        
      } catch (error) {
        console.error(`❌ Failed to restart Analysis #${analysis.id}:`, error.message);
        
        // Mark as failed and refund token if applicable
        await pool.query(`
          UPDATE analyses 
          SET status = 'failed', 
              error_message = $1,
              updated_at = NOW()
          WHERE id = $2
        `, [`Rerun failed: ${error.message}`, analysis.id]);
        
        // Get user info for token refund
        const userQuery = await pool.query(`
          SELECT ai_club_verified, tokens 
          FROM users 
          WHERE id = $1
        `, [analysis.user_id]);
        
        if (userQuery.rows.length > 0) {
          const user = userQuery.rows[0];
          // Refund token if not AI Club member
          if (!user.ai_club_verified) {
            await pool.query(`
              UPDATE users 
              SET tokens = tokens + 1 
              WHERE id = $1
            `, [analysis.user_id]);
            console.log(`💰 Token refunded for Analysis #${analysis.id}`);
          }
        }
        
        errorCount++;
      }
    }
    
    console.log('\n📊 Rerun Summary:');
    console.log(`✅ Successfully restarted: ${successCount} analyses`);
    console.log(`❌ Failed to restart: ${errorCount} analyses`);
    console.log(`📈 Total processed: ${successCount + errorCount} analyses`);
    
    if (successCount > 0) {
      console.log('\n⏱️  Processing Time: Allow 10-15 minutes for analyses to complete');
      console.log('🔔 Users will receive email notifications when analyses complete');
    }
    
  } catch (error) {
    console.error('💥 Fatal error during rerun process:', error);
  } finally {
    await pool.end();
  }
}

// Run the script
if (require.main === module) {
  rerunPendingAnalyses()
    .then(() => {
      console.log('\n🏁 Rerun process completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Script failed:', error);
      process.exit(1);
    });
}

module.exports = { rerunPendingAnalyses };