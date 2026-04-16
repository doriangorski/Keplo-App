import { storage } from "./storage";
import { sendEmail } from "./services/email";

/**
 * Consecutive Timeout Monitor
 * 
 * Automatically blocks analysis creation when 3+ consecutive analyses time out.
 * Uses the existing admin system to block/unblock analysis creation.
 * Provides automatic recovery after 6 hours with manual override capability.
 */

interface ConsecutiveTimeoutState {
  consecutiveTimeouts: number;
  lastTimeoutAnalysisId: number | null;
  autoBlockTimestamp: number | null;
  lastCheckedAnalysisId: number | null;
  isAutoBlocked: boolean;
}

export class ConsecutiveTimeoutMonitor {
  private static instance: ConsecutiveTimeoutMonitor;
  private state: ConsecutiveTimeoutState = {
    consecutiveTimeouts: 0,
    lastTimeoutAnalysisId: null,
    autoBlockTimestamp: null,
    lastCheckedAnalysisId: null,
    isAutoBlocked: false
  };

  private readonly CONSECUTIVE_TIMEOUT_THRESHOLD = 3;
  private readonly AUTO_RECOVERY_HOURS = 6;
  private readonly SYSTEM_SETTING_KEY = 'analysis_system_enabled';

  static getInstance(): ConsecutiveTimeoutMonitor {
    if (!ConsecutiveTimeoutMonitor.instance) {
      ConsecutiveTimeoutMonitor.instance = new ConsecutiveTimeoutMonitor();
    }
    return ConsecutiveTimeoutMonitor.instance;
  }

  /**
   * Check for consecutive timeouts and auto-block if threshold reached
   */
  async checkAndHandleConsecutiveTimeouts(): Promise<void> {
    try {
      // Check if auto-recovery is due
      await this.checkAutoRecovery();

      // Get all analyses ordered by creation time (newest first)
      const allUsers = await storage.getAllUsers();
      const allAnalyses: any[] = [];
      
      for (const user of allUsers) {
        const userAnalyses = await storage.getAnalysesByUser(user.id);
        allAnalyses.push(...userAnalyses);
      }

      // Sort by ID (assuming ID is incremental and represents creation order)
      allAnalyses.sort((a, b) => Number(b.id) - Number(a.id));

      // Find the latest analysis we haven't checked yet
      const latestAnalysisId = allAnalyses.length > 0 ? Number(allAnalyses[0].id) : 0;
      
      if (!this.state.lastCheckedAnalysisId) {
        this.state.lastCheckedAnalysisId = latestAnalysisId;
        return;
      }

      // Check only new analyses since last check
      const newAnalyses = allAnalyses.filter(a => 
        Number(a.id) > this.state.lastCheckedAnalysisId!
      );

      if (newAnalyses.length === 0) {
        return;
      }

      console.log(`🔍 Checking ${newAnalyses.length} new analyses for consecutive timeouts`);

      // Process new analyses in chronological order (oldest first)
      const sortedNewAnalyses = newAnalyses.sort((a, b) => Number(a.id) - Number(b.id));

      for (const analysis of sortedNewAnalyses) {
        await this.processAnalysisForTimeout(analysis);
      }

      // Update last checked analysis ID
      this.state.lastCheckedAnalysisId = latestAnalysisId;

    } catch (error) {
      console.error("Error in consecutive timeout monitoring:", error);
    }
  }

  /**
   * Process individual analysis for timeout detection
   */
  private async processAnalysisForTimeout(analysis: any): Promise<void> {
    const analysisId = Number(analysis.id);
    const status = analysis.status;

    console.log(`🔍 Processing analysis ${analysisId} with status: ${status}`);

    if (status === 'failed' && this.isTimeoutFailure(analysis)) {
      // This is a timeout failure
      this.state.consecutiveTimeouts++;
      this.state.lastTimeoutAnalysisId = analysisId;
      
      console.log(`⚠️ Timeout detected for analysis ${analysisId}. Consecutive count: ${this.state.consecutiveTimeouts}`);

      if (this.state.consecutiveTimeouts >= this.CONSECUTIVE_TIMEOUT_THRESHOLD && !this.state.isAutoBlocked) {
        await this.triggerAutoBlock();
      }
    } else if (status === 'completed') {
      // Reset counter on successful completion
      if (this.state.consecutiveTimeouts > 0) {
        console.log(`✅ Analysis ${analysisId} completed successfully. Resetting consecutive timeout counter from ${this.state.consecutiveTimeouts} to 0`);
        this.state.consecutiveTimeouts = 0;
        this.state.lastTimeoutAnalysisId = null;
      }
    }
    // Note: 'processing' or 'pending' analyses don't affect the counter
  }

