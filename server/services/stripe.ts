import Stripe from "stripe";

const stripeKey = process.env.STRIPE_SECRET_KEY;
let stripe: Stripe | null = null;
let stripeEnabled = false;

if (!stripeKey) {
  console.warn('⚠️ STRIPE_SECRET_KEY environment variable is not set');
  console.warn('⚠️ Stripe payment features will be disabled');
} else if (stripeKey.startsWith('AIzaSy')) {
  console.error('❌ STRIPE_SECRET_KEY appears to be a Google API key, not a Stripe key');
  console.error('❌ Stripe keys should start with "sk_test_" for test mode or "sk_live_" for production');
  console.warn('⚠️ Stripe payment features will be disabled due to invalid key');
} else if (!stripeKey.startsWith('sk_')) {
  console.error('❌ STRIPE_SECRET_KEY has invalid format. It should start with "sk_test_" or "sk_live_"');
  console.warn('⚠️ Stripe payment features will be disabled due to invalid key format');
} else {
  try {
    stripe = new Stripe(stripeKey, {
      apiVersion: "2025-08-27.basil",
    });
    stripeEnabled = true;
    const mode = stripeKey.startsWith('sk_test_') ? 'TEST' : 'LIVE';
    console.log(`✅ Stripe initialized in ${mode} mode (key: ${stripeKey.substring(0, 12)}...)`);
  } catch (error) {
    console.error('❌ Failed to initialize Stripe:', error);
    console.warn('⚠️ Stripe payment features will be disabled');
  }
}

function ensureStripe(): Stripe {
  if (!stripe || !stripeEnabled) {
    throw new Error('Stripe is not configured. Please check your STRIPE_SECRET_KEY environment variable.');
  }
  return stripe;
}

export async function createPaymentIntent(amount: number, customerId?: string): Promise<Stripe.PaymentIntent> {
  const s = ensureStripe();
  return await s.paymentIntents.create({
    amount: Math.round(amount * 100),
    currency: "usd",
    customer: customerId,
    metadata: {
      type: "token_purchase"
    }
  });
}

export async function createCustomer(email: string, name?: string): Promise<Stripe.Customer> {
  const s = ensureStripe();
  return await s.customers.create({
    email,
    name,
    metadata: {
      source: "keplo_platform"
    }
  });
}

export async function getOrCreateCustomer(email: string, name?: string, existingCustomerId?: string | null): Promise<Stripe.Customer> {
  const s = ensureStripe();
  
  if (existingCustomerId) {
    try {
      const customer = await s.customers.retrieve(existingCustomerId);
      if (!customer.deleted) {
        return customer as Stripe.Customer;
      }
    } catch (error) {
      console.log(`⚠️ Customer ${existingCustomerId} not found, creating new one`);
    }
  }
  
  const existingCustomers = await s.customers.list({ email, limit: 1 });
  if (existingCustomers.data.length > 0) {
    return existingCustomers.data[0];
  }
  
  return await createCustomer(email, name);
}

export async function retrieveCustomer(customerId: string): Promise<Stripe.Customer | null> {
  const s = ensureStripe();
  try {
    const customer = await s.customers.retrieve(customerId);
    if (customer.deleted) return null;
    return customer as Stripe.Customer;
  } catch {
    return null;
  }
}

export interface CheckoutSessionParams {
  customerId: string;
  userId: string;
  purchaseId: number;
  tokens: number;
  amount: number;
  successUrl: string;
  cancelUrl: string;
  userEmail: string;
}

export async function createTokenCheckoutSession(params: CheckoutSessionParams): Promise<Stripe.Checkout.Session> {
  const s = ensureStripe();
  const idempotencyKey = `checkout_${params.userId}_${params.purchaseId}`;
  
  return await s.checkout.sessions.create({
    customer: params.customerId,
    mode: 'payment',
    payment_method_types: ['card'],
    customer_update: {
      name: 'auto',
      address: 'auto',
    },
    tax_id_collection: {
      enabled: true,
    },
    line_items: [{
      price_data: {
        currency: 'usd',
        unit_amount: Math.round(params.amount * 100),
        product_data: {
          name: `${params.tokens} Analysis Tokens`,
          description: `Purchase of ${params.tokens} tokens for product analysis`,
        },
      },
      quantity: 1,
    }],
    metadata: {
      type: 'token_purchase',
      userId: params.userId,
      purchaseId: params.purchaseId.toString(),
      tokens: params.tokens.toString(),
    },
    invoice_creation: {
      enabled: true,
      invoice_data: {
        metadata: {
          type: 'token_purchase',
          userId: params.userId,
        },
      },
    },
    success_url: params.successUrl,
    cancel_url: params.cancelUrl,
  }, {
    idempotencyKey,
  });
}

