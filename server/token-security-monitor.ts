import { db } from './db';
import { users, designBriefs, tokenPurchases, analyses } from '@shared/schema';
import { eq, and, gte, sql, desc } from 'drizzle-orm';

/**
 * Token Security Monitor
 * Detects and prevents token bypass attempts
 */
export class TokenSecurityMonitor {
  private static suspiciousActivityLog: Map<string, number> = new Map();
  private static rateLimitMap: Map<string, { count: number; resetTime: number }> = new Map();
  
  /**
   * Check if a user has suspicious token activity
   */
  static async checkSuspiciousActivity(userId: string): Promise<{
    isSuspicious: boolean;
    reasons: string[];
  }> {
    const reasons: string[] = [];
    
    try {
      // Get user's current token balance
      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.id, userId));
      
      if (!user) {
        reasons.push('User not found');
        return { isSuspicious: true, reasons };
      }
      
      // Check recent design brief creations
      const recentBriefs = await db
        .select()
        .from(designBriefs)
        .where(and(
          eq(designBriefs.userId, userId),
          gte(designBriefs.createdAt, new Date(Date.now() - 24 * 60 * 60 * 1000)) // Last 24 hours
        ))
        .orderBy(desc(designBriefs.createdAt));
      
      // Check recent analyses
      const recentAnalyses = await db
        .select()
        .from(analyses)
        .where(and(
          eq(analyses.userId, userId),
          gte(analyses.createdAt, new Date(Date.now() - 24 * 60 * 60 * 1000))
        ))
        .orderBy(desc(analyses.createdAt));
      
      // Calculate expected token usage
      const expectedBriefCost = recentBriefs.length * 10;
      const expectedAnalysisCost = recentAnalyses.length * 1;
      const totalExpectedCost = expectedBriefCost + expectedAnalysisCost;
      
