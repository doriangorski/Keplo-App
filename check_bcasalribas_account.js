const { db } = require('./server/db');
const { users } = require('./shared/schema');
const { eq } = require('drizzle-orm');

async function checkAccount() {
  try {
    console.log("Checking account: bcasalribas@gmail.com");
    
    // Find user by email
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, 'bcasalribas@gmail.com'));
    
    if (user) {
      console.log("\n✅ Account found!");
      console.log("=====================================");
      console.log(`Email: ${user.email}`);
      console.log(`User ID: ${user.id}`);
      console.log(`Name: ${user.firstName || 'Not set'} ${user.lastName || ''}`);
      console.log(`Tokens: ${user.tokens}`);
      console.log(`AI Club Member: ${user.isAiClubMember ? 'Yes' : 'No'}`);
      console.log(`Account Created: ${user.createdAt || 'Unknown'}`);
      console.log(`Last Updated: ${user.updatedAt || 'Unknown'}`);
      
      // Check for recent analyses
      const { analyses } = require('./shared/schema');
      const analysesCount = await db
        .select()
        .from(analyses)
        .where(eq(analyses.userId, user.id));
      
      console.log(`Total Analyses: ${analysesCount.length}`);
      
      // Check for design briefs
      const { designBriefs } = require('./shared/schema');
      const briefsCount = await db
        .select()
        .from(designBriefs)
        .where(eq(designBriefs.userId, user.id));
      
      console.log(`Total Design Briefs: ${briefsCount.length}`);
      
      // Check for recent token purchases
      const { tokenPurchases } = require('./shared/schema');
      const { desc } = require('drizzle-orm');
      const purchases = await db
        .select()
        .from(tokenPurchases)
        .where(eq(tokenPurchases.userId, user.id))
        .orderBy(desc(tokenPurchases.createdAt))
        .limit(5);
      
      if (purchases.length > 0) {
        console.log("\nRecent Token Purchases:");
        purchases.forEach(p => {
          console.log(`  - ${p.tokens} tokens for $${p.amount} on ${new Date(p.createdAt).toLocaleDateString()} (${p.status})`);
        });
      }
      
      console.log("=====================================");
      console.log("Account Status: ACTIVE ✅");
      
    } else {
      console.log("\n❌ No account found with email: bcasalribas@gmail.com");
    }
    
    process.exit(0);
  } catch (error) {
    console.error("Error checking account:", error);
    process.exit(1);
  }
}

checkAccount();