export async function createBillingPortalSession(customerId: string, returnUrl: string): Promise<Stripe.BillingPortal.Session> {
  const s = ensureStripe();
  return await s.billingPortal.sessions.create({
    customer: customerId,
    return_url: returnUrl,
  });
}

export async function getCustomerInvoices(customerId: string, limit = 10): Promise<Stripe.Invoice[]> {
  const s = ensureStripe();
  const invoices = await s.invoices.list({
    customer: customerId,
    limit,
    status: 'paid',
  });
  return invoices.data;
}

export async function getInvoice(invoiceId: string): Promise<Stripe.Invoice | null> {
  const s = ensureStripe();
  try {
    return await s.invoices.retrieve(invoiceId);
  } catch {
    return null;
  }
}

export async function retrieveCheckoutSession(sessionId: string): Promise<Stripe.Checkout.Session> {
  const s = ensureStripe();
  return await s.checkout.sessions.retrieve(sessionId, {
    expand: ['payment_intent', 'invoice'],
  });
}

export function constructWebhookEvent(payload: Buffer, signature: string, secret: string): Stripe.Event {
  const s = ensureStripe();
  return s.webhooks.constructEvent(payload, signature, secret);
}

export interface CCCheckoutSessionParams {
  customerId: string;
  userId: string;
  inviteToken: string;
  email: string;
  successUrl: string;
  cancelUrl: string;
}

let ccPriceId: string | null = null;

async function getOrCreateCCPrice(): Promise<string> {
  if (ccPriceId) return ccPriceId;
  
  const s = ensureStripe();

  const existingProducts = await s.products.search({
    query: "metadata['type']:'cc_membership'",
    limit: 1,
  });

  let productId: string;

  if (existingProducts.data.length > 0 && existingProducts.data[0].active) {
    productId = existingProducts.data[0].id;
  } else {
    const product = await s.products.create({
      name: 'Conversion Club Membership',
      description: 'Monthly membership to Conversion Club — Amazon listing optimization, reports, resources, and community access.',
      metadata: { type: 'cc_membership' },
    });
    productId = product.id;
  }

  const existingPrices = await s.prices.list({
    product: productId,
    active: true,
    type: 'recurring',
    limit: 10,
  });

  const matchingPrice = existingPrices.data.find(
    p => p.unit_amount === 22900 && p.currency === 'usd' && p.recurring?.interval === 'month'
  );

  if (matchingPrice) {
    ccPriceId = matchingPrice.id;
    return ccPriceId;
  }

  const price = await s.prices.create({
    product: productId,
    unit_amount: 22900,
    currency: 'usd',
    recurring: { interval: 'month' },
    metadata: { type: 'cc_membership' },
  });

  ccPriceId = price.id;
  return ccPriceId;
}

export async function createCCCheckoutSession(params: CCCheckoutSessionParams): Promise<Stripe.Checkout.Session> {
  const s = ensureStripe();
  const idempotencyKey = `cc_checkout_${params.userId}_${params.inviteToken}`;
  const priceId = await getOrCreateCCPrice();
  
  return await s.checkout.sessions.create({
    customer: params.customerId,
    mode: 'subscription',
    payment_method_types: ['card'],
    customer_update: {
      name: 'auto',
      address: 'auto',
    },
    tax_id_collection: {
      enabled: true,
    },
    line_items: [{
      price: priceId,
      quantity: 1,
    }],
    metadata: {
      type: 'cc_membership',
      userId: params.userId,
      inviteToken: params.inviteToken,
    },
    subscription_data: {
      metadata: {
        type: 'cc_membership',
        userId: params.userId,
        inviteToken: params.inviteToken,
      },
    },
    success_url: params.successUrl,
    cancel_url: params.cancelUrl,
  }, {
    idempotencyKey,
  });
}

export { stripe, stripeEnabled };
