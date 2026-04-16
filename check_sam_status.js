import { db } from './server/db/index.js';
import { users } from './shared/schema.js';
import { eq } from 'drizzle-orm';

async function checkSam() {
  try {
    const [sam] = await db.select().from(users)
      .where(eq(users.email, 'sml.basilio@gmail.com'));
    
    if (!sam) {
      console.log('❌ Sam not found in database');
      return;
    }
    
    console.log('📋 Sam\'s Database Record:');
    console.log('   Email:', sam.email);
    console.log('   ID:', sam.id);
    console.log('   is_ai_club_member:', sam.is_ai_club_member);
    console.log('   ai_club_verified:', sam.ai_club_verified);
    console.log('   ai_club_joining_date:', sam.ai_club_joining_date);
    console.log('   Tokens:', sam.tokens);
    
    if (sam.is_ai_club_member) {
      console.log('\n✅ Sam IS an AI Club member - chatbot should work now!');
    } else {
      console.log('\n❌ Sam is NOT an AI Club member - needs to be fixed');
    }
  } catch (error) {
    console.error('Error:', error);
  } finally {
    process.exit(0);
  }
}

checkSam();
