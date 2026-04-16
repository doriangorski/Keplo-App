/**
 * Data Export Script for Migration to Production Database
 * 
 * This script exports all data from the development database into SQL INSERT statements
 * that can be run on the production database.
 * 
 * Usage: npx tsx scripts/export-data-to-production.ts
 * Output: Creates a file at scripts/production-data-export.sql
 */

import { db } from '../server/db';
import { 
  users, analyses, analysisTypeData, tokenPurchases, feedbackMessages,
  emailVerifications, errorReports, designBriefs, briefElements,
  creativeDirectionHistory, briefFeedback, contentPlanAssistantRequests,
  contentRevisions, commentAuthors, briefComments, reviews, teamMembers,
  videoStoryboards, videoScenes, imageGenerationPrompts, imageBillingTransactions,
  imageOptimizations, optimizationIterations, stripeErrors, adminAnnouncements,
  userActivities, systemSettings, featureRequests, sharedProductAnalyses,
  imageSubscriptions, imageProjects, projectAssets, chatConversations,
  chatMessages, chatEdits, onboardingProgress, brandAssets, subscriberProducts,
  designers, projectAssignments, projectDeliverables, revisionRequests,
  keploPolls, keploPollSerpProducts, keploPollVotes, keploPollInvites,
  aiAssistantConversations, aiAssistantMessages, forumPosts, forumComments,
  forumPostVotes, forumCommentVotes, adminAuditLogs
} from '../shared/schema';
import * as fs from 'fs';

// Helper to escape SQL strings
function escapeSql(value: any): string {
  if (value === null || value === undefined) {
    return 'NULL';
  }
  if (typeof value === 'boolean') {
    return value ? 'TRUE' : 'FALSE';
  }
  if (typeof value === 'number') {
    return String(value);
  }
  if (value instanceof Date) {
    return `'${value.toISOString()}'`;
  }
  if (typeof value === 'object') {
    // JSON fields
    return `'${JSON.stringify(value).replace(/'/g, "''")}'::jsonb`;
  }
  // String - escape single quotes
  return `'${String(value).replace(/'/g, "''")}'`;
}

// Generate INSERT statement for a row
function generateInsert(tableName: string, row: Record<string, any>, columns: string[]): string {
  const values = columns.map(col => escapeSql(row[col]));
  return `INSERT INTO ${tableName} (${columns.map(c => `"${c}"`).join(', ')}) VALUES (${values.join(', ')}) ON CONFLICT DO NOTHING;`;
}

async function exportTable(tableName: string, tableRef: any, columns: string[]): Promise<string[]> {
  try {
    const rows = await db.select().from(tableRef);
    console.log(`  📦 ${tableName}: ${rows.length} rows`);
    return rows.map(row => generateInsert(tableName, row, columns));
  } catch (error) {
    console.error(`  ❌ Error exporting ${tableName}:`, error);
    return [`-- Error exporting ${tableName}: ${error}`];
  }
}

