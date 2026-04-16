import { db } from '../db';
import { imageProjects, projectAssets, imageSubscriptions } from '../../shared/schema';
import { eq, and, desc } from 'drizzle-orm';

export interface CreateProjectData {
  subscriptionId: number;
  productName: string;
  productAsin?: string;
  imagesRequested: number;
}

export async function createImageProject(data: CreateProjectData) {
  const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM format
  
  const [project] = await db.insert(imageProjects).values({
    subscriptionId: data.subscriptionId,
    productName: data.productName,
    productAsin: data.productAsin,
    projectMonth: currentMonth,
    imagesRequested: data.imagesRequested,
    status: 'awaiting_assets',
  }).returning();

  return project;
}

export async function getUserProjects(userId: string) {
  const projects = await db
    .select({
      id: imageProjects.id,
      subscriptionId: imageProjects.subscriptionId,
      productName: imageProjects.productName,
      productAsin: imageProjects.productAsin,
      projectMonth: imageProjects.projectMonth,
      imagesRequested: imageProjects.imagesRequested,
      imagesDelivered: imageProjects.imagesDelivered,
      status: imageProjects.status,
      briefNotes: imageProjects.briefNotes,
      deliveryDate: imageProjects.deliveryDate,
      createdAt: imageProjects.createdAt,
      updatedAt: imageProjects.updatedAt,
    })
    .from(imageProjects)
    .leftJoin(imageSubscriptions, eq(imageProjects.subscriptionId, imageSubscriptions.id))
    .where(eq(imageSubscriptions.userId, userId))
    .orderBy(desc(imageProjects.createdAt));

  return projects;
}

export async function getProjectById(projectId: number, userId: string) {
  const [result] = await db
    .select({
      id: imageProjects.id,
      subscriptionId: imageProjects.subscriptionId,
      productName: imageProjects.productName,
      productAsin: imageProjects.productAsin,
      projectMonth: imageProjects.projectMonth,
      imagesRequested: imageProjects.imagesRequested,
      imagesDelivered: imageProjects.imagesDelivered,
      status: imageProjects.status,
      briefNotes: imageProjects.briefNotes,
      deliveryDate: imageProjects.deliveryDate,
      createdAt: imageProjects.createdAt,
      updatedAt: imageProjects.updatedAt,
    })
    .from(imageProjects)
    .leftJoin(imageSubscriptions, eq(imageProjects.subscriptionId, imageSubscriptions.id))
    .where(and(
      eq(imageProjects.id, projectId),
      eq(imageSubscriptions.userId, userId)
    ));

  return result;
}

export async function updateProjectStatus(projectId: number, status: string) {
  const [updated] = await db
    .update(imageProjects)
    .set({ 
      status: status as any,
      updatedAt: new Date()
    })
    .where(eq(imageProjects.id, projectId))
    .returning();

  return updated;
}

export async function addProjectAsset(projectId: number, assetData: {
  fileName: string;
  filePath: string;
  fileType: string;
  fileSize: number;
}) {
  const [asset] = await db.insert(projectAssets).values({
    projectId,
    ...assetData,
  }).returning();

  return asset;
}

export async function getProjectAssets(projectId: number) {
  const assets = await db
    .select()
    .from(projectAssets)
    .where(eq(projectAssets.projectId, projectId));

  return assets;
}

export async function canCreateProject(userId: string): Promise<{ canCreate: boolean; reason?: string }> {
  // Get active subscription
  const [subscription] = await db
    .select()
    .from(imageSubscriptions)
    .where(and(
      eq(imageSubscriptions.userId, userId),
      eq(imageSubscriptions.status, 'active')
    ));

  if (!subscription) {
    return { canCreate: false, reason: 'No active subscription' };
  }

  // Check current month usage
  const currentMonth = new Date().toISOString().slice(0, 7);
  const currentMonthProjects = await db
    .select()
    .from(imageProjects)
    .where(and(
      eq(imageProjects.subscriptionId, subscription.id),
      eq(imageProjects.projectMonth, currentMonth)
    ));

  const imagesThisMonth = currentMonthProjects.reduce((total, project) => 
    total + project.imagesRequested, 0);

  if (imagesThisMonth >= subscription.imagesPerMonth) {
    return { canCreate: false, reason: 'Monthly image limit reached' };
  }

  return { canCreate: true };
}