import { storage } from './server/storage.js';

async function checkOverdueAIClubMembers() {
  try {
    const allUsers = await storage.getAllUsers();
    const aiClubMembers = allUsers.filter(u => u.isAiClubMember && u.aiClubJoinedAt);
    
    console.log(`Found ${aiClubMembers.length} AI Club members\n`);
    
    const today = new Date();
    const overdueMembers = [];
    
    for (const member of aiClubMembers) {
      const joinDate = new Date(member.aiClubJoinedAt);
      const daysSinceJoining = Math.floor((today - joinDate) / (1000 * 60 * 60 * 24));
      
      // Check if they're overdue for credits (more than 30 days since joining or last allocation)
      const lastAllocation = member.monthlyCreditsAllocatedAt ? new Date(member.monthlyCreditsAllocatedAt) : joinDate;
      const daysSinceLastAllocation = Math.floor((today - lastAllocation) / (1000 * 60 * 60 * 24));
      
      if (daysSinceLastAllocation > 30) {
        overdueMembers.push({
          email: member.email,
          tokens: member.tokens,
          joinDate: joinDate.toDateString(),
          daysSinceJoining,
          daysSinceLastAllocation,
          lastAllocation: member.monthlyCreditsAllocatedAt ? new Date(member.monthlyCreditsAllocatedAt).toDateString() : 'Never'
        });
      }
    }
    
    if (overdueMembers.length > 0) {
      console.log('⚠️  OVERDUE AI CLUB MEMBERS (need monthly credits):');
      console.log('================================================');
      overdueMembers.forEach(m => {
        console.log(`\n${m.email}:`);
        console.log(`  Current tokens: ${m.tokens}`);
        console.log(`  Joined: ${m.joinDate} (${m.daysSinceJoining} days ago)`);
        console.log(`  Last credit allocation: ${m.lastAllocation}`);
        console.log(`  Days overdue: ${m.daysSinceLastAllocation - 30}`);
      });
    } else {
      console.log('✅ All AI Club members have received their monthly credits on time');
    }
    
    return overdueMembers;
    
  } catch(e) {
    console.error('Error:', e);
  }
}

checkOverdueAIClubMembers();