const { neon } = require('@neondatabase/serverless');
require('dotenv').config();

const sql = neon(process.env.DATABASE_URL);

async function checkSamStatus() {
  console.log('🔍 Checking Sam\'s AI Club status (sml.basilio@gmail.com)...\n');
  
  try {
    const users = await sql`
      SELECT * FROM users 
      WHERE email = 'sml.basilio@gmail.com'
      LIMIT 1
    `;
    
    if (users.length === 0) {
      console.log('❌ User not found!');
      return;
    }
    
    const sam = users[0];
    console.log('📋 User Record Found:');
    console.log('   ID:', sam.id);
    console.log('   Email:', sam.email);
    console.log('   Name:', sam.name);
    console.log('   is_ai_club_member:', sam.is_ai_club_member);
    console.log('   ai_club_joining_date:', sam.ai_club_joining_date);
    console.log('   ai_club_verified:', sam.ai_club_verified);
    console.log('   ai_club_last_credit_date:', sam.ai_club_last_credit_date);
    console.log('   Tokens:', sam.tokens);
    console.log('   Created:', sam.created_at);
    
    // Check field names
    console.log('\n🔍 Database Field Names (actual keys in record):');
    Object.keys(sam).forEach(key => {
      if (key.toLowerCase().includes('ai') || key.toLowerCase().includes('club')) {
        console.log(`   - ${key}: ${sam[key]}`);
      }
    });
    
    // Check both camelCase and snake_case
    console.log('\n🔍 Field Access Tests:');
    console.log('   sam.is_ai_club_member:', sam.is_ai_club_member);
    console.log('   sam["is_ai_club_member"]:', sam["is_ai_club_member"]);
    console.log('   sam.isAiClubMember:', sam.isAiClubMember);
    console.log('   sam["isAiClubMember"]:', sam["isAiClubMember"]);
    
    if (sam.is_ai_club_member) {
      console.log('\n✅ Sam IS an AI Club member in the database');
    } else {
      console.log('\n❌ Sam is NOT an AI Club member in the database');
    }
    
  } catch (error) {
    console.error('Error checking user:', error);
  }
}

checkSamStatus();
