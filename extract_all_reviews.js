import fs from 'fs';

// Read the complete attached file
const filePath = './attached_assets/Pasted--asin-B07N7KFHVH-title-Zulay-Kitchen-Premium-Garlic-Press-Set-Rust-Proof--1754473489226_1754473489226.txt';
const content = fs.readFileSync(filePath, 'utf8');

// Parse the JSON content
const data = JSON.parse(content);

// Extract all reviews from the results.rawReviews.reviews object
const allReviews = data.results.rawReviews.reviews;

console.log(`📊 Found ${Object.keys(allReviews).length} reviews to extract`);

// Write to a new file for easier handling
fs.writeFileSync('./complete_reviews_data.json', JSON.stringify(allReviews, null, 2));
console.log('✅ Reviews data extracted to complete_reviews_data.json');

// Show first few review IDs
const reviewIds = Object.keys(allReviews);
console.log('📋 Sample review IDs:', reviewIds.slice(0, 10));
