const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Demo ASINs for garlic press products
const DEMO_ASINS = [
  'B0DG3SL8ZN', // Primary garlic press
  'B08XYZ1234', // Competitor 1
  'B09ABC5678', // Competitor 2
];

// Realistic review templates for garlic press products
const reviewTemplates = {
  5: [
    {
      title: "Excellent garlic press - works like a charm!",
      content: "I've tried many garlic presses over the years and this one is by far the best. The build quality is solid, it crushes garlic easily without much effort, and cleanup is surprisingly easy. The ergonomic design makes it comfortable to use even when pressing multiple cloves. Highly recommended for anyone who cooks regularly with garlic."
    },
    {
      title: "Best kitchen tool purchase in years",
      content: "This garlic press has completely changed how I prep for cooking. No more tedious mincing with a knife - just pop the clove in and press. The stainless steel construction feels premium and it produces perfectly minced garlic every time. The built-in cleaner is genius and makes cleanup effortless."
    },
    {
      title: "Professional quality at home",
      content: "As someone who cooks daily, I need tools that work efficiently. This garlic press delivers restaurant-quality results at home. The mechanism is smooth, requires minimal force, and handles both small and large cloves perfectly. After 6 months of regular use, it still works like new."
    },
    {
      title: "Game changer for meal prep",
      content: "Meal prepping just got so much easier with this garlic press. I can quickly process large amounts of garlic for the week ahead. The press is sturdy enough to handle continuous use and the non-slip base keeps it stable. Worth every penny for the time it saves."
    },
    {
      title: "Finally found the perfect garlic press",
      content: "After going through three different garlic presses that broke or didn't work well, I'm so happy with this one. It's built to last with high-quality materials and produces consistently fine garlic paste. The cleaning process is actually enjoyable with the included tools."
    }
  ],
  4: [
    {
      title: "Great press with minor issues",
      content: "This garlic press works really well for the most part. The build quality is good and it handles garlic efficiently. My only complaint is that sometimes larger cloves don't fit perfectly and require pre-cutting. Still, for the price point, it's a solid choice that I'd recommend to most home cooks."
    },
    {
      title: "Good value for money",
      content: "Been using this for about 3 months now and it's been reliable. The pressing action is smooth and it minces garlic well. Cleaning can be a bit tedious if you let garlic residue dry, but manageable with the cleaning tool. Overall satisfied with the purchase."
    },
    {
      title: "Works well, could be more ergonomic",
      content: "The functionality is there - it presses garlic effectively and produces good results. However, after using it for extended meal prep sessions, my hands get a bit tired. The grip could be more comfortable. Still a decent product for occasional use."
    },
    {
      title: "Solid performance with room for improvement",
      content: "This press does what it's supposed to do efficiently. The stainless steel feels durable and it handles most garlic cloves well. Sometimes smaller cloves slip through, but that's manageable. The cleanup process is straightforward. Good choice for most kitchens."
    }
  ],
  3: [
    {
      title: "Average garlic press",
      content: "It works but nothing special. Gets the job done for basic garlic pressing needs. The build quality is okay but not exceptional. Had some issues with the hinge getting sticky after a few months of use. For the price, it's acceptable but there are probably better options out there."
    },
    {
      title: "Decent but has limitations",
      content: "This press handles small to medium garlic cloves well but struggles with larger ones. The mechanism works smoothly when new but has started getting a bit stiff. Cleaning is more involved than I'd like. It's functional but I might look for an upgrade eventually."
    },
    {
      title: "Mixed experience",
      content: "Some days this press works great, other days it's frustrating. Depends on the garlic size and how much pressure you apply. The cleaning tool helps but garlic still gets stuck in the holes sometimes. It's adequate for light use but might not hold up to heavy cooking."
    }
  ],
  2: [
    {
      title: "Disappointing quality",
      content: "Expected more from this product. The press feels flimsy and requires a lot of force to work properly. After just a few weeks, the hinge became loose and wobbly. Garlic often gets stuck and cleaning is a nightmare. Would not recommend - look for something more robust."
    },
    {
      title: "Not worth the money",
      content: "This garlic press broke after just two months of moderate use. The handle cracked and now it's completely unusable. Save your money and invest in a higher quality option. The performance was mediocre even when it worked."
    }
  ],
  1: [
    {
      title: "Complete waste of money",
      content: "This product is terrible. It broke on the second use - the metal bent and now it's completely unusable. The build quality is absolutely awful and it couldn't even handle a single clove of garlic properly. Don't buy this junk, spend a few extra dollars on something that actually works."
    },
    {
      title: "Worst kitchen tool ever",
      content: "I can't believe I wasted money on this. It doesn't press garlic at all - just squishes it around. The holes are too small and garlic gets stuck everywhere. Cleaning is impossible and the whole thing feels like it's made of cheap plastic painted to look like metal. Avoid at all costs."
    }
  ]
};

