import { storage } from './server/storage.js';

async function allocateOverdueCredits() {
  try {
    console.log('🔄 Running manual credit allocation for overdue AI Club members...\n');
    
    const result = await storage.allocateMonthlyCredits();
    
    console.log('\n✅ Credit allocation completed:');
    console.log(`   - Updated: ${result.updated} AI Club members`);
    console.log(`   - Errors: ${result.errors.length}`);
    
    if (result.errors.length > 0) {
      console.error('\n❌ Errors during allocation:');
      result.errors.forEach(error => console.error(`   ${error}`));
    }
    
    return result;
  } catch (error) {
    console.error('❌ Failed to allocate credits:', error);
    throw error;
  }
}

allocateOverdueCredits();