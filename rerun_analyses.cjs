// Script to re-run analyses #1306 and #1307 without token deduction
const { DatabaseStorage } = require('./server/storage.ts');
const { sendWebhook } = require('./server/webhook.ts');
const dotenv = require('dotenv');

dotenv.config();

async function rerunAnalysis(analysisId, userId) {
  const storage = new DatabaseStorage();
  
  try {
    console.log(`\n=== RE-RUNNING ANALYSIS #${analysisId} ===`);
    
    // Get the analysis
    const analysis = await storage.getAnalysis(analysisId);
    if (!analysis) {
      console.log(`❌ Analysis #${analysisId} not found`);
      return;
    }
    
    console.log(`✅ Found analysis:`);
    console.log(`   Title: ${analysis.productTitle}`);
    console.log(`   ASIN: ${analysis.asin}`);
    console.log(`   User: ${analysis.userId}`);
    console.log(`   Current Status: ${analysis.status}`);
    console.log(`   Old Webhook ID: ${analysis.webhookId}`);
    
    // Generate a new webhook ID for fresh processing
    const newWebhookId = `RERUN_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    console.log(`   New Webhook ID: ${newWebhookId}`);
    
    // Reset the analysis status to 'processing' with new webhook ID
    await storage.updateAnalysisStatus(analysisId, 'processing');
    
    // Update the webhook ID in the database
    const { db } = require('./server/db.ts');
    const { analyses } = require('./shared/schema.ts');
    const { eq } = require('drizzle-orm');
    
    await db.update(analyses)
      .set({ 
        webhookId: newWebhookId,
        status: 'processing',
        results: {},  // Clear old results
        updatedAt: new Date()
      })
      .where(eq(analyses.id, analysisId));
    
    console.log(`✅ Analysis reset to processing state with new webhook ID`);
    
    // Prepare webhook data for N8N
    const webhookData = {
      asin: analysis.asin,
      marketplace: analysis.marketplace || 'US',
      userId: analysis.userId,
      analysisId: analysisId,
      webhookId: newWebhookId,
      isRerun: true,  // Flag to indicate this is a re-run
      skipTokenDeduction: true,  // Flag to skip token deduction
      productTitle: analysis.productTitle,
      timestamp: new Date().toISOString()
    };
    
    console.log(`\n📡 Sending webhook to N8N...`);
    console.log(`   Webhook URL: ${process.env.N8N_WEBHOOK_URL || 'Not configured'}`);
    
    // Send webhook to N8N
    const webhookUrl = process.env.N8N_WEBHOOK_URL || 'https://n8n-3.keploscraper.com/webhook/content-plan';
    
    const fetch = require('node-fetch');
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
      console.log(`   Response: ${responseText}`);
    } else {
      console.log(`❌ Webhook failed with status: ${response.status}`);
      console.log(`   Response: ${await response.text()}`);
    }
    
    // Also create a log entry
    console.log(`\n📝 Creating audit log entry...`);
    await db.insert(analyses).values({
      userId: '0', // System user
      asin: analysis.asin,
      productTitle: `[RERUN] ${analysis.productTitle}`,
      marketplace: analysis.marketplace,
      status: 'note',
      webhookId: newWebhookId,
      results: {
        note: `Re-run of analysis #${analysisId} initiated at ${new Date().toISOString()}`,
        originalAnalysisId: analysisId,
        skipTokenDeduction: true
      }
    });
    
    console.log(`✅ Analysis #${analysisId} re-run initiated successfully`);
    
  } catch (error) {
    console.error(`❌ Error re-running analysis #${analysisId}:`, error);
  }
}

async function main() {
  console.log('=== ANALYSIS RE-RUN SCRIPT ===');
  console.log('Re-running analyses #1306 and #1307 for torsten.willms@gmail.com');
  console.log('Token deduction: DISABLED');
  console.log('Processing: FRESH WEBHOOKS');
  
  const userId = '43836551'; // torsten.willms@gmail.com
  
  try {
    // Re-run both analyses
    await rerunAnalysis(1306, userId);
    await rerunAnalysis(1307, userId);
    
    console.log('\n=== RE-RUN COMPLETE ===');
    console.log('Both analyses have been submitted for fresh processing');
    console.log('Monitor the webhook logs to track progress');
    console.log('No tokens will be deducted from the account');
    
  } catch (error) {
    console.error('Fatal error:', error);
  } finally {
    process.exit(0);
  }
}

main();