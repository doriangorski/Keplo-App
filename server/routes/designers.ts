import { Router } from 'express';
import { authenticateDesigner, uploadDeliverable, getProjectDeliverables, getDesignerById } from '../db/designers';
import { updateProjectStatus } from '../db/projects';
import { upload, uploadFileToS3 } from '../services/upload';
import jwt from 'jsonwebtoken';

const router = Router();

// Designer authentication
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    const designer = await authenticateDesigner(email, password);
    if (!designer) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { designerId: designer.id, email: designer.email },
      process.env.JWT_SECRET || 'fallback-secret',
      { expiresIn: '7d' }
    );

    res.json({
      token,
      designer: {
        id: designer.id,
        email: designer.email,
        name: designer.name,
      },
    });
  } catch (error) {
    console.error('Designer login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Middleware for designer authentication
const requireDesigner = (req: any, res: any, next: any) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret') as any;
    req.designer = decoded;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

// Upload deliverables
router.post('/projects/:id/deliverables', requireDesigner, upload.array('files', 5), async (req, res) => {
  try {
    const projectId = parseInt(req.params.id);
    const files = req.files as Express.Multer.File[];
    const { isRevision, revisionNotes } = req.body;

    if (!files || files.length === 0) {
      return res.status(400).json({ error: 'No files provided' });
    }

    const uploadPromises = files.map(async (file) => {
      // Use local storage for development, S3 for production
      let filePath: string;
      let fileSize: number;

      if (process.env.NODE_ENV === 'production' && process.env.AWS_ACCESS_KEY_ID) {
        const { key, size } = await uploadFileToS3(
          file,
          req.designer.designerId,
          `deliverables/${projectId}`
        );
        filePath = key;
        fileSize = size;
      } else {
        // Local storage
        const path = require('path');
        const fs = require('fs');
        const uploadsDir = path.join(process.cwd(), 'uploads', 'deliverables', projectId.toString());
        
        if (!fs.existsSync(uploadsDir)) {
          fs.mkdirSync(uploadsDir, { recursive: true });
        }

        const fileName = `${Date.now()}-${file.originalname}`;
        filePath = path.join(uploadsDir, fileName);
        fs.writeFileSync(filePath, file.buffer);
        fileSize = file.size;
      }

      return uploadDeliverable({
        projectId,
        designerId: req.designer.designerId,
        fileName: file.originalname,
        filePath,
        fileSize,
        isRevision: isRevision === 'true',
        revisionNotes: revisionNotes || undefined,
      });
    });

    const deliverables = await Promise.all(uploadPromises);

    // Update project status
    if (!isRevision || isRevision !== 'true') {
      await updateProjectStatus(projectId, 'client_review');
    }

    res.json({
      message: 'Deliverables uploaded successfully',
      deliverables,
    });
  } catch (error) {
    console.error('Error uploading deliverables:', error);
    res.status(500).json({ error: 'Failed to upload deliverables' });
  }
});

// Get project deliverables (for designers)
router.get('/projects/:id/deliverables', requireDesigner, async (req, res) => {
  try {
    const projectId = parseInt(req.params.id);
    const deliverables = await getProjectDeliverables(projectId);
    res.json(deliverables);
  } catch (error) {
    console.error('Error fetching deliverables:', error);
    res.status(500).json({ error: 'Failed to fetch deliverables' });
  }
});

// Get designer profile
router.get('/profile', requireDesigner, async (req, res) => {
  try {
    const designer = await getDesignerById(req.designer.designerId);
    if (!designer) {
      return res.status(404).json({ error: 'Designer not found' });
    }

    res.json({
      id: designer.id,
      email: designer.email,
      name: designer.name,
      clickupUserId: designer.clickupUserId,
    });
  } catch (error) {
    console.error('Error fetching designer profile:', error);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

export default router;