import https from 'https';
import fs from 'fs';
import path from 'path';
import type { Express } from 'express';

/**
 * HTTPS Server Configuration for keplo.com SSL Certificates
 * This module sets up HTTPS support using the provided SSL certificates
 */

export function createHttpsServer(app?: Express) {
  try {
    // Check if SSL certificates exist
    const sslPath = path.join(process.cwd(), 'ssl');
    const certPath = path.join(sslPath, 'keplo.com.crt');
    const keyPath = path.join(sslPath, 'keplo.com.key');
    const fullchainPath = path.join(sslPath, 'fullchain.crt');

    // Verify certificate files exist
    if (!fs.existsSync(certPath) || !fs.existsSync(keyPath)) {
      console.log('⚠️  SSL certificates not found, running HTTP only');
      return null;
    }

    // Load SSL certificates
    const httpsOptions = {
      key: fs.readFileSync(keyPath, 'utf8'),
      cert: fs.readFileSync(fs.existsSync(fullchainPath) ? fullchainPath : certPath, 'utf8'),
      // Add intermediate certificate if available
      ca: fs.existsSync(path.join(sslPath, 'intermediate.crt')) 
        ? fs.readFileSync(path.join(sslPath, 'intermediate.crt'), 'utf8')
        : undefined,
      
      // Security options
      secureProtocol: 'TLSv1_2_method',
      ciphers: [
        'ECDHE-RSA-AES128-GCM-SHA256',
        'ECDHE-RSA-AES256-GCM-SHA384',
        'ECDHE-RSA-AES128-SHA256',
        'ECDHE-RSA-AES256-SHA384'
      ].join(':'),
      honorCipherOrder: true
    };

    // Create HTTPS server (app will be passed when available)
    const httpsServer = app ? https.createServer(httpsOptions, app) : null;

    console.log('🔒 SSL certificates loaded successfully');
    console.log('📜 Certificate details:');
    console.log(`   - Domains: keplo.com, www.keplo.com (both supported)`);
    console.log(`   - Issuer: GoDaddy Secure Certificate Authority - G2`);
    console.log(`   - Valid until: August 11, 2026`);

    return httpsServer;

  } catch (error) {
    console.error('❌ Error setting up HTTPS server:', error);
    console.log('🔄 Falling back to HTTP only');
    return null;
  }
}

/**
 * Start HTTPS server if certificates are available
 */
export function startHttpsServer(port: number = 443) {
  const httpsServer = createHttpsServer();
  
  if (httpsServer) {
    httpsServer.listen(port, () => {
      console.log(`🚀 HTTPS Server running on port ${port}`);
      console.log(`🌐 Secure access: https://keplo.com`);
      console.log(`🌐 Secure access: https://www.keplo.com`);
    });

    httpsServer.on('error', (error: any) => {
      if (error.code === 'EACCES') {
        console.log(`⚠️  Permission denied for port ${port}. Try port 8443 instead.`);
        if (port === 443) {
          startHttpsServer(8443);
        }
      } else {
        console.error('❌ HTTPS server error:', error);
      }
    });

    return httpsServer;
  }

  return null;
}