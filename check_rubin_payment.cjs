const { drizzle } = require('drizzle-orm/neon-serverless');
const { Pool } = require('@neondatabase/serverless');
const { users, tokenPurchases } = require('./shared/schema');
const { eq, desc, and } = require('drizzle-orm');

require('dotenv').config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool);

async function checkUserPayments() {
  console.log('====================================');
  console.log('Investigating payment for: rubin@cartalyst.in');
  console.log('====================================\n');
  
  try {
    // First find the user
    const user = await db.select().from(users).where(eq(users.email, 'rubin@cartalyst.in')).limit(1);
    
    if (!user || user.length === 0) {
      console.log('❌ User not found with email: rubin@cartalyst.in');
      return;
    }
    
    const userRecord = user[0];
    console.log('✅ User found:');
    console.log('   ID:', userRecord.id);
    console.log('   Name:', userRecord.name);
    console.log('   Email:', userRecord.email);
    console.log('   Current Tokens:', userRecord.tokens);
    console.log('   AI Club Member:', userRecord.isAiClubMember ? 'Yes' : 'No');
    console.log('\n');
    
    // Check ALL recent token purchases (including yesterday and today)
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 2); // Look back 2 days to be sure
    
    console.log('📊 Checking recent purchases (last 2 days):');
    console.log('   Looking from:', yesterday.toISOString());
    console.log('\n');
    
    const recentPurchases = await db.select()
      .from(tokenPurchases)
      .where(eq(tokenPurchases.userId, userRecord.id))
      .orderBy(desc(tokenPurchases.createdAt))
      .limit(20);
    
    if (recentPurchases.length === 0) {
      console.log('⚠️ No token purchases found for this user');
    } else {
      console.log(`Found ${recentPurchases.length} total purchases. Recent ones:`);
      console.log('-------------------------------------------');
      
      recentPurchases.forEach((purchase, index) => {
        const date = new Date(purchase.createdAt);
        const isRecent = date >= yesterday;
        
        console.log(`\n${index + 1}. Purchase #${purchase.id} ${isRecent ? '🔴 RECENT' : ''}`);
        console.log('   Date:', date.toLocaleString());
        console.log('   Tokens:', purchase.tokens);
        console.log('   Amount: $', purchase.amount);
        console.log('   Status:', purchase.status || 'unknown');
        console.log('   Stripe Payment ID:', purchase.stripePaymentIntentId || 'none');
        
        if (purchase.status === 'pending') {
          console.log('   ⚠️ WARNING: This payment is still pending!');
        }
      });
    }
    
    // Check specifically for pending payments
    console.log('\n\n🔍 Checking for PENDING payments:');
    const pendingPayments = await db.select()
      .from(tokenPurchases)
      .where(and(
        eq(tokenPurchases.userId, userRecord.id),
        eq(tokenPurchases.status, 'pending')
      ));
    
    if (pendingPayments.length > 0) {
      console.log(`\n⚠️ FOUND ${pendingPayments.length} PENDING PAYMENT(S):`);
      pendingPayments.forEach(payment => {
        console.log('\n   Payment ID:', payment.id);
        console.log('   Tokens:', payment.tokens);
        console.log('   Amount: $', payment.amount);
        console.log('   Created:', new Date(payment.createdAt).toLocaleString());
        console.log('   Stripe ID:', payment.stripePaymentIntentId);
        console.log('\n   This payment needs to be resolved!');
      });
    } else {
      console.log('   No pending payments found.');
    }
    
  } catch (error) {
    console.error('Error checking payments:', error);
  } finally {
    await pool.end();
  }
}

checkUserPayments();