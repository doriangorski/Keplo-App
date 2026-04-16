import express, { type Request, Response, NextFunction } from "express";
import cookieParser from "cookie-parser";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { WebSocketService } from "./websocket-service";
import { backgroundTimeoutProcessor } from "./background-timeout-processor";
import { startGoogleSheetsScheduler } from "./google-sheets-scheduler";
import { startMonthlyCreditsScheduler } from "./monthly-credit-scheduler";
import { startCcWaitlistScheduler } from "./cc-waitlist-scheduler";
import { startWeeklyDigestScheduler } from "./services/cc-digest";
import { stripeWebhookMonitor } from "./stripe-webhook-monitor";
import { storage } from "./storage";
import { sendEmail } from "./services/email";
import { addToMailchimpList, tagMailchimpUser } from "./services/mailchimp";
import { AI_CLUB_EMAILS } from "./aiClubList";
import { mkdir } from 'fs/promises';
import { join } from 'path';
import { existsSync, readdirSync } from 'fs';
import { pool } from './db';
// HTTPS server is handled in routes.ts with proper Replit deployment checks

// Graceful shutdown handling for production
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  process.exit(0);
});

// Handle uncaught exceptions in production
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  if (process.env.NODE_ENV === 'production') {
    process.exit(1);
  }
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  if (process.env.NODE_ENV === 'production') {
    process.exit(1);
  }
});

const app = express();

// CRITICAL FIX: Stripe webhook endpoints MUST be defined BEFORE express.json() middleware
// to prevent body parsing that interferes with signature verification
import Stripe from 'stripe';

// Validate Stripe API key before initializing
const stripeKey = process.env.STRIPE_SECRET_KEY;

if (!stripeKey) {
  console.error('❌ STRIPE_SECRET_KEY environment variable is not set in server/index.ts');
  // Use a dummy key to prevent crash, but log error
  console.error('⚠️ Stripe payments will not work until STRIPE_SECRET_KEY is properly configured');
}

// Check if it's a Google API key (common misconfiguration)
if (stripeKey && stripeKey.startsWith('AIzaSy')) {
  console.error('❌ STRIPE_SECRET_KEY appears to be a Google API key, not a Stripe key');
  console.error('❌ Stripe keys should start with "sk_test_" for test mode or "sk_live_" for production');
  console.error('⚠️ Stripe payments will not work with incorrect API key');
}

// Check if it's a valid Stripe key format
if (stripeKey && !stripeKey.startsWith('sk_')) {
  console.error('❌ STRIPE_SECRET_KEY has invalid format. It should start with "sk_test_" or "sk_live_"');
  console.error('⚠️ Stripe payments will not work with incorrect API key format');
}

// Initialize Stripe only if we have a key (even if invalid, to prevent crashes)
const stripe = stripeKey ? new Stripe(stripeKey, { apiVersion: '2025-08-27.basil' }) : null;

// Validate webhook secret at startup
const stripeWebhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
if (!stripeWebhookSecret) {
  console.warn('⚠️ STRIPE_WEBHOOK_SECRET environment variable is not set');
  console.warn('⚠️ Stripe webhook signature verification will fail');
} else {
  console.log('✅ Stripe webhook secret configured');
}

