# N8N Creative Direction Update - Configuration Guide

## Overview
This guide explains how to configure N8N to update creative directions for hero images, listing images, and A+ content modules using the new unified endpoint.

## Endpoint URL
```
POST https://keplo-tests-beta.replit.app/api/webhook/n8n/update-element
```

## Supported Element Types

The endpoint supports updating creative directions for:
- **Hero Image**: `hero`
- **Listing Images**: `listing_1`, `listing_2`, `listing_3`, `listing_4`, `listing_5`, `listing_6`
- **A+ Content Modules**: `aplus_1`, `aplus_2`, `aplus_3`, `aplus_4`, `aplus_5`, `aplus_6`

## Payload Format

The endpoint expects a JSON payload with these exact fields:

```json
{
  "briefId": 1181,                    // Number - the design brief ID
  "elementType": "hero",              // String - see supported types above
  "newDirection": "Your creative...", // String - the new creative direction text
  "userId": "42850877"                // String - the user ID for WebSocket updates
}
```

## N8N Workflow Configuration

### Step 1: Webhook Trigger
Your N8N workflow should start with a webhook trigger that receives:
- `briefId` - from the initial request
- `userId` - from the initial request
- `elementId` or `target` - to determine which element to update
- `modifications.newDirection` - the new creative direction text

### Step 2: Set Node - Map Element Type
Add a Set node to map the incoming element identifier to the correct `elementType`:

**Expression Examples:**
```javascript
// If you receive "hero-14797" in target field:
elementType = {{$json.body.modifications.target.split('-')[0]}}

// If you receive element position like "listing_2":
elementType = {{$json.body.elementType}}

// For more complex mapping:
elementType = {{
  $json.body.modifications.target.includes('hero') ? 'hero' :
  $json.body.modifications.target.includes('listing') ? 
    'listing_' + $json.body.modifications.position :
  'aplus_' + $json.body.modifications.position
}}
```

### Step 3: HTTP Request Node
Configure the HTTP Request node with these settings:

**Method:** `POST`

**URL:** `https://keplo-tests-beta.replit.app/api/webhook/n8n/update-element`

**Headers:**
```json
{
  "Content-Type": "application/json"
}
```

**Body (JSON):**
```json
{
  "briefId": "={{Number($json.body.briefId)}}",
  "elementType": "={{$json.elementType}}",
  "newDirection": "={{$json.body.modifications.newDirection}}",
  "userId": "={{$json.body.userId}}"
}
```

### Step 4: Error Handling
Add an IF node after the HTTP Request to check the response:

**Condition:**
```javascript
{{$json.statusCode}} equals 200
```

**True Branch:** Send success response back
**False Branch:** Send error details back with `{{$json.error}}`

## Example Payloads

### Update Hero Image
```json
{
  "briefId": 1181,
  "elementType": "hero",
  "newDirection": "Focus on product durability with reinforced stitching visible, professional photography style",
  "userId": "42850877"
}
```

### Update Listing Image 2
```json
{
  "briefId": 1181,
  "elementType": "listing_2",
  "newDirection": "Show product in use during outdoor activities, emphasize weather resistance",
  "userId": "42850877"
}
```

### Update A+ Content Module 3
```json
{
  "briefId": 1181,
  "elementType": "aplus_3",
  "newDirection": "Create comparison chart showing advantages over competitors, clean infographic style",
  "userId": "42850877"
}
```

## Response Format

### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Creative direction updated successfully",
  "elementId": 14797,
  "elementType": "hero",
  "briefId": 1181
}
```

### Error Response (400 Bad Request)
```json
{
  "success": false,
  "message": "Validation error",
  "error": "Missing required field: newDirection",
  "required": ["briefId", "elementType", "newDirection", "userId"]
}
```

### Not Found Response (404)
```json
{
  "success": false,
  "message": "Element not found",
  "error": "No hero element found for brief 1181"
}
```

## Testing the Endpoint

### Using cURL
Test the endpoint directly with cURL:

```bash
# Update hero image
curl -X POST https://keplo-tests-beta.replit.app/api/webhook/n8n/update-element \
  -H "Content-Type: application/json" \
  -d '{
    "briefId": 1181,
    "elementType": "hero",
    "newDirection": "Focus on premium quality and durability",
    "userId": "42850877"
  }'

# Update listing image 3
curl -X POST https://keplo-tests-beta.replit.app/api/webhook/n8n/update-element \
  -H "Content-Type: application/json" \
  -d '{
    "briefId": 1181,
    "elementType": "listing_3",
    "newDirection": "Show product from multiple angles",
    "userId": "42850877"
  }'
```

## Debugging Tips

1. **Check Server Logs**: Look for these log messages:
   ```
   🎯 N8N Element Update Webhook received
   ✅ Validation passed for element type: hero
   🔍 Looking up element: hero for brief 1181
   ✅ Successfully updated element 14797
   📡 Broadcasting update to user 42850877
   ```

2. **Common Errors and Solutions**:
   - **"Missing required field"**: Ensure all 4 fields are present in the payload
   - **"Invalid briefId"**: briefId must be a number, not a string
   - **"Invalid element type"**: Use exact format like "listing_1" not "listing1" or "listing_image_1"
   - **"Element not found"**: Check that the brief exists and has the specified element type

3. **WebSocket Updates**: After successful update, the UI should refresh automatically. Check browser console for:
   ```
   ✨ Creative direction update detected!
   ```

## Important Notes

- **briefId** must be a number (use `Number()` in N8N if needed)
- **userId** should be a string
- **elementType** must match exactly (case-sensitive)
- **newDirection** can be any length of text
- WebSocket updates only work if the user is currently viewing the brief

## Support

If you encounter issues:
1. Check server logs at `/tmp/logs/`
2. Verify the payload format matches exactly
3. Test with cURL first to isolate N8N issues
4. Ensure the brief and element exist in the database