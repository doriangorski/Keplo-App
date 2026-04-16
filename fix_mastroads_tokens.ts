import { db } from './server/db.js';
import { users, tokenPurchases } from './shared/schema.js';
import { eq } from 'drizzle-orm';

async function fixMastroadsTokens() {
  try {
    const email = 'mastroadsamz@gmail.com';
    console.log(`\n🔧 Fixing token deduction for: ${email}\n`);
    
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
    console.log(`- Design Brief Created: Aug 11, 10:15 PM`);
    console.log(`- Brief Cost: 10 tokens`);
    
    // Deduct 10 tokens for the design brief
    const newTokenCount = Math.max(0, (user.tokens || 0) - 10);
    
    console.log("\n📝 Deducting 10 tokens for Design Brief #696...");
    
    // Update user tokens
    await db
      .update(users)
      .set({
        tokens: newTokenCount,
        updatedAt: new Date()
      })
      .where(eq(users.id, user.id));
    
    // Create a token deduction record
    await db.insert(tokenPurchases).values({
      userId: user.id,
      tokensAdded: -10,
      tokens: -10,
      amount: 0,
      status: 'completed',
      source: 'design_brief_696_correction',
      createdAt: new Date()
    });
    
    console.log("\n✅ SUCCESS!");
    console.log(`- Previous Token Balance: ${user.tokens}`);
    console.log(`- New Token Balance: ${newTokenCount}`);
    console.log(`- Deduction Applied: 10 tokens for Design Brief #696`);
    console.log("\n📧 User's token balance has been corrected.");
    
    process.exit(0);
  } catch (error) {
    console.error("Error fixing tokens:", error);
    process.exit(1);
  }
}

fixMastroadsTokens();