// Stripe webhook endpoints - MUST be BEFORE express.json() middleware
app.post("/api/webhook/stripe", express.raw({ type: 'application/json' }), async (req, res) => {
  const startTime = Date.now();
  console.log("💳 === STRIPE WEBHOOK RECEIVED ===");

  // Check if Stripe is properly initialized
  if (!stripe) {
    console.error("❌ Stripe is not initialized - check STRIPE_SECRET_KEY configuration");
    return res.status(500).send("Stripe configuration error - payments are not available");
  }

  const sig = req.headers['stripe-signature'];
  let event;

  try {
    // Verify webhook signature using raw body
    event = stripe.webhooks.constructEvent(req.body, sig as string, stripeWebhookSecret!);
    console.log(`✅ Stripe webhook verified: ${event.type} (took ${Date.now() - startTime}ms)`);
  } catch (err: any) {
    console.error(`❌ Stripe webhook signature verification failed:`, err.message);

    // Log webhook error asynchronously
    setImmediate(async () => {
      try {
        await storage.logStripeError({
          userId: null,
          email: null,
          errorType: 'webhook',
          errorCode: 'signature_verification_failed',
          errorMessage: err.message || 'Webhook signature verification failed',
          endpoint: '/api/webhook/stripe',
          httpStatus: 400,
          stripeEventId: null,
          webhookBody: Buffer.isBuffer(req.body) ? JSON.parse(req.body.toString()) : req.body,
          metadata: {
            signature: sig,
            userAgent: req.headers['user-agent'],
            ip: req.ip
          }
        });
      } catch (logError) {
        console.error('Failed to log webhook error:', logError);
      }
    });

    return res.status(400).send(`Webhook signature verification failed: ${err.message}`);
  }

  // CRITICAL FIX: Immediately acknowledge receipt to prevent Stripe timeouts
  console.log(`⚡ Acknowledging webhook immediately (${Date.now() - startTime}ms)`);
  res.status(200).json({ received: true });

  // Process the event asynchronously AFTER acknowledging
  setImmediate(async () => {
    const processingStart = Date.now();
    console.log(`🔄 Starting async processing of ${event.type}`);

    try {
      // Handle different event types
      if (event.type === 'payment_intent.succeeded') {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        console.log(`💰 Processing payment success: ${paymentIntent.id}`);

        try {
          // Check for idempotency - has this event been processed?
          const existingPurchase = await storage.getTokenPurchaseByPaymentIntent(paymentIntent.id);

          if (!existingPurchase) {
            console.log(`⚠️ No purchase found for payment intent: ${paymentIntent.id}`);
            return;
          }

          if (existingPurchase.status === 'completed') {
            console.log(`✅ Purchase ${existingPurchase.id} already processed (idempotent)`);
            return;
          }

          // IMPORTANT: Do NOT add tokens here - checkout.session.completed handles token fulfillment
          // This handler only logs the payment success for tracking purposes
          // Token crediting happens in checkout.session.completed to prevent double-credit bug
          console.log(`💰 Payment intent ${paymentIntent.id} succeeded for purchase ${existingPurchase.id} - tokens will be credited via checkout.session.completed`);

          console.log(`✅ Payment intent processed in ${Date.now() - processingStart}ms`);

        } catch (error: any) {
          console.error(`❌ Error processing payment success ${paymentIntent.id}:`, error);

          // Log webhook processing error
          await storage.logStripeError({
            userId: null,
            email: null,
            errorType: 'webhook',
            errorCode: error.code || 'payment_success_processing_failed',
            errorMessage: error.message || 'Failed to process payment success',
            endpoint: '/api/webhook/stripe',
            httpStatus: 500,
            stripeEventId: event.id,
            stripePaymentIntentId: paymentIntent.id,
            webhookBody: event,
            metadata: {
              eventType: event.type,
              userAgent: req.headers['user-agent'],
              ip: req.ip
            }
          });
        }

      } else if (event.type === 'payment_intent.payment_failed') {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        console.log(`❌ Processing payment failure: ${paymentIntent.id}`);

        try {
          // Find purchase by payment intent ID
          const purchase = await storage.getTokenPurchaseByPaymentIntent(paymentIntent.id);

          if (purchase && purchase.status !== 'failed') {
            await storage.updateTokenPurchaseStatus(purchase.id, 'failed');
            console.log(`❌ Purchase ${purchase.id} marked as failed`);
          }

          console.log(`✅ Payment failure processed in ${Date.now() - processingStart}ms`);

        } catch (error: any) {
          console.error(`❌ Error processing payment failure ${paymentIntent.id}:`, error);

          // Log webhook processing error
          await storage.logStripeError({
            userId: null,
            email: null,
            errorType: 'webhook',
            errorCode: error.code || 'payment_failure_processing_failed',
            errorMessage: error.message || 'Failed to process payment failure',
            endpoint: '/api/webhook/stripe',
            httpStatus: 500,
            stripeEventId: event.id,
            stripePaymentIntentId: paymentIntent.id,
            webhookBody: event,
            metadata: {
              eventType: event.type,
              userAgent: req.headers['user-agent'],
              ip: req.ip
            }
          });
        }

      } else if (event.type === 'checkout.session.completed') {
        const checkoutSession = event.data.object as Stripe.Checkout.Session;
        console.log(`💳 Processing checkout session completed: ${checkoutSession.id}`);

        try {
          // Extract metadata from the session
          const metadata = checkoutSession.metadata || {};
          const purchaseId = metadata.purchaseId ? parseInt(metadata.purchaseId, 10) : null;
          const userId = metadata.userId;
          const tokensFromMetadata = metadata.tokens ? parseInt(metadata.tokens, 10) : null;

          console.log(`📊 Session metadata: userId=${userId}, purchaseId=${purchaseId}, tokens=${tokensFromMetadata}`);

          // Try to find purchase by ID first, then fall back to session ID
          let existingPurchase;
          if (purchaseId) {
            existingPurchase = await storage.getTokenPurchaseById(purchaseId);
          }
          if (!existingPurchase) {
            existingPurchase = await storage.getTokenPurchaseBySessionId(checkoutSession.id);
          }

          if (!existingPurchase) {
            console.log(`⚠️ No purchase found for checkout session: ${checkoutSession.id}`);
            return;
          }

          // Extract payment_intent and invoice IDs for fulfillment
          const paymentIntentId = typeof checkoutSession.payment_intent === 'string' 
            ? checkoutSession.payment_intent 
            : (checkoutSession.payment_intent as any)?.id;
          
          const invoiceId = typeof checkoutSession.invoice === 'string'
            ? checkoutSession.invoice
            : (checkoutSession.invoice as any)?.id;

          console.log(`💳 Payment details: paymentIntent=${paymentIntentId}, invoice=${invoiceId}`);

          // Use idempotent fulfillment function
          const result = await storage.fulfillTokenPurchase(existingPurchase.id, {
            paymentIntentId,
            invoiceId,
          });

          if (result.alreadyFulfilled) {
            console.log(`✅ Purchase ${existingPurchase.id} already fulfilled (idempotent)`);
            return;
          }

          if (!result.success) {
            console.log(`❌ Failed to fulfill purchase ${existingPurchase.id}`);
            return;
          }

          // Tokens are now added atomically inside fulfillTokenPurchase - no separate addition needed
          console.log(`✅ Purchase ${existingPurchase.id} fulfilled with ${existingPurchase.tokensAdded} tokens (Session: ${checkoutSession.id})`);
          console.log(`✅ Checkout session processed successfully in ${Date.now() - processingStart}ms`);

        } catch (error: any) {
          console.error(`❌ Error processing checkout session ${checkoutSession.id}:`, error);

          // Log webhook processing error
          await storage.logStripeError({
            userId: null,
            email: null,
            errorType: 'webhook',
            errorCode: error.code || 'checkout_session_processing_failed',
            errorMessage: error.message || 'Failed to process checkout session',
            endpoint: '/api/webhook/stripe',
            httpStatus: 500,
            stripeEventId: event.id,
            webhookBody: event,
            metadata: {
              eventType: event.type,
              userAgent: req.headers['user-agent'],
              ip: req.ip
            }
          });
        }

      } else if (event.type === 'charge.refunded') {
        const charge = event.data.object as Stripe.Charge;
        console.log(`💸 Processing refund: ${charge.id}`);

        try {
          // Find the payment intent associated with this charge
          const paymentIntentId = typeof charge.payment_intent === 'string' 
            ? charge.payment_intent 
            : charge.payment_intent?.id;

          if (paymentIntentId) {
            const purchase = await storage.getTokenPurchaseByPaymentIntent(paymentIntentId);

            if (purchase && purchase.status === 'completed') {
              // Calculate refund amount and prorate token deduction
              const refundedAmount = charge.amount_refunded / 100; // Convert from cents
              const originalAmount = parseFloat(purchase.amount) || (charge.amount / 100);
              const refundRatio = originalAmount > 0 ? refundedAmount / originalAmount : 1;
              const tokensToDeduct = Math.round(purchase.tokensAdded * refundRatio);
              
              // Only deduct for full refunds (ratio >= 0.95) to avoid complexity with partial refunds
              const isFullRefund = refundRatio >= 0.95;
              
              if (isFullRefund) {
                // Deduct tokens for full refund
                const user = await storage.getUser(purchase.userId);
                if (user) {
                  const currentTokens = user.tokens || 0;
                  const newTokenCount = Math.max(0, currentTokens - purchase.tokensAdded);
                  await storage.updateUserTokens(purchase.userId, newTokenCount);
                  console.log(`💸 Full refund: Deducted ${purchase.tokensAdded} tokens from user ${user.email}`);
                } else {
                  console.log(`⚠️ User ${purchase.userId} not found, cannot deduct tokens`);
                }
                
                // Mark purchase as refunded
                await storage.updateTokenPurchaseStatus(purchase.id, 'refunded');
                console.log(`💸 Purchase ${purchase.id} marked as refunded`);
              } else {
                // For partial refunds, log but don't deduct tokens (requires manual review)
                console.log(`⚠️ Partial refund detected (${Math.round(refundRatio * 100)}%): ${refundedAmount} of ${originalAmount}`);
                console.log(`⚠️ Tokens not deducted for partial refund - requires manual review`);
                
                // Log partial refund for manual review
                await storage.logStripeError({
                  userId: purchase.userId,
                  email: null,
                  errorType: 'webhook',
                  errorCode: 'partial_refund_manual_review',
                  errorMessage: `Partial refund: ${refundedAmount} of ${originalAmount} (${Math.round(refundRatio * 100)}%). Manual token adjustment may be needed.`,
                  endpoint: '/api/webhook/stripe',
                  httpStatus: 200,
                  stripeEventId: event.id,
                  webhookBody: event,
                  metadata: { 
                    purchaseId: purchase.id,
                    tokensAdded: purchase.tokensAdded,
                    refundedAmount,
                    originalAmount,
                    refundRatio
                  }
                });
              }
            }
          }

          console.log(`✅ Refund processed in ${Date.now() - processingStart}ms`);

        } catch (error: any) {
          console.error(`❌ Error processing refund ${charge.id}:`, error);
          await storage.logStripeError({
            userId: null,
            email: null,
            errorType: 'webhook',
            errorCode: error.code || 'refund_processing_failed',
            errorMessage: error.message || 'Failed to process refund',
            endpoint: '/api/webhook/stripe',
            httpStatus: 500,
            stripeEventId: event.id,
            webhookBody: event,
            metadata: { eventType: event.type, chargeId: charge.id }
          });
        }

      } else if (event.type === 'charge.dispute.created') {
        const dispute = event.data.object as Stripe.Dispute;
        console.log(`⚠️ DISPUTE CREATED: ${dispute.id}`);

        try {
          // Log the dispute and alert admins
          await storage.logStripeError({
            userId: null,
            email: null,
            errorType: 'dispute',
            errorCode: 'dispute_created',
            errorMessage: `Dispute created: ${dispute.reason} - Amount: ${dispute.amount / 100} ${dispute.currency.toUpperCase()}`,
            endpoint: '/api/webhook/stripe',
            httpStatus: 200,
            stripeEventId: event.id,
            webhookBody: event,
            metadata: {
              disputeId: dispute.id,
              reason: dispute.reason,
              amount: dispute.amount,
              currency: dispute.currency,
              chargeId: typeof dispute.charge === 'string' ? dispute.charge : dispute.charge?.id
            }
          });

          // Send admin alert email
          try {
            await sendEmail({
              to: 'dorian@keplo.com',
              subject: `⚠️ STRIPE DISPUTE ALERT - ${dispute.amount / 100} ${dispute.currency.toUpperCase()}`,
              html: `
                <h2>Stripe Dispute Created</h2>
                <p><strong>Dispute ID:</strong> ${dispute.id}</p>
                <p><strong>Amount:</strong> ${dispute.amount / 100} ${dispute.currency.toUpperCase()}</p>
                <p><strong>Reason:</strong> ${dispute.reason}</p>
                <p><strong>Status:</strong> ${dispute.status}</p>
                <p>Please review in your Stripe dashboard immediately.</p>
              `
            });
          } catch (emailError) {
            console.error('Failed to send dispute alert email:', emailError);
          }

          console.log(`✅ Dispute logged in ${Date.now() - processingStart}ms`);

        } catch (error: any) {
          console.error(`❌ Error processing dispute ${dispute.id}:`, error);
        }

      } else if (event.type === 'customer.subscription.created' || event.type === 'customer.subscription.updated' || event.type === 'customer.subscription.deleted') {
        const subscription = event.data.object as Stripe.Subscription;
        const metadata = subscription.metadata || {};
        
        if (metadata.type === 'cc_membership') {
          const userId = metadata.userId;
          console.log(`🏛️ CC Subscription event: ${event.type} for user ${userId}, sub ${subscription.id}`);
          
          try {
            const existing = await storage.getCcWebhookEvent(event.id);
            if (existing) {
              console.log(`✅ CC webhook event ${event.id} already processed (idempotent)`);
              return;
            }

            if (userId) {
              let newStatus: string;
              if (event.type === 'customer.subscription.deleted') {
                newStatus = 'cancelled';
              } else if (subscription.status === 'active') {
                newStatus = 'active';
                const inviteToken = metadata.inviteToken;
                if (inviteToken) {
                  await storage.consumeCcInvite(inviteToken, userId);
                  console.log(`🏛️ CC invite ${inviteToken} consumed for user ${userId}`);
                }
              } else if (subscription.status === 'past_due') {
                newStatus = 'past_due';
              } else if (subscription.status === 'canceled') {
                newStatus = 'cancelled';
              } else {
                newStatus = 'none';
                console.log(`🏛️ Unmapped Stripe subscription status '${subscription.status}' for user ${userId}, defaulting to 'none'`);
              }

              await storage.updateCcMembershipStatus(userId, newStatus, subscription.id);
              console.log(`🏛️ CC membership status updated to ${newStatus} for user ${userId}`);
            }

            await storage.logCcWebhookEvent({
              stripeEventId: event.id,
              eventType: event.type,
              userId: userId || undefined,
              subscriptionId: subscription.id,
              payload: event,
            });

            console.log(`✅ CC subscription event processed in ${Date.now() - processingStart}ms`);
          } catch (error: any) {
            console.error(`❌ Error processing CC subscription event:`, error);
            await storage.logStripeError({
              userId: metadata.userId || null,
              email: null,
              errorType: 'webhook',
              errorCode: error.code || 'cc_subscription_processing_failed',
              errorMessage: error.message || 'Failed to process CC subscription event',
              endpoint: '/api/webhook/stripe',
              httpStatus: 500,
              stripeEventId: event.id,
              webhookBody: event,
              metadata: { eventType: event.type, subscriptionId: subscription.id }
            });
          }
        } else {
          console.log(`ℹ️ Non-CC subscription event: ${event.type}`);
        }

      } else if (event.type === 'invoice.paid' || event.type === 'invoice.payment_failed') {
        const invoice = event.data.object as Stripe.Invoice;
        const subscriptionId = typeof invoice.subscription === 'string' ? invoice.subscription : (typeof invoice.subscription === 'object' && invoice.subscription !== null ? (invoice.subscription as Stripe.Subscription).id : undefined);
        
        if (subscriptionId) {
          let isCcInvoice = false;
          let userId: string | undefined;

          if (invoice.metadata?.type === 'cc_membership') {
            isCcInvoice = true;
            userId = invoice.metadata?.userId;
          } else if (invoice.subscription_details?.metadata?.type === 'cc_membership') {
            isCcInvoice = true;
            userId = invoice.subscription_details?.metadata?.userId;
          } else {
            try {
              const stripe = (await import("./services/stripe")).stripe;
              if (stripe) {
                const sub = await stripe.subscriptions.retrieve(subscriptionId);
                if (sub.metadata?.type === 'cc_membership') {
                  isCcInvoice = true;
                  userId = sub.metadata?.userId;
                }
              }
            } catch (e: any) {
              console.log(`ℹ️ Could not retrieve subscription ${subscriptionId} for CC check: ${e.message}`);
            }
          }

          if (isCcInvoice && userId) {
            console.log(`🏛️ CC Invoice event: ${event.type} for user ${userId}`);
            
            try {
              const existing = await storage.getCcWebhookEvent(event.id);
              if (existing) {
                console.log(`✅ CC invoice event ${event.id} already processed (idempotent)`);
                return;
              }

              if (event.type === 'invoice.paid') {
                await storage.updateCcMembershipStatus(userId, 'active', subscriptionId);
                console.log(`🏛️ CC membership set to active for user ${userId} (seat managed by updateCcMembershipStatus)`);
              } else {
                await storage.updateCcMembershipStatus(userId, 'past_due', subscriptionId);
                console.log(`🏛️ CC membership marked past_due for user ${userId}`);
              }

              await storage.logCcWebhookEvent({
                stripeEventId: event.id,
                eventType: event.type,
                userId: userId,
                subscriptionId: subscriptionId,
                payload: event,
              });

              console.log(`✅ CC invoice event processed in ${Date.now() - processingStart}ms`);
            } catch (error: any) {
              console.error(`❌ Error processing CC invoice event:`, error);
            }
          }
        }

      } else {
        console.log(`ℹ️ Unhandled Stripe event type: ${event.type}`);
      }

    } catch (error) {
      console.error("Async webhook processing error:", error);
    }
  });
});

