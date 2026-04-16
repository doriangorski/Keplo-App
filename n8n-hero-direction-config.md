# N8N Hero Direction Update Webhook Configuration

## Webhook Endpoint
Your backend endpoint to call: `https://YOUR_REPLIT_URL/api/webhook/update-hero-direction`

## HTTP Request Node Configuration

### Node Settings
- **Name**: Update Hero Direction
- **Method**: POST  
- **URL**: `https://YOUR_REPLIT_URL/api/webhook/update-hero-direction`
- **Authentication**: None
- **Body Content Type**: JSON (CRITICAL - Must be JSON, not Form-Data or Raw)

### JSON Body Structure
```json
{
  "briefId": {{ $json.briefId }},
  "userId": {{ $json.userId }},  
  "newDirection": {{ $json.output }},
  "webhookId": {{ $json.webhookId }}
}
```

## Field Mappings

1. **briefId**: The design brief ID from your workflow
   - Example: `14797`
   - Source: From earlier nodes in your workflow

2. **userId**: The user ID who initiated the request
   - Example: `"user123"` or numeric ID
   - Source: From earlier nodes in your workflow

3. **newDirection**: The full creative direction text from AI
   - CRITICAL: Map this to `{{ $json.output }}` or wherever your AI response is stored
   - This is the complete creative direction text (can be up to 2000 chars)
   - Example: "Create a vibrant hero image featuring the product..."

4. **webhookId**: Unique identifier for tracking this webhook call
   - Example: `"wh_abc123"`
   - Can be generated with `{{ $uuid() }}` if needed

## What This Endpoint Does

1. **Receives** the 4 fields from N8N
2. **Validates** all required fields are present
3. **Adds** `target: "hero-1"` automatically (hardcoded)
4. **Forwards** to keploscraper.com with this exact 5-field structure:
   ```json
   {
     "briefId": "14797",
     "userId": "user123",
     "target": "hero-1",  // Always this value
     "newDirection": "Full creative direction text...",
     "webhookId": "wh_abc123"
   }
   ```
5. **Updates** local database for consistency
6. **Returns** success/error response to N8N

## Success Response
```json
{
  "success": true,
  "message": "Hero direction updated successfully",
  "briefId": "14797",
  "timestamp": "2024-11-19T10:30:00.000Z"
}
```

## Error Responses

### Missing Fields (400)
```json
{
  "success": false,
  "error": "Missing required fields",
  "required": ["briefId", "userId", "newDirection", "webhookId"],
  "received": ["briefId", "userId"]  // Example of what was actually sent
}
```

### External API Error (4xx/5xx)
```json
{
  "success": false,
  "error": "External API error",
  "status": 400,
  "message": "Error details from keploscraper.com"
}
```

## Testing the Endpoint

You can test directly with curl:
```bash
curl -X POST https://YOUR_REPLIT_URL/api/webhook/update-hero-direction \
  -H "Content-Type: application/json" \
  -d '{
    "briefId": "14797",
    "userId": "testuser",
    "newDirection": "Create a professional hero image showcasing the product with elegant lighting",
    "webhookId": "test_webhook_123"
  }'
```

## Common Issues & Solutions

1. **400 Bad Request**: Ensure all 4 fields are present in the JSON body
2. **Body Type Error**: Make sure HTTP Request node uses JSON body type, not Raw or Form-Data
3. **Empty Direction**: Verify `{{ $json.output }}` contains the AI response text
4. **Quotes in Direction**: The backend automatically handles escaping - no manual escaping needed