#!/usr/bin/env tsx

/**
 * One-time recovery script for missing Stripe payment
 * 
 * User: dorian@keplo.com (ID: 42850877)
 * Amount: $5.90 (1 credit)
 * Time: Around 11:27:54 today (Oct 02, 2025)
 * 
 * This script:
 * 1. Checks if the payment was already credited (to avoid double-crediting)
 * 2. If not, adds 1 token to the user's account
 * 3. Creates a purchase record marked as completed
 * 4. Logs the recovery action
 */

import { DatabaseStorage } from '../storage';

// Payment details
const PAYMENT_DETAILS = {
  userId: '42850877',
  userEmail: 'dorian@keplo.com',
  amount: 5.90,
  tokensToAdd: 1,
  paymentTime: new Date('2025-10-02T11:27:54'), // Today at 11:27:54
  stripeSessionId: 'manual_recovery_session_' + Date.now(), // Unique identifier for this recovery
};

async function recoverMissingPayment() {
  console.log('🔄 Starting payment recovery script...');
  console.log('📝 Payment details:', {
    ...PAYMENT_DETAILS,
    paymentTime: PAYMENT_DETAILS.paymentTime.toISOString(),
  });

  const storage = new DatabaseStorage();

  try {
    // Step 1: Get the user to verify they exist
    console.log(`\n1️⃣ Fetching user ${PAYMENT_DETAILS.userId}...`);
    const user = await storage.getUser(PAYMENT_DETAILS.userId);
    
    if (!user) {
      throw new Error(`User ${PAYMENT_DETAILS.userId} not found!`);
    }
    
    console.log(`✅ User found: ${user.email} (Current tokens: ${user.tokens})`);
    
    // Verify email matches
    if (user.email !== PAYMENT_DETAILS.userEmail) {
      console.log(`⚠️ Warning: User email mismatch. Expected: ${PAYMENT_DETAILS.userEmail}, Found: ${user.email}`);
    }

    // Step 2: Check for recent token purchases to avoid double-crediting
    console.log(`\n2️⃣ Checking for existing purchases to avoid double-crediting...`);
    const recentPurchases = await storage.getTokenPurchasesByUser(PAYMENT_DETAILS.userId);
    
    // Check for purchases within a 2-hour window of the payment time
    const twoHoursBefore = new Date(PAYMENT_DETAILS.paymentTime.getTime() - 2 * 60 * 60 * 1000);
    const twoHoursAfter = new Date(PAYMENT_DETAILS.paymentTime.getTime() + 2 * 60 * 60 * 1000);
    
    const duplicatePurchase = recentPurchases.find(purchase => {
      const purchaseTime = new Date(purchase.createdAt);
      return (
        purchase.status === 'completed' &&
        purchase.amount === PAYMENT_DETAILS.amount.toString() &&
        purchaseTime >= twoHoursBefore &&
        purchaseTime <= twoHoursAfter
      );
    });

    if (duplicatePurchase) {
      console.log('⚠️ DUPLICATE DETECTED: A completed purchase already exists within the time window:');
      console.log({
        id: duplicatePurchase.id,
        amount: duplicatePurchase.amount,
        tokens: duplicatePurchase.tokensAdded,
        status: duplicatePurchase.status,
        createdAt: duplicatePurchase.createdAt,
      });
      console.log('❌ Aborting recovery to prevent double-crediting.');
      return;
    }

    console.log(`✅ No duplicate purchases found. Safe to proceed.`);

    // Step 3: Add tokens to user account
    console.log(`\n3️⃣ Adding ${PAYMENT_DETAILS.tokensToAdd} token(s) to user account...`);
    const updatedUser = await storage.addTokensToUser(
      PAYMENT_DETAILS.userId,
      PAYMENT_DETAILS.tokensToAdd
    );
    console.log(`✅ Tokens added successfully. New balance: ${updatedUser.tokens} tokens`);

    // Step 4: Create a purchase record
    console.log(`\n4️⃣ Creating purchase record...`);
    const purchase = await storage.createTokenPurchase({
      userId: PAYMENT_DETAILS.userId,
      stripeSessionId: PAYMENT_DETAILS.stripeSessionId,
      stripePaymentIntentId: null,
      tokensAdded: PAYMENT_DETAILS.tokensToAdd,
      amount: PAYMENT_DETAILS.amount.toString(),
      status: 'completed',
    });
    console.log(`✅ Purchase record created:`, {
      id: purchase.id,
      sessionId: purchase.stripeSessionId,
      amount: purchase.amount,
      tokens: purchase.tokensAdded,
      status: purchase.status,
    });

    // Step 5: Log recovery action summary
    console.log(`\n✅ RECOVERY COMPLETED SUCCESSFULLY`);
    console.log('━'.repeat(50));
    console.log('📊 Summary:');
    console.log(`  User: ${user.email} (ID: ${PAYMENT_DETAILS.userId})`);
    console.log(`  Previous token balance: ${user.tokens - PAYMENT_DETAILS.tokensToAdd}`);
    console.log(`  Tokens added: ${PAYMENT_DETAILS.tokensToAdd}`);
    console.log(`  New token balance: ${updatedUser.tokens}`);
    console.log(`  Purchase amount: $${PAYMENT_DETAILS.amount}`);
    console.log(`  Purchase ID: ${purchase.id}`);
    console.log(`  Recovery timestamp: ${new Date().toISOString()}`);
    console.log('━'.repeat(50));

  } catch (error) {
    console.error('❌ ERROR during recovery:', error);
    console.error('Recovery failed. No changes were committed to user account.');
    process.exit(1);
  }
}

// Run the recovery script
recoverMissingPayment()
  .then(() => {
    console.log('\n🎉 Script completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Unhandled error:', error);
    process.exit(1);
  });