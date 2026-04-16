# AWS S3 Storage Integration Guide

## Overview

The application now uses AWS S3 cloud storage for all generated images instead of ephemeral filesystem storage. This solves production deployment issues in containerized environments (Cloud Run, Docker) where filesystem storage is not persistent.

## Implementation Details

### S3 Service Configuration
- **Bucket**: keploreplit (eu-north-1 region)
- **Service**: `server/s3Service.ts`
- **Storage Pattern**: `images/{filename}`
- **Security**: Bucket policy-based access (ACLs disabled)

### Key Features
1. **Direct S3 Upload**: N8N webhooks upload images directly to S3
2. **Atomic Transactions**: Database and S3 operations are synchronized
3. **Fallback Support**: Legacy base64 images still supported
4. **Production Ready**: Eliminates ephemeral filesystem issues

## Environment Variables Required

```bash
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
AWS_REGION=eu-north-1
AWS_S3_BUCKET_NAME=keploreplit
```

## Webhook Integration

### N8N Workflow Updates Required
N8N workflows should be configured to send images via the existing webhook endpoints:
- Main webhook: `/api/webhook/image-completed`
- Alternative webhook: `/api/webhook/image-completed-alternative`

### Data Flow
1. N8N generates image → uploads to S3
2. Webhook receives image file → S3Service.uploadImage()
3. Database stores S3 URL in imageData array
4. Frontend displays images via S3 URLs

## Database Schema Changes

### imageData Column Structure
```json
{
  "id": "img_elementId_timestamp_random",
  "filename": "generated_filename.png", 
  "s3Url": "https://keploreplit.s3.eu-north-1.amazonaws.com/images/filename.png",
  "mimetype": "image/png",
  "size": 1024000,
  "timestamp": 1750944763688,
  "url": "s3_url_same_as_above",
  "source": "s3_storage"
}
```

## API Endpoints Updated

### Image Retrieval: `/api/brief-elements/:id/images`
- **Priority 1**: S3 images (source: s3_storage)
- **Priority 2**: Legacy base64 images (fallback)
- **Priority 3**: Legacy URL images (fallback)

### Shared Briefs: `/api/shared-brief/:shareId`
- Public access to S3 images for shared design briefs
- Automatic fallback to legacy formats

## Production Benefits

1. **Persistent Storage**: Images survive container restarts/deployments
2. **Scalability**: S3 handles unlimited image storage
3. **Performance**: Direct S3 URLs eliminate server bandwidth
4. **Reliability**: AWS S3 99.999999999% durability
5. **Cost Effective**: Pay only for storage used

## Migration Strategy

### Existing Images
- Legacy base64 images continue working (automatic fallback)
- Legacy filesystem images preserved where accessible
- New images automatically use S3 storage

### Deployment Process
1. Set AWS environment variables
2. Deploy application with S3Service
3. Test image generation workflow
4. Monitor S3 usage and costs

## Testing

Run the integration test:
```bash
tsx test_s3_integration.js
```

Expected results:
- ✅ S3 Connection: SUCCESS
- ✅ Image Upload: SUCCESS  
- ✅ Image Cleanup: SUCCESS

## Troubleshooting

### Common Issues
1. **AccessControlListNotSupported**: Remove ACL parameters (bucket policy handles access)
2. **InvalidAccessKeyId**: Verify AWS_ACCESS_KEY_ID environment variable
3. **SignatureDoesNotMatch**: Verify AWS_SECRET_ACCESS_KEY environment variable
4. **NoSuchBucket**: Verify AWS_S3_BUCKET_NAME and region settings

### Monitoring
- Check S3 console for uploaded images
- Monitor application logs for S3 upload confirmations
- Verify imageData database entries include s3Url and source: s3_storage

## Cost Optimization

### Storage Classes
- Standard storage for active images
- Consider Intelligent Tiering for long-term storage
- Set up lifecycle policies for old test images

### Access Patterns
- Direct S3 URLs minimize server bandwidth costs
- CloudFront CDN can be added for global performance

## Security Considerations

1. **Bucket Policy**: Configure appropriate public read access
2. **IAM Permissions**: Use least-privilege access keys
3. **CORS Configuration**: Allow frontend domain access
4. **Encryption**: S3 server-side encryption enabled by default

## Next Steps

1. Configure bucket policy for public read access if needed
2. Set up CloudFront distribution for global CDN
3. Implement S3 lifecycle policies for cost optimization
4. Add monitoring and alerting for S3 usage