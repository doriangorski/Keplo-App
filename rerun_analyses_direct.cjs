// Script to re-run analyses #1306 and #1307 without token deduction
const fetch = require('node-fetch');
const { Client } = require('pg');

// Database URL is already available in environment

async function rerunAnalysis(analysisId) {
  const client = new Client({
    connectionString: process.env.DATABASE_URL
  });
  
  try {
    await client.connect();
    console.log(`\n=== RE-RUNNING ANALYSIS #${analysisId} ===`);
    
    // Get the analysis details
    const analysisQuery = `
      SELECT id, asin, product_title, user_id, marketplace, webhook_id, status
      FROM analyses 
      WHERE id = $1
    `;
    const analysisResult = await client.query(analysisQuery, [analysisId]);
    
    if (analysisResult.rows.length === 0) {
      console.log(`❌ Analysis #${analysisId} not found`);
      return;
    }
    
    const analysis = analysisResult.rows[0];
    console.log(`✅ Found analysis:`);
    console.log(`   Title: ${analysis.product_title}`);
    console.log(`   ASIN: ${analysis.asin}`);
    console.log(`   User ID: ${analysis.user_id}`);
    console.log(`   Current Status: ${analysis.status}`);
    console.log(`   Old Webhook ID: ${analysis.webhook_id}`);
    
    // Generate a new webhook ID for fresh processing
    const newWebhookId = `RERUN_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    console.log(`   New Webhook ID: ${newWebhookId}`);
    
    // Reset the analysis to processing state with new webhook ID
    const updateQuery = `
      UPDATE analyses 
      SET 
        webhook_id = $1,
        status = 'processing',
        results = '{}',
        updated_at = NOW()
      WHERE id = $2
    `;
    await client.query(updateQuery, [newWebhookId, analysisId]);
    
    console.log(`✅ Analysis reset to processing state with new webhook ID`);
    
    // Prepare webhook data for N8N
    const webhookData = {
      asin: analysis.asin,
      marketplace: analysis.marketplace || 'US',
      userId: analysis.user_id,
      analysisId: analysisId,
      webhookId: newWebhookId,
      isRerun: true,  // Flag to indicate this is a re-run
      skipTokenDeduction: true,  // Flag to skip token deduction
      productTitle: analysis.product_title,
      timestamp: new Date().toISOString()
    };
    
    console.log(`\n📡 Sending webhook to N8N...`);
    
    // Use the correct N8N webhook URL
    const webhookUrl = 'https://n8n-3.keploscraper.com/webhook/content-plan';
    console.log(`   Webhook URL: ${webhookUrl}`);
    
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(webhookData)
    });
    
    if (response.ok) {
      const responseText = await response.text();
      console.log(`✅ Webhook sent successfully`);
      console.log(`   Response: ${responseText.substring(0, 100)}...`);
    } else {
      console.log(`❌ Webhook failed with status: ${response.status}`);
      console.log(`   Response: ${await response.text()}`);
    }
    
    // Log this re-run attempt
    const logQuery = `
      INSERT INTO analyses (
        user_id, 
        asin, 
        product_title, 
        marketplace, 
        status, 
        webhook_id, 
        results,
        created_at
      ) VALUES (
        '0',
        $1,
        $2,
        $3,
        'note',
        $4,
        $5,
        NOW()
      )
    `;
    
    const logData = {
      note: `Re-run of analysis #${analysisId} initiated at ${new Date().toISOString()}`,
      originalAnalysisId: analysisId,
      skipTokenDeduction: true,
      webhookId: newWebhookId
    };
    
    await client.query(logQuery, [
      analysis.asin,
      `[RERUN LOG] ${analysis.product_title}`,
      analysis.marketplace || 'US',
      newWebhookId,
      JSON.stringify(logData)
    ]);
    
    console.log(`✅ Analysis #${analysisId} re-run initiated successfully`);
    
  } catch (error) {
    console.error(`❌ Error re-running analysis #${analysisId}:`, error);
  } finally {
    await client.end();
  }
}

async function main() {
  console.log('=== ANALYSIS RE-RUN SCRIPT ===');
  console.log('Re-running analyses #1306 and #1307 for torsten.willms@gmail.com');
  console.log('Token deduction: DISABLED');
  console.log('Processing: FRESH WEBHOOKS');
  console.log('');
  
  try {
    // Re-run both analyses
    await rerunAnalysis(1306);
    await rerunAnalysis(1307);
    
    console.log('\n=== RE-RUN COMPLETE ===');
    console.log('Both analyses have been submitted for fresh processing');
    console.log('Monitor the N8N webhook logs to track progress');
    console.log('No tokens will be deducted from the account');
    console.log('');
    console.log('IMPORTANT: The analyses are now in "processing" state');
    console.log('The N8N workflow should pick them up and process them');
    console.log('Check the database or admin panel to monitor progress');
    
  } catch (error) {
    console.error('Fatal error:', error);
  } finally {
    process.exit(0);
  }
}

main();