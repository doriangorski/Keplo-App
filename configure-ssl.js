#!/usr/bin/env node

/**
 * SSL Configuration Script for keplo.com
 * This script helps configure and test SSL certificates
 */

import fs from 'fs';
import path from 'path';
import https from 'https';

function checkCertificates() {
  console.log('🔍 Checking SSL Certificate Setup...\n');
  
  const sslPath = path.join(process.cwd(), 'ssl');
  const files = [
    'keplo.com.crt',
    'keplo.com.key', 
    'fullchain.crt',
    'intermediate.crt'
  ];
  
  console.log('📁 SSL Directory:', sslPath);
  
  files.forEach(file => {
    const filePath = path.join(sslPath, file);
    if (fs.existsSync(filePath)) {
      const stats = fs.statSync(filePath);
      console.log(`✅ ${file} - ${Math.round(stats.size / 1024)}KB`);
    } else {
      console.log(`❌ ${file} - Missing`);
    }
  });
  
  console.log('\n');
}

function validateCertificate() {
  console.log('🔒 Validating Certificate Chain...\n');
  
  try {
    const certPath = path.join(process.cwd(), 'ssl', 'fullchain.crt');
    const keyPath = path.join(process.cwd(), 'ssl', 'keplo.com.key');
    
    if (!fs.existsSync(certPath) || !fs.existsSync(keyPath)) {
      console.log('❌ Certificate or key file missing');
      return;
    }
    
    const cert = fs.readFileSync(certPath, 'utf8');
    const key = fs.readFileSync(keyPath, 'utf8');
    
    // Basic validation
    if (cert.includes('BEGIN CERTIFICATE') && key.includes('BEGIN PRIVATE KEY')) {
      console.log('✅ Certificate format valid');
      
      // Extract certificate info
      const certMatch = cert.match(/-----BEGIN CERTIFICATE-----[\s\S]*?-----END CERTIFICATE-----/);
      if (certMatch) {
        console.log('✅ Main certificate found');
        
        // Check for intermediate certificate
        const intermediateCert = cert.split('-----END CERTIFICATE-----')[1];
        if (intermediateCert && intermediateCert.includes('BEGIN CERTIFICATE')) {
          console.log('✅ Intermediate certificate found');
        } else {
          console.log('⚠️  Intermediate certificate not found in chain');
        }
      }
      
      console.log('✅ Private key format valid');
      console.log('🎯 Certificate appears ready for use');
    } else {
      console.log('❌ Invalid certificate or key format');
    }
    
  } catch (error) {
    console.error('❌ Error validating certificate:', error.message);
  }
  
  console.log('\n');
}

function testHttpsConfig() {
  console.log('⚙️  Testing HTTPS Configuration...\n');
  
  try {
    const certPath = path.join(process.cwd(), 'ssl', 'fullchain.crt');
    const keyPath = path.join(process.cwd(), 'ssl', 'keplo.com.key');
    
    const httpsOptions = {
      key: fs.readFileSync(keyPath, 'utf8'),
      cert: fs.readFileSync(certPath, 'utf8')
    };
    
    // Create a test server
    const testServer = https.createServer(httpsOptions, (req, res) => {
      res.writeHead(200, { 'Content-Type': 'text/plain' });
      res.end('SSL Test Server - keplo.com SSL Working!\n');
    });
    
    testServer.listen(8443, () => {
      console.log('✅ HTTPS test server started on port 8443');
      console.log('🌐 Test URL: https://localhost:8443');
      console.log('⏱️  Server will stop in 5 seconds...');
      
      setTimeout(() => {
        testServer.close(() => {
          console.log('✅ Test server stopped');
          console.log('🎉 SSL configuration test complete!');
        });
      }, 5000);
    });
    
    testServer.on('error', (error) => {
      console.error('❌ HTTPS test failed:', error.message);
    });
    
  } catch (error) {
    console.error('❌ Error testing HTTPS:', error.message);
  }
}

function showSummary() {
  console.log('📋 SSL Setup Summary for keplo.com');
  console.log('=====================================');
  console.log('');
  console.log('🔒 Certificate Details:');
  console.log('   Domain: keplo.com, www.keplo.com');
  console.log('   Issuer: GoDaddy Secure Certificate Authority - G2');
  console.log('   Valid: July 10, 2025 - August 11, 2026');
  console.log('');
  console.log('📁 Certificate Files:');
  console.log('   ssl/keplo.com.crt     - Main certificate');
  console.log('   ssl/keplo.com.key     - Private key');
  console.log('   ssl/fullchain.crt     - Full certificate chain');
  console.log('   ssl/intermediate.crt  - Intermediate certificate');
  console.log('');
  console.log('🚀 Deployment Options:');
  console.log('   1. Replit Deployment (Recommended)');
  console.log('   2. Manual HTTPS server setup');
  console.log('   3. External hosting (Cloudflare, AWS, etc.)');
  console.log('');
  console.log('📖 For detailed setup instructions, see SSL_SETUP_GUIDE.md');
  console.log('');
}

// Main execution
async function main() {
  showSummary();
  checkCertificates();
  validateCertificate();
  testHttpsConfig();
}

main().catch(console.error);

export {
  checkCertificates,
  validateCertificate,
  testHttpsConfig
};