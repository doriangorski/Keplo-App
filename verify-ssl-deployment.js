#!/usr/bin/env node

/**
 * SSL Deployment Verification Script
 * Verifies that SSL certificates are properly installed and HTTPS server is working
 */

import https from 'https';
import http from 'http';

function testHttpsConnection() {
  return new Promise((resolve, reject) => {
    console.log('🔍 Testing HTTPS connection...');
    
    const options = {
      hostname: 'localhost',
      port: 8443,
      path: '/',
      method: 'HEAD',
      rejectUnauthorized: false // Allow self-signed for localhost testing
    };

    const req = https.request(options, (res) => {
      console.log(`✅ HTTPS Response: ${res.statusCode}`);
      console.log(`🔒 SSL/TLS Protocol: ${res.socket.getProtocol()}`);
      console.log(`📜 Certificate Valid: ${res.socket.authorized ? 'Yes' : 'Self-signed/Local'}`);
      resolve(true);
    });

    req.on('error', (error) => {
      console.log(`❌ HTTPS connection failed: ${error.message}`);
      resolve(false);
    });

    req.setTimeout(5000, () => {
      console.log('⏰ HTTPS request timeout');
      req.destroy();
      resolve(false);
    });

    req.end();
  });
}

function testHttpConnection() {
  return new Promise((resolve, reject) => {
    console.log('🔍 Testing HTTP connection...');
    
    const options = {
      hostname: 'localhost',
      port: 5000,
      path: '/',
      method: 'HEAD'
    };

    const req = http.request(options, (res) => {
      console.log(`✅ HTTP Response: ${res.statusCode}`);
      resolve(true);
    });

    req.on('error', (error) => {
      console.log(`❌ HTTP connection failed: ${error.message}`);
      resolve(false);
    });

    req.setTimeout(5000, () => {
      console.log('⏰ HTTP request timeout');
      req.destroy();
      resolve(false);
    });

    req.end();
  });
}

async function main() {
  console.log('🚀 SSL Deployment Verification');
  console.log('==============================\n');

  const httpWorks = await testHttpConnection();
  const httpsWorks = await testHttpsConnection();

  console.log('\n📊 Deployment Status:');
  console.log(`   HTTP Server (port 5000): ${httpWorks ? '✅ Working' : '❌ Failed'}`);
  console.log(`   HTTPS Server (port 8443): ${httpsWorks ? '✅ Working' : '❌ Failed'}`);

  if (httpWorks && httpsWorks) {
    console.log('\n🎉 SSL deployment verification successful!');
    console.log('   Your application now supports both HTTP and HTTPS connections.');
    console.log('   🌐 HTTP:  http://localhost:5000');
    console.log('   🔒 HTTPS: https://localhost:8443');
  } else {
    console.log('\n⚠️  Some connections failed. Check server logs for details.');
  }

  console.log('\n💡 Next Steps:');
  console.log('   1. Deploy to production with domain pointing to keplo.com');
  console.log('   2. Configure DNS A record for keplo.com');
  console.log('   3. Ensure ports 80/443 are open in production');
  console.log('   4. Test with SSL Labs: https://www.ssllabs.com/ssltest/');
}

main().catch(console.error);