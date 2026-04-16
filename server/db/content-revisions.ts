import { db } from '../db';
import { contentRevisions } from '../../shared/schema';
import { eq, and, desc } from 'drizzle-orm';
import type { InsertContentRevision, ContentRevision } from '../../shared/schema';

export async function getRevisionByBriefId(briefId: number, userId: string): Promise<ContentRevision | null> {
  try {
    const result = await db
      .select()
      .from(contentRevisions)
      .where(and(
        eq(contentRevisions.briefId, briefId),
        eq(contentRevisions.userId, userId)
      ))
      .orderBy(desc(contentRevisions.lastUpdated))
      .limit(1);
    
    return result[0] || null;
  } catch (error) {
    console.error('Error fetching revision:', error);
    return null;
  }
}

export async function saveRevisionData(data: InsertContentRevision): Promise<ContentRevision | null> {
  try {
    // Check if revision already exists for this brief/user
    const existing = await getRevisionByBriefId(data.briefId, data.userId);
    
    if (existing) {
      // Update existing revision
      const [updated] = await db
        .update(contentRevisions)
        .set({
          feedback: data.feedback,
          avoidElements: data.avoidElements,
          featuresBenefitsFocus: data.featuresBenefitsFocus,
          brandingDirections: data.brandingDirections,
          uploadedFiles: data.uploadedFiles || [],
          status: data.status || 'draft',
          lastUpdated: new Date(),
        })
        .where(and(
          eq(contentRevisions.briefId, data.briefId),
          eq(contentRevisions.userId, data.userId)
        ))
        .returning();
      
      return updated;
    } else {
      // Create new revision
      const [created] = await db
        .insert(contentRevisions)
        .values(data)
        .returning();
      
      return created;
    }
  } catch (error) {
    console.error('Error saving revision data:', error);
    return null;
  }
}

export async function updateRevisionStatus(
  briefId: number, 
  userId: string, 
  status: string, 
  webhookId?: string
): Promise<ContentRevision | null> {
  try {
    const updateData: any = {
      status,
      lastUpdated: new Date(),
    };
    
    if (webhookId) {
      updateData.webhookId = webhookId;
    }
    
    const [updated] = await db
      .update(contentRevisions)
      .set(updateData)
      .where(and(
        eq(contentRevisions.briefId, briefId),
        eq(contentRevisions.userId, userId)
      ))
      .returning();
    
    return updated || null;
  } catch (error) {
    console.error('Error updating revision status:', error);
    return null;
  }
}

export async function addSubmissionHistory(
  briefId: number,
  userId: string,
  submissionData: any
): Promise<boolean> {
  try {
    const existing = await getRevisionByBriefId(briefId, userId);
    if (!existing) return false;
    
    const currentHistory = (existing.submissionHistory as any[]) || [];
    const updatedHistory = [...currentHistory, {
      submittedAt: new Date().toISOString(),
      ...submissionData
    }];
    
    await db
      .update(contentRevisions)
      .set({
        submissionHistory: updatedHistory,
        lastUpdated: new Date(),
      })
      .where(and(
        eq(contentRevisions.briefId, briefId),
        eq(contentRevisions.userId, userId)
      ));
    
    return true;
  } catch (error) {
    console.error('Error adding submission history:', error);
    return false;
  }
}

export async function getRevisionById(id: number): Promise<ContentRevision | null> {
  try {
    const result = await db
      .select()
      .from(contentRevisions)
      .where(eq(contentRevisions.id, id))
      .limit(1);
    
    return result[0] || null;
  } catch (error) {
    console.error('Error fetching revision by ID:', error);
    return null;
  }
}