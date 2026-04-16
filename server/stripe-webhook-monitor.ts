import { storage } from "./storage";
import { stripe, stripeEnabled } from "./services/stripe";
import { sendEmail } from "./services/email";

/**
 * Stripe Webhook Reliability Monitor
 * 
 * This system provides:
 * 1. Automatic payment reconciliation
 * 2. Failed webhook detection and recovery
 * 3. Payment status monitoring
 * 4. Alert system for webhook failures
 */

interface PaymentReconciliationResult {
  processed: number;
  failed: number;
  errors: string[];
  recovered: Array<{
    paymentIntentId: string;
    userId: string;
    tokensAdded: number;
    amount: number;
  }>;
}

export class StripeWebhookMonitor {
  private static instance: StripeWebhookMonitor;
  private isRunning = false;

  static getInstance(): StripeWebhookMonitor {
    if (!StripeWebhookMonitor.instance) {
      StripeWebhookMonitor.instance = new StripeWebhookMonitor();
    }
    return StripeWebhookMonitor.instance;
  }

  /**
   * Start the monitoring system - runs every 10 minutes
   */
  public startMonitoring(): void {
    if (this.isRunning) {
      console.log("🔄 Stripe webhook monitor already running");
      return;
    }

    console.log("🚀 Starting Stripe webhook reliability monitor");
    this.isRunning = true;

    // Run immediately on start
    this.reconcilePayments();

    // Then run every 10 minutes
    setInterval(() => {
      this.reconcilePayments();
    }, 10 * 60 * 1000); // 10 minutes
  }

  /**
   * Main reconciliation function - checks for payment sync issues
   */
  private async reconcilePayments(): Promise<void> {
    try {
      console.log("🔍 Starting payment reconciliation check...");
      
      const result = await this.checkPendingPayments();
      
      if (result.recovered.length > 0) {
        await this.sendRecoveryAlert(result);
      }
      
      console.log(`✅ Payment reconciliation complete: ${result.processed} checked, ${result.recovered.length} recovered`);
      
    } catch (error) {
      console.error("❌ Payment reconciliation failed:", error);
      await this.sendErrorAlert(error as Error);
    }
  }

