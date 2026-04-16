import { getProjectById, getProjectAssets } from '../db/projects';

export async function sendProjectToN8N(projectId: number) {
  try {
    // Get project details
    const project = await getProjectById(projectId, 0); // Admin fetch
    if (!project) throw new Error('Project not found');

    const assets = await getProjectAssets(projectId);
    
    // Prepare webhook payload
    const payload = {
      projectId: project.id,
      productName: project.productName,
      productAsin: project.productAsin,
      imagesRequested: project.imagesRequested,
      status: project.status,
      assets: assets.map(asset => ({
        fileName: asset.fileName,
        fileType: asset.fileType,
        downloadUrl: `${process.env.BASE_URL || 'http://localhost:5000'}/api/files/download/${asset.id}`,
      })),
      createdAt: project.createdAt,
    };

    // Skip N8N webhook if not configured
    if (!process.env.N8N_WEBHOOK_URL) {
      console.warn('N8N webhook not configured, skipping project send');
      return { success: true, message: 'N8N not configured' };
    }

    const response = await fetch(process.env.N8N_WEBHOOK_URL!, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Webhook-Secret': process.env.N8N_WEBHOOK_SECRET || '',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(`N8N webhook failed: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error sending project to N8N:', error);
    throw error;
  }
}