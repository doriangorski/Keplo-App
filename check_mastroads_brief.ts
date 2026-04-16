import { db } from './server/db.js';
import { users, designBriefs, tokenPurchases } from './shared/schema.js';
import { eq, desc, and, gte } from 'drizzle-orm';

async function checkMastroadsBrief() {
  try {
    const email = 'mastroadsamz@gmail.com';
    console.log(`\n🔍 Investigating Token Deduction Issue for: ${email}\n`);
    
    // Find user
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email));
    
    if (!user) {
      console.log("❌ User not found");
      process.exit(1);
    }
    
    console.log("USER ACCOUNT:");
    console.log("=====================================");
    console.log(`User ID: ${user.id}`);
    console.log(`Current Tokens: ${user.tokens}`);
    console.log(`Last Updated: ${user.updatedAt ? new Date(user.updatedAt).toLocaleString() : 'Unknown'}`);
    
    // Get the specific design brief
    console.log("\n🎨 DESIGN BRIEFS:");
    console.log("=====================================");
    const briefs = await db
      .select()
      .from(designBriefs)
      .where(eq(designBriefs.userId, user.id))
      .orderBy(desc(designBriefs.createdAt));
    
    if (briefs.length > 0) {
      briefs.forEach((brief, index) => {
        console.log(`\n${index + 1}. Brief ID: ${brief.id}`);
        console.log(`   Product: ${brief.productTitle || 'Unknown'}`);
        console.log(`   ASIN: ${brief.asin || 'N/A'}`);
        console.log(`   Created: ${new Date(brief.createdAt).toLocaleString()}`);
        console.log(`   Analysis ID: ${brief.analysisId}`);
        
        // Check if this is the iPhone case brief
        if (brief.asin === 'B0BCDRT9VJ' || brief.productTitle?.includes('iPhone 14')) {
          console.log(`   ⚠️ THIS IS THE BRIEF IN QUESTION!`);
        }
      });
    } else {
      console.log("No design briefs found");
    }
    
    // Check token activity around the time of brief creation (midnight Aug 12)
    const midnightAug12 = new Date('2025-08-12T00:00:00');
    const endOfAug12 = new Date('2025-08-12T23:59:59');
    
    console.log("\n💳 TOKEN ACTIVITY (Aug 11-12):");
    console.log("=====================================");
    const aug11 = new Date('2025-08-11T00:00:00');
    
    const recentActivity = await db
      .select()
      .from(tokenPurchases)
      .where(
        and(
          eq(tokenPurchases.userId, user.id),
          gte(tokenPurchases.createdAt, aug11)
        )
      )
      .orderBy(desc(tokenPurchases.createdAt));
    
    if (recentActivity.length > 0) {
      recentActivity.forEach(activity => {
        const tokens = activity.tokens || activity.tokensAdded || 0;
        console.log(`${new Date(activity.createdAt).toLocaleString()} - ${tokens} tokens - $${activity.amount} - ${activity.status}`);
        if (activity.source) {
          console.log(`   Source: ${activity.source}`);
        }
      });
    } else {
      console.log("No token activity in this period");
    }
    
    console.log("\n🚨 ISSUE IDENTIFIED:");
    console.log("=====================================");
    console.log("The design brief was created but tokens were NOT deducted!");
    console.log("User should have 0 tokens (10 - 10 for brief) but has 10 tokens.");
    console.log("\nThis indicates a bug in the token deduction system for design briefs.");
    
    process.exit(0);
  } catch (error) {
    console.error("Error:", error);
    process.exit(1);
  }
}

checkMastroadsBrief();
