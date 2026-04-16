import { db } from '../db';
import { onboardingProgress, brandAssets, subscriberProducts, users } from '../../shared/schema';
import { eq, and } from 'drizzle-orm';

export interface OnboardingData {
  currentStep: number;
  completedSteps: number[];
  businessProfile?: any;
  brandGuidelines?: any;
  creativePreferences?: any;
}

export async function getOnboardingProgress(userId: string) {
  const [progress] = await db
    .select()
    .from(onboardingProgress)
    .where(eq(onboardingProgress.userId, userId));
  
  if (!progress) {
    // Create initial progress record
    const [newProgress] = await db.insert(onboardingProgress).values({
      userId,
      currentStep: 1,
      completedSteps: [],
    }).returning();
    return newProgress;
  }
  
  return progress;
}

export async function updateOnboardingProgress(userId: string, data: Partial<OnboardingData>) {
  const [updated] = await db
    .update(onboardingProgress)
    .set({ 
      ...data,
      updatedAt: new Date()
    })
    .where(eq(onboardingProgress.userId, userId))
    .returning();
  
  return updated;
}

export async function completeOnboarding(userId: string) {
  const [completed] = await db
    .update(onboardingProgress)
    .set({
      isCompleted: true,
      completedAt: new Date(),
      currentStep: 5,
      completedSteps: [1, 2, 3, 4, 5],
    })
    .where(eq(onboardingProgress.userId, userId))
    .returning();

  // Update user flag
  await db.update(users)
    .set({ imageOnboardingCompleted: true })
    .where(eq(users.id, userId));

  return completed;
}

export async function saveBrandAsset(userId: string, assetData: {
  assetType: string;
  fileName: string;
  filePath: string;
  fileSize: number;
  metadata?: any;
}) {
  const [asset] = await db.insert(brandAssets).values({
    userId,
    ...assetData,
  }).returning();
  
  return asset;
}

export async function saveSubscriberProduct(userId: string, productData: {
  productName: string;
  asin?: string;
  marketplace?: string;
  category?: string;
  sellingPoints?: string[];
  targetAudience?: string;
  competitors?: string[];
}) {
  const [product] = await db.insert(subscriberProducts).values({
    userId,
    ...productData,
  }).returning();
  
  return product;
}

export async function getUserBrandAssets(userId: string) {
  return await db
    .select()
    .from(brandAssets)
    .where(eq(brandAssets.userId, userId));
}

export async function getUserProducts(userId: string) {
  return await db
    .select()
    .from(subscriberProducts)
    .where(eq(subscriberProducts.userId, userId));
}