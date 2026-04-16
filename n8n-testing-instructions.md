# N8N Testing Instructions - Immediate Action Required

## Step 1: Configure N8N to Use Debug Endpoint (5 minutes)

### In your N8N workflow, find the "Update Creative Brief" HTTP Request node and temporarily change:

**CHANGE FROM:**
```
URL: https://keploscraper.com/api/webhook/update-creative-direction
```

**CHANGE TO:**
```
URL: https://a1f983bf-2bf2-4f9c-9266-c540c8cc925c-00-11nm3327qfgoa.picard.replit.dev/api/test/keploscraper-debug
```

## Step 2: Test from Hero Optimiser

1. Go back to your design brief (ID: 1138)
2. Open Hero Optimiser (SERP preview)
3. Send a message like "update the main image"
4. Watch your server logs

## Step 3: What to Look For in Server Logs

You'll see one of these responses:

### ✅ Success Response:
```json
{
  "success": true,
  "message": "Test endpoint received valid payload",
  "received": {
    "briefId": 1181,
    "userId": "42850877",
    "target": "hero-14797",
    "newDirection": "Your AI text...",
    "webhookId": "5MU0TWqcUYXOHjokizFLD"
  }
}
```

### ❌ Error Response (what we need to fix):
```json
{
  "errorMessage": "Bad request - please check your parameters",
  "errorDetails": {
    "issues": [
      "target is missing",
      "briefId should be number, got string"
    ]
  },
  "receivedPayload": {
    // Shows what N8N actually sent
  }
}
```

## Step 4: Common N8N Configuration Fixes

Based on what error you see, apply these fixes in your N8N HTTP Request node:

### If "target is missing":
Your N8N JSON body should use:
```javascript
"target": {{ JSON.stringify($json.body.modifications.target) }}
```
NOT:
```javascript
"target": {{ $json.modifications.target }}  // WRONG - missing 'body'
```

### If "briefId should be number, got string":
Your N8N JSON body should use:
```javascript
"briefId": {{ Number($json.body.briefId) }}
```
NOT:
```javascript
"briefId": {{ JSON.stringify($json.body.briefId) }}  // WRONG - makes it a string
```

### If "newDirection is missing":
Check that your AI node output is being referenced correctly:
```javascript
"newDirection": {{ JSON.stringify($json.output) }}
```

You might need to check what your AI node actually outputs. Common variations:
- `{{ $json.response }}`
- `{{ $json.message }}`
- `{{ $json['AI Response'] }}`

## Step 5: The Correct N8N Configuration

Once you've identified the issues, your N8N HTTP Request node JSON body should look like:

```json
{
  "briefId": {{ Number($json.body.briefId) }},
  "userId": {{ JSON.stringify($json.body.userId) }},
  "target": {{ JSON.stringify($json.body.modifications.target) }},
  "newDirection": {{ JSON.stringify($json.output) }},
  "webhookId": {{ JSON.stringify($json.body.webhookId) }}
}
```

## Step 6: Test Again

After fixing, test from Hero Optimiser again. You should see:
```
🔍 KEPLOSCRAPER DEBUG ENDPOINT HIT
✅ All fields present and valid
```

## Step 7: Switch Back to Real Endpoint

Once the debug endpoint returns success, switch back to:
```
URL: https://keploscraper.com/api/webhook/update-creative-direction
```

And test one more time. The creative direction should now update in your UI!

## Need Help?

Check the server logs at each step. The debug endpoint will tell you EXACTLY what's wrong with the payload.