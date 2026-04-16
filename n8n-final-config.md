# Final N8N Configuration for Hero Direction Updates (Direct to Keploscraper)

## Architecture Overview
N8N now sends hero direction updates directly to keploscraper.com without going through the intermediary Replit app endpoint.

## HTTP Request Node Configuration

### Endpoint Settings
- **Method:** POST
- **URL:** `https://keploscraper.com/api/webhook/update-creative-direction`
- **Authentication:** None
- **Body Content Type:** JSON

### Headers
```
Content-Type: application/json
```

### JSON Body Structure
```json
{
  "briefId": {{ $json.body.briefId }},
  "userId": {{ $json.body.userId }},
  "target": {{ $json.body.modifications.target }},
  "newDirection": {{ JSON.stringify($json.output) }},
  "webhookId": {{ $json.body.webhookId }}
}
```

## Field Mappings Explained

1. **briefId** - The design brief ID from the Master Assistant webhook payload
2. **userId** - The authenticated user ID from the Master Assistant webhook
3. **target** - The target element identifier (e.g., "hero-14797") from modifications.target
4. **newDirection** - The AI-generated creative direction text (from the AI node output)
5. **webhookId** - The webhook tracking ID from the analysis record

## What the Frontend Sends

When a user sends a message from the Hero Optimiser (SERP preview), the Master Assistant sends these fields to N8N:
- `elementId`: Direct element ID (e.g., 14797)
- `briefId`: Brief ID (e.g., 1181)
- `userId`: Authenticated user ID
- `webhookId`: Tracking ID from the analysis
- `modifications.target`: Full target string (e.g., "hero-14797")
- `SERP`: "Activated" (indicates Hero Optimiser context)
- `serpContext`: JSON object with product details

## Expected Response

Success response from keploscraper.com:
```json
{
  "success": true,
  "message": "Updated 1 element(s)",
  "updatedCount": 1
}
```

## Testing Checklist
1. ✅ Ensure N8N receives all required fields from Master Assistant webhook
2. ✅ Verify the target field is properly forwarded (e.g., "hero-14797")
3. ✅ Check that newDirection contains the full AI-generated text
4. ✅ Confirm keploscraper.com returns success response
5. ✅ Verify the creative direction is updated in the database

## Troubleshooting

If you receive "Missing required fields" error:
- Check that all 5 fields (briefId, userId, target, newDirection, webhookId) are present
- Ensure fields are at the root level of the JSON, not nested
- Verify the target field includes the full identifier (e.g., "hero-14797")

If you receive "Database update failed" error:
- Verify the element ID in the target field exists in the database
- Check that the briefId matches the element's brief