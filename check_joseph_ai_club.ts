import { db } from './server/db.js';
import { users, tokenPurchases } from './shared/schema.js';
import { eq, desc, and, gte } from 'drizzle-orm';

async function checkJosephAIClub() {
  try {
    const email = 'jof.inspiratek@gmail.com';
    console.log(`\n🔍 Checking AI Club Token Replenishment for: ${email}\n`);
    
    // Find user
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email));
    
    if (!user) {
      console.log("❌ User not found");
      process.exit(1);
    }
    
    console.log("✅ USER ACCOUNT FOUND:");
    console.log("=====================================");
    console.log(`Email: ${user.email}`);
    console.log(`User ID: ${user.id}`);
    console.log(`Current Tokens: ${user.tokens}`);
    console.log(`AI Club Member: ${user.isAiClubMember ? '✅ YES' : '❌ NO'}`);
    console.log(`AI Club Verified: ${user.aiClubVerified ? 'Yes' : 'No'}`);
    console.log(`AI Club Joined: ${user.aiClubJoinedAt ? new Date(user.aiClubJoinedAt).toLocaleDateString() : 'Not set'}`);
    console.log(`Monthly Credits Last Allocated: ${user.monthlyCreditsAllocatedAt ? new Date(user.monthlyCreditsAllocatedAt).toLocaleDateString() : 'Never'}`);
    console.log(`Account Created: ${user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Unknown'}`);
    
    // Calculate expected renewal date
    if (user.aiClubJoinedAt) {
      const joinDate = new Date(user.aiClubJoinedAt);
      const today = new Date();
      console.log("\n📅 RENEWAL CALCULATION:");
      console.log(`Joined AI Club: ${joinDate.toLocaleDateString()}`);
      console.log(`Today: ${today.toLocaleDateString()}`);
      
      // Calculate next renewal date (monthly on same day)
      const nextRenewal = new Date(joinDate);
      nextRenewal.setMonth(nextRenewal.getMonth() + 1);
      console.log(`Expected First Renewal: ${nextRenewal.toLocaleDateString()} (August 10th)`);
      
      if (today >= nextRenewal) {
        console.log("🚨 RENEWAL OVERDUE! Tokens should have been added.");
        const daysOverdue = Math.floor((today - nextRenewal) / (1000 * 60 * 60 * 24));
        console.log(`Days overdue: ${daysOverdue}`);
      }
    }
    
    // Check recent token activity
    console.log("\n💳 TOKEN PURCHASE HISTORY (Last 60 days):");
    console.log("=====================================");
    const sixtyDaysAgo = new Date();
    sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);
    
    const recentPurchases = await db
      .select()
      .from(tokenPurchases)
      .where(
        and(
          eq(tokenPurchases.userId, user.id),
          gte(tokenPurchases.createdAt, sixtyDaysAgo)
        )
      )
      .orderBy(desc(tokenPurchases.createdAt));
    
    if (recentPurchases.length > 0) {
      recentPurchases.forEach(p => {
        const isAIClub = p.source?.includes('ai_club') || p.source?.includes('subscription');
        console.log(`${isAIClub ? '🎫 AI CLUB' : '💰 PURCHASE'}: ${new Date(p.createdAt).toLocaleDateString()} - ${p.tokens || p.tokensAdded} tokens - $${p.amount} - ${p.status}`);
      });
    } else {
      console.log("No token activity found in last 60 days");
    }
    
    console.log("\n📊 DIAGNOSIS:");
    console.log("=====================================");
    if (user.isAiClubMember) {
      const lastAllocation = user.monthlyCreditsAllocatedAt ? new Date(user.monthlyCreditsAllocatedAt) : null;
      const joinDate = user.aiClubJoinedAt ? new Date(user.aiClubJoinedAt) : null;
      
      if (!lastAllocation || !joinDate) {
        console.log("🚨 CRITICAL: Missing allocation tracking data!");
        console.log("ACTION: Manually add 100 tokens and update monthlyCreditsAllocatedAt");
      } else {
        const daysSinceJoin = Math.floor((new Date() - joinDate) / (1000 * 60 * 60 * 24));
        const daysSinceLastAllocation = Math.floor((new Date() - lastAllocation) / (1000 * 60 * 60 * 24));
        
        console.log(`Days since joining: ${daysSinceJoin}`);
        console.log(`Days since last allocation: ${daysSinceLastAllocation}`);
        
        if (daysSinceJoin >= 30 && daysSinceLastAllocation >= 30) {
          console.log("🚨 TOKENS OVERDUE: Should have received 100 tokens!");
          console.log("The monthly renewal process failed to trigger.");
        }
      }
    } else {
      console.log("❌ User is not marked as AI Club member!");
    }
    
    console.log("\n💡 RECOMMENDED FIX:");
    console.log("1. Manually add 100 tokens to the account");
    console.log("2. Update monthlyCreditsAllocatedAt to today");
    console.log("3. Check webhook/cron job for monthly renewals");
    
    process.exit(0);
  } catch (error) {
    console.error("Error:", error);
    process.exit(1);
  }
}

checkJosephAIClub();
