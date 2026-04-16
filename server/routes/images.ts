import type { Request, Response } from "express";
import { storage } from "../storage";
import { getUserImageSubscription, createImageSubscription } from "../db/imageSubscriptions";
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2023-10-16' });

// Plan configurations
const PLAN_CONFIGS = {
  starter: {
    priceId: process.env.STRIPE_PRICE_ID_STARTER || 'price_starter_main_images',
    price: 39700, // $397 in cents
    productsIncluded: 1,
    imagesPerMonth: 2,
  },
  growth: {
    priceId: process.env.STRIPE_PRICE_ID_GROWTH || 'price_growth_main_images',
    price: 69700, // $697 in cents
    productsIncluded: 3,
    imagesPerMonth: 6,
  },
  scale: {
    priceId: process.env.STRIPE_PRICE_ID_SCALE || 'price_scale_main_images',
    price: 129700, // $1297 in cents
    productsIncluded: 10,
    imagesPerMonth: 20,
  },
};

// Get user's image subscription status
export async function getImageSubscription(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const userId = req.user.id;
    const subscription = await getUserImageSubscription(userId);
    
    res.json({ 
      hasSubscription: !!subscription,
      subscription: subscription || null,
      onboardingCompleted: !!subscription
    });
  } catch (error) {
    console.error("Error fetching image subscription:", error);
    res.status(500).json({ message: "Failed to fetch subscription status" });
  }
}

// Get user's image projects (placeholder)
export async function getImageProjects(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    // Placeholder response for Step 1
    res.json({
      projects: [],
      totalProjects: 0,
      activeProjects: 0,
      completedProjects: 0,
      message: "Step 4 implementation - project management coming soon"
    });
  } catch (error) {
    console.error("Error fetching image projects:", error);
    res.status(500).json({ message: "Failed to fetch projects" });
  }
}

// Create new subscription
export async function createSubscription(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const { planType } = req.body;
    
    if (!planType || !PLAN_CONFIGS[planType as keyof typeof PLAN_CONFIGS]) {
      return res.status(400).json({ error: 'Invalid plan type' });
    }

    const user = req.user;
    const planConfig = PLAN_CONFIGS[planType as keyof typeof PLAN_CONFIGS];

    // Check if user already has active subscription
    const existingSubscription = await getUserImageSubscription(user.id);
    if (existingSubscription) {
      return res.status(400).json({ error: 'User already has active subscription' });
    }

    // Ensure user has Stripe customer ID
    let customerId = user.stripeCustomerId;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        name: `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email,
      });
      customerId = customer.id;
      // Update user with customer ID
      await storage.updateStripeCustomerId(user.id, customerId);
    }

    // Create Stripe subscription
    const stripeSubscription = await stripe.subscriptions.create({
      customer: customerId,
      items: [{ price: planConfig.priceId }],
      payment_behavior: 'default_incomplete',
      payment_settings: { save_default_payment_method: 'on_subscription' },
      expand: ['latest_invoice.payment_intent'],
    });

    const invoice = stripeSubscription.latest_invoice as Stripe.Invoice;
    const paymentIntent = invoice.payment_intent as Stripe.PaymentIntent;

    res.json({
      subscriptionId: stripeSubscription.id,
      clientSecret: paymentIntent.client_secret,
      status: stripeSubscription.status,
    });

  } catch (error) {
    console.error('Error creating subscription:', error);
    res.status(500).json({ error: 'Failed to create subscription' });
  }
}

// Cancel subscription
export async function cancelSubscription(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const subscription = await getUserImageSubscription(req.user.id);
    if (!subscription) {
      return res.status(404).json({ error: 'No active subscription found' });
    }

    // Cancel at period end
    await stripe.subscriptions.update(subscription.stripeSubscriptionId!, {
      cancel_at_period_end: true,
    });

    res.json({ message: 'Subscription will be cancelled at period end' });

  } catch (error) {
    console.error('Error cancelling subscription:', error);
    res.status(500).json({ error: 'Failed to cancel subscription' });
  }
}