      // Check recent token purchases
      const recentPurchases = await db
        .select()
        .from(tokenPurchases)
        .where(and(
          eq(tokenPurchases.userId, userId),
          eq(tokenPurchases.status, 'completed'),
          gte(tokenPurchases.createdAt, new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)) // Last 7 days
        ));
      
      const totalPurchasedTokens = recentPurchases.reduce((sum, p) => sum + p.tokens, 0);
      
      // Suspicious Pattern 1: Creating resources with insufficient token history
      if (totalExpectedCost > totalPurchasedTokens + 100 && !user.isAiClubMember) {
        reasons.push(`Used ${totalExpectedCost} tokens but only purchased ${totalPurchasedTokens} in last 7 days`);
      }
      
      // Suspicious Pattern 2: Negative or very low token balance with recent activity
      if (user.tokens < 0) {
        reasons.push(`Negative token balance: ${user.tokens}`);
      }
      
      // Suspicious Pattern 3: Multiple briefs created in short time
      if (recentBriefs.length > 5) {
        reasons.push(`Created ${recentBriefs.length} briefs in 24 hours`);
      }
      
      // Suspicious Pattern 4: Brief creation rate spike
      const briefsLastHour = recentBriefs.filter(
        b => b.createdAt && new Date(b.createdAt).getTime() > Date.now() - 60 * 60 * 1000
      ).length;
      
      if (briefsLastHour > 3) {
        reasons.push(`Created ${briefsLastHour} briefs in last hour`);
      }
      
      // Log suspicious activity
      if (reasons.length > 0) {
        const count = this.suspiciousActivityLog.get(userId) || 0;
        this.suspiciousActivityLog.set(userId, count + 1);
        
        console.error(`🚨 SUSPICIOUS TOKEN ACTIVITY DETECTED:`);
        console.error(`   User: ${user.email} (${userId})`);
        console.error(`   Current Tokens: ${user.tokens}`);
        console.error(`   Reasons: ${reasons.join('; ')}`);
        console.error(`   Detection Count: ${count + 1}`);
      }
      
      return {
        isSuspicious: reasons.length > 0,
        reasons
      };
    } catch (error) {
      console.error('Error checking suspicious activity:', error);
      return { isSuspicious: false, reasons: [] };
    }
  }
  
  /**
   * Validate token deduction before resource creation
   */
  static async validateTokenDeduction(
    userId: string,
    requiredTokens: number,
    resourceType: 'brief' | 'analysis'
  ): Promise<{
    isValid: boolean;
    currentBalance: number;
    message?: string;
  }> {
    try {
      // Get user's current balance
      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.id, userId));
      
      if (!user) {
        console.error(`❌ TOKEN VALIDATION FAILED: User ${userId} not found`);
        return {
          isValid: false,
          currentBalance: 0,
          message: 'User not found'
        };
      }
      
      const currentBalance = user.tokens || 0;
      
      // Check if user has sufficient tokens
      if (currentBalance < requiredTokens) {
        console.error(`❌ TOKEN VALIDATION FAILED: Insufficient tokens`);
        console.error(`   User: ${user.email} (${userId})`);
        console.error(`   Required: ${requiredTokens} tokens`);
        console.error(`   Current Balance: ${currentBalance} tokens`);
        console.error(`   Resource Type: ${resourceType}`);
        
        return {
          isValid: false,
          currentBalance,
          message: `Insufficient tokens. Required: ${requiredTokens}, Current: ${currentBalance}`
        };
      }
      
      // Check for suspicious activity
      const { isSuspicious, reasons } = await this.checkSuspiciousActivity(userId);
      if (isSuspicious) {
        console.warn(`⚠️ TOKEN VALIDATION WARNING: Suspicious activity detected`);
        console.warn(`   User: ${user.email} (${userId})`);
        console.warn(`   Reasons: ${reasons.join('; ')}`);
        // Don't block, just log for now
      }
      
      console.log(`✅ TOKEN VALIDATION PASSED:`);
      console.log(`   User: ${user.email} (${userId})`);
      console.log(`   Resource Type: ${resourceType}`);
      console.log(`   Required: ${requiredTokens} tokens`);
      console.log(`   Current Balance: ${currentBalance} tokens`);
      console.log(`   New Balance Will Be: ${currentBalance - requiredTokens} tokens`);
      
      return {
        isValid: true,
        currentBalance
      };
    } catch (error) {
      console.error('Error validating token deduction:', error);
      return {
        isValid: false,
        currentBalance: 0,
        message: 'Validation error'
      };
    }
  }
  
  /**
   * Audit log for token transactions
   */
  static async logTokenTransaction(
    userId: string,
    tokenChange: number,
    reason: string,
    metadata?: any
  ): Promise<void> {
    try {
      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.id, userId));
      
      if (!user) return;
      
      console.log(`💰 TOKEN TRANSACTION LOG:`);
      console.log(`   User: ${user.email} (${userId})`);
      console.log(`   Change: ${tokenChange > 0 ? '+' : ''}${tokenChange} tokens`);
      console.log(`   New Balance: ${user.tokens} tokens`);
      console.log(`   Reason: ${reason}`);
      if (metadata) {
        console.log(`   Metadata: ${JSON.stringify(metadata)}`);
      }
      console.log(`   Timestamp: ${new Date().toISOString()}`);
      
      // Store in activity log (could be a separate table in future)
      // For now, just log to console for monitoring
    } catch (error) {
      console.error('Error logging token transaction:', error);
    }
  }
  
  /**
   * Daily audit report
   */
  static async generateDailyAudit(): Promise<{
    suspiciousUsers: any[];
    anomalies: string[];
  }> {
    const suspiciousUsers: any[] = [];
    const anomalies: string[] = [];
    
    try {
      // Get all users with recent activity
      const activeUsers = await db
        .select({
          user: users,
          briefCount: sql<number>`(
            SELECT COUNT(*) FROM ${designBriefs} 
            WHERE user_id = ${users.id} 
            AND created_at >= NOW() - INTERVAL '24 hours'
          )`,
          analysisCount: sql<number>`(
            SELECT COUNT(*) FROM ${analyses} 
            WHERE user_id = ${users.id} 
            AND created_at >= NOW() - INTERVAL '24 hours'
          )`
        })
        .from(users)
        .where(sql`
          EXISTS (
            SELECT 1 FROM ${designBriefs} 
            WHERE user_id = ${users.id} 
            AND created_at >= NOW() - INTERVAL '24 hours'
          ) OR EXISTS (
            SELECT 1 FROM ${analyses} 
            WHERE user_id = ${users.id} 
            AND created_at >= NOW() - INTERVAL '24 hours'
          )
        `);
      
      for (const record of activeUsers) {
        const expectedCost = (record.briefCount * 10) + (record.analysisCount * 1);
        const user = record.user;
        
        // Check for anomalies
        if (user.tokens < 0) {
          anomalies.push(`User ${user.email} has negative balance: ${user.tokens}`);
          suspiciousUsers.push({
            email: user.email,
            tokens: user.tokens,
            briefsToday: record.briefCount,
            analysesToDay: record.analysisCount,
            issue: 'Negative balance'
          });
        }
        
        if (expectedCost > 100 && !user.isAiClubMember) {
          anomalies.push(`User ${user.email} used ${expectedCost} tokens in 24h (unusual for non-Conversion Club)`);
          suspiciousUsers.push({
            email: user.email,
            tokens: user.tokens,
            briefsToday: record.briefCount,
            analysesToDay: record.analysisCount,
            issue: 'High usage'
          });
        }
      }
      
      if (anomalies.length > 0) {
        console.log(`📊 DAILY TOKEN AUDIT REPORT - ${new Date().toISOString()}`);
        console.log(`   Found ${anomalies.length} anomalies`);
        anomalies.forEach(a => console.log(`   - ${a}`));
      }
      
      return { suspiciousUsers, anomalies };
    } catch (error) {
      console.error('Error generating daily audit:', error);
      return { suspiciousUsers: [], anomalies: [] };
    }
  }
  
  /**
   * Check for recent suspicious activity (for hourly checks)
   */
  static async checkRecentSuspiciousActivity(): Promise<string[]> {
    const logs: string[] = [];
    
    // Check rate limit violations
    const now = Date.now();
    for (const [userId, data] of this.rateLimitMap.entries()) {
      if (data.count > 5 && data.resetTime > now) {
        logs.push(`User ${userId} hit rate limit: ${data.count} attempts`);
      }
    }
    
    // Check suspicious activity log
    for (const [userId, count] of this.suspiciousActivityLog.entries()) {
      if (count > 3) {
        logs.push(`User ${userId} has ${count} suspicious activity detections`);
      }
    }
    
    return logs;
  }
  
  /**
   * Check rate limit for resource creation
   * DISABLED - Always allows requests to prevent 429 errors during normal usage
   */
  static checkRateLimit(userId: string, resourceType: 'brief' | 'analysis'): {
    allowed: boolean;
    message?: string;
  } {
    // Rate limiting disabled - always allow requests
    // Previous limits were too restrictive (3 briefs/hour, 10 analyses/5min)
    // and were causing 429 errors during normal usage
    return { allowed: true };
  }
}

export default TokenSecurityMonitor;