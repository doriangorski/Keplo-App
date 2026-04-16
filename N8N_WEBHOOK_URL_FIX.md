# N8N Webhook URL Configuration Fix

## Problem Identified
N8N is configured to send requests to `https://keploscraper.com/api/webhook/revision-completed` but this URL is returning HTML 400 error pages instead of reaching our properly configured API endpoint.

## Current Status
- ✅ Local webhook endpoint works perfectly (`http://localhost:5000/api/webhook/revision-completed`)
- ✅ All form data parsing and processing logic is correct
- ✅ WebSocket notifications work properly
- ✅ Database updates function correctly
- ❌ Production server at `keploscraper.com` doesn't properly handle API routing

## Solution Options

### Option 1: Use Correct Production URL (Recommended)
Update N8N HTTP Request node configuration to use the correct production webhook URL:

**Current (Broken):**
```
https://keploscraper.com/api/webhook/revision-completed
```

**Corrected (Should Work):**
```
https://a1f983bf-2bf2-4f9c-9266-c540c8cc925c-00-11nm3327qfgoa.picard.replit.dev/api/webhook/revision-completed
```

### Option 2: Alternative Endpoint (Backup)
If the main endpoint continues to fail, use the alternative endpoint we created:

```
https://a1f983bf-2bf2-4f9c-9266-c540c8cc925c-00-11nm3327qfgoa.picard.replit.dev/webhook/content-revision-complete
```

## N8N Configuration Steps

1. **Open N8N workflow:** Content Revisions
2. **Edit HTTP Request node** (currently showing 400 Bad Request error)
3. **Update URL field** to use Option 1 URL above
4. **Verify all parameters are correctly configured:**
   - userID: `{{ $('Webhook').item.json.body.userId }}`
   - briefId: `{{ $('Webhook').item.json.body.briefId }}`
   - webhookId: `{{ $('Webhook').item.json.body.webhookId }}`
   - Multiple imageId/revisedCreativeDirection pairs as currently configured

## Parameter Validation
The current N8N parameter configuration is correct, including:
- ✅ Multiple imageId parameters
- ✅ Multiple revisedCreativeDirection parameters  
- ✅ Handling of the typo parameter `=revisedCreativeDirection` (our endpoint fixes this automatically)

## Test Verification
Once updated, test the workflow by submitting a content revision request. You should see:
1. N8N workflow completes successfully
2. Real-time WebSocket notification in the browser
3. Updated creative directions in the design brief
4. Success message: "Revision processing completed! Updated X elements with new creative directions."

## Technical Details
- Our endpoint handles both correct and malformed parameter names
- Form data parsing supports arrays and single values
- Comprehensive error handling prevents workflow failures
- WebSocket integration provides real-time user feedback

The webhook endpoint is fully functional - only the URL configuration needs updating in N8N.