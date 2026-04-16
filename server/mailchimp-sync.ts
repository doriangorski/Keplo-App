import { storage } from './storage';
import { addToMailchimpList, updateMailchimpSubscriber } from './services/mailchimp';

/**
 * Comprehensive Mailchimp User Sync System
 * Syncs all users and handles new signup integration
 */

export interface MailchimpSyncResult {
  totalUsers: number;
  successfulSyncs: number;
  failedSyncs: number;
  errors: string[];
}

/**
 * Sync all existing users to Mailchimp
 */
export async function syncAllUsersToMailchimp(): Promise<MailchimpSyncResult> {
  console.log('🔄 Starting comprehensive Mailchimp user sync...');
  
  const result: MailchimpSyncResult = {
    totalUsers: 0,
    successfulSyncs: 0,
    failedSyncs: 0,
    errors: []
  };

  try {
    // Get all users from database
    const allUsers = await storage.getAllUsers();
    result.totalUsers = allUsers.length;
    
    console.log(`📊 Found ${allUsers.length} users to sync to Mailchimp`);

    // Sync each user with appropriate tags
    for (const user of allUsers) {
      try {
        if (!user.email) {
          console.log(`⚠️ Skipping user ${user.id} - no email address`);
          continue;
        }

        // Determine user tags based on status
        const tags = ['Keplo User'];
        if (user.isAiClubMember) {
          tags.push('Conversion Club Member');
        }
        if (user.isAdmin) {
          tags.push('Admin');
        }
        if (user.tokens && user.tokens > 0) {
          tags.push('Active User');
        }

        // Add user to Mailchimp
        const success = await addToMailchimpList(
          user.email,
          user.firstName || undefined,
          user.lastName || undefined,
          tags
        );

        if (success) {
          result.successfulSyncs++;
          console.log(`✅ Synced user: ${user.email}`);
        } else {
          result.failedSyncs++;
          result.errors.push(`Failed to sync ${user.email}`);
        }

        // Add small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 100));

      } catch (error) {
        result.failedSyncs++;
        const errorMsg = `Error syncing ${user.email}: ${(error as Error).message}`;
        result.errors.push(errorMsg);
        console.error(`❌ ${errorMsg}`);
      }
    }

    console.log(`🎯 Mailchimp sync complete: ${result.successfulSyncs}/${result.totalUsers} users synced`);
    return result;

  } catch (error) {
    console.error('💥 Critical error in Mailchimp sync:', error);
    result.errors.push(`Critical sync error: ${(error as Error).message}`);
    return result;
  }
}

/**
 * Sync a single new user to Mailchimp (for new signups)
 */
export async function syncNewUserToMailchimp(
  email: string,
  firstName?: string,
  lastName?: string,
  isAiClubMember: boolean = false,
  isAdmin: boolean = false
): Promise<boolean> {
  try {
    console.log(`👤 Syncing new user to Mailchimp: ${email}`);

    // Determine user tags
    const tags = ['Keplo User', 'New Signup'];
    if (isAiClubMember) {
      tags.push('Conversion Club Member');
    }
    if (isAdmin) {
      tags.push('Admin');
    }

    const success = await addToMailchimpList(email, firstName, lastName, tags);
    
    if (success) {
      console.log(`✅ New user synced to Mailchimp: ${email}`);
    } else {
      console.error(`❌ Failed to sync new user to Mailchimp: ${email}`);
    }

    return success;
  } catch (error) {
    console.error(`💥 Error syncing new user ${email} to Mailchimp:`, error);
    return false;
  }
}

/**
 * Update existing Mailchimp subscriber with new status
 */
export async function updateUserInMailchimp(
  email: string,
  updates: {
    firstName?: string;
    lastName?: string;
    isAiClubMember?: boolean;
    isAdmin?: boolean;
    tokens?: number;
  }
): Promise<boolean> {
  try {
    console.log(`🔄 Updating Mailchimp subscriber: ${email}`);

    // Determine new tags based on updates
    const tags = ['Keplo User'];
    if (updates.isAiClubMember) {
      tags.push('Conversion Club Member');
    }
    if (updates.isAdmin) {
      tags.push('Admin');
    }
    if (updates.tokens && updates.tokens > 0) {
      tags.push('Active User');
    }

    const success = await updateMailchimpSubscriber(email, {
      firstName: updates.firstName,
      lastName: updates.lastName,
      tags: tags,
      status: 'subscribed'
    });

    if (success) {
      console.log(`✅ Updated Mailchimp subscriber: ${email}`);
    } else {
      console.error(`❌ Failed to update Mailchimp subscriber: ${email}`);
    }

    return success;
  } catch (error) {
    console.error(`💥 Error updating Mailchimp subscriber ${email}:`, error);
    return false;
  }
}

/**
 * Get sync statistics
 */
export async function getMailchimpSyncStats(): Promise<{
  totalUsers: number;
  estimatedSyncTime: string;
  lastSyncDate?: string;
}> {
  try {
    const allUsers = await storage.getAllUsers();
    const totalUsers = allUsers.length;
    
    // Estimate sync time (100ms per user + buffer)
    const estimatedSeconds = Math.ceil((totalUsers * 0.1) + 10);
    const estimatedMinutes = Math.ceil(estimatedSeconds / 60);
    const estimatedSyncTime = estimatedMinutes > 1 
      ? `${estimatedMinutes} minutes` 
      : `${estimatedSeconds} seconds`;

    return {
      totalUsers,
      estimatedSyncTime,
      lastSyncDate: undefined // Could be stored in database if needed
    };
  } catch (error) {
    console.error('Error getting sync stats:', error);
    return {
      totalUsers: 0,
      estimatedSyncTime: 'Unknown',
      lastSyncDate: undefined
    };
  }
}