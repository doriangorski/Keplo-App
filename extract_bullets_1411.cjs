const { neon } = require('@neondatabase/serverless');
const sql = neon(process.env.DATABASE_URL);

async function extractBullets1411() {
  try {
    const [analysis] = await sql`
      SELECT results 
      FROM analyses 
      WHERE id = 1411
    `;
    
    if (!analysis || !analysis.results || !analysis.results.bullets) {
      console.log('No bullets data found');
      return;
    }
    
    console.log('Analysis #1411 Bullets JSON Structure:');
    console.log('=====================================');
    console.log(JSON.stringify(analysis.results.bullets, null, 2));
    
  } catch (error) {
    console.error('Error:', error);
  }
}

extractBullets1411();