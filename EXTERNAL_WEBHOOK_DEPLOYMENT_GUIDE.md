# External Webhook Deployment Guide

## Issue Identified
Replit's development server (`npm run dev`) blocks external webhook access, causing 404 errors for Zapier integration. All webhook endpoints return "Not Found" when accessed externally during development.

## Solution: Deploy to Production
The webhook endpoints are properly configured and tested locally. External access requires production deployment.

## Production Webhook Configuration

### Primary Endpoint
**URL:** `https://keplo-analytics.replit.app/ai-club-webhook`
**Method:** POST
**Content-Type:** application/json

### Request Body
```json
{
  "email": "customer@example.com",
  "first_name": "Customer",
  "last_name": "Name"
}
```

### Response
```json
{
  "success": true,
  "message": "AI Club membership processed successfully",
  "userId": "user_id",
  "email": "customer@example.com",
  "tokens": 100
}
```

## Deployment Steps
1. Click the "Deploy" button in Replit
2. Select "Autoscale" deployment target
3. Wait for deployment to complete
4. Test webhook endpoint at production URL

## Post-Deployment Testing
Use this curl command to verify:
```bash
curl -X POST https://keplo-analytics.replit.app/ai-club-webhook \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com"}'
```

## Zapier Configuration
Once deployed, configure Zapier webhook:
- URL: `https://keplo-analytics.replit.app/ai-club-webhook`
- Method: POST
- Body: `{"email": "{{Customer Email}}"}`

## Features Enabled After Deployment
- Automatic AI Club account creation
- 100 analysis token allocation
- Mailchimp integration with tags
- Welcome email automation
- Stan Store purchase synchronization