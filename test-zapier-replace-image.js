#!/usr/bin/env node

const fetch = require('node-fetch');
const FormData = require('form-data');
const fs = require('fs').promises;

// Configuration
const AUTH_TOKEN = process.env.TEST_AUTH_TOKEN || 'zapier_4273b75e58e04cf69c143ec6d4ce311c';
const BRIEF_ID = process.env.TEST_BRIEF_ID || '1009';
const BASE_URL = process.env.TEST_BASE_URL || 'https://a1f983bf-2bf2-4f9c-9266-c540c8cc925c-00-11nm3327qfgoa.picard.replit.dev';

// Colors for output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m'
};

console.log(`${colors.magenta}🧪 Zapier Replace Image Test Suite${colors.reset}`);
console.log('=====================================');
console.log(`Base URL: ${BASE_URL}`);
console.log(`Brief ID: ${BRIEF_ID}`);
console.log(`Token: ${AUTH_TOKEN.substring(0, 30)}...`);

// Test 1: Authentication
async function testAuthentication() {
  console.log(`${colors.blue}\n=== Testing Authentication ===${colors.reset}`);
  
  try {
    const response = await fetch(`${BASE_URL}/api/auth/user`, {
      headers: {
        'Authorization': `Bearer ${AUTH_TOKEN}`
      }
    });

    if (!response.ok) {
      throw new Error(`Authentication failed: ${response.status}`);
    }

    const user = await response.json();
    console.log(`${colors.green}✓ Authentication successful${colors.reset}`);
    console.log(`  User ID: ${user.id || user.dbId}`);
    console.log(`  Email: ${user.email}`);
    console.log(`  Is Zapier User: ${colors.yellow}${user.isZapierUser || user.id?.startsWith('zapier_')}${colors.reset}`);
    return true;
  } catch (error) {
    console.error(`${colors.red}✗ Authentication failed:${colors.reset}`, error.message);
    return false;
  }
}

// Test 2: Get Design Brief
async function getDesignBrief() {
  console.log(`${colors.blue}\n=== Getting Design Brief ===${colors.reset}`);
  
  try {
    const response = await fetch(`${BASE_URL}/api/briefs/${BRIEF_ID}`, {
      headers: {
        'Authorization': `Bearer ${AUTH_TOKEN}`
      }
    });

    if (!response.ok) {
      throw new Error(`Failed to get brief: ${response.status}`);
    }

    const brief = await response.json();
    console.log(`${colors.green}✓ Retrieved design brief${colors.reset}`);
    console.log(`  Title: ${brief.title}`);
    console.log(`  Product Image: ${brief.productImageUrl?.substring(0, 50)}...`);
    console.log(`  Custom Product Image: ${brief.customProductImageUrl || 'None'}`);
    return brief;
  } catch (error) {
    console.error(`${colors.red}✗ Failed to get brief:${colors.reset}`, error.message);
    return null;
  }
}

// Test 3: Replace Product Image with URL
async function testReplaceWithUrl() {
  console.log(`${colors.blue}\n=== Testing Replace Image with URL ===${colors.reset}`);
  
  const testImageUrl = 'https://via.placeholder.com/500x500/FFD700/000000?text=Test+Product';
  
  try {
    const response = await fetch(`${BASE_URL}/api/briefs/${BRIEF_ID}/product-image`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${AUTH_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        customProductImageUrl: testImageUrl
      })
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Failed to replace image: ${response.status} - ${error}`);
    }

    const result = await response.json();
    console.log(`${colors.green}✓ Image replaced successfully${colors.reset}`);
    console.log(`  New custom image URL: ${result.customProductImageUrl || testImageUrl}`);
    return true;
  } catch (error) {
    console.error(`${colors.red}✗ Failed to replace image:${colors.reset}`, error.message);
    return false;
  }
}

// Test 4: Remove Custom Product Image
async function testRemoveCustomImage() {
  console.log(`${colors.blue}\n=== Testing Remove Custom Image ===${colors.reset}`);
  
  try {
    const response = await fetch(`${BASE_URL}/api/briefs/${BRIEF_ID}/product-image`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${AUTH_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        customProductImageUrl: null
      })
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Failed to remove custom image: ${response.status} - ${error}`);
    }

    const result = await response.json();
    console.log(`${colors.green}✓ Custom image removed successfully${colors.reset}`);
    console.log(`  Reverted to original product image`);
    return true;
  } catch (error) {
    console.error(`${colors.red}✗ Failed to remove custom image:${colors.reset}`, error.message);
    return false;
  }
}

// Test 5: Verify changes
async function verifyChanges() {
  console.log(`${colors.blue}\n=== Verifying Changes ===${colors.reset}`);
  
  const brief = await getDesignBrief();
  if (!brief) return false;
  
  console.log(`${colors.green}✓ Verification complete${colors.reset}`);
  console.log(`  Custom product image is now: ${brief.customProductImageUrl || 'None (using original)'}`);
  return true;
}

// Run all tests
async function runTests() {
  const tests = [
    testAuthentication,
    getDesignBrief,
    testReplaceWithUrl,
    testRemoveCustomImage,
    verifyChanges
  ];

  let passed = 0;
  let failed = 0;

  for (const test of tests) {
    const result = await test();
    if (result) passed++;
    else failed++;
  }

  console.log(`${colors.magenta}\n=== Test Summary ===${colors.reset}`);
  if (failed === 0) {
    console.log(`${colors.green}✓ All tests passed successfully!${colors.reset}`);
    console.log(`  Zapier users can replace and remove product images`);
  } else {
    console.log(`${colors.red}✗ Some tests failed${colors.reset}`);
    console.log(`  Passed: ${passed}`);
    console.log(`  Failed: ${failed}`);
  }
}

// Execute tests
runTests().catch(console.error);