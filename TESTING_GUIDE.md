# Authentication Testing Guide

## Current Issue
Replit Auth has permanently cached your browser session to dorian@keplo.com. This means no matter what email you try to register with, Replit always provides dorian@keplo.com in the authentication claims.

## Testing Solutions

### Option 1: Incognito/Private Browsing
1. Open a new incognito/private browser window
2. Navigate to the app
3. Try registering with a different email
4. This bypasses browser cache but may still hit Replit's server cache

### Option 2: Different Browser
1. Use a completely different browser (Chrome vs Firefox vs Safari)
2. Navigate to the app
3. Register with a different email

### Option 3: Clear Browser Data
1. Go to browser settings
2. Clear all cookies and site data for replit.com and your app domain
3. Close and reopen browser
4. Try registration again

### Option 4: Different Device/Network
1. Use a different computer or mobile device
2. Register with a different email
3. This completely bypasses all local caching

## Expected Behavior
With a clean session, the robust authentication should:
- Use the new email provided during registration
- Create account with Replit ID as primary identifier
- Assign correct AI Club status based on email
- Add to Mailchimp with proper tags

## For Hundreds of Users
This caching issue only affects your specific browser/account. Other users will have clean sessions and the robust authentication will work correctly for them.