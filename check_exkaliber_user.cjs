const { pool } = require('./server/db.cjs');

console.log('🔍 Checking for exkaliber user records...\n');

async function checkExkaliber() {
  try {
    // Check for users with exkaliber.com emails
    const result = await pool.query(`
      SELECT id, email, tokens, "isAiClubMember", "createdAt"
      FROM users 
      WHERE email LIKE '%@exkaliber.com'
      ORDER BY "createdAt" DESC
    `);
    
    if (result.rows.length === 0) {
      console.log('❌ No users found with @exkaliber.com emails');
      return;
    }
    
    console.log(`✅ Found ${result.rows.length} user(s) with @exkaliber.com emails:\n`);
    
    for (const user of result.rows) {
      console.log('User Record:');
      console.log(`  ID: ${user.id}`);
      console.log(`  Email: ${user.email}`);
      console.log(`  Tokens: ${user.tokens}`);
      console.log(`  AI Club Member: ${user.isAiClubMember}`);
      console.log(`  Created: ${user.createdAt}`);
      console.log('---');
      
      // Check for analyses
      const analysesResult = await pool.query(`
        SELECT COUNT(*) as count
        FROM analyses
        WHERE "userId" = $1
      `, [user.id]);
      
      console.log(`  Analyses: ${analysesResult.rows[0].count}`);
      
      // Check for design briefs
      const briefsResult = await pool.query(`
        SELECT COUNT(*) as count
        FROM design_briefs
        WHERE "userId" = $1
      `, [user.id]);
      
      console.log(`  Design Briefs: ${briefsResult.rows[0].count}`);
      console.log('');
    }
    
    // Check if there are duplicate records (both old and new email)
    const duplicateCheck = await pool.query(`
      SELECT id, email, tokens, "isAiClubMember"
      FROM users 
      WHERE email IN ('finance@exkaliber.com', 'marketing@exkaliber.com')
    `);
    
    if (duplicateCheck.rows.length > 1) {
      console.log('⚠️  WARNING: Multiple user records found for exkaliber!');
      console.log('This may cause authentication issues.');
      console.log('\nTo fix this, the user should:');
      console.log('1. Log out completely');
      console.log('2. Clear browser cookies for the site');
      console.log('3. Log in again with their new email (marketing@exkaliber.com)');
      console.log('4. The system will automatically sync their account');
    }
    
  } catch (error) {
    console.error('Error checking exkaliber user:', error);
  } finally {
    await pool.end();
  }
}

checkExkaliber();