import { db } from '../db';
import { imageSubscriptions, users } from '@shared/schema';
import { eq, and } from 'drizzle-orm';

export interface CreateSubscriptionData {
  userId: string;
  planType: 'starter' | 'growth' | 'scale';
  stripeSubscriptionId: string;
  monthlyPrice: number;
  productsIncluded: number;
  imagesPerMonth: number;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
}

export async function createImageSubscription(data: CreateSubscriptionData) {
  const [subscription] = await db.insert(imageSubscriptions).values({
    userId: data.userId,
    planType: data.planType,
    stripeSubscriptionId: data.stripeSubscriptionId,
    monthlyPrice: data.monthlyPrice,
    productsIncluded: data.productsIncluded,
    imagesPerMonth: data.imagesPerMonth,
    currentPeriodStart: data.currentPeriodStart,
    currentPeriodEnd: data.currentPeriodEnd,
    status: 'active',
  }).returning();

  // Update user flag
  await db.update(users)
    .set({ hasImageSubscription: true })
    .where(eq(users.id, data.userId));

  return subscription;
}

export async function getUserImageSubscription(userId: string) {
  const [subscription] = await db
    .select()
    .from(imageSubscriptions)
    .where(and(
      eq(imageSubscriptions.userId, userId),
      eq(imageSubscriptions.status, 'active')
    ));
  
  return subscription;
}

export async function updateSubscriptionStatus(stripeSubscriptionId: string, status: string) {
  const [updated] = await db
    .update(imageSubscriptions)
    .set({ 
      status: status as any,
      updatedAt: new Date() 
    })
    .where(eq(imageSubscriptions.stripeSubscriptionId, stripeSubscriptionId))
    .returning();

  if (updated && status !== 'active') {
    // Update user flag if subscription cancelled
    await db.update(users)
      .set({ hasImageSubscription: false })
      .where(eq(users.id, updated.userId));
  }

  return updated;
}

export async function getUserByStripeCustomerId(customerId: string) {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.stripeCustomerId, customerId));
  
  return user;
}