// Realistic reviewer names
const reviewerNames = [
  "Sarah M.", "Mike K.", "Jennifer L.", "David R.", "Amanda S.", "Chris P.", "Lisa W.", "John D.",
  "Mary T.", "Robert H.", "Emily C.", "James F.", "Michelle B.", "Kevin A.", "Susan G.", "Brian N.",
  "Jessica V.", "Daniel M.", "Ashley R.", "Matthew L.", "Rachel K.", "Anthony J.", "Lauren P.", "Steven W.",
  "Kimberly H.", "William S.", "Christina T.", "Joseph B.", "Stephanie D.", "Ryan C.", "Nicole F.", "Andrew M",
  "Melissa A.", "Jonathan R.", "Jennifer S.", "Christopher K.", "Amy L.", "Joshua P.", "Sarah Johnson", "Mark Thompson",
  "Emma Wilson", "Jacob Brown", "Olivia Davis", "William Miller", "Sophia Garcia", "Benjamin Rodriguez", "Isabella Martinez",
  "Lucas Anderson", "Mia Taylor", "Henry Thomas", "Charlotte Jackson", "Alexander White", "Amelia Harris", "Mason Clark",
  "Harper Lewis", "Ethan Lee", "Evelyn Walker", "Michael Hall", "Abigail Allen", "Daniel Young", "Emily Hernandez",
  "Matthew King", "Elizabeth Wright", "Logan Lopez", "Mila Hill", "Jackson Scott", "Ella Green", "Sebastian Adams",
  "Avery Baker", "Owen Gonzalez", "Sofia Nelson", "Luke Carter", "Camila Mitchell", "Gabriel Perez", "Aria Roberts",
];

