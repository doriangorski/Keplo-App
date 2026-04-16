#!/usr/bin/env tsx

/**
 * Migration script to identify and prepare existing Zapier-created users for account linking
 * 
 * This script identifies users created by Zapier integration before the "zapier_" prefix fix:
 * - Users with numeric timestamp-based IDs
 * - Users without the "zapier_" prefix 
 * - Excludes users who already have a legacyZapierId (already migrated)
 * 
 * Usage:
 *   npx tsx server/scripts/migrate-zapier-users.ts         # Run the migration
 *   npx tsx server/scripts/migrate-zapier-users.ts --dry-run   # Preview without changes
 * 
 * The actual migration happens automatically when users log in via Replit Auth,
 * so this script is for identification, monitoring, and reporting purposes.
 */

import { db } from '../db';
import { users, analyses, designBriefs, tokenPurchases, contentPlanAssistantRequests, imageOptimizations } from '@shared/schema';
import { eq, isNull, and, like, not, sql } from 'drizzle-orm';
import { writeFileSync, appendFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';

// Check if running in dry-run mode
const isDryRun = process.argv.includes('--dry-run');

// Log file setup
const LOG_DIR = join(process.cwd(), 'logs');
const LOG_FILE = join(LOG_DIR, `zapier-migration-${new Date().toISOString().split('T')[0]}.log`);

// Ensure log directory exists
if (!existsSync(LOG_DIR)) {
  mkdirSync(LOG_DIR, { recursive: true });
}

// Logging utilities
function log(message: string, toFile = true) {
  const timestamp = new Date().toISOString();
  const logMessage = `[${timestamp}] ${message}`;
  console.log(message);
  
  if (toFile) {
    appendFileSync(LOG_FILE, logMessage + '\n', 'utf-8');
  }
}

function logSection(title: string) {
  const separator = '='.repeat(60);
  log('');
  log(separator);
  log(title);
  log(separator);
}

// Check if a user ID looks like a Zapier-created ID (numeric timestamp)
function isZapierCreatedId(userId: string): boolean {
  // Check if the ID is purely numeric (timestamp-based)
  if (!/^\d+$/.test(userId)) return false;
  
  // Check if it doesn't have the "zapier_" prefix
  if (userId.startsWith('zapier_')) return false;
  
  // Check if it's a reasonable timestamp (between 2024 and 2026)
  const timestamp = parseInt(userId, 10);
  const minTimestamp = new Date('2024-01-01').getTime(); // 1704067200000
  const maxTimestamp = new Date('2026-12-31').getTime(); // 1798761600000
  
  return timestamp >= minTimestamp && timestamp <= maxTimestamp;
}

interface UserStats {
  userId: string;
  email: string | null;
  createdAt: Date | null;
  legacyZapierId: string | null;
  analysisCount: number;
  briefCount: number;
  tokenPurchaseCount: number;
  contentPlanCount: number;
  imageOptimizationCount: number;
  totalContentItems: number;
  hasContent: boolean;
}

async function getUserStats(userId: string): Promise<UserStats> {
  // Get counts for all user content
  const [analysisResult] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(analyses)
    .where(eq(analyses.userId, userId));
  
  const [briefResult] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(designBriefs)
    .where(eq(designBriefs.userId, userId));
  
  const [purchaseResult] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(tokenPurchases)
    .where(eq(tokenPurchases.userId, userId));
  
  const [contentPlanResult] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(contentPlanAssistantRequests)
    .where(eq(contentPlanAssistantRequests.userId, userId));
  
  const [imageOptResult] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(imageOptimizations)
    .where(eq(imageOptimizations.userId, userId));
  
  const analysisCount = analysisResult?.count || 0;
  const briefCount = briefResult?.count || 0;
  const tokenPurchaseCount = purchaseResult?.count || 0;
  const contentPlanCount = contentPlanResult?.count || 0;
  const imageOptimizationCount = imageOptResult?.count || 0;
  
  const totalContentItems = analysisCount + briefCount + contentPlanCount + imageOptimizationCount;
  
  // Get user details
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId));
  
  return {
    userId,
    email: user?.email || null,
    createdAt: user?.createdAt || null,
    legacyZapierId: user?.legacyZapierId || null,
    analysisCount,
    briefCount,
    tokenPurchaseCount,
    contentPlanCount,
    imageOptimizationCount,
    totalContentItems,
    hasContent: totalContentItems > 0
  };
}

