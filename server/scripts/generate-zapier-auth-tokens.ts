#!/usr/bin/env tsx
/**
 * Migration script to generate auth tokens for Zapier users
 * 
 * This script:
 * 1. Finds all users with IDs starting with 'zapier_' who don't have auth tokens
 * 2. Generates auth tokens in the format "zapier_" + nanoid
 * 3. Sets the auth_token_created_at timestamp
 * 
 * Usage: npx tsx server/scripts/generate-zapier-auth-tokens.ts
 */

import { db } from '../db';
import { users } from '@shared/schema';
import { eq, and, like, or, isNull, sql } from 'drizzle-orm';
import { nanoid } from 'nanoid';

async function generateZapierAuthTokens() {
  console.log('🔍 Checking for Zapier users without auth tokens...\n');

  try {
    // Find all Zapier users without auth tokens
    const zapierUsersWithoutTokens = await db
      .select({
        id: users.id,
        email: users.email,
        authToken: users.authToken,
        authTokenCreatedAt: users.authTokenCreatedAt
      })
      .from(users)
      .where(
        and(
          like(users.id, 'zapier_%'),
          or(
            isNull(users.authToken),
            eq(users.authToken, '')
          )
        )
      );

    if (zapierUsersWithoutTokens.length === 0) {
      console.log('✅ All Zapier users already have auth tokens. No action needed.');
      return;
    }

    console.log(`Found ${zapierUsersWithoutTokens.length} Zapier user(s) without auth tokens:\n`);
    zapierUsersWithoutTokens.forEach(user => {
      console.log(`  • ${user.id} (${user.email || 'no email'})`);
    });

    console.log('\n🔐 Generating auth tokens...\n');

    // Generate and update tokens for each user
    const updatePromises = zapierUsersWithoutTokens.map(async (user) => {
      const authToken = `zapier_${nanoid(32)}`;
      const authTokenCreatedAt = new Date();

      await db
        .update(users)
        .set({
          authToken,
          authTokenCreatedAt
        })
        .where(eq(users.id, user.id));

      return {
        id: user.id,
        email: user.email,
        authToken,
        authTokenCreatedAt
      };
    });

    const updatedUsers = await Promise.all(updatePromises);

    console.log('✨ Successfully generated auth tokens for:');
    updatedUsers.forEach(user => {
      console.log(`  • ${user.id}`);
      console.log(`    Token: ${user.authToken}`);
      console.log(`    Created: ${user.authTokenCreatedAt.toISOString()}\n`);
    });

    console.log(`\n🎉 Migration completed successfully! Updated ${updatedUsers.length} user(s).`);

    // Verify all Zapier users now have tokens
    const verificationCheck = await db
      .select({
        totalUsers: sql<number>`COUNT(*)`,
        usersWithTokens: sql<number>`COUNT(CASE WHEN auth_token IS NOT NULL AND auth_token != '' THEN 1 END)`
      })
      .from(users)
      .where(like(users.id, 'zapier_%'));

    const { totalUsers, usersWithTokens } = verificationCheck[0];
    console.log(`\n📊 Final Status: ${usersWithTokens}/${totalUsers} Zapier users have auth tokens.`);

  } catch (error) {
    console.error('❌ Error during migration:', error);
    process.exit(1);
  }

  process.exit(0);
}

// Run the migration
generateZapierAuthTokens();