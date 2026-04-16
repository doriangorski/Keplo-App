import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { Upload } from '@aws-sdk/lib-storage';
import sharp from 'sharp';

const bucketName = 'keploreplit';
const region = 'eu-north-1';

export const S3_BUCKET_DOMAIN = `${bucketName}.s3.${region}.amazonaws.com`;

const s3Client = new S3Client({
  region: region,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

export class S3Service {
  /**
   * Upload an image buffer to S3
   */
  static async uploadImage(
    buffer: Buffer,
    fileName: string,
    contentType: string = 'image/png'
  ): Promise<string> {
    try {
      const key = `images/${fileName}`;
      
      const upload = new Upload({
        client: s3Client,
        params: {
          Bucket: bucketName,
          Key: key,
          Body: buffer,
          ContentType: contentType,
          CacheControl: 'public, max-age=31536000, immutable',
        },
      });

      const result = await upload.done();
      
      // Return the public URL
      const publicUrl = `https://${bucketName}.s3.${region}.amazonaws.com/${key}`;
      console.log(`✅ S3 UPLOAD: Successfully uploaded ${fileName} to ${publicUrl}`);
      
      return publicUrl;
    } catch (error) {
      console.error('❌ S3 UPLOAD ERROR:', error);
      throw new Error(`Failed to upload image to S3: ${error}`);
    }
  }

  /**
   * Upload base64 image data to S3
   */
  static async uploadBase64Image(
    base64Data: string,
    fileName: string,
    contentType: string = 'image/png'
  ): Promise<string> {
    try {
      // Remove data URL prefix if present
      const base64WithoutPrefix = base64Data.replace(/^data:image\/[a-z]+;base64,/, '');
      const buffer = Buffer.from(base64WithoutPrefix, 'base64');
      
      return await this.uploadImage(buffer, fileName, contentType);
    } catch (error) {
      console.error('❌ S3 BASE64 UPLOAD ERROR:', error);
      throw new Error(`Failed to upload base64 image to S3: ${error}`);
    }
  }



  static async uploadImageWithThumbnail(
    buffer: Buffer,
    fileName: string,
    contentType: string = 'image/png'
  ): Promise<{ fullUrl: string; thumbnailUrl: string; blurPlaceholder: string }> {
    try {
      const fullUrl = await this.uploadImage(buffer, fileName, contentType);

      const ext = fileName.includes('.') ? fileName.substring(fileName.lastIndexOf('.')) : '.png';
      const baseName = fileName.includes('.') ? fileName.substring(0, fileName.lastIndexOf('.')) : fileName;
      const thumbFileName = `${baseName}_thumb${ext}`;

      const thumbnailBuffer = await sharp(buffer)
        .resize(400, null, { withoutEnlargement: true })
        .toBuffer();
      const thumbnailUrl = await this.uploadImage(thumbnailBuffer, thumbFileName, contentType);

      const blurBuffer = await sharp(buffer)
        .resize(20, null, { withoutEnlargement: true })
        .blur(2)
        .jpeg({ quality: 40 })
        .toBuffer();
      const blurPlaceholder = `data:image/jpeg;base64,${blurBuffer.toString('base64')}`;

      return { fullUrl, thumbnailUrl, blurPlaceholder };
    } catch (error) {
      console.error('❌ S3 THUMBNAIL UPLOAD ERROR:', error);
      const fullUrl = await this.uploadImage(buffer, fileName, contentType);
      return { fullUrl, thumbnailUrl: fullUrl, blurPlaceholder: '' };
    }
  }

  static async generateThumbnailFromUrl(imageUrl: string, elementId: number): Promise<{ thumbnailUrl: string; blurPlaceholder: string } | null> {
    try {
      const response = await fetch(imageUrl);
      if (!response.ok) return null;

      const buffer = Buffer.from(await response.arrayBuffer());

      const ext = imageUrl.includes('.png') ? '.png' : '.jpg';
      const thumbFileName = `thumb_${elementId}_${Date.now()}${ext}`;

      const thumbnailBuffer = await sharp(buffer)
        .resize(400, null, { withoutEnlargement: true })
        .toBuffer();
      const thumbnailUrl = await this.uploadImage(thumbnailBuffer, thumbFileName, 'image/jpeg');

      const blurBuffer = await sharp(buffer)
        .resize(20, null, { withoutEnlargement: true })
        .blur(2)
        .jpeg({ quality: 40 })
        .toBuffer();
      const blurPlaceholder = `data:image/jpeg;base64,${blurBuffer.toString('base64')}`;

      return { thumbnailUrl, blurPlaceholder };
    } catch (error) {
      console.error('❌ S3 THUMBNAIL GENERATION ERROR:', error);
      return null;
    }
  }

  static async generateBlurPlaceholder(buffer: Buffer): Promise<string> {
    try {
      const blurBuffer = await sharp(buffer)
        .resize(20, null, { withoutEnlargement: true })
        .blur(2)
        .jpeg({ quality: 40 })
        .toBuffer();
      return `data:image/jpeg;base64,${blurBuffer.toString('base64')}`;
    } catch (error) {
      console.error('❌ BLUR PLACEHOLDER ERROR:', error);
      return '';
    }
  }

  /**
   * Delete an image from S3
   */
  static async deleteImage(fileName: string): Promise<void> {
    try {
      const key = `images/${fileName}`;
      const command = new DeleteObjectCommand({
        Bucket: bucketName,
        Key: key,
      });

      await s3Client.send(command);
      console.log(`✅ S3 DELETE: Successfully deleted ${fileName}`);
    } catch (error) {
      console.error('❌ S3 DELETE ERROR:', error);
      throw new Error(`Failed to delete image from S3: ${error}`);
    }
  }

  /**
   * Extract filename from S3 URL
   */
  static getFileNameFromUrl(s3Url: string): string | null {
    try {
      const url = new URL(s3Url);
      const pathParts = url.pathname.split('/');
      return pathParts[pathParts.length - 1];
    } catch (error) {
      console.error('❌ S3 URL PARSE ERROR:', error);
      return null;
    }
  }

  /**
   * Check if URL is an S3 URL
   */
  static isS3Url(url: string): boolean {
    return url.includes(bucketName) && url.includes('s3') && url.includes(region);
  }

  /**
   * Test S3 connection
   */
  static async testConnection(): Promise<boolean> {
    try {
      // Upload a small test file
      const testBuffer = Buffer.from('test', 'utf-8');
      const testFileName = `test-${Date.now()}.txt`;
      
      await this.uploadImage(testBuffer, testFileName, 'text/plain');
      await this.deleteImage(testFileName);
      
      console.log('✅ S3 CONNECTION: Test successful');
      return true;
    } catch (error) {
      console.error('❌ S3 CONNECTION TEST FAILED:', error);
      return false;
    }
  }
}