// Legacy Stripe webhook endpoint for backward compatibility
app.post("/accounts/webhook/", express.raw({ type: 'application/json' }), async (req, res) => {
  const startTime = Date.now();
  console.log("💳 === STRIPE WEBHOOK RECEIVED (LEGACY ENDPOINT) ===");
  console.log("🔗 Request URL:", req.url);
  console.log("🌐 Request Host:", req.get('host'));
  console.log("📝 Headers:", {
    'stripe-signature': req.headers['stripe-signature'] ? 'Present' : 'Missing',
    'content-type': req.headers['content-type'],
    'content-length': req.headers['content-length']
  });
  console.log("📦 Body type:", typeof req.body);
  console.log("📦 Body is Buffer:", Buffer.isBuffer(req.body));

  const sig = req.headers['stripe-signature'];

  // Debug: Log first 100 chars of body for verification
  if (Buffer.isBuffer(req.body)) {
    console.log("📦 Body preview:", req.body.toString('utf8').substring(0, 100) + '...');
  }

  // Check if Stripe is properly initialized
  if (!stripe) {
    console.error("❌ Stripe is not initialized - check STRIPE_SECRET_KEY configuration");
    return res.status(500).send("Stripe configuration error - payments are not available");
  }

  let event;

  try {
    // Verify webhook signature using raw body
    event = stripe.webhooks.constructEvent(req.body, sig as string, stripeWebhookSecret!);
    console.log(`✅ Stripe webhook verified: ${event.type} (took ${Date.now() - startTime}ms)`);
  } catch (err: any) {
    console.error(`❌ Stripe webhook signature verification failed:`, err.message);
    console.error(`❌ Webhook secret configured: ${process.env.STRIPE_WEBHOOK_SECRET ? 'Yes' : 'No'}`);
    console.error(`❌ Webhook secret starts with: ${process.env.STRIPE_WEBHOOK_SECRET?.substring(0, 10)}...`);

    // TEMPORARY: Parse the body without verification for recovery purposes
    if (process.env.WEBHOOK_RECOVERY_MODE === 'true') {
      console.log("⚠️ RECOVERY MODE: Processing webhook without signature verification");
      try {
        event = JSON.parse(req.body.toString('utf8'));
        console.log(`⚠️ RECOVERY: Processing ${event.type} event`);
      } catch (parseErr) {
        console.error("❌ Failed to parse webhook body in recovery mode:", parseErr);
        return res.status(400).send(`Webhook processing failed: ${err.message}`);
      }
    } else {
      return res.status(400).send(`Webhook signature verification failed: ${err.message}`);
    }
  }

  // CRITICAL FIX: Immediately acknowledge receipt to prevent Stripe timeouts
  console.log(`⚡ Acknowledging legacy webhook immediately (${Date.now() - startTime}ms)`);
  res.status(200).json({ received: true });

  // Process the event asynchronously AFTER acknowledging
  setImmediate(async () => {
    const processingStart = Date.now();
    console.log(`🔄 Starting async processing of ${event.type} (legacy)`);

    try {
      // Handle different event types (same logic as main endpoint)
      if (event.type === 'payment_intent.succeeded') {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        console.log(`💰 Processing payment success (legacy): ${paymentIntent.id}`);

        try {
          const purchase = await storage.getTokenPurchaseByPaymentIntent(paymentIntent.id);

          if (!purchase) {
            console.log(`⚠️ No purchase found for payment intent: ${paymentIntent.id}`);
            return;
          }

          if (purchase.status === 'completed') {
            console.log(`✅ Purchase ${purchase.id} already processed (idempotent)`);
            return;
          }

          // IMPORTANT: Do NOT add tokens here - checkout.session.completed handles token fulfillment
          // This handler only logs the payment success for tracking purposes
          // Token crediting happens in checkout.session.completed to prevent double-credit bug
          console.log(`💰 Payment intent ${paymentIntent.id} succeeded for purchase ${purchase.id} - tokens will be credited via checkout.session.completed (legacy)`);

          console.log(`✅ Payment intent processed in ${Date.now() - processingStart}ms (legacy)`);

        } catch (error: any) {
          console.error(`❌ Error processing payment success ${paymentIntent.id}:`, error);

          // Log webhook processing error
          await storage.logStripeError({
            userId: null,
            email: null,
            errorType: 'webhook',
            errorCode: error.code || 'payment_success_processing_failed',
            errorMessage: error.message || 'Failed to process payment success',
            endpoint: '/accounts/webhook/',
            httpStatus: 500,
            stripeEventId: event.id,
            stripePaymentIntentId: paymentIntent.id,
            webhookBody: event,
            metadata: {
              eventType: event.type,
              userAgent: req.headers['user-agent'],
              ip: req.ip
            }
          });
        }

      } else if (event.type === 'payment_intent.payment_failed') {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        console.log(`❌ Processing payment failure (legacy): ${paymentIntent.id}`);

        try {
          const purchase = await storage.getTokenPurchaseByPaymentIntent(paymentIntent.id);

          if (purchase && purchase.status !== 'failed') {
            await storage.updateTokenPurchaseStatus(purchase.id, 'failed');
            console.log(`❌ Purchase ${purchase.id} marked as failed`);
          }

          console.log(`✅ Payment failure processed in ${Date.now() - processingStart}ms (legacy)`);

        } catch (error: any) {
          console.error(`❌ Error processing payment failure ${paymentIntent.id}:`, error);

          // Log webhook processing error
          await storage.logStripeError({
            userId: null,
            email: null,
            errorType: 'webhook',
            errorCode: error.code || 'payment_failure_processing_failed',
            errorMessage: error.message || 'Failed to process payment failure',
            endpoint: '/accounts/webhook/',
            httpStatus: 500,
            stripeEventId: event.id,
            stripePaymentIntentId: paymentIntent.id,
            webhookBody: event,
            metadata: {
              eventType: event.type,
              userAgent: req.headers['user-agent'],
              ip: req.ip
            }
          });
        }

      } else if (event.type === 'checkout.session.completed') {
        const checkoutSession = event.data.object as Stripe.Checkout.Session;
        console.log(`💳 Processing checkout session completed (legacy): ${checkoutSession.id}`);

        try {
          // Check for idempotency - has this session been processed?
          const existingPurchase = await storage.getTokenPurchaseBySessionId(checkoutSession.id);

          if (!existingPurchase) {
            console.log(`⚠️ No purchase found for checkout session: ${checkoutSession.id}`);
            return;
          }

          // Extract payment_intent and invoice IDs for fulfillment
          const paymentIntentId = typeof checkoutSession.payment_intent === 'string' 
            ? checkoutSession.payment_intent 
            : (checkoutSession.payment_intent as any)?.id;
          
          const invoiceId = typeof checkoutSession.invoice === 'string'
            ? checkoutSession.invoice
            : (checkoutSession.invoice as any)?.id;

          console.log(`💳 Payment details (legacy): paymentIntent=${paymentIntentId}, invoice=${invoiceId}`);

          // Use idempotent fulfillment function (same as main endpoint)
          const result = await storage.fulfillTokenPurchase(existingPurchase.id, {
            paymentIntentId,
            invoiceId,
          });

          if (result.alreadyFulfilled) {
            console.log(`✅ Purchase ${existingPurchase.id} already fulfilled (idempotent, legacy)`);
            return;
          }

          if (!result.success) {
            console.log(`❌ Failed to fulfill purchase ${existingPurchase.id} (legacy)`);
            return;
          }

          // Tokens are now added atomically inside fulfillTokenPurchase - no separate addition needed
          console.log(`✅ Purchase ${existingPurchase.id} fulfilled with ${existingPurchase.tokensAdded} tokens (Session: ${checkoutSession.id}, legacy)`);
          console.log(`✅ Checkout session processed successfully in ${Date.now() - processingStart}ms (legacy)`);

        } catch (error: any) {
          console.error(`❌ Error processing checkout session ${checkoutSession.id}:`, error);

          // Log webhook processing error
          await storage.logStripeError({
            userId: null,
            email: null,
            errorType: 'webhook',
            errorCode: error.code || 'checkout_session_processing_failed',
            errorMessage: error.message || 'Failed to process checkout session',
            endpoint: '/accounts/webhook/',
            httpStatus: 500,
            stripeEventId: event.id,
            webhookBody: event,
            metadata: {
              eventType: event.type,
              userAgent: req.headers['user-agent'],
              ip: req.ip
            }
          });
        }

      } else {
        console.log(`ℹ️ Unhandled Stripe event type: ${event.type}`);
      }

    } catch (error) {
      console.error("Async webhook processing error (legacy):", error);
    }
  });
});