  /**
   * Check all pending payments and reconcile with Stripe
   */
  private async checkPendingPayments(): Promise<PaymentReconciliationResult> {
    const result: PaymentReconciliationResult = {
      processed: 0,
      failed: 0,
      errors: [],
      recovered: []
    };

    // Check if Stripe is enabled before proceeding
    if (!stripe || !stripeEnabled) {
      console.log("⚠️ Stripe not configured - skipping payment reconciliation");
      return result;
    }

    // Use local variable to ensure TypeScript knows stripe is non-null in this block
    const stripeClient = stripe;

    try {
      // Get all pending payments from the last 7 days
      const pendingPayments = await storage.getPendingTokenPurchases(7);
      
      console.log(`🔍 Found ${pendingPayments.length} pending payments to check`);
      
      for (const purchase of pendingPayments) {
        result.processed++;
        
        try {
          // CRITICAL FIX: Handle purchases without payment intent IDs
          if (!purchase.stripePaymentIntentId || purchase.stripePaymentIntentId === '') {
            console.log(`⚠️ Purchase ${purchase.id} has no payment intent ID`);
            
            // If we have a session ID, try to recover through that
            if (purchase.stripeSessionId) {
              console.log(`🔍 Attempting recovery via session ID: ${purchase.stripeSessionId}`);
              try {
                const session = await stripeClient.checkout.sessions.retrieve(purchase.stripeSessionId);
                if (session.payment_intent) {
                  const paymentIntentId = typeof session.payment_intent === 'string' 
                    ? session.payment_intent 
                    : session.payment_intent.id;
                  
                  // Update the purchase with the payment intent ID
                  await storage.updateTokenPurchasePaymentIntent(purchase.id, paymentIntentId);
                  console.log(`✅ Recovered payment intent ID ${paymentIntentId} from session`);
                  
                  // Now check the payment intent
                  const paymentIntent = await stripeClient.paymentIntents.retrieve(paymentIntentId);
                  
                  if (paymentIntent.status === 'succeeded' && paymentIntent.amount_received > 0) {
                    console.log(`🔧 RECOVERING PAYMENT: ${paymentIntent.id}`);
                    await this.recoverSuccessfulPayment(purchase, paymentIntent);
                    
                    result.recovered.push({
                      paymentIntentId: paymentIntent.id,
                      userId: purchase.userId,
                      tokensAdded: purchase.tokensAdded,
                      amount: parseFloat(purchase.amount)
                    });
                  } else if (paymentIntent.status === 'requires_payment_method' || 
                            paymentIntent.status === 'canceled') {
                    console.log(`❌ Payment failed via session: ${paymentIntent.status}`);
                    await storage.updateTokenPurchaseStatus(purchase.id, 'failed');
                  }
                }
              } catch (sessionError) {
                console.error(`❌ Failed to recover via session ${purchase.stripeSessionId}:`, sessionError);
                // Mark as failed after 24 hours with no payment intent
                const purchaseAge = purchase.createdAt ? Date.now() - new Date(purchase.createdAt).getTime() : 0;
                if (purchaseAge > 24 * 60 * 60 * 1000) {
                  console.log(`❌ Purchase ${purchase.id} is over 24 hours old with no payment - marking as failed`);
                  await storage.updateTokenPurchaseStatus(purchase.id, 'failed');
                }
              }
            } else {
              // No session ID either - check age and fail if too old
              const purchaseAge = purchase.createdAt ? Date.now() - new Date(purchase.createdAt).getTime() : 0;
              if (purchaseAge > 24 * 60 * 60 * 1000) {
                console.log(`❌ Purchase ${purchase.id} is over 24 hours old with no payment info - marking as failed`);
                await storage.updateTokenPurchaseStatus(purchase.id, 'failed');
              } else {
                console.log(`⏳ Purchase ${purchase.id} is waiting for payment info (${Math.round(purchaseAge / 1000 / 60)} minutes old)`);
              }
            }
            continue;
          }
          
          const paymentIntent = await stripeClient.paymentIntents.retrieve(purchase.stripePaymentIntentId);
          
          console.log(`💳 Checking payment ${paymentIntent.id}: Status=${paymentIntent.status}, AmountReceived=${paymentIntent.amount_received}`);
          
          if (paymentIntent.status === 'succeeded' && paymentIntent.amount_received > 0) {
            // Payment succeeded but wasn't processed - recover it
            console.log(`🔧 RECOVERING PAYMENT: ${paymentIntent.id}`);
            
            await this.recoverSuccessfulPayment(purchase, paymentIntent);
            
            result.recovered.push({
              paymentIntentId: paymentIntent.id,
              userId: purchase.userId,
              tokensAdded: purchase.tokensAdded,
              amount: parseFloat(purchase.amount)
            });
            
          } else if (paymentIntent.status === 'requires_payment_method' || 
                     (paymentIntent.status === 'canceled' && paymentIntent.amount_received === 0)) {
            // Payment failed - mark as failed
            console.log(`❌ MARKING FAILED: ${paymentIntent.id} (Status: ${paymentIntent.status})`);
            await storage.updateTokenPurchaseStatus(purchase.id, 'failed');
          }
          
        } catch (stripeError) {
          console.error(`❌ Error checking payment ${purchase.stripePaymentIntentId}:`, stripeError);
          result.errors.push(`Payment ${purchase.stripePaymentIntentId}: ${stripeError}`);
          result.failed++;
        }
      }
      
    } catch (error) {
      console.error("❌ Error in payment reconciliation:", error);
      result.errors.push(`General error: ${error}`);
    }
    
    return result;
  }

  /**
   * Recover a successful payment that wasn't processed by webhooks
   */
  private async recoverSuccessfulPayment(purchase: any, paymentIntent: any): Promise<void> {
    try {
      // CRITICAL: Use idempotent fulfillment to prevent double-credit
      const result = await storage.fulfillTokenPurchase(purchase.id, {
        paymentIntentId: paymentIntent.id,
      });

      if (result.alreadyFulfilled) {
        console.log(`✅ Purchase ${purchase.id} was already fulfilled by webhook (idempotent skip)`);
        return;
      }

      if (!result.success) {
        console.log(`❌ Failed to fulfill purchase ${purchase.id} in recovery`);
        return;
      }

      // Tokens are now added atomically inside fulfillTokenPurchase - no separate addition needed
      console.log(`🎉 RECOVERED: Purchase ${purchase.id} fulfilled with ${purchase.tokensAdded} tokens`);

      // Send recovery confirmation email
      const user = await storage.getUser(purchase.userId);
      if (user) {
        await this.sendRecoveryEmail(user, purchase, paymentIntent);
      }

    } catch (error) {
      console.error(`❌ Error recovering payment ${purchase.stripePaymentIntentId}:`, error);
      throw error;
    }
  }

