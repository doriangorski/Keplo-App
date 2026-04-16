// Recovery script for stuck Stripe payments
// This script checks all pending payments against Stripe and completes successful ones

const Stripe = require('stripe');
const { storage } = require('./server/storage');

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: '2025-06-30.basil' });

async function recoverStuckPayments() {
  console.log('🔍 === PAYMENT RECOVERY SCRIPT STARTED ===');
  console.log('Timestamp:', new Date().toISOString());
  
  try {
    // Get all pending token purchases
    const pendingPurchases = await storage.getPendingTokenPurchases();
    console.log(`\n📋 Found ${pendingPurchases.length} pending purchases to check\n`);
    
    let recovered = 0;
    let failed = 0;
    let skipped = 0;
    
    for (const purchase of pendingPurchases) {
      console.log(`\n🔎 Checking purchase #${purchase.id}:`);
      console.log(`   User ID: ${purchase.userId}`);
      console.log(`   Amount: $${purchase.amount}`);
      console.log(`   Tokens: ${purchase.tokensAdded}`);
      console.log(`   Created: ${purchase.createdAt}`);
      
      // Check if we have a Stripe session ID
      if (purchase.stripeSessionId) {
        console.log(`   Stripe Session: ${purchase.stripeSessionId}`);
        
        try {
          // Retrieve the checkout session from Stripe
          const session = await stripe.checkout.sessions.retrieve(purchase.stripeSessionId);
          
          console.log(`   ✅ Session status: ${session.status}`);
          console.log(`   💰 Payment status: ${session.payment_status}`);
          
          if (session.payment_status === 'paid' && session.status === 'complete') {
            // Payment was successful - credit the tokens
            console.log(`   ✅ PAYMENT CONFIRMED - Crediting ${purchase.tokensAdded} tokens`);
            
            // Update purchase status
            await storage.updateTokenPurchaseStatus(purchase.id, 'completed');
            
            // Credit tokens to user
            const user = await storage.getUser(purchase.userId);
            if (user) {
              const newTokenCount = (user.tokens || 0) + purchase.tokensAdded;
              await storage.updateUserTokens(purchase.userId, newTokenCount);
              console.log(`   ✅ Credited ${purchase.tokensAdded} tokens to ${user.email}`);
              console.log(`   📊 New balance: ${newTokenCount} tokens`);
              recovered++;
            }
          } else if (session.payment_status === 'unpaid' || session.status === 'expired') {
            // Payment failed or expired
            console.log(`   ❌ Payment failed/expired - marking as abandoned`);
            await storage.updateTokenPurchaseStatus(purchase.id, 'abandoned');
            failed++;
          } else {
            console.log(`   ⏸️ Session in progress - skipping`);
            skipped++;
          }
        } catch (error) {
          console.error(`   ❌ Error checking Stripe session:`, error.message);
          skipped++;
        }
      } else if (purchase.stripePaymentIntentId) {
        console.log(`   Payment Intent: ${purchase.stripePaymentIntentId}`);
        
        try {
          // Retrieve the payment intent from Stripe
          const paymentIntent = await stripe.paymentIntents.retrieve(purchase.stripePaymentIntentId);
          
          console.log(`   💰 Payment status: ${paymentIntent.status}`);
          
          if (paymentIntent.status === 'succeeded') {
            // Payment was successful - credit the tokens
            console.log(`   ✅ PAYMENT CONFIRMED - Crediting ${purchase.tokensAdded} tokens`);
            
            // Update purchase status
            await storage.updateTokenPurchaseStatus(purchase.id, 'completed');
            
            // Credit tokens to user
            const user = await storage.getUser(purchase.userId);
            if (user) {
              const newTokenCount = (user.tokens || 0) + purchase.tokensAdded;
              await storage.updateUserTokens(purchase.userId, newTokenCount);
              console.log(`   ✅ Credited ${purchase.tokensAdded} tokens to ${user.email}`);
              console.log(`   📊 New balance: ${newTokenCount} tokens`);
              recovered++;
            }
          } else if (paymentIntent.status === 'canceled' || paymentIntent.status === 'failed') {
            // Payment failed
            console.log(`   ❌ Payment failed - marking as failed`);
            await storage.updateTokenPurchaseStatus(purchase.id, 'failed');
            failed++;
          } else {
            console.log(`   ⏸️ Payment in progress - skipping`);
            skipped++;
          }
        } catch (error) {
          console.error(`   ❌ Error checking payment intent:`, error.message);
          skipped++;
        }
      } else {
        console.log(`   ⚠️ No Stripe reference - marking as abandoned`);
        await storage.updateTokenPurchaseStatus(purchase.id, 'abandoned');
        failed++;
      }
    }
    
    console.log('\n=== RECOVERY COMPLETE ===');
    console.log(`✅ Recovered: ${recovered} payments`);
    console.log(`❌ Failed/Abandoned: ${failed} payments`);
    console.log(`⏸️ Skipped: ${skipped} payments`);
    console.log(`📊 Total processed: ${pendingPurchases.length} payments`);
    
  } catch (error) {
    console.error('❌ Recovery script failed:', error);
  }
  
  process.exit(0);
}

// Run the recovery
recoverStuckPayments();