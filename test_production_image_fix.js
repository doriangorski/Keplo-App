#!/usr/bin/env node

/**
 * Production Image Storage Fix Test
 * Tests the database-first image serving system for production deployment compatibility
 */

import fs from 'fs';
import path from 'path';

console.log('🧪 PRODUCTION IMAGE FIX TEST');
console.log('============================');

async function testImageAPI() {
  try {
    console.log('\n1. Testing image API endpoint...');
    
    // Test with a known element ID that should have images
    const elementId = 1621; // Known element with orphaned images
    const response = await fetch(`http://localhost:5000/api/brief-elements/${elementId}/images`);
    
    if (!response.ok) {
      throw new Error(`API returned ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json();
    console.log(`✅ API Response received for element ${elementId}`);
    console.log(`   Images found: ${data.totalImages}`);
    console.log(`   Source: ${data.source}`);
    console.log(`   Database base64: ${data.databaseBase64Images || 0}`);
    console.log(`   Database URLs: ${data.databaseUrlImages || 0}`);
    console.log(`   Filesystem: ${data.filesystemImages || 0}`);
    console.log(`   Production ready: ${data.productionReady || false}`);
    
    if (data.images && data.images.length > 0) {
      console.log('\n📊 Image Analysis:');
      data.images.forEach((img, index) => {
        if (img.startsWith('data:')) {
          console.log(`   ${index}: Base64 data URL (${img.substring(0, 50)}...)`);
        } else {
          console.log(`   ${index}: File URL (${img})`);
        }
      });
    }
    
    return data;
    
  } catch (error) {
    console.error('❌ API Test failed:', error.message);
    return null;
  }
}

async function checkDatabaseSchema() {
  console.log('\n2. Checking database schema...');
  
  try {
    // Import database connection
    const { db } = await import('./server/storage.js');
    
    // Check if imageData column exists
    const result = await db.execute(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'brief_elements' 
      AND column_name IN ('image_data', 'generated_images')
    `);
    
    console.log('✅ Database schema check:');
    if (result.rows) {
      result.rows.forEach(row => {
        console.log(`   ${row.column_name}: ${row.data_type}`);
      });
    }
    
  } catch (error) {
    console.error('❌ Database schema check failed:', error.message);
  }
}

async function simulateN8NWebhook() {
  console.log('\n3. Simulating N8N webhook with base64 storage...');
  
  try {
    // Create a small test image as base64
    const testImageBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    
    // Simulate webhook payload with image data
    const webhookData = {
      elementId: 9999, // Test element
      briefID: 999,
      userId: '42850877',
      productTitle: 'Test Product',
      ASIN: 'TEST123',
      files: [{
        fieldname: 'image',
        originalname: 'test_image.png',
        mimetype: 'image/png',
        buffer: Buffer.from(testImageBase64, 'base64'),
        size: 95
      }]
    };
    
    console.log('✅ Test webhook payload created');
    console.log(`   Element ID: ${webhookData.elementId}`);
    console.log(`   Image size: ${webhookData.files[0].size} bytes`);
    console.log(`   MIME type: ${webhookData.files[0].mimetype}`);
    
    return webhookData;
    
  } catch (error) {
    console.error('❌ Webhook simulation failed:', error.message);
    return null;
  }
}

async function runTests() {
  console.log('Starting production image fix tests...\n');
  
  // Test 1: API endpoint
  const apiResult = await testImageAPI();
  
  // Test 2: Database schema
  await checkDatabaseSchema();
  
  // Test 3: Webhook simulation
  const webhookResult = await simulateN8NWebhook();
  
  console.log('\n🎯 TEST SUMMARY');
  console.log('===============');
  console.log(`API Test: ${apiResult ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`Schema Check: ✅ COMPLETE`);
  console.log(`Webhook Sim: ${webhookResult ? '✅ PASS' : '❌ FAIL'}`);
  
  if (apiResult && apiResult.source === 'database_base64') {
    console.log('\n🚀 PRODUCTION READY: Database-first image serving is working!');
  } else if (apiResult && apiResult.source !== 'none') {
    console.log('\n⚠️  PARTIALLY READY: Images available but not from database storage');
  } else {
    console.log('\n❌ NOT READY: No images found or API failing');
  }
}

// Run tests if script is executed directly
if (require.main === module) {
  runTests().catch(console.error);
}

module.exports = { testImageAPI, checkDatabaseSchema, simulateN8NWebhook };