  /**
   * Send recovery confirmation email to user
   */
  private async sendRecoveryEmail(user: any, purchase: any, paymentIntent: any): Promise<void> {
    try {
      await sendEmail({
        to: user.email,
        subject: "Payment Processing Complete - Tokens Added",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px;">
            <h1 style="color: #059669; margin-bottom: 30px;">Payment Processed Successfully</h1>
            
            <p style="font-size: 16px; color: #374151; margin-bottom: 20px;">
              Your payment has been processed and tokens have been added to your account.
            </p>
            
            <div style="background-color: #F3F4F6; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3 style="color: #1F2937; margin-top: 0;">Payment Details:</h3>
              <p style="margin: 5px 0;"><strong>Payment ID:</strong> ${paymentIntent.id}</p>
              <p style="margin: 5px 0;"><strong>Amount:</strong> $${(paymentIntent.amount / 100).toFixed(2)} USD</p>
              <p style="margin: 5px 0;"><strong>Tokens Added:</strong> ${purchase.tokensAdded}</p>
              <p style="margin: 5px 0;"><strong>Current Balance:</strong> ${user.tokens + purchase.tokensAdded} tokens</p>
            </div>
            
            <p style="font-size: 14px; color: #6B7280; margin-top: 30px;">
              We apologize for any delay in processing. Your tokens are now available for use.
            </p>
            
            <div style="text-align: center; margin-top: 30px;">
              <a href="https://keploscraper.com/dashboard" 
                 style="background-color: #059669; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
                Go to Dashboard
              </a>
            </div>
          </div>
        `
      });
    } catch (error) {
      console.error("❌ Failed to send recovery email:", error);
    }
  }

  /**
   * Send alert about recovered payments to admin
   */
  private async sendRecoveryAlert(result: PaymentReconciliationResult): Promise<void> {
    try {
      const totalRecovered = result.recovered.reduce((sum, p) => sum + p.amount, 0);
      const totalTokens = result.recovered.reduce((sum, p) => sum + p.tokensAdded, 0);

      await sendEmail({
        to: "dorian@keplo.com",
        subject: `[ALERT] Stripe Webhook Recovery: ${result.recovered.length} Payments Recovered`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h1 style="color: #DC2626;">Stripe Webhook Recovery Alert</h1>
            
            <p>The automated payment reconciliation system has recovered payments that failed to process through webhooks:</p>
            
            <div style="background-color: #FEF2F2; padding: 15px; border-radius: 6px; margin: 20px 0;">
              <h3>Recovery Summary:</h3>
              <ul>
                <li><strong>Payments Recovered:</strong> ${result.recovered.length}</li>
                <li><strong>Total Revenue:</strong> $${totalRecovered.toFixed(2)}</li>
                <li><strong>Total Tokens:</strong> ${totalTokens}</li>
              </ul>
            </div>
            
            <h3>Recovered Payments:</h3>
            <ul>
              ${result.recovered.map(p => `
                <li>Payment ${p.paymentIntentId}: $${p.amount.toFixed(2)} → ${p.tokensAdded} tokens (User: ${p.userId})</li>
              `).join('')}
            </ul>
            
            <p style="color: #DC2626; font-weight: bold;">
              This indicates webhook delivery failures. Please investigate Stripe webhook configuration.
            </p>
          </div>
        `
      });
    } catch (error) {
      console.error("❌ Failed to send recovery alert:", error);
    }
  }

  /**
   * Send error alert to admin
   */
  private async sendErrorAlert(error: Error): Promise<void> {
    try {
      await sendEmail({
        to: "dorian@keplo.com",
        subject: "[CRITICAL] Stripe Webhook Monitor Error",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h1 style="color: #DC2626;">Stripe Webhook Monitor Error</h1>
            
            <p>The automated payment reconciliation system encountered an error:</p>
            
            <div style="background-color: #FEF2F2; padding: 15px; border-radius: 6px; margin: 20px 0;">
              <pre style="color: #DC2626; font-size: 12px; overflow-x: auto;">${error.message}\n\n${error.stack}</pre>
            </div>
            
            <p style="color: #DC2626; font-weight: bold;">
              Manual intervention may be required to ensure payment processing reliability.
            </p>
          </div>
        `
      });
    } catch (emailError) {
      console.error("❌ Failed to send error alert:", emailError);
    }
  }

  /**
   * Start the monitoring system - runs every 10 minutes
   */
  public start(): void {
    if (this.isRunning) {
      console.log("🔄 Stripe webhook monitor already running");
      return;
    }

    console.log("🚀 Starting Stripe webhook reliability monitor");
    this.isRunning = true;

    // Run immediately on start
    this.reconcilePayments();

    // Then run every 10 minutes
    setInterval(() => {
      this.reconcilePayments();
    }, 10 * 60 * 1000); // 10 minutes
  }

  /**
   * Manual reconciliation trigger for admin use
   */
  public async triggerManualReconciliation(): Promise<PaymentReconciliationResult> {
    console.log("🔧 Manual payment reconciliation triggered");
    return await this.checkPendingPayments();
  }
}

// Export singleton instance
export const stripeWebhookMonitor = StripeWebhookMonitor.getInstance();