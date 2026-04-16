const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Demo ASINs
const DEMO_ASINS = ['B0DG3SL8ZN', 'B08XYZ1234', 'B09ABC5678'];

// Expanded review templates with more variety
const reviewData = {
  5: [
    { title: "Excellent garlic press - works like a charm!", content: "This garlic press exceeded my expectations. The build quality is outstanding and it handles garlic effortlessly. Cleanup is quick and easy with the included cleaning tool." },
    { title: "Best kitchen gadget I've bought", content: "Finally found a garlic press that actually works! No more sticky fingers from mincing garlic by hand. The stainless steel construction feels premium and durable." },
    { title: "Perfect for daily cooking", content: "I cook with garlic almost every day and this press has been a game changer. It's efficient, easy to clean, and produces perfectly minced garlic every time." },
    { title: "Professional quality at home", content: "This feels like restaurant-grade equipment. The pressing mechanism is smooth and requires minimal effort even for large cloves. Highly recommend!" },
    { title: "Love this garlic press!", content: "Makes cooking so much more enjoyable. No more tedious chopping - just press and done! The ergonomic design is comfortable even during long cooking sessions." },
    { title: "Fantastic build quality", content: "You can tell this is made to last. The metal feels thick and substantial, and the hinge mechanism works perfectly. Worth every penny." },
    { title: "Game changer for meal prep", content: "Meal prepping just got easier! I can process large amounts of garlic quickly. The non-slip base keeps it stable during use." }
  ],
  4: [
    { title: "Good press with minor issues", content: "Works well overall but sometimes larger cloves don't fit perfectly. Still a solid choice for most home cooking needs." },
    { title: "Reliable and functional", content: "Does what it's supposed to do. The build quality is good and it handles most garlic sizes well. Cleaning could be easier but manageable." },
    { title: "Good value for the price", content: "Been using this for months without issues. Not perfect but gets the job done efficiently. Would recommend for regular home use." },
    { title: "Works as expected", content: "Solid performance for a mid-range garlic press. The mechanism is smooth and it produces good results consistently." },
    { title: "Pretty good overall", content: "Happy with this purchase. It makes garlic prep much faster than chopping by hand. The cleaning tool is helpful." }
  ],
  3: [
    { title: "Average quality", content: "It works but nothing special. The build quality is okay but I've seen better. Gets the job done for basic needs." },
    { title: "Decent but has limitations", content: "Works fine for small to medium cloves but struggles with larger ones. The mechanism could be smoother." },
    { title: "Mixed results", content: "Sometimes works great, sometimes frustrating depending on the garlic size. It's functional but inconsistent." },
    { title: "Okay for the price", content: "You get what you pay for. It's adequate for light use but probably not the best for heavy cooking." }
  ],
  2: [
    { title: "Disappointing quality", content: "Expected more from this. The press feels flimsy and requires too much force. The hinge became loose after a few weeks." },
    { title: "Not worth it", content: "Had high hopes but this press is underwhelming. Garlic gets stuck frequently and cleaning is difficult." },
    { title: "Poor build quality", content: "The metal feels cheap and the pressing action is inconsistent. Started having issues after just a month of use." }
  ],
  1: [
    { title: "Terrible product", content: "This broke after just a few uses. The build quality is awful and it can't handle even soft garlic properly. Complete waste of money." },
    { title: "Don't buy this", content: "Absolutely terrible. The press doesn't work at all - just squishes garlic around. Save your money and buy something else." }
  ]
};

const names = [
  "Sarah M.", "Mike K.", "Jennifer L.", "David R.", "Amanda S.", "Chris P.", "Lisa W.", "John D.",
  "Mary T.", "Robert H.", "Emily C.", "James F.", "Michelle B.", "Kevin A.", "Susan G.", "Brian N.",
  "Jessica V.", "Daniel M.", "Ashley R.", "Matthew L.", "Rachel K.", "Anthony J.", "Lauren P.", "Steven W.",
  "Amy Johnson", "Mark Smith", "Lisa Brown", "Tom Wilson", "Kate Davis", "Paul Miller", "Emma Garcia",
  "Alex Rodriguez", "Mia Martinez", "Josh Anderson", "Sophie Taylor", "Ryan Thomas", "Grace Jackson",
  "Luke White", "Chloe Harris", "Noah Martin", "Zoe Thompson", "Ian Garcia", "Eva Rodriguez",
  "Owen Martinez", "Ava Anderson", "Liam Taylor", "Mila Thomas", "Lucas Jackson", "Ella White"
];

