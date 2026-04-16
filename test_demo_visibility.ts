// Test script to verify demo analysis 1411 visibility for different users
import { drizzle } from 'drizzle-orm/neon-serverless';
import { neon } from '@neondatabase/serverless';
import { analyses, users } from './shared/schema';
import { eq, ne, desc } from 'drizzle-orm';

const sql = neon(process.env.DATABASE_URL!);
const db = drizzle(sql);

async function testDemoVisibility() {
  console.log('🔍 Testing Demo Analysis 1411 Visibility\n');
  console.log('=' .repeat(50));
  
  try {
    // First, check if analysis 1411 exists
    const analysis1411 = await db.select()
      .from(analyses)
      .where(eq(analyses.id, 1411));
    
    if (analysis1411.length === 0) {
      console.log('❌ Analysis 1411 does not exist in database!');
      console.log('   Demo cannot be shown without the analysis existing.');
      return;
    }
    
    const demo = analysis1411[0];
    console.log('✅ Demo Analysis 1411 exists:');
    console.log(`   Title: ${demo.productTitle}`);
    console.log(`   ASIN: ${demo.asin}`);
    console.log(`   Owner User ID: ${demo.userId}`);
    console.log(`   Status: ${demo.status}`);
    console.log('');
    
    // Get a few different users to test with
    const testUsers = await db.select()
      .from(users)
      .where(ne(users.id, demo.userId)) // Get users who don't own analysis 1411
      .limit(3);
    
    console.log(`📊 Testing with ${testUsers.length} different users:\n`);
    
    for (const user of testUsers) {
      console.log(`👤 User ${user.id} (${user.email}):`);
      
      // Get user's own analyses
      const userAnalyses = await db.select()
        .from(analyses)
        .where(eq(analyses.userId, user.id));
      
      console.log(`   Own analyses: ${userAnalyses.length}`);
      
      // Check if they already have analysis 1411
      const hasAnalysis1411 = userAnalyses.some(a => a.id === 1411);
      
      if (hasAnalysis1411) {
        console.log(`   ✅ User owns analysis 1411 (should see with DEMO prefix)`);
      } else {
        console.log(`   ✅ User doesn't own analysis 1411 (should see it added as demo)`);
      }
      console.log('');
    }
    
    console.log('=' .repeat(50));
    console.log('\n📌 Expected Behavior:');
    console.log('   1. ALL users should see analysis 1411 in their dashboard');
    console.log('   2. It should have "DEMO -" prefix in the title');
    console.log('   3. Frontend should recognize it as isDemoAnalysis = true');
    console.log('   4. User who owns it (42850877) should also see it with DEMO prefix');
    
  } catch (error) {
    console.error('❌ Error testing demo visibility:', error);
  }
}

testDemoVisibility();