// Generate realistic Amazon-style review IDs
function generateReviewId() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  return 'R' + Array.from({length: 13}, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

// Generate random date within last 2 years
function generateReviewDate() {
  const now = new Date();
  const twoYearsAgo = new Date(now.getFullYear() - 2, now.getMonth(), now.getDate());
  const randomTime = twoYearsAgo.getTime() + Math.random() * (now.getTime() - twoYearsAgo.getTime());
  return new Date(randomTime);
}

// Generate realistic helpful votes based on rating
function generateHelpfulVotes(rating) {
  if (rating === 5) return Math.floor(Math.random() * 20) + 5; // 5-25
  if (rating === 4) return Math.floor(Math.random() * 15) + 2; // 2-17
  if (rating === 3) return Math.floor(Math.random() * 10) + 1; // 1-11
  if (rating === 2) return Math.floor(Math.random() * 5) + 1; // 1-6
  return Math.floor(Math.random() * 3); // 0-2
}

// Weight distribution for more realistic ratings (Amazon typically skews positive)
function getWeightedRating() {
  const rand = Math.random();
  if (rand < 0.45) return 5; // 45% 5-star
  if (rand < 0.70) return 4; // 25% 4-star  
  if (rand < 0.85) return 3; // 15% 3-star
  if (rand < 0.95) return 2; // 10% 2-star
  return 1; // 5% 1-star
}

async function populateReviews() {
  console.log('🔄 Starting review data population...');
  
  try {
    // Clear existing demo reviews
    await pool.query('DELETE FROM reviews WHERE asin = ANY($1)', [DEMO_ASINS]);
    console.log('✅ Cleared existing demo reviews');

    for (const asin of DEMO_ASINS) {
      console.log(`\n📝 Generating reviews for ASIN: ${asin}`);
      
      // Generate 400-500 reviews per product
      const reviewCount = Math.floor(Math.random() * 101) + 400; // 400-500 reviews
      console.log(`   Target: ${reviewCount} reviews`);
      
      const reviews = [];
      
      for (let i = 0; i < reviewCount; i++) {
        const rating = getWeightedRating();
        const templates = reviewTemplates[rating];
        const template = templates[Math.floor(Math.random() * templates.length)];
        
        const review = {
          reviewId: generateReviewId(),
          asin: asin,
          marketplace: 'US',
          rating: rating,
          title: template.title,
          content: template.content,
          reviewerName: reviewerNames[Math.floor(Math.random() * reviewerNames.length)],
          reviewDate: generateReviewDate(),
          verifiedPurchase: Math.random() > 0.1, // 90% verified
          helpfulVotes: generateHelpfulVotes(rating)
        };
        
        reviews.push(review);
      }
      
      // Insert reviews in batches for better performance
      const batchSize = 50;
      for (let i = 0; i < reviews.length; i += batchSize) {
        const batch = reviews.slice(i, i + batchSize);
        const values = [];
        const placeholders = [];
        
        batch.forEach((review, index) => {
          const baseIndex = index * 10;
          placeholders.push(`($${baseIndex + 1}, $${baseIndex + 2}, $${baseIndex + 3}, $${baseIndex + 4}, $${baseIndex + 5}, $${baseIndex + 6}, $${baseIndex + 7}, $${baseIndex + 8}, $${baseIndex + 9}, $${baseIndex + 10})`);
          values.push(
            review.reviewId, review.asin, review.marketplace, review.rating,
            review.title, review.content, review.reviewerName, review.reviewDate,
            review.verifiedPurchase, review.helpfulVotes
          );
        });
        
        const query = `
          INSERT INTO reviews (review_id, asin, marketplace, rating, title, content, reviewer_name, review_date, verified_purchase, helpful_votes)
          VALUES ${placeholders.join(', ')}
        `;
        
        await pool.query(query, values);
      }
      
      console.log(`   ✅ Inserted ${reviews.length} reviews for ${asin}`);
    }
    
    // Verify the data
    const result = await pool.query('SELECT asin, COUNT(*) as count FROM reviews WHERE asin = ANY($1) GROUP BY asin ORDER BY asin', [DEMO_ASINS]);
    console.log('\n📊 Review count summary:');
    result.rows.forEach(row => {
      console.log(`   ${row.asin}: ${row.count} reviews`);
    });
    
    // Show rating distribution for first ASIN
    const ratingDist = await pool.query(`
      SELECT rating, COUNT(*) as count 
      FROM reviews 
      WHERE asin = $1 
      GROUP BY rating 
      ORDER BY rating DESC
    `, [DEMO_ASINS[0]]);
    
    console.log(`\n⭐ Rating distribution for ${DEMO_ASINS[0]}:`);
    ratingDist.rows.forEach(row => {
      console.log(`   ${row.rating} stars: ${row.count} reviews`);
    });
    
    console.log('\n🎉 Demo review data population completed successfully!');
    
  } catch (error) {
    console.error('❌ Error populating reviews:', error);
  } finally {
    await pool.end();
  }
}

// Run the script
populateReviews();