#!/usr/bin/env node

import fetch from 'node-fetch';

// Connect directly to PostgreSQL to check the data
async function checkAnalysisInDatabase() {
  console.log('🔍 Checking for most recent analysis with competitors data...\n');

  try {
    // Query the database directly using psql
    const { exec } = await import('child_process');
    const util = await import('util');
    const execPromise = util.promisify(exec);

    // Get the database URL from environment
    const dbQuery = `SELECT id, asin, marketplace, status, competitors IS NOT NULL as has_competitors, json_array_length(competitors::json) as competitor_count FROM analyses WHERE asin = 'B08N5WRWNW' ORDER BY id DESC LIMIT 1;`;
    
    const result = await execPromise(`echo "${dbQuery}" | psql $DATABASE_URL`);
    console.log('Database query result:');
    console.log(result.stdout);
    
    // Also check the actual competitor data
    const dataQuery = `SELECT id, json_pretty(competitors::json) as competitors_data FROM analyses WHERE asin = 'B08N5WRWNW' AND competitors IS NOT NULL ORDER BY id DESC LIMIT 1;`;
    const dataResult = await execPromise(`echo "${dataQuery}" | psql $DATABASE_URL`);
    
    if (dataResult.stdout.includes('(0 rows)')) {
      console.log('\n❌ No analysis with competitors data found');
    } else {
      console.log('\n✅ Competitor Data Found:');
      console.log(dataResult.stdout);
    }
    
  } catch (error) {
    console.error('Error checking database:', error.message);
  }
}

checkAnalysisInDatabase();
