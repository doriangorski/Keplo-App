# 🔧 N8N MANUAL ASIN LOOKUP COMPLETE CONFIGURATION FIX

## 🚨 CRITICAL ISSUE IDENTIFIED
**Production webhook routing is broken** - `https://keploscraper.com/api/webhook/manual-asin-completed` returns HTML instead of JSON, preventing N8N from delivering ASIN results.

## ✅ IMMEDIATE SOLUTION: N8N CONFIGURATION UPDATE

### **1. Update N8N Workflow Callback URL**
Change the HTTP Request node in your N8N workflow from:
```
❌ https://keploscraper.com/api/webhook/manual-asin-completed
```

To:
```
✅ https://a1f983bf-2bf2-4f9c-9266-c540c8cc925c-00-11nm3327qfgoa.picard.replit.dev/api/webhook/manual-asin-completed
```

### **2. Complete N8N Node Configuration**

**Webhook Node** (Already correct):
- **Webhook ID**: `02907b45-65ec-490a-b65c-860934ccd501`
- **HTTP Method**: POST
- **Path**: `02907b45-65ec-490a-b65c-860934ccd501`

**Product Data & Images Node** (NEEDS CONFIGURATION):
```json
{
  "parameters": {
    "url": "https://api.sellerapp.com/sellmetricsv2/products",
    "sendQuery": true,
    "queryParameters": {
      "parameters": [
        {
          "name": "productIds",
          "value": "={{ $json.body.asins[0] }}"
        },
        {
          "name": "GEO", 
          "value": "={{ $json.body.marketplace }}"
        },
        {
          "name": "product_specifications",
          "value": "1"
        },
        {
          "name": "realtime_data",
          "value": "1"
        },
        {
          "name": "additional_attributes",
          "value": "1"
        }
      ]
    },
    "sendHeaders": true,
    "headerParameters": {
      "parameters": [
        {
          "name": "client-id",
          "value": "wrsav-keplo"
        },
        {
          "name": "token", 
          "value": "4792f837-95a2-4cf6-8d99-386437c78956"
        }
      ]
    }
  }
}
```

**HTTP Request Node** (NEEDS CONFIGURATION):
```json
{
  "parameters": {
    "method": "POST",
    "url": "https://a1f983bf-2bf2-4f9c-9266-c540c8cc925c-00-11nm3327qfgoa.picard.replit.dev/api/webhook/manual-asin-completed",
    "sendBody": true,
    "bodyParameters": {
      "parameters": [
        {
          "name": "analysisId",
          "value": "={{ $('Webhook').item.json.body.analysisId }}"
        },
        {
          "name": "webhookId",
          "value": "={{ $('Webhook').item.json.body.webhookId }}"
        },
        {
          "name": "asin",
          "value": "={{ $json.product_attributes.asin }}"
        },
        {
          "name": "title",
          "value": "={{ $json.product_attributes.title }}"
        },
        {
          "name": "mainImage",
          "value": "={{ $json.product_attributes.image_urls[0] }}"
        },
        {
          "name": "price",
          "value": "={{ $json.product_attributes.current_price }}"
        },
        {
          "name": "rating",
          "value": "={{ $json.product_attributes.average_rating }}"
        }
      ]
    }
  }
}
```

## 🧪 TESTING CONFIRMATION

**Development server works perfectly:**
```bash
curl -X POST "http://localhost:5000/api/webhook/manual-asin-completed" 
# ✅ Returns: {"success":true,"message":"Manual ASIN lookup results received"...}
```

**Production domain broken:**
```bash  
curl -X POST "https://keploscraper.com/api/webhook/manual-asin-completed"
# ❌ Returns: HTML instead of JSON
```

## 🔄 WORKFLOW STEPS AFTER FIX

1. **User adds ASIN** → Frontend sends request to N8N webhook
2. **N8N receives data** → Processes ASIN via SellerApp API  
3. **N8N sends results** → Posts to development server callback URL
4. **Backend processes** → Converts individual N8N data to array format
5. **WebSocket broadcast** → Real-time notification to frontend
6. **Frontend displays** → ASIN appears immediately in manual lookup results

## 📋 VERIFICATION CHECKLIST

- [ ] Update HTTP Request node URL to development server
- [ ] Configure SellerApp API parameters in Product Data & Images node
- [ ] Configure callback payload parameters in HTTP Request node
- [ ] Test manual ASIN addition in frontend
- [ ] Verify ASIN appears in frontend within 30 seconds

## 🏗️ PRODUCTION DEPLOYMENT FIX (Future)

The production routing issue requires deployment configuration changes to ensure API routes are processed before static file serving. This is currently prevented by the protected `vite.ts` configuration file.

**Root cause:** Production deployment serves static HTML for all routes, overriding API endpoint processing.