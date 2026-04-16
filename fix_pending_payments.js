/**
 * Emergency Script: Fix Pending Payment Issues
 * 
 * This script addresses the critical issue where Stripe webhook delivery failures
 * have left legitimate payments stuck in "pending" status, preventing users from
 * receiving their purchased tokens.
 * 
 * Issue: Multiple users including dius.mrpen@gmail.com have successful Stripe payments
 * that never received webhook delivery, leaving them without their purchased tokens.
 */

import Stripe from 'stripe';
import { neon } from '@neondatabase/serverless';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

const sql = neon(process.env.DATABASE_URL);

async function fixPendingPayments() {
  console.log('🔧 === EMERGENCY PENDING PAYMENT FIX ===');
  console.log('⚠️  Fixing Stripe webhook delivery failures that left payments pending');
  
  try {
    // Get all pending payments from database
    const pendingPayments = await sql`
      SELECT 
        tp.id,
        tp.user_id,
        u.email,
        tp.tokens_added,
        tp.amount,
        tp.status,
        tp.stripe_payment_intent_id,
        tp.created_at
      FROM token_purchases tp
      JOIN users u ON tp.user_id = u.id
      WHERE tp.status = 'pending'
      ORDER BY tp.created_at DESC
    `;

    console.log(`\n📊 Found ${pendingPayments.length} pending payments to verify`);
    
    let fixed = 0;
    let failed = 0;
    let stillPending = 0;

    for (const payment of pendingPayments) {
      console.log(`\n💳 Checking payment ${payment.stripe_payment_intent_id} for ${payment.email}`);
      console.log(`   Amount: $${payment.amount}, Tokens: ${payment.tokens_added}`);
      
      try {
        // Retrieve actual payment status from Stripe
        const paymentIntent = await stripe.paymentIntents.retrieve(payment.stripe_payment_intent_id);
        
        console.log(`   Stripe Status: ${paymentIntent.status}`);
        console.log(`   Amount Received: $${paymentIntent.amount_received / 100}`);
        console.log(`   Amount: $${paymentIntent.amount / 100}`);
        
        // Check if payment actually succeeded
        if (paymentIntent.status === 'succeeded' && paymentIntent.amount_received > 0) {
          console.log(`   ✅ PAYMENT SUCCEEDED - Fixing database and crediting tokens`);
          
          // Update payment status to completed
          await sql`
            UPDATE token_purchases 
            SET status = 'completed', updated_at = NOW()
            WHERE id = ${payment.id}
          `;
          
          // Get current user tokens
          const user = await sql`
            SELECT tokens FROM users WHERE id = ${payment.user_id}
          `;
          
          if (user.length > 0) {
            const currentTokens = user[0].tokens || 0;
            const newTokenCount = currentTokens + payment.tokens_added;
            
            // Credit tokens to user
            await sql`
              UPDATE users 
              SET tokens = ${newTokenCount}, updated_at = NOW()
              WHERE id = ${payment.user_id}
            `;
            
            console.log(`   💰 Credited ${payment.tokens_added} tokens to ${payment.email}`);
            console.log(`   📊 Token balance: ${currentTokens} → ${newTokenCount}`);
            fixed++;
          }
        } else if (paymentIntent.status === 'requires_payment_method' || paymentIntent.status === 'canceled') {
          console.log(`   ❌ Payment failed/canceled - Marking as failed`);
          
          // Update payment status to failed
          await sql`
            UPDATE token_purchases 
            SET status = 'failed', updated_at = NOW()
            WHERE id = ${payment.id}
          `;
          
          failed++;
        } else {
          console.log(`   ⏳ Payment still pending in Stripe - Status: ${paymentIntent.status}`);
          stillPending++;
        }
        
      } catch (stripeError) {
        console.error(`   ❌ Error checking Stripe payment ${payment.stripe_payment_intent_id}:`, stripeError.message);
        failed++;
      }
    }
    
    console.log(`\n🎉 === PAYMENT FIX SUMMARY ===`);
    console.log(`✅ Fixed (credited tokens): ${fixed}`);
    console.log(`❌ Failed/Canceled: ${failed}`);
    console.log(`⏳ Still pending: ${stillPending}`);
    console.log(`📊 Total processed: ${pendingPayments.length}`);
    
    if (fixed > 0) {
      console.log(`\n💰 Successfully resolved ${fixed} payment issues`);
      console.log(`🎁 Total tokens credited to affected users`);
    }
    
  } catch (error) {
    console.error('❌ Emergency payment fix failed:', error);
    throw error;
  }
}

// Run the fix if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  fixPendingPayments()
    .then(() => {
      console.log('\n✅ Emergency payment fix completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n❌ Emergency payment fix failed:', error);
      process.exit(1);
    });
}

export { fixPendingPayments };