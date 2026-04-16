import { db } from './server/db.ts';
import { analyses } from './shared/schema.ts';
import { eq } from 'drizzle-orm';

// Extract the complete review data from the attached file structure
const reviewsData = {
  "R1QQ0BO18IJH1O": {
    "id": "R1QQ0BO18IJH1O",
    "review_id": "R1QQ0BO18IJH1O",
    "author": "Anthony",
    "rating": 5,
    "title": "Good buy",
    "description": "Good quality item. Solid feel.",
    "body": "Good quality item. Solid feel.",
    "review_date": "2025-08-03",
    "verified": true,
    "verified_purchase": true,
    "place": "United States",
    "helpful_count": 0,
    "user_id": "amzn1.account.AFMPUZ46JCREQJWRMGYFCKZF5ENA",
    "review_link": "https://www.amazon.com/gp/customer-reviews/R1QQ0BO18IJH1O",
    "author_profile": "https://www.amazon.com/gp/profile/amzn1.account.AFMPUZ46JCREQJWRMGYFCKZF5ENA",
    "variation_details": "Size: LargeColor: Chrome Silver",
    "variant_asin": "B083P6H4GJ",
    "image_urls": null,
    "video_urls": null
  },
  "R3AA8O5GDC6DRH": {
    "id": "R3AA8O5GDC6DRH",
    "review_id": "R3AA8O5GDC6DRH",
    "author": "Yuliyan",
    "rating": 1,
    "title": "Does not last and hard to clean",
    "description": "It did not last very long. After just a few months of regular use it longer closes properly and its scraping metal pieces from the side and making the garlic toxic. The plastic from the handles fell off too.Also it's very hard to clean and not convenient.",
    "body": "It did not last very long. After just a few months of regular use it longer closes properly and its scraping metal pieces from the side and making the garlic toxic. The plastic from the handles fell off too.Also it's very hard to clean and not convenient.",
    "review_date": "2025-08-03",
    "verified": true,
    "verified_purchase": true,
    "place": "United States",
    "helpful_count": 0,
    "user_id": "amzn1.account.AHCJSSH7ZGN5V6INOGG76EZ574TQ",
    "review_link": "https://www.amazon.com/gp/customer-reviews/R3AA8O5GDC6DRH",
    "author_profile": "https://www.amazon.com/gp/profile/amzn1.account.AHCJSSH7ZGN5V6INOGG76EZ574TQ",
    "variation_details": "Size: LargeColor: Silver",
    "variant_asin": "B07N7KFHVH",
    "image_urls": ["https://m.media-amazon.com/images/I/81bM+5X8WXL._SY88.jpg"],
    "video_urls": ["https://m.media-amazon.com/images/S/vse-vms-transcoding-artifact-us-east-1-prod/32d497a2-74a7-4a6f-b74c-419c31772db4/default.vertical.jobtemplate.mp4.480.mp4"]
  },
  "R2NWW23O4ERCDV": {
    "id": "R2NWW23O4ERCDV",
    "review_id": "R2NWW23O4ERCDV",
    "author": "GR",
    "rating": 5,
    "title": "Arrived quickly and works very well",
    "description": "Arrived quickly and works very well",
    "body": "Arrived quickly and works very well",
    "review_date": "2025-08-02",
    "verified": true,
    "verified_purchase": true,
    "place": "United States",
    "helpful_count": 0,
    "user_id": "amzn1.account.AF6ML65ZGKHGUN3QGZUNNW5YBXMA",
    "review_link": "https://www.amazon.com/gp/customer-reviews/R2NWW23O4ERCDV",
    "author_profile": "https://www.amazon.com/gp/profile/amzn1.account.AF6ML65ZGKHGUN3QGZUNNW5YBXMA",
    "variation_details": "Size: LargeColor: Silver",
    "variant_asin": "B07N7KFHVH",
    "image_urls": null,
    "video_urls": null
  },
  "R3GSCHWH4Q4YJI": {
    "id": "R3GSCHWH4Q4YJI",
    "review_id": "R3GSCHWH4Q4YJI",
    "author": "Southern_Girl",
    "rating": 5,
    "title": "Great quality!",
    "description": "I bought this garlic press over a year ago and I use it regularly. The quality is very good.",
    "body": "I bought this garlic press over a year ago and I use it regularly. The quality is very good.",
    "review_date": "2025-08-02",
    "verified": true,
    "verified_purchase": true,
    "place": "United States",
    "helpful_count": 0,
    "user_id": "amzn1.account.AFRRCIR5DKEFRO6KOPQK3EVN72AQ",
    "review_link": "https://www.amazon.com/gp/customer-reviews/R3GSCHWH4Q4YJI",
    "author_profile": "https://www.amazon.com/gp/profile/amzn1.account.AFRRCIR5DKEFRO6KOPQK3EVN72AQ",
    "variation_details": "Size: Larger BowlColor: Chrome Silver",
    "variant_asin": "B0D2JM6NCK",
    "image_urls": null,
    "video_urls": null
  }
};

async function updateAnalysisWithReviews() {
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

    // Update the results with the complete review structure
    const updatedResults = {
      ...currentAnalysis.results,
      results: {
        rawReviews: {
          reviews: reviewsData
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
    console.log(`📊 Review data includes ${Object.keys(reviewsData).length} reviews`);
    
    return updatedResults;
  } catch (error) {
    console.error('❌ Error updating analysis:', error);
    throw error;
  }
}

updateAnalysisWithReviews()
  .then(() => {
    console.log('🎉 Analysis update completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Analysis update failed:', error);
    process.exit(1);
  });
