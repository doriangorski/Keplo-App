# N8N Comprehensive Webhook Integration Guide

## Overview
This guide documents the enhanced N8N webhook system for processing content revision requests with comprehensive image-by-image processing capabilities.

## Endpoint Information

### Primary Endpoint
- **URL**: `/api/webhook/revision-completed`
- **Method**: POST
- **Content-Type**: `application/json`
- **Size Limit**: 10MB

### Test/Validation Endpoint
- **URL**: `/api/webhook/revision-test`
- **Method**: POST
- **Purpose**: Validate N8N webhook data structure before production deployment

## Data Format Specification

### Comprehensive JSON Structure (Recommended)

```json
{
  "briefId": "421",
  "userId": "42850877",
  "revisionId": "rev_1234567890",
  "webhookId": "webhook_abcd1234",
  "submissionTimestamp": "2025-07-16T12:35:54.513Z",
  "totalImages": 12,
  "processedImages": {
    "listingImages_1_3": {
      "success": true,
      "processedCount": 3,
      "processingTime": "45.2s",
      "images": [
        {
          "imageId": "5134",
          "imageType": "listing",
          "imageTitle": "Listing Image 1 (Hero)",
          "processedCreativeDirection": "Professional product photo of organic vitamin D3 K2 drops bottle on white background with natural lighting, highlighting the amber glass dropper and clean label design...",
          "revisionApplied": true,
          "processingMetadata": {
            "aiModel": "dall-e-3",
            "processingTime": "15.1s",
            "revisionInstructions": "Make the background pure white and increase product visibility",
            "qualityScore": 0.95
          }
        }
        // ... additional images
      ]
    },
    "listingImages_4_7": {
      "success": true,
      "processedCount": 4,
      "processingTime": "52.8s",
      "images": [
        // Similar structure for images 4-7
      ]
    },
    "aplusPages_8_10": {
      "success": true,
      "processedCount": 3,
      "processingTime": "38.9s",
      "images": [
        // A+ content images 8-10
      ]
    },
    "aplusPages_11_13": {
      "success": false,
      "processedCount": 0,
      "errors": ["Timeout during processing", "AI model unavailable"],
      "images": []
    }
  },
  "dataIntegrity": {
    "dataValidated": true,
    "validationTimestamp": "2025-07-16T12:38:22.156Z",
    "checksumVerified": true,
    "totalProcessingTime": "136.9s"
  }
}
```

### Legacy Format (Backward Compatibility)

```json
{
  "userID": "42850877",
  "briefId": "421",
  "webhookId": "webhook_legacy_123",
  "imageId": ["5134", "5135", "5136"],
  "revisedCreativeDirection": [
    "Professional product photo...",
    "Lifestyle scene showing...",
    "Scientific diagram explaining..."
  ]
}
```

## Processing Workflow

### 1. Format Detection
The endpoint automatically detects the incoming data format:
- **Comprehensive**: Contains `processedImages` or `dataIntegrity` fields
- **Legacy**: Contains `imageId` and `revisedCreativeDirection` arrays
- **Unknown**: Missing required indicators

### 2. Comprehensive Format Processing
```javascript
// Process each image group
const imageGroups = [
  'listingImages_1_3',
  'listingImages_4_7', 
  'aplusPages_8_10',
  'aplusPages_11_13'
];

for (const groupName of imageGroups) {
  const group = processedImages[groupName];
  if (group?.success && group.images) {
    // Process each image in the group
    for (const processedImage of group.images) {
      // Update database with new creative direction
      await updateBriefElement(processedImage.imageId, {
        aiImageDirection: processedImage.processedCreativeDirection,
        processingMetadata: processedImage.processingMetadata
      });
    }
  }
}
```

### 3. Database Updates
Each processed image updates the corresponding brief element:
- **aiImageDirection**: Updated with processed creative direction
- **updatedAt**: Current timestamp
- **description**: JSON metadata including AI model, processing time, and revision instructions

### 4. WebSocket Notifications
Real-time updates are broadcast to users:
```javascript
WebSocketService.broadcastRevisionUpdate(userId, {
  briefId: briefIdNum,
  revisionId: revisionId,
  status: 'completed',
  message: `Revision completed! Updated ${totalProcessed} images with AI-processed creative directions.`,
  processingStats,
  totalProcessed
});
```

## Response Formats

### Success Response (Comprehensive)
```json
{
  "success": true,
  "message": "Comprehensive revision completed successfully",
  "processed": {
    "totalImages": 10,
    "briefId": 421,
    "revisionId": "rev_1234567890",
    "processingStats": {
      "listingImages_1_3": {
        "processed": 3,
        "success": true,
        "processingTime": "45.2s"
      }
    },
    "dataIntegrity": true
  }
}
```

### Error Response
```json
{
  "success": false,
  "message": "No images were successfully processed",
  "processingStats": {
    "listingImages_1_3": {
      "processed": 0,
      "success": false,
      "error": ["Processing failed"]
    }
  }
}
```

## Validation Endpoint Usage

### Testing Data Structure
Send POST request to `/api/webhook/revision-test` with your JSON data to validate:

```bash
curl -X POST https://your-domain.com/api/webhook/revision-test \
  -H "Content-Type: application/json" \
  -d @your-test-data.json
```

### Validation Response
```json
{
  "success": true,
  "message": "N8N webhook validation completed",
  "validation": {
    "format": "comprehensive",
    "hasRequiredFields": true,
    "totalImagesDetected": 10,
    "imageGroupsFound": [
      {
        "name": "listingImages_1_3",
        "success": true,
        "imageCount": 3,
        "processedCount": 3
      }
    ],
    "validationErrors": [],
    "recommendations": []
  }
}
```

## Error Handling

### Common Issues
1. **Missing Required Fields**: Ensure `briefId`, `userId`, and `processedImages` are included
2. **Invalid Image Structure**: Each image must have `imageId`, `processedCreativeDirection`, and `revisionApplied`
3. **Group Processing Failures**: Check `success` flags in image groups
4. **Data Integrity Issues**: Include `dataIntegrity` object for validation

### Fallback Mechanisms
- Legacy format support for backward compatibility
- Graceful failure handling with detailed error reporting
- WebSocket notifications for all processing states
- Comprehensive logging for debugging

## Implementation Checklist

- [ ] Update N8N workflow to use comprehensive JSON structure
- [ ] Test with validation endpoint (`/api/webhook/revision-test`)
- [ ] Verify all 4 image groups are included in response
- [ ] Ensure data integrity validation is implemented
- [ ] Test both success and failure scenarios
- [ ] Verify WebSocket notifications are working
- [ ] Monitor logs for processing statistics

## Benefits of Comprehensive Format

1. **Detailed Processing Metadata**: AI model, processing time, quality scores
2. **Grouped Image Processing**: Organized by content type (listing, A+ pages)
3. **Enhanced Error Handling**: Specific failure reporting per group
4. **Data Integrity Validation**: Checksum verification and validation timestamps
5. **Real-time Progress Updates**: WebSocket notifications with detailed statistics
6. **Backward Compatibility**: Legacy format still supported during transition

## Migration Path

1. **Phase 1**: Deploy enhanced webhook endpoint (✅ Complete)
2. **Phase 2**: Test with validation endpoint
3. **Phase 3**: Update N8N workflows to use comprehensive format
4. **Phase 4**: Monitor production processing with detailed logs
5. **Phase 5**: Deprecate legacy format after successful migration