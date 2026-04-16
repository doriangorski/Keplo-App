import type { Request, Response } from 'express';
import { upload, uploadFileToS3 } from '../services/upload';
import {
  createImageProject,
  getUserProjects,
  getProjectById,
  updateProjectStatus,
  addProjectAsset,
  getProjectAssets,
  canCreateProject
} from '../db/projects';
import { getProjectDeliverables, createRevisionRequest } from '../db/designers';
import { sendProjectToN8N } from '../services/n8n';
import { getUserImageSubscription } from '../db/imageSubscriptions';

// Get user's projects
export async function getUserProjectsRoute(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const projects = await getUserProjects(req.user.id);
    res.json(projects);
  } catch (error) {
    console.error('Error fetching projects:', error);
    res.status(500).json({ error: 'Failed to fetch projects' });
  }
}

// Create new project
export async function createProjectRoute(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { productName, productAsin, imagesRequested = 2 } = req.body;

    if (!productName) {
      return res.status(400).json({ error: 'Product name is required' });
    }

    // Check if user can create project
    const { canCreate, reason } = await canCreateProject(req.user.id);
    if (!canCreate) {
      return res.status(400).json({ error: reason });
    }

    // Get subscription
    const subscription = await getUserImageSubscription(req.user.id);
    if (!subscription) {
      return res.status(403).json({ error: 'Active subscription required' });
    }

    const project = await createImageProject({
      subscriptionId: subscription.id,
      productName,
      productAsin,
      imagesRequested,
    });

    res.json(project);
  } catch (error) {
    console.error('Error creating project:', error);
    res.status(500).json({ error: 'Failed to create project' });
  }
}

// Get specific project
export async function getProjectRoute(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const projectId = parseInt(req.params.id);
    if (isNaN(projectId)) {
      return res.status(400).json({ error: 'Invalid project ID' });
    }

    const project = await getProjectById(projectId, req.user.id);
    
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const assets = await getProjectAssets(projectId);
    res.json({ ...project, assets });
  } catch (error) {
    console.error('Error fetching project:', error);
    res.status(500).json({ error: 'Failed to fetch project' });
  }
}

// Upload project assets
export async function uploadProjectAssetsRoute(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const projectId = parseInt(req.params.id);
    const files = req.files as Express.Multer.File[];
    const { fileType = 'product' } = req.body; // 'product', 'background', 'logo', 'reference'

    if (!files || files.length === 0) {
      return res.status(400).json({ error: 'No files provided' });
    }

    // Verify project ownership
    const project = await getProjectById(projectId, req.user.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const uploadPromises = files.map(async (file) => {
      const { key, url, size } = await uploadFileToS3(
        file, 
        req.user!.id, 
        `projects/${projectId}/${fileType}`
      );

      return addProjectAsset(projectId, {
        fileName: file.originalname,
        filePath: key,
        fileType,
        fileSize: size,
      });
    });

    const uploadedAssets = await Promise.all(uploadPromises);

    // Update project status if this was the first upload
    if (project.status === 'awaiting_assets') {
      await updateProjectStatus(projectId, 'brief_creation');
    }

    res.json({ 
      message: 'Files uploaded successfully',
      assets: uploadedAssets 
    });
  } catch (error) {
    console.error('Error uploading files:', error);
    res.status(500).json({ error: 'Failed to upload files' });
  }
}

// Update project status
export async function updateProjectStatusRoute(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const projectId = parseInt(req.params.id);
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ error: 'Status is required' });
    }

    // Verify project ownership
    const project = await getProjectById(projectId, req.user.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const updated = await updateProjectStatus(projectId, status);
    res.json(updated);
  } catch (error) {
    console.error('Error updating project status:', error);
    res.status(500).json({ error: 'Failed to update status' });
  }
}

// Get project deliverables (for clients)
export async function getProjectDeliverablesRoute(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const projectId = parseInt(req.params.id);
    
    // Verify ownership
    const project = await getProjectById(projectId, req.user.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const deliverables = await getProjectDeliverables(projectId);
    res.json(deliverables);
  } catch (error) {
    console.error('Error fetching deliverables:', error);
    res.status(500).json({ error: 'Failed to fetch deliverables' });
  }
}

// Request revision
export async function requestRevisionRoute(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const projectId = parseInt(req.params.id);
    const { deliverableId, notes } = req.body;

    // Verify ownership
    const project = await getProjectById(projectId, req.user.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const revisionRequest = await createRevisionRequest({
      projectId,
      deliverableId: deliverableId || undefined,
      requestedBy: req.user.id,
      notes,
    });

    // Update project status
    await updateProjectStatus(projectId, 'in_design');

    res.json({ message: 'Revision request submitted', request: revisionRequest });
  } catch (error) {
    console.error('Error requesting revision:', error);
    res.status(500).json({ error: 'Failed to request revision' });
  }
}

// Approve deliverables
export async function approveProjectRoute(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const projectId = parseInt(req.params.id);
    
    // Verify ownership
    const project = await getProjectById(projectId, req.user.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Update project status
    const updated = await updateProjectStatus(projectId, 'delivered');

    res.json({ message: 'Project approved and completed', project: updated });
  } catch (error) {
    console.error('Error approving project:', error);
    res.status(500).json({ error: 'Failed to approve project' });
  }
}

// Trigger N8N workflow for brief creation
export async function createBriefRoute(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const projectId = parseInt(req.params.id);
    
    // Verify project ownership
    const project = await getProjectById(projectId, req.user.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    if (project.status !== 'brief_creation') {
      return res.status(400).json({ error: 'Project not ready for brief creation' });
    }

    // Send to N8N
    await sendProjectToN8N(projectId);
    
    // Update status
    await updateProjectStatus(projectId, 'in_design');

    res.json({ message: 'Brief sent to design team successfully' });
  } catch (error) {
    console.error('Error creating brief:', error);
    res.status(500).json({ error: 'Failed to create brief' });
  }
}

// Middleware for file uploads
export const uploadMiddleware = upload.array('files', 10);