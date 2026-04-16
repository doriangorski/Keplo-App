#!/usr/bin/env node

/**
 * WWW SSL Verification Script
 * Verifies that SSL is properly configured for both keplo.com and www.keplo.com
 */

import https from 'https';
import fs from 'fs';
import path from 'path';

async function testHttpsConnection(hostname, port = 8443) {
  return new Promise((resolve) => {
    console.log(`🔗 Testing HTTPS connection to ${hostname}:${port}...`);
    
    const options = {
      hostname: hostname,
      port: port,
      path: '/',
      method: 'GET',
      rejectUnauthorized: false, // For testing purposes
      timeout: 5000
    };

    const req = https.request(options, (res) => {
      console.log(`✅ ${hostname} - Status: ${res.statusCode}`);
      console.log(`   - TLS Version: ${res.socket?.getProtocol?.() || 'Unknown'}`);
      console.log(`   - Cipher: ${res.socket?.getCipher?.()?.name || 'Unknown'}`);
      
      // Get certificate info
      const cert = res.socket?.getPeerCertificate();
      if (cert && cert.subject) {
        console.log(`   - Certificate Subject: ${cert.subject.CN}`);
        console.log(`   - Valid Until: ${cert.valid_to}`);
        
        if (cert.subjectaltname) {
          console.log(`   - Alt Names: ${cert.subjectaltname}`);
        }
      }
      
      resolve({ success: true, statusCode: res.statusCode });
    });

    req.on('error', (error) => {
      console.log(`❌ ${hostname} - Connection failed: ${error.message}`);
      resolve({ success: false, error: error.message });
    });

    req.on('timeout', () => {
      console.log(`⏰ ${hostname} - Connection timed out`);
      req.destroy();
      resolve({ success: false, error: 'Timeout' });
    });

    req.end();
  });
}

async function checkCertificateSubjectAltNames() {
  console.log('🔍 Checking Certificate Subject Alternative Names...\n');
  
  try {
    const certPath = path.join(process.cwd(), 'ssl', 'fullchain.crt');
    
    if (!fs.existsSync(certPath)) {
      console.log('❌ Certificate file not found');
      return false;
    }

    const cert = fs.readFileSync(certPath, 'utf8');
    
    // Extract the first certificate from the chain
    const certMatch = cert.match(/-----BEGIN CERTIFICATE-----[\s\S]*?-----END CERTIFICATE-----/);
    if (!certMatch) {
      console.log('❌ No valid certificate found in file');
      return false;
    }

    // Write temporary cert file for openssl inspection
    const tempCertPath = '/tmp/temp_cert.crt';
    fs.writeFileSync(tempCertPath, certMatch[0]);
    
    // Use Node.js crypto to parse certificate
    const crypto = await import('crypto');
    const x509 = new crypto.X509Certificate(certMatch[0]);
    
    console.log('📜 Certificate Information:');
    console.log(`   - Subject: ${x509.subject}`);
    console.log(`   - Issuer: ${x509.issuer}`);
    console.log(`   - Valid From: ${x509.validFrom}`);
    console.log(`   - Valid To: ${x509.validTo}`);
    
    // Check Subject Alternative Names
    const subjectAltName = x509.subjectAltName;
    if (subjectAltName) {
      console.log(`   - Subject Alt Names: ${subjectAltName}`);
      
      const hasKeplo = subjectAltName.includes('keplo.com');
      const hasWwwKeplo = subjectAltName.includes('www.keplo.com');
      
      console.log(`   - Supports keplo.com: ${hasKeplo ? '✅' : '❌'}`);
      console.log(`   - Supports www.keplo.com: ${hasWwwKeplo ? '✅' : '❌'}`);
      
      if (hasKeplo && hasWwwKeplo) {
        console.log('🎯 Certificate supports both keplo.com and www.keplo.com');
        return true;
      } else {
        console.log('⚠️  Certificate missing support for one or both domains');
        return false;
      }
    } else {
      console.log('❌ No Subject Alternative Names found');
      return false;
    }

    // Clean up temp file
    if (fs.existsSync(tempCertPath)) {
      fs.unlinkSync(tempCertPath);
    }
    
  } catch (error) {
    console.error('❌ Error checking certificate:', error.message);
    return false;
  }
}

async function testBothDomains() {
  console.log('🌐 Testing HTTPS access for both domains...\n');
  
  const domains = ['keplo.com', 'www.keplo.com'];
  const results = [];
  
  for (const domain of domains) {
    const result = await testHttpsConnection(domain);
    results.push({ domain, ...result });
    console.log(''); // Add spacing between tests
  }
  
  return results;
}

function showSummary(testResults, certValid) {
  console.log('📊 WWW SSL Setup Summary');
  console.log('=' .repeat(50));
  
  console.log(`\n🔒 Certificate Status: ${certValid ? '✅ Valid for both domains' : '❌ Invalid or incomplete'}`);
  
  console.log('\n🌐 Domain Access Tests:');
  testResults.forEach(result => {
    const status = result.success ? '✅ Working' : '❌ Failed';
    console.log(`   - ${result.domain}: ${status}`);
    if (!result.success && result.error) {
      console.log(`     Error: ${result.error}`);
    }
  });
  
  const allWorking = testResults.every(r => r.success) && certValid;
  
  console.log(`\n🎯 Overall Status: ${allWorking ? '✅ Both keplo.com and www.keplo.com are properly configured with SSL' : '⚠️  Some issues found'}`);
  
  if (allWorking) {
    console.log('\n✨ SSL setup complete! Both domains are accessible via HTTPS.');
    console.log('🔗 Access URLs:');
    console.log('   - https://keplo.com:8443');
    console.log('   - https://www.keplo.com:8443');
  } else {
    console.log('\n🔧 Next steps:');
    if (!certValid) {
      console.log('   - Verify SSL certificate includes both domains');
    }
    testResults.forEach(result => {
      if (!result.success) {
        console.log(`   - Fix HTTPS access for ${result.domain}`);
      }
    });
  }
}

async function main() {
  console.log('🚀 WWW SSL Verification for keplo.com\n');
  
  // Check certificate Subject Alternative Names
  const certValid = await checkCertificateSubjectAltNames();
  console.log('\n');
  
  // Test HTTPS connections
  const testResults = await testBothDomains();
  
  // Show summary
  showSummary(testResults, certValid);
}

// Run the script
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}

export { main as verifyWwwSsl };