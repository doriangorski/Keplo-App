import { storage } from './server/storage.js';
import { db } from './server/db.js';
import { users } from './shared/schema.js';
import { eq } from 'drizzle-orm';

async function fixSamCredits() {
  try {
    // First check Sam's current status
    const user = await storage.getUserByEmail('reportsclicklv@gmail.com');
    if (!user) {
      console.log('User not found');
      return;
    }
    
    console.log('Current Sam Click status:');
    console.log('  Email:', user.email);
    console.log('  Current Tokens:', user.tokens);
    console.log('  AI Club Member:', user.isAiClubMember);
    console.log('  Joined:', user.aiClubJoinedAt);
    
    // Give him his 100 monthly tokens
    const newTokens = 100;
    await storage.updateUserTokens(user.id, newTokens);
    
    // Update the last allocation date
    await db
      .update(users)
      .set({
        monthlyCreditsAllocatedAt: new Date(),
        updatedAt: new Date()
      })
      .where(eq(users.id, user.id));
    
    console.log('\n✅ FIXED: Allocated 100 tokens to Sam Click');
    
    // Verify the update
    const updatedUser = await storage.getUserByEmail('reportsclicklv@gmail.com');
    console.log('New token balance:', updatedUser.tokens);
    
  } catch(e) {
    console.error('Error:', e);
  }
}

fixSamCredits();