function generateReviewId() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  return 'R' + Array.from({length: 13}, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

function generateDate() {
  const now = new Date();
  const twoYearsAgo = new Date(now.getFullYear() - 2, 0, 1);
  const randomTime = twoYearsAgo.getTime() + Math.random() * (now.getTime() - twoYearsAgo.getTime());
  return new Date(randomTime);
}

function getWeightedRating() {
  const rand = Math.random();
  if (rand < 0.45) return 5;
  if (rand < 0.70) return 4;
  if (rand < 0.85) return 3;
  if (rand < 0.95) return 2;
  return 1;
}

function getHelpfulVotes(rating) {
  if (rating === 5) return Math.floor(Math.random() * 25) + 5;
  if (rating === 4) return Math.floor(Math.random() * 15) + 2;
  if (rating === 3) return Math.floor(Math.random() * 8) + 1;
  if (rating === 2) return Math.floor(Math.random() * 5) + 1;
  return Math.floor(Math.random() * 3);
}

async function generateBulkReviews() {
  console.log('🔄 Generating bulk review data...');
  
  for (const asin of DEMO_ASINS) {
    console.log(`\nGenerating reviews for ${asin}...`);
    
    const targetCount = Math.floor(Math.random() * 101) + 400; // 400-500
    const reviews = [];
    
    for (let i = 0; i < targetCount; i++) {
      const rating = getWeightedRating();
      const templates = reviewData[rating];
      const template = templates[Math.floor(Math.random() * templates.length)];
      
      reviews.push([
        generateReviewId(),
        asin,
        'US',
        rating,
        template.title,
        template.content,
        names[Math.floor(Math.random() * names.length)],
        generateDate(),
        Math.random() > 0.1, // 90% verified
        getHelpfulVotes(rating)
      ]);
    }
    
    // Insert in batches
    const batchSize = 100;
    for (let i = 0; i < reviews.length; i += batchSize) {
      const batch = reviews.slice(i, i + batchSize);
      const placeholders = batch.map((_, idx) => 
        `($${idx * 10 + 1}, $${idx * 10 + 2}, $${idx * 10 + 3}, $${idx * 10 + 4}, $${idx * 10 + 5}, $${idx * 10 + 6}, $${idx * 10 + 7}, $${idx * 10 + 8}, $${idx * 10 + 9}, $${idx * 10 + 10})`
      ).join(', ');
      
      const values = batch.flat();
      
      const query = `
        INSERT INTO reviews (review_id, asin, marketplace, rating, title, content, reviewer_name, review_date, verified_purchase, helpful_votes)
        VALUES ${placeholders}
      `;
      
      await pool.query(query, values);
    }
    
    console.log(`✅ Added ${reviews.length} reviews for ${asin}`);
  }
  
  // Show final counts
  const result = await pool.query(`
    SELECT asin, COUNT(*) as count, 
           AVG(rating)::decimal(3,2) as avg_rating,
           COUNT(CASE WHEN rating = 5 THEN 1 END) as five_star,
           COUNT(CASE WHEN rating = 4 THEN 1 END) as four_star,
           COUNT(CASE WHEN rating = 3 THEN 1 END) as three_star,
           COUNT(CASE WHEN rating = 2 THEN 1 END) as two_star,
           COUNT(CASE WHEN rating = 1 THEN 1 END) as one_star
    FROM reviews 
    WHERE asin = ANY($1) 
    GROUP BY asin 
    ORDER BY asin
  `, [DEMO_ASINS]);
  
  console.log('\n📊 Final Review Statistics:');
  result.rows.forEach(row => {
    console.log(`\n${row.asin}: ${row.count} total reviews (${row.avg_rating}⭐ average)`);
    console.log(`  5⭐: ${row.five_star} | 4⭐: ${row.four_star} | 3⭐: ${row.three_star} | 2⭐: ${row.two_star} | 1⭐: ${row.one_star}`);
  });
  
  console.log('\n🎉 Bulk review generation completed!');
  await pool.end();
}

generateBulkReviews().catch(console.error);