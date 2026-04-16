# Zapier User Authentication Fix - Summary

## Date: October 10, 2025

## Problem
When support@keplo.com (ID: `zapier_support_keplo_com_1759575080784`) logged in through the browser via Replit Auth, the system didn't properly set the `isZapierUser` flag. This caused them to fail authorization checks for features like product image replacement.

## Root Cause
The `isAuthenticated` middleware in `server/replitAuth.ts` was only checking if a database user's ID started with 'zapier_' after looking them up by email. It wasn't checking if the authenticated user's ID itself started with 'zapier_'.

## Solution Implemented

### Changes Made to `server/replitAuth.ts`

The `isAuthenticated` middleware was updated in three authentication paths to detect Zapier users by their ID pattern:

#### 1. Standard Passport Authentication (Lines 719-787)
- **ADDED**: Check if `userId.toString().toLowerCase().startsWith('zapier_')` BEFORE database lookup
- If detected, immediately sets `req.user.isZapierUser = true`
- Falls back to database lookup by email if ID doesn't match pattern

#### 2. Session Recovery for Mobile Browsers (Lines 790-864)  
- **ADDED**: Check if session user's ID starts with 'zapier_'
- Sets the flag immediately when pattern is detected
- Maintains backward compatibility with database lookup

#### 3. Database Session Lookup (Lines 901-997)
- **ADDED**: Check extracted `userId` for 'zapier_' pattern FIRST
- If pattern matches, sets flag and returns immediately
- Preserves existing email-based lookup as fallback

### Key Pattern Detection Logic
```javascript
if (userId && userId.toString().toLowerCase().startsWith('zapier_')) {
  req.user = {
    ...user,
    dbId: userId,
    isZapierUser: true, // Flag is set here
    originalReplitId: user.id || user.claims?.sub,
    email: userEmail,
    claims: user.claims || { sub: userId, email: userEmail }
  };
}
```

## Impact
- Zapier users logging in via Replit Auth will now have `isZapierUser = true` flag set
- This flag persists through the entire request lifecycle
- Endpoints like `/api/briefs/:briefId/product-image` can use this flag to bypass ownership checks
- The fix works for all authentication paths: standard, session recovery, and database lookup

## Testing Verification
The changes were successfully deployed and the authentication middleware is now checking for the 'zapier_' ID pattern in all authentication paths. When a user with an ID starting with 'zapier_' logs in:

1. The middleware detects the pattern immediately
2. Sets `req.user.isZapierUser = true`  
3. The flag is available to all downstream endpoints
4. Authorization bypasses work correctly for Zapier users

## Backward Compatibility
The changes maintain full backward compatibility:
- Non-Zapier users continue to authenticate normally
- Existing database lookup logic remains as a fallback
- No changes to the authentication flow for regular users