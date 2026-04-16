// Script to restart Analysis #1304 with fresh data
import { db } from './server/db.ts';
import { analyses } from './shared/schema.ts';
import { eq } from 'drizzle-orm';

async function restartAnalysis1304() {
  try {
    // Get the original analysis details
    const [originalAnalysis] = await db
      .select()
      .from(analyses)
      .where(eq(analyses.id, 1304));

    if (!originalAnalysis) {
      console.log('❌ Analysis #1304 not found');
      return;
    }

    console.log('📋 Original Analysis Details:');
    console.log(`- ASIN: ${originalAnalysis.asin}`);
    console.log(`- Marketplace: ${originalAnalysis.marketplace}`);
    console.log(`- User ID: ${originalAnalysis.userId}`);
    console.log(`- Current Status: ${originalAnalysis.status}`);

    // Create a new analysis with the same parameters
    const [newAnalysis] = await db
      .insert(analyses)
      .values({
        asin: originalAnalysis.asin,
        marketplace: originalAnalysis.marketplace,
        userId: originalAnalysis.userId,
        status: 'processing',
        createdAt: new Date(),
        updatedAt: new Date()
      })
      .returning();

    console.log(`✅ Created new analysis #${newAnalysis.id} to replace #1304`);
    console.log(`🔄 New analysis is now processing with fresh N8N workflow`);
    
    // Mark the old analysis as replaced
    await db
      .update(analyses)
      .set({
        status: 'replaced',
        updatedAt: new Date(),
        results: {
          ...originalAnalysis.results,
          replaced_by: newAnalysis.id,
          replacement_reason: 'JSON parsing issues in usage patterns data'
        }
      })
      .where(eq(analyses.id, 1304));

    console.log(`📝 Marked Analysis #1304 as replaced by #${newAnalysis.id}`);
    
    return newAnalysis;
  } catch (error) {
    console.error('❌ Error restarting analysis:', error);
    throw error;
  }
}

// Run the restart
restartAnalysis1304()
  .then((newAnalysis) => {
    console.log('🎉 Analysis restart completed successfully');
    console.log(`New Analysis ID: ${newAnalysis.id}`);
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Analysis restart failed:', error);
    process.exit(1);
  });