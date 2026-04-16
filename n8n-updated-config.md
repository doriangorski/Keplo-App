# Updated N8N Configuration for Hero Direction Updates

## What Changed
The frontend now sends the element ID directly as `elementId` in the webhook payload, so N8N no longer needs to parse the `modifications.target` field.

## Updated JSON Body Structure for N8N

Replace your current body configuration in the "Update Creative Brief" HTTP Request node with:

```json
{
  "updatedElements": [
    {
      "id": {{ $json.body.elementId }},
      "type": "hero",
      "newDirection": {{ JSON.stringify($json.output) }}
    }
  ],
  "briefId": {{ $json.body.briefId }},
  "target": "hero-1"
}
```

## What the Frontend Now Sends

When you're in the Hero Optimiser (SERP preview), the frontend will send these fields:
- `elementId`: The direct element ID (e.g., 14797)
- `briefId`: The brief ID (e.g., 1181)
- `modifications.target`: Still included for backward compatibility ("hero-14797")
- `SERP`: "Activated" (to indicate Hero Optimiser context)
- `serpContext`: JSON object with product details

## Key Benefits
- No more string parsing needed in N8N
- Direct access to element ID
- Simpler, more reliable configuration
- Less chance of parsing errors

## Full HTTP Request Node Settings

**Method:** POST
**URL:** `https://keploscraper.com/api/webhook/update-hero-direction`
**Authentication:** None
**Body Content Type:** JSON
**Headers:**
- Content-Type: `application/json`

**Body:** (use the JSON structure shown above)

## Testing
After updating your N8N configuration:
1. Go to Hero Optimiser in your app
2. Send a message asking to update the creative direction
3. Check that the element gets updated correctly in the database
4. You should see "Updated 1 element(s)" in the response