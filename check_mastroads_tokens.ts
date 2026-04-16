import { db } from './server/db.js';
import { users, tokenPurchases, analyses, designBriefs } from './shared/schema.js';
import { eq, desc, or } from 'drizzle-orm';

async function checkMastroadsTokens() {
  try {
    const email = 'mastroadsamz@gmail.com';
    console.log(`\n🔍 Checking Token History for: ${email}\n`);
    
    // Find user
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email));
    
    if (!user) {
      console.log("❌ User not found");
      process.exit(1);
    }
    
    console.log("✅ ACCOUNT FOUND:");
    console.log("=====================================");
    console.log(`Email: ${user.email}`);
    console.log(`User ID: ${user.id}`);
    console.log(`Name: ${user.firstName || 'Not set'} ${user.lastName || ''}`);
    console.log(`Current Tokens: ${user.tokens}`);
    console.log(`AI Club Member: ${user.isAiClubMember ? '✅ YES' : '❌ NO'}`);
    if (user.isAiClubMember && user.aiClubJoinedAt) {
      console.log(`AI Club Joined: ${new Date(user.aiClubJoinedAt).toLocaleDateString()}`);
      console.log(`Monthly Credits Last Allocated: ${user.monthlyCreditsAllocatedAt ? new Date(user.monthlyCreditsAllocatedAt).toLocaleDateString() : 'Never'}`);
    }
    console.log(`Account Created: ${user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Unknown'}`);
    
    // Get ALL token purchases
    console.log("\n💳 COMPLETE TOKEN PURCHASE HISTORY:");
    console.log("=====================================");
    const allPurchases = await db
      .select()
      .from(tokenPurchases)
      .where(eq(tokenPurchases.userId, user.id))
      .orderBy(desc(tokenPurchases.createdAt));
    
    if (allPurchases.length > 0) {
      let totalSpent = 0;
      let totalTokensPurchased = 0;
      
      allPurchases.forEach((p, index) => {
        const tokens = p.tokens || p.tokensAdded || 0;
        const amount = parseFloat(p.amount.toString());
        const source = p.source || 'purchase';
        const isAIClub = source.includes('ai_club') || source.includes('subscription') || amount === 0;
        
        console.log(`${index + 1}. ${isAIClub ? '🎫 AI CLUB' : '💰 PURCHASE'}: ${new Date(p.createdAt).toLocaleDateString()} - ${tokens} tokens - $${amount.toFixed(2)} - ${p.status}`);
        
        if (p.stripePaymentIntentId) {
          console.log(`   Stripe ID: ${p.stripePaymentIntentId}`);
        }
        if (source && source !== 'purchase') {
          console.log(`   Source: ${source}`);
        }
        
        if (p.status === 'completed') {
          totalSpent += amount;
          totalTokensPurchased += tokens;
        }
      });
      
      console.log("\n📊 SUMMARY:");
      console.log(`Total Completed Purchases: ${allPurchases.filter(p => p.status === 'completed').length}`);
      console.log(`Total Tokens Purchased: ${totalTokensPurchased}`);
      console.log(`Total Amount Spent: $${totalSpent.toFixed(2)}`);
    } else {
      console.log("No token purchases found");
    }
    
    // Check analyses count
    const analysesCount = await db
      .select()
      .from(analyses)
      .where(eq(analyses.userId, user.id));
    
    // Check design briefs count
    const briefsCount = await db
      .select()
      .from(designBriefs)
      .where(eq(designBriefs.userId, user.id));
    
    console.log("\n📈 USAGE STATISTICS:");
    console.log("=====================================");
    console.log(`Total Analyses Created: ${analysesCount.length}`);
    console.log(`Total Design Briefs Created: ${briefsCount.length}`);
    console.log(`Estimated Tokens Used: ${analysesCount.length + (briefsCount.length * 10)}`);
    console.log(`Current Token Balance: ${user.tokens}`);
    
    process.exit(0);
  } catch (error) {
    console.error("Error:", error);
    process.exit(1);
  }
}

checkMastroadsTokens();
