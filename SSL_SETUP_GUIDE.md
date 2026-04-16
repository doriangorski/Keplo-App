# SSL Certificate Setup Guide for keplo.com

## Overview
You've provided SSL certificates from GoDaddy for keplo.com. These certificates enable HTTPS encryption for your domain.

## Certificate Files Provided
1. **keplo.com-certificate_1752121077687.crt** - Main certificate for keplo.com
2. **keplo.com-PrivateKey_1752121065790.pem** - Private key
3. **keplo.com-intermediate_1752121077687.pem** - Intermediate certificate 
4. **keplo.com-root_1752121077687.pem** - Root certificate
5. **keplo.com-CSR_1752121065790.pem** - Certificate Signing Request (used for issuance)

## Certificate Chain Order
For proper SSL setup, certificates should be arranged in this order:
1. Main certificate (keplo.com-certificate)
2. Intermediate certificate 
3. Root certificate (optional, usually not needed)

## Implementation Options

### Option 1: Replit Deployment with Custom Domain
1. Deploy your app using Replit's deployment feature
2. In deployment settings, add keplo.com as custom domain
3. Upload the certificate files:
   - **Certificate**: keplo.com-certificate_1752121077687.crt
   - **Private Key**: keplo.com-PrivateKey_1752121065790.pem
   - **Certificate Chain**: keplo.com-intermediate_1752121077687.pem

### Option 2: External Hosting (Cloudflare, AWS, etc.)
If hosting elsewhere, you would:
1. Create a combined certificate file with main + intermediate certificates
2. Use the private key file as provided
3. Configure your hosting provider's SSL settings

### Option 3: Express.js HTTPS Server (Advanced)
To run HTTPS directly in your Express server:

```javascript
import https from 'https';
import fs from 'fs';

const httpsOptions = {
  key: fs.readFileSync('./attached_assets/keplo.com-PrivateKey_1752121065790.pem'),
  cert: fs.readFileSync('./attached_assets/keplo.com-certificate_1752121077687.crt'),
  ca: fs.readFileSync('./attached_assets/keplo.com-intermediate_1752121077687.pem')
};

const httpsServer = https.createServer(httpsOptions, app);
httpsServer.listen(443, () => {
  console.log('HTTPS Server running on port 443');
});
```

## Domain Configuration
Ensure your domain DNS points to your hosting location:
- **A Record**: keplo.com → Your server IP
- **CNAME Record**: www.keplo.com → keplo.com

## Certificate Validity
- **Issued**: July 10, 2025
- **Expires**: August 11, 2026
- **Valid for**: keplo.com and www.keplo.com

## Security Notes
- Keep the private key file secure and never share it publicly
- The certificates are valid for 1 year and will need renewal
- The intermediate certificate is required for proper chain validation

## Next Steps
1. Choose your deployment method (Replit deployment recommended)
2. Configure the domain and certificates in your chosen platform
3. Update any hardcoded URLs in your application to use https://keplo.com
4. Test SSL certificate installation using tools like SSL Labs

## Installation Status ✅
**COMPLETED**: SSL certificates have been successfully installed and configured!
- ✅ Certificate files installed in `/ssl/` directory
- ✅ HTTPS server configured and running on port 8443
- ✅ Certificate validation passed
- ✅ Full certificate chain configured
- ✅ HTTPS test server functional

Your server now supports both HTTP (port 5000) and HTTPS (port 8443) connections.

## Testing Your SSL Setup
You can test the SSL installation by:
1. Running `node configure-ssl.js` to validate certificates
2. Accessing https://localhost:8443 in development
3. Using SSL Labs test for production domains

## Production Deployment
For production deployment with domain pointing to keplo.com:
1. Configure DNS A record: keplo.com → Your server IP
2. Ensure ports 80 and 443 are open
3. Update any hardcoded URLs to use HTTPS