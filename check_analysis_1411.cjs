const { neon } = require('@neondatabase/serverless');
const sql = neon(process.env.DATABASE_URL);

async function checkAnalysis1411() {
  try {
    const [analysis] = await sql`
      SELECT id, asin, status, results 
      FROM analyses 
      WHERE id = 1411
    `;
    
    if (!analysis) {
      console.log('Analysis 1411 not found');
      return;
    }
    
    console.log('Analysis 1411:', {
      id: analysis.id,
      asin: analysis.asin,
      status: analysis.status
    });
    
    if (analysis.results) {
      const results = analysis.results;
      console.log('\nResults structure:');
      console.log('Keys:', Object.keys(results));
      
      console.log('\nBullet points check:');
      console.log('Has bullets:', !!results.bullets);
      console.log('Has bulletPoints:', !!results.bulletPoints);
      console.log('Has bulletpoints:', !!results.bulletpoints);
      console.log('Has contentPlan:', !!results.contentPlan);
      console.log('Has contentPlanData:', !!results.contentPlanData);
      
      if (results.bullets) {
        console.log('\nBullets structure:', Object.keys(results.bullets));
        if (results.bullets.bullets) {
          console.log('Nested bullets array length:', results.bullets.bullets.length);
        }
      }
      
      // Check for any bullet-like fields
      const bulletFields = Object.keys(results).filter(key => 
        key.toLowerCase().includes('bullet') || key.toLowerCase().includes('content')
      );
      console.log('\nBullet-related fields:', bulletFields);
    }
  } catch (error) {
    console.error('Error:', error);
  }
}

checkAnalysis1411();