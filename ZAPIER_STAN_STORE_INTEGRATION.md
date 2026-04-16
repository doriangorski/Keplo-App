# Zapier + Stan Store AI Club Integration Guide

## Overview
This integration automatically syncs AI Club memberships when customers purchase through Stan Store, updating our app with new members and sending welcome emails.

## Webhook Endpoint (FIXED - Working Solution)
**URL:** `https://keplo-analytics.replit.app/ai-club-webhook`
**Method:** POST
**Content-Type:** application/json

**Status:** RESOLVED - Webhook endpoint now processes before all middleware, bypassing Vite routing conflicts.

**Test Data Structure:**
```json
{
  "email": "customer@example.com",
  "first_name": "John",
  "last_name": "Doe"
}
```

## Stan Store → Zapier Setup

### Step 1: Create Zapier Trigger
1. Go to [Zapier.com](https://zapier.com) and create new Zap
2. Choose **Stan Store** as trigger app
3. Select **New Purchase** as trigger event
4. Connect your Stan Store account
5. Filter for AI Club product purchases (product name contains "AI Club")

### Step 2: Configure Webhook Action
1. Add **Webhooks by Zapier** as action app
2. Choose **POST** method
3. Set URL: `https://keplo-analytics.replit.app/api/zapier/ai-club-member`
4. Set Content-Type: `application/json`

### Step 3: Map Data Fields
Map the following Stan Store fields to webhook payload:

```json
{
  "email": "Customer Email",
  "name": "Customer Name", 
  "first_name": "First Name",
  "last_name": "Last Name",
  "purchase_date": "Purchase Date",
  "product_name": "Product Name"
}
```

## Expected Data Format

Our webhook endpoint expects this JSON structure:

```json
{
  "email": "customer@example.com",
  "name": "John Doe",
  "first_name": "John",
  "last_name": "Doe", 
  "purchase_date": "2025-06-19T10:30:00Z",
  "product_name": "Amazon AI Club Membership"
}
```

## What Happens Automatically

When someone purchases AI Club membership:

### 1. User Account Creation/Update
- Creates new user account if email doesn't exist
- Updates existing user to AI Club member status
- Adds 100 free analysis tokens
- Sets proper AI Club permissions

### 2. Mailchimp Integration
- Adds email to Mailchimp list
- Tags with "Keplo User" and "AI Club Member"
- Updates contact information

### 3. Welcome Email
- Sends branded welcome email with benefits
- Includes direct dashboard link
- Explains exclusive AI chatbot access

### 4. Platform Access
- Immediate AI Club benefits activation
- Access to exclusive AI chatbot
- Priority support status
- 100 free analysis credits

## Testing the Integration

### Test Webhook Directly
```bash
curl -X POST https://keplo-analytics.replit.app/api/zapier/ai-club-member \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "first_name": "Test",
    "last_name": "User",
    "product_name": "AI Club Membership"
  }'
```

### Expected Response
```json
{
  "success": true,
  "message": "AI Club membership processed successfully",
  "userId": "user-id-here",
  "email": "test@example.com",
  "tokens": 100
}
```

## Error Handling

The webhook includes comprehensive error handling:

- **Invalid email format**: Returns 400 error
- **Missing email**: Returns 400 error
- **Mailchimp failures**: Logs error but continues processing
- **Email send failures**: Logs error but continues processing
- **Database errors**: Returns 500 error with details

## Monitoring & Logs

All webhook activity is logged in the application console:

```
Zapier AI Club webhook received: {email: "user@example.com", ...}
Processing AI Club membership for: user@example.com
Creating new AI Club user: user@example.com
Added user@example.com to Mailchimp with AI Club tags
Welcome email sent to user@example.com
```

## Stan Store Configuration

### In your Stan Store dashboard:
1. Go to **Integrations** → **Zapier**
2. Enable Zapier integration
3. Configure webhook for purchase events
4. Test with a sample purchase

### Product Setup:
- Ensure AI Club product is properly configured
- Set clear product name for filtering in Zapier
- Configure proper purchase confirmation emails

## Zapier Best Practices

### Error Handling in Zapier:
1. Add **Filter** step to only process AI Club purchases
2. Add **Delay** step (30 seconds) to handle processing time
3. Set up **Error Notifications** for failed webhooks
4. Enable **Replay** for failed webhook attempts

### Data Validation:
- Validate email format in Zapier before sending
- Ensure required fields are present
- Handle missing name fields gracefully

## Security Considerations

- Webhook endpoint validates email format
- No authentication required (webhook is public but validates data)
- Sensitive operations (token grants) only for valid emails
- All errors logged for monitoring

## Troubleshooting

### Common Issues:

**Webhook not firing:**
- Check Zapier trigger filters
- Verify Stan Store integration is active
- Check product name matching

**User not getting AI Club access:**
- Verify email address format
- Check database for user creation
- Review webhook logs for errors

**Welcome email not sending:**
- Check SendGrid configuration
- Verify email template rendering
- Review email service logs

**Mailchimp sync failing:**
- Verify Mailchimp API keys
- Check list ID configuration
- Review Mailchimp service logs

## Support

For integration issues:
1. Check webhook endpoint logs
2. Verify Stan Store webhook configuration
3. Test Zapier flow with sample data
4. Contact support with specific error messages

This integration ensures seamless AI Club membership activation and provides immediate access to exclusive platform features.