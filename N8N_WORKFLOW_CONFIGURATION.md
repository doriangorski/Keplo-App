# N8N Workflow Configuration Fix

## Issue
The N8N Hero and Listing Image workflows are sending completed images back to themselves instead of to our application, creating a circular loop.

## Solution
Update the HTTP Request node (final node) in both workflows to send completed images to our application.

## URLs to Update

### Current (Incorrect) URLs:
- Hero Images: `https://keplo.app.n8n.cloud/webhook/39018867-94f1-499c-a8b7-8dfdcbc9ffad`
- Listing Images: `https://n8n.keplo.dev/webhook/323ae4c8-492c-40ba-b7f5-392cf4817322`

### Correct URLs:
- Both workflows: `https://a1f983bf-2bf2-4f9c-9266-c540c8cc925c-00-11nm3327qfgoa.picard.replit.dev/api/webhook/image-completed`

## Workflow Steps
1. Open N8N Hero Image workflow
2. Select the final HTTP Request node
3. Update URL to the correct endpoint above
4. Repeat for Listing Image workflow
5. Test image generation

## Required N8N Webhook Data Structure

The N8N workflow must send these fields in the HTTP Request node:

```json
{
  "elementId": "{{ $('Webhook').item.json.body.elementId }}",
  "briefID": "{{ $('Webhook').item.json.body.briefId }}",
  "userId": "{{ $('Webhook').item.json.body.userId }}",
  "elementType": "{{ $('Webhook').item.json.body.elementType }}",
  "productTitle": "{{ $('Webhook').item.json.body.productTitle }}",
  "asin": "{{ $('Webhook').item.json.body.asin }}",
  "status": "completed",
  "timestamp": "{{ new Date().toISOString() }}"
}
```

Plus the image file as "image" field in multipart form data.

## Expected Behavior After Fix
1. User clicks Generate Image
2. Frontend sends webhook to N8N with complete data structure
3. N8N processes image with AI
4. N8N sends completed image + all metadata to our application
5. Our application validates element/brief relationship
6. Image saved with descriptive filename including all context
7. Database updated with proper sync tracking
8. Frontend polling detects new image and displays it
9. Generation stops automatically

## Verification
- Database `brief_elements` table should show `uploaded_image_url` populated
- Frontend should stop polling and show generated image
- No more circular webhook calls