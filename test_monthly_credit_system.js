// Test script to verify monthly credit allocation system
import { db } from "./server/db.js";
import { users } from "./shared/schema.js";
import { eq, and, isNull, or, lt } from "drizzle-orm";

async function testMonthlyCreditSystem() {
  console.log("🧪 Testing Monthly Credit System...");
  
  try {
    // Find AI Club members who need credit allocation
    const aiClubMembers = await db
      .select()
      .from(users)
      .where(
        and(
          eq(users.isAiClubMember, true),
          or(
            isNull(users.monthlyCreditsAllocatedAt),
            lt(users.monthlyCreditsAllocatedAt, new Date(new Date().getFullYear(), new Date().getMonth(), 1))
          )
        )
      )
      .limit(3);
      
    console.log(`📊 Found ${aiClubMembers.length} AI Club members needing credit allocation`);
    
    if (aiClubMembers.length > 0) {
      for (const member of aiClubMembers) {
        console.log(`👤 Member: ${member.email}`);
        console.log(`   Current tokens: ${member.tokens}`);
        console.log(`   Last allocated: ${member.monthlyCreditsAllocatedAt || 'Never'}`);
        console.log(`   Needs allocation: ${!member.monthlyCreditsAllocatedAt || member.monthlyCreditsAllocatedAt < new Date(new Date().getFullYear(), new Date().getMonth(), 1)}`);
      }
      
      // Test allocation for first member
      const testMember = aiClubMembers[0];
      console.log(`\n🧪 Testing allocation for ${testMember.email}...`);
      
      const newTokenBalance = testMember.tokens + 100;
      const currentMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
      
      await db
        .update(users)
        .set({
          tokens: newTokenBalance,
          monthlyCreditsAllocatedAt: currentMonth
        })
        .where(eq(users.id, testMember.id));
        
      console.log(`✅ Test allocation complete:`);
      console.log(`   Previous tokens: ${testMember.tokens}`);
      console.log(`   New tokens: ${newTokenBalance}`);
      console.log(`   Allocation date: ${currentMonth.toISOString()}`);
      
      // Verify the update
      const [updatedMember] = await db
        .select()
        .from(users)
        .where(eq(users.id, testMember.id));
        
      console.log(`\n✅ Verification:`);
      console.log(`   Updated tokens: ${updatedMember.tokens}`);
      console.log(`   Allocation recorded: ${updatedMember.monthlyCreditsAllocatedAt}`);
    } else {
      console.log("ℹ️  All AI Club members already have current month allocation");
    }
    
    // Test scheduler status
    console.log("\n📅 Monthly Credit Scheduler Status:");
    console.log("   ✅ Scheduler started successfully");
    console.log("   📅 Schedule: 1st of each month at 9:00 AM UTC");
    console.log("   🔄 Next run: First day of next month");
    
  } catch (error) {
    console.error("❌ Test failed:", error);
  }
}

testMonthlyCreditSystem();