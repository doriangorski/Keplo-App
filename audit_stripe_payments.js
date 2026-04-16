/**
 * CRITICAL STRIPE PAYMENT AUDIT SCRIPT
 * This script audits all token purchases to identify incorrectly credited failed payments
 */

import { neon } from '@neondatabase/serverless';
import Stripe from 'stripe';

if (!process.env.DATABASE_URL) {
  console.error('❌ DATABASE_URL environment variable is required');
  process.exit(1);
}

if (!process.env.STRIPE_SECRET_KEY) {
  console.error('❌ STRIPE_SECRET_KEY environment variable is required');
  process.exit(1);
}

const sql = neon(process.env.DATABASE_URL);
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

async function auditStripePayments() {
  console.log('🔍 CRITICAL STRIPE PAYMENT AUDIT STARTING...');
  console.log('===============================================');
  
  try {
    // Get all token purchases marked as completed with Stripe payment intent IDs
    const completedPurchases = await sql`
      SELECT 
        tp.id,
        tp.user_id,
        u.email,
        tp.stripe_payment_intent_id,
        tp.amount,
        tp.tokens_added,
        tp.status,
        tp.created_at,
        u.tokens as current_user_tokens
      FROM token_purchases tp
      JOIN users u ON tp.user_id = u.id
      WHERE tp.status = 'completed'
        AND tp.stripe_payment_intent_id IS NOT NULL
      ORDER BY tp.created_at DESC;
    `;

    console.log(`📊 Found ${completedPurchases.length} completed purchases to audit`);
    
    let failedPaymentsCount = 0;
    let totalTokensIncorrectlyCredited = 0;
    const problematicPayments = [];

    for (const purchase of completedPurchases) {
      try {
        console.log(`\n🔍 Checking payment: ${purchase.stripe_payment_intent_id}`);
        
        // Get the actual payment intent from Stripe
        const paymentIntent = await stripe.paymentIntents.retrieve(purchase.stripe_payment_intent_id);
        
        console.log(`  Status: ${paymentIntent.status}`);
        console.log(`  Amount Received: ${paymentIntent.amount_received}`);
        console.log(`  Expected Amount: ${paymentIntent.amount}`);
        
        // Check if payment actually failed
        const isPaymentFailed = paymentIntent.status !== 'succeeded' || paymentIntent.amount_received === 0;
        
        if (isPaymentFailed) {
          failedPaymentsCount++;
          totalTokensIncorrectlyCredited += purchase.tokens_added;
          
          console.log(`  ❌ FAILED PAYMENT INCORRECTLY CREDITED!`);
          console.log(`  User: ${purchase.email}`);
          console.log(`  Tokens incorrectly credited: ${purchase.tokens_added}`);
          console.log(`  Amount: $${purchase.amount}`);
          
          problematicPayments.push({
            purchaseId: purchase.id,
            userId: purchase.user_id,
            email: purchase.email,
            paymentIntentId: purchase.stripe_payment_intent_id,
            amount: purchase.amount,
            tokensAdded: purchase.tokens_added,
            actualStatus: paymentIntent.status,
            amountReceived: paymentIntent.amount_received
          });
        } else {
          console.log(`  ✅ Payment verified as successful`);
        }
        
        // Rate limit: Wait 100ms between API calls
        await new Promise(resolve => setTimeout(resolve, 100));
        
      } catch (stripeError) {
        console.log(`  ⚠️ Error checking Stripe payment: ${stripeError.message}`);
      }
    }

    console.log('\n===============================================');
    console.log('🔍 AUDIT SUMMARY');
    console.log('===============================================');
    console.log(`Total purchases audited: ${completedPurchases.length}`);
    console.log(`Failed payments incorrectly credited: ${failedPaymentsCount}`);
    console.log(`Total tokens incorrectly given away: ${totalTokensIncorrectlyCredited}`);
    console.log(`Estimated revenue loss: $${problematicPayments.reduce((sum, p) => sum + parseFloat(p.amount), 0).toFixed(2)}`);

    if (problematicPayments.length > 0) {
      console.log('\n❌ PROBLEMATIC PAYMENTS:');
      problematicPayments.forEach((payment, index) => {
        console.log(`${index + 1}. ${payment.email} - ${payment.paymentIntentId}`);
        console.log(`   Status: ${payment.actualStatus} | Amount Received: ${payment.amountReceived}`);
        console.log(`   Tokens to revoke: ${payment.tokensAdded} | Amount: $${payment.amount}`);
      });

      console.log('\n🔧 RECOMMENDED ACTIONS:');
      console.log('1. Immediately revoke incorrectly credited tokens');
      console.log('2. Mark payments as "failed" in database');
      console.log('3. Send apology emails to affected users');
      console.log('4. Fix Stripe webhook validation (already implemented)');
      console.log('5. Monitor future payments closely');
    } else {
      console.log('\n✅ No failed payments found incorrectly credited as completed!');
    }

  } catch (error) {
    console.error('❌ Audit failed:', error);
  }
}

// Run the audit
auditStripePayments().catch(console.error);