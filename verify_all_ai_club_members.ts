import { db } from './server/db.js';
import { users } from './shared/schema.js';
import { eq, and } from 'drizzle-orm';

async function verifyAllAIClubMembers() {
  try {
    console.log('\n🔧 Fixing AI Club Verification Issue\n');
    console.log('=====================================');
    
    // Get all AI Club members who aren't verified
    const unverifiedMembers = await db
      .select()
      .from(users)
      .where(
        and(
          eq(users.isAiClubMember, true),
          eq(users.aiClubVerified, false)
        )
      );
    
    console.log(`Found ${unverifiedMembers.length} unverified AI Club members`);
    
    if (unverifiedMembers.length > 0) {
      console.log('\nVerifying members:');
      
      for (const member of unverifiedMembers) {
        // Mark them as verified
        await db
          .update(users)
          .set({
            aiClubVerified: true,
            updatedAt: new Date()
          })
          .where(eq(users.id, member.id));
        
        console.log(`✅ Verified: ${member.email || member.id}`);
      }
      
      console.log('\n=====================================');
      console.log(`✅ SUCCESS: ${unverifiedMembers.length} AI Club members verified`);
      console.log('\nThese members will now receive their monthly 100 tokens automatically!');
    } else {
      console.log('✅ All AI Club members are already verified!');
    }
    
    // Also check how many AI Club members we have total
    const allAIClubMembers = await db
      .select()
      .from(users)
      .where(eq(users.isAiClubMember, true));
    
    console.log(`\n📊 Total AI Club Members: ${allAIClubMembers.length}`);
    
    process.exit(0);
  } catch (error) {
    console.error('Error verifying members:', error);
    process.exit(1);
  }
}

verifyAllAIClubMembers();
