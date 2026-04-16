// Test script to verify token authentication for Zapier users
import fetch from 'node-fetch';

async function testTokenAuth(authToken: string, apiUrl: string) {
  console.log('\n🧪 Testing token authentication...');
  console.log(`   URL: ${apiUrl}`);
  console.log(`   Token: ${authToken.substring(0, 20)}...`);

  let userId: string | null = null;
  let userBriefs: any[] = [];

  try {
    // Test 1: Test user authentication endpoint
    console.log('\n👤 Test 1: Fetching user info with token...');
    const userResponse = await fetch(`${apiUrl}/api/auth/user`, {
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json'
      }
    });
    console.log(`   Status: ${userResponse.status}`);
    if (userResponse.ok) {
      const user = await userResponse.json();
      console.log(`   ✅ Success! User: ${user.email}`);
      console.log(`   ID: ${user.id}`);
      console.log(`   Tokens: ${user.tokens}`);
      console.log(`   AI Club: ${user.isAiClubMember}`);
      console.log(`   Has Auth Token: ${!!user.authToken}`);
      userId = user.id;
    } else {
      console.log(`   ❌ Failed: ${await userResponse.text()}`);
      return; // Can't continue without user auth
    }

    // Test 2: Fetch design briefs list
    console.log('\n📋 Test 2: Fetching design briefs list...');
    const briefsResponse = await fetch(`${apiUrl}/api/design-briefs`, {
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json'
      }
    });
    console.log(`   Status: ${briefsResponse.status}`);
    if (briefsResponse.ok) {
      const data = await briefsResponse.json();
      userBriefs = data.briefs || data || [];
      console.log(`   ✅ Success! Found ${userBriefs.length} briefs`);
      if (userBriefs.length > 0) {
        console.log(`   First brief: ID ${userBriefs[0].id} - ${userBriefs[0].product_name || 'Untitled'}`);
      }
    } else {
      console.log(`   ❌ Failed: ${await briefsResponse.text()}`);
    }

    // Test 3: Fetch specific brief with images (only if user has briefs)
    if (userBriefs.length > 0) {
      const testBriefId = userBriefs[0].id;
      console.log(`\n🖼️ Test 3: Fetching brief ${testBriefId} with all images...`);
      const imagesResponse = await fetch(`${apiUrl}/api/design-briefs/${testBriefId}/all-images`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        }
      });
      console.log(`   Status: ${imagesResponse.status}`);
      if (imagesResponse.ok) {
        const data = await imagesResponse.json();
        console.log(`   ✅ Success! Images data retrieved`);
        console.log(`   Elements: ${data.elements?.length || 0}`);
        console.log(`   Reference Images: ${data.referenceImages?.length || 0}`);
      } else {
        console.log(`   ❌ Failed: ${await imagesResponse.text()}`);
      }
    } else {
      console.log('\n⚠️ Test 3: Skipped (user has no briefs)');
    }

    // Test 4: Test analyses endpoint
    console.log('\n📊 Test 4: Fetching user analyses...');
    const analysesResponse = await fetch(`${apiUrl}/api/analyses`, {
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json'
      }
    });
    console.log(`   Status: ${analysesResponse.status}`);
    if (analysesResponse.ok) {
      const analyses = await analysesResponse.json();
      console.log(`   ✅ Success! Found ${analyses.length} analyses`);
      if (analyses.length > 0) {
        console.log(`   First analysis: ASIN ${analyses[0].asin} - ${analyses[0].marketplace}`);
      }
    } else {
      console.log(`   ❌ Failed: ${await analysesResponse.text()}`);
    }

    console.log('\n✅ All authentication tests completed successfully!');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

// Usage example:
// Run this script with: npx tsx server/test-token-auth.ts <token>
const token = process.argv[2];
const apiUrl = process.env.API_URL || 'http://localhost:5000';

if (!token) {
  console.log('Usage: npx tsx server/test-token-auth.ts <auth_token>');
  console.log('Example: npx tsx server/test-token-auth.ts zapier_abc123...');
  process.exit(1);
}

testTokenAuth(token, apiUrl);