import { db } from './server/db.js';
import { users, analyses, designBriefs } from './shared/schema.js';
import { eq, desc } from 'drizzle-orm';

async function checkUserAccess() {
  try {
    const email = 'bcasalribas@gmail.com';
    console.log(`\n🔍 Checking data access for: ${email}\n`);
    
    // Find user
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email));
    
    if (!user) {
      console.log("❌ User not found");
      process.exit(1);
    }
    
    console.log(`✅ User found: ${user.id}`);
    console.log(`   Replit Sub ID: ${user.replitUserId || 'None'}`);
    console.log(`   Email: ${user.email}`);
    console.log(`   Tokens: ${user.tokens}`);
    
    // Get user's analyses
    console.log("\n📊 ANALYSES:");
    const userAnalyses = await db
      .select()
      .from(analyses)
      .where(eq(analyses.userId, user.id))
      .orderBy(desc(analyses.createdAt))
      .limit(10);
    
    if (userAnalyses.length > 0) {
      userAnalyses.forEach(a => {
        console.log(`   - Analysis #${a.id}: ${a.productTitle || 'Untitled'}`);
        console.log(`     ASIN: ${a.asin}, Status: ${a.status}`);
        console.log(`     Created: ${new Date(a.createdAt).toLocaleDateString()}`);
      });
    } else {
      console.log("   No analyses found");
    }
    
    // Get user's design briefs
    console.log("\n🎨 DESIGN BRIEFS:");
    const userBriefs = await db
      .select()
      .from(designBriefs)
      .where(eq(designBriefs.userId, user.id))
      .orderBy(desc(designBriefs.createdAt))
      .limit(10);
    
    if (userBriefs.length > 0) {
      userBriefs.forEach(b => {
        console.log(`   - Brief #${b.id}: ${b.productTitle || 'Untitled'}`);
        console.log(`     Analysis ID: ${b.analysisId}`);
        console.log(`     Created: ${new Date(b.createdAt).toLocaleDateString()}`);
      });
    } else {
      console.log("   No briefs found");
    }
    
    // Check if user has multiple accounts
    console.log("\n🔐 AUTHENTICATION CHECK:");
    
    // Check for duplicate accounts with same email
    const duplicateAccounts = await db
      .select()
      .from(users)
      .where(eq(users.email, email));
    
    if (duplicateAccounts.length > 1) {
      console.log(`   ⚠️ WARNING: ${duplicateAccounts.length} accounts found with same email!`);
      duplicateAccounts.forEach(acc => {
        console.log(`      - User ID: ${acc.id}, Replit Sub: ${acc.replitUserId || 'None'}`);
      });
    }
    
    // Check for accounts with Replit auth
    if (user.replitUserId) {
      const replitAccounts = await db
        .select()
        .from(users)
        .where(eq(users.replitUserId, user.replitUserId));
      
      if (replitAccounts.length > 1) {
        console.log(`   ⚠️ Multiple accounts with same Replit ID:`);
        replitAccounts.forEach(acc => {
          console.log(`      - Email: ${acc.email}, User ID: ${acc.id}`);
        });
      }
    }
    
    console.log("\n📌 SUMMARY:");
    console.log(`   Total Analyses: ${userAnalyses.length}`);
    console.log(`   Total Design Briefs: ${userBriefs.length}`);
    console.log(`   Auth Type: ${user.replitUserId ? 'Replit Auth' : 'Email-based'}`);
    
    if (userAnalyses.length > 0 || userBriefs.length > 0) {
      console.log(`\n✅ Data exists but user can't see it - likely an authentication/session issue`);
      console.log(`\n💡 SOLUTION: User should:`);
      console.log(`   1. Log out completely`);
      console.log(`   2. Clear browser cookies/cache`);
      console.log(`   3. Log in again with: ${email}`);
    }
    
    process.exit(0);
  } catch (error) {
    console.error("Error:", error);
    process.exit(1);
  }
}

checkUserAccess();
