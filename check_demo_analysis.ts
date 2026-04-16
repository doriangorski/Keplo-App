import { drizzle } from 'drizzle-orm/neon-serverless';
import { neon } from '@neondatabase/serverless';
import { analyses } from './shared/schema';
import { eq } from 'drizzle-orm';
import dotenv from 'dotenv';

dotenv.config();

const sql = neon(process.env.DATABASE_URL);
const db = drizzle(sql);

async function checkDemoAnalysis() {
  console.log('🔍 Checking for demo analysis 1411...');
  
  try {
    // Check if analysis 1411 exists
    const analysis1411 = await db.select()
      .from(analyses)
      .where(eq(analyses.id, 1411))
      .limit(1);
    
    if (analysis1411.length > 0) {
      console.log('✅ Analysis 1411 found in database:');
      console.log('   ID:', analysis1411[0].id);
      console.log('   ASIN:', analysis1411[0].asin);
      console.log('   Product Title:', analysis1411[0].productTitle);
      console.log('   Status:', analysis1411[0].status);
      console.log('   User ID:', analysis1411[0].userId);
      console.log('   Created At:', analysis1411[0].createdAt);
    } else {
      console.log('❌ Analysis 1411 NOT found in database!');
      console.log('   This is why users cannot see the demo analysis.');
      
      // Check what the highest analysis ID is
      const latestAnalysis = await db.select()
        .from(analyses)
        .orderBy(analyses.id, 'desc')
        .limit(1);
      
      if (latestAnalysis.length > 0) {
        console.log(`📊 Latest analysis ID in database: ${latestAnalysis[0].id}`);
      }
    }
    
    // Also check for any analysis with "Garlic Press" in the title
    const garlicPressAnalyses = await db.select()
      .from(analyses)
      .where(analyses.productTitle.like('%Garlic Press%'))
      .limit(5);
    
    if (garlicPressAnalyses.length > 0) {
      console.log('\n🧄 Found Garlic Press analyses:');
      garlicPressAnalyses.forEach(a => {
        console.log(`   ID: ${a.id} - ${a.productTitle} (Status: ${a.status})`);
      });
    }
    
  } catch (error) {
    console.error('❌ Error checking demo analysis:', error);
  }
  
  process.exit(0);
}

checkDemoAnalysis();