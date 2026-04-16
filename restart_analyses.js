/**
 * Analysis Restart Script
 * Resets specific analyses to processing state and triggers new N8N webhooks
 */

const { db } = require('./server/db');
const { analyses } = require('./shared/schema');
const { eq } = require('drizzle-orm');

const WEBHOOK_URL = 'https://keplo.app.n8n.cloud/webhook/e12344db-9351-47e0-ae69-58ee0b627979';

async function generateWebhookId() {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

async function mapMarketplaceForN8N(marketplace) {
  const marketplaceMapping = {
    'australia': 'au',
    'uk': 'uk',
    'de': 'de',
    'fr': 'fr',
    'es': 'es',
    'it': 'it',
    'ca': 'ca',
    'jp': 'jp',
    'mx': 'mx',
    'in': 'in',
    'us': 'us'
  };
  return marketplaceMapping[marketplace] || 'us';
}

async function restartAnalysis(analysisId) {
  console.log(`🔄 Restarting analysis ${analysisId}...`);
  
  try {
    // Get the analysis
    const [analysis] = await db.select().from(analyses).where(eq(analyses.id, analysisId));
    
    if (!analysis) {
      console.log(`❌ Analysis ${analysisId} not found`);
      return false;
    }
    
    console.log(`📊 Analysis ${analysisId}: ${analysis.asin} (${analysis.marketplace})`);
    
    // Generate new webhook ID
    const newWebhookId = await generateWebhookId();
    
    // Reset analysis to processing state
    await db.update(analyses)
      .set({
        status: 'processing',
        webhookId: newWebhookId,
        processingStartedAt: new Date(),
        errorMessage: null,
        retryCount: 0,
        n8nData: null
      })
      .where(eq(analyses.id, analysisId));
    
    console.log(`✅ Analysis ${analysisId} reset with new webhook ID: ${newWebhookId}`);
    
    // Trigger new N8N webhook
    const webhookData = {
      id: newWebhookId,
      asin: analysis.asin,
      marketplace: await mapMarketplaceForN8N(analysis.marketplace),
      userId: analysis.userId,
      analysisId: analysisId
    };
    
    console.log(`🚀 Triggering N8N webhook for analysis ${analysisId}...`);
    console.log(`📡 Webhook data:`, JSON.stringify(webhookData, null, 2));
    
    const response = await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(webhookData)
    });
    
    if (response.ok) {
      const responseText = await response.text();
      console.log(`✅ N8N webhook triggered successfully for analysis ${analysisId}`);
      console.log(`📋 Response: ${responseText}`);
      return true;
    } else {
      console.log(`❌ N8N webhook failed for analysis ${analysisId}: ${response.status} ${response.statusText}`);
      return false;
    }
    
  } catch (error) {
    console.log(`❌ Error restarting analysis ${analysisId}:`, error.message);
    return false;
  }
}

async function main() {
  // Most recent timeout analyses to restart
  const analysisIds = [993, 992, 991, 990, 988, 986, 982, 981, 978, 974];
  
  console.log('🚀 Starting analysis restart process...');
  console.log(`📊 Target analyses: ${analysisIds.join(', ')}`);
  console.log('🔄 Restarting recent timeout analyses...');
  
  let successCount = 0;
  let failureCount = 0;
  
  for (const analysisId of analysisIds) {
    const success = await restartAnalysis(analysisId);
    if (success) {
      successCount++;
    } else {
      failureCount++;
    }
    console.log('---');
  }
  
  console.log(`✅ Analysis restart process completed`);
  console.log(`📊 Results: ${successCount} successful, ${failureCount} failed`);
  process.exit(0);
}

main().catch(error => {
  console.error('❌ Fatal error:', error);
  process.exit(1);
});