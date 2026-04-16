import cron from 'node-cron';
import { TokenSecurityMonitor } from './token-security-monitor';
import { sendEmail } from './services/email';

/**
 * Token Security Audit Scheduler
 * Runs daily audits to detect and prevent token bypass attempts
 */
export function initializeTokenSecurityScheduler() {
  console.log('🔐 Initializing Token Security Scheduler...');
  
  // Daily audit at 2 AM
  cron.schedule('0 2 * * *', async () => {
    console.log('🔍 Running daily token security audit...');
    
    try {
      const { suspiciousUsers, anomalies } = await TokenSecurityMonitor.generateDailyAudit();
      
      if (anomalies.length > 0) {
        // Log for monitoring
        console.error('🚨 TOKEN SECURITY AUDIT ALERT:');
        console.error(`   Found ${anomalies.length} anomalies`);
        console.error(`   Suspicious users: ${suspiciousUsers.length}`);
        
        // Send alert email to admin
        const adminEmail = process.env.ADMIN_EMAIL || 'admin@keplo.com';
        const emailContent = `
          <h2>Token Security Audit Alert</h2>
          <p>The daily security audit found ${anomalies.length} anomalies:</p>
          
          <h3>Anomalies Detected:</h3>
          <ul>
            ${anomalies.map(a => `<li>${a}</li>`).join('')}
          </ul>
          
          <h3>Suspicious Users:</h3>
          <table border="1" cellpadding="5">
            <tr>
              <th>Email</th>
              <th>Current Tokens</th>
              <th>Briefs Today</th>
              <th>Analyses Today</th>
              <th>Issue</th>
            </tr>
            ${suspiciousUsers.map(u => `
              <tr>
                <td>${u.email}</td>
                <td>${u.tokens}</td>
                <td>${u.briefsToday}</td>
                <td>${u.analysesToDay}</td>
                <td>${u.issue}</td>
              </tr>
            `).join('')}
          </table>
          
          <p>Please review these accounts for potential token bypass attempts.</p>
          <p>Generated: ${new Date().toISOString()}</p>
        `;
        
        await sendEmail({
          to: adminEmail,
          subject: `🚨 Token Security Alert: ${anomalies.length} Anomalies Detected`,
          html: emailContent
        });
        
        console.log('✉️ Security alert email sent to admin');
      } else {
        console.log('✅ Daily token audit completed: No anomalies detected');
      }
    } catch (error) {
      console.error('❌ Error running token security audit:', error);
    }
  });
  
  // Hourly check for suspicious activity (lightweight)
  cron.schedule('0 * * * *', async () => {
    console.log('🔍 Running hourly token security check...');
    
    try {
      // Check for rapid brief creation patterns
      const suspiciousActivityLog = await TokenSecurityMonitor.checkRecentSuspiciousActivity();
      
      if (suspiciousActivityLog.length > 0) {
        console.warn('⚠️ HOURLY CHECK: Suspicious activity detected');
        suspiciousActivityLog.forEach(log => {
          console.warn(`   - ${log}`);
        });
      }
    } catch (error) {
      console.error('❌ Error in hourly security check:', error);
    }
  });
  
  console.log('✅ Token Security Scheduler initialized');
  console.log('   - Daily audit: 2:00 AM');
  console.log('   - Hourly checks: Every hour');
}

export default initializeTokenSecurityScheduler;