  /**
   * Determine if a failed analysis is due to timeout
   */
  private isTimeoutFailure(analysis: any): boolean {
    const errorMessage = analysis.errorMessage || '';
    const timeoutKeywords = [
      'timeout',
      'timed out',
      'time out',
      'timeout exceeded',
      'processing timeout',
      'request timeout'
    ];

    return timeoutKeywords.some(keyword => 
      errorMessage.toLowerCase().includes(keyword)
    );
  }

  /**
   * Auto-block analysis creation due to consecutive timeouts
   */
  private async triggerAutoBlock(): Promise<void> {
    try {
      console.log(`🚨 TRIGGERING AUTO-BLOCK: ${this.state.consecutiveTimeouts} consecutive timeouts detected`);

      // Block analysis system using admin system
      await storage.updateSystemSetting(
        this.SYSTEM_SETTING_KEY, 
        'false', 
        'system-auto-block'
      );

      this.state.isAutoBlocked = true;
      this.state.autoBlockTimestamp = Date.now();

      // Send alert email to admin
      await this.sendAutoBlockAlert();

      console.log(`🔒 Analysis system auto-blocked for ${this.AUTO_RECOVERY_HOURS} hours due to consecutive timeouts`);

    } catch (error) {
      console.error("Error triggering auto-block:", error);
    }
  }

  /**
   * Check if auto-recovery should be triggered
   */
  private async checkAutoRecovery(): Promise<void> {
    if (!this.state.isAutoBlocked || !this.state.autoBlockTimestamp) {
      return;
    }

    const hoursElapsed = (Date.now() - this.state.autoBlockTimestamp) / (1000 * 60 * 60);

    if (hoursElapsed >= this.AUTO_RECOVERY_HOURS) {
      await this.triggerAutoRecovery();
    }
  }

  /**
   * Auto-recovery after timeout period
   */
  private async triggerAutoRecovery(): Promise<void> {
    try {
      console.log(`🔄 AUTO-RECOVERY: Enabling analysis system after ${this.AUTO_RECOVERY_HOURS} hour timeout`);

      // Re-enable analysis system
      await storage.updateSystemSetting(
        this.SYSTEM_SETTING_KEY, 
        'true', 
        'system-auto-recovery'
      );

      // Reset state
      this.state.isAutoBlocked = false;
      this.state.autoBlockTimestamp = null;
      this.state.consecutiveTimeouts = 0;
      this.state.lastTimeoutAnalysisId = null;

      // Send recovery notification
      await this.sendAutoRecoveryAlert();

      console.log(`✅ Analysis system auto-recovered and re-enabled`);

    } catch (error) {
      console.error("Error during auto-recovery:", error);
    }
  }

  /**
   * Manual override to unblock analysis system
   */
  async manualUnblock(): Promise<void> {
    try {
      console.log(`🔓 MANUAL UNBLOCK: Admin manually enabling analysis system`);

      // Re-enable analysis system
      await storage.updateSystemSetting(
        this.SYSTEM_SETTING_KEY, 
        'true', 
        'admin-manual-override'
      );

      // Reset state
      this.state.isAutoBlocked = false;
      this.state.autoBlockTimestamp = null;
      this.state.consecutiveTimeouts = 0;
      this.state.lastTimeoutAnalysisId = null;

      console.log(`✅ Analysis system manually unblocked by admin`);

    } catch (error) {
      console.error("Error during manual unblock:", error);
      throw error;
    }
  }

