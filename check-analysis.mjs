#!/usr/bin/env node

import fetch from 'node-fetch';
import { createConnection } from 'net';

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
    
  } catch (error) {
    console.error('Error checking database:', error.message);
  }
}

checkAnalysisInDatabase();
