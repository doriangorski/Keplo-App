/**
 * Brief #160 Recovery Monitoring System
 * Monitors for N8N image completion and implements fallback recovery
 */

import http from 'http';

const BRIEF_160_ELEMENTS = [1800, 1801, 1802, 1803, 1804, 1805, 1806, 1807, 1808, 1809, 1810, 1811, 1812];

async function checkElementImages(elementId) {
  return new Promise((resolve) => {
    const options = {
      hostname: 'localhost',
      port: 5000,
      path: `/api/brief-elements/${elementId}/images`,
      method: 'GET'
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          const result = JSON.parse(data);
          resolve({
            elementId,
            images: result.totalImages || 0,
            status: result.totalImages > 0 ? 'completed' : 'pending'
          });
        } catch (e) {
          resolve({ elementId, images: 0, status: 'error', error: e.message });
        }
      });
    });

    req.on('error', (error) => {
      resolve({ elementId, images: 0, status: 'error', error: error.message });
    });

    req.end();
  });
}

async function scanAllElements() {
  console.log('\n🔍 Scanning Brief #160 elements...');
  
  const results = await Promise.all(
    BRIEF_160_ELEMENTS.map(id => checkElementImages(id))
  );
  
  const completed = results.filter(r => r.status === 'completed');
  const pending = results.filter(r => r.status === 'pending');
  const errors = results.filter(r => r.status === 'error');
  
  console.log(`✅ Completed: ${completed.length}/${BRIEF_160_ELEMENTS.length}`);
  console.log(`⏳ Pending: ${pending.length}/${BRIEF_160_ELEMENTS.length}`);
  console.log(`❌ Errors: ${errors.length}/${BRIEF_160_ELEMENTS.length}`);
  
  if (completed.length > 0) {
    console.log('🎉 Elements with images:', completed.map(r => `${r.elementId}(${r.images})`).join(', '));
  }
  
  return {
    completed: completed.length,
    pending: pending.length,
    errors: errors.length,
    total: BRIEF_160_ELEMENTS.length,
    completedElements: completed,
    pendingElements: pending,
    errorElements: errors
  };
}

async function checkWebhookLogs() {
  console.log('\n📋 Recent webhook activity:');
  // This would scan server logs for Brief #160 webhook completions
  // For now, we'll check filesystem for any new images
  
  return new Promise((resolve) => {
    const { exec } = require('child_process');
    
    exec('ls -la /home/runner/workspace/uploads/ | grep "brief160\\|_180[0-9]\\|181[0-2]" | tail -10', (error, stdout, stderr) => {
      if (stdout) {
        console.log('📁 Recent Brief #160 related files:');
        console.log(stdout);
      } else {
        console.log('📁 No Brief #160 image files found in uploads/');
      }
      resolve(stdout || '');
    });
  });
}

async function monitorProgress() {
  let previousCompleted = 0;
  let stableCount = 0;
  const maxStableChecks = 10; // Stop after 10 checks with no progress
  
  console.log('🚀 Starting Brief #160 Recovery Monitor');
  console.log('⏰ Checking every 30 seconds for image completion...');
  
  const interval = setInterval(async () => {
    const timestamp = new Date().toISOString().substr(11, 8);
    console.log(`\n[${timestamp}] === Progress Check ===`);
    
    const results = await scanAllElements();
    
    if (results.completed > previousCompleted) {
      console.log(`🎯 Progress detected! ${results.completed - previousCompleted} new completions`);
      previousCompleted = results.completed;
      stableCount = 0;
      
      // Log completion details
      results.completedElements.forEach(element => {
        console.log(`  ✅ Element ${element.elementId}: ${element.images} images`);
      });
    } else {
      stableCount++;
      console.log(`⏳ No new completions (${stableCount}/${maxStableChecks} stable checks)`);
    }
    
    // Check for any filesystem evidence
    await checkWebhookLogs();
    
    // Success condition
    if (results.completed === results.total) {
      console.log('\n🎉 SUCCESS: All Brief #160 elements completed!');
      console.log(`📊 Final stats: ${results.completed}/${results.total} images generated`);
      clearInterval(interval);
      process.exit(0);
    }
    
    // Timeout condition
    if (stableCount >= maxStableChecks) {
      console.log('\n⚠️  Monitoring timeout reached');
      console.log(`📊 Final stats: ${results.completed}/${results.total} completed`);
      console.log('🔧 Manual intervention may be required for remaining elements');
      
      if (results.pendingElements.length > 0) {
        console.log('⏳ Still pending:', results.pendingElements.map(e => e.elementId).join(', '));
      }
      
      clearInterval(interval);
      process.exit(1);
    }
  }, 30000); // Check every 30 seconds
  
  // Initial scan
  await scanAllElements();
}

// Handle cleanup
process.on('SIGINT', () => {
  console.log('\n🛑 Monitoring stopped by user');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Monitoring terminated');
  process.exit(0);
});

monitorProgress().catch(console.error);