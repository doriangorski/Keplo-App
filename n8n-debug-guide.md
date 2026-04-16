# N8N Configuration Debug Guide for keploscraper.com Integration

## 🧪 Debug Endpoint Available

I've created a test endpoint that mimics keploscraper.com's expected behavior:

**Test URL:** `https://[your-replit-domain]/api/test/keploscraper-debug`

This endpoint will:
- Log exactly what N8N sends
- Validate all required fields
- Return detailed error messages showing what's missing or wrong
- Match keploscraper's error format

## Step 1: Test with Debug Endpoint First

In your N8N "Update Creative Brief" HTTP Request node, temporarily change:
- **FROM:** `https://keploscraper.com/api/webhook/update-creative-direction`
- **TO:** `https://[your-replit-domain]/api/test/keploscraper-debug`

## Step 2: Check Field Extraction Paths

The most common issue is incorrect field paths. N8N receives the data nested in `body`, so you must use:

### ❌ INCORRECT Paths (won't work):
```javascript
{{ $json.modifications.target }}
{{ $json.briefId }}
{{ $json.userId }}
```

### ✅ CORRECT Paths (use these):
```javascript
{{ $json.body.modifications.target }}
{{ $json.body.briefId }}
{{ $json.body.userId }}
```

## Step 3: Proper N8N HTTP Request Configuration

```json
{
  "briefId": {{ Number($json.body.briefId) }},
  "userId": {{ JSON.stringify($json.body.userId) }},
  "target": {{ JSON.stringify($json.body.modifications.target) }},
  "newDirection": {{ JSON.stringify($json.output) }},
  "webhookId": {{ JSON.stringify($json.body.webhookId) }}
}
```

### Important Notes:
1. **briefId** must be a number: `{{ Number($json.body.briefId) }}`
2. **userId** should be a string: `{{ JSON.stringify($json.body.userId) }}`
3. **target** comes from nested field: `{{ JSON.stringify($json.body.modifications.target) }}`
4. **newDirection** comes from your AI node output: `{{ JSON.stringify($json.output) }}`
5. **webhookId** is a string: `{{ JSON.stringify($json.body.webhookId) }}`

## Step 4: Debug Process

1. **Send a test message** from Hero Optimiser
2. **Check your server logs** - you'll see:
   ```
   🔍 KEPLOSCRAPER DEBUG ENDPOINT HIT
   📦 Body received: { ... }
   ```
3. **Look for validation issues:**
   - If you see `❌ Validation issues: ["briefId is missing"]` - check the path
   - If you see `❌ briefId should be number, got string` - add `Number()` wrapper
   - If you see `❌ target is missing` - check `$json.body.modifications.target`

## Step 5: Common Fixes

### If "target is missing":
- Check Expression: `{{ $json.body.modifications.target }}`
- Add debugging: In N8N, add a Set node before HTTP Request to inspect:
  ```javascript
  target: {{ $json.body.modifications.target }}
  hasModifications: {{ Object.keys($json.body.modifications || {}).length > 0 }}
  ```

### If "briefId should be number":
- Change from: `{{ $json.body.briefId }}`
- To: `{{ Number($json.body.briefId) }}`

### If "newDirection is missing":
- Check your AI node's output field name
- Common variations:
  - `{{ $json.output }}`
  - `{{ $json.response }}`
  - `{{ $json.message }}`
  - `{{ $json['AI Response'] }}`

## Step 6: Once Working with Debug Endpoint

When the debug endpoint returns:
```json
{
  "success": true,
  "message": "Test endpoint received valid payload",
  "received": { ... }
}
```

Then switch back to the real keploscraper URL and it should work!

## Example Successful Payload

Your N8N should be sending exactly this structure:
```json
{
  "briefId": 1181,                    // NUMBER, not string
  "userId": "42850877",               // STRING
  "target": "hero-14797",            // STRING with full element ID
  "newDirection": "Your AI text...", // STRING with actual content
  "webhookId": "5MU0TWqcUYXOHjokizFLD" // STRING
}
```

## Still Having Issues?

Check the server logs for the exact payload N8N is sending. The debug endpoint will show you:
1. What fields are missing
2. What types are wrong
3. The exact payload structure received

This will help you identify the exact N8N configuration issue!