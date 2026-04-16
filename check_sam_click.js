import { storage } from './server/storage.js';

async function checkSamClick() {
  try {
    const user = await storage.getUserByEmail('reportsclicklv@gmail.com');
    if (user) {
      console.log('Found Sam Click:');
      console.log('  ID:', user.id);
      console.log('  Email:', user.email);
      console.log('  AI Club Member:', user.isAiClubMember);
      console.log('  AI Club Joined:', user.aiClubJoinedAt);
      console.log('  Current Tokens:', user.tokens);
      console.log('  Last Credit Allocation:', user.lastMonthlyCreditsAllocated);
      
      // Check if anniversary is due
      if (user.aiClubJoinedAt) {
        const joinDate = new Date(user.aiClubJoinedAt);
        const today = new Date();
        console.log('\nAnniversary Check:');
        console.log('  Join Date:', joinDate.toDateString());
        console.log('  Today:', today.toDateString());
        console.log('  Days since joining:', Math.floor((today - joinDate) / (1000 * 60 * 60 * 24)));
        
        // Check if it's been a month
        const monthsSinceJoining = (today.getFullYear() - joinDate.getFullYear()) * 12 + 
                                  (today.getMonth() - joinDate.getMonth());
        console.log('  Months since joining:', monthsSinceJoining);
      }
    } else {
      console.log('User not found');
    }
  } catch(e) {
    console.error('Error:', e.message);
  }
}

checkSamClick();