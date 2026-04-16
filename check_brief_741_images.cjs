const { drizzle } = require('drizzle-orm/node-postgres');
const { Pool } = require('pg');
const { generatedImages, designBriefs } = require('./server/db/schema');
const { eq } = require('drizzle-orm');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

const db = drizzle(pool);

async function checkBrief741Images() {
  try {
    // Check if Brief #741 exists
    const brief = await db.select().from(designBriefs).where(eq(designBriefs.id, 741));
    console.log('\n=== BRIEF #741 STATUS ===');
    if (brief.length > 0) {
      console.log('Brief found:', {
        id: brief[0].id,
        userId: brief[0].userId,
        createdAt: brief[0].createdAt,
        productTitle: brief[0].productTitle?.substring(0, 50) + '...'
      });
    } else {
      console.log('Brief #741 not found in database');
      return;
    }

    // Check for generated images
    const images = await db.select().from(generatedImages).where(eq(generatedImages.briefId, 741));
    console.log('\n=== GENERATED IMAGES FOR BRIEF #741 ===');
    console.log(`Total images found: ${images.length}`);
    
    if (images.length > 0) {
      images.forEach((img, index) => {
        console.log(`\nImage ${index + 1}:`, {
          id: img.id,
          type: img.type,
          s3Url: img.s3Url ? 'Present' : 'Missing',
          base64Data: img.base64Data ? `${img.base64Data.substring(0, 30)}...` : 'Missing',
          createdAt: img.createdAt,
          s3UrlLength: img.s3Url ? img.s3Url.length : 0
        });
        
        if (img.s3Url) {
          console.log(`  S3 URL: ${img.s3Url}`);
        }
      });
      
      // Check for recent changes
      const recentImages = images.filter(img => {
        const createdDate = new Date(img.createdAt);
        const hoursSinceCreation = (Date.now() - createdDate.getTime()) / (1000 * 60 * 60);
        return hoursSinceCreation < 24;
      });
      
      console.log(`\nImages created in last 24 hours: ${recentImages.length}`);
    } else {
      console.log('No images found for Brief #741');
    }

  } catch (error) {
    console.error('Error checking Brief #741:', error.message);
  } finally {
    await pool.end();
  }
}

checkBrief741Images();
