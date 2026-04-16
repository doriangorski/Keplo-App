import { createStorage } from './server/storage.js';

async function testBullets() {
  const storage = createStorage();
  
  try {
    const analysis = await storage.getAnalysisById(1409);
    console.log('Analysis #1409 bullets structure:');
    console.log('Full bullets object:', JSON.stringify(analysis.results.bullets, null, 2));
    
    if (analysis.results.bullets && analysis.results.bullets.bullets) {
      console.log(`\n✅ Found ${analysis.results.bullets.bullets.length} bullet points:`);
      analysis.results.bullets.bullets.forEach((bullet, index) => {
        console.log(`${index + 1}. ${bullet.text}`);
        console.log(`   Keyword: ${bullet.keyword}`);
        console.log(`   Targets: ${bullet.targets}`);
        console.log(`   Characters: ${bullet.character_count}\n`);
      });
    } else {
      console.log('❌ No bullet points found in expected structure');
    }
    
  } catch (error) {
    console.error('Error:', error);
  }
  
  process.exit(0);
}

testBullets();