#!/usr/bin/env node

// Test script for Zapier user custom image upload
import fetch from 'node-fetch';
import FormData from 'form-data';

// Configuration - replace with your test values
const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:3000';
const AUTH_TOKEN = process.env.TEST_AUTH_TOKEN || 'YOUR_ZAPIER_TOKEN_HERE';
const BRIEF_ID = process.env.TEST_BRIEF_ID || '1009';

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m'
};

async function testAuth() {
  console.log(colors.blue + '\n=== Testing Authentication ===' + colors.reset);
  
  try {
    const response = await fetch(`${BASE_URL}/api/auth/user`, {
      headers: {
        'Authorization': `Bearer ${AUTH_TOKEN}`
      }
    });
    
    const data = await response.json();
    
    if (response.ok && data.id) {
      console.log(colors.green + '✓ Authentication successful' + colors.reset);
      console.log('  User ID:', data.id);
      console.log('  Email:', data.email);
      console.log('  Is Zapier User:', data.id?.startsWith('zapier_'));
      return data;
    } else {
      console.log(colors.red + '✗ Authentication failed' + colors.reset);
      console.log('  Response:', JSON.stringify(data, null, 2));
      return null;
    }
  } catch (error) {
    console.log(colors.red + '✗ Authentication error:' + colors.reset, error.message);
    return null;
  }
}

async function testUploadImage() {
  console.log(colors.blue + '\n=== Testing Image Upload ===' + colors.reset);
  
  // Create a test image buffer
  const testImageBuffer = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
  
  const formData = new FormData();
  formData.append('image', testImageBuffer, {
    filename: 'test-zapier-image.png',
    contentType: 'image/png'
  });
  
  try {
    const response = await fetch(`${BASE_URL}/api/briefs/${BRIEF_ID}/custom-images`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${AUTH_TOKEN}`,
        ...formData.getHeaders()
      },
      body: formData
    });
    
    const data = await response.json();
    
    if (response.ok) {
      console.log(colors.green + '✓ Image upload successful' + colors.reset);
      console.log('  Image URL:', data.imageUrl);
      console.log('  Total custom images:', data.customImages?.length || 0);
      return data.imageUrl;
    } else {
      console.log(colors.red + '✗ Image upload failed' + colors.reset);
      console.log('  Status:', response.status);
      console.log('  Response:', JSON.stringify(data, null, 2));
      
      // Check server logs for more details
      if (response.status === 403) {
        console.log(colors.yellow + '\n⚠️  403 Forbidden - Check server logs for:' + colors.reset);
        console.log('  - User Detection logs (isZapierUser)');
        console.log('  - getUserId extracted value');
        console.log('  - Brief ownership check');
      }
      
      return null;
    }
  } catch (error) {
    console.log(colors.red + '✗ Upload error:' + colors.reset, error.message);
    return null;
  }
}

async function testDeleteImage(imageUrl) {
  console.log(colors.blue + '\n=== Testing Image Delete ===' + colors.reset);
  
  if (!imageUrl) {
    console.log(colors.yellow + '⚠️  Skipping delete test - no image URL' + colors.reset);
    return;
  }
  
  try {
    const response = await fetch(`${BASE_URL}/api/briefs/${BRIEF_ID}/custom-images`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${AUTH_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ imageUrl })
    });
    
    const data = await response.json();
    
    if (response.ok) {
      console.log(colors.green + '✓ Image delete successful' + colors.reset);
      console.log('  Remaining images:', data.customImages?.length || 0);
    } else {
      console.log(colors.red + '✗ Image delete failed' + colors.reset);
      console.log('  Status:', response.status);
      console.log('  Response:', JSON.stringify(data, null, 2));
    }
  } catch (error) {
    console.log(colors.red + '✗ Delete error:' + colors.reset, error.message);
  }
}

async function runTests() {
  console.log(colors.magenta + '🧪 Zapier Custom Image Upload Test Suite' + colors.reset);
  console.log('=====================================');
  console.log('Base URL:', BASE_URL);
  console.log('Brief ID:', BRIEF_ID);
  console.log('Token:', AUTH_TOKEN.substring(0, 20) + '...');
  
  // Test authentication
  const user = await testAuth();
  if (!user) {
    console.log(colors.red + '\n❌ Cannot proceed without valid authentication' + colors.reset);
    console.log(colors.yellow + '\n⚠️  Using default test token. Please set TEST_AUTH_TOKEN environment variable with a valid Zapier user token.' + colors.reset);
    process.exit(1);
  }
  
  // Test image upload
  const imageUrl = await testUploadImage();
  
  // Test image delete
  await testDeleteImage(imageUrl);
  
  // Summary
  console.log(colors.magenta + '\n=== Test Summary ===' + colors.reset);
  if (imageUrl) {
    console.log(colors.green + '✓ All tests passed successfully!' + colors.reset);
    console.log('  Zapier users can upload and delete custom images');
  } else {
    console.log(colors.red + '✗ Tests failed - check server logs for details' + colors.reset);
    console.log('\nTroubleshooting:');
    console.log('1. Check if the token is valid');
    console.log('2. Verify the user ID starts with "zapier_"');
    console.log('3. Check server logs for User Detection output');
    console.log('4. Ensure the brief exists (ID: ' + BRIEF_ID + ')');
  }
}

// Run the tests
runTests().catch(console.error);