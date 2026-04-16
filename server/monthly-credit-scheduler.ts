import cron from 'node-cron';
import { storage } from './storage';

export function startMonthlyCreditsScheduler() {
  console.log('📅 Starting Anniversary-based Credits scheduler...');
  console.log(`   Current time: ${new Date().toISOString()}`);
  console.log(`   Environment: ${process.env.NODE_ENV || 'development'}`);
  
  // Run daily at 9:00 AM UTC to check for Conversion Club anniversaries
  const task = cron.schedule('0 9 * * *', async () => {
    const runTime = new Date().toISOString();
    console.log('🔄 Starting anniversary-based credit allocation...');
    console.log(`   Run time: ${runTime}`);
    
    try {
      const result = await storage.allocateMonthlyCredits();
      
      console.log(`✅ Anniversary credit allocation completed at ${runTime}:`);
      console.log(`   - Checked members: ${result.updated + result.errors.length}`);
      console.log(`   - Updated: ${result.updated} Conversion Club members`);
      console.log(`   - Errors: ${result.errors.length}`);
      
      if (result.updated > 0) {
        console.log(`   - Successfully allocated 100 credits to ${result.updated} member(s)`);
      } else {
        console.log(`   - No members eligible for credits today`);
      }
      
      if (result.errors.length > 0) {
        console.error('❌ Anniversary credit allocation errors:');
        result.errors.forEach(error => console.error(`   ${error}`));
      }
      
    } catch (error) {
      console.error('❌ Anniversary credit allocation failed:', error);
      console.error('   Stack trace:', error instanceof Error ? error.stack : 'No stack trace available');
    }
  }, {
    scheduled: true,
    timezone: "UTC"
  });

  console.log('✅ Anniversary Credits scheduler initialized successfully');
  console.log('📅 Schedule: Daily at 9:00 AM UTC (checks for Conversion Club member anniversaries)');
  console.log('📊 Next run will be at 9:00 AM UTC tomorrow');
  
  // Run once immediately on startup to catch any overdue allocations
  console.log('🔄 Running initial credit check on startup...');
  storage.allocateMonthlyCredits()
    .then(result => {
      console.log('✅ Initial credit check completed:');
      console.log(`   - Updated: ${result.updated} Conversion Club members`);
      if (result.updated > 0) {
        console.log(`   - Caught up ${result.updated} overdue member(s) with 100 credits each`);
      }
    })
    .catch(error => {
      console.error('❌ Initial credit check failed:', error);
    });
  
  return task;
}

// Manual allocation function for testing
export async function allocateCreditsNow() {
  console.log('🔄 Manual credit allocation triggered...');
  
  try {
    const result = await storage.allocateMonthlyCredits();
    
    console.log(`✅ Manual credit allocation completed:`);
    console.log(`   - Updated: ${result.updated} Conversion Club members`);
    console.log(`   - Errors: ${result.errors.length}`);
    
    if (result.errors.length > 0) {
      console.error('❌ Manual credit allocation errors:');
      result.errors.forEach(error => console.error(`   ${error}`));
    }
    
    return result;
  } catch (error) {
    console.error('❌ Manual credit allocation failed:', error);
    throw error;
  }
}