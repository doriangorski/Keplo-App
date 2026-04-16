import { storage } from "./server/storage";

async function testNicolasAuth() {
  const nicolaId = "1755886834146";
  const nicolaEmail = "nicola@prodigy-media.com";
  
  console.log("=== TESTING NICOLA'S AUTHENTICATION ===\n");
  
  // Test 1: Verify user exists
  console.log("TEST 1: Check if Nicola's user record exists");
  const userById = await storage.getUser(nicolaId);
  console.log("By ID:", userById ? `Found - ${userById.email}, isZapierUser: ${userById.isZapierUser}` : "Not found");
  
  const userByEmail = await storage.getUserByEmail(nicolaEmail);
  console.log("By Email:", userByEmail ? `Found - ID: ${userByEmail.id}, isZapierUser: ${userByEmail.isZapierUser}` : "Not found");
  
  // Test 2: Check if she owns analysis 2330
  console.log("\nTEST 2: Check analysis 2330 ownership");
  const analysis = await storage.getAnalysis(2330);
  if (analysis) {
    console.log(`Analysis 2330 exists, owner: ${analysis.userId}`);
    const ownsAnalysis = await storage.checkUserOwnership(nicolaId, analysis.userId);
    console.log(`Ownership check (${nicolaId} owns ${analysis.userId}):`, ownsAnalysis);
  } else {
    console.log("Analysis 2330 not found");
  }
  
  // Test 3: Get all her analyses
  console.log("\nTEST 3: Get all analyses for Nicola");
  const analyses = await storage.getAnalysesByUser(nicolaId);
  console.log(`Found ${analyses.length} analyses for user ${nicolaId}`);
  if (analyses.length > 0) {
    console.log("Sample analyses:");
    analyses.slice(0, 3).forEach(a => {
      console.log(`  - ID: ${a.id}, ASIN: ${a.asin}, Status: ${a.status}`);
    });
  }
  
  // Test 4: Check if her ID would be mistaken for a legacy ID
  console.log("\nTEST 4: Check ID pattern detection");
  const isNumericId = /^\d{13,}$/.test(nicolaId);
  console.log(`Is 13+ digit numeric ID: ${isNumericId}`);
  console.log(`Starts with 'zapier_': ${nicolaId.toLowerCase().startsWith('zapier_')}`);
  
  // Test 5: Check legacy ID lookup
  console.log("\nTEST 5: Check legacy ID mapping");
  const userByLegacyId = await storage.getUserByLegacyZapierId(nicolaId);
  console.log("User found by legacy ID lookup:", userByLegacyId ? `Yes - ${userByLegacyId.email}` : "No (expected)");
  
  console.log("\n=== TEST COMPLETE ===");
}

testNicolasAuth().catch(console.error);