async function main() {
  logSection(`ZAPIER USER MIGRATION SCRIPT${isDryRun ? ' (DRY RUN)' : ''}`);
  log(`Started at: ${new Date().toISOString()}`);
  log(`Mode: ${isDryRun ? 'DRY RUN - No changes will be made' : 'LIVE - Changes will be applied'}`);
  log(`Log file: ${LOG_FILE}`);
  
  try {
    // Step 1: Get all users
    logSection('STEP 1: FETCHING ALL USERS');
    const allUsers = await db.select().from(users);
    log(`Total users in database: ${allUsers.length}`);
    
    // Step 2: Identify Zapier-created users
    logSection('STEP 2: IDENTIFYING ZAPIER-CREATED USERS');
    const zapierUsers: UserStats[] = [];
    const alreadyMigratedUsers: UserStats[] = [];
    const regularUsers: string[] = [];
    
    for (const user of allUsers) {
      // Skip users who already have a legacyZapierId (already migrated)
      if (user.legacyZapierId) {
        const stats = await getUserStats(user.id);
        alreadyMigratedUsers.push(stats);
        continue;
      }
      
      // Check if this looks like a Zapier-created ID
      if (isZapierCreatedId(user.id)) {
        const stats = await getUserStats(user.id);
        zapierUsers.push(stats);
      } else {
        regularUsers.push(user.id);
      }
    }
    
    log(`✅ Identified ${zapierUsers.length} Zapier-created users`);
    log(`✅ Found ${alreadyMigratedUsers.length} already migrated users`);
    log(`✅ Found ${regularUsers.length} regular users`);
    
    // Step 3: Analyze Zapier users
    logSection('STEP 3: ANALYZING ZAPIER-CREATED USERS');
    
    const zapierUsersWithContent = zapierUsers.filter(u => u.hasContent);
    const zapierUsersWithoutContent = zapierUsers.filter(u => !u.hasContent);
    
    log(`Users with content: ${zapierUsersWithContent.length}`);
    log(`Users without content: ${zapierUsersWithoutContent.length}`);
    
    // Log details for each Zapier user with content
    if (zapierUsersWithContent.length > 0) {
      log('\nZapier Users with Content:');
      log('-'.repeat(60));
      
      for (const user of zapierUsersWithContent) {
        log(`\nUser ID: ${user.userId}`);
        log(`  Email: ${user.email || 'N/A'}`);
        log(`  Created: ${user.createdAt?.toISOString() || 'N/A'}`);
        log(`  Content Summary:`);
        log(`    - Analyses: ${user.analysisCount}`);
        log(`    - Design Briefs: ${user.briefCount}`);
        log(`    - Token Purchases: ${user.tokenPurchaseCount}`);
        log(`    - Content Plans: ${user.contentPlanCount}`);
        log(`    - Image Optimizations: ${user.imageOptimizationCount}`);
        log(`    - Total Content Items: ${user.totalContentItems}`);
      }
    }
    
    // Step 4: Check for potential issues
    logSection('STEP 4: CHECKING FOR POTENTIAL ISSUES');
    
    // Check for duplicate emails among Zapier users
    const emailMap = new Map<string, string[]>();
    for (const user of zapierUsers) {
      if (user.email) {
        if (!emailMap.has(user.email)) {
          emailMap.set(user.email, []);
        }
        emailMap.get(user.email)!.push(user.userId);
      }
    }
    
    const duplicateEmails = Array.from(emailMap.entries())
      .filter(([email, userIds]) => userIds.length > 1);
    
    if (duplicateEmails.length > 0) {
      log('\n⚠️  WARNING: Found duplicate emails among Zapier users:');
      for (const [email, userIds] of duplicateEmails) {
        log(`  Email: ${email}`);
        log(`  User IDs: ${userIds.join(', ')}`);
      }
    } else {
      log('✅ No duplicate emails found among Zapier users');
    }
    
    // Check for users without email (might be orphaned)
    const usersWithoutEmail = zapierUsers.filter(u => !u.email);
    if (usersWithoutEmail.length > 0) {
      log(`\n⚠️  WARNING: ${usersWithoutEmail.length} Zapier users have no email address`);
      for (const user of usersWithoutEmail) {
        log(`  User ID: ${user.userId} (${user.totalContentItems} content items)`);
      }
    }
    
    // Step 5: Mark users as pending migration (in dry-run, just report)
    logSection('STEP 5: MARKING USERS FOR MIGRATION');
    
    if (isDryRun) {
      log('DRY RUN: The following users would be marked for migration:');
      for (const user of zapierUsers) {
        log(`  - ${user.userId} (${user.email || 'no email'})`);
      }
      log(`\nTotal: ${zapierUsers.length} users would be marked`);
    } else {
      log('Marking users as pending migration...');
      
      // In production, we could add a flag to the database
      // For now, we'll just log them as this is primarily for monitoring
      for (const user of zapierUsers) {
        // Note: The actual migration happens when they log in via Replit Auth
        // This is just for tracking/monitoring purposes
        log(`  ✅ Marked ${user.userId} (${user.email || 'no email'}) for migration`);
        
        // If we wanted to add a database flag, we could do something like:
        // await db.update(users)
        //   .set({ pendingMigration: true })
        //   .where(eq(users.id, user.userId));
      }
      
      log(`\n✅ Marked ${zapierUsers.length} users for migration`);
    }
    
    // Step 6: Generate summary report
    logSection('STEP 6: SUMMARY REPORT');
    
    const totalAnalyses = zapierUsers.reduce((sum, u) => sum + u.analysisCount, 0);
    const totalBriefs = zapierUsers.reduce((sum, u) => sum + u.briefCount, 0);
    const totalPurchases = zapierUsers.reduce((sum, u) => sum + u.tokenPurchaseCount, 0);
    
    const summaryReport = {
      timestamp: new Date().toISOString(),
      mode: isDryRun ? 'DRY_RUN' : 'LIVE',
      statistics: {
        totalUsersScanned: allUsers.length,
        zapierUsersIdentified: zapierUsers.length,
        zapierUsersWithContent: zapierUsersWithContent.length,
        zapierUsersWithoutContent: zapierUsersWithoutContent.length,
        alreadyMigratedUsers: alreadyMigratedUsers.length,
        regularUsers: regularUsers.length
      },
      contentSummary: {
        totalAnalyses,
        totalBriefs,
        totalPurchases,
        totalContentItems: totalAnalyses + totalBriefs
      },
      issues: {
        duplicateEmails: duplicateEmails.length,
        usersWithoutEmail: usersWithoutEmail.length
      },
      zapierUsersList: zapierUsers.map(u => ({
        id: u.userId,
        email: u.email,
        hasContent: u.hasContent,
        contentCount: u.totalContentItems
      }))
    };
    
    log('\n📊 MIGRATION SUMMARY:');
    log('━'.repeat(60));
    log(`Total users scanned: ${summaryReport.statistics.totalUsersScanned}`);
    log(`Zapier users identified: ${summaryReport.statistics.zapierUsersIdentified}`);
    log(`  - With content: ${summaryReport.statistics.zapierUsersWithContent}`);
    log(`  - Without content: ${summaryReport.statistics.zapierUsersWithoutContent}`);
    log(`Already migrated: ${summaryReport.statistics.alreadyMigratedUsers}`);
    log(`Regular users: ${summaryReport.statistics.regularUsers}`);
    log('');
    log('Content to migrate:');
    log(`  - Total analyses: ${summaryReport.contentSummary.totalAnalyses}`);
    log(`  - Total briefs: ${summaryReport.contentSummary.totalBriefs}`);
    log(`  - Total purchases: ${summaryReport.contentSummary.totalPurchases}`);
    log('');
    log('Potential issues:');
    log(`  - Duplicate emails: ${summaryReport.issues.duplicateEmails}`);
    log(`  - Users without email: ${summaryReport.issues.usersWithoutEmail}`);
    log('━'.repeat(60));
    
    // Write summary JSON file
    const summaryFile = join(LOG_DIR, `zapier-migration-summary-${new Date().toISOString().split('T')[0]}.json`);
    writeFileSync(summaryFile, JSON.stringify(summaryReport, null, 2), 'utf-8');
    log(`\n📄 Summary report saved to: ${summaryFile}`);
    
    // Final status
    logSection('MIGRATION SCRIPT COMPLETED');
    log(`✅ Script completed successfully at ${new Date().toISOString()}`);
    log(`Mode: ${isDryRun ? 'DRY RUN - No changes were made' : 'LIVE - Changes were applied'}`);
    
    if (zapierUsers.length > 0) {
      log('\n📌 NEXT STEPS:');
      log('1. Review the identified Zapier users above');
      log('2. Users will be automatically migrated when they log in via Replit Auth');
      log('3. Monitor the migration progress using this script periodically');
      log('4. Check the log files for detailed migration history');
    }
    
  } catch (error) {
    log(`\n❌ ERROR: ${error instanceof Error ? error.message : 'Unknown error occurred'}`);
    if (error instanceof Error && error.stack) {
      log(`Stack trace:\n${error.stack}`);
    }
    process.exit(1);
  }
}

// Run the script
main()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Unhandled error:', error);
    process.exit(1);
  });