import {
  pgTable,
  text,
  varchar,
  timestamp,
  jsonb,
  index,
  uniqueIndex,
  integer,
  boolean,
  serial,
  decimal,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations, sql } from "drizzle-orm";

// Session storage table (required for Replit Auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table (required for Replit Auth)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().notNull(),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  isAdmin: boolean("is_admin").default(false),
  isAiClubMember: boolean("is_ai_club_member").default(false),
  aiClubVerified: boolean("ai_club_verified").default(false),
  aiClubJoinedAt: timestamp("ai_club_joined_at"), // Track when user joined AI Club for anniversary-based allocations
  manualClubMember: boolean("manual_club_member").default(false), // Protected from CSV sync removal - for team/friends added manually by admin
  isActive: boolean("is_active").default(false), // Active/inactive toggle - inactive users blocked from app (only Conversion Club or manually activated)
  specialUser: boolean("special_user").default(false),
  tokens: integer("tokens").default(0), // No free tokens - Conversion Club exclusive platform
  monthlyCreditsAllocatedAt: timestamp("monthly_credits_allocated_at"), // Track when monthly credits were last allocated
  stripeCustomerId: varchar("stripe_customer_id"),
  stripeSubscriptionId: varchar("stripe_subscription_id"),
  emailNotifications: boolean("email_notifications").default(true), // SendGrid notifications enabled by default
  hasImageSubscription: boolean("has_image_subscription").default(false),
  imageOnboardingCompleted: boolean("image_onboarding_completed").default(false),
  isZapierUser: boolean("is_zapier_user").default(false), // Flag to identify Zapier users for special permissions
  legacyZapierId: varchar("legacy_zapier_id"), // Store the old Zapier-generated ID after migration
  authToken: varchar("auth_token"), // Security token for API access (Zapier users)
  authTokenCreatedAt: timestamp("auth_token_created_at"), // Track token age for security
  viewingAs: varchar("viewing_as").default("team_owner"),
  ccMembershipStatus: varchar("cc_membership_status").default("none"),
  ccMembershipStartedAt: timestamp("cc_membership_started_at"),
  ccMembershipEndsAt: timestamp("cc_membership_ends_at"),
  ccStripeSubscriptionId: varchar("cc_stripe_subscription_id"),
  ccOnboardingStatus: varchar("cc_onboarding_status").default("not_started"),
  ccOnboardingChecklist: jsonb("cc_onboarding_checklist").default({}),
  ccMonthlyCredits: integer("cc_monthly_credits").default(0),
  ccInviteToken: varchar("cc_invite_token"),
  emailDigestEnabled: boolean("email_digest_enabled").default(true),
  lastSeenAt: timestamp("last_seen_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Analyses table with robust N8N tracking
export const analyses = pgTable("analyses", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  asin: varchar("asin").notNull(),
  marketplace: varchar("marketplace").notNull(),
  status: varchar("status").notNull(), // pending, processing, completed, failed
  results: jsonb("results"),
  errorMessage: text("error_message"),
  n8nId: varchar("n8n_id").unique(), // The actual N8N workflow ID for tracking
  webhookId: varchar("webhook_id"), // Legacy support
  n8nExecutionId: varchar("n8n_execution_id"), // N8N execution tracking
  dataSource: varchar("data_source").notNull().default("n8n_webhook"), // Always n8n_webhook for authenticity
  processingStartedAt: timestamp("processing_started_at"),
  completedAt: timestamp("completed_at"),
  productTitle: varchar("product_title"),
  productImageUrl: varchar("product_image_url"),
  shareId: varchar("share_id").unique(),
  isShared: boolean("is_shared").default(false),
  retryCount: integer("retry_count").default(0), // Track automatic retry attempts
  reviewAmount: integer("review_amount").default(100), // Store requested review count (100 or 500)
  demographicsImage: jsonb("demographics_image"), // Store demographics image data {imageUrl, prompt, generatedAt}
  competitors: jsonb("competitors"), // Store competitors search results data from Amazon
  kwResearch: jsonb("kw_research"), // Store keyword research data from N8N
  folderId: integer("folder_id"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Analysis type data table - for storing individual analysis types separately
export const analysisTypeData = pgTable("analysis_type_data", {
  id: serial("id").primaryKey(),
  analysisId: varchar("analysis_id").notNull(),
  analysisType: varchar("analysis_type").notNull(), // positive, negative, usage, buyer_intent, etc.
  data: jsonb("data").notNull(),
  receivedAt: timestamp("received_at").defaultNow(),
}, (table) => [
  index("idx_analysis_type_data_analysis_id").on(table.analysisId),
  index("idx_analysis_type_data_type").on(table.analysisType),
]);

// Token purchases table
export const tokenPurchases = pgTable("token_purchases", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  stripePaymentIntentId: varchar("stripe_payment_intent_id"),
  stripeSessionId: varchar("stripe_session_id"),
  stripeInvoiceId: varchar("stripe_invoice_id"),
  stripeChargeId: varchar("stripe_charge_id"),
  tokensAdded: integer("tokens_added").notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  status: varchar("status").notNull(), // pending, completed, failed, fulfilled
  fulfilledAt: timestamp("fulfilled_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Feedback/support messages
export const feedbackMessages = pgTable("feedback_messages", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  subject: varchar("subject").notNull(),
  message: text("message").notNull(),
  type: varchar("type").notNull(), // feedback, feature_request, support
  status: varchar("status").notNull().default("open"), // open, closed
  adminResponse: text("admin_response"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Email verification for 2FA
export const emailVerifications = pgTable("email_verifications", {
  id: serial("id").primaryKey(),
  email: varchar("email").notNull(),
  code: varchar("code").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  verified: boolean("verified").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Error reports from users for admin debugging
export const errorReports = pgTable("error_reports", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  analysisId: integer("analysis_id"),
  webhookId: varchar("webhook_id"),
  subject: varchar("subject").notNull(),
  description: text("description").notNull(),
  status: varchar("status").notNull().default("open"), // open, investigating, resolved
  adminResponse: text("admin_response"),
  adminUserId: varchar("admin_user_id"),
  priority: varchar("priority").notNull().default("medium"), // low, medium, high, critical
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Design briefs for Amazon listing optimization
export const designBriefs = pgTable("design_briefs", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  analysisId: integer("analysis_id").notNull(),
  title: varchar("title").notNull(),
  summary: text("summary"), // AI-generated summary of key analysis points
  productSummary: text("product_summary"), // AI-generated concise product summary for n8n webhooks
  productTitle: varchar("product_title"),
  productImageUrl: varchar("product_image_url"),
  customProductImageUrl: varchar("custom_product_image_url"),
  asin: varchar("asin"),
  marketplace: varchar("marketplace").default("us"),
  shareId: varchar("share_id").unique(),
  isShared: boolean("is_shared").default(false),
  totalImagesGenerated: integer("total_images_generated").default(0), // Track total images generated
  imageBatchesPurchased: integer("image_batches_purchased").default(1), // Default 1 batch (50 images) included, each additional batch costs 5 credits
  customImages: jsonb("custom_images").default([]), // Array of custom uploaded image URLs (max 6)
  wildCardUsageCount: integer("wild_card_usage_count").default(0), // Track Wild Card feature usage (max 3 per brief)
  folderId: integer("folder_id"),
  pushedFromUserId: varchar("pushed_from_user_id"),
  pushedFromEmail: varchar("pushed_from_email"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Brief elements (hero, listing images, A+ content)
export const briefElements = pgTable("brief_elements", {
  id: serial("id").primaryKey(),
  briefId: integer("brief_id").notNull(),
  elementType: varchar("element_type").notNull(), // hero, listing_image, aplus_module
  elementIndex: integer("element_index").notNull().default(0),
  title: varchar("title"),
  description: text("description"),
  uploadedImageUrl: varchar("uploaded_image_url"),
  generatedImages: jsonb("generated_images").default([]), // Array of generated image URLs for production
  imageData: jsonb("image_data").default([]), // Array of base64-encoded image data for production persistence
  aiImageDirection: text("ai_image_direction"), // AI-generated creative direction
  aiImagePrompt: text("ai_image_prompt"), // Generated AI image prompt for image generation
  textOverlay: text("text_overlay"),
  designerNotes: text("designer_notes"),
  imageDisplaySettings: jsonb("image_display_settings").default(null),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Creative Direction History for tracking all versions
export const creativeDirectionHistory = pgTable("creative_direction_history", {
  id: serial("id").primaryKey(),
  elementId: integer("element_id").notNull().references(() => briefElements.id, { onDelete: 'cascade' }),
  direction: text("direction").notNull(), // The creative direction text
  userId: varchar("user_id").notNull(), // Who made the change
  isActive: boolean("is_active").default(false), // Currently active version
  source: varchar("source"), // 'edit', 'feedback', 'more_ideas', 'n8n_webhook'
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_creative_direction_history_element").on(table.elementId),
  index("idx_creative_direction_history_created").on(table.createdAt),
]);

// Feedback system for brief iterations
export const briefFeedback = pgTable("brief_feedback", {
  id: serial("id").primaryKey(),
  briefId: integer("brief_id").notNull(),
  elementId: integer("element_id"), // Optional: specific to an element
  feedbackText: text("feedback_text").notNull(),
  status: varchar("status").notNull().default("active"), // active, resolved, archived
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Brand Guidelines for design briefs
export const brandGuidelines = pgTable("brand_guidelines", {
  id: serial("id").primaryKey(),
  briefId: integer("brief_id").references(() => designBriefs.id, { onDelete: 'cascade' }).notNull().unique(),
  fonts: jsonb("fonts").default([]), // Array of font names e.g. ["Montserrat", "Open Sans"]
  brandingStyle: varchar("branding_style"), // e.g. "Modern", "Classic", "Bold", "Minimalist"
  colors: jsonb("colors").default({}), // { primary: "#HEX", secondary: "#HEX", accent: "#HEX" }
  logoUrl: varchar("logo_url"), // URL to uploaded logo
  guidelineFileUrl: varchar("guideline_file_url"), // URL to uploaded brand guidelines document
  notes: text("notes"), // Additional brand notes
  initialBrandGuidelines: jsonb("initial_brand_guidelines"), // Auto-generated guidelines preserved separately
  isUserModified: boolean("is_user_modified").default(false).notNull(), // Whether user has explicitly modified guidelines
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_brand_guidelines_brief_id").on(table.briefId),
]);

// Content Plan Assistant Requests
export const contentPlanAssistantRequests = pgTable("content_plan_assistant_requests", {
  id: serial("id").primaryKey(),
  briefId: integer("brief_id").notNull(),
  userId: varchar("user_id").notNull(),
  userInput: text("user_input").notNull(),
  uploadedFiles: jsonb("uploaded_files").default([]), // Array of file metadata
  productUrl: varchar("product_url").notNull(),
  mainImageUrl: varchar("main_image_url"),
  n8nWebhookId: varchar("n8n_webhook_id"), // To track N8N processing
  status: varchar("status").notNull().default("processing"), // processing, completed, failed
  response: text("response"), // AI response from N8N
  planUpdated: boolean("plan_updated").default(false), // Whether content plan was modified
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Content revision data storage
export const contentRevisions = pgTable('content_revisions', {
  id: serial('id').primaryKey(),
  briefId: integer('brief_id').references(() => designBriefs.id, { onDelete: 'cascade' }).notNull(),
  userId: varchar('user_id').references(() => users.id).notNull(),
  feedback: text('feedback').notNull(),
  avoidElements: text('avoid_elements'),
  featuresBenefitsFocus: text('features_benefits_focus'),
  brandingDirections: jsonb('branding_directions').default({}), // Colors, fonts, style preferences
  uploadedFiles: jsonb('uploaded_files').default([]), // Array of uploaded file metadata
  submissionHistory: jsonb('submission_history').default([]), // Array of submission attempts
  webhookId: varchar('webhook_id'), // N8N webhook tracking
  status: varchar('status', { length: 20 }).default('draft').notNull(), // draft, submitted, processing, completed, failed
  lastUpdated: timestamp('updated_at').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Custom Keyword Research Requests
export const customKwResearchRequests = pgTable("custom_kw_research_requests", {
  id: serial("id").primaryKey(),
  briefId: integer("brief_id").references(() => designBriefs.id, { onDelete: 'cascade' }).notNull(),
  userId: varchar("user_id").notNull(),
  csvData: jsonb("csv_data").default([]),
  instructions: text("instructions"),
  applyTargets: jsonb("apply_targets").default([]),
  status: varchar("status", { length: 30 }).default("pending").notNull(),
  processingStage: text("processing_stage"),
  errorMessage: text("error_message"),
  versionLabel: varchar("version_label"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_custom_kw_research_brief").on(table.briefId),
  index("idx_custom_kw_research_status").on(table.status),
]);

// Image annotations (star + comments) for generated images
export const imageAnnotations = pgTable("image_annotations", {
  id: serial("id").primaryKey(),
  briefId: integer("brief_id").notNull(),
  elementId: integer("element_id").notNull().references(() => briefElements.id, { onDelete: 'cascade' }),
  imageUrl: text("image_url").notNull(),
  isStarred: boolean("is_starred").default(false),
  comment: text("comment"),
  userId: text("user_id").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_image_annotations_element").on(table.elementId),
  index("idx_image_annotations_brief").on(table.briefId),
  uniqueIndex("idx_image_annotations_element_url").on(table.elementId, table.imageUrl),
]);

// Saved Ideas for creative direction bookmarking
export const savedIdeas = pgTable("saved_ideas", {
  id: serial("id").primaryKey(),
  elementId: integer("element_id").notNull().references(() => briefElements.id, { onDelete: 'cascade' }),
  title: varchar("title").notNull(),
  prompt: text("prompt").notNull(),
  previewImageBase64: text("preview_image_base64"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_saved_ideas_element").on(table.elementId),
  uniqueIndex("idx_saved_ideas_element_prompt").on(table.elementId, table.prompt),
]);

// Creative Direction Versions (snapshots for version switching)
export const creativeDirectionVersions = pgTable("creative_direction_versions", {
  id: serial("id").primaryKey(),
  briefId: integer("brief_id").references(() => designBriefs.id, { onDelete: 'cascade' }).notNull(),
  requestId: integer("request_id").references(() => customKwResearchRequests.id, { onDelete: 'cascade' }),
  elementId: integer("element_id").references(() => briefElements.id, { onDelete: 'cascade' }).notNull(),
  previousDirection: text("previous_direction"),
  newDirection: text("new_direction"),
  previousContentPlan: jsonb("previous_content_plan"),
  newContentPlan: jsonb("new_content_plan"),
  keywordsUsed: jsonb("keywords_used"),
  versionLabel: varchar("version_label"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_direction_versions_brief").on(table.briefId),
  index("idx_direction_versions_element").on(table.elementId),
  index("idx_direction_versions_request").on(table.requestId),
]);

// Comment authors table - Light auth for commenters
export const commentAuthors = pgTable("comment_authors", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  sessionToken: varchar("session_token", { length: 255 }).notNull().unique(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Brief comments table - Store comments on creative directions
export const briefComments = pgTable("brief_comments", {
  id: serial("id").primaryKey(),
  briefId: integer("brief_id")
    .references(() => designBriefs.id, { onDelete: 'cascade' })
    .notNull(),
  elementId: integer("element_id")
    .references(() => briefElements.id, { onDelete: 'cascade' }),
  authorId: integer("author_id")
    .references(() => commentAuthors.id)
    .notNull(),
  content: text("content").notNull(),
  status: varchar("status", { length: 20 })
    .notNull()
    .default("active"), // active, resolved, hidden
  parentId: integer("parent_id")
    .references(() => briefComments.id, { onDelete: 'cascade' }), // For threaded replies
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_brief_comments_brief_id").on(table.briefId),
  index("idx_brief_comments_element_id").on(table.elementId),
  index("idx_brief_comments_author_id").on(table.authorId),
  index("idx_brief_comments_parent_id").on(table.parentId),
]);

// Reviews table for demo data
export const reviews = pgTable("reviews", {
  id: serial("id").primaryKey(),
  reviewId: varchar("review_id").notNull().unique(), // Amazon review ID format
  asin: varchar("asin").notNull(),
  marketplace: varchar("marketplace").notNull().default("US"),
  rating: integer("rating").notNull(), // 1-5 stars
  title: varchar("title"),
  content: text("content").notNull(),
  reviewerName: varchar("reviewer_name"),
  reviewDate: timestamp("review_date").notNull(),
  verifiedPurchase: boolean("verified_purchase").default(true),
  helpfulVotes: integer("helpful_votes").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

// Team members table for shared account access
export const teamMembers = pgTable("team_members", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id).notNull(), // The team member
  teamOwnerId: varchar("team_owner_id").references(() => users.id).notNull(), // The account owner  
  invitedEmail: varchar("invited_email").notNull(), // Email used for invitation tracking
  status: varchar("status").notNull().default("pending"), // pending, active, removed
  invitedAt: timestamp("invited_at").defaultNow().notNull(),
  acceptedAt: timestamp("accepted_at"), // Nullable - set when invitation is accepted
}, (table) => [
  index("idx_team_members_user_id").on(table.userId),
  index("idx_team_members_team_owner_id").on(table.teamOwnerId),
  index("idx_team_members_status").on(table.status),
]);

// Video storyboards table
export const videoStoryboards = pgTable("video_storyboards", {
  id: serial("id").primaryKey(),
  analysisId: integer("analysis_id").notNull(),
  userId: varchar("user_id").notNull(),
  asin: varchar("asin").notNull(),
  mainImageUrl: varchar("main_image_url"),
  purpose: text("purpose").notNull(),
  orientation: varchar("orientation").notNull(), // horizontal, vertical
  durationSeconds: integer("duration_seconds").notNull(), // 4, 8, 12, 16, 20, 24, 28, 32, 36, 40
  status: varchar("status").notNull().default("generating"), // generating, completed, failed, video_generating, video_completed, video_failed
  n8nWebhookId: varchar("n8n_webhook_id"),
  videoUrl: varchar("video_url"), // Final generated video URL
  videoGenerationStartedAt: timestamp("video_generation_started_at"),
  videoGenerationCompletedAt: timestamp("video_generation_completed_at"),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_video_storyboards_analysis_id").on(table.analysisId),
  index("idx_video_storyboards_user_id").on(table.userId),
  index("idx_video_storyboards_status").on(table.status),
]);

// Video storyboard scenes table
export const videoScenes = pgTable("video_scenes", {
  id: serial("id").primaryKey(),
  storyboardId: integer("storyboard_id").references(() => videoStoryboards.id, { onDelete: 'cascade' }).notNull(),
  sceneNumber: integer("scene_number").notNull(), // 1, 2, 3, etc. (based on 4-second increments)
  creativeDirection: text("creative_direction").notNull(), // Written direction for this scene
  imageUrl: varchar("image_url"), // Generated image URL
  imageData: text("image_data"), // Base64 encoded image for persistence
  customImageUrl: varchar("custom_image_url"), // If user uploads custom image
  isEdited: boolean("is_edited").default(false), // Track if user modified this scene
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_video_scenes_storyboard_id").on(table.storyboardId),
  index("idx_video_scenes_scene_number").on(table.sceneNumber),
]);

// Project Folders for organizing analyses and design briefs
export const projectFolders = pgTable("project_folders", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  name: varchar("name").notNull(),
  description: text("description"),
  color: varchar("color").default("#6366f1"),
  archived: boolean("archived").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_project_folders_user_id").on(table.userId),
]);

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  analyses: many(analyses),
  tokenPurchases: many(tokenPurchases),
  feedbackMessages: many(feedbackMessages),
  ownedTeamMembers: many(teamMembers, { relationName: "teamOwner" }), // Team members they've invited
  teamMemberships: many(teamMembers, { relationName: "teamMember" }), // Teams they're a member of
  videoStoryboards: many(videoStoryboards),
}));

export const analysesRelations = relations(analyses, ({ one, many }) => ({
  user: one(users, { fields: [analyses.userId], references: [users.id] }),
  folder: one(projectFolders, { fields: [analyses.folderId], references: [projectFolders.id] }),
  videoStoryboards: many(videoStoryboards),
}));

export const tokenPurchasesRelations = relations(tokenPurchases, ({ one }) => ({
  user: one(users, { fields: [tokenPurchases.userId], references: [users.id] }),
}));

export const feedbackMessagesRelations = relations(feedbackMessages, ({ one }) => ({
  user: one(users, { fields: [feedbackMessages.userId], references: [users.id] }),
}));

export const errorReportsRelations = relations(errorReports, ({ one }) => ({
  user: one(users, { fields: [errorReports.userId], references: [users.id] }),
  analysis: one(analyses, { fields: [errorReports.analysisId], references: [analyses.id] }),
  adminUser: one(users, { fields: [errorReports.adminUserId], references: [users.id] }),
}));

export const designBriefsRelations = relations(designBriefs, ({ one, many }) => ({
  user: one(users, { fields: [designBriefs.userId], references: [users.id] }),
  analysis: one(analyses, { fields: [designBriefs.analysisId], references: [analyses.id] }),
  folder: one(projectFolders, { fields: [designBriefs.folderId], references: [projectFolders.id] }),
  elements: many(briefElements),
  feedback: many(briefFeedback),
  revisions: many(contentRevisions),
  comments: many(briefComments),
  customKwResearchRequests: many(customKwResearchRequests),
  creativeDirectionVersions: many(creativeDirectionVersions),
}));

export const briefElementsRelations = relations(briefElements, ({ one, many }) => ({
  brief: one(designBriefs, { fields: [briefElements.briefId], references: [designBriefs.id] }),
  feedback: many(briefFeedback),
  comments: many(briefComments),
  directionHistory: many(creativeDirectionHistory),
  directionVersions: many(creativeDirectionVersions),
  savedIdeas: many(savedIdeas),
}));

export const savedIdeasRelations = relations(savedIdeas, ({ one }) => ({
  element: one(briefElements, { fields: [savedIdeas.elementId], references: [briefElements.id] }),
}));

export const briefFeedbackRelations = relations(briefFeedback, ({ one }) => ({
  brief: one(designBriefs, { fields: [briefFeedback.briefId], references: [designBriefs.id] }),
  element: one(briefElements, { fields: [briefFeedback.elementId], references: [briefElements.id] }),
}));

export const creativeDirectionHistoryRelations = relations(creativeDirectionHistory, ({ one }) => ({
  element: one(briefElements, { fields: [creativeDirectionHistory.elementId], references: [briefElements.id] }),
  user: one(users, { fields: [creativeDirectionHistory.userId], references: [users.id] }),
}));

export const contentPlanAssistantRequestsRelations = relations(contentPlanAssistantRequests, ({ one }) => ({
  brief: one(designBriefs, { fields: [contentPlanAssistantRequests.briefId], references: [designBriefs.id] }),
  user: one(users, { fields: [contentPlanAssistantRequests.userId], references: [users.id] }),
}));

export const contentRevisionsRelations = relations(contentRevisions, ({ one }) => ({
  brief: one(designBriefs, { fields: [contentRevisions.briefId], references: [designBriefs.id] }),
  user: one(users, { fields: [contentRevisions.userId], references: [users.id] }),
}));

export const customKwResearchRequestsRelations = relations(customKwResearchRequests, ({ one, many }) => ({
  brief: one(designBriefs, { fields: [customKwResearchRequests.briefId], references: [designBriefs.id] }),
  directionVersions: many(creativeDirectionVersions),
}));

export const creativeDirectionVersionsRelations = relations(creativeDirectionVersions, ({ one }) => ({
  brief: one(designBriefs, { fields: [creativeDirectionVersions.briefId], references: [designBriefs.id] }),
  element: one(briefElements, { fields: [creativeDirectionVersions.elementId], references: [briefElements.id] }),
  request: one(customKwResearchRequests, { fields: [creativeDirectionVersions.requestId], references: [customKwResearchRequests.id] }),
}));

export const commentAuthorsRelations = relations(commentAuthors, ({ many }) => ({
  comments: many(briefComments),
}));

export const briefCommentsRelations = relations(briefComments, ({ one, many }) => ({
  brief: one(designBriefs, { fields: [briefComments.briefId], references: [designBriefs.id] }),
  element: one(briefElements, { fields: [briefComments.elementId], references: [briefElements.id] }),
  author: one(commentAuthors, { fields: [briefComments.authorId], references: [commentAuthors.id] }),
  parent: one(briefComments, { fields: [briefComments.parentId], references: [briefComments.id] }),
  replies: many(briefComments),
}));

export const teamMembersRelations = relations(teamMembers, ({ one }) => ({
  user: one(users, { fields: [teamMembers.userId], references: [users.id] }),
  teamOwner: one(users, { fields: [teamMembers.teamOwnerId], references: [users.id] }),
}));

export const videoStoryboardsRelations = relations(videoStoryboards, ({ one, many }) => ({
  analysis: one(analyses, { fields: [videoStoryboards.analysisId], references: [analyses.id] }),
  user: one(users, { fields: [videoStoryboards.userId], references: [users.id] }),
  scenes: many(videoScenes),
}));

export const videoScenesRelations = relations(videoScenes, ({ one }) => ({
  storyboard: one(videoStoryboards, { fields: [videoScenes.storyboardId], references: [videoStoryboards.id] }),
}));

// Image Generation Prompts table
export const imageGenerationPrompts = pgTable("image_generation_prompts", {
  id: varchar("id").primaryKey(),
  name: varchar("name").notNull(),
  description: text("description"),
  promptType: varchar("prompt_type").notNull(), // system, user_template, creative_direction
  content: text("content").notNull(),
  elementType: varchar("element_type"), // hero, listing_image, aplus_module
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

// Image generation billing for design briefs
export const imageBillingTransactions = pgTable("image_billing_transactions", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  briefId: integer("brief_id").notNull(),
  batchSize: integer("batch_size").notNull().default(30), // 30 images per batch
  tokensCost: integer("tokens_cost").notNull().default(5), // 5 tokens per additional batch
  stripePaymentIntentId: varchar("stripe_payment_intent_id"),
  status: varchar("status").notNull().default("completed"), // completed, pending, failed
  createdAt: timestamp("created_at").defaultNow(),
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

export type InsertAnalysis = typeof analyses.$inferInsert;
export type Analysis = typeof analyses.$inferSelect;

export type InsertTokenPurchase = typeof tokenPurchases.$inferInsert;
export type TokenPurchase = typeof tokenPurchases.$inferSelect;

export type InsertFeedbackMessage = typeof feedbackMessages.$inferInsert;
export type FeedbackMessage = typeof feedbackMessages.$inferSelect;

export type InsertEmailVerification = typeof emailVerifications.$inferInsert;
export type EmailVerification = typeof emailVerifications.$inferSelect;

export type InsertErrorReport = typeof errorReports.$inferInsert;
export type ErrorReport = typeof errorReports.$inferSelect;

export type InsertDesignBrief = typeof designBriefs.$inferInsert;
export type DesignBrief = typeof designBriefs.$inferSelect;

export type InsertBriefElement = typeof briefElements.$inferInsert;
export type BriefElement = typeof briefElements.$inferSelect;

export type InsertBriefFeedback = typeof briefFeedback.$inferInsert;
export type BriefFeedback = typeof briefFeedback.$inferSelect;

export type InsertCreativeDirectionHistory = typeof creativeDirectionHistory.$inferInsert;
export type CreativeDirectionHistory = typeof creativeDirectionHistory.$inferSelect;

export type InsertImageGenerationPrompt = typeof imageGenerationPrompts.$inferInsert;
export type ImageGenerationPrompt = typeof imageGenerationPrompts.$inferSelect;

export type InsertImageBillingTransaction = typeof imageBillingTransactions.$inferInsert;
export type ImageBillingTransaction = typeof imageBillingTransactions.$inferSelect;

export type InsertContentPlanAssistantRequest = typeof contentPlanAssistantRequests.$inferInsert;
export type ContentPlanAssistantRequest = typeof contentPlanAssistantRequests.$inferSelect;

// Image Optimization tables
export const imageOptimizations = pgTable("image_optimizations", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  asin: varchar("asin").notNull(),
  marketplace: varchar("marketplace").notNull(),
  productUrl: varchar("product_url").notNull(),
  status: varchar("status").default("analyzing"), // analyzing, generating, completed, failed
  currentImageUrl: varchar("current_image_url"),
  productTitle: varchar("product_title"),
  category: varchar("category"),
  categoryId: varchar("category_id"),
  price: decimal("price"),
  rank: integer("rank"),
  reviewsCount: integer("reviews_count"),
  rating: decimal("rating"),
  competitorsData: jsonb("competitors_data"),
  analysisResults: jsonb("analysis_results"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const optimizationIterations = pgTable("optimization_iterations", {
  id: serial("id").primaryKey(),
  optimizationId: integer("optimization_id").notNull(),
  iterationNumber: integer("iteration_number").notNull(),
  generatedImageUrl: varchar("generated_image_url"),
  strategy: jsonb("strategy"),
  userFeedback: jsonb("user_feedback"),
  metrics: jsonb("metrics"),
  isSelected: boolean("is_selected").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export type InsertImageOptimization = typeof imageOptimizations.$inferInsert;
export type ImageOptimization = typeof imageOptimizations.$inferSelect;

export type InsertOptimizationIteration = typeof optimizationIterations.$inferInsert;
export type OptimizationIteration = typeof optimizationIterations.$inferSelect;

export type InsertReview = typeof reviews.$inferInsert;
export type Review = typeof reviews.$inferSelect;

export type InsertTeamMember = typeof teamMembers.$inferInsert;
export type TeamMember = typeof teamMembers.$inferSelect;

export type InsertVideoStoryboard = typeof videoStoryboards.$inferInsert;
export type VideoStoryboard = typeof videoStoryboards.$inferSelect;

export type InsertVideoScene = typeof videoScenes.$inferInsert;
export type VideoScene = typeof videoScenes.$inferSelect;

// Zod schemas
export const insertAnalysisSchema = createInsertSchema(analyses).pick({
  asin: true,
  marketplace: true,
});

export const insertFeedbackMessageSchema = createInsertSchema(feedbackMessages).pick({
  subject: true,
  message: true,
  type: true,
});

export const insertTokenPurchaseSchema = createInsertSchema(tokenPurchases).pick({
  tokensAdded: true,
  amount: true,
});

export const insertErrorReportSchema = createInsertSchema(errorReports).pick({
  subject: true,
  description: true,
  priority: true,
}).extend({
  analysisId: z.number().optional(),
  webhookId: z.string().optional(),
});

// Stripe error tracking table for comprehensive payment debugging
export const stripeErrors = pgTable('stripe_errors', {
  id: serial('id').primaryKey(),
  userId: varchar('user_id'), // May be null for webhook errors without user context
  email: varchar('email'), // Store email for Zapier-created users
  errorType: varchar('error_type').notNull(), // 'payment_intent', 'webhook', 'checkout_session', 'subscription', 'customer_creation'
  errorCode: varchar('error_code'), // Stripe error code
  errorMessage: text('error_message').notNull(),
  endpoint: varchar('endpoint').notNull(), // API endpoint where error occurred
  httpStatus: integer('http_status'), // HTTP status code
  stripeEventId: varchar('stripe_event_id'), // For webhook errors
  stripePaymentIntentId: varchar('stripe_payment_intent_id'),
  stripeSessionId: varchar('stripe_session_id'),
  stripeCustomerId: varchar('stripe_customer_id'),
  requestBody: jsonb('request_body'), // Store request data for debugging
  responseBody: jsonb('response_body'), // Store response data
  webhookBody: jsonb('webhook_body'), // For webhook errors
  metadata: jsonb('metadata'), // Additional context (user agent, IP, etc.)
  resolved: boolean('resolved').default(false),
  resolvedAt: timestamp('resolved_at'),
  resolvedBy: varchar('resolved_by'), // Admin user who resolved it
  resolutionNotes: text('resolution_notes'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Admin announcements table
export const adminAnnouncements = pgTable('admin_announcements', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  message: text('message').notNull(),
  type: text('type').notNull().default('info'), // 'info', 'warning', 'critical', 'update', 'news'
  targetAudience: text('target_audience').notNull().default('all'), // 'all', 'cc_members'
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow()
});

export const insertAdminAnnouncementSchema = createInsertSchema(adminAnnouncements).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});

// User activity tracking table
export const userActivities = pgTable('user_activities', {
  id: serial('id').primaryKey(),
  userId: varchar('user_id').references(() => users.id).notNull(),
  activityType: varchar('activity_type').notNull(), // 'analysis_created', 'analysis_deleted', 'brief_created', 'brief_deleted', 'token_purchase'
  resourceType: varchar('resource_type').notNull(), // 'analysis', 'design_brief', 'token_purchase'
  resourceId: integer('resource_id'), // ID of the analysis, brief, or purchase
  resourceTitle: varchar('resource_title'), // Title or description of the resource
  asin: varchar('asin'), // For analyses
  tokensUsed: integer('tokens_used').default(0), // Tokens consumed/refunded
  metadata: jsonb('metadata').default({}), // Additional data (ASIN, marketplace, etc.)
  createdAt: timestamp('created_at').defaultNow(),
});

export type InsertUserActivity = typeof userActivities.$inferInsert;
export type UserActivity = typeof userActivities.$inferSelect;

// System settings table for admin controls
export const systemSettings = pgTable('system_settings', {
  id: serial('id').primaryKey(),
  settingKey: text('setting_key').unique().notNull(),
  settingValue: text('setting_value').notNull(),
  description: text('description'),
  updatedAt: timestamp('updated_at').defaultNow(),
  updatedBy: varchar('updated_by') // admin user ID
});

export const insertSystemSettingSchema = createInsertSchema(systemSettings).omit({
  id: true,
  updatedAt: true
});

export type InsertAdminAnnouncement = z.infer<typeof insertAdminAnnouncementSchema>;
export type AdminAnnouncement = typeof adminAnnouncements.$inferSelect;

// Stripe error types
export type InsertStripeError = typeof stripeErrors.$inferInsert;
export type StripeError = typeof stripeErrors.$inferSelect;

export const insertStripeErrorSchema = createInsertSchema(stripeErrors).omit({
  id: true,
  createdAt: true,
  resolved: true,
  resolvedAt: true,
  resolvedBy: true,
  resolutionNotes: true,
});

// Feature Requests table for user suggestions
export const featureRequests = pgTable('feature_requests', {
  id: serial('id').primaryKey(),
  userId: varchar('user_id').references(() => users.id), // Allow null for public requests
  title: text('title').notNull(),
  description: text('description').notNull(),
  priority: varchar('priority').notNull().default('medium'), // 'low', 'medium', 'high', 'critical'
  status: varchar('status').notNull().default('pending'), // 'pending', 'reviewing', 'planned', 'in_progress', 'completed', 'rejected'
  productAsin: varchar('product_asin'), // Associated product ASIN if submitted from product page
  source: varchar('source'), // Where the request was submitted from
  adminNotes: text('admin_notes'), // Admin comments or feedback
  upvotes: integer('upvotes').default(0), // Track popularity
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow()
});

export const insertFeatureRequestSchema = createInsertSchema(featureRequests).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  status: true,
  adminNotes: true,
  upvotes: true
});

export type InsertFeatureRequest = z.infer<typeof insertFeatureRequestSchema>;
export type FeatureRequest = typeof featureRequests.$inferSelect;

// Shared Product Analyses table for sharing product development analysis pages
export const sharedProductAnalyses = pgTable('shared_product_analyses', {
  id: serial('id').primaryKey(),
  asin: varchar('asin').notNull().unique(),
  shareId: varchar('share_id').notNull().unique(),
  userId: varchar('user_id').references(() => users.id).notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow()
});

export type InsertSharedProductAnalysis = typeof sharedProductAnalyses.$inferInsert;
export type SharedProductAnalysis = typeof sharedProductAnalyses.$inferSelect;

// Image subscription tables for Main Image Platform integration
export const imageSubscriptions = pgTable('image_subscriptions', {
  id: serial('id').primaryKey(),
  userId: varchar('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  planType: varchar('plan_type', { length: 20 }).notNull(),
  status: varchar('status', { length: 20 }).default('active').notNull(),
  stripeSubscriptionId: varchar('stripe_subscription_id', { length: 255 }),
  monthlyPrice: integer('monthly_price').notNull(), // in cents
  productsIncluded: integer('products_included').notNull(),
  imagesPerMonth: integer('images_per_month').notNull(),
  currentPeriodStart: timestamp('current_period_start'),
  currentPeriodEnd: timestamp('current_period_end'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const imageProjects = pgTable('image_projects', {
  id: serial('id').primaryKey(),
  subscriptionId: integer('subscription_id').references(() => imageSubscriptions.id, { onDelete: 'cascade' }).notNull(),
  productName: varchar('product_name', { length: 255 }).notNull(),
  productAsin: varchar('product_asin', { length: 20 }),
  status: varchar('status', { length: 50 }).default('awaiting_assets').notNull(),
  projectMonth: varchar('project_month', { length: 7 }).notNull(),
  imagesRequested: integer('images_requested').default(2).notNull(),
  imagesDelivered: integer('images_delivered').default(0).notNull(),
  briefNotes: text('brief_notes'),
  deliveryDate: timestamp('delivery_date'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const projectAssets = pgTable('project_assets', {
  id: serial('id').primaryKey(),
  projectId: integer('project_id').references(() => imageProjects.id, { onDelete: 'cascade' }).notNull(),
  fileName: varchar('file_name', { length: 255 }).notNull(),
  filePath: varchar('file_path', { length: 500 }).notNull(),
  fileType: varchar('file_type', { length: 50 }).notNull(), // 'product', 'background', 'logo', 'reference'
  fileSize: integer('file_size').notNull(),
  uploadedAt: timestamp('uploaded_at').defaultNow().notNull(),
});

// Chat-related tables for Master Assistant chatbot
export const chatConversations = pgTable('chat_conversations', {
  id: varchar('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: varchar('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  briefId: integer('brief_id').references(() => designBriefs.id, { onDelete: 'set null' }),
  analysisId: integer('analysis_id').references(() => analyses.id, { onDelete: 'set null' }),
  title: varchar('title', { length: 255 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  lastMessageAt: timestamp('last_message_at').defaultNow().notNull(),
}, (table) => [
  index('idx_chat_conversations_user_id').on(table.userId),
  index('idx_chat_conversations_brief_id').on(table.briefId),
  index('idx_chat_conversations_analysis_id').on(table.analysisId),
  index('idx_chat_conversations_last_message_at').on(table.lastMessageAt),
]);

export const chatMessages = pgTable('chat_messages', {
  id: varchar('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  conversationId: varchar('conversation_id').references(() => chatConversations.id, { onDelete: 'cascade' }).notNull(),
  role: varchar('role', { length: 20 }).notNull(), // 'user', 'assistant', 'system'
  content: text('content').notNull(),
  attachments: jsonb('attachments').default([]), // Array of file attachments {url, name, type, size}
  metadata: jsonb('metadata').default({}), // Additional data like model, tokens used, etc.
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => [
  index('idx_chat_messages_conversation_id').on(table.conversationId),
  index('idx_chat_messages_created_at').on(table.createdAt),
]);

export const chatEdits = pgTable('chat_edits', {
  id: varchar('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  messageId: varchar('message_id').references(() => chatMessages.id, { onDelete: 'cascade' }).notNull(),
  editType: varchar('edit_type', { length: 50 }).notNull(), // 'text_update', 'element_modification', 'image_generation', etc.
  targetId: varchar('target_id'), // ID of the element being edited (briefElement, analysis, etc.)
  previousContent: text('previous_content'),
  newContent: text('new_content'),
  status: varchar('status', { length: 20 }).default('pending').notNull(), // 'pending', 'applied', 'rejected'
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => [
  index('idx_chat_edits_message_id').on(table.messageId),
  index('idx_chat_edits_target_id').on(table.targetId),
  index('idx_chat_edits_status').on(table.status),
]);

// Onboarding tables (Step 3 - Onboarding Flow)
export const onboardingProgress = pgTable('onboarding_progress', {
  id: serial('id').primaryKey(),
  userId: text('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  currentStep: integer('current_step').default(1).notNull(),
  completedSteps: integer('completed_steps').array().default([]),
  businessProfile: jsonb('business_profile').default({}),
  brandGuidelines: jsonb('brand_guidelines').default({}),
  creativePreferences: jsonb('creative_preferences').default({}),
  isCompleted: boolean('is_completed').default(false).notNull(),
  startedAt: timestamp('started_at').defaultNow().notNull(),
  completedAt: timestamp('completed_at'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const brandAssets = pgTable('brand_assets', {
  id: serial('id').primaryKey(),
  userId: text('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  assetType: varchar('asset_type', { length: 20 }).notNull(),
  fileName: varchar('file_name', { length: 255 }),
  filePath: varchar('file_path', { length: 500 }),
  fileSize: integer('file_size'),
  metadata: jsonb('metadata').default({}),
  uploadedAt: timestamp('uploaded_at').defaultNow().notNull(),
});

export const subscriberProducts = pgTable('subscriber_products', {
  id: serial('id').primaryKey(),
  userId: text('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  productName: varchar('product_name', { length: 255 }).notNull(),
  asin: varchar('asin', { length: 20 }),
  marketplace: varchar('marketplace', { length: 10 }).default('US'),
  category: varchar('category', { length: 100 }),
  sellingPoints: text('selling_points').array(),
  targetAudience: text('target_audience'),
  competitors: text('competitors').array(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});



// Schemas for image service
export const insertImageSubscriptionSchema = createInsertSchema(imageSubscriptions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertImageProjectSchema = createInsertSchema(imageProjects).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertProjectAssetSchema = createInsertSchema(projectAssets).omit({
  id: true,
  uploadedAt: true,
});

export type InsertImageSubscription = z.infer<typeof insertImageSubscriptionSchema>;
export type ImageSubscription = typeof imageSubscriptions.$inferSelect;
export type InsertImageProject = z.infer<typeof insertImageProjectSchema>;
export type ImageProject = typeof imageProjects.$inferSelect;
export type InsertProjectAsset = z.infer<typeof insertProjectAssetSchema>;
export type ProjectAsset = typeof projectAssets.$inferSelect;

// Designer workflow tables
export const designers = pgTable('designers', {
  id: serial('id').primaryKey(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  name: varchar('name', { length: 255 }).notNull(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  clickupUserId: varchar('clickup_user_id', { length: 50 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const projectAssignments = pgTable('project_assignments', {
  id: serial('id').primaryKey(),
  projectId: integer('project_id').references(() => imageProjects.id, { onDelete: 'cascade' }).notNull(),
  designerId: integer('designer_id').references(() => designers.id),
  clickupTaskId: varchar('clickup_task_id', { length: 50 }),
  assignedAt: timestamp('assigned_at').defaultNow().notNull(),
  completedAt: timestamp('completed_at'),
});

export const projectDeliverables = pgTable('project_deliverables', {
  id: serial('id').primaryKey(),
  projectId: integer('project_id').references(() => imageProjects.id, { onDelete: 'cascade' }).notNull(),
  designerId: integer('designer_id').references(() => designers.id),
  fileName: varchar('file_name', { length: 255 }).notNull(),
  filePath: varchar('file_path', { length: 500 }).notNull(),
  fileSize: integer('file_size'),
  version: integer('version').default(1).notNull(),
  isRevision: boolean('is_revision').default(false).notNull(),
  revisionNotes: text('revision_notes'),
  uploadedAt: timestamp('uploaded_at').defaultNow().notNull(),
});

export const revisionRequests = pgTable('revision_requests', {
  id: serial('id').primaryKey(),
  projectId: integer('project_id').references(() => imageProjects.id, { onDelete: 'cascade' }).notNull(),
  deliverableId: integer('deliverable_id').references(() => projectDeliverables.id),
  requestedBy: varchar('requested_by', { length: 255 }).references(() => users.id),
  notes: text('notes').notNull(),
  status: varchar('status', { length: 20 }).default('pending').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  completedAt: timestamp('completed_at'),
});

// Keplo Polls tables
export const keploPolls = pgTable("keplo_polls", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  serpImageUrl: varchar("serp_image_url", { length: 500 }).notNull(),
  status: varchar("status", { length: 20 }).notNull().default("active"), // active, completed, cancelled
  totalVotes: integer("total_votes").default(0).notNull(),
  averageRating: decimal("average_rating", { precision: 3, scale: 1 }).default("0"),
  inviteToken: varchar("invite_token", { length: 100 }).unique(),
  pollType: varchar("poll_type", { length: 20 }).default("image").notNull(), // image, serp
  searchQuery: varchar("search_query", { length: 500 }), // For SERP tests
  userProductAsin: varchar("user_product_asin", { length: 20 }), // For SERP tests
  userProductImage: varchar("user_product_image", { length: 500 }), // For SERP tests  
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_keplo_polls_user_id").on(table.userId),
  index("idx_keplo_polls_status").on(table.status),
  index("idx_keplo_polls_invite_token").on(table.inviteToken),
  index("idx_keplo_polls_type").on(table.pollType),
]);

// SERP Test Products - stores products for SERP test polls
export const keploPollSerpProducts = pgTable("keplo_poll_serp_products", {
  id: serial("id").primaryKey(),
  pollId: integer("poll_id").references(() => keploPolls.id, { onDelete: "cascade" }).notNull(),
  position: integer("position").notNull(), // 1-based position in the grid
  asin: varchar("asin", { length: 20 }).notNull(),
  title: varchar("title", { length: 500 }).notNull(),
  price: varchar("price", { length: 20 }).notNull(),
  rating: decimal("rating", { precision: 2, scale: 1 }).notNull(),
  reviewCount: integer("review_count").notNull(),
  imageUrl: varchar("image_url", { length: 500 }).notNull(),
  isPrime: boolean("is_prime").default(false).notNull(),
  isSponsored: boolean("is_sponsored").default(false).notNull(),
  isBestSeller: boolean("is_best_seller").default(false).notNull(),
  isAmazonChoice: boolean("is_amazon_choice").default(false).notNull(),
  isUserProduct: boolean("is_user_product").default(false).notNull(),
  voteCount: integer("vote_count").default(0).notNull(), // Track votes per product
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_keplo_poll_serp_products_poll_id").on(table.pollId),
  index("idx_keplo_poll_serp_products_asin").on(table.asin),
]);

export const keploPollVotes = pgTable("keplo_poll_votes", {
  id: serial("id").primaryKey(),
  pollId: integer("poll_id").references(() => keploPolls.id, { onDelete: "cascade" }).notNull(),
  voterId: varchar("voter_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  rating: integer("rating").notNull(), // 0-10
  comment: text("comment").notNull(), // minimum 100 characters
  selectedProductId: integer("selected_product_id").references(() => keploPollSerpProducts.id, { onDelete: "cascade" }), // For SERP tests
  selectedProductAsin: varchar("selected_product_asin", { length: 20 }), // For tracking which product was selected
  tokenAwarded: boolean("token_awarded").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_keplo_poll_votes_poll_id").on(table.pollId),
  index("idx_keplo_poll_votes_voter_id").on(table.voterId),
  // Ensure one vote per user per poll
  uniqueIndex("idx_keplo_poll_votes_unique").on(table.pollId, table.voterId),
]);

export const keploPollInvites = pgTable("keplo_poll_invites", {
  id: serial("id").primaryKey(),
  pollId: integer("poll_id").references(() => keploPolls.id, { onDelete: "cascade" }).notNull(),
  inviteToken: varchar("invite_token", { length: 100 }).notNull(),
  invitedEmail: varchar("invited_email", { length: 255 }),
  invitedById: varchar("invited_by_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  acceptedAt: timestamp("accepted_at"),
  newUserId: varchar("new_user_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_keplo_poll_invites_poll_id").on(table.pollId),
  index("idx_keplo_poll_invites_token").on(table.inviteToken),
]);

// AI Product Development Assistant conversations
export const aiAssistantConversations = pgTable("ai_assistant_conversations", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  analysisId: integer("analysis_id").references(() => analyses.id),
  title: varchar("title").notNull().default("New Conversation"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// AI Product Development Assistant messages
export const aiAssistantMessages = pgTable("ai_assistant_messages", {
  id: serial("id").primaryKey(),
  conversationId: integer("conversation_id").references(() => aiAssistantConversations.id),
  role: varchar("role").notNull(), // 'user' or 'assistant'
  content: text("content").notNull(),
  metadata: jsonb("metadata"), // Store analysis data context, image generation details, etc.
  generatedImages: jsonb("generated_images"), // Store generated image URLs and prompts
  createdAt: timestamp("created_at").defaultNow(),
});

// Chat-related relations
export const chatConversationsRelations = relations(chatConversations, ({ one, many }) => ({
  user: one(users, { fields: [chatConversations.userId], references: [users.id] }),
  brief: one(designBriefs, { fields: [chatConversations.briefId], references: [designBriefs.id] }),
  analysis: one(analyses, { fields: [chatConversations.analysisId], references: [analyses.id] }),
  messages: many(chatMessages),
}));

export const chatMessagesRelations = relations(chatMessages, ({ one, many }) => ({
  conversation: one(chatConversations, { fields: [chatMessages.conversationId], references: [chatConversations.id] }),
  edits: many(chatEdits),
}));

export const chatEditsRelations = relations(chatEdits, ({ one }) => ({
  message: one(chatMessages, { fields: [chatEdits.messageId], references: [chatMessages.id] }),
}));

// Designer schemas
export const insertDesignerSchema = createInsertSchema(designers).omit({
  id: true,
  createdAt: true,
});

export const insertProjectAssignmentSchema = createInsertSchema(projectAssignments).omit({
  id: true,
  assignedAt: true,
});

export const insertProjectDeliverableSchema = createInsertSchema(projectDeliverables).omit({
  id: true,
  uploadedAt: true,
});

export const insertRevisionRequestSchema = createInsertSchema(revisionRequests).omit({
  id: true,
  createdAt: true,
});

export const insertContentRevisionSchema = createInsertSchema(contentRevisions).omit({
  id: true,
  createdAt: true,
  lastUpdated: true,
});

export type InsertDesigner = z.infer<typeof insertDesignerSchema>;
export type Designer = typeof designers.$inferSelect;
export type InsertProjectAssignment = z.infer<typeof insertProjectAssignmentSchema>;
export type ProjectAssignment = typeof projectAssignments.$inferSelect;
export type InsertProjectDeliverable = z.infer<typeof insertProjectDeliverableSchema>;
export type ProjectDeliverable = typeof projectDeliverables.$inferSelect;
export type InsertRevisionRequest = z.infer<typeof insertRevisionRequestSchema>;
export type RevisionRequest = typeof revisionRequests.$inferSelect;
export type InsertContentRevision = z.infer<typeof insertContentRevisionSchema>;
export type ContentRevision = typeof contentRevisions.$inferSelect;

// Image annotation schemas and types
export const insertImageAnnotationSchema = createInsertSchema(imageAnnotations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertImageAnnotation = z.infer<typeof insertImageAnnotationSchema>;
export type ImageAnnotation = typeof imageAnnotations.$inferSelect;

// Brand Guidelines schemas and types
export const insertBrandGuidelinesSchema = createInsertSchema(brandGuidelines).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertBrandGuidelines = z.infer<typeof insertBrandGuidelinesSchema>;
export type BrandGuidelines = typeof brandGuidelines.$inferSelect;

// Comment author schemas and types
export const insertCommentAuthorSchema = createInsertSchema(commentAuthors).omit({
  id: true,
  sessionToken: true,
  createdAt: true,
});

export type InsertCommentAuthor = z.infer<typeof insertCommentAuthorSchema>;
export type CommentAuthor = typeof commentAuthors.$inferSelect;

// Brief comment schemas and types
export const insertBriefCommentSchema = createInsertSchema(briefComments).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertBriefComment = z.infer<typeof insertBriefCommentSchema>;
export type BriefComment = typeof briefComments.$inferSelect;

// Onboarding schemas
export const insertOnboardingProgressSchema = createInsertSchema(onboardingProgress).omit({
  id: true,
  startedAt: true,
  updatedAt: true,
});

export const insertBrandAssetSchema = createInsertSchema(brandAssets).omit({
  id: true,
  uploadedAt: true,
});

export const insertSubscriberProductSchema = createInsertSchema(subscriberProducts).omit({
  id: true,
  createdAt: true,
});

export type InsertOnboardingProgress = z.infer<typeof insertOnboardingProgressSchema>;
export type OnboardingProgress = typeof onboardingProgress.$inferSelect;
export type InsertBrandAsset = z.infer<typeof insertBrandAssetSchema>;
export type BrandAsset = typeof brandAssets.$inferSelect;
export type InsertSubscriberProduct = z.infer<typeof insertSubscriberProductSchema>;
export type SubscriberProduct = typeof subscriberProducts.$inferSelect;

// Analysis type data schemas
export const insertAnalysisTypeDataSchema = createInsertSchema(analysisTypeData).omit({
  id: true,
  receivedAt: true,
});

export type InsertAnalysisTypeData = z.infer<typeof insertAnalysisTypeDataSchema>;
export type AnalysisTypeData = typeof analysisTypeData.$inferSelect;

// AI Assistant schemas
export const insertAiAssistantConversationSchema = createInsertSchema(aiAssistantConversations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAiAssistantMessageSchema = createInsertSchema(aiAssistantMessages).omit({
  id: true,
  createdAt: true,
});

export type InsertAiAssistantConversation = z.infer<typeof insertAiAssistantConversationSchema>;
export type AiAssistantConversation = typeof aiAssistantConversations.$inferSelect;
export type InsertAiAssistantMessage = z.infer<typeof insertAiAssistantMessageSchema>;
export type AiAssistantMessage = typeof aiAssistantMessages.$inferSelect;

// Chat-related types
export type InsertChatConversation = typeof chatConversations.$inferInsert;
export type ChatConversation = typeof chatConversations.$inferSelect;

export type InsertChatMessage = typeof chatMessages.$inferInsert;
export type ChatMessage = typeof chatMessages.$inferSelect;

export type InsertChatEdit = typeof chatEdits.$inferInsert;
export type ChatEdit = typeof chatEdits.$inferSelect;

// Keplo Polls schemas and types
export const insertKeploPollSchema = createInsertSchema(keploPolls).omit({
  id: true,
  totalVotes: true,
  averageRating: true,
  inviteToken: true,
  completedAt: true,
  createdAt: true,
  updatedAt: true,
});

export const insertKeploPollSerpProductSchema = createInsertSchema(keploPollSerpProducts).omit({
  id: true,
  voteCount: true,
  createdAt: true,
});

export const insertKeploPollVoteSchema = createInsertSchema(keploPollVotes).omit({
  id: true,
  tokenAwarded: true,
  createdAt: true,
}).extend({
  rating: z.number().min(0).max(10),
  comment: z.string().min(100, "Comment must be at least 100 characters"),
});

export const insertKeploPollInviteSchema = createInsertSchema(keploPollInvites).omit({
  id: true,
  acceptedAt: true,
  newUserId: true,
  createdAt: true,
});

export type InsertKeploPoll = z.infer<typeof insertKeploPollSchema>;
export type KeploPoll = typeof keploPolls.$inferSelect;
export type InsertKeploPollSerpProduct = z.infer<typeof insertKeploPollSerpProductSchema>;
export type KeploPollSerpProduct = typeof keploPollSerpProducts.$inferSelect;
export type InsertKeploPollVote = z.infer<typeof insertKeploPollVoteSchema>;
export type KeploPollVote = typeof keploPollVotes.$inferSelect;
export type InsertKeploPollInvite = z.infer<typeof insertKeploPollInviteSchema>;
export type KeploPollInvite = typeof keploPollInvites.$inferSelect;

// Forum Posts table
export const forumPosts = pgTable("forum_posts", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  title: varchar("title", { length: 500 }).notNull(),
  content: text("content").notNull(),
  imageUrls: text("image_urls").array().notNull().default(sql`ARRAY[]::text[]`), // Array of image URLs
  links: text("links").array().notNull().default(sql`ARRAY[]::text[]`), // Array of external links
  category: varchar("category", { length: 100 }).default("general"), // Category/tag
  viewCount: integer("view_count").default(0).notNull(),
  isLocked: boolean("is_locked").default(false).notNull(),
  isPinned: boolean("is_pinned").default(false).notNull(),
  editedAt: timestamp("edited_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_forum_posts_user_id").on(table.userId),
  index("idx_forum_posts_category").on(table.category),
  index("idx_forum_posts_created_at").on(table.createdAt),
  index("idx_forum_posts_pinned").on(table.isPinned),
]);

// Forum Comments table with nested replies support
export const forumComments = pgTable("forum_comments", {
  id: serial("id").primaryKey(),
  postId: integer("post_id").references(() => forumPosts.id, { onDelete: "cascade" }).notNull(),
  userId: varchar("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  parentId: integer("parent_id").references((): any => forumComments.id, { onDelete: "cascade" }), // For nested replies
  content: text("content").notNull(),
  imageUrls: text("image_urls").array().notNull().default(sql`ARRAY[]::text[]`), // Array of image URLs
  editedAt: timestamp("edited_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_forum_comments_post_id").on(table.postId),
  index("idx_forum_comments_user_id").on(table.userId),
  index("idx_forum_comments_parent_id").on(table.parentId),
  index("idx_forum_comments_created_at").on(table.createdAt),
]);

// Forum Post Votes table
export const forumPostVotes = pgTable("forum_post_votes", {
  id: serial("id").primaryKey(),
  postId: integer("post_id").references(() => forumPosts.id, { onDelete: "cascade" }).notNull(),
  userId: varchar("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  voteType: varchar("vote_type", { length: 10 }).notNull(), // 'up' or 'down'
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("idx_forum_post_votes_post_id").on(table.postId),
  index("idx_forum_post_votes_user_id").on(table.userId),
  uniqueIndex("idx_forum_post_votes_unique").on(table.postId, table.userId), // One vote per user per post
]);

// Forum Comment Votes table
export const forumCommentVotes = pgTable("forum_comment_votes", {
  id: serial("id").primaryKey(),
  commentId: integer("comment_id").references(() => forumComments.id, { onDelete: "cascade" }).notNull(),
  userId: varchar("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  voteType: varchar("vote_type", { length: 10 }).notNull(), // 'up' or 'down'
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("idx_forum_comment_votes_comment_id").on(table.commentId),
  index("idx_forum_comment_votes_user_id").on(table.userId),
  uniqueIndex("idx_forum_comment_votes_unique").on(table.commentId, table.userId), // One vote per user per comment
]);

// Admin Audit Logs table for tracking all admin actions
export const adminAuditLogs = pgTable("admin_audit_logs", {
  id: serial("id").primaryKey(),
  adminId: varchar("admin_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  action: varchar("action", { length: 100 }).notNull(), // delete_poll, delete_vote, update_poll_status
  targetType: varchar("target_type", { length: 50 }).notNull(), // poll, vote
  targetId: varchar("target_id", { length: 255 }).notNull(), // ID of the affected entity
  details: jsonb("details").notNull().default({}), // Additional context like old values, vote count, etc.
  ipAddress: varchar("ip_address", { length: 45 }), // Support IPv6 addresses
  userAgent: text("user_agent"), // Browser/client info
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("idx_admin_audit_logs_admin_created").on(table.adminId, table.createdAt),
  index("idx_admin_audit_logs_action").on(table.action),
  index("idx_admin_audit_logs_target").on(table.targetType, table.targetId),
]);

// Admin Audit Log schemas and types
export const insertAdminAuditLogSchema = createInsertSchema(adminAuditLogs).omit({
  id: true,
  createdAt: true,
});

export type InsertAdminAuditLog = z.infer<typeof insertAdminAuditLogSchema>;
export type AdminAuditLog = typeof adminAuditLogs.$inferSelect;

// Forum schemas and types
export const insertForumPostSchema = createInsertSchema(forumPosts).omit({
  id: true,
  viewCount: true,
  isLocked: true,
  isPinned: true,
  editedAt: true,
  createdAt: true,
  updatedAt: true,
});

export const insertForumCommentSchema = createInsertSchema(forumComments).omit({
  id: true,
  editedAt: true,
  createdAt: true,
  updatedAt: true,
});

export const insertForumPostVoteSchema = createInsertSchema(forumPostVotes).omit({
  id: true,
  createdAt: true,
});

export const insertForumCommentVoteSchema = createInsertSchema(forumCommentVotes).omit({
  id: true,
  createdAt: true,
});

export type InsertForumPost = z.infer<typeof insertForumPostSchema>;
export type ForumPost = typeof forumPosts.$inferSelect;
export type InsertForumComment = z.infer<typeof insertForumCommentSchema>;
export type ForumComment = typeof forumComments.$inferSelect;
export type InsertForumPostVote = z.infer<typeof insertForumPostVoteSchema>;
export type ForumPostVote = typeof forumPostVotes.$inferSelect;
export type InsertForumCommentVote = z.infer<typeof insertForumCommentVoteSchema>;
export type ForumCommentVote = typeof forumCommentVotes.$inferSelect;

// Double Your Conversion Challenge participants
export const challengeParticipants = pgTable("challenge_participants", {
  id: serial("id").primaryKey(),
  email: varchar("email").notNull(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  goals: text("goals"),
  userId: varchar("user_id").references(() => users.id, { onDelete: "set null" }),
  selectedAsin: varchar("selected_asin"),
  marketplace: varchar("marketplace").default("us"),
  currentMonth: integer("current_month").default(1), // 1=January (Main Image), 2=February (Title), 3=March (Listing Images), 4=April (A+)
  onboardingCompleted: boolean("onboarding_completed").default(false),
  enrolledAt: timestamp("enrolled_at").defaultNow(),
  lastAccessedAt: timestamp("last_accessed_at"),
  verificationStatus: varchar("verification_status").default("pending"), // pending, verified, timeout
  verificationStartedAt: timestamp("verification_started_at"),
  reminderEmailsSent: integer("reminder_emails_sent").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_challenge_participants_email").on(table.email),
  index("idx_challenge_participants_user_id").on(table.userId),
  uniqueIndex("idx_challenge_participants_email_unique").on(table.email),
]);

// Challenge participant schemas and types
export const insertChallengeParticipantSchema = createInsertSchema(challengeParticipants).omit({
  id: true,
  currentMonth: true,
  onboardingCompleted: true,
  enrolledAt: true,
  lastAccessedAt: true,
  verificationStatus: true,
  verificationStartedAt: true,
  reminderEmailsSent: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertChallengeParticipant = z.infer<typeof insertChallengeParticipantSchema>;
export type ChallengeParticipant = typeof challengeParticipants.$inferSelect;

// Main Image Ideas Generator - Generation Jobs
export const mainImageJobs = pgTable("main_image_jobs", {
  id: varchar("id").primaryKey().notNull(), // UUID for job tracking
  userId: varchar("user_id").notNull().references(() => users.id),
  analysisId: integer("analysis_id").references(() => analyses.id),
  briefId: integer("brief_id").references(() => designBriefs.id),
  type: varchar("type").notNull(), // 'ideas' | 'hq_images'
  status: varchar("status").notNull().default("pending"), // pending, processing, completed, failed
  progress: integer("progress").default(0), // 0-100
  stage: varchar("stage"), // Current stage description
  input: jsonb("input"), // currentImageUrl, productData, analysisResults
  result: jsonb("result"), // ideas[] or hqImages[]
  error: text("error"),
  sessionId: varchar("session_id"), // For WebSocket connection
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_main_image_jobs_user_id").on(table.userId),
  index("idx_main_image_jobs_status").on(table.status),
]);

// Main Image Ideas - Individual improvement ideas
export const mainImageIdeas = pgTable("main_image_ideas", {
  id: varchar("id").primaryKey().notNull(), // UUID
  jobId: varchar("job_id").notNull().references(() => mainImageJobs.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id),
  analysisId: integer("analysis_id").references(() => analyses.id),
  rank: integer("rank").notNull(), // 1-5
  ideaName: varchar("idea_name").notNull(),
  sopRulesApplied: jsonb("sop_rules_applied"), // [1, 3, 11]
  conceptDescription: text("concept_description"),
  whyHighImpact: text("why_high_impact"),
  implementationType: varchar("implementation_type"), // 'reshoot' | 'composite' | 'full_cgi'
  difficulty: varchar("difficulty"), // 'easy' | 'medium' | 'hard'
  imageGenerationPrompt: text("image_generation_prompt"),
  previewImageUrl: varchar("preview_image_url"), // Low-res preview (512x512)
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_main_image_ideas_job_id").on(table.jobId),
  index("idx_main_image_ideas_user_id").on(table.userId),
]);

// Main Image HQ Images - High quality generated images
export const mainImageHqImages = pgTable("main_image_hq_images", {
  id: varchar("id").primaryKey().notNull(), // UUID
  ideaId: varchar("idea_id").notNull().references(() => mainImageIdeas.id, { onDelete: "cascade" }),
  jobId: varchar("job_id").notNull().references(() => mainImageJobs.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id),
  imageUrl: varchar("image_url").notNull(),
  prompt: text("prompt"),
  size: varchar("size").default("1024x1024"),
  quality: varchar("quality").default("high"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_main_image_hq_images_idea_id").on(table.ideaId),
  index("idx_main_image_hq_images_job_id").on(table.jobId),
]);

// Main Image Jobs schemas and types
export const insertMainImageJobSchema = createInsertSchema(mainImageJobs).omit({
  createdAt: true,
  updatedAt: true,
});

export const insertMainImageIdeaSchema = createInsertSchema(mainImageIdeas).omit({
  createdAt: true,
});

export const insertMainImageHqImageSchema = createInsertSchema(mainImageHqImages).omit({
  createdAt: true,
});

export type InsertMainImageJob = z.infer<typeof insertMainImageJobSchema>;
export type MainImageJob = typeof mainImageJobs.$inferSelect;
export type InsertMainImageIdea = z.infer<typeof insertMainImageIdeaSchema>;
export type MainImageIdea = typeof mainImageIdeas.$inferSelect;
export type InsertMainImageHqImage = z.infer<typeof insertMainImageHqImageSchema>;
export type MainImageHqImage = typeof mainImageHqImages.$inferSelect;

// Support Tickets - User support requests tracked for admin review
export const supportTickets = pgTable("support_tickets", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id"), // Optional - guests can submit too
  email: varchar("email").notNull(),
  userName: varchar("user_name"),
  subject: varchar("subject").notNull(),
  message: text("message").notNull(),
  status: varchar("status").notNull().default("pending"), // pending, resolved, snoozed
  snoozedUntil: timestamp("snoozed_until"), // When to show the ticket again
  resolvedAt: timestamp("resolved_at"),
  resolvedBy: varchar("resolved_by"), // Admin who resolved
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_support_tickets_status").on(table.status),
  index("idx_support_tickets_user_id").on(table.userId),
]);

export const projectFoldersRelations = relations(projectFolders, ({ one, many }) => ({
  user: one(users, { fields: [projectFolders.userId], references: [users.id] }),
}));

export const insertSupportTicketSchema = createInsertSchema(supportTickets).omit({
  id: true,
  status: true,
  snoozedUntil: true,
  resolvedAt: true,
  resolvedBy: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertSupportTicket = z.infer<typeof insertSupportTicketSchema>;
export type SupportTicket = typeof supportTickets.$inferSelect;

// Custom KW Research schemas and types
export const insertCustomKwResearchRequestSchema = createInsertSchema(customKwResearchRequests).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertCustomKwResearchRequest = z.infer<typeof insertCustomKwResearchRequestSchema>;
export type CustomKwResearchRequest = typeof customKwResearchRequests.$inferSelect;

// Creative Direction Versions schemas and types
export const insertCreativeDirectionVersionSchema = createInsertSchema(creativeDirectionVersions).omit({
  id: true,
  createdAt: true,
});

export type InsertCreativeDirectionVersion = z.infer<typeof insertCreativeDirectionVersionSchema>;
export type CreativeDirectionVersion = typeof creativeDirectionVersions.$inferSelect;

export const insertProjectFolderSchema = createInsertSchema(projectFolders).omit({
  id: true,
  archived: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertProjectFolder = z.infer<typeof insertProjectFolderSchema>;
export type ProjectFolder = typeof projectFolders.$inferSelect;

// Saved Ideas schemas and types
export const insertSavedIdeaSchema = createInsertSchema(savedIdeas).omit({
  id: true,
  createdAt: true,
});

export type InsertSavedIdea = z.infer<typeof insertSavedIdeaSchema>;
export type SavedIdea = typeof savedIdeas.$inferSelect;

// Element Feedback History for Generate Ideas prompt
export const elementFeedbackHistory = pgTable("element_feedback_history", {
  id: serial("id").primaryKey(),
  elementId: integer("element_id").notNull().references(() => briefElements.id, { onDelete: 'cascade' }),
  feedback: text("feedback").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_element_feedback_history_element").on(table.elementId),
  index("idx_element_feedback_history_created").on(table.createdAt),
]);

export const insertElementFeedbackHistorySchema = createInsertSchema(elementFeedbackHistory).omit({
  id: true,
  createdAt: true,
});

export type InsertElementFeedbackHistory = z.infer<typeof insertElementFeedbackHistorySchema>;
export type ElementFeedbackHistory = typeof elementFeedbackHistory.$inferSelect;

export const editReferenceImages = pgTable("edit_reference_images", {
  id: serial("id").primaryKey(),
  briefId: integer("brief_id").notNull(),
  elementId: integer("element_id"),
  userId: varchar("user_id").notNull(),
  imageUrl: varchar("image_url").notNull(),
  originalFilename: varchar("original_filename"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_edit_reference_images_brief").on(table.briefId),
]);

export const insertEditReferenceImageSchema = createInsertSchema(editReferenceImages).omit({
  id: true,
  createdAt: true,
});

export type InsertEditReferenceImage = z.infer<typeof insertEditReferenceImageSchema>;
export type EditReferenceImage = typeof editReferenceImages.$inferSelect;

export const referenceImages = pgTable("reference_images", {
  id: serial("id").primaryKey(),
  briefId: integer("brief_id").notNull(),
  scope: varchar("scope").notNull(),
  elementId: integer("element_id"),
  imageUrl: varchar("image_url").notNull(),
  s3Key: varchar("s3_key"),
  originalFilename: varchar("original_filename"),
  userId: varchar("user_id").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_reference_images_brief_scope").on(table.briefId, table.scope),
  index("idx_reference_images_user").on(table.userId),
]);

export const insertReferenceImageSchema = createInsertSchema(referenceImages).omit({
  id: true,
  createdAt: true,
});

export type InsertReferenceImage = z.infer<typeof insertReferenceImageSchema>;
export type ReferenceImage = typeof referenceImages.$inferSelect;

export const editInstructionsHistory = pgTable("edit_instructions_history", {
  id: serial("id").primaryKey(),
  briefId: integer("brief_id").notNull(),
  elementId: integer("element_id").notNull(),
  userId: varchar("user_id").notNull(),
  instructions: text("instructions").notNull(),
  imageUrl: varchar("image_url"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_edit_instructions_history_element").on(table.elementId),
  index("idx_edit_instructions_history_brief").on(table.briefId),
]);

export const insertEditInstructionsHistorySchema = createInsertSchema(editInstructionsHistory).omit({
  id: true,
  createdAt: true,
});

export type InsertEditInstructionsHistory = z.infer<typeof insertEditInstructionsHistorySchema>;
export type EditInstructionsHistory = typeof editInstructionsHistory.$inferSelect;

// CC Applications table - Conversion Club membership applications
export const ccApplications = pgTable("cc_applications", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  amazonStoreUrl: varchar("amazon_store_url", { length: 500 }).notNull(),
  monthlyRevenueRange: varchar("monthly_revenue_range", { length: 100 }).notNull(),
  asinCount: varchar("asin_count", { length: 50 }).notNull(),
  biggestChallenge: text("biggest_challenge").notNull(),
  whyJoin: text("why_join").notNull(),
  status: varchar("status", { length: 30 }).notNull().default("pending"),
  adminNotes: text("admin_notes"),
  decidedBy: varchar("decided_by").references(() => users.id),
  decidedAt: timestamp("decided_at"),
  waitlistPosition: integer("waitlist_position"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_cc_applications_email").on(table.email),
  index("idx_cc_applications_status").on(table.status),
  index("idx_cc_applications_created_at").on(table.createdAt),
  index("idx_cc_applications_waitlist_pos").on(table.waitlistPosition),
]);

// CC Access Invites table - invite tokens for approved applicants
export const ccAccessInvites = pgTable("cc_access_invites", {
  id: serial("id").primaryKey(),
  applicationId: integer("application_id").references(() => ccApplications.id, { onDelete: "cascade" }).notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  token: varchar("token", { length: 100 }).notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  usedAt: timestamp("used_at"),
  seatReserved: boolean("seat_reserved").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("idx_cc_access_invites_token").on(table.token),
  index("idx_cc_access_invites_email").on(table.email),
  index("idx_cc_access_invites_application").on(table.applicationId),
  index("idx_cc_access_invites_expires").on(table.expiresAt),
]);

// CC Capacity table - tracks membership capacity
export const ccCapacity = pgTable("cc_capacity", {
  id: serial("id").primaryKey(),
  maxMembers: integer("max_members").notNull().default(100),
  reservedSeats: integer("reserved_seats").notNull().default(0),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const ccReports = pgTable("cc_reports", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  asin: varchar("asin").notNull(),
  marketplace: varchar("marketplace").notNull().default("US"),
  title: varchar("title"),
  status: varchar("status").notNull().default("draft"),
  analysisUrl: varchar("analysis_url"),
  briefUrl: varchar("brief_url"),
  loomUrl: varchar("loom_url"),
  pdfUrl: varchar("pdf_url"),
  adminNotes: text("admin_notes"),
  submittedAt: timestamp("submitted_at").defaultNow(),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_cc_reports_user_id").on(table.userId),
  index("idx_cc_reports_status").on(table.status),
  index("idx_cc_reports_submitted_at").on(table.submittedAt),
]);

export const ccReportsRelations = relations(ccReports, ({ one }) => ({
  user: one(users, { fields: [ccReports.userId], references: [users.id] }),
}));

export const ccResources = pgTable("cc_resources", {
  id: serial("id").primaryKey(),
  title: varchar("title").notNull(),
  description: text("description"),
  resourceType: varchar("resource_type").notNull(),
  category: varchar("category").notNull(),
  content: text("content"),
  externalUrl: varchar("external_url"),
  thumbnailUrl: varchar("thumbnail_url"),
  visibility: varchar("visibility").notNull().default("members"),
  status: varchar("status").notNull().default("draft"),
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_cc_resources_category").on(table.category),
  index("idx_cc_resources_type").on(table.resourceType),
  index("idx_cc_resources_visibility").on(table.visibility),
  index("idx_cc_resources_status").on(table.status),
]);

export const ccBookmarks = pgTable("cc_bookmarks", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  resourceId: integer("resource_id").references(() => ccResources.id, { onDelete: "cascade" }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  uniqueIndex("idx_cc_bookmarks_user_resource").on(table.userId, table.resourceId),
  index("idx_cc_bookmarks_user").on(table.userId),
]);

export const ccWebhookEvents = pgTable("cc_webhook_events", {
  id: serial("id").primaryKey(),
  stripeEventId: varchar("stripe_event_id").notNull().unique(),
  eventType: varchar("event_type").notNull(),
  userId: varchar("user_id"),
  subscriptionId: varchar("subscription_id"),
  payload: jsonb("payload").default({}),
  processedAt: timestamp("processed_at").defaultNow(),
}, (table) => [
  index("idx_cc_webhook_events_stripe_event").on(table.stripeEventId),
  index("idx_cc_webhook_events_user").on(table.userId),
]);

// CC Application schemas
export const insertCcApplicationSchema = createInsertSchema(ccApplications).omit({
  id: true,
  status: true,
  adminNotes: true,
  decidedBy: true,
  decidedAt: true,
  waitlistPosition: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCcAccessInviteSchema = createInsertSchema(ccAccessInvites).omit({
  id: true,
  usedAt: true,
  createdAt: true,
});

export const insertCcReportSchema = createInsertSchema(ccReports).omit({
  id: true,
  status: true,
  adminNotes: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCcResourceSchema = createInsertSchema(ccResources).omit({
  id: true,
  sortOrder: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertCcApplication = z.infer<typeof insertCcApplicationSchema>;
export type CcApplication = typeof ccApplications.$inferSelect;

export type CcAccessInvite = typeof ccAccessInvites.$inferSelect;
export type InsertCcAccessInvite = z.infer<typeof insertCcAccessInviteSchema>;

export type CcCapacityRow = typeof ccCapacity.$inferSelect;
export type CcCapacity = typeof ccCapacity.$inferSelect;

export type CcReport = typeof ccReports.$inferSelect;
export type InsertCcReport = z.infer<typeof insertCcReportSchema>;

export type CcResource = typeof ccResources.$inferSelect;
export type InsertCcResource = z.infer<typeof insertCcResourceSchema>;

export type CcBookmark = typeof ccBookmarks.$inferSelect;

export type CcWebhookEvent = typeof ccWebhookEvents.$inferSelect;

// CC Community Forum
export const CC_FORUM_CATEGORIES = [
  'listing-images',
  'copy-content',
  'ab-testing',
  'data-analytics',
  'general-discussion',
  'wins-case-studies',
] as const;

export const CC_FORUM_CATEGORY_LABELS: Record<string, string> = {
  'listing-images': 'Listing Images',
  'copy-content': 'Copy & Content',
  'ab-testing': 'A/B Testing',
  'data-analytics': 'Data & Analytics',
  'general-discussion': 'General Discussion',
  'wins-case-studies': 'Wins & Case Studies',
};

export const ccContentFlags = pgTable("cc_content_flags", {
  id: serial("id").primaryKey(),
  reporterId: varchar("reporter_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  contentType: varchar("content_type", { length: 20 }).notNull(),
  contentId: integer("content_id").notNull(),
  reason: text("reason").notNull(),
  status: varchar("status", { length: 20 }).default("pending").notNull(),
  resolvedBy: varchar("resolved_by").references(() => users.id),
  resolvedAt: timestamp("resolved_at"),
  resolutionNote: text("resolution_note"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("idx_cc_content_flags_reporter").on(table.reporterId),
  index("idx_cc_content_flags_content").on(table.contentType, table.contentId),
  index("idx_cc_content_flags_status").on(table.status),
]);

export const insertCcContentFlagSchema = createInsertSchema(ccContentFlags).omit({
  id: true,
  status: true,
  resolvedBy: true,
  resolvedAt: true,
  resolutionNote: true,
  createdAt: true,
});

export type InsertCcContentFlag = z.infer<typeof insertCcContentFlagSchema>;
export type CcContentFlag = typeof ccContentFlags.$inferSelect;

// CC Notifications table
export const ccNotifications = pgTable("cc_notifications", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  type: varchar("type").notNull(),
  referenceType: varchar("reference_type"),
  referenceId: integer("reference_id"),
  title: varchar("title").notNull(),
  message: text("message"),
  isRead: boolean("is_read").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("idx_cc_notifications_user_id").on(table.userId),
  index("idx_cc_notifications_user_read").on(table.userId, table.isRead),
  index("idx_cc_notifications_created_at").on(table.createdAt),
]);

export const ccNotificationsRelations = relations(ccNotifications, ({ one }) => ({
  user: one(users, { fields: [ccNotifications.userId], references: [users.id] }),
}));

export const insertCcNotificationSchema = createInsertSchema(ccNotifications).omit({
  id: true,
  isRead: true,
  createdAt: true,
});

export type CcNotification = typeof ccNotifications.$inferSelect;
export type InsertCcNotification = z.infer<typeof insertCcNotificationSchema>;
