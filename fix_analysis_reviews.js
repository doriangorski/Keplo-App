import fs from 'fs';
import { db } from './server/db.ts';
import { analyses } from './shared/schema.ts';
import { eq } from 'drizzle-orm';

// Read the complete attached file
const filePath = './attached_assets/Pasted--asin-B07N7KFHVH-title-Zulay-Kitchen-Premium-Garlic-Press-Set-Rust-Proof--1754473489226_1754473489226.txt';
const content = fs.readFileSync(filePath, 'utf8');

// Parse the JSON content (it's an array)
const dataArray = JSON.parse(content);
const data = dataArray[0]; // Get the first item from the array

console.log('📊 Extracting review data...');

// Extract all reviews from the results.rawReviews.reviews object
const allReviews = data.results.rawReviews.reviews;
console.log(`📋 Found ${Object.keys(allReviews).length} reviews to update`);

async function updateAnalysisWithCompleteReviews() {
  try {
    console.log('🔄 Updating analysis 1580 with complete review data...');
    
    // Get the current analysis
    const [currentAnalysis] = await db
      .select()
      .from(analyses)
      .where(eq(analyses.id, 1580));

    if (!currentAnalysis) {
      console.error('❌ Analysis 1580 not found');
      return;
    }

    // Create the complete updated structure
    const updatedResults = {
      ...data, // Use the complete data from the file
      results: {
        rawReviews: {
          reviews: allReviews
        }
      }
    };

    // Update the database
    await db
      .update(analyses)
      .set({
        results: updatedResults,
        updatedAt: new Date()
      })
      .where(eq(analyses.id, 1580));

    console.log('✅ Analysis 1580 updated with complete review data');
    console.log(`📊 Review data includes ${Object.keys(allReviews).length} reviews`);
    console.log('🔍 Sample review IDs:', Object.keys(allReviews).slice(0, 5));
    
    return updatedResults;
  } catch (error) {
    console.error('❌ Error updating analysis:', error);
    throw error;
  }
}

updateAnalysisWithCompleteReviews()
  .then(() => {
    console.log('🎉 Analysis update completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Analysis update failed:', error);
    process.exit(1);
  });
