import type { Response } from 'express';
import Stripe from 'stripe';
import { createImageSubscription, updateSubscriptionStatus, getUserByStripeCustomerId } from '../db/imageSubscriptions';

const stripeKey = process.env.STRIPE_SECRET_KEY;
const stripe = stripeKey ? new Stripe(stripeKey, { apiVersion: '2025-08-27.basil' }) : null;

export async function handleImageSubscriptionWebhook(res: Response, event: Stripe.Event) {
  try {
    switch (event.type) {
      case 'invoice.payment_succeeded': {
        const invoice = event.data.object as Stripe.Invoice;
        if ((invoice as any).subscription) {
          await handleSuccessfulPayment(invoice);
        }
        break;
      }

      case 'customer.subscription.created': {
        const subscription = event.data.object as Stripe.Subscription;
        await handleSubscriptionCreated(subscription);
        break;
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription;
        await handleSubscriptionUpdated(subscription);
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        await updateSubscriptionStatus(subscription.id, 'cancelled');
        break;
      }

      default:
        console.log(`Unhandled image subscription event type: ${event.type}`);
    }

    res.json({ received: true });
  } catch (error) {
    console.error('Error processing image subscription webhook:', error);
    res.status(500).send('Webhook processing failed');
  }
}

async function handleSuccessfulPayment(invoice: Stripe.Invoice) {
  console.log('Image subscription payment succeeded:', invoice.id);
  // Additional payment processing logic can be added here
}

async function handleSubscriptionCreated(stripeSubscription: Stripe.Subscription) {
  const user = await getUserByStripeCustomerId(stripeSubscription.customer as string);
  if (!user) {
    console.error('User not found for customer:', stripeSubscription.customer);
    return;
  }

  const priceId = stripeSubscription.items.data[0].price.id;
  const planType = getPlanTypeFromPriceId(priceId);
  const planConfig = getPlanConfig(planType);

  if (!planConfig) {
    console.error('Unknown plan configuration for price ID:', priceId);
    return;
  }

  const subscriptionAny = stripeSubscription as any;
  await createImageSubscription({
    userId: user.id,
    planType,
    stripeSubscriptionId: stripeSubscription.id,
    monthlyPrice: planConfig.price,
    productsIncluded: planConfig.productsIncluded,
    imagesPerMonth: planConfig.imagesPerMonth,
    currentPeriodStart: new Date((subscriptionAny.current_period_start || Date.now() / 1000) * 1000),
    currentPeriodEnd: new Date((subscriptionAny.current_period_end || Date.now() / 1000) * 1000),
  });

  console.log(`Image subscription created for user ${user.id}, plan: ${planType}`);
}

async function handleSubscriptionUpdated(subscription: Stripe.Subscription) {
  await updateSubscriptionStatus(subscription.id, subscription.status);
  console.log(`Image subscription ${subscription.id} updated to status: ${subscription.status}`);
}

function getPlanTypeFromPriceId(priceId: string): 'starter' | 'growth' | 'scale' {
  if (priceId === process.env.STRIPE_PRICE_ID_STARTER) return 'starter';
  if (priceId === process.env.STRIPE_PRICE_ID_GROWTH) return 'growth';
  if (priceId === process.env.STRIPE_PRICE_ID_SCALE) return 'scale';
  
  // Fallback for development/testing
  if (priceId === 'price_starter_main_images') return 'starter';
  if (priceId === 'price_growth_main_images') return 'growth';
  if (priceId === 'price_scale_main_images') return 'scale';
  
  throw new Error(`Unknown price ID: ${priceId}`);
}

function getPlanConfig(planType: string) {
  const configs = {
    starter: { price: 39700, productsIncluded: 1, imagesPerMonth: 2 },
    growth: { price: 69700, productsIncluded: 3, imagesPerMonth: 6 },
    scale: { price: 129700, productsIncluded: 10, imagesPerMonth: 20 },
  };
  return configs[planType as keyof typeof configs];
}