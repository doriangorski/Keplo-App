import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import multer from 'multer';
import sharp from 'sharp';
import path from 'path';

const s3Client = new S3Client({
  region: process.env.AWS_REGION || 'eu-north-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || 'dummy',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || 'dummy',
  },
});

// Multer configuration for memory storage
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'application/pdf'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPEG, PNG, WebP, and PDF allowed.'));
    }
  },
});

export async function uploadFileToS3(
  file: Express.Multer.File,
  userId: string,
  folder: string
): Promise<{ key: string; url: string; size: number }> {
  const fileExtension = path.extname(file.originalname);
  const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}${fileExtension}`;
  const key = `users/${userId}/${folder}/${fileName}`;

  let processedBuffer = file.buffer;

  // Optimize images with timeout protection
  if (file.mimetype.startsWith('image/')) {
    try {
      console.log('📷 Optimizing image:', file.originalname);
      processedBuffer = await Promise.race([
        sharp(file.buffer)
          .resize(2000, 2000, { fit: 'inside', withoutEnlargement: true })
          .jpeg({ quality: 90 })
          .toBuffer(),
        new Promise<Buffer>((_, reject) => 
          setTimeout(() => reject(new Error('Image optimization timeout')), 10000)
        )
      ]);
      console.log('✅ Image optimized successfully');
    } catch (error) {
      console.warn('⚠️ Image optimization failed, using original:', error);
      processedBuffer = file.buffer;
    }
  }

  // Get bucket name with fallback
  const bucketName = process.env.AWS_S3_BUCKET_NAME || process.env.AWS_BUCKET_NAME || 'keploreplit';
  
  // For development without AWS or missing bucket config, store locally
  if (!process.env.AWS_ACCESS_KEY_ID || 
      process.env.AWS_ACCESS_KEY_ID === 'dummy') {
    console.log('📁 Storing file locally (no AWS config):', key);
    const fs = await import('fs').then(m => m.promises);
    const localPath = `uploads/${key}`;
    const dir = path.dirname(localPath);
    
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(localPath, processedBuffer);
    
    return {
      key,
      url: `/uploads/${key}`,
      size: processedBuffer.length,
    };
  }

  const command = new PutObjectCommand({
    Bucket: bucketName,
    Key: key,
    Body: processedBuffer,
    ContentType: file.mimetype,
  });

  await s3Client.send(command);

  const url = await getSignedUrl(s3Client, new GetObjectCommand({
    Bucket: bucketName,
    Key: key,
  }), { expiresIn: 7 * 24 * 60 * 60 }); // 7 days

  return {
    key,
    url,
    size: processedBuffer.length,
  };
}

export async function getSignedDownloadUrl(key: string): Promise<string> {
  // Get bucket name with fallback
  const bucketName = process.env.AWS_S3_BUCKET_NAME || process.env.AWS_BUCKET_NAME || 'keploreplit';
  
  // For development without AWS, return local path
  if (!process.env.AWS_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID === 'dummy') {
    return `/uploads/${key}`;
  }

  const command = new GetObjectCommand({
    Bucket: bucketName,
    Key: key,
  });

  return await getSignedUrl(s3Client, command, { expiresIn: 24 * 60 * 60 }); // 24 hours
}