import cron from 'node-cron';
import { syncAiClubMembers, testSheetsConnection } from './googleSheets';

let isSchedulerRunning = false;
let lastSyncTime: Date | null = null;
let lastSyncResults: any = null;
let cronTask: any = null;

// Schedule Google Sheets sync to run every 10 minutes
export function startGoogleSheetsScheduler() {
  if (isSchedulerRunning) {
    console.log('📊 Google Sheets scheduler is already running');
    return;
  }

  // Run every 10 minutes
  const cronSchedule = '*/10 * * * *';
  
  console.log('📊 Starting Google Sheets Conversion Club sync scheduler...');
  console.log(`📅 Schedule: Every 10 minutes (${cronSchedule})`);

  cronTask = cron.schedule(cronSchedule, async () => {
    console.log('🔄 Starting scheduled Google Sheets Conversion Club sync...');
    
    try {
      // Test connection first
      const isConnected = await testSheetsConnection();
      
      if (!isConnected) {
        console.error('❌ Google Sheets connection failed during scheduled sync');
        return;
      }

      // Perform sync
      const results = await syncAiClubMembers();
      lastSyncTime = new Date();
      lastSyncResults = results;

      console.log(`✅ Scheduled sync completed at ${lastSyncTime.toISOString()}`);
      console.log(`📊 Results: ${results.added} added, ${results.removed} removed`);
      
      if (results.errors.length > 0) {
        console.warn(`⚠️ Sync completed with ${results.errors.length} errors:`, results.errors);
      }

    } catch (error) {
      console.error('❌ Scheduled Google Sheets sync failed:', error);
      lastSyncResults = {
        added: 0,
        removed: 0,
        errors: [`Scheduled sync failed: ${error instanceof Error ? error.message : 'Unknown error'}`]
      };
    }
  }, {
    scheduled: true,
    timezone: "UTC"
  });

  isSchedulerRunning = true;
  console.log('✅ Google Sheets sync scheduler started successfully');
}

// Stop the scheduler
export function stopGoogleSheetsScheduler() {
  if (!isSchedulerRunning || !cronTask) {
    console.log('📊 Google Sheets scheduler is not running');
    return;
  }

  cronTask.destroy();
  cronTask = null;
  isSchedulerRunning = false;
  console.log('⏹️ Google Sheets sync scheduler stopped');
}

// Get scheduler status
export function getSchedulerStatus() {
  return {
    isRunning: isSchedulerRunning,
    lastSyncTime,
    lastSyncResults,
    nextSync: isSchedulerRunning ? getNextSyncTime() : null
  };
}

// Calculate next sync time
function getNextSyncTime(): Date {
  const now = new Date();
  
  // Add 10 minutes to current time for next sync
  const nextSync = new Date(now.getTime() + (10 * 60 * 1000));
  
  return nextSync;
}

// Manual sync trigger with status tracking
export async function triggerManualSync(): Promise<{
  success: boolean;
  results?: any;
  error?: string;
}> {
  try {
    console.log('🔄 Manual Google Sheets sync triggered...');
    
    const results = await syncAiClubMembers();
    lastSyncTime = new Date();
    lastSyncResults = results;

    console.log(`✅ Manual sync completed: ${results.added} added, ${results.removed} removed`);
    
    return {
      success: true,
      results
    };
  } catch (error) {
    console.error('❌ Manual sync failed:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}