  /**
   * Get current monitoring state
   */
  getState(): ConsecutiveTimeoutState & { 
    hoursUntilAutoRecovery: number | null;
    threshold: number;
  } {
    let hoursUntilAutoRecovery = null;
    
    if (this.state.isAutoBlocked && this.state.autoBlockTimestamp) {
      const hoursElapsed = (Date.now() - this.state.autoBlockTimestamp) / (1000 * 60 * 60);
      hoursUntilAutoRecovery = Math.max(0, this.AUTO_RECOVERY_HOURS - hoursElapsed);
    }

    return {
      ...this.state,
      hoursUntilAutoRecovery,
      threshold: this.CONSECUTIVE_TIMEOUT_THRESHOLD
    };
  }

  /**
   * Send alert email when auto-block is triggered
   */
  private async sendAutoBlockAlert(): Promise<void> {
    try {
      await sendEmail({
        to: "dorian@keplo.com",
        subject: `[CRITICAL] Analysis System Auto-Blocked - ${this.state.consecutiveTimeouts} Consecutive Timeouts`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h1 style="color: #DC2626;">🚨 Analysis System Auto-Blocked</h1>
            
            <p>The analysis system has been automatically blocked due to consecutive timeout failures:</p>
            
            <div style="background-color: #FEF2F2; padding: 15px; border-radius: 6px; margin: 20px 0;">
              <h3>Alert Details:</h3>
              <ul>
                <li><strong>Consecutive Timeouts:</strong> ${this.state.consecutiveTimeouts}</li>
                <li><strong>Threshold:</strong> ${this.CONSECUTIVE_TIMEOUT_THRESHOLD}</li>
                <li><strong>Last Timeout Analysis:</strong> #${this.state.lastTimeoutAnalysisId}</li>
                <li><strong>Block Duration:</strong> ${this.AUTO_RECOVERY_HOURS} hours</li>
                <li><strong>Auto-Recovery Time:</strong> ${new Date(Date.now() + this.AUTO_RECOVERY_HOURS * 60 * 60 * 1000).toLocaleString()}</li>
              </ul>
            </div>
            
            <h3>Action Required:</h3>
            <ul>
              <li>Investigate the root cause of consecutive analysis timeouts</li>
              <li>Check N8N workflow performance and connectivity</li>
              <li>Monitor server resources and database performance</li>
              <li>Consider manually re-enabling if issue is resolved quickly</li>
            </ul>
            
            <p style="background-color: #FEF7CD; padding: 10px; border-radius: 4px;">
              <strong>Note:</strong> The system will automatically recover after ${this.AUTO_RECOVERY_HOURS} hours, 
              or you can manually re-enable it through the admin panel if the issue is resolved sooner.
            </p>
          </div>
        `
      });
    } catch (error) {
      console.error("Failed to send auto-block alert email:", error);
    }
  }

  /**
   * Send notification when auto-recovery occurs
   */
  private async sendAutoRecoveryAlert(): Promise<void> {
    try {
      await sendEmail({
        to: "dorian@keplo.com",
        subject: `[INFO] Analysis System Auto-Recovered`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h1 style="color: #16A34A;">✅ Analysis System Auto-Recovered</h1>
            
            <p>The analysis system has been automatically re-enabled after the ${this.AUTO_RECOVERY_HOURS}-hour timeout period.</p>
            
            <div style="background-color: #F0FDF4; padding: 15px; border-radius: 6px; margin: 20px 0;">
              <h3>Recovery Details:</h3>
              <ul>
                <li><strong>Recovery Time:</strong> ${new Date().toLocaleString()}</li>
                <li><strong>Block Duration:</strong> ${this.AUTO_RECOVERY_HOURS} hours</li>
                <li><strong>Status:</strong> Analysis creation re-enabled</li>
              </ul>
            </div>
            
            <p style="background-color: #FEF7CD; padding: 10px; border-radius: 4px;">
              <strong>Monitoring:</strong> The system will continue to monitor for consecutive timeouts. 
              Please investigate and resolve any underlying issues to prevent future auto-blocks.
            </p>
          </div>
        `
      });
    } catch (error) {
      console.error("Failed to send auto-recovery alert email:", error);
    }
  }
}