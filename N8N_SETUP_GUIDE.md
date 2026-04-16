# N8N Image Generation Setup Guide

## Current Issue
The image generation system is sending webhooks successfully to N8N, but N8N workflows are not completing and sending images back to our application.

## Required N8N Workflow Configuration

### Step 1: Update N8N Workflow URLs
The N8N workflows need to be updated to send completed images to our application instead of back to themselves.

**Current URLs (INCORRECT - creates circular loop):**
- Hero Images: `https://keplo.app.n8n.cloud/webhook/39018867-94f1-499c-a8b7-8dfdcbc9ffad`
- Listing Images: `https://n8n.keplo.dev/webhook/323ae4c8-492c-40ba-b7f5-392cf4817322`
- A+ Content: `https://keplo.app.n8n.cloud/webhook/51f470a3-dee6-4fb7-89c8-bbc76aa3dd8b`

**Correct URL (for ALL workflows):**
```
https://a1f983bf-2bf2-4f9c-9266-c540c8cc925c-00-11nm3327qfgoa.picard.replit.dev/api/webhook/image-completed
```

### Step 2: Configure HTTP Request Node
In each N8N workflow, the final HTTP Request node must be configured as follows:

**Method:** POST
**URL:** The correct URL above
**Send Body:** Yes
**Content Type:** multipart/form-data

**Body Parameters:**
```json
{
  "elementId": "{{ $('Webhook').item.json.elementId }}",
  "briefID": "{{ $('Webhook').item.json.briefId }}",
  "userId": "{{ $('Webhook').item.json.userId }}",
  "elementType": "{{ $('Webhook').item.json.elementType }}",
  "productTitle": "{{ $('Webhook').item.json.productTitle }}",
  "asin": "{{ $('Webhook').item.json.asin }}",
  "status": "completed",
  "timestamp": "{{ new Date().toISOString() }}"
}
```

**File Upload:**
- Field name: `image`
- Source: The generated image from previous node

### Step 3: Test Workflow
After updating the configuration:
1. Save the workflow
2. Test with sample data
3. Verify the image is received by our webhook endpoint
4. Check that the image appears in the uploads folder
5. Confirm the database is updated with the image URL

## Workflow Data Flow
1. Frontend sends webhook to N8N with element data
2. N8N generates image using AI
3. N8N sends completed image + metadata to our `/api/webhook/image-completed` endpoint
4. Our application saves the image and updates the database
5. Frontend polling detects the new image and displays it

## Verification
- Check server logs for "🖼️ N8N Image Completion Webhook received"
- Verify files appear in `/uploads/` directory
- Confirm database `brief_elements` table shows `uploaded_image_url`
- Frontend should stop loading and display the generated image

## Troubleshooting
If images still don't appear:
1. Check N8N workflow execution logs
2. Verify webhook URL is correct and accessible
3. Test webhook endpoint manually
4. Check server logs for error messages
5. Verify file permissions on uploads directory

## Test Command
Test the webhook endpoint manually:
```bash
curl -X POST "https://a1f983bf-2bf2-4f9c-9266-c540c8cc925c-00-11nm3327qfgoa.picard.replit.dev/api/webhook/image-completed" \
  -F "elementId=1436" \
  -F "status=completed" \
  -F "elementType=hero" \
  -F "test=true"
```