import { db } from './db';
import { briefElements } from '../shared/schema';
import { eq } from 'drizzle-orm';

export interface PreviewImageData {
  id: string;
  url: string;
  filename: string;
  timestamp: number;
  source: 'idea-preview';
  title: string;
  size: number;
  stableKey?: string;
}

export interface AddPreviewResult {
  duplicate: boolean;
  imageUrl: string;
  totalImages: number;
}

export function computeStableKey(title: string | undefined): string | null {
  const trimmed = title?.trim().toLowerCase();
  return trimmed ? `idea-preview:${trimmed}` : null;
}

export async function checkPreUploadDuplicate(
  elementId: number,
  stableKey: string
): Promise<{ isDuplicate: boolean; existingUrl?: string; totalImages?: number }> {
  const existing = await db.select({ imageData: briefElements.imageData })
    .from(briefElements)
    .where(eq(briefElements.id, elementId))
    .limit(1);

  if (existing.length > 0) {
    const currentData = Array.isArray(existing[0].imageData) ? existing[0].imageData as PreviewImageData[] : [];
    const existingEntry = currentData.find(d => d.stableKey === stableKey);
    if (existingEntry) {
      return { isDuplicate: true, existingUrl: existingEntry.url, totalImages: currentData.length };
    }
  }
  return { isDuplicate: false };
}

export async function addPreviewToStack(
  elementId: number,
  imageUrl: string,
  imageDataObject: PreviewImageData,
  stableKey: string | null
): Promise<AddPreviewResult> {
  let totalImages = 0;
  let wasDuplicate = false;
  let existingUrl = imageUrl;

  await db.transaction(async (tx) => {
    const locked = await tx.select()
      .from(briefElements)
      .where(eq(briefElements.id, elementId))
      .for('update')
      .limit(1);

    if (locked.length === 0) {
      throw new Error(`Element ${elementId} not found in transaction`);
    }

    const currentImages = Array.isArray(locked[0].generatedImages) ? locked[0].generatedImages as string[] : [];
    const currentImageData = Array.isArray(locked[0].imageData) ? locked[0].imageData as PreviewImageData[] : [];

    if (stableKey) {
      const existingEntry = currentImageData.find(d => d.stableKey === stableKey);
      if (existingEntry) {
        console.log(`⚠️ Preview duplicate skipped (stable key, post-upload race) for element ${elementId}: "${imageDataObject.title}"`);
        totalImages = currentImages.length;
        wasDuplicate = true;
        existingUrl = existingEntry.url;
        return;
      }
    }

    if (currentImages.includes(imageUrl)) {
      console.log(`⚠️ Preview duplicate skipped (URL match) for element ${elementId}`);
      totalImages = currentImages.length;
      wasDuplicate = true;
      existingUrl = imageUrl;
      return;
    }

    const updatedImages = [...currentImages, imageUrl];
    const updatedImageData = [...currentImageData, imageDataObject];
    totalImages = updatedImages.length;

    await tx.update(briefElements)
      .set({
        generatedImages: updatedImages,
        imageData: updatedImageData,
        updatedAt: new Date()
      })
      .where(eq(briefElements.id, elementId));
  });

  return {
    duplicate: wasDuplicate,
    imageUrl: wasDuplicate ? existingUrl : imageUrl,
    totalImages
  };
}
