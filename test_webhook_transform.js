// Test script to restart analysis and verify webhook transformation
import { nanoid } from 'nanoid';

async function testWebhookTransform() {
  const analysisId = 1183; // Most recent analysis
  
  try {
    console.log(`🔄 Restarting analysis ${analysisId} to test webhook transformation...`);
    
    // Import storage to get analysis details
    const { storage } = await import('./server/storage.ts');
    
    const analysis = await storage.getAnalysisById(analysisId);
    if (!analysis) {
      console.error(`❌ Analysis ${analysisId} not found`);
      return;
    }
    
    console.log(`📊 Found analysis: ${analysis.asin} (${analysis.marketplace})`);
    
    // Update analysis to processing status with new webhook ID
    const webhookId = nanoid();
    await storage.updateAnalysisWebhookId(analysisId, webhookId);
    await storage.updateAnalysisStatus(analysisId, 'processing', null);
    
    console.log(`✅ Analysis ${analysisId} set to processing with webhook ID: ${webhookId}`);
    
    // Import marketplace mapper
    const { mapMarketplaceForN8N } = await import('./server/marketplace-mapper.ts');
    const mappedMarketplace = mapMarketplaceForN8N(analysis.marketplace);
    
    // Trigger N8N webhook
    const webhookPayload = {
      id: webhookId,
      asin: analysis.asin,
      marketplace: mappedMarketplace,
      callbackUrl: `http://localhost:5000/api/webhook/processed`,
    };
    
    console.log(`📡 Triggering N8N webhook with payload:`, webhookPayload);
    
    const fetch = (await import('node-fetch')).default;
    const response = await fetch('https://keplo.app.n8n.cloud/webhook/8af28451-138c-4853-926d-6d9b69a3e2f6', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(webhookPayload)
    });
    
    const result = await response.text();
    console.log(`📡 N8N response:`, result);
    
    if (result.includes("Workflow was started")) {
      console.log(`✅ Analysis ${analysisId} successfully restarted - webhook transformation will be tested when N8N completes`);
    } else {
      console.log(`⚠️ Unexpected N8N response:`, result);
    }
    
  } catch (error) {
    console.error(`❌ Error restarting analysis:`, error.message);
  }
}

// Run the test
testWebhookTransform().then(() => {
  process.exit(0);
}).catch(error => {
  console.error('Test failed:', error);
  process.exit(1);
});