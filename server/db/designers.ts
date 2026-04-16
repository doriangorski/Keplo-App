import { db } from '../db';
import { designers, projectDeliverables, revisionRequests, projectAssignments } from '../../shared/schema';
import { eq, and } from 'drizzle-orm';
import bcrypt from 'bcrypt';

export async function createDesigner(data: {
  email: string;
  name: string;
  password: string;
  clickupUserId?: string;
}) {
  const passwordHash = await bcrypt.hash(data.password, 10);
  
  const [designer] = await db.insert(designers).values({
    email: data.email,
    name: data.name,
    passwordHash,
    clickupUserId: data.clickupUserId,
  }).returning();

  return designer;
}

export async function authenticateDesigner(email: string, password: string) {
  const [designer] = await db
    .select()
    .from(designers)
    .where(and(eq(designers.email, email), eq(designers.isActive, true)));

  if (!designer) return null;

  const isValid = await bcrypt.compare(password, designer.passwordHash);
  return isValid ? designer : null;
}

export async function uploadDeliverable(data: {
  projectId: number;
  designerId: number;
  fileName: string;
  filePath: string;
  fileSize: number;
  isRevision?: boolean;
  revisionNotes?: string;
}) {
  // Get current version number
  const existingDeliverables = await db
    .select()
    .from(projectDeliverables)
    .where(eq(projectDeliverables.projectId, data.projectId));

  const version = existingDeliverables.length + 1;

  const [deliverable] = await db.insert(projectDeliverables).values({
    ...data,
    version,
  }).returning();

  return deliverable;
}

export async function getProjectDeliverables(projectId: number) {
  const deliverables = await db
    .select({
      deliverable: projectDeliverables,
      designer: designers,
    })
    .from(projectDeliverables)
    .leftJoin(designers, eq(projectDeliverables.designerId, designers.id))
    .where(eq(projectDeliverables.projectId, projectId));

  return deliverables;
}

export async function createRevisionRequest(data: {
  projectId: number;
  deliverableId?: number;
  requestedBy: string;
  notes: string;
}) {
  const [request] = await db.insert(revisionRequests).values(data).returning();
  return request;
}

export async function getRevisionRequests(projectId: number) {
  const requests = await db
    .select()
    .from(revisionRequests)
    .where(eq(revisionRequests.projectId, projectId));

  return requests;
}

export async function getDesignerById(id: number) {
  const [designer] = await db
    .select()
    .from(designers)
    .where(eq(designers.id, id));

  return designer;
}

export async function assignProjectToDesigner(projectId: number, designerId: number, clickupTaskId?: string) {
  const [assignment] = await db.insert(projectAssignments).values({
    projectId,
    designerId,
    clickupTaskId,
  }).returning();

  return assignment;
}