async function main() {
  console.log('🚀 Starting data export for production migration...\n');
  
  const sqlStatements: string[] = [];
  
  // Header
  sqlStatements.push('-- Keplo Production Database Export');
  sqlStatements.push(`-- Generated: ${new Date().toISOString()}`);
  sqlStatements.push('-- IMPORTANT: Run this SQL in the Production database via Replit Database pane');
  sqlStatements.push('');
  sqlStatements.push('-- Disable foreign key checks temporarily for import');
  sqlStatements.push('SET session_replication_role = replica;');
  sqlStatements.push('');

  // Export each table in dependency order (tables with no foreign keys first)
  console.log('📊 Exporting tables...\n');

  // Users (no dependencies)
  sqlStatements.push('-- Users');
  const userInserts = await exportTable('users', users, [
    'id', 'email', 'first_name', 'last_name', 'profile_image_url', 'is_admin',
    'is_ai_club_member', 'ai_club_verified', 'ai_club_joined_at', 'special_user',
    'tokens', 'monthly_credits_allocated_at', 'stripe_customer_id', 'stripe_subscription_id',
    'email_notifications', 'has_image_subscription', 'image_onboarding_completed',
    'is_zapier_user', 'legacy_zapier_id', 'auth_token', 'auth_token_created_at',
    'created_at', 'updated_at'
  ]);
  sqlStatements.push(...userInserts);
  sqlStatements.push('');

  // Analyses (depends on users)
  sqlStatements.push('-- Analyses');
  const analysisInserts = await exportTable('analyses', analyses, [
    'id', 'user_id', 'asin', 'marketplace', 'status', 'results', 'error_message',
    'n8n_id', 'webhook_id', 'n8n_execution_id', 'data_source', 'processing_started_at',
    'completed_at', 'product_title', 'product_image_url', 'share_id', 'is_shared',
    'retry_count', 'demographics_image', 'competitors', 'created_at', 'updated_at'
  ]);
  sqlStatements.push(...analysisInserts);
  sqlStatements.push('');

  // Analysis Type Data
  sqlStatements.push('-- Analysis Type Data');
  const analysisTypeInserts = await exportTable('analysis_type_data', analysisTypeData, [
    'id', 'analysis_id', 'analysis_type', 'data', 'received_at'
  ]);
  sqlStatements.push(...analysisTypeInserts);
  sqlStatements.push('');

  // Token Purchases
  sqlStatements.push('-- Token Purchases');
  const tokenInserts = await exportTable('token_purchases', tokenPurchases, [
    'id', 'user_id', 'stripe_payment_intent_id', 'stripe_session_id',
    'tokens_added', 'amount', 'status', 'created_at'
  ]);
  sqlStatements.push(...tokenInserts);
  sqlStatements.push('');

  // Design Briefs
  sqlStatements.push('-- Design Briefs');
  const briefInserts = await exportTable('design_briefs', designBriefs, [
    'id', 'user_id', 'analysis_id', 'title', 'summary', 'product_title',
    'product_image_url', 'custom_product_image_url', 'asin', 'marketplace',
    'share_id', 'is_shared', 'total_images_generated', 'image_batches_purchased',
    'custom_images', 'wild_card_usage_count', 'created_at', 'updated_at'
  ]);
  sqlStatements.push(...briefInserts);
  sqlStatements.push('');

  // Brief Elements
  sqlStatements.push('-- Brief Elements');
  const elementsInserts = await exportTable('brief_elements', briefElements, [
    'id', 'brief_id', 'element_type', 'element_index', 'title', 'description',
    'uploaded_image_url', 'generated_images', 'image_data', 'ai_image_direction',
    'ai_image_prompt', 'text_overlay', 'created_at', 'updated_at'
  ]);
  sqlStatements.push(...elementsInserts);
  sqlStatements.push('');

  // Creative Direction History
  sqlStatements.push('-- Creative Direction History');
  const historyInserts = await exportTable('creative_direction_history', creativeDirectionHistory, [
    'id', 'element_id', 'direction', 'source', 'user_id', 'created_at'
  ]);
  sqlStatements.push(...historyInserts);
  sqlStatements.push('');

  // Brief Feedback
  sqlStatements.push('-- Brief Feedback');
  const feedbackInserts = await exportTable('brief_feedback', briefFeedback, [
    'id', 'brief_id', 'user_id', 'feedback', 'created_at'
  ]);
  sqlStatements.push(...feedbackInserts);
  sqlStatements.push('');

  // Content Plan Assistant Requests
  sqlStatements.push('-- Content Plan Assistant Requests');
  const assistantInserts = await exportTable('content_plan_assistant_requests', contentPlanAssistantRequests, [
    'id', 'analysis_id', 'section', 'question', 'response', 'user_id',
    'n8n_execution_id', 'status', 'created_at', 'updated_at'
  ]);
  sqlStatements.push(...assistantInserts);
  sqlStatements.push('');

  // Content Revisions
  sqlStatements.push('-- Content Revisions');
  const revisionInserts = await exportTable('content_revisions', contentRevisions, [
    'id', 'brief_id', 'element_id', 'revision_type', 'original_content',
    'revised_content', 'user_feedback', 'status', 'n8n_execution_id',
    'created_at', 'updated_at'
  ]);
  sqlStatements.push(...revisionInserts);
  sqlStatements.push('');

  // Comment Authors
  sqlStatements.push('-- Comment Authors');
  const authorInserts = await exportTable('comment_authors', commentAuthors, [
    'id', 'name', 'email', 'created_at'
  ]);
  sqlStatements.push(...authorInserts);
  sqlStatements.push('');

  // Brief Comments
  sqlStatements.push('-- Brief Comments');
  const commentInserts = await exportTable('brief_comments', briefComments, [
    'id', 'brief_id', 'element_id', 'author_id', 'content', 'is_owner_comment',
    'position_x', 'position_y', 'image_index', 'created_at', 'updated_at'
  ]);
  sqlStatements.push(...commentInserts);
  sqlStatements.push('');

  // Reviews
  sqlStatements.push('-- Reviews');
  const reviewInserts = await exportTable('reviews', reviews, [
    'id', 'analysis_id', 'reviewer_name', 'review_text', 'rating',
    'review_date', 'sentiment', 'themes', 'created_at'
  ]);
  sqlStatements.push(...reviewInserts);
  sqlStatements.push('');

  // Team Members
  sqlStatements.push('-- Team Members');
  const teamInserts = await exportTable('team_members', teamMembers, [
    'id', 'owner_user_id', 'member_email', 'invited_at', 'joined_at',
    'status', 'member_user_id'
  ]);
  sqlStatements.push(...teamInserts);
  sqlStatements.push('');

  // Video Storyboards
  sqlStatements.push('-- Video Storyboards');
  const storyboardInserts = await exportTable('video_storyboards', videoStoryboards, [
    'id', 'user_id', 'analysis_id', 'design_brief_id', 'title', 'description',
    'status', 'video_url', 'thumbnail_url', 'n8n_execution_id', 'duration',
    'aspect_ratio', 'custom_images', 'error_message', 'created_at', 'updated_at'
  ]);
  sqlStatements.push(...storyboardInserts);
  sqlStatements.push('');

  // Video Scenes
  sqlStatements.push('-- Video Scenes');
  const sceneInserts = await exportTable('video_scenes', videoScenes, [
    'id', 'storyboard_id', 'scene_number', 'title', 'description', 'image_url',
    'custom_image_url', 'duration', 'transition', 'text_overlay', 'audio_script',
    'ai_image_prompt', 'generation_status', 'error_message', 'created_at', 'updated_at'
  ]);
  sqlStatements.push(...sceneInserts);
  sqlStatements.push('');

  // Image Generation Prompts
  sqlStatements.push('-- Image Generation Prompts');
  const promptInserts = await exportTable('image_generation_prompts', imageGenerationPrompts, [
    'id', 'name', 'prompt_type', 'template', 'is_active', 'created_at', 'updated_at'
  ]);
  sqlStatements.push(...promptInserts);
  sqlStatements.push('');

  // Image Billing Transactions
  sqlStatements.push('-- Image Billing Transactions');
  const billingInserts = await exportTable('image_billing_transactions', imageBillingTransactions, [
    'id', 'user_id', 'brief_id', 'element_id', 'transaction_type', 'credits_used',
    'image_count', 'description', 'created_at'
  ]);
  sqlStatements.push(...billingInserts);
  sqlStatements.push('');

  // Image Optimizations
  sqlStatements.push('-- Image Optimizations');
  const optimizationInserts = await exportTable('image_optimizations', imageOptimizations, [
    'id', 'user_id', 'brief_id', 'element_id', 'element_type', 'original_image_url',
    'current_image_url', 'status', 'total_iterations', 'credits_used', 'created_at', 'updated_at'
  ]);
  sqlStatements.push(...optimizationInserts);
  sqlStatements.push('');

  // Optimization Iterations
  sqlStatements.push('-- Optimization Iterations');
  const iterationInserts = await exportTable('optimization_iterations', optimizationIterations, [
    'id', 'optimization_id', 'iteration_number', 'feedback', 'result_image_url',
    'prompt_used', 'created_at'
  ]);
  sqlStatements.push(...iterationInserts);
  sqlStatements.push('');

  // Stripe Errors
  sqlStatements.push('-- Stripe Errors');
  const stripeInserts = await exportTable('stripe_errors', stripeErrors, [
    'id', 'user_id', 'error_type', 'error_message', 'error_code', 'stripe_event_id',
    'stripe_payment_intent_id', 'amount', 'tokens', 'raw_error', 'resolved',
    'resolved_at', 'resolution_notes', 'created_at'
  ]);
  sqlStatements.push(...stripeInserts);
  sqlStatements.push('');

  // Admin Announcements
  sqlStatements.push('-- Admin Announcements');
  const announcementInserts = await exportTable('admin_announcements', adminAnnouncements, [
    'id', 'title', 'message', 'type', 'is_active', 'show_on_landing',
    'created_by_user_id', 'created_at', 'updated_at'
  ]);
  sqlStatements.push(...announcementInserts);
  sqlStatements.push('');

  // User Activities
  sqlStatements.push('-- User Activities');
  const activityInserts = await exportTable('user_activities', userActivities, [
    'id', 'user_id', 'activity_type', 'entity_id', 'entity_type', 'metadata', 'created_at'
  ]);
  sqlStatements.push(...activityInserts);
  sqlStatements.push('');

  // System Settings
  sqlStatements.push('-- System Settings');
  const settingsInserts = await exportTable('system_settings', systemSettings, [
    'id', 'key', 'value', 'description', 'category', 'updated_by_user_id', 'created_at', 'updated_at'
  ]);
  sqlStatements.push(...settingsInserts);
  sqlStatements.push('');

  // Feature Requests
  sqlStatements.push('-- Feature Requests');
  const featureInserts = await exportTable('feature_requests', featureRequests, [
    'id', 'user_id', 'title', 'description', 'category', 'priority', 'status',
    'votes', 'admin_notes', 'implemented_at', 'created_at', 'updated_at'
  ]);
  sqlStatements.push(...featureInserts);
  sqlStatements.push('');

  // Shared Product Analyses
  sqlStatements.push('-- Shared Product Analyses');
  const sharedInserts = await exportTable('shared_product_analyses', sharedProductAnalyses, [
    'id', 'analysis_id', 'share_token', 'expires_at', 'created_at'
  ]);
  sqlStatements.push(...sharedInserts);
  sqlStatements.push('');

  // Image Subscriptions
  sqlStatements.push('-- Image Subscriptions');
  const subInserts = await exportTable('image_subscriptions', imageSubscriptions, [
    'id', 'user_id', 'stripe_subscription_id', 'status', 'started_at',
    'expires_at', 'created_at', 'updated_at'
  ]);
  sqlStatements.push(...subInserts);
  sqlStatements.push('');

  // Image Projects
  sqlStatements.push('-- Image Projects');
  const projectInserts = await exportTable('image_projects', imageProjects, [
    'id', 'user_id', 'name', 'description', 'status', 'created_at', 'updated_at'
  ]);
  sqlStatements.push(...projectInserts);
  sqlStatements.push('');

  // Project Assets
  sqlStatements.push('-- Project Assets');
  const assetInserts = await exportTable('project_assets', projectAssets, [
    'id', 'project_id', 'asset_type', 'url', 'metadata', 'created_at'
  ]);
  sqlStatements.push(...assetInserts);
  sqlStatements.push('');

  // Chat Conversations
  sqlStatements.push('-- Chat Conversations');
  const chatConvoInserts = await exportTable('chat_conversations', chatConversations, [
    'id', 'user_id', 'analysis_id', 'title', 'created_at', 'updated_at'
  ]);
  sqlStatements.push(...chatConvoInserts);
  sqlStatements.push('');

  // Chat Messages
  sqlStatements.push('-- Chat Messages');
  const chatMsgInserts = await exportTable('chat_messages', chatMessages, [
    'id', 'conversation_id', 'role', 'content', 'created_at'
  ]);
  sqlStatements.push(...chatMsgInserts);
  sqlStatements.push('');

  // Chat Edits
  sqlStatements.push('-- Chat Edits');
  const chatEditInserts = await exportTable('chat_edits', chatEdits, [
    'id', 'message_id', 'original_content', 'edited_content', 'created_at'
  ]);
  sqlStatements.push(...chatEditInserts);
  sqlStatements.push('');

  // Onboarding Progress
  sqlStatements.push('-- Onboarding Progress');
  const onboardingInserts = await exportTable('onboarding_progress', onboardingProgress, [
    'id', 'user_id', 'current_step', 'completed_steps', 'data', 'completed_at', 'created_at', 'updated_at'
  ]);
  sqlStatements.push(...onboardingInserts);
  sqlStatements.push('');

  // Brand Assets
  sqlStatements.push('-- Brand Assets');
  const brandInserts = await exportTable('brand_assets', brandAssets, [
    'id', 'user_id', 'asset_type', 'url', 'metadata', 'created_at'
  ]);
  sqlStatements.push(...brandInserts);
  sqlStatements.push('');

  // Subscriber Products
  sqlStatements.push('-- Subscriber Products');
  const subProductInserts = await exportTable('subscriber_products', subscriberProducts, [
    'id', 'user_id', 'asin', 'marketplace', 'product_title', 'product_image_url',
    'brand_name', 'category', 'current_price', 'current_rating', 'current_review_count',
    'monitoring_frequency', 'last_checked_at', 'is_active', 'notes', 'created_at', 'updated_at'
  ]);
  sqlStatements.push(...subProductInserts);
  sqlStatements.push('');

  // Designers
  sqlStatements.push('-- Designers');
  const designerInserts = await exportTable('designers', designers, [
    'id', 'user_id', 'specialty', 'portfolio_url', 'is_available', 'created_at'
  ]);
  sqlStatements.push(...designerInserts);
  sqlStatements.push('');

  // Project Assignments
  sqlStatements.push('-- Project Assignments');
  const assignmentInserts = await exportTable('project_assignments', projectAssignments, [
    'id', 'project_id', 'designer_id', 'assigned_at', 'status'
  ]);
  sqlStatements.push(...assignmentInserts);
  sqlStatements.push('');

  // Project Deliverables
  sqlStatements.push('-- Project Deliverables');
  const deliverableInserts = await exportTable('project_deliverables', projectDeliverables, [
    'id', 'assignment_id', 'file_url', 'file_type', 'version', 'notes', 'created_at'
  ]);
  sqlStatements.push(...deliverableInserts);
  sqlStatements.push('');

  // Revision Requests
  sqlStatements.push('-- Revision Requests');
  const revReqInserts = await exportTable('revision_requests', revisionRequests, [
    'id', 'deliverable_id', 'requested_by_user_id', 'notes', 'status', 'created_at', 'resolved_at'
  ]);
  sqlStatements.push(...revReqInserts);
  sqlStatements.push('');

  // Keplo Polls
  sqlStatements.push('-- Keplo Polls');
  const pollInserts = await exportTable('keplo_polls', keploPolls, [
    'id', 'creator_user_id', 'title', 'description', 'poll_type', 'status',
    'visibility', 'ends_at', 'total_votes', 'images', 'settings',
    'winner_image_index', 'created_at', 'updated_at'
  ]);
  sqlStatements.push(...pollInserts);
  sqlStatements.push('');

  // Keplo Poll SERP Products
  sqlStatements.push('-- Keplo Poll SERP Products');
  const serpInserts = await exportTable('keplo_poll_serp_products', keploPollSerpProducts, [
    'id', 'poll_id', 'asin', 'marketplace', 'title', 'image_url', 'price',
    'rating', 'review_count', 'position', 'is_sponsored', 'created_at'
  ]);
  sqlStatements.push(...serpInserts);
  sqlStatements.push('');

  // Keplo Poll Votes
  sqlStatements.push('-- Keplo Poll Votes');
  const voteInserts = await exportTable('keplo_poll_votes', keploPollVotes, [
    'id', 'poll_id', 'voter_id', 'image_index', 'feedback', 'demographics', 'created_at'
  ]);
  sqlStatements.push(...voteInserts);
  sqlStatements.push('');

  // Keplo Poll Invites
  sqlStatements.push('-- Keplo Poll Invites');
  const inviteInserts = await exportTable('keplo_poll_invites', keploPollInvites, [
    'id', 'poll_id', 'invite_token', 'email', 'status', 'created_at', 'used_at'
  ]);
  sqlStatements.push(...inviteInserts);
  sqlStatements.push('');

  // AI Assistant Conversations
  sqlStatements.push('-- AI Assistant Conversations');
  const aiConvoInserts = await exportTable('ai_assistant_conversations', aiAssistantConversations, [
    'id', 'user_id', 'brief_id', 'context_type', 'created_at', 'updated_at'
  ]);
  sqlStatements.push(...aiConvoInserts);
  sqlStatements.push('');

  // AI Assistant Messages
  sqlStatements.push('-- AI Assistant Messages');
  const aiMsgInserts = await exportTable('ai_assistant_messages', aiAssistantMessages, [
    'id', 'conversation_id', 'role', 'content', 'metadata', 'created_at'
  ]);
  sqlStatements.push(...aiMsgInserts);
  sqlStatements.push('');

  // Feedback Messages
  sqlStatements.push('-- Feedback Messages');
  const fbMsgInserts = await exportTable('feedback_messages', feedbackMessages, [
    'id', 'user_id', 'subject', 'message', 'type', 'status', 'admin_response',
    'created_at', 'updated_at'
  ]);
  sqlStatements.push(...fbMsgInserts);
  sqlStatements.push('');

  // Email Verifications
  sqlStatements.push('-- Email Verifications');
  const emailInserts = await exportTable('email_verifications', emailVerifications, [
    'id', 'email', 'code', 'expires_at', 'verified', 'created_at'
  ]);
  sqlStatements.push(...emailInserts);
  sqlStatements.push('');

  // Error Reports
  sqlStatements.push('-- Error Reports');
  const errorInserts = await exportTable('error_reports', errorReports, [
    'id', 'user_id', 'analysis_id', 'webhook_id', 'subject', 'description',
    'status', 'admin_response', 'admin_user_id', 'priority', 'created_at', 'updated_at'
  ]);
  sqlStatements.push(...errorInserts);
  sqlStatements.push('');

  // Forum Posts
  sqlStatements.push('-- Forum Posts');
  const forumPostInserts = await exportTable('forum_posts', forumPosts, [
    'id', 'user_id', 'title', 'content', 'category', 'tags', 'views',
    'is_pinned', 'is_locked', 'status', 'created_at', 'updated_at'
  ]);
  sqlStatements.push(...forumPostInserts);
  sqlStatements.push('');

  // Forum Comments
  sqlStatements.push('-- Forum Comments');
  const forumCommentInserts = await exportTable('forum_comments', forumComments, [
    'id', 'post_id', 'user_id', 'parent_comment_id', 'content', 'is_solution',
    'status', 'created_at', 'updated_at'
  ]);
  sqlStatements.push(...forumCommentInserts);
  sqlStatements.push('');

  // Forum Post Votes
  sqlStatements.push('-- Forum Post Votes');
  const postVoteInserts = await exportTable('forum_post_votes', forumPostVotes, [
    'id', 'post_id', 'user_id', 'vote_type', 'created_at'
  ]);
  sqlStatements.push(...postVoteInserts);
  sqlStatements.push('');

  // Forum Comment Votes
  sqlStatements.push('-- Forum Comment Votes');
  const commentVoteInserts = await exportTable('forum_comment_votes', forumCommentVotes, [
    'id', 'comment_id', 'user_id', 'vote_type', 'created_at'
  ]);
  sqlStatements.push(...commentVoteInserts);
  sqlStatements.push('');

  // Admin Audit Logs
  sqlStatements.push('-- Admin Audit Logs');
  const auditInserts = await exportTable('admin_audit_logs', adminAuditLogs, [
    'id', 'admin_user_id', 'action', 'target_type', 'target_id', 'details',
    'ip_address', 'user_agent', 'created_at'
  ]);
  sqlStatements.push(...auditInserts);
  sqlStatements.push('');

  // Re-enable foreign key checks
  sqlStatements.push('-- Re-enable foreign key checks');
  sqlStatements.push('SET session_replication_role = DEFAULT;');
  sqlStatements.push('');

  // Reset sequences for auto-increment columns
  sqlStatements.push('-- Reset sequences for auto-increment columns');
  sqlStatements.push(`SELECT setval('analyses_id_seq', COALESCE((SELECT MAX(id) FROM analyses), 1));`);
  sqlStatements.push(`SELECT setval('analysis_type_data_id_seq', COALESCE((SELECT MAX(id) FROM analysis_type_data), 1));`);
  sqlStatements.push(`SELECT setval('token_purchases_id_seq', COALESCE((SELECT MAX(id) FROM token_purchases), 1));`);
  sqlStatements.push(`SELECT setval('design_briefs_id_seq', COALESCE((SELECT MAX(id) FROM design_briefs), 1));`);
  sqlStatements.push(`SELECT setval('brief_elements_id_seq', COALESCE((SELECT MAX(id) FROM brief_elements), 1));`);
  sqlStatements.push('');

  sqlStatements.push('-- Export complete!');

  // Write to file
  const outputPath = 'scripts/production-data-export.sql';
  fs.writeFileSync(outputPath, sqlStatements.join('\n'), 'utf8');
  
  console.log('\n✅ Export complete!');
  console.log(`📄 Output file: ${outputPath}`);
  console.log('\n📋 Next steps:');
  console.log('   1. Open the "Database" tab in Replit');
  console.log('   2. Switch to "Production" database');
  console.log('   3. Click "SQL" to open the SQL editor');
  console.log('   4. Copy and paste the contents of the export file');
  console.log('   5. Run the SQL to import all data');
  
  process.exit(0);
}

main().catch(error => {
  console.error('❌ Export failed:', error);
  process.exit(1);
});
