# Product Image Replacer Fix for Zapier Users

## Problem
Zapier users were getting "unauthorized" errors when trying to use the product image replacement feature, even though they should have bypass permissions as AI Club members.

## Root Cause
The `ProductImageReplacer` component was missing Authorization header support. While other components (like `CustomImageUpload`) correctly included Bearer token headers for API requests, `ProductImageReplacer` only relied on session cookies (`credentials: 'include'`), which failed for Zapier users who authenticate via tokens.

## Solution
Added Bearer token authorization headers to all fetch requests in `ProductImageReplacer`:

### Files Modified
- `client/src/components/brief/product-image-replacer.tsx`

### Changes Made
1. **Imported queryClient** from `@/lib/queryClient` to access user authentication data

2. **Updated `handleUploadToS3` function** (lines 88-92):
   ```javascript
   const userData = queryClient.getQueryData(["/api/auth/user"]) as any;
   const authHeaders = userData?.authToken 
     ? { 'Authorization': `Bearer ${userData.authToken}` }
     : {};
   ```

3. **Updated `handleSave` function** (lines 186-191):
   ```javascript
   const userData = queryClient.getQueryData(["/api/auth/user"]) as any;
   const authHeaders = {
     'Content-Type': 'application/json',
     ...(userData?.authToken ? { 'Authorization': `Bearer ${userData.authToken}` } : {})
   };
   ```

4. **Updated `handleRemoveCustomImage` function** (lines 242-247):
   ```javascript
   const userData = queryClient.getQueryData(["/api/auth/user"]) as any;
   const authHeaders = {
     'Content-Type': 'application/json',
     ...(userData?.authToken ? { 'Authorization': `Bearer ${userData.authToken}` } : {})
   };
   ```

## Test Results
Created test script `test-product-image-replacer-fix.mjs` that verifies:
- ✅ Bearer token authentication works
- ✅ Product image replacement succeeds
- ✅ Custom image removal works
- ✅ All related endpoints accept Bearer tokens

## Impact
Zapier AI Club members can now:
- Replace product images on ANY design brief
- Remove custom images to revert to originals
- Upload custom images via the interface
- Access all features regardless of authentication method (Bearer token or session)

## Related Files
- `server/replitAuth.ts` - Authentication middleware (previously fixed)
- `server/routes.ts` - API endpoints with Zapier bypass logic
- `client/src/components/brief/CustomImageUpload.tsx` - Working example of Bearer token usage