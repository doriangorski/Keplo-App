import { db } from './server/db.js';
import { users, tokenPurchases, aiClubMembers } from './shared/schema.js';
import { eq, desc, and, gte } from 'drizzle-orm';

async function checkJosephFisherAccount() {
  try {
    const email = 'jof.inspiratek@gmail.com';
    console.log(`\n🔍 Investigating AI Club Credit Issue for: ${email}\n`);
    
    // Find user
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email));
    
    if (!user) {
      console.log("❌ User not found with email:", email);
      process.exit(1);
    }
    
    console.log("✅ USER ACCOUNT FOUND:");
    console.log("=====================================");
    console.log(`Email: ${user.email}`);
    console.log(`User ID: ${user.id}`);
    console.log(`Name: ${user.firstName || 'Not set'} ${user.lastName || ''}`);
    console.log(`Current Tokens: ${user.tokens}`);
    console.log(`AI Club Member: ${user.isAiClubMember ? '✅ YES' : '❌ NO'}`);
    console.log(`Account Created: ${user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Unknown'}`);
    console.log(`Last Updated: ${user.updatedAt ? new Date(user.updatedAt).toLocaleDateString() : 'Unknown'}`);
    
    // Check AI Club membership details
    console.log("\n🎫 AI CLUB MEMBERSHIP STATUS:");
    console.log("=====================================");
    const [aiClubMember] = await db
      .select()
      .from(aiClubMembers)
      .where(eq(aiClubMembers.userId, user.id));
    
    if (aiClubMember) {
      console.log(`Membership Status: ${aiClubMember.status}`);
      console.log(`Stripe Subscription ID: ${aiClubMember.stripeSubscriptionId}`);
      console.log(`Membership Started: ${aiClubMember.startDate ? new Date(aiClubMember.startDate).toLocaleDateString() : 'Unknown'}`);
      console.log(`Current Period Start: ${aiClubMember.currentPeriodStart ? new Date(aiClubMember.currentPeriodStart).toLocaleDateString() : 'Unknown'}`);
      console.log(`Current Period End: ${aiClubMember.currentPeriodEnd ? new Date(aiClubMember.currentPeriodEnd).toLocaleDateString() : 'Unknown'}`);
      console.log(`Tokens This Month: ${aiClubMember.tokensThisMonth || 0}`);
      console.log(`Last Token Refresh: ${aiClubMember.lastTokenRefresh ? new Date(aiClubMember.lastTokenRefresh).toLocaleDateString() : 'Never'}`);
      
      // Check if subscription should have renewed
      if (aiClubMember.currentPeriodEnd) {
        const periodEnd = new Date(aiClubMember.currentPeriodEnd);
        const now = new Date();
        if (now > periodEnd) {
          console.log("\n⚠️ ISSUE DETECTED: Subscription period has ended but not renewed!");
          console.log(`Period ended: ${periodEnd.toLocaleDateString()}`);
          console.log(`Current date: ${now.toLocaleDateString()}`);
          console.log(`Days overdue: ${Math.floor((now - periodEnd) / (1000 * 60 * 60 * 24))}`);
        } else {
          console.log("\n✅ Subscription period is still active");
          console.log(`Days remaining: ${Math.floor((periodEnd - now) / (1000 * 60 * 60 * 24))}`);
        }
      }
    } else {
      console.log("❌ No AI Club membership record found!");
    }
    
    // Check recent token purchases/additions
    console.log("\n💳 RECENT TOKEN ACTIVITY (Last 30 days):");
    console.log("=====================================");
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const recentPurchases = await db
      .select()
      .from(tokenPurchases)
      .where(
        and(
          eq(tokenPurchases.userId, user.id),
          gte(tokenPurchases.createdAt, thirtyDaysAgo)
        )
      )
      .orderBy(desc(tokenPurchases.createdAt))
      .limit(10);
    
    if (recentPurchases.length > 0) {
      recentPurchases.forEach(p => {
        const source = p.source || 'unknown';
        const isAIClub = source.includes('ai_club') || source.includes('subscription');
        console.log(`${isAIClub ? '🎫' : '💰'} ${new Date(p.createdAt).toLocaleDateString()} - ${p.tokens} tokens ($${p.amount}) - ${p.status} - Source: ${source}`);
        if (p.stripePaymentIntentId) {
          console.log(`   Stripe Payment: ${p.stripePaymentIntentId}`);
        }
      });
    } else {
      console.log("No token activity in the last 30 days");
    }
    
    // Summary and recommendation
    console.log("\n📊 SUMMARY & RECOMMENDATION:");
    console.log("=====================================");
    if (user.isAiClubMember && aiClubMember) {
      if (aiClubMember.status === 'active') {
        const lastRefresh = aiClubMember.lastTokenRefresh ? new Date(aiClubMember.lastTokenRefresh) : null;
        const currentPeriodStart = aiClubMember.currentPeriodStart ? new Date(aiClubMember.currentPeriodStart) : null;
        
        if (lastRefresh && currentPeriodStart && lastRefresh < currentPeriodStart) {
          console.log("🚨 CRITICAL: Token refresh is overdue!");
          console.log("The subscription renewed but tokens were not added.");
          console.log("ACTION NEEDED: Manually trigger token refresh or fix webhook.");
        } else if (!lastRefresh) {
          console.log("🚨 CRITICAL: No token refresh recorded!");
          console.log("ACTION NEEDED: Check webhook configuration and manually add tokens.");
        } else {
          console.log("✅ Membership is active and tokens should be refreshed.");
        }
      } else {
        console.log(`⚠️ Membership status is: ${aiClubMember.status}`);
        console.log("ACTION NEEDED: Check Stripe subscription status.");
      }
    } else {
      console.log("❌ User is not an active AI Club member.");
      console.log("ACTION NEEDED: Verify subscription in Stripe.");
    }
    
    process.exit(0);
  } catch (error) {
    console.error("Error:", error);
    process.exit(1);
  }
}

checkJosephFisherAccount();
