# Complete N8N Configuration for Hero Creative Direction Updates

## ✅ What's Fixed

The backend now properly extracts and forwards `elementId` and `modifications.target` fields to N8N, ensuring the complete data flow works:

**Frontend (Master Assistant) → Backend (Chat Endpoint) → N8N → keploscraper.com**

## N8N Webhook Receives These Fields

When the Master Assistant sends a message from the Hero Optimiser, N8N will now receive:

```json
{
  "conversationId": "ea0c2ba7-9678-4390-824d-4451ff044a99",
  "userId": "42850877",
  "messageId": "89d4c6bb-f520-4ffd-8be3-d6d9663c6370",
  "currentMessage": "update the main image",
  "conversationHistory": [...],
  "briefId": 1181,
  "analysisId": 2861,
  "webhookId": "5MU0TWqcUYXOHjokizFLD",
  "elementId": "14797",               // ✅ NOW INCLUDED
  "modifications": {                  // ✅ NOW INCLUDED
    "target": "hero-14797"
  },
  "SERP": "Activated",
  "serpContext": {
    "productTitle": "...",
    "searchQuery": "...",
    "productCount": 8,
    "productAsin": "B00O50TR7S",
    "selectedImage": "..."
  },
  "callbackUrl": "...",
  "timestamp": "..."
}
```

## N8N HTTP Request Node Configuration

For the "Update Creative Brief" HTTP Request node that sends to keploscraper:

### Endpoint
- **URL:** `https://keploscraper.com/api/webhook/update-creative-direction`
- **Method:** POST
- **Authentication:** None
- **Body Content Type:** JSON

### JSON Body
```json
{
  "briefId": {{ $json.body.briefId }},
  "userId": {{ $json.body.userId }},
  "target": {{ $json.body.modifications.target }},
  "newDirection": {{ JSON.stringify($json.output) }},
  "webhookId": {{ $json.body.webhookId }}
}
```

## Key Fields Explained

1. **briefId** - The design brief ID (e.g., 1181)
2. **userId** - The authenticated user ID (e.g., "42850877")
3. **target** - Full element identifier like "hero-14797" from `modifications.target`
4. **newDirection** - The AI-generated creative direction text from your AI node
5. **webhookId** - Tracking ID for the analysis

## Testing Checklist

1. ✅ Frontend sends `elementId` and `modifications.target` when in Hero Optimiser
2. ✅ Backend extracts these fields from FormData
3. ✅ Backend includes them in the N8N webhook payload
4. ✅ N8N receives both fields in the webhook data
5. ✅ N8N forwards correct structure to keploscraper.com

## Troubleshooting

### If elementId is missing:
- Ensure you're testing from the Hero Optimiser (SERP preview)
- Check that the hero element has a valid ID in the database
- Verify the frontend is passing `serpData.elementId`

### If modifications.target is missing:
- Check that the frontend is sending `modifications.target` as FormData
- Verify the backend is extracting fields starting with "modifications."
- Check server logs for "📝 Including element targeting in N8N webhook"

### If keploscraper still rejects the payload:
- Ensure all 5 fields are at root level in the JSON
- Verify the target field contains the full identifier (e.g., "hero-14797")
- Check that newDirection contains the actual text, not an empty string

## What Changed in the Code

### Backend Changes (server/routes.ts)

1. **Chat endpoint** now extracts:
   ```javascript
   const { ..., elementId } = req.body;
   const modifications = extractModificationsFields(req.body);
   ```

2. **Webhook payload** now includes:
   ```javascript
   elementId: elementId || null,
   modifications: modifications || null,
   ```

3. **Logging** added to track element targeting:
   ```javascript
   console.log('📝 Including element targeting in N8N webhook:', {
     elementId,
     target: modifications?.target || null
   });
   ```

This ensures the complete flow from Frontend → Backend → N8N → keploscraper works correctly!