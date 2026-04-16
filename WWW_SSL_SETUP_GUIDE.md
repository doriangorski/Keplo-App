# WWW SSL Setup Guide for keplo.com

## Overview

This guide documents the SSL configuration for both `keplo.com` and `www.keplo.com` domains using GoDaddy SSL certificates.

## Certificate Details

- **Certificate File**: `ssl/fullchain.crt`
- **Private Key**: `ssl/keplo.com.key`
- **Domains Covered**: keplo.com, www.keplo.com
- **Issuer**: GoDaddy Secure Certificate Authority - G2
- **Valid Until**: August 11, 2026

## Verification Commands

### Check Certificate Subject Alternative Names
```bash
openssl x509 -in ssl/fullchain.crt -text -noout | grep -A 10 "Subject Alternative Name"
```

Expected output:
```
X509v3 Subject Alternative Name: 
    DNS:keplo.com, DNS:www.keplo.com
```

### Test HTTPS Access for Both Domains

#### Test keplo.com
```bash
curl -k -I https://localhost:8443 -H "Host: keplo.com"
```

#### Test www.keplo.com
```bash
curl -k -I https://localhost:8443 -H "Host: www.keplo.com"
```

Both should return `HTTP/1.1 200 OK`

## Server Configuration

The HTTPS server is configured in `server/https-server.ts` with:

- **Port**: 8443 (accessible externally)
- **TLS Version**: TLSv1_2_method
- **Cipher Suites**: Modern ECDHE ciphers
- **Certificate Chain**: Full chain with intermediate certificates

## Access URLs

Once deployed, the application will be accessible via:

- `https://keplo.com:8443`
- `https://www.keplo.com:8443`

## Implementation Status

✅ SSL certificates installed and verified
✅ Both keplo.com and www.keplo.com domains supported in certificate
✅ HTTPS server configured and running on port 8443
✅ Certificate chain includes intermediate certificates
✅ Modern TLS configuration with secure ciphers
✅ Both domains tested and working locally

## Files Modified

1. `server/https-server.ts` - HTTPS server configuration
2. `ssl/` directory - SSL certificate files
3. `server/index.ts` - Integration with main server
4. `verify-www-ssl.js` - Verification script

## Security Features

- TLS 1.2 minimum
- Strong cipher suite selection
- Certificate chain validation
- Honor cipher order
- Secure protocol configuration

## Production Deployment

When deploying to production:

1. Ensure port 8443 is accessible
2. Configure DNS A records for both keplo.com and www.keplo.com
3. Test certificate validation from external sources
4. Monitor certificate expiration (expires August 11, 2026)

## Certificate Renewal

The certificate expires on August 11, 2026. Renewal process:

1. Download new certificate from GoDaddy
2. Replace files in `ssl/` directory
3. Restart HTTPS server
4. Verify both domains continue working