// Image subscription webhook - MUST be before body parsing middleware
app.post("/api/webhook/stripe-images", express.raw({ type: 'application/json' }), async (req, res) => {
  try {
    console.log("🖼️ === STRIPE IMAGE SUBSCRIPTION WEBHOOK RECEIVED ===");

    // Check if Stripe is properly initialized
    if (!stripe) {
      console.error("❌ Stripe is not initialized - check STRIPE_SECRET_KEY configuration");
      return res.status(500).json({ error: 'Stripe not configured' });
    }

    const sig = req.headers['stripe-signature'];
    let event;

    try {
      // Verify webhook signature using raw body
      event = stripe.webhooks.constructEvent(req.body, sig as string, stripeWebhookSecret!);
      console.log(`✅ Image subscription webhook verified: ${event.type}`);
    } catch (err: any) {
      console.error(`❌ Image subscription webhook signature verification failed:`, err.message);
      return res.status(400).send(`Webhook signature verification failed: ${err.message}`);
    }

    // Import and call the handler
    const { handleImageSubscriptionWebhook } = await import('./webhooks/stripe-images.js');

    // Pass the verified event to the handler
    await handleImageSubscriptionWebhook(res, event);

  } catch (error) {
    console.error("Image subscription webhook error:", error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

// NOW set up body parsing middleware AFTER Stripe webhook routes
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Add cookie-parser middleware for comment authentication
app.use(cookieParser());

// Configure static file serving for uploads directory (for N8N generated images)
const setupUploadsDirectory = async () => {
  // Use absolute path for production reliability
  const uploadsDir = join(process.cwd(), 'uploads');

  try {
    await mkdir(uploadsDir, { recursive: true });
    console.log(`✅ Uploads directory ensured at: ${uploadsDir}`);

    // Backup express.static serving (primary is handled by custom route above)
    app.use('/uploads', express.static(uploadsDir, {
      index: false,
      dotfiles: 'deny',
      setHeaders: (res, filePath) => {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Cache-Control', 'no-cache');

        // Set appropriate content type based on file extension
        const fileExtension = filePath.toLowerCase().split('.').pop();
        switch (fileExtension) {
          case 'pdf':
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', 'inline');
            break;
          case 'png':
            res.setHeader('Content-Type', 'image/png');
            break;
          case 'jpg':
          case 'jpeg':
            res.setHeader('Content-Type', 'image/jpeg');
            break;
          case 'gif':
            res.setHeader('Content-Type', 'image/gif');
            break;
          case 'svg':
            res.setHeader('Content-Type', 'image/svg+xml');
            break;
          case 'webp':
            res.setHeader('Content-Type', 'image/webp');
            break;
          default:
            res.setHeader('Content-Type', 'application/octet-stream');
        }
      }
    }));

    // Debug endpoint to verify uploads directory access
    app.get('/api/debug/uploads-test', (req, res) => {
      try {
        const files = existsSync(uploadsDir) ? readdirSync(uploadsDir).slice(0, 5) : [];
        res.json({
          uploadsDir,
          nodeEnv: process.env.NODE_ENV,
          workingDir: process.cwd(),
          uploadsExists: existsSync(uploadsDir),
          sampleFiles: files,
          totalFiles: existsSync(uploadsDir) ? readdirSync(uploadsDir).length : 0
        });
      } catch (error) {
        res.status(500).json({ error: (error as Error).message });
      }
    });

    console.log(`📁 Static file serving configured for: ${uploadsDir}`);
  } catch (error) {
    console.error('❌ Failed to create uploads directory:', error);
  }
};

await setupUploadsDirectory();

// Static file serving for public assets (e.g., example images)
const publicDir = join(process.cwd(), 'public');
app.use('/public', express.static(publicDir, {
  index: false,
  dotfiles: 'deny',
  maxAge: '7d',
  setHeaders: (res, filePath) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'public, max-age=604800');
    
    const fileExtension = filePath.toLowerCase().split('.').pop();
    switch (fileExtension) {
      case 'png':
        res.setHeader('Content-Type', 'image/png');
        break;
      case 'jpg':
      case 'jpeg':
        res.setHeader('Content-Type', 'image/jpeg');
        break;
      case 'gif':
        res.setHeader('Content-Type', 'image/gif');
        break;
      case 'svg':
        res.setHeader('Content-Type', 'image/svg+xml');
        break;
      case 'webp':
        res.setHeader('Content-Type', 'image/webp');
        break;
      default:
        res.setHeader('Content-Type', 'application/octet-stream');
    }
  }
}));
console.log(`📁 Public static files configured at: ${publicDir}`);

// Enhanced static file serving with production optimization
const uploadsPath = join(process.cwd(), 'uploads');
app.get('/uploads/*', (req, res, next) => {
  const requestedFile = (req.params as Record<string, string>)[0];
  const filePath = join(uploadsPath, requestedFile);

  console.log(`📁 Production file request: ${req.url} -> ${filePath}`);
  console.log(`📁 Uploads directory exists: ${existsSync(uploadsPath)}`);
  console.log(`📄 File exists: ${existsSync(filePath)}`);

  if (existsSync(filePath)) {
    console.log(`✅ Serving production file: ${requestedFile}`);

    // Detect content type based on file extension
    const fileExtension = requestedFile.toLowerCase().split('.').pop();
    let contentType = 'application/octet-stream'; // Default fallback

    switch (fileExtension) {
      case 'png':
        contentType = 'image/png';
        break;
      case 'jpg':
      case 'jpeg':
        contentType = 'image/jpeg';
        break;
      case 'gif':
        contentType = 'image/gif';
        break;
      case 'pdf':
        contentType = 'application/pdf';
        break;
      case 'svg':
        contentType = 'image/svg+xml';
        break;
      case 'webp':
        contentType = 'image/webp';
        break;
    }

    // Set comprehensive headers for production file serving
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400'); // 24 hour cache
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');

    // For PDF files, add Content-Disposition header to ensure proper handling
    if (fileExtension === 'pdf') {
      res.setHeader('Content-Disposition', 'inline');
    }

    return res.sendFile(filePath, (err) => {
      if (err) {
        console.error(`❌ Error serving production file ${requestedFile}:`, err);
        res.status(500).json({ error: 'Failed to serve file' });
      } else {
        console.log(`✅ Successfully served production file: ${requestedFile} (${contentType})`);
      }
    });
  } else {
    console.log(`❌ Production file not found: ${requestedFile}`);
    console.log(`📁 Available files in uploads: ${existsSync(uploadsPath) ? readdirSync(uploadsPath).length : 0} files`);
    if (existsSync(uploadsPath)) {
      const recentFiles = readdirSync(uploadsPath).slice(-5);
      console.log(`📄 Recent files: ${recentFiles.join(', ')}`);
    }
    return res.status(404).json({ 
      error: 'File not found in production', 
      file: requestedFile,
      uploadsPath,
      exists: existsSync(uploadsPath),
      timestamp: new Date().toISOString()
    });
  }
});

// Design briefs endpoint handled in routes.ts

// Initialize N8N production background sync
if (process.env.NODE_ENV === 'production') {
  (async () => {
    try {
      const { startN8NBackgroundSync } = await import('./n8n-production-adapter');
      await startN8NBackgroundSync();
      console.log('✅ N8N production background sync initialized');
    } catch (error) {
      console.error('❌ Failed to initialize N8N background sync:', error);
    }
  })();
}

// Zapier webhook endpoint - EXACT URL match for Zapier configuration
app.post("/api/zapier/ai-club-member", async (req: Request, res: Response) => {
  try {
    console.log('🔗 === ZAPIER WEBHOOK HIT ===');
    console.log('📍 Endpoint:', req.method, req.path);
    console.log('📋 Headers:', req.headers);
    console.log('📦 Body:', req.body);

    const { email, first_name, last_name } = req.body;

    if (!email) {
      console.log('❌ ERROR: No email provided');
      return res.status(400).json({ message: "Email is required" });
    }

    console.log(`🎯 Processing Conversion Club membership for: ${email}`);

    let user = await storage.getUserByEmail(email);

    if (user) {
      console.log(`✅ Existing user found: ${user.id}`);
      console.log(`📊 Current tokens: ${user.tokens}, Conversion Club status: ${user.isAiClubMember}`);
      await storage.updateUserAiClubStatus(user.id, true);
      console.log(`✨ Updated existing user ${user.id} to Conversion Club member with 100 tokens`);
      // Note: updateUserAiClubStatus already handles the 100 token allocation
    } else {
      console.log(`🆕 No existing user found for ${email} - creating new Conversion Club user`);
      
      // Generate Zapier-specific placeholder ID
      const cleanEmail = email.toLowerCase().trim().replace(/[^a-zA-Z0-9]/g, '_');
      const zapierId = `zapier_${cleanEmail}_${Date.now()}`;
      
      console.log(`🔑 Creating user with Zapier placeholder ID: ${zapierId}`);
      
      const userData = {
        id: zapierId, // Use special Zapier prefix to identify webhook-created users
        email: email.toLowerCase().trim(),
        firstName: first_name || '',
        lastName: last_name || '',
        isAiClubMember: true,
        aiClubVerified: true, // Immediately verify Conversion Club members - no pending stage
        tokens: 100,
        stripeCustomerId: null
      };

      user = await storage.createUser(userData);
      console.log(`✅ Created new Zapier user with ID: ${user.id}`);

      try {
        await addToMailchimpList(user.email || '', user.firstName || '', user.lastName || '');
        await tagMailchimpUser(user.email || '', ['Keplo User', 'Conversion Club Member']);
        console.log(`📧 Added to Mailchimp successfully`);
      } catch (error) {
        console.error('⚠️ Mailchimp error (non-critical):', error);
      }
    }

    console.log(`🎉 Zapier webhook completed successfully for user: ${user.id}`);
    res.json({ 
      success: true, 
      message: "Conversion Club membership processed",
      userId: user.id,
      email: user.email,
      tokens: user.tokens
    });

  } catch (error) {
    console.error('❌ Zapier webhook error:', error);
    res.status(500).json({ message: "Processing failed" });
  }
});

// Test endpoint for Zapier connectivity
app.get("/api/zapier/ai-club-member", async (req: Request, res: Response) => {
  res.json({
    status: "ready",
    endpoint: "/api/zapier/ai-club-member",
    method: "POST",
    expectedFields: ["email", "first_name", "last_name"],
    message: "Webhook endpoint is accessible"
  });
});

// Alternative webhook endpoint for backup
app.post("/ai-club-webhook", async (req: Request, res: Response) => {
  try {
    console.log('🔗 === ZAPIER WEBHOOK HIT (ALTERNATIVE) ===');
    console.log('📍 Endpoint:', req.method, req.path);
    console.log('📦 Body:', req.body);

    const { email, first_name, last_name } = req.body;

    if (!email) {
      console.log('❌ ERROR: No email provided');
      return res.status(400).json({ message: "Email is required" });
    }

    console.log(`🎯 Processing Conversion Club membership for: ${email}`);

    let user = await storage.getUserByEmail(email);

    if (user) {
      console.log(`✅ Existing user found: ${user.id}`);
      console.log(`📊 Current tokens: ${user.tokens}, Conversion Club status: ${user.isAiClubMember}`);
      await storage.updateUserAiClubStatus(user.id, true);
      console.log(`✨ Updated existing user ${user.id} to Conversion Club member with 100 tokens`);
      // Note: updateUserAiClubStatus already handles the 100 token allocation
    } else {
      console.log(`🆕 No existing user found for ${email} - creating new Conversion Club user`);
      
      // Generate Zapier-specific placeholder ID
      const cleanEmail = email.toLowerCase().trim().replace(/[^a-zA-Z0-9]/g, '_');
      const zapierId = `zapier_${cleanEmail}_${Date.now()}`;
      
      console.log(`🔑 Creating user with Zapier placeholder ID: ${zapierId}`);
      
      const userData = {
        id: zapierId, // Use special Zapier prefix to identify webhook-created users
        email: email.toLowerCase().trim(),
        firstName: first_name || '',
        lastName: last_name || '',
        isAiClubMember: true,
        aiClubVerified: true, // Immediately verify Conversion Club members - no pending stage
        tokens: 100,
        stripeCustomerId: null
      };
      
      user = await storage.createUser(userData);
      console.log(`✅ Created new Zapier user with ID: ${user.id}`);
    }

    console.log(`🎉 Zapier webhook (alternative) completed successfully for user: ${user.id}`);
    res.json({ 
      success: true, 
      message: "Conversion Club membership processed",
      userId: user.id,
      email: user.email,
      tokens: user.tokens
    });

  } catch (error) {
    console.error('❌ Alternative webhook error:', error);
    res.status(500).json({ message: "Processing failed" });
  }
});

// Production security middleware
app.use((req, res, next) => {
  // Security headers
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  // HTTPS redirect in production
  if (process.env.NODE_ENV === 'production' && req.header('x-forwarded-proto') !== 'https') {
    return res.redirect(`https://${req.header('host')}${req.url}`);
  }

  next();
});

// Rate limiting DISABLED - Was causing 429 errors for normal usage
// Previously limited to 50 requests per 5 minutes for unauthenticated users
// Disabled to prevent disruption of core features like loading brief images
app.use('/api', (req, res, next) => {
  // Rate limiting completely disabled
  // All requests are allowed through
  next();
});

// JSON middleware already configured above after Stripe webhook routes

// Direct design brief sharing endpoint (bypasses session middleware)
app.post("/api/share-brief/:id", async (req: Request, res: Response) => {
  try {
    const briefId = parseInt(req.params.id);
    console.log(`🔗 Direct sharing request for brief ${briefId}`);
    console.log(`Request headers:`, req.headers);
    console.log(`Request body:`, req.body);

    if (isNaN(briefId)) {
      console.log(`❌ Invalid brief ID: ${req.params.id}`);
      return res.status(400).json({ message: "Invalid brief ID" });
    }

    const { pool } = await import('./db.js');

    // Get brief from database
    console.log(`📋 Querying database for brief ${briefId}`);
    const briefResult = await pool.query(
      'SELECT * FROM design_briefs WHERE id = $1',
      [briefId]
    );

    console.log(`📋 Query result: found ${briefResult.rows.length} briefs`);

    if (briefResult.rows.length === 0) {
      console.log(`❌ Brief ${briefId} not found in database`);
      return res.status(404).json({ message: "Design brief not found" });
    }

    const brief = briefResult.rows[0];
    console.log(`📋 Found brief: ID=${brief.id}, Title="${brief.title}", UserId=${brief.user_id}, ShareId=${brief.share_id}`);

    // Check if already shared
    if (brief.share_id) {
      const shareUrl = `${req.protocol}://${req.get('host')}/shared-brief/${brief.share_id}`;
      console.log(`♻️ Brief already shared with existing URL: ${shareUrl}`);
      return res.json({ 
        shareId: brief.share_id, 
        shareUrl,
        brief
      });
    }

    // Generate new share ID
    const { nanoid } = await import('nanoid');
    const shareId = nanoid(16);
    console.log(`🔄 Generated new share ID: ${shareId}`);

    // Update brief with share ID
    console.log(`💾 Updating brief ${briefId} with share ID ${shareId}`);
    const updateResult = await pool.query(
      'UPDATE design_briefs SET share_id = $1, is_shared = true, updated_at = NOW() WHERE id = $2 RETURNING *',
      [shareId, briefId]
    );

    console.log(`💾 Update result: ${updateResult.rows.length} rows affected`);

    const shareUrl = `${req.protocol}://${req.get('host')}/shared-brief/${shareId}`;

    console.log(`✅ Brief ${briefId} shared successfully: ${shareUrl}`);

    res.json({ 
      shareId, 
      shareUrl,
      brief: { ...brief, share_id: shareId, is_shared: true }
    });
  } catch (error) {
    console.error("❌ Error in direct sharing:", error);
    console.error("❌ Error stack:", (error as Error).stack);
    res.status(500).json({ message: "Failed to share design brief", error: (error as Error).message });
  }
});

// Direct Zapier webhook endpoint (bypasses routing issues)
app.post("/ai-club-webhook", async (req: Request, res: Response) => {
  try {
    console.log("=== WEBHOOK REQUEST RECEIVED ===");
    console.log("Headers:", req.headers);
    console.log("Body:", req.body);
    console.log("Method:", req.method);
    console.log("URL:", req.url);
    console.log("IP:", req.ip);
    console.log("================================");

    const { email, first_name, last_name } = req.body;

    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: "Invalid email format" });
    }

    console.log(`DIRECT: Processing Conversion Club membership for: ${email}`);

    // Check if user already exists
    let user = await storage.getUserByEmail(email);

    if (user) {
      // Update existing user to Conversion Club member
      console.log(`DIRECT: Updating existing user ${email} to Conversion Club member`);
      await storage.updateUserAiClubStatus(user.id, true);

      // Note: updateUserAiClubStatus already handles the 100 token allocation
    } else {
      // Create new Conversion Club user
      console.log(`DIRECT: Creating new Conversion Club user: ${email}`);
      const userData = {
        email: email.toLowerCase().trim(),
        firstName: first_name || '',
        lastName: last_name || '',
        isAiClubMember: true,
        tokens: 100,
        stripeCustomerId: null
      };

      user = await storage.createUser(userData);
      console.log(`DIRECT: Created new Conversion Club user with ID: ${user.id}`);
    }

    // Add to Mailchimp (async, don't fail webhook if it fails)
    try {
      await addToMailchimpList(email, first_name || '', last_name || '');
      await tagMailchimpUser(email, ['Keplo User', 'Conversion Club Member']);
      console.log(`DIRECT: Added ${email} to Mailchimp with Conversion Club tags`);
    } catch (mailchimpError) {
      console.error("DIRECT: Mailchimp API error:", mailchimpError);
    }

    // Send welcome email (async, don't fail webhook if it fails)
    try {
      await sendEmail({
        to: email,
        subject: "Welcome to Keplo Conversion Club! 🎉",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 40px 20px; border-radius: 10px;">
            <h1 style="text-align: center; margin-bottom: 30px;">Welcome to Keplo Conversion Club!</h1>
            <p style="font-size: 18px; line-height: 1.6; margin-bottom: 20px;">Hi ${first_name || 'there'},</p>
            <p style="font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
              Congratulations! You're now part of the exclusive Keplo Conversion Club with premium access to:
            </p>
            <ul style="font-size: 16px; line-height: 1.8; margin: 20px 0; padding-left: 20px;">
              <li><strong>Exclusive AI Chatbot</strong> - Get instant insights from your analysis reports</li>
              <li><strong>100 Free Analysis Credits</strong> - Already added to your account</li>
              <li><strong>Priority Support</strong> - Skip the queue for help</li>
              <li><strong>Advanced Analytics</strong> - Deeper insights for Amazon optimization</li>
            </ul>
            <div style="text-align: center; margin: 30px 0;">
              <a href="https://keplo-analytics.replit.app/dashboard" style="background: #ffffff; color: #667eea; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">
                Access Your Dashboard
              </a>
            </div>
            <p style="font-size: 14px; line-height: 1.6; margin-top: 30px; text-align: center; opacity: 0.9;">
              Questions? Reply to this email or contact our support team.
            </p>
          </div>
        `
      });
      console.log(`DIRECT: Welcome email sent to ${email}`);
    } catch (emailError) {
      console.error("DIRECT: Email error:", emailError);
    }

    res.json({ 
      success: true, 
      message: "Conversion Club membership processed successfully",
      userId: user.id,
      email: user.email,
      tokens: user.tokens
    });

  } catch (error) {
    console.error("DIRECT: Zapier Conversion Club webhook error:", error);
    res.status(500).json({ message: "Failed to process Conversion Club membership" });
  }
});

// Root-level webhook routes for external access
app.post("/webhook", async (req: Request, res: Response) => {
  console.log("ROOT WEBHOOK REQUEST:", req.body);
  // Forward to main Conversion Club webhook handler
  try {
    const { email, first_name, last_name } = req.body;
    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    let user = await storage.getUserByEmail(email);
    if (user) {
      await storage.updateUserAiClubStatus(user.id, true);
      // Note: updateUserAiClubStatus already handles the 100 token allocation
    } else {
      const userData = {
        email: email.toLowerCase().trim(),
        firstName: first_name || '',
        lastName: last_name || '',
        isAiClubMember: true,
        tokens: 100,
        stripeCustomerId: null
      };
      user = await storage.createUser(userData);
    }

    res.json({ 
      success: true, 
      message: "Conversion Club membership processed",
      userId: user.id,
      tokens: user.tokens
    });
  } catch (error) {
    console.error("Root webhook error:", error);
    res.status(500).json({ message: "Processing failed" });
  }
});

app.get("/webhook", (req: Request, res: Response) => {
  res.json({ status: "OK", endpoint: "webhook", method: "POST" });
});

// Simple status endpoint that might bypass routing
app.get("/status", (req: Request, res: Response) => {
  res.json({ 
    online: true,
    timestamp: new Date().toISOString(),
    webhook: "/ai-club-webhook"
  });
});

// Alternative webhook with query params for testing
app.get("/ai-club-webhook", (req: Request, res: Response) => {
  console.log("GET webhook test received:", req.query);
  const { email } = req.query;

  if (email) {
    res.json({ 
      received: true,
      email: email,
      message: "Use POST method for actual processing",
      test: "successful"
    });
  } else {
    res.json({ 
      status: "ready",
      method: "POST required",
      body: "JSON with email field"
    });
  }
});

// Test endpoint for external connectivity
app.get("/webhook-test", (req: Request, res: Response) => {
  res.json({ 
    status: "OK", 
    message: "External webhook endpoint accessible",
    timestamp: new Date().toISOString(),
    endpoints: {
      aiClub: "/ai-club-webhook (POST)"
    }
  });
});

// Log ALL external requests to catch webhook attempts
app.use((req, res, next) => {
  // Log all non-asset requests to catch Zapier attempts
  if (!req.path.includes('.js') && !req.path.includes('.css') && !req.path.includes('.ico') && !req.path.includes('_next')) {
    console.log(`📡 EXTERNAL REQUEST: ${req.method} ${req.path}`);
    console.log(`User-Agent: ${req.headers['user-agent']}`);
    if (req.path.includes('webhook') || req.path.includes('zapier') || req.path.includes('ai-club')) {
      console.log(`🎯 WEBHOOK-RELATED REQUEST DETECTED`);
      console.log(`Headers:`, req.headers);
      console.log(`Body:`, req.body);
    }
  }
  next();
});

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  // Force production mode for API endpoints BEFORE route registration
  const originalEnv = app.get("env");

  // CRITICAL: Handle API requests first before any static serving
  app.use((req, res, next) => {
    const isApiRequest = req.path.startsWith('/api/') || 
                        req.path === '/webhook' || 
                        req.path.startsWith('/webhook/') ||
                        req.path === '/status';

    if (isApiRequest) {
      console.log(`🔄 API REQUEST DETECTED: ${req.method} ${req.path} - Processing in production mode`);

      // CRITICAL PRODUCTION FIX: Force response headers to prevent HTML fallback
      res.setHeader('Content-Type', 'application/json');

      // Set production mode temporarily for API processing
      app.set("env", "production");
      return next();
    }
    next();
  });

  // Register all routes (including API endpoints)
  const server = await registerRoutes(app);

  // Initialize WebSocket service for real-time updates
  WebSocketService.initialize(server);
  console.log('📡 WebSocket service initialized for real-time analysis updates');

  // Error handling middleware
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // CRITICAL PRODUCTION FIX: Add safety check before static serving  
  app.use((req, res, next) => {
    // If this is an API request that somehow got past route handlers, return 404 JSON
    const isApiRequest = req.path.startsWith('/api/') || 
                        req.path === '/webhook' || 
                        req.path.startsWith('/webhook/') ||
                        req.path === '/status';

    if (isApiRequest) {
      console.log(`❌ API REQUEST LEAKED TO STATIC SERVING: ${req.method} ${req.path}`);
      return res.status(404).json({ error: 'API endpoint not found', path: req.path, method: req.method });
    }
    next();
  });

  // Setup Vite or static serving based on environment (AFTER API routes)
  if (originalEnv === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // Restore original environment
  app.set("env", originalEnv);

  async function runStartupMigrations() {
    try {
      await pool.query(`ALTER TABLE brief_elements ADD COLUMN IF NOT EXISTS designer_notes TEXT`);
      await pool.query(`ALTER TABLE brief_elements ADD COLUMN IF NOT EXISTS image_display_settings JSONB DEFAULT NULL`);
      console.log('✅ Startup migrations: designer_notes and image_display_settings columns ensured');
    } catch (err) {
      console.error('⚠️ Startup migration warning (columns):', err);
    }

    try {
      await pool.query(`
        CREATE UNIQUE INDEX IF NOT EXISTS idx_saved_ideas_element_prompt
        ON saved_ideas (element_id, prompt)
      `);
      console.log('✅ Startup migrations: saved_ideas unique index ensured');
    } catch (err) {
      console.error('⚠️ Startup migration warning (saved_ideas index):', err);
    }

    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS element_feedback_history (
          id SERIAL PRIMARY KEY,
          element_id INTEGER NOT NULL REFERENCES brief_elements(id) ON DELETE CASCADE,
          feedback TEXT NOT NULL,
          created_at TIMESTAMP DEFAULT NOW()
        )
      `);
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_element_feedback_history_element
        ON element_feedback_history (element_id)
      `);
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_element_feedback_history_created
        ON element_feedback_history (created_at)
      `);
      console.log('✅ Startup migrations: element_feedback_history table ensured');
    } catch (err) {
      console.error('⚠️ Startup migration warning (element_feedback_history):', err);
    }

    try {
      await pool.query(`ALTER TABLE brand_guidelines ADD COLUMN IF NOT EXISTS initial_brand_guidelines JSONB`);
      await pool.query(`ALTER TABLE brand_guidelines ADD COLUMN IF NOT EXISTS is_user_modified BOOLEAN NOT NULL DEFAULT false`);
      console.log('✅ Startup migrations: brand_guidelines initial/user-modified columns ensured');
    } catch (err) {
      console.error('⚠️ Startup migration warning (brand_guidelines columns):', err);
    }

    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS edit_reference_images (
          id SERIAL PRIMARY KEY,
          brief_id INTEGER NOT NULL,
          element_id INTEGER,
          user_id VARCHAR NOT NULL,
          image_url VARCHAR NOT NULL,
          original_filename VARCHAR,
          created_at TIMESTAMP DEFAULT NOW()
        )
      `);
      await pool.query(`CREATE INDEX IF NOT EXISTS idx_edit_reference_images_brief ON edit_reference_images(brief_id)`);
      console.log('✅ Startup migrations: edit_reference_images table ensured');
    } catch (err) {
      console.error('⚠️ Startup migration warning (edit_reference_images):', err);
    }

    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS edit_instructions_history (
          id SERIAL PRIMARY KEY,
          brief_id INTEGER NOT NULL,
          element_id INTEGER NOT NULL,
          user_id VARCHAR NOT NULL,
          instructions TEXT NOT NULL,
          image_url VARCHAR,
          created_at TIMESTAMP DEFAULT NOW()
        )
      `);
      await pool.query(`CREATE INDEX IF NOT EXISTS idx_edit_instructions_history_element ON edit_instructions_history(element_id)`);
      await pool.query(`CREATE INDEX IF NOT EXISTS idx_edit_instructions_history_brief ON edit_instructions_history(brief_id)`);
      console.log('✅ Startup migrations: edit_instructions_history table ensured');
    } catch (err) {
      console.error('⚠️ Startup migration warning (edit_instructions_history):', err);
    }

    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS image_annotations (
          id SERIAL PRIMARY KEY,
          brief_id INTEGER NOT NULL,
          element_id INTEGER NOT NULL REFERENCES brief_elements(id) ON DELETE CASCADE,
          image_url TEXT NOT NULL,
          is_starred BOOLEAN DEFAULT false,
          comment TEXT,
          user_id TEXT NOT NULL,
          created_at TIMESTAMP DEFAULT NOW(),
          updated_at TIMESTAMP DEFAULT NOW()
        )
      `);
      await pool.query(`CREATE INDEX IF NOT EXISTS idx_image_annotations_element ON image_annotations(element_id)`);
      await pool.query(`CREATE INDEX IF NOT EXISTS idx_image_annotations_brief ON image_annotations(brief_id)`);
      await pool.query(`CREATE UNIQUE INDEX IF NOT EXISTS idx_image_annotations_element_url ON image_annotations(element_id, image_url)`);
      console.log('✅ Startup migrations: image_annotations table ensured');
    } catch (err) {
      console.error('⚠️ Startup migration warning (image_annotations):', err);
    }

    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS reference_images (
          id SERIAL PRIMARY KEY,
          brief_id INTEGER NOT NULL,
          scope VARCHAR NOT NULL,
          element_id INTEGER,
          image_url VARCHAR NOT NULL,
          s3_key VARCHAR,
          original_filename VARCHAR,
          user_id VARCHAR NOT NULL,
          created_at TIMESTAMP DEFAULT NOW()
        )
      `);
      await pool.query(`CREATE INDEX IF NOT EXISTS idx_reference_images_brief_scope ON reference_images(brief_id, scope)`);
      await pool.query(`CREATE INDEX IF NOT EXISTS idx_reference_images_user ON reference_images(user_id)`);
      console.log('✅ Startup migrations: reference_images table ensured');
    } catch (err) {
      console.error('⚠️ Startup migration warning (reference_images):', err);
    }

    try {
      await pool.query(`ALTER TABLE design_briefs ADD COLUMN IF NOT EXISTS pushed_from_user_id VARCHAR`);
      await pool.query(`ALTER TABLE design_briefs ADD COLUMN IF NOT EXISTS pushed_from_email VARCHAR`);
      await pool.query(`ALTER TABLE design_briefs ADD COLUMN IF NOT EXISTS product_summary TEXT`);
      console.log('✅ Startup migrations: pushed_from + product_summary columns added to design_briefs');
    } catch (err) {
      console.error('⚠️ Startup migration warning (pushed_from columns):', err);
    }

    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS cc_notifications (
          id SERIAL PRIMARY KEY,
          user_id TEXT NOT NULL,
          type TEXT NOT NULL,
          title TEXT NOT NULL,
          message TEXT,
          reference_type TEXT,
          reference_id INTEGER,
          is_read BOOLEAN NOT NULL DEFAULT false,
          created_at TIMESTAMP DEFAULT NOW()
        )
      `);
      await pool.query(`CREATE INDEX IF NOT EXISTS idx_cc_notifications_user ON cc_notifications(user_id)`);
      await pool.query(`CREATE INDEX IF NOT EXISTS idx_cc_notifications_user_read ON cc_notifications(user_id, is_read)`);
      console.log('✅ Startup migrations: cc_notifications table ensured');
    } catch (err) {
      console.error('⚠️ Startup migration warning (cc_notifications):', err);
    }

    try {
      await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS cc_onboarding_checklist JSONB`);
      console.log('✅ Startup migrations: cc_onboarding_checklist column ensured');
    } catch (err) {
      console.error('⚠️ Startup migration warning (cc_onboarding_checklist):', err);
    }
  }

  await runStartupMigrations();

  async function startServer() {
    const isProduction = process.env.NODE_ENV === 'production';
    const PORT = parseInt(process.env.PORT || (isProduction ? '5000' : '5000'), 10);

    try {
      await new Promise<void>((resolve, reject) => {
        const testServer = server.listen(PORT, "0.0.0.0", () => {
          console.log(`🚀 Server running on port ${PORT} (${isProduction ? 'production' : 'development'})`);
          console.log(`📱 Access your app at: http://localhost:${PORT}`);
          console.log(`🌍 External access: http://0.0.0.0:${PORT}`);
          resolve();
        });

        testServer.on('error', (err: any) => {
          if (err.code === 'EADDRINUSE') {
            console.log(`⚠️  Port ${PORT} is in use, trying port ${PORT + 1}...`);
            testServer.close();

            const altServer = server.listen(PORT + 1, "0.0.0.0", () => {
              console.log(`🚀 Server running on alternate port ${PORT + 1}`);
              console.log(`📱 Access your app at: http://localhost:${PORT + 1}`);
              resolve();
            });

            altServer.on('error', reject);
          } else {
            reject(err);
          }
        });
      });

      // Initialize background services after server starts
      console.log("🔄 Initializing background services...");
      backgroundTimeoutProcessor.start();
      startMonthlyCreditsScheduler();
      startCcWaitlistScheduler();
      startWeeklyDigestScheduler();

      // Start N8N completion monitor
      console.log("🔍 Starting N8N completion monitor...");
      // Assuming n8nMonitor is imported and available, like this:
      // import { n8nMonitor } from './n8n-monitor';
      // n8nMonitor.startMonitoring();
      // For now, as it's not explicitly imported or defined, this line is commented out.
      // If it's intended to be used, ensure it's properly imported.
      // If n8nMonitor is not meant to be started here, remove or comment out this block.
      // For the purpose of fixing the provided snippet, we'll assume it's a placeholder
      // that needs its module to be imported if it's meant to be used.
      // Let's assume it's meant to be started. If an error occurs, it will be caught below.
      try {
        const { n8nMonitor } = await import('./n8n-completion-monitor');
        console.log("🔍 Starting N8N completion monitor...");
        n8nMonitor.startMonitoring();
      } catch (monitorError) {
        console.error("❌ Failed to initialize N8N monitor:", monitorError);
      }

      // Start Google Sheets sync scheduler
      try {
        startGoogleSheetsScheduler();
        console.log('✅ Google Sheets scheduler started successfully');
      } catch (error) {
        console.error('Failed to start Google Sheets scheduler:', error);
      }

      // Start Token Security Audit scheduler
      try {
        const { initializeTokenSecurityScheduler } = await import('./token-security-scheduler');
        initializeTokenSecurityScheduler();
        console.log('✅ Token Security scheduler started successfully');
      } catch (error) {
        console.error('Failed to start Token Security scheduler:', error);
      }

      // Start Stripe webhook monitor for payment reconciliation
      try {
        stripeWebhookMonitor.start();
        console.log('✅ Stripe webhook monitor started successfully');
      } catch (error) {
        console.error('Failed to start Stripe webhook monitor:', error);
      }

      console.log("✅ All background services started successfully");

    } catch (error) {
      console.error('❌ Failed to start server:', error);
      process.exit(1);
    }
  }

  process.on('uncaughtException', (err) => {
    console.error('💥 Uncaught Exception:', err);
  });

  process.on('unhandledRejection', (reason) => {
    console.error('💥 Unhandled Rejection:', reason);
  });

  startServer();

})();