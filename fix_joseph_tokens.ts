import { db } from './server/db.js';
import { users, tokenPurchases } from './shared/schema.js';
import { eq } from 'drizzle-orm';

async function fixJosephTokens() {
  try {
    const email = 'jof.inspiratek@gmail.com';
    console.log(`\n🔧 Fixing AI Club tokens for: ${email}\n`);
    
    // Find user
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email));
    
    if (!user) {
      console.log("❌ User not found");
      process.exit(1);
    }
    
    console.log("Current Status:");
    console.log(`- User ID: ${user.id}`);
    console.log(`- Current Tokens: ${user.tokens}`);
    console.log(`- AI Club Member: ${user.isAiClubMember}`);
    
    // Add 100 AI Club tokens
    const newTokenCount = (user.tokens || 0) + 100;
    
    console.log("\n🎁 Adding 100 AI Club monthly tokens...");
    
    // Update user tokens and mark allocation date
    await db
      .update(users)
      .set({
        tokens: newTokenCount,
        monthlyCreditsAllocatedAt: new Date(), // Mark that August allocation was given
        updatedAt: new Date()
      })
      .where(eq(users.id, user.id));
    
    // Create a token purchase record for tracking
    await db.insert(tokenPurchases).values({
      userId: user.id,
      tokensAdded: 100,
      tokens: 100,
      amount: 0, // Free AI Club tokens
      status: 'completed',
      source: 'ai_club_monthly_august_2025',
      createdAt: new Date()
    });
    
    console.log("✅ SUCCESS!");
    console.log(`- New Token Balance: ${newTokenCount}`);
    console.log(`- Monthly allocation marked: ${new Date().toLocaleDateString()}`);
    console.log("\n📧 Customer can now use their 100 AI Club tokens!");
    console.log("Next renewal will be September 10th, 2025");
    
    process.exit(0);
  } catch (error) {
    console.error("Error fixing tokens:", error);
    process.exit(1);
  }
}

fixJosephTokens();
