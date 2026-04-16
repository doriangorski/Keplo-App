import { db } from './server/db';
import { users, tokenPurchases, analyses, designBriefs } from './shared/schema';
import { eq, desc, and, or } from 'drizzle-orm';

async function checkYvelinPaymentHistory() {
  console.log('🔍 Checking payment history for yvelin.karu@gmail.com\n');
  
  try {
    // 1. Find the user
    const user = await db.select().from(users)
      .where(eq(users.email, 'yvelin.karu@gmail.com'))
      .limit(1);
    
    if (user.length === 0) {
      console.log('❌ User not found with email: yvelin.karu@gmail.com');
      return;
    }
    
    const userData = user[0];
    console.log('✅ User found:');
    console.log('   ID:', userData.id);
    console.log('   Email:', userData.email);
    console.log('   Name:', userData.name);
    console.log('   Tokens:', userData.tokens);
    console.log('   AI Club Member:', userData.isAiClubMember);
    console.log('   Free Trial Used:', userData.freeTrialUsed);
    console.log('   Created:', userData.createdAt);
    console.log('');
    
    // 2. Check token purchases
    console.log('📦 Token Purchase History:');
    console.log('=' .repeat(80));
    
    const purchases = await db.select().from(tokenPurchases)
      .where(eq(tokenPurchases.userId, userData.id))
      .orderBy(desc(tokenPurchases.createdAt));
    
    if (purchases.length === 0) {
      console.log('No token purchases found');
    } else {
      for (const purchase of purchases) {
        console.log(`\n📅 ${new Date(purchase.createdAt).toLocaleString()}`);
        console.log('   Tokens:', purchase.tokens);
        console.log('   Amount:', purchase.amount ? `$${purchase.amount}` : 'N/A');
        console.log('   Stripe Payment ID:', purchase.stripePaymentIntentId || 'N/A');
        console.log('   Status:', purchase.status);
        console.log('   Description:', purchase.description || 'N/A');
      }
    }
    console.log('');
    
    // 3. Check AI Club status
    console.log('🎭 AI Club Status:');
    console.log('=' .repeat(80));
    console.log('   Current AI Club Member:', userData.isAiClubMember ? 'Yes' : 'No');
    console.log('');
    
    // 4. Check analyses run
    console.log('📊 Analyses History:');
    console.log('=' .repeat(80));
    
    const userAnalyses = await db.select({
      id: analyses.id,
      asin: analyses.asin,
      productTitle: analyses.productTitle,
      createdAt: analyses.createdAt,
      status: analyses.status,
      tokensUsed: analyses.tokensUsed
    })
    .from(analyses)
    .where(eq(analyses.userId, userData.id))
    .orderBy(desc(analyses.createdAt))
    .limit(10);
    
    if (userAnalyses.length === 0) {
      console.log('No analyses found');
    } else {
      console.log(`Found ${userAnalyses.length} most recent analyses:\n`);
      for (const analysis of userAnalyses) {
        console.log(`📅 ${new Date(analysis.createdAt).toLocaleString()}`);
        console.log('   ID:', analysis.id);
        console.log('   ASIN:', analysis.asin);
        console.log('   Product:', analysis.productTitle?.substring(0, 50) + '...');
        console.log('   Status:', analysis.status);
        console.log('   Tokens Used:', analysis.tokensUsed || 1);
        console.log('');
      }
    }
    
    // 5. Check design briefs
    console.log('🎨 Design Briefs History:');
    console.log('=' .repeat(80));
    
    const briefs = await db.select({
      id: designBriefs.id,
      analysisId: designBriefs.analysisId,
      productTitle: designBriefs.productTitle,
      createdAt: designBriefs.createdAt,
      status: designBriefs.status,
      tokensUsed: designBriefs.tokensUsed
    })
    .from(designBriefs)
    .where(eq(designBriefs.userId, userData.id))
    .orderBy(desc(designBriefs.createdAt))
    .limit(5);
    
    if (briefs.length === 0) {
      console.log('No design briefs found');
    } else {
      console.log(`Found ${briefs.length} most recent design briefs:\n`);
      for (const brief of briefs) {
        console.log(`📅 ${new Date(brief.createdAt).toLocaleString()}`);
        console.log('   ID:', brief.id);
        console.log('   Analysis ID:', brief.analysisId);
        console.log('   Product:', brief.productTitle?.substring(0, 50) + '...');
        console.log('   Status:', brief.status);
        console.log('   Tokens Used:', brief.tokensUsed || 10);
        console.log('');
      }
    }
    
    // 6. Calculate token usage summary
    console.log('💰 Token Summary:');
    console.log('=' .repeat(80));
    
    const totalPurchased = purchases.reduce((sum, p) => sum + (p.tokens || 0), 0);
    const totalAnalysesUsed = userAnalyses.reduce((sum, a) => sum + (a.tokensUsed || 1), 0);
    const totalBriefsUsed = briefs.reduce((sum, b) => sum + (b.tokensUsed || 10), 0);
    
    console.log('Tokens Acquired:');
    console.log('   From Purchases:', totalPurchased);
    console.log('   AI Club Member:', userData.isAiClubMember ? 'Yes (100 tokens/month)' : 'No');
    console.log('   Free Trial:', userData.freeTrialUsed ? 1 : 0);
    console.log('   Total Purchased:', totalPurchased + (userData.freeTrialUsed ? 1 : 0));
    console.log('');
    console.log('Tokens Used:');
    console.log('   On Analyses:', totalAnalysesUsed);
    console.log('   On Design Briefs:', totalBriefsUsed);
    console.log('   Total Used:', totalAnalysesUsed + totalBriefsUsed);
    console.log('');
    console.log('Current Balance:', userData.tokens);
    
  } catch (error) {
    console.error('❌ Error checking payment history:', error);
  } finally {
    process.exit(0);
  }
}

checkYvelinPaymentHistory();