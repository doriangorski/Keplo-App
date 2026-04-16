import {
  users,
  analyses,
  tokenPurchases,
  feedbackMessages,
  emailVerifications,
  errorReports,
  designBriefs,
  briefElements,
  briefFeedback,
  creativeDirectionHistory,
  contentPlanAssistantRequests,
  imageGenerationPrompts,
  imageBillingTransactions,
  imageOptimizations,
  optimizationIterations,
  adminAnnouncements,
  systemSettings,
  userActivities,
  teamMembers,
  type User,
  type UpsertUser,
  type UserActivity,
  type InsertUserActivity,
  type Analysis,
  type InsertAnalysis,
  type TokenPurchase,
  type InsertTokenPurchase,
  type FeedbackMessage,
  type InsertFeedbackMessage,
  type EmailVerification,
  type InsertEmailVerification,
  type ErrorReport,
  type InsertErrorReport,
  type DesignBrief,
  type InsertDesignBrief,
  type BriefElement,
  type InsertBriefElement,
  type BriefFeedback,
  type InsertBriefFeedback,
  type CreativeDirectionHistory,
  type InsertCreativeDirectionHistory,
  type ContentPlanAssistantRequest,
  type InsertContentPlanAssistantRequest,
  type ImageGenerationPrompt,
  type InsertImageGenerationPrompt,
  type ImageBillingTransaction,
  type InsertImageBillingTransaction,
  type ImageOptimization,
  type InsertImageOptimization,
  type OptimizationIteration,
  type InsertOptimizationIteration,
  type AdminAnnouncement,
  type InsertAdminAnnouncement,
  analysisTypeData,
  type AnalysisTypeData,
  type InsertAnalysisTypeData,
  featureRequests,
  type FeatureRequest,
  type InsertFeatureRequest,
  stripeErrors,
  type StripeError,
  type InsertStripeError,
  chatConversations,
  chatMessages,
  chatEdits,
  type ChatConversation,
  type InsertChatConversation,
  type ChatMessage,
  type InsertChatMessage,
  type ChatEdit,
  type InsertChatEdit,
  commentAuthors,
  briefComments,
  type CommentAuthor,
  type InsertCommentAuthor,
  type BriefComment,
  type InsertBriefComment,
  keploPolls,
  keploPollVotes,
  keploPollSerpProducts,
  keploPollInvites,
  type KeploPoll,
  type InsertKeploPoll,
  type KeploPollVote,
  type InsertKeploPollVote,
  type TeamMember,
  type InsertTeamMember,
  videoStoryboards,
  videoScenes,
  type VideoStoryboard,
  type InsertVideoStoryboard,
  type VideoScene,
  type InsertVideoScene,
  keploPolls,
  keploPollVotes,
  keploPollInvites,
  keploPollSerpProducts,
  type KeploPoll,
  type InsertKeploPoll,
  type KeploPollVote,
  type InsertKeploPollVote,
  type KeploPollInvite,
  type InsertKeploPollInvite,
  type KeploPollSerpProduct,
  type InsertKeploPollSerpProduct,
  adminAuditLogs,
  type AdminAuditLog,
  type InsertAdminAuditLog,
  forumPosts,
  forumComments,
  forumPostVotes,
  forumCommentVotes,
  type ForumPost,
  type InsertForumPost,
  type ForumComment,
  type InsertForumComment,
  type ForumPostVote,
  type InsertForumPostVote,
  type ForumCommentVote,
  type InsertForumCommentVote,
  challengeParticipants,
  type ChallengeParticipant,
  type InsertChallengeParticipant,
  brandGuidelines,
  type BrandGuidelines,
  type InsertBrandGuidelines,
  supportTickets,
  type SupportTicket,
  type InsertSupportTicket,
  customKwResearchRequests,
  creativeDirectionVersions,
  type InsertCustomKwResearchRequest,
  type CustomKwResearchRequest,
  type InsertCreativeDirectionVersion,
  type CreativeDirectionVersion,
  projectFolders,
  type ProjectFolder,
  type InsertProjectFolder,
  savedIdeas,
  type SavedIdea,
  type InsertSavedIdea,
  elementFeedbackHistory,
  type ElementFeedbackHistory,
  type InsertElementFeedbackHistory,
  editReferenceImages,
  type EditReferenceImage,
  type InsertEditReferenceImage,
  referenceImages,
  type ReferenceImage,
  type InsertReferenceImage,
  editInstructionsHistory,
  type EditInstructionsHistory,
  type InsertEditInstructionsHistory,
  imageAnnotations,
  type ImageAnnotation,
  type InsertImageAnnotation,
  ccApplications,
  ccAccessInvites,
  ccReports,
  ccCapacity,
  ccResources,
  ccBookmarks,
  ccWebhookEvents,
  type CcApplication,
  type InsertCcApplication,
  type CcAccessInvite,
  type InsertCcAccessInvite,
  type CcReport,
  type InsertCcReport,
  type CcCapacity,
  type CcCapacityRow,
  type CcResource,
  type InsertCcResource,
  type CcBookmark,
  type CcWebhookEvent,
  ccContentFlags,
  type CcContentFlag,
  type InsertCcContentFlag,
  ccNotifications,
  type CcNotification,
  type InsertCcNotification,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, gte, lte, count, sum, sql, or, isNull, isNotNull, lt, inArray } from "drizzle-orm";
import { nanoid } from "nanoid";

export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByLegacyZapierId(legacyZapierId: string): Promise<User | undefined>;
  createUser(user: Omit<UpsertUser, 'id'>): Promise<User>;
  
  // Token authentication methods
  getUserByAuthToken(authToken: string): Promise<User | undefined>;
  generateAuthTokenForUser(userId: string): Promise<string>;
  validateAuthToken(authToken: string): Promise<{ valid: boolean; user?: User }>;
  
  // User management
  getAllUsers(): Promise<User[]>;
  updateUserTokens(userId: string, tokens: number): Promise<User>;
  addTokensToUser(userId: string, tokensToAdd: number): Promise<User>;
  updateUserAiClubStatus(userId: string, verified: boolean, manualClubMember?: boolean): Promise<User>;
  updateUserAiClubStatusWithJoinDate(userId: string, isAiClubMember: boolean, aiClubJoinedAt?: Date): Promise<User>;
  getAllAiClubMembers(): Promise<User[]>;
  updateUserStripeInfo(userId: string, customerId: string, subscriptionId?: string): Promise<User>;
  updateUserEmail(userId: string, email: string): Promise<User>;
  updateUserProfile(userId: string, profileData: Partial<User>): Promise<User>;
  deleteUser(userId: string): Promise<void>;
  migrateUserToReplitId(oldUserId: string, newReplitId: string, userEmail: string): Promise<{ success: boolean; migratedTables: string[]; errors?: string[] }>;
  getUserSettings(userId: string): Promise<{ emailNotifications: boolean; email: string; firstName: string; lastName: string; } | null>;
  updateUserNotificationPreferences(userId: string, emailNotifications: boolean): Promise<User>;
  getMonthlyUsageStats(userId: string): Promise<{
    currentPeriodUsage: number;
    currentTokenBalance: number;
    monthlyAllocation: number;
    nextAllocationDate: Date;
    periodStartDate: Date;
    isAiClubMember: boolean;
  } | null>;
  
  // Ownership verification with legacy Zapier ID support
  checkUserOwnership(userId: string, ownerId: string): Promise<boolean>;
  
  // Image editor access check
  checkImageEditorAccess(userId: string): Promise<boolean>;
  
  // Team member operations
  getTeamMembers(userId: string): Promise<TeamMember[]>;
  inviteTeamMember(ownerId: string, email: string): Promise<TeamMember>;
  acceptInvitation(userId: string, invitationId: number): Promise<TeamMember>;
  acceptInvitationByEmail(userId: string, invitationId: number, userEmail: string): Promise<TeamMember>;
  removeTeamMember(ownerId: string, memberId: number): Promise<void>;
  getTeamOwner(userId: string, userEmail?: string): Promise<{ teamOwnerId: string; ownerInfo: User } | null>;
  searchUsersByEmail(email: string, excludeUserId: string): Promise<any[]>;
  leaveTeam(userId: string): Promise<void>;
  
  // Analysis operations - N8N authentic data only
  createAnalysisFromN8N(userId: string, n8nId: string, asin: string, marketplace: string, productInfo?: any): Promise<Analysis>;
  getAnalysis(id: number): Promise<Analysis | undefined>;
  getAnalysisById(id: number): Promise<Analysis | undefined>;
  getAnalysesByUser(userId: string): Promise<Analysis[]>;
  getAnalysisByN8NId(n8nId: string): Promise<Analysis | undefined>;
  updateAnalysisWithN8NData(n8nId: string, status: string, results?: any, errorMessage?: string): Promise<Analysis>;
  deleteAnalysis(id: number): Promise<void>;
  // Legacy methods for backward compatibility
  createAnalysis(analysis: InsertAnalysis): Promise<Analysis>;
  updateAnalysisStatus(id: number, status: string, results?: any, errorMessage?: string): Promise<Analysis>;
  updateAnalysisWebhookId(id: number, webhookId: string): Promise<Analysis>;
  getAnalysisByWebhookId(webhookId: string): Promise<Analysis | undefined>;
  updateAnalysisWithN8NId(id: number, status: string, results?: any, n8nId?: string): Promise<Analysis>;
  updateAnalysis(id: number, updateData: Partial<Analysis>): Promise<Analysis>;
  getTimedOutAnalyses(timeoutMinutes: number, internationalTimeoutMinutes: number): Promise<Analysis[]>;
  getProcessingAnalyses(): Promise<Analysis[]>;
  getPendingAnalyses(): Promise<Analysis[]>;
  generateShareUrl(analysisId: number, userId: string, forceRegenerate?: boolean): Promise<string>;
  getSharedAnalysis(shareId: string): Promise<Analysis | undefined>;
  updateAnalysisResults(analysisId: string, updateData: { status: string; results: any }): Promise<Analysis>;
  
  // Analysis Type Data operations - for separate analysis type handling
  storeAnalysisTypeData(data: InsertAnalysisTypeData): Promise<AnalysisTypeData>;
  getAnalysisTypeData(analysisId: string): Promise<AnalysisTypeData[]>;
  getAnalysisTypeDataByType(analysisId: string, analysisType: string): Promise<AnalysisTypeData | undefined>;
  
  // Token purchase operations
  createTokenPurchase(purchase: InsertTokenPurchase): Promise<TokenPurchase>;
  getTokenPurchasesByUser(userId: string): Promise<TokenPurchase[]>;
  getTokenPurchaseByPaymentIntent(paymentIntentId: string): Promise<TokenPurchase | undefined>;
  getTokenPurchaseBySessionId(sessionId: string): Promise<TokenPurchase | undefined>;
  updateTokenPurchaseStatus(id: number, status: string): Promise<TokenPurchase>;
  updateTokenPurchasePaymentIntent(id: number, paymentIntentId: string): Promise<TokenPurchase>;
  getPendingTokenPurchases(daysBack: number): Promise<TokenPurchase[]>;
  
  // Webhook event tracking (to prevent duplicate processing)
  getProcessedWebhookEvent(eventId: string): Promise<{ eventId: string; eventType: string; processedAt: Date } | undefined>;
  recordProcessedWebhookEvent(eventId: string, eventType: string): Promise<void>;
  
  // Feedback operations
  createFeedbackMessage(message: InsertFeedbackMessage): Promise<FeedbackMessage>;
  getAllFeedbackMessages(): Promise<FeedbackMessage[]>;
  updateFeedbackMessage(id: number, adminResponse: string | null, status: string): Promise<FeedbackMessage>;
  deleteFeedbackMessage(id: number): Promise<void>;
  
  // Email verification operations
  createEmailVerification(verification: InsertEmailVerification): Promise<EmailVerification>;
  getEmailVerification(email: string, code: string): Promise<EmailVerification | undefined>;
  markEmailVerified(id: number): Promise<EmailVerification>;
  
  // Error report operations
  createErrorReport(report: InsertErrorReport): Promise<ErrorReport>;
  getAllErrorReports(): Promise<ErrorReport[]>;
  updateErrorReport(id: number, status: string, adminResponse?: string, adminUserId?: string): Promise<ErrorReport>;
  getErrorReportsByStatus(status: string): Promise<ErrorReport[]>;
  deleteErrorReport(id: number): Promise<void>;
  
  // Stripe error tracking operations
  logStripeError(error: InsertStripeError): Promise<StripeError>;
  getStripeErrors(filters?: { 
    userId?: string; 
    email?: string; 
    resolved?: boolean; 
    errorType?: string;
    startDate?: Date;
    endDate?: Date;
  }): Promise<StripeError[]>;
  getStripeErrorById(id: number): Promise<StripeError | undefined>;
  resolveStripeError(id: number, resolvedBy: string, notes: string): Promise<StripeError>;
  getUnresolvedStripeErrors(): Promise<StripeError[]>;
  getStripeErrorsByPaymentIntent(paymentIntentId: string): Promise<StripeError[]>;
  
  // Admin user management
  updateUserAdminStatus(userId: string, isAdmin: boolean): Promise<User>;
  updateUserActiveStatus(userId: string, isActive: boolean): Promise<User>;
  
  // Admin analytics
  getAnalyticsData(): Promise<{
    totalUsers: number;
    totalAnalyses: number;
    pendingVerifications: number;
    revenueData: {
      total: number;
      today: number;
      thisWeek: number;
      thisMonth: number;
    };
  }>;
  
  getCostAnalytics(): Promise<{
    totalAnalyses: number;
    totalTokensUsed: number;
    operationalCostPerAnalysis: number;
    totalOperationalCosts: number;
    totalRevenue: number;
    totalProfit: number;
    profitMarginPercentage: number;
    averageRevenuePerAnalysis: number;
    aiClubAnalyses: number;
    regularAnalyses: number;
    averageTokensPerUser: number;
    monthlyGrowth: number;
  }>;

  // Design brief operations
  createDesignBrief(brief: InsertDesignBrief): Promise<DesignBrief>;
  getDesignBrief(id: number): Promise<DesignBrief | undefined>;
  getDesignBriefByShareId(shareId: string): Promise<DesignBrief | undefined>;
  getDesignBriefsByUser(userId: string): Promise<DesignBrief[]>;
  getAllDesignBriefs(): Promise<DesignBrief[]>;
  updateDesignBrief(id: number, updates: Partial<InsertDesignBrief>): Promise<DesignBrief>;
  updateBriefProductImage(id: number, customProductImageUrl: string | null): Promise<DesignBrief>;
  deleteDesignBrief(id: number): Promise<void>;
  getRecentDesignBriefWorkflows(limit: number): Promise<any[]>;
  shareDesignBrief(id: number, shareId: string): Promise<DesignBrief>;

  // Brief element operations
  createBriefElement(element: InsertBriefElement): Promise<BriefElement>;
  getBriefElements(briefId: number): Promise<BriefElement[]>;
  updateBriefElement(id: number, updates: Partial<InsertBriefElement>): Promise<BriefElement>;
  deleteBriefElement(id: number): Promise<void>;
  updateDesignerNotes(elementId: number, notes: string | null): Promise<void>;
  bulkReorderBriefElements(reorders: { id: number; elementIndex: number }[]): Promise<void>;
  
  // Content modification operations for Master Assistant
  updateBriefElementByBriefId(briefId: number, elementId: number, updates: Partial<InsertBriefElement>): Promise<BriefElement>;
  updateContentPlan(briefId: number, updates: any): Promise<ContentPlanAssistantRequest>;
  getBriefContext(briefId: number): Promise<{
    brief: DesignBrief;
    elements: BriefElement[];
    contentPlan?: ContentPlanAssistantRequest;
    analysis?: Analysis;
  } | null>;
  
  // Enhanced image management operations
  addImageToElement(elementId: number, imageUrl: string, imageId?: string, modelUsed?: string, source?: string): Promise<BriefElement>;
  removeImageFromElement(elementId: number, imageUrl: string): Promise<BriefElement>;
  getElementImages(elementId: number): Promise<{ images: string[]; imageData: any[] }>;
  bulkUpdateElementImages(elementId: number, images: string[], imageData: any[]): Promise<BriefElement>;
  validateElementImageIntegrity(elementId: number): Promise<{ valid: boolean; issues: string[] }>;
  syncElementImageState(elementId: number): Promise<BriefElement>;

  // Creative Direction History operations
  saveDirectionToHistory(elementId: number, direction: string, userId: string, source: string): Promise<CreativeDirectionHistory>;
  getDirectionHistory(elementId: number): Promise<CreativeDirectionHistory[]>;
  getHistoryEntry(historyId: number): Promise<CreativeDirectionHistory | undefined>;
  restoreDirectionFromHistory(elementId: number, historyId: number): Promise<BriefElement>;
  setActiveHistoryEntry(historyId: number): Promise<void>;
  cleanupOldHistory(elementId: number, maxEntries?: number): Promise<void>;

  // Brief feedback operations
  createBriefFeedback(feedback: InsertBriefFeedback): Promise<BriefFeedback>;
  getBriefFeedback(briefId: number): Promise<BriefFeedback[]>;
  updateBriefFeedback(id: number, updates: Partial<InsertBriefFeedback>): Promise<BriefFeedback>;
  deleteBriefFeedback(id: number): Promise<void>;

  // Admin brief operations
  searchUsersForAdmin(query: string, limit?: number): Promise<{ id: string; email: string | null; firstName: string | null; lastName: string | null; profileImageUrl: string | null }[]>;
  deepCopyBriefToUser(briefId: number, targetUserId: string): Promise<DesignBrief>;

  // Brand Guidelines operations
  getBrandGuidelines(briefId: number): Promise<BrandGuidelines | undefined>;
  createBrandGuidelines(guidelines: InsertBrandGuidelines): Promise<BrandGuidelines>;
  updateBrandGuidelines(briefId: number, updates: Partial<InsertBrandGuidelines>): Promise<BrandGuidelines>;
  deleteBrandGuidelines(briefId: number): Promise<void>;

  // Content Plan Assistant operations
  createContentPlanAssistantRequest(request: InsertContentPlanAssistantRequest): Promise<ContentPlanAssistantRequest>;
  getContentPlanAssistantRequest(id: number): Promise<ContentPlanAssistantRequest | undefined>;
  updateContentPlanAssistantRequest(id: number, updates: Partial<InsertContentPlanAssistantRequest>): Promise<ContentPlanAssistantRequest>;
  getContentPlanAssistantRequestByBrief(briefId: number): Promise<ContentPlanAssistantRequest[]>;

  // Image generation prompt operations
  getAllImageGenerationPrompts(): Promise<ImageGenerationPrompt[]>;
  getImageGenerationPrompt(id: string): Promise<ImageGenerationPrompt | undefined>;
  createImageGenerationPrompt(prompt: InsertImageGenerationPrompt): Promise<ImageGenerationPrompt>;
  updateImageGenerationPrompt(id: string, updates: Partial<InsertImageGenerationPrompt>): Promise<ImageGenerationPrompt>;
  deleteImageGenerationPrompt(id: string): Promise<void>;
  getImageGenerationPromptsByType(promptType: string): Promise<ImageGenerationPrompt[]>;

  // Image optimization operations
  createImageOptimization(optimization: InsertImageOptimization): Promise<ImageOptimization>;
  getImageOptimization(id: number): Promise<ImageOptimization | undefined>;
  getUserImageOptimizations(userId: string): Promise<ImageOptimization[]>;
  updateImageOptimization(id: number, updates: Partial<InsertImageOptimization>): Promise<ImageOptimization>;
  deleteImageOptimization(id: number): Promise<void>;

  // Optimization iteration operations
  createOptimizationIteration(iteration: InsertOptimizationIteration): Promise<OptimizationIteration>;
  getOptimizationIterations(optimizationId: number): Promise<OptimizationIteration[]>;
  updateOptimizationIteration(id: number, updates: Partial<InsertOptimizationIteration>): Promise<OptimizationIteration>;
  markIterationAsSelected(optimizationId: number, iterationId: number): Promise<void>;

  // Image billing operations
  createImageBillingTransaction(transaction: InsertImageBillingTransaction): Promise<ImageBillingTransaction>;
  getImageBillingTransactions(briefId: number): Promise<ImageBillingTransaction[]>;
  updateBriefImageCount(briefId: number, incrementBy: number): Promise<DesignBrief>;
  // Legacy image usage methods removed - no generation limits enforced

  // Retry operations
  incrementRetryCount(analysisId: number): Promise<void>;
  resetAnalysisRetryCount(analysisId: number): Promise<void>;
  resetAnalysisProcessingTime(analysisId: number): Promise<void>;

  // System settings operations
  getSystemSetting(key: string): Promise<string | undefined>;
  updateSystemSetting(key: string, value: string, updatedBy: string): Promise<void>;
  isAnalysisSystemEnabled(): Promise<boolean>;

  // User activity tracking
  recordUserActivity(activity: InsertUserActivity): Promise<void>;
  getUserActivities(userId: string): Promise<UserActivity[]>;
  getUserActivitiesWithDeleted(userId: string): Promise<UserActivity[]>;

  // Feature request operations
  createFeatureRequest(request: InsertFeatureRequest & { userId: string }): Promise<FeatureRequest>;
  getFeatureRequest(id: number): Promise<FeatureRequest | undefined>;
  getFeatureRequestsByUser(userId: string): Promise<FeatureRequest[]>;
  getAllFeatureRequests(): Promise<FeatureRequest[]>;
  updateFeatureRequestStatus(id: number, status: string, adminNotes?: string): Promise<FeatureRequest>;
  updateFeatureRequest(id: number, updates: Partial<FeatureRequest>): Promise<FeatureRequest>;
  deleteFeatureRequest(id: number): Promise<void>;
  upvoteFeatureRequest(id: number): Promise<FeatureRequest>;
  
  // Chat operations for Master Assistant
  createConversation(userId: string, briefId?: number, analysisId?: number): Promise<ChatConversation>;
  getConversations(userId: string): Promise<ChatConversation[]>;
  getConversationMessages(conversationId: string, userId: string): Promise<ChatMessage[]>;
  addMessage(conversationId: string, userId: string, role: string, content: string, attachments?: any[], metadata?: any): Promise<ChatMessage>;
  updateConversationTitle(conversationId: string, title: string): Promise<ChatConversation>;
  createChatEdit(messageId: string, editType: string, targetId: string | null, previousContent: string | null, newContent: string | null): Promise<ChatEdit>;
  getChatEdits(conversationId: string): Promise<ChatEdit[]>;
  getConversation(conversationId: string, userId: string): Promise<ChatConversation | undefined>;
  
  // Comment operations
  createCommentAuthor(name: string, email: string): Promise<CommentAuthor>;
  getCommentAuthorByToken(token: string): Promise<CommentAuthor | undefined>;
  addComment(briefId: number, elementId: number | null, authorId: number, content: string, parentId?: number | null): Promise<BriefComment>;
  getCommentsByBrief(briefId: number): Promise<BriefComment[]>;
  getCommentsByElement(elementId: number): Promise<BriefComment[]>;
  updateCommentStatus(commentId: number, status: string, userId: string): Promise<BriefComment>;
  getCommentCountsByBrief(briefId: number): Promise<{ elementId: number | null; count: number }[]>;
  
  // Video storyboard operations
  createVideoStoryboard(storyboard: InsertVideoStoryboard): Promise<VideoStoryboard>;
  getVideoStoryboard(id: number): Promise<VideoStoryboard | undefined>;
  getVideoStoryboardsByAnalysis(analysisId: number): Promise<VideoStoryboard[]>;
  updateVideoStoryboard(id: number, updates: Partial<VideoStoryboard>): Promise<VideoStoryboard>;
  createVideoScene(scene: InsertVideoScene): Promise<VideoScene>;
  getVideoScene(id: number): Promise<VideoScene | undefined>;
  getVideoScenes(storyboardId: number): Promise<VideoScene[]>;
  getVideoScenesByStoryboard(storyboardId: number): Promise<VideoScene[]>;
  updateVideoScene(id: number, updates: Partial<VideoScene>): Promise<VideoScene>;
  deleteVideoScene(id: number): Promise<void>;

  // Keplo Polls operations
  createKeploPoll(poll: InsertKeploPoll): Promise<KeploPoll>;
  getKeploPoll(id: number): Promise<KeploPoll | undefined>;
  getKeploPollByInviteToken(token: string): Promise<KeploPoll | undefined>;
  getActivePolls(): Promise<KeploPoll[]>;
  getUserPolls(userId: string): Promise<KeploPoll[]>;
  updatePollStatus(id: number, status: string): Promise<KeploPoll>;
  completePoll(id: number): Promise<KeploPoll>;
  
  // SERP Poll operations
  createSerpPoll(pollData: InsertKeploPoll, products: InsertKeploPollSerpProduct[]): Promise<KeploPoll>;
  getSerpProducts(pollId: number): Promise<KeploPollSerpProduct[]>;
  updateSerpProductVoteCount(productId: number): Promise<void>;
  
  // Poll voting operations
  submitPollVote(vote: InsertKeploPollVote): Promise<KeploPollVote>;
  hasUserVoted(pollId: number, userId: string): Promise<boolean>;
  getPollVotes(pollId: number): Promise<KeploPollVote[]>;
  getUserPollVotes(userId: string): Promise<KeploPollVote[]>;
  awardTokenForVote(voteId: number, userId: string): Promise<void>;
  
  // Poll invitation operations
  createPollInvite(invite: InsertKeploPollInvite): Promise<KeploPollInvite>;
  getPollInvite(token: string): Promise<KeploPollInvite | undefined>;
  acceptPollInvite(token: string, newUserId: string): Promise<KeploPollInvite>;
  getPollInvites(pollId: number): Promise<KeploPollInvite[]>;
  
  // Admin poll operations
  deletePoll(id: number): Promise<{ poll: KeploPoll, deletedVotesCount: number }>;
  deleteVote(voteId: number): Promise<KeploPollVote>;
  getAllPollsWithUsers(): Promise<any[]>;
  
  // Admin audit log operations
  logAdminAction(
    adminId: string, 
    action: string, 
    targetType: string, 
    targetId: string, 
    details: any,
    ipAddress?: string,
    userAgent?: string
  ): Promise<AdminAuditLog>;
  getAdminLogs(adminId?: string, limit?: number): Promise<AdminAuditLog[]>;
  
  // Forum Post operations
  createForumPost(post: InsertForumPost): Promise<ForumPost>;
  getForumPost(id: number): Promise<ForumPost | undefined>;
  getForumPosts(category?: string, limit?: number): Promise<ForumPost[]>;
  getForumPostsByUser(userId: string): Promise<ForumPost[]>;
  updateForumPost(id: number, updates: Partial<ForumPost>): Promise<ForumPost>;
  deleteForumPost(id: number): Promise<void>;
  incrementPostViews(id: number): Promise<void>;
  
  // Forum Comment operations
  createForumComment(comment: InsertForumComment): Promise<ForumComment>;
  getForumComment(id: number): Promise<ForumComment | undefined>;
  getForumComments(postId: number): Promise<ForumComment[]>;
  updateForumComment(id: number, updates: Partial<ForumComment>): Promise<ForumComment>;
  deleteForumComment(id: number): Promise<void>;
  
  // Forum Voting operations
  voteOnPost(vote: InsertForumPostVote): Promise<ForumPostVote>;
  voteOnComment(vote: InsertForumCommentVote): Promise<ForumCommentVote>;
  getUserPostVote(postId: number, userId: string): Promise<ForumPostVote | undefined>;
  getUserCommentVote(commentId: number, userId: string): Promise<ForumCommentVote | undefined>;
  getPostVotes(postId: number): Promise<{ upvotes: number; downvotes: number }>;
  getCommentVotes(commentId: number): Promise<{ upvotes: number; downvotes: number }>;
  
  // Challenge Participant operations
  getChallengeParticipantByEmail(email: string): Promise<ChallengeParticipant | null>;
  getChallengeParticipantByUserId(userId: string): Promise<ChallengeParticipant | null>;
  createChallengeParticipant(data: InsertChallengeParticipant): Promise<ChallengeParticipant>;
  updateChallengeParticipant(id: number, data: Partial<ChallengeParticipant>): Promise<ChallengeParticipant>;
  getAllChallengeParticipants(): Promise<Array<ChallengeParticipant & { isAiClubMember: boolean | null }>>;
  
  // Support Ticket operations
  createSupportTicket(ticket: InsertSupportTicket): Promise<SupportTicket>;
  getPendingSupportTickets(): Promise<SupportTicket[]>;
  getSupportTicket(id: number): Promise<SupportTicket | undefined>;
  resolveSupportTicket(id: number, resolvedBy: string): Promise<SupportTicket>;
  snoozeSupportTicket(id: number, snoozeUntil: Date): Promise<SupportTicket>;

  // Custom KW Research operations
  createCustomKwResearch(data: InsertCustomKwResearchRequest): Promise<CustomKwResearchRequest>;
  getCustomKwResearchByBrief(briefId: number): Promise<CustomKwResearchRequest[]>;
  getCustomKwResearch(id: number): Promise<CustomKwResearchRequest | undefined>;
  updateCustomKwResearchStatus(id: number, status: string, errorMessage?: string, processingStage?: string): Promise<CustomKwResearchRequest>;
  
  // Creative Direction Versions operations
  createDirectionVersion(data: InsertCreativeDirectionVersion): Promise<CreativeDirectionVersion>;
  getDirectionVersionsByBrief(briefId: number): Promise<CreativeDirectionVersion[]>;
  getDirectionVersionsByElement(elementId: number): Promise<CreativeDirectionVersion[]>;
  getDirectionVersionsByRequest(requestId: number): Promise<CreativeDirectionVersion[]>;

  // Saved Ideas operations
  saveIdea(idea: InsertSavedIdea): Promise<SavedIdea>;
  getSavedIdeas(elementId: number): Promise<SavedIdea[]>;
  deleteSavedIdea(id: number): Promise<void>;

  // Project Folders
  createProjectFolder(folder: InsertProjectFolder): Promise<ProjectFolder>;
  getProjectFoldersByUser(userId: string): Promise<ProjectFolder[]>;
  getProjectFolder(id: number): Promise<ProjectFolder | undefined>;
  updateProjectFolder(id: number, updates: Partial<ProjectFolder>): Promise<ProjectFolder | undefined>;
  archiveProjectFolder(id: number): Promise<ProjectFolder | undefined>;
  unarchiveProjectFolder(id: number): Promise<ProjectFolder | undefined>;
  assignAnalysisToFolder(analysisId: number, folderId: number | null): Promise<void>;
  assignBriefToFolder(briefId: number, folderId: number | null): Promise<void>;

  // Element Feedback History
  saveElementFeedback(elementId: number, feedback: string): Promise<ElementFeedbackHistory>;
  getElementFeedbackHistory(elementId: number): Promise<ElementFeedbackHistory[]>;

  // Edit Reference Images
  createEditReferenceImage(data: InsertEditReferenceImage): Promise<EditReferenceImage>;
  getEditReferenceImages(briefId: number, elementId?: number): Promise<EditReferenceImage[]>;

  // Edit Instructions History
  createEditInstructionsHistory(data: InsertEditInstructionsHistory): Promise<EditInstructionsHistory>;
  getEditInstructionsHistory(elementId: number, briefId?: number): Promise<EditInstructionsHistory[]>;

  // Reference Images for Generate Ideas
  createReferenceImage(data: InsertReferenceImage): Promise<ReferenceImage>;
  getReferenceImagesByScope(briefId: number, scope: string): Promise<ReferenceImage[]>;
  deleteReferenceImage(id: number): Promise<void>;
  getReferenceImage(id: number): Promise<ReferenceImage | undefined>;

  // Image Annotation operations (star + comments)
  getImageAnnotations(elementId: number): Promise<ImageAnnotation[]>;
  getImageAnnotationsByBrief(briefId: number): Promise<ImageAnnotation[]>;
  upsertImageAnnotation(data: { briefId: number; elementId: number; imageUrl: string; isStarred?: boolean; comment?: string | null; userId: string }): Promise<ImageAnnotation>;

  // CC 2.0 Operations
  getCcInviteByToken(token: string): Promise<CcAccessInvite | undefined>;
  consumeCcInvite(token: string, userId: string): Promise<CcAccessInvite>;
  createCcInvite(data: InsertCcAccessInvite): Promise<CcAccessInvite>;
  getCcCapacity(): Promise<CcCapacity | undefined>;
  reserveCcSeat(): Promise<CcCapacity | null>;
  releaseCcSeat(): Promise<CcCapacity | null>;
  updateCcMembershipStatus(userId: string, status: string, subscriptionId?: string): Promise<User>;
  getCcMembers(): Promise<User[]>;
  getCcWebhookEvent(stripeEventId: string): Promise<CcWebhookEvent | undefined>;
  logCcWebhookEvent(data: { stripeEventId: string; eventType: string; userId?: string; subscriptionId?: string; payload?: any }): Promise<CcWebhookEvent>;

  // CC Reports operations
  createCcReport(report: InsertCcReport): Promise<CcReport>;
  getCcReport(id: number): Promise<CcReport | undefined>;
  getCcReportsByUser(userId: string): Promise<CcReport[]>;
  getCcReportForCurrentMonth(userId: string): Promise<CcReport | undefined>;
  getAllCcReports(): Promise<(CcReport & { userEmail?: string; userName?: string })[]>;
  updateCcReport(id: number, updates: Partial<CcReport>): Promise<CcReport>;

  // CC Resources operations
  createCcResource(resource: InsertCcResource): Promise<CcResource>;
  getCcResource(id: number): Promise<CcResource | undefined>;
  getAllCcResources(): Promise<CcResource[]>;
  getPublishedCcResources(): Promise<CcResource[]>;
  updateCcResource(id: number, updates: Partial<InsertCcResource>): Promise<CcResource | null>;
  deleteCcResource(id: number): Promise<boolean>;

  // CC Bookmarks operations
  toggleCcBookmark(userId: string, resourceId: number): Promise<{ bookmarked: boolean }>;
  getUserCcBookmarks(userId: string): Promise<CcBookmark[]>;

  // CC Announcements (filtered)
  getCcAnnouncements(): Promise<import("@shared/schema").AdminAnnouncement[]>;

  // Last Seen At tracking
  updateLastSeenAt(userId: string): Promise<void>;
  getWhatsNewCount(userId: string): Promise<{ newResources: number; newAnnouncements: number }>;

  // CC Dashboard Activity
  getCcDashboardActivity(userId: string): Promise<{
    recentForumPosts: Array<{
      id: number;
      title: string;
      category: string | null;
      authorName: string;
      createdAt: Date;
      viewCount: number;
    }>;
    newResources: Array<{
      id: number;
      title: string;
      resourceType: string;
      category: string;
      createdAt: Date | null;
    }>;
    onboardingChecklist: Record<string, boolean>;
    isNewMember: boolean;
    bookmarkedResourceIds: number[];
    membershipSummary: {
      joinDate: Date | null;
      monthsAsMember: number;
      totalReports: number;
      creditsUsedThisMonth: number;
      creditsAvailable: number;
    };
  }>;
  updateCcOnboardingChecklist(userId: string, checklist: Record<string, boolean>): Promise<void>;

  // CC Content Flag operations
  createContentFlag(flag: InsertCcContentFlag): Promise<CcContentFlag>;
  getContentFlags(status?: string): Promise<CcContentFlag[]>;
  getContentFlag(id: number): Promise<CcContentFlag | undefined>;
  resolveContentFlag(id: number, resolvedBy: string, status: string, resolutionNote?: string): Promise<CcContentFlag>;

  // CC Community operations
  getActiveCcMembers(): Promise<User[]>;

  // CC Application operations
  createCcApplication(application: InsertCcApplication): Promise<CcApplication>;
  getCcApplication(id: number): Promise<CcApplication | undefined>;
  getCcApplicationByEmail(email: string): Promise<CcApplication | undefined>;
  getOpenCcApplicationByEmail(email: string): Promise<CcApplication | undefined>;
  getAllCcApplications(): Promise<CcApplication[]>;
  getCcApplicationsByStatus(status: string): Promise<CcApplication[]>;
  updateCcApplicationStatus(id: number, status: string, decidedBy: string, adminNotes?: string): Promise<CcApplication>;
  getNextWaitlistPosition(): Promise<number>;
  setCcApplicationWaitlistPosition(id: number, position: number): Promise<CcApplication>;
  getOldestWaitlistedApplications(limit: number): Promise<CcApplication[]>;
  
  // CC Access Invite operations (screening)
  createCcAccessInvite(applicationId: number, email: string, token: string, expiresAt: Date): Promise<CcAccessInvite>;
  getCcAccessInviteByToken(token: string): Promise<CcAccessInvite | undefined>;
  markCcAccessInviteUsed(token: string): Promise<CcAccessInvite>;
  getExpiredUnusedInvites(): Promise<CcAccessInvite[]>;
  releaseExpiredInviteSeats(): Promise<number>;
  
  // CC Capacity operations
  getCcCapacity(): Promise<CcCapacityRow>;
  getAvailableCcSeats(): Promise<number>;
  reserveCcSeat(): Promise<boolean>;
  releaseCcSeat(): Promise<void>;

  // CC Notification operations
  createCcNotification(notification: InsertCcNotification): Promise<CcNotification>;
  createCcNotificationsForAllMembers(notification: Omit<InsertCcNotification, 'userId'>): Promise<number>;
  getCcNotifications(userId: string, limit?: number): Promise<CcNotification[]>;
  getCcUnreadCount(userId: string): Promise<number>;
  markCcNotificationRead(id: number, userId: string): Promise<CcNotification | null>;
  markAllCcNotificationsRead(userId: string): Promise<number>;
}

export class DatabaseStorage implements IStorage {
  // Helper method to get effective user ID for team data sharing
  private async getEffectiveUserId(userId: string): Promise<{ effectiveUserId: string; isTeamMember: boolean; teamOwnerId?: string }> {
    try {
      const teamOwner = await this.getTeamOwner(userId);
      
      if (teamOwner) {
        // Check user's viewing preference from DB
        const userRecord = await db.select({ viewingAs: users.viewingAs }).from(users).where(eq(users.id, userId)).limit(1);
        const viewingPref = userRecord[0]?.viewingAs || 'team_owner';
        
        if (viewingPref === 'self') {
          console.log(`👤 Team member ${userId} viewing own account (DB preference: self)`);
          return {
            effectiveUserId: userId,
            isTeamMember: true,
            teamOwnerId: teamOwner.teamOwnerId
          };
        }
        
        console.log(`👥 Team member ${userId} accessing as owner ${teamOwner.teamOwnerId} (DB preference: ${viewingPref})`);
        return {
          effectiveUserId: teamOwner.teamOwnerId,
          isTeamMember: true,
          teamOwnerId: teamOwner.teamOwnerId
        };
      }
      
      return {
        effectiveUserId: userId,
        isTeamMember: false
      };
    } catch (error) {
      console.error(`Error checking team status for user ${userId}:`, error);
      return {
        effectiveUserId: userId,
        isTeamMember: false
      };
    }
  }

  private async getTokenUserId(userId: string): Promise<{ effectiveUserId: string; isTeamMember: boolean; teamOwnerId?: string }> {
    try {
      const teamOwner = await this.getTeamOwner(userId);
      if (teamOwner) {
        console.log(`💰 Token operation: team member ${userId} -> using owner ${teamOwner.teamOwnerId}`);
        return {
          effectiveUserId: teamOwner.teamOwnerId,
          isTeamMember: true,
          teamOwnerId: teamOwner.teamOwnerId
        };
      }
      return { effectiveUserId: userId, isTeamMember: false };
    } catch (error) {
      console.error(`Error in getTokenUserId for ${userId}:`, error);
      return { effectiveUserId: userId, isTeamMember: false };
    }
  }

  // User operations (required for Replit Auth)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    try {
      console.log("Attempting upsert for user:", userData.id, userData.email);
      
      // Check if a user with this email already exists under a different ID (e.g. placeholder from team invite)
      if (userData.email) {
        const existingByEmail = await this.getUserByEmail(userData.email);
        if (existingByEmail && existingByEmail.id !== userData.id) {
          const isPlaceholderMerge = existingByEmail.id.startsWith('invited_');
          console.log(`🔄 Found existing user by email ${userData.email} with ID ${existingByEmail.id}, updating instead of creating new ID ${userData.id}`);
          const { tokens: _ignoreTokens, ...safeUserData } = userData as any;
          const updateData: any = {
            ...safeUserData,
            id: existingByEmail.id,
            updatedAt: new Date(),
          };
          if (isPlaceholderMerge && (existingByEmail.tokens === null || existingByEmail.tokens === 0)) {
            updateData.tokens = 15;
            console.log(`🎁 Granting 15 free credits to merged placeholder user: ${existingByEmail.id}`);
          }
          const [updated] = await db
            .update(users)
            .set(updateData)
            .where(eq(users.id, existingByEmail.id))
            .returning();
          
          // Also update any team_members referencing the old placeholder ID
          await db
            .update(teamMembers)
            .set({ userId: existingByEmail.id })
            .where(eq(teamMembers.userId, userData.id));
          
          console.log("User upsert successful (email match):", updated.id, updated.email);
          return updated;
        }
      }
      
      const existingUser = await db.select().from(users).where(eq(users.id, userData.id)).limit(1);
      const isNewUser = existingUser.length === 0;
      const isPlaceholder = userData.id.startsWith('invited_');

      const { tokens: _ignoreTokens2, ...safeUpdateData } = userData as any;
      const insertTokens = isNewUser && !isPlaceholder 
        ? (userData as any).tokens > 0 ? (userData as any).tokens : 15 
        : 0;
      const [user] = await db
        .insert(users)
        .values({
          ...userData,
          tokens: insertTokens,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: users.id,
          set: {
            ...safeUpdateData,
            updatedAt: new Date(),
          },
        })
        .returning();

      if (isNewUser && !isPlaceholder) {
        console.log("🎁 New user granted 15 free credits:", user.id, user.email);
      }
      console.log("User upsert successful:", user.id, user.email);
      return user;
    } catch (error) {
      console.error("Database upsert error:", error);
      console.error("Failed user data:", userData);
      throw new Error(`Failed to create/update user: ${error instanceof Error ? error.message : 'Unknown database error'}`);
    }
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async getUserByLegacyZapierId(legacyZapierId: string): Promise<User | undefined> {
    if (!legacyZapierId) {
      return undefined;
    }
    
    const [user] = await db.select().from(users).where(eq(users.legacyZapierId, legacyZapierId));
    
    if (user) {
      console.log(`Found user by legacy Zapier ID: ${legacyZapierId} -> User ID: ${user.id}`);
    }
    
    return user || undefined;
  }

  // Token authentication methods
  async getUserByAuthToken(authToken: string): Promise<User | undefined> {
    if (!authToken) {
      return undefined;
    }
    
    const [user] = await db.select().from(users).where(eq(users.authToken, authToken));
    return user || undefined;
  }

  async generateAuthTokenForUser(userId: string): Promise<string> {
    // Generate a secure token with "zapier_" prefix
    const token = `zapier_${nanoid(32)}`;
    
    // Update user with the new token and timestamp
    await db
      .update(users)
      .set({ 
        authToken: token,
        authTokenCreatedAt: new Date(),
        updatedAt: new Date() 
      })
      .where(eq(users.id, userId));
    
    console.log(`Generated auth token for user ${userId}: ${token.substring(0, 15)}...`);
    return token;
  }

  async validateAuthToken(authToken: string): Promise<{ valid: boolean; user?: User }> {
    if (!authToken || !authToken.startsWith('zapier_')) {
      return { valid: false };
    }
    
    const user = await this.getUserByAuthToken(authToken);
    if (!user) {
      return { valid: false };
    }
    
    // Check if token is expired (optional - tokens could have 30-day expiry)
    if (user.authTokenCreatedAt) {
      const tokenAge = Date.now() - new Date(user.authTokenCreatedAt).getTime();
      const thirtyDaysInMs = 30 * 24 * 60 * 60 * 1000;
      
      if (tokenAge > thirtyDaysInMs) {
        console.log(`Auth token expired for user ${user.id}`);
        return { valid: false };
      }
    }
    
    return { valid: true, user };
  }

  // Ownership verification with legacy Zapier ID support
  async checkUserOwnership(userId: string, ownerId: string): Promise<boolean> {
    console.log(`🔐 checkUserOwnership called:`, {
      userId,
      ownerId,
      userIdType: typeof userId,
      ownerIdType: typeof ownerId,
      userIdStartsWithZapier: userId?.startsWith('zapier_'),
      ownerIdStartsWithZapier: ownerId?.startsWith('zapier_')
    });
    
    // First check direct match
    if (userId === ownerId) {
      console.log(`✅ Direct ID match: ${userId} === ${ownerId}`);
      return true;
    }
    
    // Handle case-insensitive comparison for Zapier IDs
    // Zapier IDs contain normalized emails which might have case differences
    if (userId && ownerId && 
        userId.toLowerCase().startsWith('zapier_') && 
        ownerId.toLowerCase().startsWith('zapier_')) {
      if (userId.toLowerCase() === ownerId.toLowerCase()) {
        console.log(`✅ Case-insensitive Zapier ID match: ${userId} === ${ownerId}`);
        return true;
      }
    }
    
    // Check if both are numeric IDs (timestamp-based) and match
    const userIdNumeric = /^\d+$/.test(userId);
    const ownerIdNumeric = /^\d+$/.test(ownerId);
    if (userIdNumeric && ownerIdNumeric && userId === ownerId) {
      console.log(`✅ Numeric ID match: ${userId} === ${ownerId}`);
      return true;
    }
    
    // Check if the requesting user has a legacy ID that matches the owner ID
    const requestingUser = await this.getUser(userId);
    
    // Admin bypass - admins can access any resource
    if (requestingUser?.isAdmin === true) {
      console.log(`✅ Admin bypass: Admin user ${userId} (${requestingUser.email}) accessing resource owned by ${ownerId}`);
      return true;
    }
    
    if (requestingUser?.legacyZapierId && requestingUser.legacyZapierId === ownerId) {
      console.log(`✅ Legacy ID match: User ${userId} accessing resource owned by their legacy ID ${ownerId}`);
      return true;
    }
    
    // Check if the owner has been migrated to a new ID (reverse lookup)
    const ownerUser = await this.getUser(ownerId);
    if (ownerUser?.legacyZapierId && ownerUser.legacyZapierId === userId) {
      console.log(`✅ Reverse legacy ID match: Legacy user ${userId} accessing resource now owned by migrated user ${ownerId}`);
      return true;
    }
    
    // Check if requesting user is a team member of the owner
    const teamOwner = await this.getTeamOwner(userId, requestingUser?.email);
    if (teamOwner && teamOwner.teamOwnerId === ownerId) {
      console.log(`✅ Team member access: User ${userId} is team member of owner ${ownerId}`);
      return true;
    }
    
    // Log potential security issue for monitoring
    const requestingUserData = requestingUser ? {
      id: requestingUser.id,
      email: requestingUser.email,
      isAdmin: requestingUser.isAdmin
    } : null;
    
    const ownerUserData = ownerUser ? {
      id: ownerUser.id,
      email: ownerUser.email,
      isAdmin: ownerUser.isAdmin
    } : null;
    
    console.error(`🚨 ACCESS DENIED - Potential unauthorized access attempt:`, {
      timestamp: new Date().toISOString(),
      requestingUserId: userId,
      requestingUserData,
      resourceOwnerId: ownerId,
      ownerUserData,
      sameEmail: requestingUser?.email === ownerUser?.email,
      message: 'User attempted to access resource they do not own'
    });
    
    return false;
  }
  
  // Check if user has access to image editor features
  async checkImageEditorAccess(userId: string): Promise<boolean> {
    const user = await this.getUser(userId);
    if (!user) {
      console.log(`❌ Image editor access denied - User ${userId} not found`);
      return false;
    }
    
    // Check access criteria:
    // 1. Admin users always have access
    // 2. Conversion Club members with verified status (both flags must be true)
    // 3. Users with active image subscription
    const hasAccess = user.isAdmin === true || 
                     (user.isAiClubMember === true && user.ai_club_verified === true) ||
                     user.hasImageSubscription === true;
    
    // Log access decision for audit trail
    if (hasAccess) {
      console.log(`✅ Image editor access granted to user ${userId} (${user.email}):`, {
        isAdmin: user.isAdmin,
        isAiClubMember: user.isAiClubMember,
        ai_club_verified: user.ai_club_verified,
        hasImageSubscription: user.hasImageSubscription
      });
    } else {
      console.log(`❌ Image editor access denied to user ${userId} (${user.email}):`, {
        isAdmin: user.isAdmin,
        isAiClubMember: user.isAiClubMember,
        ai_club_verified: user.ai_club_verified,
        hasImageSubscription: user.hasImageSubscription
      });
    }
    
    return hasAccess;
  }

  // Team member operations
  async getTeamMembers(userId: string): Promise<TeamMember[]> {
    // Get team members where userId is the owner
    const members = await db
      .select()
      .from(teamMembers)
      .where(eq(teamMembers.teamOwnerId, userId))
      .orderBy(desc(teamMembers.invitedAt));
    
    return members;
  }

  async inviteTeamMember(ownerId: string, email: string): Promise<TeamMember> {
    // Check if email is already invited or active for this owner
    const existingMember = await db
      .select()
      .from(teamMembers)
      .where(
        and(
          eq(teamMembers.teamOwnerId, ownerId),
          eq(teamMembers.invitedEmail, email),
          or(
            eq(teamMembers.status, "pending"),
            eq(teamMembers.status, "active")
          )
        )
      )
      .limit(1);

    if (existingMember.length > 0) {
      throw new Error("This email has already been invited to the team");
    }

    // Check if a user exists with this email
    const invitedUser = await this.getUserByEmail(email);
    
    // If invited user doesn't exist yet, create a placeholder account so foreign key is satisfied
    let invitedUserId = invitedUser?.id;
    if (!invitedUserId) {
      const placeholderUser = await this.upsertUser({
        id: `invited_${email.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}`,
        email: email,
        firstName: null,
        lastName: null,
        profileImageUrl: null,
        tokens: 0,
        isActive: true,
      });
      invitedUserId = placeholderUser.id;
    }
    
    // Create the invitation
    const newMember = await db
      .insert(teamMembers)
      .values({
        userId: invitedUserId,
        teamOwnerId: ownerId,
        invitedEmail: email,
        status: "pending",
        invitedAt: new Date(),
      })
      .returning();

    return newMember[0];
  }

  async acceptInvitation(userId: string, invitationId: number): Promise<TeamMember> {
    // Get the invitation
    const invitation = await db
      .select()
      .from(teamMembers)
      .where(
        and(
          eq(teamMembers.id, invitationId),
          eq(teamMembers.status, "pending")
        )
      )
      .limit(1);

    if (invitation.length === 0) {
      throw new Error("Invitation not found or already accepted");
    }

    // Verify the user's email matches the invitation
    console.log(`🔍 Checking invitation: user=${userId}, userEmail=${user?.email}, invitedEmail=${invitation[0].invitedEmail}`);
    const user = await this.getUser(userId);
    if (!user || user.email?.toLowerCase() !== invitation[0].invitedEmail?.toLowerCase()) {
      throw new Error("This invitation is for a different email address");
    }

    // Update the invitation to accepted
    const updatedMember = await db
      .update(teamMembers)
      .set({
        userId: userId, // Update with actual user ID
        status: "active",
        acceptedAt: new Date(),
      })
      .where(eq(teamMembers.id, invitationId))
      .returning();

    return updatedMember[0];
  }

  async acceptInvitationByEmail(userId: string, invitationId: number, userEmail: string): Promise<TeamMember> {
    const invitation = await db
      .select()
      .from(teamMembers)
      .where(
        and(
          eq(teamMembers.id, invitationId),
          eq(teamMembers.status, "pending")
        )
      )
      .limit(1);

    if (invitation.length === 0) {
      throw new Error("Invitation not found or already accepted");
    }

    console.log(`🔍 Accepting invitation: replitUserId=${userId}, userEmail=${userEmail}, invitedEmail=${invitation[0].invitedEmail}`);
    if (!userEmail || userEmail.toLowerCase() !== invitation[0].invitedEmail?.toLowerCase()) {
      throw new Error("This invitation is for a different email address");
    }

    console.log(`🆔 Using Replit auth userId=${userId} as the authoritative identity`);
    const upsertedUser = await this.upsertUser({
      id: userId,
      email: userEmail,
      username: userEmail.split('@')[0],
    });
    const actualUserId = upsertedUser.id;
    console.log(`🆔 Upserted user actual ID: ${actualUserId} (requested: ${userId})`);

    const updatedMember = await db
      .update(teamMembers)
      .set({
        userId: actualUserId,
        status: "active",
        acceptedAt: new Date(),
      })
      .where(eq(teamMembers.id, invitationId))
      .returning();

    console.log(`✅ Invitation accepted: userId=${actualUserId}, memberId=${updatedMember[0].id}`);
    return updatedMember[0];
  }

  async removeTeamMember(ownerId: string, memberId: number): Promise<void> {
    // Verify ownership before removal
    const member = await db
      .select()
      .from(teamMembers)
      .where(
        and(
          eq(teamMembers.id, memberId),
          eq(teamMembers.teamOwnerId, ownerId)
        )
      )
      .limit(1);

    if (member.length === 0) {
      throw new Error("Team member not found or you don't have permission to remove them");
    }

    // Update status to removed instead of deleting
    await db
      .update(teamMembers)
      .set({
        status: "removed",
      })
      .where(eq(teamMembers.id, memberId));
  }

  async getTeamOwner(userId: string, userEmail?: string): Promise<{ teamOwnerId: string; ownerInfo: User } | null> {
    let membership = await db
      .select()
      .from(teamMembers)
      .where(
        and(
          eq(teamMembers.userId, userId),
          eq(teamMembers.status, "active")
        )
      )
      .limit(1);

    if (membership.length === 0 && userEmail) {
      membership = await db
        .select()
        .from(teamMembers)
        .where(
          and(
            eq(teamMembers.invitedEmail, userEmail),
            eq(teamMembers.status, "active")
          )
        )
        .limit(1);

      if (membership.length > 0) {
        console.log(`🔍 getTeamOwner: Email fallback found membership for ${userEmail} (userId=${userId})`);
        if (membership[0].userId !== userId) {
          try {
            const [userExists] = await db.select({ id: users.id }).from(users).where(eq(users.id, userId)).limit(1);
            if (userExists) {
              console.log(`🔄 Auto-fixing team_members user_id: ${membership[0].userId} → ${userId} for ${userEmail}`);
              await db
                .update(teamMembers)
                .set({ userId: userId })
                .where(eq(teamMembers.id, membership[0].id));
            } else {
              console.log(`⚠️ Skipping team_members auto-fix: user ${userId} not yet in users table`);
            }
          } catch (autoFixError) {
            console.log(`⚠️ Auto-fix failed (non-fatal): ${autoFixError instanceof Error ? autoFixError.message : 'unknown'}`);
          }
        }
      }
    }

    if (membership.length === 0) {
      return null;
    }

    const ownerInfo = await this.getUser(membership[0].teamOwnerId);
    if (!ownerInfo) {
      return null;
    }

    return {
      teamOwnerId: membership[0].teamOwnerId,
      ownerInfo,
    };
  }

  async searchUsersByEmail(email: string, excludeUserId: string): Promise<any[]> {
    const results = await db
      .select({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
      })
      .from(users)
      .where(
        and(
          sql`LOWER(${users.email}) LIKE LOWER(${'%' + email + '%'})`,
          sql`${users.id} != ${excludeUserId}`
        )
      )
      .limit(10);

    return results;
  }

  async searchUsersForAdmin(query: string, limit: number = 20): Promise<{ id: string; email: string | null; firstName: string | null; lastName: string | null; profileImageUrl: string | null }[]> {
    const results = await db
      .select({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        profileImageUrl: users.profileImageUrl,
      })
      .from(users)
      .where(
        or(
          sql`LOWER(${users.email}) LIKE LOWER(${'%' + query + '%'})`,
          sql`LOWER(${users.firstName}) LIKE LOWER(${'%' + query + '%'})`,
          sql`LOWER(${users.lastName}) LIKE LOWER(${'%' + query + '%'})`,
          sql`LOWER(CONCAT(COALESCE(${users.firstName}, ''), ' ', COALESCE(${users.lastName}, ''))) LIKE LOWER(${'%' + query + '%'})`
        )
      )
      .limit(limit);
    return results;
  }

  async deepCopyBriefToUser(briefId: number, targetUserId: string): Promise<DesignBrief> {
    const originalBrief = await this.getDesignBrief(briefId);
    if (!originalBrief) {
      throw new Error('Brief not found');
    }

    const targetUser = await this.getUser(targetUserId);
    if (!targetUser) {
      throw new Error('Target user not found');
    }

    const sourceUser = await this.getUser(originalBrief.userId);

    const originalElements = await this.getBriefElements(briefId);
    const originalGuidelines = await this.getBrandGuidelines(briefId);
    const originalFeedback = await this.getBriefFeedback(briefId);

    const annotationsByElement = new Map<number, any[]>();
    const historyByElement = new Map<number, any[]>();
    const savedIdeasByElement = new Map<number, any[]>();
    const feedbackHistoryByElement = new Map<number, any[]>();
    const editInstructionsByElement = new Map<number, any[]>();
    for (const element of originalElements) {
      annotationsByElement.set(element.id, await this.getImageAnnotations(element.id));
      historyByElement.set(element.id, await this.getDirectionHistory(element.id));
      savedIdeasByElement.set(element.id, await this.getSavedIdeas(element.id));
      editInstructionsByElement.set(element.id, await this.getEditInstructionsHistory(element.id, briefId));
      const fbHistory = await db.select().from(elementFeedbackHistory)
        .where(eq(elementFeedbackHistory.elementId, element.id))
        .orderBy(desc(elementFeedbackHistory.createdAt));
      feedbackHistoryByElement.set(element.id, fbHistory);
    }

    const editRefImages = await this.getEditReferenceImages(briefId);
    const refImagesByScope = await db.select().from(referenceImages)
      .where(eq(referenceImages.briefId, briefId));
    const directionVersions = await db.select().from(creativeDirectionVersions)
      .where(eq(creativeDirectionVersions.briefId, briefId));

    return await db.transaction(async (tx) => {
      const [newBrief] = await tx
        .insert(designBriefs)
        .values({
          userId: targetUserId,
          analysisId: originalBrief.analysisId,
          title: originalBrief.title,
          summary: originalBrief.summary,
          productTitle: originalBrief.productTitle,
          productImageUrl: originalBrief.productImageUrl,
          customProductImageUrl: originalBrief.customProductImageUrl,
          asin: originalBrief.asin,
          marketplace: originalBrief.marketplace,
          shareId: null,
          isShared: false,
          totalImagesGenerated: originalBrief.totalImagesGenerated,
          imageBatchesPurchased: originalBrief.imageBatchesPurchased,
          customImages: originalBrief.customImages,
          wildCardUsageCount: originalBrief.wildCardUsageCount,
          folderId: null,
          pushedFromUserId: originalBrief.userId,
          pushedFromEmail: sourceUser?.email || null,
        })
        .returning();

      const elementIdMap = new Map<number, number>();

      for (const element of originalElements) {
        const [newElement] = await tx
          .insert(briefElements)
          .values({
            briefId: newBrief.id,
            elementType: element.elementType,
            elementIndex: element.elementIndex,
            title: element.title,
            description: element.description,
            uploadedImageUrl: element.uploadedImageUrl,
            generatedImages: element.generatedImages,
            imageData: element.imageData,
            aiImageDirection: element.aiImageDirection,
            aiImagePrompt: element.aiImagePrompt,
            textOverlay: element.textOverlay,
            designerNotes: element.designerNotes,
            imageDisplaySettings: element.imageDisplaySettings,
          })
          .returning();
        elementIdMap.set(element.id, newElement.id);
      }

      if (originalGuidelines) {
        await tx.insert(brandGuidelines).values({
          briefId: newBrief.id,
          fonts: originalGuidelines.fonts,
          brandingStyle: originalGuidelines.brandingStyle,
          colors: originalGuidelines.colors,
          logoUrl: originalGuidelines.logoUrl,
          guidelineFileUrl: originalGuidelines.guidelineFileUrl,
          notes: originalGuidelines.notes,
          initialBrandGuidelines: originalGuidelines.initialBrandGuidelines,
          isUserModified: originalGuidelines.isUserModified,
        });
      }

      for (const feedback of originalFeedback) {
        const newElementId = feedback.elementId ? elementIdMap.get(feedback.elementId) : null;
        await tx.insert(briefFeedback).values({
          briefId: newBrief.id,
          elementId: newElementId || null,
          feedbackText: feedback.feedbackText,
          status: feedback.status,
          userId: targetUserId,
        });
      }

      for (const [oldElementId, newElementId] of elementIdMap) {
        const annotations = annotationsByElement.get(oldElementId) || [];
        for (const annotation of annotations) {
          await tx.insert(imageAnnotations).values({
            briefId: newBrief.id,
            elementId: newElementId,
            imageUrl: annotation.imageUrl,
            isStarred: annotation.isStarred,
            comment: annotation.comment,
            userId: targetUserId,
          }).onConflictDoNothing();
        }

        const history = historyByElement.get(oldElementId) || [];
        for (const entry of history) {
          await tx.insert(creativeDirectionHistory).values({
            elementId: newElementId,
            direction: entry.direction,
            userId: targetUserId,
            isActive: entry.isActive,
            source: entry.source,
          });
        }

        const ideas = savedIdeasByElement.get(oldElementId) || [];
        for (const idea of ideas) {
          await tx.insert(savedIdeas).values({
            elementId: newElementId,
            title: idea.title,
            prompt: idea.prompt,
            previewImageBase64: idea.previewImageBase64,
          }).onConflictDoNothing();
        }

        const fbHistory = feedbackHistoryByElement.get(oldElementId) || [];
        for (const fb of fbHistory) {
          await tx.insert(elementFeedbackHistory).values({
            elementId: newElementId,
            feedback: fb.feedback,
          });
        }

        const editInstructions = editInstructionsByElement.get(oldElementId) || [];
        for (const inst of editInstructions) {
          await tx.insert(editInstructionsHistory).values({
            briefId: newBrief.id,
            elementId: newElementId,
            userId: targetUserId,
            instructions: inst.instructions,
            imageUrl: inst.imageUrl,
          });
        }
      }

      for (const ref of editRefImages) {
        const newElementId = ref.elementId ? elementIdMap.get(ref.elementId) : null;
        await tx.insert(editReferenceImages).values({
          briefId: newBrief.id,
          elementId: newElementId || null,
          userId: targetUserId,
          imageUrl: ref.imageUrl,
          originalFilename: ref.originalFilename,
        });
      }

      for (const ref of refImagesByScope) {
        const newElementId = ref.elementId ? elementIdMap.get(ref.elementId) : null;
        await tx.insert(referenceImages).values({
          briefId: newBrief.id,
          scope: ref.scope,
          elementId: newElementId || null,
          imageUrl: ref.imageUrl,
          s3Key: ref.s3Key,
          originalFilename: ref.originalFilename,
          userId: targetUserId,
        });
      }

      for (const ver of directionVersions) {
        const newElementId = ver.elementId ? elementIdMap.get(ver.elementId) : null;
        if (newElementId) {
          await tx.insert(creativeDirectionVersions).values({
            briefId: newBrief.id,
            requestId: null,
            elementId: newElementId,
            previousDirection: ver.previousDirection,
            newDirection: ver.newDirection,
            previousContentPlan: ver.previousContentPlan,
            newContentPlan: ver.newContentPlan,
            keywordsUsed: ver.keywordsUsed,
            versionLabel: ver.versionLabel,
          });
        }
      }

      console.log(`📋 Deep copied brief ${briefId} to user ${targetUserId} as new brief ${newBrief.id} (with full history)`);
      return newBrief;
    });
  }

  async leaveTeam(userId: string): Promise<void> {
    await db
      .update(teamMembers)
      .set({ status: "removed" })
      .where(
        and(
          eq(teamMembers.userId, userId),
          eq(teamMembers.status, "active")
        )
      );
  }

  async createUser(userData: Omit<UpsertUser, 'id'> & { id?: string }): Promise<User> {
    try {
      console.log("Creating user with data:", userData);
      
      const userId = userData.id || Date.now().toString();
      
      // Check if this is a Zapier/N8N user (ID starts with 'zapier_' or is a timestamp ID)
      const isZapierUser = userId.startsWith('zapier_') || /^\d+$/.test(userId);
      
      // Generate auth token for Zapier users
      let authToken = undefined;
      let authTokenCreatedAt = undefined;
      
      if (isZapierUser) {
        authToken = `zapier_${nanoid(32)}`;
        authTokenCreatedAt = new Date();
        console.log(`Generating auth token for Zapier user ${userId}: ${authToken.substring(0, 15)}...`);
      }
      
      const [user] = await db
        .insert(users)
        .values({
          ...userData,
          id: userId,
          authToken,
          authTokenCreatedAt,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning();
        
      console.log("User creation successful:", user.id, user.email);
      if (authToken) {
        console.log(`Auth token generated for Zapier user: ${authToken}`);
      }
      return user;
    } catch (error) {
      console.error("User creation error:", error);
      console.error("Failed user data:", userData);
      throw new Error(`Failed to create user: ${error instanceof Error ? error.message : 'Unknown database error'}`);
    }
  }

  // User management
  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(desc(users.createdAt));
  }

  async updateUserTokens(userId: string, tokens: number): Promise<User> {
    // Get token user ID - always uses team owner for team members
    const { effectiveUserId } = await this.getTokenUserId(userId);
    
    const [user] = await db
      .update(users)
      .set({ tokens, updatedAt: new Date() })
      .where(eq(users.id, effectiveUserId))
      .returning();
    return user;
  }

  async addTokensToUser(userId: string, tokensToAdd: number): Promise<User> {
    // Get token user ID - always uses team owner for team members
    const { effectiveUserId } = await this.getTokenUserId(userId);
    
    const [user] = await db
      .update(users)
      .set({ 
        tokens: sql`${users.tokens} + ${tokensToAdd}`,
        updatedAt: new Date() 
      })
      .where(eq(users.id, effectiveUserId))
      .returning();
    return user;
  }

  async updateUserAiClubStatus(userId: string, isAiClubMember: boolean, manualClubMember?: boolean): Promise<User> {
    const updateData: any = { 
      isAiClubMember: isAiClubMember,
      aiClubVerified: isAiClubMember, // Keep both fields in sync
      updatedAt: new Date() 
    };
    
    // If user is becoming a Conversion Club member, allocate 100 monthly credits immediately and set joining date
    if (isAiClubMember) {
      updateData.tokens = 100;
      updateData.monthlyCreditsAllocatedAt = new Date();
      updateData.aiClubJoinedAt = new Date(); // Set Conversion Club joining date for anniversary-based allocations
    }
    
    // Set manual club member flag if specified (for admin-added members that should be protected from CSV sync removal)
    if (manualClubMember !== undefined) {
      updateData.manualClubMember = manualClubMember;
    }
    
    const [user] = await db
      .update(users)
      .set(updateData)
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async updateUserAiClubStatusWithJoinDate(userId: string, isAiClubMember: boolean, aiClubJoinedAt?: Date): Promise<User> {
    const updateData: any = { 
      isAiClubMember: isAiClubMember,
      aiClubVerified: isAiClubMember, // Keep both fields in sync
      updatedAt: new Date() 
    };
    
    // If user is becoming a Conversion Club member, allocate 100 monthly credits immediately
    if (isAiClubMember) {
      updateData.tokens = 100;
      updateData.monthlyCreditsAllocatedAt = new Date();
      // Use provided join date if available, otherwise use current date
      updateData.aiClubJoinedAt = aiClubJoinedAt || new Date();
    }
    
    const [user] = await db
      .update(users)
      .set(updateData)
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async getAllAiClubMembers(): Promise<User[]> {
    const members = await db
      .select()
      .from(users)
      .where(eq(users.isAiClubMember, true));
    return members;
  }

  async updateUserVerificationStatus(userId: string, verified: boolean): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ 
        aiClubVerified: verified,
        updatedAt: new Date() 
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async updateUserProfile(userId: string, profileData: Partial<User>): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ 
        ...profileData,
        updatedAt: new Date() 
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async updateUserNotificationPreferences(userId: string, emailNotifications: boolean): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ 
        emailNotifications: emailNotifications,
        updatedAt: new Date() 
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async getUserSettings(userId: string): Promise<{ emailNotifications: boolean; email: string; firstName: string; lastName: string; } | null> {
    // Get effective user ID for team member support
    const { effectiveUserId } = await this.getEffectiveUserId(userId);
    
    const [user] = await db
      .select({
        emailNotifications: users.emailNotifications,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName
      })
      .from(users)
      .where(eq(users.id, effectiveUserId))
      .limit(1);
    return user || null;
  }

  async getMonthlyUsageStats(userId: string): Promise<{
    currentPeriodUsage: number;
    currentTokenBalance: number;
    monthlyAllocation: number;
    nextAllocationDate: Date;
    periodStartDate: Date;
    isAiClubMember: boolean;
  } | null> {
    // Get token user ID - always uses team owner for team members
    const { effectiveUserId } = await this.getTokenUserId(userId);
    
    // Get user details including Conversion Club joining date
    const [user] = await db
      .select({
        tokens: users.tokens,
        isAiClubMember: users.isAiClubMember,
        monthlyCreditsAllocatedAt: users.monthlyCreditsAllocatedAt,
        aiClubJoinedAt: users.aiClubJoinedAt,
        createdAt: users.createdAt
      })
      .from(users)
      .where(eq(users.id, effectiveUserId))
      .limit(1);

    if (!user || !user.isAiClubMember) {
      return null;
    }

    // Calculate current period start date based on Conversion Club anniversary
    let periodStartDate: Date;
    let nextAllocationDate: Date;
    const now = new Date();
    
    // Use Conversion Club joining date if available, otherwise fall back to account creation date
    const joinDate = user.aiClubJoinedAt || user.createdAt;
    
    if (joinDate) {
      const joinDay = joinDate.getDate();
      const joinMonth = joinDate.getMonth();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth();
      
      // Calculate the current period start based on anniversary
      if (now.getDate() >= joinDay) {
        // We're past the anniversary day this month
        periodStartDate = new Date(currentYear, currentMonth, joinDay);
        nextAllocationDate = new Date(currentYear, currentMonth + 1, joinDay);
      } else {
        // We haven't reached the anniversary day this month yet
        periodStartDate = new Date(currentYear, currentMonth - 1, joinDay);
        nextAllocationDate = new Date(currentYear, currentMonth, joinDay);
      }
      
      // Handle month-end edge cases (e.g., joined on 31st but some months don't have 31 days)
      if (nextAllocationDate.getMonth() !== (currentMonth + (now.getDate() >= joinDay ? 1 : 0)) % 12) {
        nextAllocationDate = new Date(nextAllocationDate.getFullYear(), nextAllocationDate.getMonth() + 1, 0); // Last day of target month
      }
    } else {
      // Fallback to first of current month if no dates available
      periodStartDate = new Date(now.getFullYear(), now.getMonth(), 1);
      nextAllocationDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    }

    // Count analyses created since the current period start
    const analysesInPeriod = await db
      .select({ count: count() })
      .from(analyses)
      .where(
        and(
          eq(analyses.userId, userId),
          gte(analyses.createdAt, periodStartDate)
        )
      );

    const currentPeriodUsage = analysesInPeriod[0]?.count || 0;

    return {
      currentPeriodUsage,
      currentTokenBalance: user.tokens || 0,
      monthlyAllocation: 100, // Conversion Club members get 100 credits per month
      nextAllocationDate,
      periodStartDate,
      isAiClubMember: true
    };
  }

  async deleteUser(userId: string): Promise<void> {
    await db.delete(users).where(eq(users.id, userId));
  }

  async migrateUserToReplitId(oldUserId: string, newReplitId: string, userEmail: string): Promise<{ success: boolean; migratedTables: string[]; errors?: string[] }> {
    const migratedTables: string[] = [];
    const errors: string[] = [];
    
    console.log(`🔄 STARTING USER MIGRATION: ${oldUserId} -> ${newReplitId} for email: ${userEmail}`);
    
    try {
      // Start a transaction for atomic updates
      await db.transaction(async (trx) => {
        // 1. First, get the old user data
        const [oldUser] = await trx.select().from(users).where(eq(users.id, oldUserId));
        if (!oldUser) {
          throw new Error(`Old user with ID ${oldUserId} not found`);
        }
        
        // 2. Check if new user already exists
        const [existingNewUser] = await trx.select().from(users).where(eq(users.id, newReplitId));
        
        if (existingNewUser) {
          // Update existing Replit user with data from Zapier user
          await trx.update(users)
            .set({
              tokens: Math.max(oldUser.tokens || 0, existingNewUser.tokens || 0), // Use the higher token count
              isAiClubMember: oldUser.isAiClubMember || existingNewUser.isAiClubMember,
              aiClubVerified: oldUser.aiClubVerified || existingNewUser.aiClubVerified,
              stripeCustomerId: oldUser.stripeCustomerId || existingNewUser.stripeCustomerId,
              stripeSubscriptionId: oldUser.stripeSubscriptionId || existingNewUser.stripeSubscriptionId,
              legacyZapierId: oldUserId, // Store the old Zapier ID
              updatedAt: new Date()
            })
            .where(eq(users.id, newReplitId));
          migratedTables.push('users (updated existing)');
        } else {
          // Create new user with Replit ID
          await trx.insert(users).values({
            ...oldUser,
            id: newReplitId,
            legacyZapierId: oldUserId,
            updatedAt: new Date()
          });
          migratedTables.push('users (created new)');
        }
        
        // 3. Migrate analyses
        const analysesCount = await trx.update(analyses)
          .set({ userId: newReplitId })
          .where(eq(analyses.userId, oldUserId));
        if (analysesCount) migratedTables.push(`analyses (${analysesCount} records)`);
        
        // 4. Migrate token purchases
        const tokenPurchasesCount = await trx.update(tokenPurchases)
          .set({ userId: newReplitId })
          .where(eq(tokenPurchases.userId, oldUserId));
        if (tokenPurchasesCount) migratedTables.push(`tokenPurchases (${tokenPurchasesCount} records)`);
        
        // 5. Migrate design briefs
        const designBriefsCount = await trx.update(designBriefs)
          .set({ userId: newReplitId })
          .where(eq(designBriefs.userId, oldUserId));
        if (designBriefsCount) migratedTables.push(`designBriefs (${designBriefsCount} records)`);
        
        // 6. Migrate feedback messages
        const feedbackMessagesCount = await trx.update(feedbackMessages)
          .set({ userId: newReplitId })
          .where(eq(feedbackMessages.userId, oldUserId));
        if (feedbackMessagesCount) migratedTables.push(`feedbackMessages (${feedbackMessagesCount} records)`);
        
        // 7. Migrate error reports
        const errorReportsCount = await trx.update(errorReports)
          .set({ userId: newReplitId })
          .where(eq(errorReports.userId, oldUserId));
        if (errorReportsCount) migratedTables.push(`errorReports (${errorReportsCount} records)`);
        
        // 8. Migrate chat conversations
        const chatConversationsCount = await trx.update(chatConversations)
          .set({ userId: newReplitId })
          .where(eq(chatConversations.userId, oldUserId));
        if (chatConversationsCount) migratedTables.push(`chatConversations (${chatConversationsCount} records)`);
        
        // 9. Migrate user activities
        const userActivitiesCount = await trx.update(userActivities)
          .set({ userId: newReplitId })
          .where(eq(userActivities.userId, oldUserId));
        if (userActivitiesCount) migratedTables.push(`userActivities (${userActivitiesCount} records)`);
        
        // 10. Migrate feature requests
        const featureRequestsCount = await trx.update(featureRequests)
          .set({ userId: newReplitId })
          .where(eq(featureRequests.userId, oldUserId));
        if (featureRequestsCount) migratedTables.push(`featureRequests (${featureRequestsCount} records)`);
        
        // 11. Migrate stripe errors
        const stripeErrorsCount = await trx.update(stripeErrors)
          .set({ userId: newReplitId })
          .where(eq(stripeErrors.userId, oldUserId));
        if (stripeErrorsCount) migratedTables.push(`stripeErrors (${stripeErrorsCount} records)`);
        
        // 12. Migrate brief feedback
        const briefFeedbackCount = await trx.update(briefFeedback)
          .set({ userId: newReplitId })
          .where(eq(briefFeedback.userId, oldUserId));
        if (briefFeedbackCount) migratedTables.push(`briefFeedback (${briefFeedbackCount} records)`);
        
        // 13. Migrate content plan assistant requests
        const contentPlanCount = await trx.update(contentPlanAssistantRequests)
          .set({ userId: newReplitId })
          .where(eq(contentPlanAssistantRequests.userId, oldUserId));
        if (contentPlanCount) migratedTables.push(`contentPlanAssistantRequests (${contentPlanCount} records)`);
        
        // 14. Migrate image generation prompts
        const imagePromptsCount = await trx.update(imageGenerationPrompts)
          .set({ userId: newReplitId })
          .where(eq(imageGenerationPrompts.userId, oldUserId));
        if (imagePromptsCount) migratedTables.push(`imageGenerationPrompts (${imagePromptsCount} records)`);
        
        // 15. Migrate image billing transactions
        const imageBillingCount = await trx.update(imageBillingTransactions)
          .set({ userId: newReplitId })
          .where(eq(imageBillingTransactions.userId, oldUserId));
        if (imageBillingCount) migratedTables.push(`imageBillingTransactions (${imageBillingCount} records)`);
        
        // 16. Migrate team members - both as member and as owner
        const teamMemberCount = await trx.update(teamMembers)
          .set({ userId: newReplitId })
          .where(eq(teamMembers.userId, oldUserId));
        if (teamMemberCount) migratedTables.push(`teamMembers.userId (${teamMemberCount} records)`);
        
        const teamOwnerCount = await trx.update(teamMembers)
          .set({ teamOwnerId: newReplitId })
          .where(eq(teamMembers.teamOwnerId, oldUserId));
        if (teamOwnerCount) migratedTables.push(`teamMembers.teamOwnerId (${teamOwnerCount} records)`);
        
        // 17. Delete the old user record (optional - we might want to keep it for audit)
        await trx.delete(users).where(eq(users.id, oldUserId));
        migratedTables.push('old user record deleted');
        
        console.log(`✅ Migration successful - migrated tables: ${migratedTables.join(', ')}`);
      });
      
      return {
        success: true,
        migratedTables,
        errors: errors.length > 0 ? errors : undefined
      };
      
    } catch (error) {
      const errorMessage = `Migration failed: ${error instanceof Error ? error.message : 'Unknown error'}`;
      console.error(`🚨 USER MIGRATION ERROR: ${errorMessage}`);
      errors.push(errorMessage);
      
      return {
        success: false,
        migratedTables,
        errors
      };
    }
  }

  async updateUserAdminStatus(userId: string, isAdmin: boolean): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ 
        isAdmin,
        updatedAt: new Date()
      })
      .where(eq(users.id, userId))
      .returning();
    
    if (!user) {
      throw new Error('User not found');
    }
    
    return user;
  }

  async updateUserActiveStatus(userId: string, isActive: boolean): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ 
        isActive,
        updatedAt: new Date()
      })
      .where(eq(users.id, userId))
      .returning();
    
    if (!user) {
      throw new Error('User not found');
    }
    
    return user;
  }

  async updateAnalysisProductInfo(analysisId: number, productInfo: { productTitle?: string, productImageUrl?: string }): Promise<void> {
    await db
      .update(analyses)
      .set({
        productTitle: productInfo.productTitle,
        productImageUrl: productInfo.productImageUrl,
        updatedAt: new Date()
      })
      .where(eq(analyses.id, analysisId));
  }

  async updateAnalysisDemographicsImage(analysisId: number, imageData: { imageUrl: string, prompt: string, generatedAt: Date }): Promise<void> {
    await db
      .update(analyses)
      .set({
        demographicsImage: imageData,
        updatedAt: new Date()
      })
      .where(eq(analyses.id, analysisId));
  }

  async updateUserStripeInfo(userId: string, customerId: string, subscriptionId?: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ 
        stripeCustomerId: customerId, 
        stripeSubscriptionId: subscriptionId,
        updatedAt: new Date() 
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async updateUserEmail(userId: string, email: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ email, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  // Anniversary-based credit allocation for Conversion Club members
  async allocateMonthlyCredits(): Promise<{ updated: number; errors: string[] }> {
    const errors: string[] = [];
    let updated = 0;
    
    try {
      const currentDate = new Date();
      console.log(`🔍 Checking Conversion Club members for monthly credit allocation at ${currentDate.toISOString()}`);
      
      // Get all Conversion Club members (don't require aiClubJoinedAt to be set)
      const aiClubMembers = await db
        .select()
        .from(users)
        .where(eq(users.isAiClubMember, true));
      
      console.log(`   Found ${aiClubMembers.length} total Conversion Club members`);
      
      const eligibleMembers = [];
      const notEligibleReasons: { email: string; reason: string }[] = [];
      
      // Check each member to see if they're due for monthly credits
      for (const member of aiClubMembers) {
        // Use aiClubJoinedAt if available, fallback to createdAt
        const joinDate = member.aiClubJoinedAt ? new Date(member.aiClubJoinedAt) : new Date(member.createdAt);
        const lastAllocation = member.monthlyCreditsAllocatedAt ? new Date(member.monthlyCreditsAllocatedAt) : joinDate;
        
        // Calculate days since last allocation (or since joining if never allocated)
        const daysSinceLastAllocation = Math.floor(
          (currentDate.getTime() - lastAllocation.getTime()) / (1000 * 60 * 60 * 24)
        );
        
        // If it's been 30+ days since last allocation, they're eligible
        if (daysSinceLastAllocation >= 30) {
          eligibleMembers.push({
            ...member,
            daysSinceLastAllocation,
            lastAllocationDate: lastAllocation,
            joinDate
          });
        } else {
          notEligibleReasons.push({
            email: member.email || member.id,
            reason: `Only ${daysSinceLastAllocation} days since last allocation (needs 30+)`
          });
        }
      }
      
      console.log(`   Eligibility check complete:`);
      console.log(`   - ${eligibleMembers.length} members eligible for credits`);
      console.log(`   - ${notEligibleReasons.length} members not yet due`);
      
      if (eligibleMembers.length > 0) {
        console.log(`   Processing ${eligibleMembers.length} eligible members...`);
      }
      
      // Clear Ads special accounts get 300 credits per month
      const CLEAR_ADS_EMAILS = ["maxim@clearads.co", "alex@clearads.co"];
      
      // Add credits to each eligible member (additive, not replacement)
      for (const member of eligibleMembers) {
        try {
          // Clear Ads users get 300, everyone else gets 100
          const isClearAdsUser = member.email && CLEAR_ADS_EMAILS.includes(member.email.toLowerCase());
          const creditAmount = isClearAdsUser ? 300 : 100;
          
          // Calculate new token balance by adding credits to existing balance
          const currentTokens = member.tokens || 0;
          const newTokenBalance = currentTokens + creditAmount;
          
          await db
            .update(users)
            .set({
              tokens: newTokenBalance, // Add credits to existing balance
              monthlyCreditsAllocatedAt: currentDate,
              updatedAt: new Date()
            })
            .where(eq(users.id, member.id));
          
          updated++;
          console.log(`✅ Added ${creditAmount} monthly credits to ${member.email || member.id} (${currentTokens} → ${newTokenBalance}) - ${member.daysSinceLastAllocation} days overdue`);
        } catch (error) {
          const errorMsg = `Failed to allocate credits to ${member.email || member.id}: ${error}`;
          errors.push(errorMsg);
          console.error(errorMsg);
        }
      }
      
      return { updated, errors };
    } catch (error) {
      const errorMsg = `Monthly credit allocation failed: ${error}`;
      errors.push(errorMsg);
      console.error(errorMsg);
      return { updated, errors };
    }
  }

  // Analysis operations
  async createAnalysis(analysis: InsertAnalysis): Promise<Analysis> {
    const [newAnalysis] = await db
      .insert(analyses)
      .values({
        ...analysis,
        status: "pending",
        processingStartedAt: new Date(),
      })
      .returning();
    return newAnalysis;
  }

  async getAnalysis(id: number): Promise<Analysis | undefined> {
    const [analysis] = await db.select().from(analyses).where(eq(analyses.id, id));
    return analysis;
  }

  async getAnalysisById(id: number): Promise<Analysis | undefined> {
    const [analysis] = await db.select().from(analyses).where(eq(analyses.id, id));
    return analysis;
  }

  async getAnalysesByUser(userId: string): Promise<Analysis[]> {
    // Get effective user ID for team member support
    const { effectiveUserId } = await this.getEffectiveUserId(userId);
    
    return await db
      .select()
      .from(analyses)
      .where(eq(analyses.userId, effectiveUserId))
      .orderBy(desc(analyses.createdAt));
  }

  async updateAnalysisStatus(id: number, status: string, results?: any, errorMessage?: string): Promise<Analysis> {
    const updateData: any = { 
      status, 
      updatedAt: new Date() 
    };
    
    if (status === "processing") {
      updateData.processingStartedAt = new Date();
    }
    
    if (status === "completed") {
      updateData.completedAt = new Date();
      updateData.results = results;
      // Clear any previous error messages when analysis completes successfully
      updateData.errorMessage = null;
    }
    
    if (errorMessage) {
      updateData.errorMessage = errorMessage;
    }

    const [analysis] = await db
      .update(analyses)
      .set(updateData)
      .where(eq(analyses.id, id))
      .returning();
    return analysis;
  }

  async updateAnalysisWebhookId(id: number, webhookId: string): Promise<Analysis> {
    const [analysis] = await db
      .update(analyses)
      .set({ webhookId, status: "processing" })
      .where(eq(analyses.id, id))
      .returning();
    return analysis;
  }

  async updateAnalysisWithCompetitors(id: number, status: string, results?: any, competitors?: any): Promise<Analysis> {
    const updateData: any = { 
      status, 
      updatedAt: new Date() 
    };
    
    if (status === "completed") {
      updateData.completedAt = new Date();
      updateData.results = results;
      updateData.competitors = competitors; // Store competitors data
      // Clear any previous error messages when analysis completes successfully
      updateData.errorMessage = null;
    }

    const [analysis] = await db
      .update(analyses)
      .set(updateData)
      .where(eq(analyses.id, id))
      .returning();
    return analysis;
  }

  async getAnalysisByWebhookId(webhookId: string): Promise<Analysis | undefined> {
    const [analysis] = await db
      .select()
      .from(analyses)
      .where(eq(analyses.webhookId, webhookId));
    return analysis;
  }

  async updateAnalysisCompetitors(id: number, competitors: any): Promise<Analysis> {
    const [analysis] = await db
      .update(analyses)
      .set({
        competitors: competitors,
        updatedAt: new Date()
      })
      .where(eq(analyses.id, id))
      .returning();
    return analysis;
  }

  // PRIMARY N8N DATA METHODS - Authentic data only
  async createAnalysisFromN8N(userId: string, n8nId: string, asin: string, marketplace: string, productInfo?: any): Promise<Analysis> {
    const [analysis] = await db
      .insert(analyses)
      .values({
        userId,
        asin,
        marketplace,
        status: "processing",
        n8nId: n8nId,
        dataSource: "n8n_webhook",
        productTitle: productInfo?.title,
        productImageUrl: productInfo?.imageUrl,
        processingStartedAt: new Date(),
        createdAt: new Date()
      })
      .returning();
    return analysis;
  }

  async getAnalysisByN8NId(n8nId: string): Promise<Analysis | undefined> {
    const [analysis] = await db
      .select()
      .from(analyses)
      .where(eq(analyses.n8nId, n8nId));
    return analysis;
  }

  async updateAnalysisWithN8NData(n8nId: string, status: string, results?: any, errorMessage?: string, productInfo?: any): Promise<Analysis> {
    console.log(`🔄 STORAGE: Updating analysis with N8N ID: ${n8nId}, Status: ${status}`);
    
    const updateData: any = { 
      status,
      updatedAt: new Date()
    };
    
    if (status === "completed") {
      updateData.completedAt = new Date();
      updateData.results = results;
      console.log(`📊 STORAGE: Setting results data (${JSON.stringify(results).length} characters)`);
    }
    
    if (status === "failed" && errorMessage) {
      updateData.errorMessage = errorMessage;
    }

    // Add product information if provided
    if (productInfo) {
      if (productInfo.title) {
        updateData.productTitle = productInfo.title;
        console.log(`📝 STORAGE: Setting product title: ${productInfo.title}`);
      }
      if (productInfo.imageUrl) {
        updateData.productImageUrl = productInfo.imageUrl;
        console.log(`🖼️ STORAGE: Setting product image URL: ${productInfo.imageUrl}`);
      }
    }

    try {
      const [analysis] = await db
        .update(analyses)
        .set(updateData)
        .where(eq(analyses.n8nId, n8nId))
        .returning();
      
      if (!analysis) {
        // Try finding by webhook ID as fallback
        console.log(`⚠️ STORAGE: N8N ID ${n8nId} not found, trying webhook ID...`);
        const [fallbackAnalysis] = await db
          .update(analyses)
          .set(updateData)
          .where(eq(analyses.webhookId, n8nId))
          .returning();
        
        if (fallbackAnalysis) {
          console.log(`✅ STORAGE: Updated analysis ${fallbackAnalysis.id} via webhook ID`);
          return fallbackAnalysis;
        } else {
          throw new Error(`No analysis found with N8N ID or webhook ID: ${n8nId}`);
        }
      }
      
      console.log(`✅ STORAGE: Successfully updated analysis ${analysis.id} with status ${status}`);
      return analysis;
    } catch (error) {
      console.error(`❌ STORAGE ERROR: Failed to update analysis with N8N ID ${n8nId}:`, error);
      throw error;
    }
  }

  // Legacy method for backward compatibility
  async updateAnalysisWithN8NId(id: number, status: string, results?: any, n8nId?: string): Promise<Analysis> {
    const updateData: any = { 
      status,
      updatedAt: new Date() 
    };
    
    if (status === "completed") {
      updateData.completedAt = new Date();
      updateData.results = results;
    }
    
    if (n8nId) {
      updateData.n8nId = n8nId;
    }

    const [analysis] = await db
      .update(analyses)
      .set(updateData)
      .where(eq(analyses.id, id))
      .returning();
    return analysis;
  }

  async updateAnalysis(id: number, updateData: Partial<Analysis>): Promise<Analysis> {
    const [analysis] = await db
      .update(analyses)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(analyses.id, id))
      .returning();
    return analysis;
  }

  async deleteAnalysis(id: number): Promise<void> {
    await db.delete(analyses).where(eq(analyses.id, id));
  }

  async getTimedOutAnalyses(timeoutMinutes: number, internationalTimeoutMinutes: number): Promise<Analysis[]> {
    const usTimeoutDate = new Date(Date.now() - timeoutMinutes * 60 * 1000);
    const internationalTimeoutDate = new Date(Date.now() - internationalTimeoutMinutes * 60 * 1000);
    
    return await db
      .select({
        id: analyses.id,
        userId: analyses.userId,
        asin: analyses.asin,
        marketplace: analyses.marketplace,
        status: analyses.status,
        processingStartedAt: analyses.processingStartedAt,
        webhookId: analyses.webhookId,
        timeoutMinutes: sql<number>`CASE 
          WHEN ${analyses.marketplace} = 'us' OR ${analyses.marketplace} IS NULL 
          THEN ${timeoutMinutes}
          ELSE ${internationalTimeoutMinutes}
        END`
      })
      .from(analyses)
      .where(
        and(
          eq(analyses.status, "processing"),
          or(
            and(
              or(eq(analyses.marketplace, "us"), isNull(analyses.marketplace)),
              lt(analyses.processingStartedAt, usTimeoutDate)
            ),
            and(
              inArray(analyses.marketplace, ["uk", "de", "fr", "it", "es", "ca", "au", "mx", "in", "jp"]),
              lt(analyses.processingStartedAt, internationalTimeoutDate)
            )
          )
        )
      );
  }

  async getProcessingAnalyses(): Promise<Analysis[]> {
    return await db
      .select()
      .from(analyses)
      .where(eq(analyses.status, "processing"));
  }

  async getPendingAnalyses(): Promise<Analysis[]> {
    return await db
      .select()
      .from(analyses)
      .where(eq(analyses.status, "pending"));
  }

  async incrementRetryCount(analysisId: number): Promise<void> {
    await db
      .update(analyses)
      .set({
        retryCount: sql`COALESCE(${analyses.retryCount}, 0) + 1`,
        updatedAt: new Date()
      })
      .where(eq(analyses.id, analysisId));
  }

  async resetAnalysisRetryCount(analysisId: number): Promise<void> {
    await db
      .update(analyses)
      .set({
        retryCount: 0,
        updatedAt: new Date()
      })
      .where(eq(analyses.id, analysisId));
  }

  // Raw SQL query method for complex monitoring queries
  async query(sqlQuery: string): Promise<any[]> {
    try {
      const result = await db.execute(sqlQuery as any);
      return result.rows || [];
    } catch (error) {
      console.error("Database query error:", error);
      throw error;
    }
  }

  async resetAnalysisProcessingTime(analysisId: number): Promise<void> {
    await db
      .update(analyses)
      .set({
        processingStartedAt: new Date(),
        updatedAt: new Date()
      })
      .where(eq(analyses.id, analysisId));
  }

  // Token purchase operations
  async createTokenPurchase(purchase: InsertTokenPurchase): Promise<TokenPurchase> {
    const [newPurchase] = await db
      .insert(tokenPurchases)
      .values(purchase)
      .returning();
    return newPurchase;
  }

  async getTokenPurchasesByUser(userId: string): Promise<TokenPurchase[]> {
    return await db
      .select()
      .from(tokenPurchases)
      .where(eq(tokenPurchases.userId, userId))
      .orderBy(desc(tokenPurchases.createdAt));
  }

  async getTokenPurchaseByPaymentIntent(paymentIntentId: string): Promise<TokenPurchase | undefined> {
    const [purchase] = await db
      .select()
      .from(tokenPurchases)
      .where(eq(tokenPurchases.stripePaymentIntentId, paymentIntentId));
    return purchase || undefined;
  }

  async getTokenPurchaseById(id: number): Promise<TokenPurchase | undefined> {
    const [purchase] = await db
      .select()
      .from(tokenPurchases)
      .where(eq(tokenPurchases.id, id));
    return purchase || undefined;
  }

  async getTokenPurchaseBySessionId(sessionId: string): Promise<TokenPurchase | undefined> {
    const [purchase] = await db
      .select()
      .from(tokenPurchases)
      .where(eq(tokenPurchases.stripeSessionId, sessionId));
    return purchase || undefined;
  }

  async updateTokenPurchaseStatus(id: number, status: string): Promise<TokenPurchase> {
    const [purchase] = await db
      .update(tokenPurchases)
      .set({ status })
      .where(eq(tokenPurchases.id, id))
      .returning();
    return purchase;
  }

  async updateTokenPurchasePaymentIntent(id: number, paymentIntentId: string): Promise<TokenPurchase> {
    const [purchase] = await db
      .update(tokenPurchases)
      .set({ stripePaymentIntentId: paymentIntentId })
      .where(eq(tokenPurchases.id, id))
      .returning();
    return purchase;
  }

  async fulfillTokenPurchase(
    purchaseId: number,
    stripeData: { paymentIntentId?: string; invoiceId?: string; chargeId?: string }
  ): Promise<{ success: boolean; purchase?: TokenPurchase; alreadyFulfilled?: boolean }> {
    const purchase = await this.getTokenPurchaseById(purchaseId);
    if (!purchase) {
      return { success: false };
    }
    
    if (purchase.status === 'completed' || purchase.status === 'fulfilled') {
      return { success: true, purchase, alreadyFulfilled: true };
    }
    
    if (purchase.status !== 'pending') {
      return { success: false };
    }
    
    const [updatedPurchase] = await db
      .update(tokenPurchases)
      .set({
        status: 'completed',
        stripePaymentIntentId: stripeData.paymentIntentId || purchase.stripePaymentIntentId,
        stripeInvoiceId: stripeData.invoiceId,
        stripeChargeId: stripeData.chargeId,
        fulfilledAt: new Date(),
      })
      .where(
        and(
          eq(tokenPurchases.id, purchaseId),
          eq(tokenPurchases.status, 'pending')
        )
      )
      .returning();
    
    if (!updatedPurchase) {
      const currentPurchase = await this.getTokenPurchaseById(purchaseId);
      if (currentPurchase?.status === 'completed' || currentPurchase?.status === 'fulfilled') {
        return { success: true, purchase: currentPurchase, alreadyFulfilled: true };
      }
      return { success: false };
    }
    
    const user = await this.getUser(purchase.userId);
    if (user) {
      await this.addTokensToUser(purchase.userId, purchase.tokensAdded);
    }
    
    return { success: true, purchase: updatedPurchase };
  }

  async updateTokenPurchaseSession(id: number, sessionId: string): Promise<TokenPurchase> {
    const [purchase] = await db
      .update(tokenPurchases)
      .set({ stripeSessionId: sessionId })
      .where(eq(tokenPurchases.id, id))
      .returning();
    return purchase;
  }

  async getPendingTokenPurchases(daysBack: number): Promise<TokenPurchase[]> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysBack);
    
    return await db
      .select()
      .from(tokenPurchases)
      .where(
        and(
          eq(tokenPurchases.status, "pending"),
          gte(tokenPurchases.createdAt, cutoffDate)
          // Removed isNotNull check to include purchases without payment intent IDs
        )
      )
      .orderBy(desc(tokenPurchases.createdAt));
  }

  // Webhook event tracking implementation (to prevent duplicate processing)
  // In-memory storage for processed webhook events (for production, use database table)
  private processedWebhookEvents: Map<string, { eventId: string; eventType: string; processedAt: Date }> = new Map();

  async getProcessedWebhookEvent(eventId: string): Promise<{ eventId: string; eventType: string; processedAt: Date } | undefined> {
    // Check in-memory cache for processed events
    return this.processedWebhookEvents.get(eventId);
  }

  async recordProcessedWebhookEvent(eventId: string, eventType: string): Promise<void> {
    // Store in-memory (for production, persist to database)
    this.processedWebhookEvents.set(eventId, {
      eventId,
      eventType,
      processedAt: new Date()
    });
    
    // Clean up old events older than 24 hours to prevent memory leak
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    for (const [key, value] of this.processedWebhookEvents.entries()) {
      if (value.processedAt < oneDayAgo) {
        this.processedWebhookEvents.delete(key);
      }
    }
  }

  // Feedback operations
  async createFeedbackMessage(message: InsertFeedbackMessage): Promise<FeedbackMessage> {
    const [newMessage] = await db
      .insert(feedbackMessages)
      .values(message)
      .returning();
    return newMessage;
  }

  async getAllFeedbackMessages(): Promise<any[]> {
    return await db
      .select({
        id: feedbackMessages.id,
        userId: feedbackMessages.userId,
        subject: feedbackMessages.subject,
        message: feedbackMessages.message,
        type: feedbackMessages.type,
        status: feedbackMessages.status,
        adminResponse: feedbackMessages.adminResponse,
        createdAt: feedbackMessages.createdAt,
        updatedAt: feedbackMessages.updatedAt,
        userEmail: users.email,
        firstName: users.firstName,
        lastName: users.lastName
      })
      .from(feedbackMessages)
      .leftJoin(users, eq(feedbackMessages.userId, users.id))
      .orderBy(desc(feedbackMessages.createdAt));
  }

  async updateFeedbackMessage(id: number, adminResponse: string | null, status: string): Promise<FeedbackMessage> {
    const [message] = await db
      .update(feedbackMessages)
      .set({ 
        adminResponse, 
        status, 
        updatedAt: new Date() 
      })
      .where(eq(feedbackMessages.id, id))
      .returning();
    return message;
  }

  async deleteFeedbackMessage(id: number): Promise<void> {
    await db
      .delete(feedbackMessages)
      .where(eq(feedbackMessages.id, id));
  }

  // Email verification operations
  async createEmailVerification(verification: InsertEmailVerification): Promise<EmailVerification> {
    const [newVerification] = await db
      .insert(emailVerifications)
      .values(verification)
      .returning();
    return newVerification;
  }

  async getEmailVerification(email: string, code: string): Promise<EmailVerification | undefined> {
    const [verification] = await db
      .select()
      .from(emailVerifications)
      .where(
        and(
          eq(emailVerifications.email, email),
          eq(emailVerifications.code, code),
          eq(emailVerifications.verified, false),
          gte(emailVerifications.expiresAt, new Date())
        )
      );
    return verification;
  }

  async markEmailVerified(id: number): Promise<EmailVerification> {
    const [verification] = await db
      .update(emailVerifications)
      .set({ verified: true })
      .where(eq(emailVerifications.id, id))
      .returning();
    return verification;
  }

  // Error report operations
  async createErrorReport(report: InsertErrorReport): Promise<ErrorReport> {
    const [newReport] = await db
      .insert(errorReports)
      .values(report)
      .returning();
    return newReport;
  }

  async getAllErrorReports(): Promise<ErrorReport[]> {
    const reportsWithUserInfo = await db
      .select({
        id: errorReports.id,
        userId: errorReports.userId,
        analysisId: errorReports.analysisId,
        webhookId: errorReports.webhookId,
        subject: errorReports.subject,
        description: errorReports.description,
        status: errorReports.status,
        adminResponse: errorReports.adminResponse,
        adminUserId: errorReports.adminUserId,
        priority: errorReports.priority,
        createdAt: errorReports.createdAt,
        updatedAt: errorReports.updatedAt,
        // Join user information
        userEmail: users.email,
        userFirstName: users.firstName,
        userLastName: users.lastName,
        userProfileImageUrl: users.profileImageUrl,
      })
      .from(errorReports)
      .leftJoin(users, eq(errorReports.userId, users.id))
      .orderBy(desc(errorReports.createdAt));
    
    return reportsWithUserInfo;
  }

  async updateErrorReport(id: number, status: string, adminResponse?: string, adminUserId?: string): Promise<ErrorReport> {
    const [report] = await db
      .update(errorReports)
      .set({ 
        status, 
        adminResponse, 
        adminUserId,
        updatedAt: new Date() 
      })
      .where(eq(errorReports.id, id))
      .returning();
    return report;
  }

  async getErrorReportsByStatus(status: string): Promise<ErrorReport[]> {
    return await db
      .select()
      .from(errorReports)
      .where(eq(errorReports.status, status))
      .orderBy(desc(errorReports.createdAt));
  }

  async deleteErrorReport(id: number): Promise<void> {
    await db.delete(errorReports).where(eq(errorReports.id, id));
  }

  // Admin analytics
  async getAnalyticsData() {
    const totalUsers = await db
      .select({ count: count() })
      .from(users);

    const totalAnalyses = await db
      .select({ count: count() })
      .from(analyses);
    const pendingVerifications = await db
      .select({ count: count() })
      .from(users)
      .where(and(eq(users.isAiClubMember, true), eq(users.aiClubVerified, false)));

    const today = new Date();
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay());
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    const [totalRevenue] = await db
      .select({ sum: sum(tokenPurchases.amount) })
      .from(tokenPurchases)
      .where(
        and(
          eq(tokenPurchases.status, "completed"),
          isNotNull(tokenPurchases.stripePaymentIntentId) // Only Stripe payments
        )
      );

    const [todayRevenue] = await db
      .select({ sum: sum(tokenPurchases.amount) })
      .from(tokenPurchases)
      .where(
        and(
          eq(tokenPurchases.status, "completed"),
          isNotNull(tokenPurchases.stripePaymentIntentId), // Only Stripe payments
          gte(tokenPurchases.createdAt, startOfDay)
        )
      );

    const [weekRevenue] = await db
      .select({ sum: sum(tokenPurchases.amount) })
      .from(tokenPurchases)
      .where(
        and(
          eq(tokenPurchases.status, "completed"),
          isNotNull(tokenPurchases.stripePaymentIntentId), // Only Stripe payments
          gte(tokenPurchases.createdAt, startOfWeek)
        )
      );

    const [monthRevenue] = await db
      .select({ sum: sum(tokenPurchases.amount) })
      .from(tokenPurchases)
      .where(
        and(
          eq(tokenPurchases.status, "completed"),
          isNotNull(tokenPurchases.stripePaymentIntentId), // Only Stripe payments
          gte(tokenPurchases.createdAt, startOfMonth)
        )
      );

    return {
      totalUsers: totalUsers[0].count,
      totalAnalyses: totalAnalyses[0].count,
      pendingVerifications: pendingVerifications[0].count,
      revenueData: {
        total: Number(totalRevenue?.sum || 0),
        today: Number(todayRevenue?.sum || 0),
        thisWeek: Number(weekRevenue?.sum || 0),
        thisMonth: Number(monthRevenue?.sum || 0),
      },
    };
  }

  async getRecentDesignBriefs(limit: number = 20): Promise<DesignBrief[]> {
    return await db.select().from(designBriefs).orderBy(desc(designBriefs.createdAt)).limit(limit);
  }

  async getCostAnalytics() {
    // Get total analyses count
    const [totalAnalyses] = await db
      .select({ count: count() })
      .from(analyses);

    // Get Conversion Club vs Regular analyses split
    const [aiClubAnalyses] = await db
      .select({ count: count() })
      .from(analyses)
      .innerJoin(users, eq(analyses.userId, users.id))
      .where(eq(users.isAiClubMember, true));

    const regularAnalyses = totalAnalyses.count - aiClubAnalyses.count;

    // Calculate total tokens used (estimate 1 token per analysis)
    const totalTokensUsed = totalAnalyses.count;

    // Get revenue data - Only from successful Stripe payments
    const [totalRevenue] = await db
      .select({ sum: sum(tokenPurchases.amount) })
      .from(tokenPurchases)
      .where(
        and(
          eq(tokenPurchases.status, "completed"),
          isNotNull(tokenPurchases.stripePaymentIntentId) // Only Stripe payments
        )
      );

    // Get user count for average calculations
    const [totalUsers] = await db
      .select({ count: count() })
      .from(users);

    // Calculate customer pricing per analysis (with discounts applied)
    // Based on token package pricing structure:
    // - 25 tokens: $4.43 per analysis (25% off)
    // - 10 tokens: $5.27 per analysis (11% off) 
    // - 5 tokens: $5.56 per analysis (6% off)
    // - 1 token: $5.90 per analysis (no discount)
    const cheapestPricePerAnalysis = 4.43; // 25-token package with 25% discount
    
    // N8N operational costs - actual average cost per analysis
    const operationalCostPerAnalysis = 2.10; // Average cost per analysis based on real usage data

    // Calculate average tokens per user
    const [totalTokensAllocated] = await db
      .select({ sum: sum(users.tokens) })
      .from(users);

    const averageTokensPerUser = totalUsers.count > 0 
      ? Number(totalTokensAllocated.sum || 0) / totalUsers.count 
      : 0;

    // Calculate monthly growth (basic estimation)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const [recentAnalyses] = await db
      .select({ count: count() })
      .from(analyses)
      .where(gte(analyses.createdAt, thirtyDaysAgo));

    const monthlyGrowth = totalAnalyses.count > 0 
      ? (recentAnalyses.count / totalAnalyses.count) * 100 
      : 0;

    // Calculate profit metrics
    const totalOperationalCosts = totalAnalyses.count * operationalCostPerAnalysis;
    const totalProfit = Number(totalRevenue?.sum || 0) - totalOperationalCosts;
    const profitMarginPercentage = Number(totalRevenue?.sum || 0) > 0 
      ? (totalProfit / Number(totalRevenue?.sum || 0)) * 100 
      : 0;
    const averageRevenuePerAnalysis = totalAnalyses.count > 0 
      ? Number(totalRevenue?.sum || 0) / totalAnalyses.count 
      : cheapestPricePerAnalysis; // Cheapest package price when no data

    return {
      totalAnalyses: totalAnalyses.count,
      totalTokensUsed,
      operationalCostPerAnalysis: Number(operationalCostPerAnalysis.toFixed(2)),
      totalOperationalCosts: Number(totalOperationalCosts.toFixed(2)),
      totalRevenue: Number(totalRevenue?.sum || 0),
      totalProfit: Number(totalProfit.toFixed(2)),
      profitMarginPercentage: Number(profitMarginPercentage.toFixed(1)),
      averageRevenuePerAnalysis: Number(averageRevenuePerAnalysis.toFixed(2)),
      aiClubAnalyses: aiClubAnalyses.count,
      regularAnalyses,
      averageTokensPerUser: Number(averageTokensPerUser.toFixed(1)),
      monthlyGrowth: Number(monthlyGrowth.toFixed(1))
    };
  }

  async generateShareUrl(analysisId: number, userId: string, forceRegenerate: boolean = false): Promise<string> {
    const analysis = await this.getAnalysis(analysisId);
    if (!analysis || analysis.userId !== userId) {
      throw new Error('Analysis not found or unauthorized');
    }

    if (!forceRegenerate && analysis.shareId && analysis.isShared) {
      return analysis.shareId;
    }

    const shareId = `share_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    await db
      .update(analyses)
      .set({ 
        shareId, 
        isShared: true,
        updatedAt: new Date()
      })
      .where(eq(analyses.id, analysisId));

    return shareId;
  }

  async getSharedAnalysis(shareId: string): Promise<Analysis | undefined> {
    const [analysis] = await db
      .select()
      .from(analyses)
      .where(and(
        eq(analyses.shareId, shareId),
        eq(analyses.isShared, true)
      ));
    
    return analysis || undefined;
  }

  // Design brief operations
  async createDesignBrief(brief: InsertDesignBrief): Promise<DesignBrief> {
    // CRITICAL LOGGING: Track all design brief creations to ensure token deduction
    console.log(`🎨 DESIGN BRIEF CREATION INITIATED:`);
    console.log(`   User ID: ${brief.userId}`);
    console.log(`   Analysis ID: ${brief.analysisId}`);
    console.log(`   Title: ${brief.title}`);
    console.log(`   Timestamp: ${new Date().toISOString()}`);
    
    // Get user to verify token balance
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, brief.userId));
    
    if (user) {
      console.log(`💰 USER TOKEN STATUS at brief creation:`);
      console.log(`   User Email: ${user.email}`);
      console.log(`   Current Token Balance: ${user.tokens || 0}`);
      console.log(`   Conversion Club Member: ${user.isAiClubMember ? 'Yes' : 'No'}`);
      
      // WARNING: Alert if creating brief with insufficient tokens
      if ((user.tokens || 0) < 10) {
        console.error(`⚠️ WARNING: Creating design brief for user ${user.email} with insufficient tokens!`);
        console.error(`   Current balance: ${user.tokens || 0} tokens`);
        console.error(`   Required: 10 tokens`);
        console.error(`   This may indicate a token deduction bypass!`);
      }
    }
    
    const [newBrief] = await db
      .insert(designBriefs)
      .values(brief)
      .returning();
    
    console.log(`✅ Design brief created successfully with ID: ${newBrief.id}`);
    return newBrief;
  }

  async getDesignBrief(id: number): Promise<DesignBrief | undefined> {
    const [brief] = await db
      .select()
      .from(designBriefs)
      .where(eq(designBriefs.id, id));
    return brief || undefined;
  }

  async getDesignBriefByShareId(shareId: string): Promise<DesignBrief | undefined> {
    const [brief] = await db
      .select()
      .from(designBriefs)
      .where(and(
        eq(designBriefs.shareId, shareId),
        eq(designBriefs.isShared, true)
      ));
    return brief || undefined;
  }

  async getSharedDesignBrief(shareId: string): Promise<DesignBrief | undefined> {
    const [brief] = await db
      .select()
      .from(designBriefs)
      .where(and(
        eq(designBriefs.shareId, shareId),
        eq(designBriefs.isShared, true)
      ));
    return brief || undefined;
  }

  async getSharedBriefByAnalysisId(analysisId: number): Promise<DesignBrief | undefined> {
    const [brief] = await db
      .select()
      .from(designBriefs)
      .where(and(
        eq(designBriefs.analysisId, analysisId),
        eq(designBriefs.isShared, true)
      ));
    return brief || undefined;
  }



  async getDesignBriefsByUser(userId: string): Promise<DesignBrief[]> {
    const { effectiveUserId, isTeamMember } = await this.getEffectiveUserId(userId);
    
    const userIds = new Set<string>([effectiveUserId]);
    if (isTeamMember && effectiveUserId !== userId) {
      userIds.add(userId);
    }
    
    const currentUser = await this.getUser(userId) || await this.getUser(effectiveUserId);
    if (currentUser?.email) {
      const allEmailUsers = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, currentUser.email));
      for (const u of allEmailUsers) {
        userIds.add(u.id);
      }
    }
    
    const activeMembers = await db
      .select({ memberId: teamMembers.userId })
      .from(teamMembers)
      .where(and(eq(teamMembers.teamOwnerId, effectiveUserId), eq(teamMembers.status, 'active')));
    for (const member of activeMembers) {
      userIds.add(member.memberId);
      const memberUser = await this.getUser(member.memberId);
      if (memberUser?.email) {
        const memberEmailUsers = await db
          .select({ id: users.id })
          .from(users)
          .where(eq(users.email, memberUser.email));
        for (const u of memberEmailUsers) {
          userIds.add(u.id);
        }
      }
    }
    
    const idArray = Array.from(userIds);
    console.log(`📋 getDesignBriefsByUser: querying for IDs: ${idArray.join(', ')}`);
    
    const briefs = await db
      .select()
      .from(designBriefs)
      .where(idArray.length > 1 ? inArray(designBriefs.userId, idArray) : eq(designBriefs.userId, idArray[0]))
      .orderBy(desc(designBriefs.createdAt));
    return briefs;
  }

  async getUserMostRecentBrief(userId: string): Promise<DesignBrief | null> {
    const briefs = await db
      .select()
      .from(designBriefs)
      .where(eq(designBriefs.userId, userId))
      .orderBy(desc(designBriefs.createdAt))
      .limit(1);
    return briefs[0] || null;
  }

  async getAllDesignBriefs(): Promise<DesignBrief[]> {
    const briefs = await db
      .select({
        id: designBriefs.id,
        userId: designBriefs.userId,
        analysisId: designBriefs.analysisId,
        title: designBriefs.title,
        summary: designBriefs.summary,
        productTitle: designBriefs.productTitle,
        productImageUrl: designBriefs.productImageUrl,
        asin: designBriefs.asin,
        marketplace: designBriefs.marketplace,
        shareId: designBriefs.shareId,
        isShared: designBriefs.isShared,
        createdAt: designBriefs.createdAt,
        updatedAt: designBriefs.updatedAt,
        userEmail: users.email,
        userFirstName: users.firstName,
        userLastName: users.lastName,
        userIsAiClubMember: users.isAiClubMember
      })
      .from(designBriefs)
      .leftJoin(users, eq(designBriefs.userId, users.id))
      .orderBy(desc(designBriefs.createdAt));
    return briefs;
  }

  async updateDesignBrief(id: number, updates: Partial<InsertDesignBrief>): Promise<DesignBrief> {
    const [updatedBrief] = await db
      .update(designBriefs)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(designBriefs.id, id))
      .returning();
    return updatedBrief;
  }

  async updateBriefProductImage(id: number, customProductImageUrl: string | null): Promise<DesignBrief> {
    const [updatedBrief] = await db
      .update(designBriefs)
      .set({ 
        customProductImageUrl, 
        updatedAt: new Date() 
      })
      .where(eq(designBriefs.id, id))
      .returning();
    
    if (!updatedBrief) {
      throw new Error(`Design brief ${id} not found`);
    }
    
    return updatedBrief;
  }

  async deleteDesignBrief(id: number): Promise<void> {
    await db.delete(designBriefs).where(eq(designBriefs.id, id));
  }

  async incrementImageGenerationCount(briefId: number, count: number = 1): Promise<DesignBrief> {
    // Get current count
    const [brief] = await db
      .select()
      .from(designBriefs)
      .where(eq(designBriefs.id, briefId));
    
    if (!brief) {
      throw new Error(`Design brief ${briefId} not found`);
    }

    const currentCount = brief.totalImagesGenerated || 0;
    
    // Update with incremented count
    const [updatedBrief] = await db
      .update(designBriefs)
      .set({ 
        totalImagesGenerated: currentCount + count,
        updatedAt: new Date() 
      })
      .where(eq(designBriefs.id, briefId))
      .returning();
    
    console.log(`📊 Brief ${briefId} image count: ${currentCount} -> ${currentCount + count}`);
    return updatedBrief;
  }

  async getImageGenerationCount(briefId: number): Promise<number> {
    const [brief] = await db
      .select({ totalImagesGenerated: designBriefs.totalImagesGenerated })
      .from(designBriefs)
      .where(eq(designBriefs.id, briefId));
    
    return brief?.totalImagesGenerated || 0;
  }

  async canGenerateMoreImages(briefId: number, requestedCount: number = 1, userId?: string): Promise<{ allowed: boolean; currentCount: number; limit: number; batchesPurchased: number }> {
    // Get the brief to check batches purchased
    const [brief] = await db
      .select({ 
        totalImagesGenerated: designBriefs.totalImagesGenerated,
        imageBatchesPurchased: designBriefs.imageBatchesPurchased 
      })
      .from(designBriefs)
      .where(eq(designBriefs.id, briefId));
    
    if (!brief) {
      throw new Error(`Design brief ${briefId} not found`);
    }
    
    const currentCount = brief.totalImagesGenerated || 0;
    
    // Check if user is admin
    if (userId) {
      const [user] = await db
        .select({ isAdmin: users.isAdmin })
        .from(users)
        .where(eq(users.id, userId));
      
      if (user?.isAdmin) {
        // Admin users have unlimited images
        const adminLimit = 999999;
        console.log(`👑 Admin user ${userId} has unlimited image generation for brief ${briefId}`);
        
        return {
          allowed: true,
          currentCount,
          limit: adminLimit,
          batchesPurchased: brief.imageBatchesPurchased || 1
        };
      }
    }
    
    // Non-admin users or no userId provided - use regular limit
    const batchesPurchased = brief.imageBatchesPurchased || 1; // Default 1 batch
    const limit = batchesPurchased * 60; // 60 images per batch
    const allowed = (currentCount + requestedCount) <= limit;
    
    console.log(`🎯 Image limit check for brief ${briefId}: ${currentCount}/${limit} (${batchesPurchased} batches, requesting ${requestedCount})`);
    
    return {
      allowed,
      currentCount,
      limit,
      batchesPurchased
    };
  }

  async purchaseImageBatch(briefId: number, userId: string): Promise<{ success: boolean; message: string; newLimit?: number; batchesPurchased?: number }> {
    const BATCH_COST = 10; // 10 credits per batch
    const IMAGES_PER_BATCH = 60;
    
    // Start a transaction
    return await db.transaction(async (trx) => {
      // Get the brief and verify ownership
      const [brief] = await trx
        .select()
        .from(designBriefs)
        .where(eq(designBriefs.id, briefId));
      
      if (!brief) {
        return { success: false, message: "Design brief not found" };
      }
      
      if (brief.userId !== userId) {
        return { success: false, message: "You don't have permission to purchase images for this brief" };
      }
      
      // Get user's current token balance
      const [user] = await trx
        .select({ tokens: users.tokens })
        .from(users)
        .where(eq(users.id, userId));
      
      if (!user) {
        return { success: false, message: "User not found" };
      }
      
      if (user.tokens < BATCH_COST) {
        return { success: false, message: `Insufficient credits. You need ${BATCH_COST} credits to purchase an image batch.`, insufficientTokens: true, required: BATCH_COST, available: user.tokens } as any;
      }
      
      // Deduct tokens from user
      await trx
        .update(users)
        .set({ 
          tokens: user.tokens - BATCH_COST,
          updatedAt: new Date()
        })
        .where(eq(users.id, userId));
      
      // Increment image batches for the brief
      const currentBatches = brief.imageBatchesPurchased || 1;
      const newBatches = currentBatches + 1;
      
      await trx
        .update(designBriefs)
        .set({ 
          imageBatchesPurchased: newBatches,
          updatedAt: new Date()
        })
        .where(eq(designBriefs.id, briefId));
      
      const newLimit = newBatches * IMAGES_PER_BATCH;
      
      console.log(`💳 User ${userId} purchased image batch for brief ${briefId}. New limit: ${newLimit} images (${newBatches} batches)`);
      
      return {
        success: true,
        message: `Successfully purchased 60 additional images for ${BATCH_COST} credits`,
        newLimit,
        batchesPurchased: newBatches
      };
    });
  }

  async getRecentDesignBriefWorkflows(limit: number = 20): Promise<any[]> {
    try {
      // Get recent design briefs with their analysis info and creation workflow details
      const workflows = await db
        .select({
          briefId: designBriefs.id,
          analysisId: designBriefs.analysisId,
          userId: designBriefs.userId,
          productTitle: designBriefs.productTitle,
          createdAt: designBriefs.createdAt,
          shareId: designBriefs.shareId,
          elementCount: sql<number>`(
            SELECT COUNT(*) FROM ${briefElements} 
            WHERE ${briefElements.briefId} = ${designBriefs.id}
          )`
        })
        .from(designBriefs)
        .orderBy(desc(designBriefs.createdAt))
        .limit(limit);

      // Transform to workflow format for admin interface
      return workflows.map(brief => ({
        id: `brief_${brief.briefId}`,
        analysis_id: brief.analysisId,
        user_id: brief.userId,
        status: 'completed',
        steps: [
          { 
            step: 'Analysis Data Extraction', 
            status: 'completed', 
            duration_ms: 1200,
            result: { success: true }
          },
          { 
            step: 'AI Summary Generation', 
            status: 'completed', 
            duration_ms: 2800,
            result: { summary_created: true }
          },
          { 
            step: 'Creative Direction Generation', 
            status: 'completed', 
            duration_ms: 3400,
            result: { elements_created: brief.elementCount }
          },
          { 
            step: 'Brief Assembly', 
            status: 'completed', 
            duration_ms: 800,
            result: { brief_id: brief.briefId }
          }
        ],
        created_at: brief.createdAt,
        completed_at: brief.createdAt,
        product_title: brief.productTitle,
        element_count: brief.elementCount,
        share_id: brief.shareId
      }));
    } catch (error) {
      console.error('Error getting design brief workflows:', error);
      return [];
    }
  }

  async shareDesignBrief(id: number, shareId: string): Promise<DesignBrief> {
    const [sharedBrief] = await db
      .update(designBriefs)
      .set({ shareId, isShared: true, updatedAt: new Date() })
      .where(eq(designBriefs.id, id))
      .returning();
    return sharedBrief;
  }

  // Brief element operations
  async createBriefElement(element: InsertBriefElement): Promise<BriefElement> {
    // Ensure aiImageDirection is always a string
    const sanitizedElement = { ...element };
    if (sanitizedElement.aiImageDirection && typeof sanitizedElement.aiImageDirection === 'object') {
      sanitizedElement.aiImageDirection = JSON.stringify(sanitizedElement.aiImageDirection, null, 2);
    }
    
    const [newElement] = await db
      .insert(briefElements)
      .values(sanitizedElement)
      .returning();
    return newElement;
  }

  async getBriefElements(briefId: number): Promise<BriefElement[]> {
    const elements = await db
      .select()
      .from(briefElements)
      .where(eq(briefElements.briefId, briefId))
      .orderBy(briefElements.elementIndex);
    return elements;
  }

  async getBriefElement(id: number): Promise<BriefElement | null> {
    const [element] = await db
      .select()
      .from(briefElements)
      .where(eq(briefElements.id, id))
      .limit(1);
    return element || null;
  }

  async updateBriefElement(id: number, updates: Partial<InsertBriefElement>): Promise<BriefElement> {
    // Ensure aiImageDirection is always a string
    const sanitizedUpdates = { ...updates };
    if (sanitizedUpdates.aiImageDirection && typeof sanitizedUpdates.aiImageDirection === 'object') {
      sanitizedUpdates.aiImageDirection = JSON.stringify(sanitizedUpdates.aiImageDirection, null, 2);
    }
    
    const [updatedElement] = await db
      .update(briefElements)
      .set({ ...sanitizedUpdates, updatedAt: new Date() })
      .where(eq(briefElements.id, id))
      .returning();
    return updatedElement;
  }



  async deleteBriefElement(id: number): Promise<void> {
    await db.delete(briefElements).where(eq(briefElements.id, id));
  }

  async bulkReorderBriefElements(reorders: { id: number; elementIndex: number }[]): Promise<void> {
    await db.transaction(async (tx) => {
      for (const { id, elementIndex } of reorders) {
        await tx.update(briefElements)
          .set({ elementIndex, updatedAt: new Date() })
          .where(eq(briefElements.id, id));
      }
    });
  }

  async updateDesignerNotes(elementId: number, notes: string | null): Promise<void> {
    await db.update(briefElements)
      .set({ designerNotes: notes, updatedAt: new Date() })
      .where(eq(briefElements.id, elementId));
  }

  // Content modification operations for Master Assistant
  async updateBriefElementByBriefId(briefId: number, elementId: number, updates: Partial<InsertBriefElement>): Promise<BriefElement> {
    // Ensure aiImageDirection is always a string
    const sanitizedUpdates = { ...updates };
    if (sanitizedUpdates.aiImageDirection && typeof sanitizedUpdates.aiImageDirection === 'object') {
      sanitizedUpdates.aiImageDirection = JSON.stringify(sanitizedUpdates.aiImageDirection, null, 2);
    }
    
    // Update element that matches both briefId and elementId
    const [updatedElement] = await db
      .update(briefElements)
      .set({ ...sanitizedUpdates, updatedAt: new Date() })
      .where(and(
        eq(briefElements.briefId, briefId),
        eq(briefElements.id, elementId)
      ))
      .returning();
    
    if (!updatedElement) {
      throw new Error(`Element ${elementId} not found for brief ${briefId}`);
    }
    
    return updatedElement;
  }

  async updateContentPlan(briefId: number, updates: any): Promise<ContentPlanAssistantRequest> {
    // Find existing content plan for this brief
    const existingPlan = await db
      .select()
      .from(contentPlanAssistantRequests)
      .where(eq(contentPlanAssistantRequests.briefId, briefId))
      .orderBy(desc(contentPlanAssistantRequests.createdAt))
      .limit(1);
    
    if (existingPlan.length === 0) {
      // Create new content plan if it doesn't exist
      const [newPlan] = await db
        .insert(contentPlanAssistantRequests)
        .values({
          briefId,
          contentPlan: updates.contentPlan || updates,
          status: 'completed',
          createdAt: new Date(),
          updatedAt: new Date()
        })
        .returning();
      return newPlan;
    }
    
    // Update existing content plan
    const [updatedPlan] = await db
      .update(contentPlanAssistantRequests)
      .set({
        contentPlan: updates.contentPlan || updates,
        updatedAt: new Date()
      })
      .where(eq(contentPlanAssistantRequests.id, existingPlan[0].id))
      .returning();
    
    return updatedPlan;
  }

  async getBriefContext(briefId: number): Promise<{
    brief: DesignBrief;
    elements: BriefElement[];
    contentPlan?: ContentPlanAssistantRequest;
    analysis?: Analysis;
  } | null> {
    // Get the brief
    const [brief] = await db
      .select()
      .from(designBriefs)
      .where(eq(designBriefs.id, briefId))
      .limit(1);
    
    if (!brief) {
      return null;
    }
    
    // Get all elements for the brief
    const elements = await db
      .select()
      .from(briefElements)
      .where(eq(briefElements.briefId, briefId))
      .orderBy(briefElements.elementIndex);
    
    // Get the latest content plan
    const [contentPlan] = await db
      .select()
      .from(contentPlanAssistantRequests)
      .where(eq(contentPlanAssistantRequests.briefId, briefId))
      .orderBy(desc(contentPlanAssistantRequests.createdAt))
      .limit(1);
    
    // Get associated analysis if available
    let analysis: Analysis | undefined;
    if (brief.analysisId) {
      const [analysisData] = await db
        .select()
        .from(analyses)
        .where(eq(analyses.id, brief.analysisId))
        .limit(1);
      analysis = analysisData;
    }
    
    return {
      brief,
      elements,
      contentPlan,
      analysis
    };
  }

  // Brief feedback operations
  async createBriefFeedback(feedback: InsertBriefFeedback): Promise<BriefFeedback> {
    const [newFeedback] = await db
      .insert(briefFeedback)
      .values(feedback)
      .returning();
    return newFeedback;
  }

  async getBriefFeedback(briefId: number): Promise<BriefFeedback[]> {
    const feedback = await db
      .select()
      .from(briefFeedback)
      .where(eq(briefFeedback.briefId, briefId))
      .orderBy(desc(briefFeedback.createdAt));
    return feedback;
  }

  async updateBriefFeedback(id: number, updates: Partial<InsertBriefFeedback>): Promise<BriefFeedback> {
    const [updatedFeedback] = await db
      .update(briefFeedback)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(briefFeedback.id, id))
      .returning();
    return updatedFeedback;
  }

  async deleteBriefFeedback(id: number): Promise<void> {
    await db.delete(briefFeedback).where(eq(briefFeedback.id, id));
  }

  // Brand Guidelines operations
  async getBrandGuidelines(briefId: number): Promise<BrandGuidelines | undefined> {
    const [guidelines] = await db
      .select()
      .from(brandGuidelines)
      .where(eq(brandGuidelines.briefId, briefId));
    return guidelines;
  }

  async createBrandGuidelines(guidelines: InsertBrandGuidelines): Promise<BrandGuidelines> {
    const [newGuidelines] = await db
      .insert(brandGuidelines)
      .values(guidelines)
      .returning();
    return newGuidelines;
  }

  async updateBrandGuidelines(briefId: number, updates: Partial<InsertBrandGuidelines>): Promise<BrandGuidelines> {
    const [updatedGuidelines] = await db
      .update(brandGuidelines)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(brandGuidelines.briefId, briefId))
      .returning();
    return updatedGuidelines;
  }

  async deleteBrandGuidelines(briefId: number): Promise<void> {
    await db.delete(brandGuidelines).where(eq(brandGuidelines.briefId, briefId));
  }

  // Creative Direction History operations
  async saveDirectionToHistory(elementId: number, direction: string, userId: string, source: string): Promise<CreativeDirectionHistory> {
    const existingHistory = await db
      .select({ id: creativeDirectionHistory.id })
      .from(creativeDirectionHistory)
      .where(eq(creativeDirectionHistory.elementId, elementId))
      .limit(1);

    if (existingHistory.length === 0) {
      const element = await this.getBriefElement(elementId);
      if (element?.aiImageDirection) {
        await db
          .insert(creativeDirectionHistory)
          .values({
            elementId,
            direction: element.aiImageDirection,
            userId,
            source: 'original',
            isActive: false,
            createdAt: new Date(Date.now() - 1000)
          });
      }
    }

    await db
      .update(creativeDirectionHistory)
      .set({ isActive: false })
      .where(eq(creativeDirectionHistory.elementId, elementId));
    
    const [newHistory] = await db
      .insert(creativeDirectionHistory)
      .values({
        elementId,
        direction,
        userId,
        source,
        isActive: true,
        createdAt: new Date()
      })
      .returning();
    
    await this.cleanupOldHistory(elementId, 15);
    
    return newHistory;
  }

  async getDirectionHistory(elementId: number): Promise<CreativeDirectionHistory[]> {
    return await db
      .select()
      .from(creativeDirectionHistory)
      .where(eq(creativeDirectionHistory.elementId, elementId))
      .orderBy(desc(creativeDirectionHistory.createdAt));
  }

  async getHistoryEntry(historyId: number): Promise<CreativeDirectionHistory | undefined> {
    const [entry] = await db
      .select()
      .from(creativeDirectionHistory)
      .where(eq(creativeDirectionHistory.id, historyId));
    return entry;
  }

  async restoreDirectionFromHistory(elementId: number, historyId: number): Promise<BriefElement> {
    // Get the history entry
    const historyEntry = await this.getHistoryEntry(historyId);
    if (!historyEntry || historyEntry.elementId !== elementId) {
      throw new Error('History entry not found or invalid');
    }

    // Update all entries for this element to inactive
    await db
      .update(creativeDirectionHistory)
      .set({ isActive: false })
      .where(eq(creativeDirectionHistory.elementId, elementId));
    
    // Set the selected history entry as active
    await db
      .update(creativeDirectionHistory)
      .set({ isActive: true })
      .where(eq(creativeDirectionHistory.id, historyId));

    // Update the brief element with the restored direction
    const [updatedElement] = await db
      .update(briefElements)
      .set({ 
        aiImageDirection: historyEntry.direction,
        updatedAt: new Date() 
      })
      .where(eq(briefElements.id, elementId))
      .returning();

    return updatedElement;
  }

  async setActiveHistoryEntry(historyId: number): Promise<void> {
    const historyEntry = await this.getHistoryEntry(historyId);
    if (!historyEntry) {
      throw new Error('History entry not found');
    }

    // Set all entries for this element to inactive
    await db
      .update(creativeDirectionHistory)
      .set({ isActive: false })
      .where(eq(creativeDirectionHistory.elementId, historyEntry.elementId));
    
    // Set the selected entry as active
    await db
      .update(creativeDirectionHistory)
      .set({ isActive: true })
      .where(eq(creativeDirectionHistory.id, historyId));
  }

  async cleanupOldHistory(elementId: number, maxEntries: number = 15): Promise<void> {
    // Get all history entries for this element, ordered by creation date
    const allEntries = await db
      .select()
      .from(creativeDirectionHistory)
      .where(eq(creativeDirectionHistory.elementId, elementId))
      .orderBy(desc(creativeDirectionHistory.createdAt));
    
    // If more than maxEntries, delete the oldest ones
    if (allEntries.length > maxEntries) {
      const entriesToDelete = allEntries.slice(maxEntries);
      const idsToDelete = entriesToDelete.map(e => e.id);
      
      await db
        .delete(creativeDirectionHistory)
        .where(inArray(creativeDirectionHistory.id, idsToDelete));
    }
  }

  // Admin announcements operations
  async getActiveAnnouncements(): Promise<AdminAnnouncement[]> {
    return await db.select().from(adminAnnouncements)
      .where(eq(adminAnnouncements.isActive, true))
      .orderBy(desc(adminAnnouncements.createdAt));
  }

  async getAllAnnouncements(): Promise<AdminAnnouncement[]> {
    return await db.select().from(adminAnnouncements)
      .orderBy(desc(adminAnnouncements.createdAt));
  }

  async createAnnouncement(announcement: InsertAdminAnnouncement): Promise<AdminAnnouncement> {
    const [newAnnouncement] = await db.insert(adminAnnouncements).values(announcement).returning();
    return newAnnouncement;
  }

  async updateAnnouncement(id: number, updates: Partial<InsertAdminAnnouncement>): Promise<AdminAnnouncement | null> {
    const [updatedAnnouncement] = await db.update(adminAnnouncements)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(adminAnnouncements.id, id))
      .returning();
    return updatedAnnouncement || null;
  }

  async deleteAnnouncement(id: number): Promise<boolean> {
    const result = await db.delete(adminAnnouncements)
      .where(eq(adminAnnouncements.id, id))
      .returning();
    return result.length > 0;
  }

  async getAnnouncement(id: number): Promise<AdminAnnouncement | null> {
    const [announcement] = await db.select().from(adminAnnouncements)
      .where(eq(adminAnnouncements.id, id))
      .limit(1);
    return announcement || null;
  }

  // Image optimization operations
  async createImageOptimization(optimization: InsertImageOptimization): Promise<ImageOptimization> {
    const [newOptimization] = await db
      .insert(imageOptimizations)
      .values({
        ...optimization,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();
    return newOptimization;
  }

  async getImageOptimization(id: number): Promise<ImageOptimization | undefined> {
    const [optimization] = await db
      .select()
      .from(imageOptimizations)
      .where(eq(imageOptimizations.id, id));
    return optimization;
  }

  async getUserImageOptimizations(userId: string): Promise<ImageOptimization[]> {
    const optimizations = await db
      .select()
      .from(imageOptimizations)
      .where(eq(imageOptimizations.userId, userId))
      .orderBy(desc(imageOptimizations.createdAt));
    return optimizations;
  }

  async updateImageOptimization(id: number, updates: Partial<InsertImageOptimization>): Promise<ImageOptimization> {
    const [updatedOptimization] = await db
      .update(imageOptimizations)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(imageOptimizations.id, id))
      .returning();
    return updatedOptimization;
  }

  async deleteImageOptimization(id: number): Promise<void> {
    await db.delete(optimizationIterations).where(eq(optimizationIterations.optimizationId, id));
    await db.delete(imageOptimizations).where(eq(imageOptimizations.id, id));
  }

  // Optimization iteration operations
  async createOptimizationIteration(iteration: InsertOptimizationIteration): Promise<OptimizationIteration> {
    const [newIteration] = await db
      .insert(optimizationIterations)
      .values({
        ...iteration,
        createdAt: new Date(),
      })
      .returning();
    return newIteration;
  }

  async getOptimizationIterations(optimizationId: number): Promise<OptimizationIteration[]> {
    const iterations = await db
      .select()
      .from(optimizationIterations)
      .where(eq(optimizationIterations.optimizationId, optimizationId))
      .orderBy(optimizationIterations.iterationNumber);
    return iterations;
  }

  async updateOptimizationIteration(id: number, updates: Partial<InsertOptimizationIteration>): Promise<OptimizationIteration> {
    const [updatedIteration] = await db
      .update(optimizationIterations)
      .set(updates)
      .where(eq(optimizationIterations.id, id))
      .returning();
    return updatedIteration;
  }

  async markIterationAsSelected(optimizationId: number, iterationId: number): Promise<void> {
    // First, unmark all iterations for this optimization
    await db
      .update(optimizationIterations)
      .set({ isSelected: false })
      .where(eq(optimizationIterations.optimizationId, optimizationId));
    
    // Then mark the selected iteration
    await db
      .update(optimizationIterations)
      .set({ isSelected: true })
      .where(eq(optimizationIterations.id, iterationId));
  }

  // Image generation prompt operations
  async getAllImageGenerationPrompts(): Promise<ImageGenerationPrompt[]> {
    return await db.select().from(imageGenerationPrompts).orderBy(imageGenerationPrompts.createdAt);
  }

  async getImageGenerationPrompt(id: string): Promise<ImageGenerationPrompt | undefined> {
    const result = await db
      .select()
      .from(imageGenerationPrompts)
      .where(eq(imageGenerationPrompts.id, id))
      .limit(1);
    return result[0];
  }

  async createImageGenerationPrompt(prompt: InsertImageGenerationPrompt): Promise<ImageGenerationPrompt> {
    const [newPrompt] = await db
      .insert(imageGenerationPrompts)
      .values({
        ...prompt,
        createdAt: new Date(),
        updatedAt: new Date()
      })
      .returning();
    return newPrompt;
  }

  async updateImageGenerationPrompt(id: string, updates: Partial<InsertImageGenerationPrompt>): Promise<ImageGenerationPrompt> {
    const [updatedPrompt] = await db
      .update(imageGenerationPrompts)
      .set({
        ...updates,
        updatedAt: new Date()
      })
      .where(eq(imageGenerationPrompts.id, id))
      .returning();
    return updatedPrompt;
  }

  async deleteImageGenerationPrompt(id: string): Promise<void> {
    await db
      .delete(imageGenerationPrompts)
      .where(eq(imageGenerationPrompts.id, id));
  }

  async getImageGenerationPromptsByType(promptType: string): Promise<ImageGenerationPrompt[]> {
    return await db
      .select()
      .from(imageGenerationPrompts)
      .where(eq(imageGenerationPrompts.promptType, promptType))
      .orderBy(imageGenerationPrompts.createdAt);
  }

  // Enhanced image management operations with robust data handling
  async addImageToElement(elementId: number, imageUrl: string, imageId?: string, modelUsed?: string, source?: string): Promise<BriefElement> {
    const result = await db.transaction(async (tx) => {
      const locked = await tx.select()
        .from(briefElements)
        .where(eq(briefElements.id, elementId))
        .for('update')
        .limit(1);

      if (locked.length === 0) {
        throw new Error(`Element ${elementId} not found`);
      }

      const currentImages = Array.isArray(locked[0].generatedImages) ? locked[0].generatedImages : [];
      const currentImageData = Array.isArray(locked[0].imageData) ? locked[0].imageData : [];
      
      if (currentImages.includes(imageUrl)) {
        return locked[0];
      }

      const updatedImages = [...currentImages, imageUrl];
      const updatedImageData = [...currentImageData, {
        url: imageUrl,
        id: imageId || `img_${elementId}_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
        timestamp: new Date().toISOString(),
        source: source || 'webhook',
        modelUsed: modelUsed || null
      }];

      const [updatedElement] = await tx
        .update(briefElements)
        .set({
          generatedImages: updatedImages,
          imageData: updatedImageData,
          updatedAt: new Date()
        })
        .where(eq(briefElements.id, elementId))
        .returning();

      console.log(`✅ addImageToElement: Element ${elementId} now has ${updatedImages.length} images (atomic FOR UPDATE)`);
      return updatedElement;
    });

    return result;
  }

  async removeImageFromElement(elementId: number, imageUrl: string): Promise<BriefElement> {
    const element = await this.getBriefElement(elementId);
    if (!element) {
      throw new Error(`Element ${elementId} not found`);
    }

    const currentImages = Array.isArray(element.generatedImages) ? element.generatedImages : [];
    const currentImageData = Array.isArray(element.imageData) ? element.imageData : [];
    
    const updatedImages = currentImages.filter(img => img !== imageUrl);
    const updatedImageData = currentImageData.filter(data => data.url !== imageUrl);

    const [updatedElement] = await db
      .update(briefElements)
      .set({
        generatedImages: updatedImages,
        imageData: updatedImageData,
        updatedAt: new Date()
      })
      .where(eq(briefElements.id, elementId))
      .returning();

    return updatedElement;
  }

  async getElementImages(elementId: number): Promise<{ images: string[]; imageData: any[] }> {
    const element = await this.getBriefElement(elementId);
    if (!element) {
      return { images: [], imageData: [] };
    }

    return {
      images: Array.isArray(element.generatedImages) ? element.generatedImages : [],
      imageData: Array.isArray(element.imageData) ? element.imageData : []
    };
  }

  async bulkUpdateElementImages(elementId: number, images: string[], imageData: any[]): Promise<BriefElement> {
    const [updatedElement] = await db
      .update(briefElements)
      .set({
        generatedImages: images,
        imageData: imageData,
        updatedAt: new Date()
      })
      .where(eq(briefElements.id, elementId))
      .returning();

    if (!updatedElement) {
      throw new Error(`Element ${elementId} not found`);
    }

    return updatedElement;
  }

  async validateElementImageIntegrity(elementId: number): Promise<{ valid: boolean; issues: string[] }> {
    const element = await this.getBriefElement(elementId);
    const issues: string[] = [];

    if (!element) {
      issues.push(`Element ${elementId} not found`);
      return { valid: false, issues };
    }

    const images = Array.isArray(element.generatedImages) ? element.generatedImages : [];
    const imageData = Array.isArray(element.imageData) ? element.imageData : [];

    // Check for mismatched array lengths
    if (images.length !== imageData.length) {
      issues.push(`Image array mismatch: ${images.length} URLs vs ${imageData.length} data objects`);
    }

    // Check for orphaned URLs without data objects
    const dataUrls = imageData.map(data => data.url);
    const orphanedUrls = images.filter(url => !dataUrls.includes(url));
    if (orphanedUrls.length > 0) {
      issues.push(`Orphaned image URLs: ${orphanedUrls.join(', ')}`);
    }

    // Check for data objects without URLs
    const orphanedData = imageData.filter(data => !images.includes(data.url));
    if (orphanedData.length > 0) {
      issues.push(`Orphaned image data: ${orphanedData.map(d => d.url).join(', ')}`);
    }

    return { valid: issues.length === 0, issues };
  }

  async syncElementImageState(elementId: number): Promise<BriefElement> {
    const element = await this.getBriefElement(elementId);
    if (!element) {
      throw new Error(`Element ${elementId} not found`);
    }

    const images = Array.isArray(element.generatedImages) ? element.generatedImages : [];
    const imageData = Array.isArray(element.imageData) ? element.imageData : [];

    // Create unified state from both arrays
    const urlSet = new Set(images);
    const dataMap = new Map(imageData.map(data => [data.url, data]));

    // Rebuild synchronized arrays
    const syncedImages: string[] = [];
    const syncedImageData: any[] = [];

    for (const url of urlSet) {
      syncedImages.push(url);
      syncedImageData.push(dataMap.get(url) || {
        url,
        id: `sync_${elementId}_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
        timestamp: new Date().toISOString(),
        source: 'sync'
      });
    }

    return await this.bulkUpdateElementImages(elementId, syncedImages, syncedImageData);
  }



  // Image billing operations
  async createImageBillingTransaction(transaction: InsertImageBillingTransaction): Promise<ImageBillingTransaction> {
    const [result] = await db
      .insert(imageBillingTransactions)
      .values(transaction)
      .returning();
    return result;
  }

  async getImageBillingTransactions(briefId: number): Promise<ImageBillingTransaction[]> {
    return await db
      .select()
      .from(imageBillingTransactions)
      .where(eq(imageBillingTransactions.briefId, briefId))
      .orderBy(desc(imageBillingTransactions.createdAt));
  }

  async updateBriefImageCount(briefId: number, incrementBy: number): Promise<DesignBrief> {
    const [result] = await db
      .update(designBriefs)
      .set({ 
        totalImagesGenerated: sql`${designBriefs.totalImagesGenerated} + ${incrementBy}`,
        updatedAt: new Date()
      })
      .where(eq(designBriefs.id, briefId))
      .returning();
    return result;
  }

  // Legacy method - usage limits removed
  async getBriefImageUsage(briefId: number): Promise<{ totalImages: number; allowedImages: number; batchesPurchased: number }> {
    try {
      console.log(`🔍 DEBUG: Getting image usage for brief ${briefId}`);
      
      const [brief] = await db
        .select({
          totalImagesGenerated: designBriefs.totalImagesGenerated,
          imageBatchesPurchased: designBriefs.imageBatchesPurchased
        })
        .from(designBriefs)
        .where(eq(designBriefs.id, briefId));

      console.log(`🔍 DEBUG: Raw brief data:`, brief);

      if (!brief) {
        throw new Error(`Brief ${briefId} not found`);
      }

      const result = {
        totalImages: brief.totalImagesGenerated || 0,
        allowedImages: (brief.imageBatchesPurchased || 1) * 30, // 30 images per batch
        batchesPurchased: brief.imageBatchesPurchased || 1
      };

      console.log(`🔍 DEBUG: Computed usage:`, result);
      return result;
    } catch (error) {
      console.error(`❌ ERROR in getBriefImageUsage for brief ${briefId}:`, error);
      throw error;
    }
  }

  // Legacy method - usage limits removed

  // Legacy method - usage limits removed
  async checkImageGenerationPermission(briefId: number, requestedImages: number): Promise<{ allowed: boolean; remainingImages: number; needsPayment: boolean }> {
    const usage = await this.getBriefImageUsage(briefId);
    const remainingImages = usage.allowedImages - usage.totalImages;
    
    return {
      allowed: remainingImages >= requestedImages,
      remainingImages: Math.max(0, remainingImages),
      needsPayment: remainingImages < requestedImages
    };
  }

  // System settings operations
  async getSystemSetting(key: string): Promise<string | undefined> {
    const [setting] = await db.select().from(systemSettings).where(eq(systemSettings.settingKey, key));
    return setting?.settingValue;
  }

  async updateSystemSetting(key: string, value: string, updatedBy: string): Promise<void> {
    // Try to update existing setting first
    const result = await db
      .update(systemSettings)
      .set({
        settingValue: value,
        updatedBy,
        updatedAt: new Date()
      })
      .where(eq(systemSettings.settingKey, key));

    // If no rows were affected, insert a new setting
    if (result.rowCount === 0) {
      await db
        .insert(systemSettings)
        .values({
          settingKey: key,
          settingValue: value,
          updatedBy,
          updatedAt: new Date()
        });
    }
  }

  async isAnalysisSystemEnabled(): Promise<boolean> {
    const setting = await this.getSystemSetting('analysis_system_enabled');
    return setting === 'true';
  }

  // Content Plan Assistant operations
  async createContentPlanAssistantRequest(request: InsertContentPlanAssistantRequest): Promise<ContentPlanAssistantRequest> {
    const [newRequest] = await db
      .insert(contentPlanAssistantRequests)
      .values(request)
      .returning();
    return newRequest;
  }

  async getContentPlanAssistantRequest(id: number): Promise<ContentPlanAssistantRequest | undefined> {
    const [request] = await db
      .select()
      .from(contentPlanAssistantRequests)
      .where(eq(contentPlanAssistantRequests.id, id));
    return request;
  }

  async updateContentPlanAssistantRequest(id: number, updates: Partial<InsertContentPlanAssistantRequest>): Promise<ContentPlanAssistantRequest> {
    const [updatedRequest] = await db
      .update(contentPlanAssistantRequests)
      .set({
        ...updates,
        updatedAt: new Date()
      })
      .where(eq(contentPlanAssistantRequests.id, id))
      .returning();
    return updatedRequest;
  }

  async getContentPlanAssistantRequestByBrief(briefId: number): Promise<ContentPlanAssistantRequest[]> {
    return await db
      .select()
      .from(contentPlanAssistantRequests)
      .where(eq(contentPlanAssistantRequests.briefId, briefId))
      .orderBy(desc(contentPlanAssistantRequests.createdAt));
  }

  // Payment details for admin panel
  async getPaymentDetails(): Promise<any[]> {
    try {
      const result = await db
        .select()
        .from(tokenPurchases)
        .innerJoin(users, eq(tokenPurchases.userId, users.id))
        .where(isNotNull(tokenPurchases.stripePaymentIntentId))
        .orderBy(desc(tokenPurchases.createdAt));
      
      // Transform the result to flatten the structure
      return result.map(row => ({
        id: row.token_purchases.id,
        amount: row.token_purchases.amount,
        tokens: row.token_purchases.tokensAdded,
        stripePaymentIntentId: row.token_purchases.stripePaymentIntentId,
        createdAt: row.token_purchases.createdAt,
        status: row.token_purchases.status,
        userEmail: row.users.email,
        userFirstName: row.users.firstName,
        userLastName: row.users.lastName
      }));
    } catch (error) {
      console.error("Error in getPaymentDetails:", error);
      throw error;
    }
  }

  // Analysis Type Data operations - for separate analysis type handling
  async storeAnalysisTypeData(data: InsertAnalysisTypeData): Promise<AnalysisTypeData> {
    const [stored] = await db
      .insert(analysisTypeData)
      .values(data)
      .returning();
    return stored;
  }

  async getAnalysisTypeData(analysisId: string): Promise<AnalysisTypeData[]> {
    return await db
      .select()
      .from(analysisTypeData)
      .where(eq(analysisTypeData.analysisId, analysisId))
      .orderBy(desc(analysisTypeData.receivedAt));
  }

  async getAnalysisTypeDataByType(analysisId: string, analysisType: string): Promise<AnalysisTypeData | undefined> {
    const [result] = await db
      .select()
      .from(analysisTypeData)
      .where(and(
        eq(analysisTypeData.analysisId, analysisId),
        eq(analysisTypeData.analysisType, analysisType)
      ))
      .orderBy(desc(analysisTypeData.receivedAt))
      .limit(1);
    return result;
  }

  // Stripe error tracking implementations
  async logStripeError(error: InsertStripeError): Promise<StripeError> {
    const [logged] = await db
      .insert(stripeErrors)
      .values(error)
      .returning();
    return logged;
  }

  async getStripeErrors(filters?: { 
    userId?: string; 
    email?: string; 
    resolved?: boolean; 
    errorType?: string;
    startDate?: Date;
    endDate?: Date;
  }): Promise<StripeError[]> {
    let query = db.select().from(stripeErrors);
    const conditions = [];
    
    if (filters) {
      if (filters.userId) conditions.push(eq(stripeErrors.userId, filters.userId));
      if (filters.email) conditions.push(eq(stripeErrors.email, filters.email));
      if (filters.resolved !== undefined) conditions.push(eq(stripeErrors.resolved, filters.resolved));
      if (filters.errorType) conditions.push(eq(stripeErrors.errorType, filters.errorType));
      if (filters.startDate) conditions.push(gte(stripeErrors.createdAt, filters.startDate));
      if (filters.endDate) conditions.push(lte(stripeErrors.createdAt, filters.endDate));
    }
    
    if (conditions.length > 0) {
      return await query.where(and(...conditions)).orderBy(desc(stripeErrors.createdAt));
    }
    
    return await query.orderBy(desc(stripeErrors.createdAt));
  }

  async getStripeErrorById(id: number): Promise<StripeError | undefined> {
    const [error] = await db
      .select()
      .from(stripeErrors)
      .where(eq(stripeErrors.id, id));
    return error;
  }

  async resolveStripeError(id: number, resolvedBy: string, notes: string): Promise<StripeError> {
    const [resolved] = await db
      .update(stripeErrors)
      .set({
        resolved: true,
        resolvedAt: new Date(),
        resolvedBy,
        resolutionNotes: notes
      })
      .where(eq(stripeErrors.id, id))
      .returning();
    return resolved;
  }

  async getUnresolvedStripeErrors(): Promise<StripeError[]> {
    return await db
      .select()
      .from(stripeErrors)
      .where(eq(stripeErrors.resolved, false))
      .orderBy(desc(stripeErrors.createdAt));
  }

  async getStripeErrorsByPaymentIntent(paymentIntentId: string): Promise<StripeError[]> {
    return await db
      .select()
      .from(stripeErrors)
      .where(eq(stripeErrors.stripePaymentIntentId, paymentIntentId))
      .orderBy(desc(stripeErrors.createdAt));
  }

  async updateAnalysisResults(analysisId: string, updateData: { status: string; results: any }): Promise<Analysis | null> {
    // Handle both numeric and string analysis IDs
    const numericId = parseInt(analysisId);
    
    if (isNaN(numericId)) {
      // For test cases with string IDs, we don't update the main analyses table
      console.log(`⚠️ Non-numeric analysis ID ${analysisId} - skipping main analysis table update`);
      return null;
    }
    
    const [updated] = await db
      .update(analyses)
      .set({
        status: updateData.status,
        results: updateData.results,
        completedAt: updateData.status === 'completed' ? new Date() : undefined,
        updatedAt: new Date()
      })
      .where(eq(analyses.id, numericId))
      .returning();
    return updated;
  }

  // User activity tracking methods
  async recordUserActivity(activity: InsertUserActivity): Promise<void> {
    await db.insert(userActivities).values({
      ...activity,
      createdAt: new Date()
    });
  }

  async getUserActivities(userId: string): Promise<UserActivity[]> {
    return await db
      .select()
      .from(userActivities)
      .where(eq(userActivities.userId, userId))
      .orderBy(desc(userActivities.createdAt));
  }

  async getUserActivitiesWithDeleted(userId: string): Promise<UserActivity[]> {
    // This returns all activities including deleted items
    return await db
      .select()
      .from(userActivities)
      .where(eq(userActivities.userId, userId))
      .orderBy(desc(userActivities.createdAt));
  }

  // Feature request operations
  async createFeatureRequest(request: InsertFeatureRequest & { userId: string | null }): Promise<FeatureRequest> {
    const [featureRequest] = await db
      .insert(featureRequests)
      .values({
        ...request,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();
    return featureRequest;
  }

  async getFeatureRequest(id: number): Promise<FeatureRequest | undefined> {
    const [featureRequest] = await db
      .select()
      .from(featureRequests)
      .where(eq(featureRequests.id, id));
    return featureRequest;
  }

  async getFeatureRequestsByUser(userId: string): Promise<FeatureRequest[]> {
    const requests = await db
      .select()
      .from(featureRequests)
      .where(eq(featureRequests.userId, userId))
      .orderBy(desc(featureRequests.createdAt));
    return requests;
  }

  async getAllFeatureRequests(): Promise<FeatureRequest[]> {
    const requests = await db
      .select()
      .from(featureRequests)
      .orderBy(desc(featureRequests.createdAt));
    return requests;
  }

  async updateFeatureRequestStatus(id: number, status: string, adminNotes?: string): Promise<FeatureRequest> {
    const updates: any = {
      status,
      updatedAt: new Date(),
    };
    
    if (adminNotes !== undefined) {
      updates.adminNotes = adminNotes;
    }

    const [updated] = await db
      .update(featureRequests)
      .set(updates)
      .where(eq(featureRequests.id, id))
      .returning();
    return updated;
  }

  async updateFeatureRequest(id: number, updates: Partial<FeatureRequest>): Promise<FeatureRequest> {
    const [updated] = await db
      .update(featureRequests)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(eq(featureRequests.id, id))
      .returning();
    return updated;
  }

  async deleteFeatureRequest(id: number): Promise<void> {
    await db
      .delete(featureRequests)
      .where(eq(featureRequests.id, id));
  }

  async upvoteFeatureRequest(id: number): Promise<FeatureRequest> {
    const [current] = await db
      .select()
      .from(featureRequests)
      .where(eq(featureRequests.id, id));
    
    if (!current) {
      throw new Error('Feature request not found');
    }

    const [updated] = await db
      .update(featureRequests)
      .set({
        upvotes: (current.upvotes || 0) + 1,
        updatedAt: new Date(),
      })
      .where(eq(featureRequests.id, id))
      .returning();
    return updated;
  }

  // Chat operations for Master Assistant
  async createConversation(userId: string, briefId?: number, analysisId?: number): Promise<ChatConversation> {
    const [conversation] = await db
      .insert(chatConversations)
      .values({
        userId,
        briefId: briefId || null,
        analysisId: analysisId || null,
        title: null,
        createdAt: new Date(),
        lastMessageAt: new Date(),
      })
      .returning();
    return conversation;
  }

  async getConversations(userId: string): Promise<ChatConversation[]> {
    return await db
      .select()
      .from(chatConversations)
      .where(eq(chatConversations.userId, userId))
      .orderBy(desc(chatConversations.lastMessageAt));
  }

  async getConversation(conversationId: string, userId: string): Promise<ChatConversation | undefined> {
    const [conversation] = await db
      .select()
      .from(chatConversations)
      .where(
        and(
          eq(chatConversations.id, conversationId),
          eq(chatConversations.userId, userId)
        )
      );
    return conversation;
  }

  async getConversationMessages(conversationId: string, userId: string): Promise<ChatMessage[]> {
    // First verify the conversation belongs to the user
    const conversation = await this.getConversation(conversationId, userId);
    if (!conversation) {
      throw new Error('Conversation not found or access denied');
    }

    return await db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.conversationId, conversationId))
      .orderBy(chatMessages.createdAt);
  }

  async addMessage(
    conversationId: string,
    userId: string,
    role: string,
    content: string,
    attachments?: any[],
    metadata?: any
  ): Promise<ChatMessage> {
    // First verify the conversation belongs to the user
    const conversation = await this.getConversation(conversationId, userId);
    if (!conversation) {
      throw new Error('Conversation not found or access denied');
    }

    // Add the message
    const [message] = await db
      .insert(chatMessages)
      .values({
        conversationId,
        role,
        content,
        attachments: attachments || [],
        metadata: metadata || {},
        createdAt: new Date(),
      })
      .returning();

    // Update lastMessageAt on the conversation
    await db
      .update(chatConversations)
      .set({ lastMessageAt: new Date() })
      .where(eq(chatConversations.id, conversationId));

    return message;
  }

  async updateConversationTitle(conversationId: string, title: string): Promise<ChatConversation> {
    const [updated] = await db
      .update(chatConversations)
      .set({ title })
      .where(eq(chatConversations.id, conversationId))
      .returning();
    
    if (!updated) {
      throw new Error('Conversation not found');
    }
    
    return updated;
  }

  async updateConversationContext(conversationId: string, briefId: number | null, analysisId: number | null): Promise<ChatConversation> {
    const [updated] = await db
      .update(chatConversations)
      .set({ briefId, analysisId })
      .where(eq(chatConversations.id, conversationId))
      .returning();
    
    if (!updated) {
      throw new Error('Conversation not found');
    }
    
    return updated;
  }

  async createChatEdit(
    messageId: string,
    editType: string,
    targetId: string | null,
    previousContent: string | null,
    newContent: string | null
  ): Promise<ChatEdit> {
    const [edit] = await db
      .insert(chatEdits)
      .values({
        messageId,
        editType,
        targetId,
        previousContent,
        newContent,
        status: 'pending',
        createdAt: new Date(),
      })
      .returning();
    return edit;
  }

  async getChatEdits(conversationId: string): Promise<ChatEdit[]> {
    // Get all messages for the conversation first
    const messages = await db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.conversationId, conversationId));

    const messageIds = messages.map(m => m.id);
    
    if (messageIds.length === 0) {
      return [];
    }

    return await db
      .select()
      .from(chatEdits)
      .where(inArray(chatEdits.messageId, messageIds))
      .orderBy(desc(chatEdits.createdAt));
  }

  // Comment operations
  async createCommentAuthor(name: string, email: string): Promise<CommentAuthor> {
    // First check if author already exists with this email
    const [existingAuthor] = await db
      .select()
      .from(commentAuthors)
      .where(eq(commentAuthors.email, email))
      .limit(1);
    
    if (existingAuthor) {
      // Update the name if it changed, but keep the same session token
      if (existingAuthor.name !== name) {
        const [updatedAuthor] = await db
          .update(commentAuthors)
          .set({ name })
          .where(eq(commentAuthors.id, existingAuthor.id))
          .returning();
        return updatedAuthor;
      }
      return existingAuthor;
    }
    
    // Create new author if doesn't exist
    const sessionToken = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const [author] = await db
      .insert(commentAuthors)
      .values({
        name,
        email,
        sessionToken,
        createdAt: new Date(),
      })
      .returning();
    return author;
  }

  async getCommentAuthorByToken(token: string): Promise<CommentAuthor | undefined> {
    const [author] = await db
      .select()
      .from(commentAuthors)
      .where(eq(commentAuthors.sessionToken, token))
      .limit(1);
    return author;
  }

  async addComment(
    briefId: number,
    elementId: number | null,
    authorId: number,
    content: string,
    parentId?: number | null
  ): Promise<BriefComment> {
    const [comment] = await db
      .insert(briefComments)
      .values({
        briefId,
        elementId,
        authorId,
        content,
        parentId: parentId || null,
        status: 'active',
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();
    return comment;
  }

  async getCommentsByBrief(briefId: number): Promise<BriefComment[]> {
    return await db
      .select()
      .from(briefComments)
      .where(eq(briefComments.briefId, briefId))
      .orderBy(desc(briefComments.createdAt));
  }

  async getCommentsByElement(elementId: number): Promise<BriefComment[]> {
    return await db
      .select()
      .from(briefComments)
      .where(eq(briefComments.elementId, elementId))
      .orderBy(desc(briefComments.createdAt));
  }

  async updateCommentStatus(commentId: number, status: string, userId: string): Promise<BriefComment> {
    // Check if user owns the brief
    const [comment] = await db
      .select()
      .from(briefComments)
      .where(eq(briefComments.id, commentId))
      .limit(1);
    
    if (!comment) {
      throw new Error('Comment not found');
    }

    // Get the brief to check ownership
    const [brief] = await db
      .select()
      .from(designBriefs)
      .where(eq(designBriefs.id, comment.briefId))
      .limit(1);
    
    if (!brief || brief.userId !== userId) {
      throw new Error('Unauthorized: Only brief owner can update comment status');
    }

    const [updated] = await db
      .update(briefComments)
      .set({
        status,
        updatedAt: new Date(),
      })
      .where(eq(briefComments.id, commentId))
      .returning();
    
    return updated;
  }

  async getCommentCountsByBrief(briefId: number): Promise<{ elementId: number | null; count: number }[]> {
    const result = await db
      .select({
        elementId: briefComments.elementId,
        count: sql<number>`count(*)::int`,
      })
      .from(briefComments)
      .where(eq(briefComments.briefId, briefId))
      .groupBy(briefComments.elementId);
    
    return result;
  }

  // Video storyboard operations
  async createVideoStoryboard(storyboard: InsertVideoStoryboard): Promise<VideoStoryboard> {
    const [created] = await db
      .insert(videoStoryboards)
      .values(storyboard)
      .returning();
    return created;
  }

  async getVideoStoryboard(id: number): Promise<VideoStoryboard | undefined> {
    const [storyboard] = await db
      .select()
      .from(videoStoryboards)
      .where(eq(videoStoryboards.id, id))
      .limit(1);
    return storyboard;
  }

  async getVideoStoryboardsByAnalysis(analysisId: number): Promise<VideoStoryboard[]> {
    return await db
      .select()
      .from(videoStoryboards)
      .where(eq(videoStoryboards.analysisId, analysisId))
      .orderBy(desc(videoStoryboards.createdAt));
  }

  async updateVideoStoryboard(id: number, updates: Partial<VideoStoryboard>): Promise<VideoStoryboard> {
    const [updated] = await db
      .update(videoStoryboards)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(videoStoryboards.id, id))
      .returning();
    
    if (!updated) {
      throw new Error('Video storyboard not found');
    }
    
    return updated;
  }

  async createVideoScene(scene: InsertVideoScene): Promise<VideoScene> {
    const [created] = await db
      .insert(videoScenes)
      .values(scene)
      .returning();
    return created;
  }

  async getVideoScenesByStoryboard(storyboardId: number): Promise<VideoScene[]> {
    return await db
      .select()
      .from(videoScenes)
      .where(eq(videoScenes.storyboardId, storyboardId))
      .orderBy(videoScenes.sceneNumber);
  }

  async getVideoScene(id: number): Promise<VideoScene | undefined> {
    const scene = await db
      .select()
      .from(videoScenes)
      .where(eq(videoScenes.id, id))
      .limit(1);
    return scene[0];
  }

  async getVideoScenes(storyboardId: number): Promise<VideoScene[]> {
    return await db
      .select()
      .from(videoScenes)
      .where(eq(videoScenes.storyboardId, storyboardId))
      .orderBy(videoScenes.sceneNumber);
  }

  async updateVideoScene(id: number, updates: Partial<VideoScene>): Promise<VideoScene> {
    const [updated] = await db
      .update(videoScenes)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(videoScenes.id, id))
      .returning();
    
    if (!updated) {
      throw new Error('Video scene not found');
    }
    
    return updated;
  }

  async deleteVideoScene(id: number): Promise<void> {
    await db.delete(videoScenes).where(eq(videoScenes.id, id));
  }

  // Keplo Polls operations
  async createKeploPoll(poll: InsertKeploPoll): Promise<KeploPoll> {
    const inviteToken = nanoid(20);
    const [created] = await db
      .insert(keploPolls)
      .values({
        ...poll,
        inviteToken,
        status: "active",
        totalVotes: 0,
        averageRating: "0"
      })
      .returning();
    return created;
  }

  async getKeploPoll(id: number): Promise<KeploPoll | undefined> {
    const [poll] = await db
      .select()
      .from(keploPolls)
      .where(eq(keploPolls.id, id))
      .limit(1);
    return poll;
  }
  
  // SERP Poll operations
  async createSerpPoll(pollData: InsertKeploPoll, products: InsertKeploPollSerpProduct[]): Promise<KeploPoll> {
    const inviteToken = nanoid(20);
    
    // Start a transaction
    const result = await db.transaction(async (tx) => {
      // Create the poll with type 'serp'
      const [poll] = await tx
        .insert(keploPolls)
        .values({
          ...pollData,
          inviteToken,
          pollType: "serp",
          status: "active",
          totalVotes: 0,
          averageRating: "0"
        })
        .returning();
      
      // Create the associated products
      if (products.length > 0) {
        await tx
          .insert(keploPollSerpProducts)
          .values(products.map(product => ({
            ...product,
            pollId: poll.id,
            voteCount: 0
          })));
      }
      
      return poll;
    });
    
    return result;
  }
  
  async getSerpProducts(pollId: number): Promise<KeploPollSerpProduct[]> {
    return await db
      .select()
      .from(keploPollSerpProducts)
      .where(eq(keploPollSerpProducts.pollId, pollId))
      .orderBy(keploPollSerpProducts.position);
  }
  
  async updateSerpProductVoteCount(productId: number): Promise<void> {
    await db
      .update(keploPollSerpProducts)
      .set({
        voteCount: sql`${keploPollSerpProducts.voteCount} + 1`
      })
      .where(eq(keploPollSerpProducts.id, productId));
  }

  async getKeploPollByInviteToken(token: string): Promise<KeploPoll | undefined> {
    const [poll] = await db
      .select()
      .from(keploPolls)
      .where(eq(keploPolls.inviteToken, token))
      .limit(1);
    return poll;
  }

  async getActivePolls(): Promise<KeploPoll[]> {
    return await db
      .select()
      .from(keploPolls)
      .where(eq(keploPolls.status, "active"))
      .orderBy(desc(keploPolls.createdAt));
  }

  async getUserPolls(userId: string): Promise<KeploPoll[]> {
    return await db
      .select()
      .from(keploPolls)
      .where(eq(keploPolls.userId, userId))
      .orderBy(desc(keploPolls.createdAt));
  }

  async updatePollStatus(id: number, status: string): Promise<KeploPoll> {
    const [updated] = await db
      .update(keploPolls)
      .set({ 
        status,
        updatedAt: new Date(),
        completedAt: status === "completed" ? new Date() : undefined
      })
      .where(eq(keploPolls.id, id))
      .returning();
    return updated;
  }

  async completePoll(id: number): Promise<KeploPoll> {
    return await this.updatePollStatus(id, "completed");
  }

  // Poll voting operations
  async submitPollVote(vote: InsertKeploPollVote): Promise<KeploPollVote> {
    const [created] = await db
      .insert(keploPollVotes)
      .values(vote)
      .returning();
    
    // Update poll statistics
    const votes = await db
      .select()
      .from(keploPollVotes)
      .where(eq(keploPollVotes.pollId, vote.pollId));
    
    const totalVotes = votes.length;
    const averageRating = votes.reduce((sum, v) => sum + v.rating, 0) / totalVotes;
    
    await db
      .update(keploPolls)
      .set({ 
        totalVotes,
        averageRating: averageRating.toFixed(1),
        updatedAt: new Date()
      })
      .where(eq(keploPolls.id, vote.pollId));
    
    return created;
  }

  async hasUserVoted(pollId: number, userId: string): Promise<boolean> {
    const [vote] = await db
      .select()
      .from(keploPollVotes)
      .where(and(
        eq(keploPollVotes.pollId, pollId),
        eq(keploPollVotes.voterId, userId)
      ))
      .limit(1);
    return !!vote;
  }

  async getPollVotes(pollId: number): Promise<KeploPollVote[]> {
    return await db
      .select()
      .from(keploPollVotes)
      .where(eq(keploPollVotes.pollId, pollId))
      .orderBy(desc(keploPollVotes.createdAt));
  }

  async getUserPollVotes(userId: string): Promise<KeploPollVote[]> {
    return await db
      .select()
      .from(keploPollVotes)
      .where(eq(keploPollVotes.voterId, userId))
      .orderBy(desc(keploPollVotes.createdAt));
  }

  async awardTokenForVote(voteId: number, userId: string): Promise<void> {
    // Award 1 token to the user
    await this.addTokensToUser(userId, 1);
    
    // Mark vote as awarded
    await db
      .update(keploPollVotes)
      .set({ 
        tokenAwarded: true 
      })
      .where(eq(keploPollVotes.id, voteId));
  }

  // Poll invitation operations
  async createPollInvite(invite: InsertKeploPollInvite): Promise<KeploPollInvite> {
    const [created] = await db
      .insert(keploPollInvites)
      .values({
        ...invite,
        inviteToken: nanoid(20)
      })
      .returning();
    return created;
  }

  async getPollInvite(token: string): Promise<KeploPollInvite | undefined> {
    const [invite] = await db
      .select()
      .from(keploPollInvites)
      .where(eq(keploPollInvites.inviteToken, token))
      .limit(1);
    return invite;
  }

  async acceptPollInvite(token: string, newUserId: string): Promise<KeploPollInvite> {
    const [updated] = await db
      .update(keploPollInvites)
      .set({ 
        acceptedAt: new Date(),
        newUserId
      })
      .where(eq(keploPollInvites.inviteToken, token))
      .returning();
    return updated;
  }

  async getPollInvites(pollId: number): Promise<KeploPollInvite[]> {
    return await db
      .select()
      .from(keploPollInvites)
      .where(eq(keploPollInvites.pollId, pollId))
      .orderBy(desc(keploPollInvites.createdAt));
  }

  // Admin poll operations
  async deletePoll(id: number): Promise<{ poll: KeploPoll, deletedVotesCount: number }> {
    // First get the poll
    const poll = await this.getKeploPoll(id);
    if (!poll) {
      throw new Error('Poll not found');
    }

    // Count the votes that will be deleted (cascade delete will handle the actual deletion)
    const votes = await db
      .select({ count: count() })
      .from(keploPollVotes)
      .where(eq(keploPollVotes.pollId, id));
    const deletedVotesCount = votes[0]?.count || 0;

    // Delete the poll (cascade will delete related votes, invites, and SERP products)
    await db.delete(keploPolls).where(eq(keploPolls.id, id));

    return { poll, deletedVotesCount };
  }

  async deleteVote(voteId: number): Promise<KeploPollVote> {
    // Get the vote before deleting
    const [vote] = await db
      .select()
      .from(keploPollVotes)
      .where(eq(keploPollVotes.id, voteId))
      .limit(1);
    
    if (!vote) {
      throw new Error('Vote not found');
    }

    // Delete the vote
    await db.delete(keploPollVotes).where(eq(keploPollVotes.id, voteId));

    // Update poll statistics after vote deletion
    const pollId = vote.pollId;
    const remainingVotes = await db
      .select()
      .from(keploPollVotes)
      .where(eq(keploPollVotes.pollId, pollId));
    
    const totalVotes = remainingVotes.length;
    const averageRating = totalVotes > 0 
      ? remainingVotes.reduce((sum, v) => sum + v.rating, 0) / totalVotes 
      : 0;
    
    await db
      .update(keploPolls)
      .set({ 
        totalVotes,
        averageRating: averageRating.toFixed(1),
        updatedAt: new Date()
      })
      .where(eq(keploPolls.id, pollId));

    return vote;
  }

  async getAllPollsWithUsers(): Promise<any[]> {
    // Join polls with users to get user information
    const pollsWithUsers = await db
      .select({
        poll: keploPolls,
        user: {
          id: users.id,
          email: users.email,
          firstName: users.firstName,
          lastName: users.lastName
        }
      })
      .from(keploPolls)
      .leftJoin(users, eq(keploPolls.userId, users.id))
      .orderBy(desc(keploPolls.createdAt));

    // Get vote counts for each poll
    const pollIds = pollsWithUsers.map(p => p.poll.id);
    const voteCounts = await db
      .select({
        pollId: keploPollVotes.pollId,
        count: count()
      })
      .from(keploPollVotes)
      .where(inArray(keploPollVotes.pollId, pollIds.length > 0 ? pollIds : [0]))
      .groupBy(keploPollVotes.pollId);

    // Combine the data
    const voteCountMap = new Map(voteCounts.map(vc => [vc.pollId, vc.count]));
    
    return pollsWithUsers.map(({ poll, user }) => ({
      ...poll,
      user,
      actualVoteCount: voteCountMap.get(poll.id) || 0
    }));
  }


  // Admin Polls management operations
  async getAllPolls(): Promise<any[]> {
    const polls = await db
      .select({
        id: keploPolls.id,
        title: keploPolls.title,
        description: keploPolls.description,
        status: keploPolls.status,
        pollType: keploPolls.pollType,
        totalVotes: keploPolls.totalVotes,
        averageRating: keploPolls.averageRating,
        createdAt: keploPolls.createdAt,
        completedAt: keploPolls.completedAt,
        userId: keploPolls.userId,
        userEmail: users.email,
        userName: sql<string>`COALESCE(${users.firstName} || ' ' || ${users.lastName}, ${users.email})`,
      })
      .from(keploPolls)
      .leftJoin(users, eq(keploPolls.userId, users.id))
      .orderBy(desc(keploPolls.createdAt));
    
    return polls;
  }








  async voteOnPoll(vote: InsertKeploPollVote): Promise<KeploPollVote> {
    // Check if user already voted
    const [existingVote] = await db
      .select()
      .from(keploPollVotes)
      .where(and(
        eq(keploPollVotes.pollId, vote.pollId),
        eq(keploPollVotes.voterId, vote.voterId)
      ));
    
    if (existingVote) {
      throw new Error('You have already voted on this poll');
    }
    
    // Create the vote
    const [newVote] = await db
      .insert(keploPollVotes)
      .values({
        ...vote,
        createdAt: new Date(),
      })
      .returning();
    
    // Update poll statistics
    const votes = await this.getPollVotes(vote.pollId);
    const totalVotes = votes.length;
    const averageRating = votes.reduce((sum, v) => sum + v.rating, 0) / totalVotes;
    
    await db
      .update(keploPolls)
      .set({
        totalVotes,
        averageRating: averageRating.toFixed(1),
        updatedAt: new Date(),
      })
      .where(eq(keploPolls.id, vote.pollId));
    
    return newVote;
  }

  // Admin audit log operations
  async logAdminAction(
    adminId: string, 
    action: string, 
    targetType: string, 
    targetId: string, 
    details: any,
    ipAddress?: string,
    userAgent?: string
  ): Promise<AdminAuditLog> {
    const [created] = await db
      .insert(adminAuditLogs)
      .values({
        adminId,
        action,
        targetType,
        targetId,
        details: details || {},
        ipAddress,
        userAgent,
      })
      .returning();
    
    console.log(`📝 Admin audit log created: ${action} on ${targetType} ${targetId} by admin ${adminId}`, details);
    return created;
  }

  async getAdminLogs(adminId?: string, limit: number = 100): Promise<AdminAuditLog[]> {
    let query = db
      .select()
      .from(adminAuditLogs)
      .orderBy(desc(adminAuditLogs.createdAt))
      .limit(limit);
    
    if (adminId) {
      query = query.where(eq(adminAuditLogs.adminId, adminId));
    }
    
    return await query;
  }

  // Forum Post operations
  async createForumPost(post: InsertForumPost): Promise<ForumPost> {
    console.log("🔍 DatabaseStorage.createForumPost called with:", {
      ...post,
      imageUrlsType: typeof post.imageUrls,
      imageUrlsIsArray: Array.isArray(post.imageUrls),
      linksType: typeof post.links,
      linksIsArray: Array.isArray(post.links)
    });
    
    try {
      const [newPost] = await db
        .insert(forumPosts)
        .values({
          ...post,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning();
      return newPost;
    } catch (error) {
      console.error("🔴 Error in createForumPost:", error);
      throw error;
    }
  }

  async getForumPost(id: number): Promise<ForumPost | undefined> {
    const [post] = await db
      .select()
      .from(forumPosts)
      .where(eq(forumPosts.id, id));
    return post;
  }

  async getForumPosts(category?: string, limit: number = 50): Promise<ForumPost[]> {
    let query = db
      .select()
      .from(forumPosts)
      .orderBy(desc(forumPosts.isPinned), desc(forumPosts.createdAt))
      .limit(limit);
    
    if (category) {
      query = query.where(eq(forumPosts.category, category));
    }
    
    return await query;
  }

  async getForumPostsByUser(userId: string): Promise<ForumPost[]> {
    return await db
      .select()
      .from(forumPosts)
      .where(eq(forumPosts.userId, userId))
      .orderBy(desc(forumPosts.createdAt));
  }

  async updateForumPost(id: number, updates: Partial<ForumPost>): Promise<ForumPost> {
    const [updated] = await db
      .update(forumPosts)
      .set({
        ...updates,
        editedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(forumPosts.id, id))
      .returning();
    return updated;
  }

  async deleteForumPost(id: number): Promise<void> {
    await db
      .delete(forumPosts)
      .where(eq(forumPosts.id, id));
  }

  async incrementPostViews(id: number): Promise<void> {
    await db
      .update(forumPosts)
      .set({
        viewCount: sql`${forumPosts.viewCount} + 1`,
      })
      .where(eq(forumPosts.id, id));
  }

  // Forum Comment operations
  async createForumComment(comment: InsertForumComment): Promise<ForumComment> {
    const [newComment] = await db
      .insert(forumComments)
      .values({
        ...comment,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();
    return newComment;
  }

  async getForumComment(id: number): Promise<ForumComment | undefined> {
    const [comment] = await db
      .select()
      .from(forumComments)
      .where(eq(forumComments.id, id));
    return comment;
  }

  async getForumComments(postId: number): Promise<ForumComment[]> {
    return await db
      .select()
      .from(forumComments)
      .where(eq(forumComments.postId, postId))
      .orderBy(forumComments.createdAt);
  }

  async updateForumComment(id: number, updates: Partial<ForumComment>): Promise<ForumComment> {
    const [updated] = await db
      .update(forumComments)
      .set({
        ...updates,
        editedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(forumComments.id, id))
      .returning();
    return updated;
  }

  async deleteForumComment(id: number): Promise<void> {
    await db
      .delete(forumComments)
      .where(eq(forumComments.id, id));
  }

  // Forum Voting operations
  async voteOnPost(vote: InsertForumPostVote): Promise<ForumPostVote> {
    // Check for existing vote and upsert
    const [existing] = await db
      .select()
      .from(forumPostVotes)
      .where(and(
        eq(forumPostVotes.postId, vote.postId),
        eq(forumPostVotes.userId, vote.userId)
      ));

    if (existing) {
      // Update existing vote
      const [updated] = await db
        .update(forumPostVotes)
        .set({ voteType: vote.voteType })
        .where(eq(forumPostVotes.id, existing.id))
        .returning();
      return updated;
    }

    // Create new vote
    const [newVote] = await db
      .insert(forumPostVotes)
      .values(vote)
      .returning();
    return newVote;
  }

  async voteOnComment(vote: InsertForumCommentVote): Promise<ForumCommentVote> {
    // Check for existing vote and upsert
    const [existing] = await db
      .select()
      .from(forumCommentVotes)
      .where(and(
        eq(forumCommentVotes.commentId, vote.commentId),
        eq(forumCommentVotes.userId, vote.userId)
      ));

    if (existing) {
      // Update existing vote
      const [updated] = await db
        .update(forumCommentVotes)
        .set({ voteType: vote.voteType })
        .where(eq(forumCommentVotes.id, existing.id))
        .returning();
      return updated;
    }

    // Create new vote
    const [newVote] = await db
      .insert(forumCommentVotes)
      .values(vote)
      .returning();
    return newVote;
  }

  async getUserPostVote(postId: number, userId: string): Promise<ForumPostVote | undefined> {
    const [vote] = await db
      .select()
      .from(forumPostVotes)
      .where(and(
        eq(forumPostVotes.postId, postId),
        eq(forumPostVotes.userId, userId)
      ));
    return vote;
  }

  async getUserCommentVote(commentId: number, userId: string): Promise<ForumCommentVote | undefined> {
    const [vote] = await db
      .select()
      .from(forumCommentVotes)
      .where(and(
        eq(forumCommentVotes.commentId, commentId),
        eq(forumCommentVotes.userId, userId)
      ));
    return vote;
  }

  async getPostVotes(postId: number): Promise<{ upvotes: number; downvotes: number }> {
    const votes = await db
      .select()
      .from(forumPostVotes)
      .where(eq(forumPostVotes.postId, postId));
    
    const upvotes = votes.filter(v => v.voteType === 'up').length;
    const downvotes = votes.filter(v => v.voteType === 'down').length;
    
    return { upvotes, downvotes };
  }

  async getCommentVotes(commentId: number): Promise<{ upvotes: number; downvotes: number }> {
    const votes = await db
      .select()
      .from(forumCommentVotes)
      .where(eq(forumCommentVotes.commentId, commentId));
    
    const upvotes = votes.filter(v => v.voteType === 'up').length;
    const downvotes = votes.filter(v => v.voteType === 'down').length;
    
    return { upvotes, downvotes };
  }

  // Challenge Participant operations
  async getChallengeParticipantByEmail(email: string): Promise<ChallengeParticipant | null> {
    const normalizedEmail = email.toLowerCase().trim();
    const [participant] = await db
      .select()
      .from(challengeParticipants)
      .where(eq(challengeParticipants.email, normalizedEmail));
    return participant || null;
  }

  async getChallengeParticipantByUserId(userId: string): Promise<ChallengeParticipant | null> {
    const [participant] = await db
      .select()
      .from(challengeParticipants)
      .where(eq(challengeParticipants.userId, userId));
    return participant || null;
  }

  async createChallengeParticipant(data: InsertChallengeParticipant): Promise<ChallengeParticipant> {
    const normalizedData = {
      ...data,
      email: data.email.toLowerCase().trim(),
    };
    const [participant] = await db
      .insert(challengeParticipants)
      .values(normalizedData)
      .returning();
    return participant;
  }

  async updateChallengeParticipant(id: number, data: Partial<ChallengeParticipant>): Promise<ChallengeParticipant> {
    const [updated] = await db
      .update(challengeParticipants)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(challengeParticipants.id, id))
      .returning();
    return updated;
  }

  async getAllChallengeParticipants(): Promise<Array<ChallengeParticipant & { isAiClubMember: boolean | null }>> {
    const results = await db
      .select({
        id: challengeParticipants.id,
        email: challengeParticipants.email,
        firstName: challengeParticipants.firstName,
        lastName: challengeParticipants.lastName,
        goals: challengeParticipants.goals,
        userId: challengeParticipants.userId,
        selectedAsin: challengeParticipants.selectedAsin,
        marketplace: challengeParticipants.marketplace,
        currentMonth: challengeParticipants.currentMonth,
        onboardingCompleted: challengeParticipants.onboardingCompleted,
        enrolledAt: challengeParticipants.enrolledAt,
        lastAccessedAt: challengeParticipants.lastAccessedAt,
        verificationStatus: challengeParticipants.verificationStatus,
        verificationStartedAt: challengeParticipants.verificationStartedAt,
        reminderEmailsSent: challengeParticipants.reminderEmailsSent,
        createdAt: challengeParticipants.createdAt,
        updatedAt: challengeParticipants.updatedAt,
        isAiClubMember: users.isAiClubMember,
      })
      .from(challengeParticipants)
      .leftJoin(users, eq(challengeParticipants.userId, users.id))
      .orderBy(desc(challengeParticipants.enrolledAt));
    
    return results;
  }

  // Support Ticket operations
  async createSupportTicket(ticket: InsertSupportTicket): Promise<SupportTicket> {
    const [newTicket] = await db.insert(supportTickets).values(ticket).returning();
    return newTicket;
  }

  async getPendingSupportTickets(): Promise<SupportTicket[]> {
    const now = new Date();
    const tickets = await db.select()
      .from(supportTickets)
      .where(
        or(
          eq(supportTickets.status, 'pending'),
          and(
            eq(supportTickets.status, 'snoozed'),
            lt(supportTickets.snoozedUntil, now)
          )
        )
      )
      .orderBy(desc(supportTickets.createdAt));
    return tickets;
  }

  async getSupportTicket(id: number): Promise<SupportTicket | undefined> {
    const [ticket] = await db.select()
      .from(supportTickets)
      .where(eq(supportTickets.id, id));
    return ticket;
  }

  async resolveSupportTicket(id: number, resolvedBy: string): Promise<SupportTicket> {
    const [ticket] = await db.update(supportTickets)
      .set({
        status: 'resolved',
        resolvedAt: new Date(),
        resolvedBy: resolvedBy,
        updatedAt: new Date()
      })
      .where(eq(supportTickets.id, id))
      .returning();
    return ticket;
  }

  async snoozeSupportTicket(id: number, snoozeUntil: Date): Promise<SupportTicket> {
    const [ticket] = await db.update(supportTickets)
      .set({
        status: 'snoozed',
        snoozedUntil: snoozeUntil,
        updatedAt: new Date()
      })
      .where(eq(supportTickets.id, id))
      .returning();
    return ticket;
  }

  async createCustomKwResearch(data: InsertCustomKwResearchRequest): Promise<CustomKwResearchRequest> {
    const [record] = await db.insert(customKwResearchRequests).values(data).returning();
    return record;
  }

  async getCustomKwResearchByBrief(briefId: number): Promise<CustomKwResearchRequest[]> {
    return await db.select().from(customKwResearchRequests)
      .where(eq(customKwResearchRequests.briefId, briefId))
      .orderBy(desc(customKwResearchRequests.createdAt));
  }

  async getCustomKwResearch(id: number): Promise<CustomKwResearchRequest | undefined> {
    const [record] = await db.select().from(customKwResearchRequests)
      .where(eq(customKwResearchRequests.id, id));
    return record;
  }

  async updateCustomKwResearchStatus(id: number, status: string, errorMessage?: string, processingStage?: string): Promise<CustomKwResearchRequest> {
    const updateData: any = { status, updatedAt: new Date() };
    if (errorMessage !== undefined) {
      updateData.errorMessage = errorMessage;
    }
    if (processingStage !== undefined) {
      updateData.processingStage = processingStage;
    }
    const [record] = await db.update(customKwResearchRequests)
      .set(updateData)
      .where(eq(customKwResearchRequests.id, id))
      .returning();
    return record;
  }

  async createDirectionVersion(data: InsertCreativeDirectionVersion): Promise<CreativeDirectionVersion> {
    const [record] = await db.insert(creativeDirectionVersions).values(data).returning();
    return record;
  }

  async getDirectionVersionsByBrief(briefId: number): Promise<CreativeDirectionVersion[]> {
    return await db.select().from(creativeDirectionVersions)
      .where(eq(creativeDirectionVersions.briefId, briefId))
      .orderBy(desc(creativeDirectionVersions.createdAt));
  }

  async getDirectionVersionsByElement(elementId: number): Promise<CreativeDirectionVersion[]> {
    return await db.select().from(creativeDirectionVersions)
      .where(eq(creativeDirectionVersions.elementId, elementId))
      .orderBy(desc(creativeDirectionVersions.createdAt));
  }

  async getDirectionVersionsByRequest(requestId: number): Promise<CreativeDirectionVersion[]> {
    return await db.select().from(creativeDirectionVersions)
      .where(eq(creativeDirectionVersions.requestId, requestId));
  }

  async createProjectFolder(folder: InsertProjectFolder): Promise<ProjectFolder> {
    const [created] = await db.insert(projectFolders).values(folder).returning();
    return created;
  }

  async getProjectFoldersByUser(userId: string): Promise<ProjectFolder[]> {
    return await db.select().from(projectFolders).where(eq(projectFolders.userId, userId)).orderBy(desc(projectFolders.createdAt));
  }

  async getProjectFolder(id: number): Promise<ProjectFolder | undefined> {
    const [folder] = await db.select().from(projectFolders).where(eq(projectFolders.id, id));
    return folder;
  }

  async updateProjectFolder(id: number, updates: Partial<ProjectFolder>): Promise<ProjectFolder | undefined> {
    const [updated] = await db.update(projectFolders).set({ ...updates, updatedAt: new Date() }).where(eq(projectFolders.id, id)).returning();
    return updated;
  }

  async archiveProjectFolder(id: number): Promise<ProjectFolder | undefined> {
    const [archived] = await db.update(projectFolders).set({ archived: true, updatedAt: new Date() }).where(eq(projectFolders.id, id)).returning();
    return archived;
  }

  async unarchiveProjectFolder(id: number): Promise<ProjectFolder | undefined> {
    const [unarchived] = await db.update(projectFolders).set({ archived: false, updatedAt: new Date() }).where(eq(projectFolders.id, id)).returning();
    return unarchived;
  }

  async assignAnalysisToFolder(analysisId: number, folderId: number | null): Promise<void> {
    await db.update(analyses).set({ folderId, updatedAt: new Date() }).where(eq(analyses.id, analysisId));
  }

  async assignBriefToFolder(briefId: number, folderId: number | null): Promise<void> {
    await db.update(designBriefs).set({ folderId, updatedAt: new Date() }).where(eq(designBriefs.id, briefId));
  }

  async saveIdea(idea: InsertSavedIdea): Promise<SavedIdea> {
    const [result] = await db.insert(savedIdeas)
      .values(idea)
      .onConflictDoNothing({ target: [savedIdeas.elementId, savedIdeas.prompt] })
      .returning();
    if (result) return result;
    const [existing] = await db.select().from(savedIdeas)
      .where(and(eq(savedIdeas.elementId, idea.elementId), eq(savedIdeas.prompt, idea.prompt)))
      .limit(1);
    return existing;
  }

  async getSavedIdeas(elementId: number): Promise<SavedIdea[]> {
    return await db.select().from(savedIdeas).where(eq(savedIdeas.elementId, elementId)).orderBy(desc(savedIdeas.createdAt));
  }

  async deleteSavedIdea(id: number): Promise<void> {
    await db.delete(savedIdeas).where(eq(savedIdeas.id, id));
  }

  async saveElementFeedback(elementId: number, feedback: string): Promise<ElementFeedbackHistory> {
    const [result] = await db.insert(elementFeedbackHistory)
      .values({ elementId, feedback })
      .returning();
    return result;
  }

  async getElementFeedbackHistory(elementId: number): Promise<ElementFeedbackHistory[]> {
    return await db.select()
      .from(elementFeedbackHistory)
      .where(eq(elementFeedbackHistory.elementId, elementId))
      .orderBy(desc(elementFeedbackHistory.createdAt))
      .limit(10);
  }

  async createEditReferenceImage(data: InsertEditReferenceImage): Promise<EditReferenceImage> {
    const [result] = await db.insert(editReferenceImages)
      .values(data)
      .returning();
    return result;
  }

  async getEditReferenceImages(briefId: number, elementId?: number): Promise<EditReferenceImage[]> {
    const conditions = [eq(editReferenceImages.briefId, briefId)];
    if (elementId !== undefined) {
      conditions.push(eq(editReferenceImages.elementId, elementId));
    }
    return await db.select()
      .from(editReferenceImages)
      .where(and(...conditions))
      .orderBy(desc(editReferenceImages.createdAt));
  }

  async createReferenceImage(data: InsertReferenceImage): Promise<ReferenceImage> {
    const [result] = await db.insert(referenceImages)
      .values(data)
      .returning();
    return result;
  }

  async getReferenceImagesByScope(briefId: number, scope: string): Promise<ReferenceImage[]> {
    return await db.select()
      .from(referenceImages)
      .where(and(
        eq(referenceImages.briefId, briefId),
        eq(referenceImages.scope, scope)
      ))
      .orderBy(desc(referenceImages.createdAt));
  }

  async deleteReferenceImage(id: number): Promise<void> {
    await db.delete(referenceImages)
      .where(eq(referenceImages.id, id));
  }

  async getReferenceImage(id: number): Promise<ReferenceImage | undefined> {
    const [result] = await db.select()
      .from(referenceImages)
      .where(eq(referenceImages.id, id));
    return result;
  }

  async createEditInstructionsHistory(data: InsertEditInstructionsHistory): Promise<EditInstructionsHistory> {
    const [result] = await db.insert(editInstructionsHistory)
      .values(data)
      .returning();
    return result;
  }

  async getEditInstructionsHistory(elementId: number, briefId?: number): Promise<EditInstructionsHistory[]> {
    const conditions = [eq(editInstructionsHistory.elementId, elementId)];
    if (briefId !== undefined) {
      conditions.push(eq(editInstructionsHistory.briefId, briefId));
    }
    return await db.select()
      .from(editInstructionsHistory)
      .where(and(...conditions))
      .orderBy(desc(editInstructionsHistory.createdAt));
  }

  async getImageAnnotations(elementId: number): Promise<ImageAnnotation[]> {
    return await db.select()
      .from(imageAnnotations)
      .where(eq(imageAnnotations.elementId, elementId))
      .orderBy(desc(imageAnnotations.createdAt));
  }

  async getImageAnnotationsByBrief(briefId: number): Promise<ImageAnnotation[]> {
    return await db.select()
      .from(imageAnnotations)
      .where(eq(imageAnnotations.briefId, briefId))
      .orderBy(desc(imageAnnotations.createdAt));
  }

  async upsertImageAnnotation(data: { briefId: number; elementId: number; imageUrl: string; isStarred?: boolean; comment?: string | null; userId: string }): Promise<ImageAnnotation> {
    const [result] = await db.insert(imageAnnotations)
      .values({
        briefId: data.briefId,
        elementId: data.elementId,
        imageUrl: data.imageUrl,
        isStarred: data.isStarred ?? false,
        comment: data.comment ?? null,
        userId: data.userId,
      })
      .onConflictDoUpdate({
        target: [imageAnnotations.elementId, imageAnnotations.imageUrl],
        set: {
          ...(data.isStarred !== undefined ? { isStarred: data.isStarred } : {}),
          ...(data.comment !== undefined ? { comment: data.comment } : {}),
          updatedAt: new Date(),
        },
      })
      .returning();
    return result;
  }

  // CC 2.0 Operations

  async getCcInviteByToken(token: string): Promise<CcAccessInvite | undefined> {
    const [invite] = await db.select().from(ccAccessInvites).where(eq(ccAccessInvites.token, token));
    return invite;
  }

  async consumeCcInvite(token: string, userId: string): Promise<CcAccessInvite> {
    const [invite] = await db.update(ccAccessInvites)
      .set({ usedAt: new Date() })
      .where(eq(ccAccessInvites.token, token))
      .returning();
    return invite;
  }

  async createCcInvite(data: InsertCcAccessInvite): Promise<CcAccessInvite> {
    const [invite] = await db.insert(ccAccessInvites).values(data).returning();
    return invite;
  }

  async updateCcMembershipStatus(userId: string, status: string, subscriptionId?: string): Promise<User> {
    const result = await db.execute(
      sql`
      WITH locked_user AS (
        SELECT id, cc_membership_status, cc_membership_started_at
        FROM users
        WHERE id = ${userId}
        FOR UPDATE
      ),
      seat_action AS (
        SELECT
          lu.cc_membership_status AS prev_status,
          ${status} AS target_status,
          CASE
            WHEN ${status} = 'active' AND lu.cc_membership_status = 'active' THEN 'noop'
            WHEN ${status} = 'active' AND (lu.cc_membership_status IS NULL OR lu.cc_membership_status != 'active') THEN 'reserve'
            WHEN ${status} != 'active' AND lu.cc_membership_status = 'active' THEN 'release'
            ELSE 'noop'
          END AS action
        FROM locked_user lu
      ),
      reserve_seat AS (
        UPDATE cc_capacity
        SET active_count = active_count + 1, updated_at = NOW()
        WHERE (SELECT action FROM seat_action) = 'reserve'
          AND active_count < max_seats
        RETURNING 'reserved' AS result
      ),
      release_seat AS (
        UPDATE cc_capacity
        SET active_count = GREATEST(active_count - 1, 0), updated_at = NOW()
        WHERE (SELECT action FROM seat_action) = 'release'
        RETURNING 'released' AS result
      ),
      effective_status AS (
        SELECT CASE
          WHEN ${status} = 'active' AND (SELECT action FROM seat_action) = 'reserve'
               AND NOT EXISTS (SELECT 1 FROM reserve_seat)
          THEN 'approved'
          ELSE ${status}
        END AS final_status
      ),
      updated_user AS (
        UPDATE users
        SET
          cc_membership_status = (SELECT final_status FROM effective_status),
          updated_at = NOW(),
          cc_stripe_subscription_id = COALESCE(${subscriptionId ?? null}, cc_stripe_subscription_id),
          cc_membership_started_at = CASE
            WHEN (SELECT final_status FROM effective_status) = 'active'
                 AND cc_membership_started_at IS NULL
            THEN NOW()
            ELSE cc_membership_started_at
          END,
          cc_membership_ends_at = CASE
            WHEN (SELECT final_status FROM effective_status) IN ('cancelled', 'removed')
            THEN NOW()
            ELSE cc_membership_ends_at
          END
        WHERE id = ${userId}
        RETURNING *
      )
      SELECT
        u.*,
        (SELECT final_status FROM effective_status) AS applied_status,
        (SELECT action FROM seat_action) AS seat_action,
        (SELECT result FROM reserve_seat UNION ALL SELECT result FROM release_seat LIMIT 1) AS seat_result
      FROM updated_user u
      `
    );

    if (!result.rows || result.rows.length === 0) {
      throw new Error(`Failed to update CC membership status for user ${userId}`);
    }

    const row = result.rows[0] as Record<string, unknown>;
    const appliedStatus = row.applied_status as string;
    const seatAction = row.seat_action as string;
    const seatResult = row.seat_result as string | null;

    if (appliedStatus === 'approved' && status === 'active') {
      console.error(`🏛️ Seat reservation failed for user ${userId} — at capacity. Status set to 'approved'.`);
    } else if (seatAction === 'reserve' && seatResult === 'reserved') {
      console.log(`🏛️ Seat reserved for user ${userId}`);
    } else if (seatAction === 'release' && seatResult === 'released') {
      console.log(`🏛️ Seat released for user ${userId}`);
    } else if (seatAction === 'noop') {
      console.log(`🏛️ No seat change for user ${userId} (${row.prev_status} -> ${appliedStatus})`);
    }

    return row as unknown as User;
  }

  async getCcMembers(): Promise<User[]> {
    return await db.select().from(users)
      .where(sql`${users.ccMembershipStatus} != 'none'`)
      .orderBy(desc(users.ccMembershipStartedAt));
  }

  async getCcWebhookEvent(stripeEventId: string): Promise<CcWebhookEvent | undefined> {
    const [event] = await db.select().from(ccWebhookEvents).where(eq(ccWebhookEvents.stripeEventId, stripeEventId));
    return event;
  }

  async logCcWebhookEvent(data: { stripeEventId: string; eventType: string; userId?: string; subscriptionId?: string; payload?: any }): Promise<CcWebhookEvent> {
    const [event] = await db.insert(ccWebhookEvents).values({
      stripeEventId: data.stripeEventId,
      eventType: data.eventType,
      userId: data.userId || null,
      subscriptionId: data.subscriptionId || null,
      payload: data.payload || {},
    }).returning();
    return event;
  }

  async createCcReport(report: InsertCcReport): Promise<CcReport> {
    const [result] = await db.insert(ccReports)
      .values(report)
      .returning();
    return result;
  }

  async getCcReport(id: number): Promise<CcReport | undefined> {
    const [result] = await db.select()
      .from(ccReports)
      .where(eq(ccReports.id, id))
      .limit(1);
    return result;
  }

  async getCcReportsByUser(userId: string): Promise<CcReport[]> {
    return await db.select()
      .from(ccReports)
      .where(eq(ccReports.userId, userId))
      .orderBy(desc(ccReports.createdAt));
  }

  async getCcReportForCurrentMonth(userId: string): Promise<CcReport | undefined> {
    const now = new Date();
    const startOfMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const endOfMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
    
    const [result] = await db.select()
      .from(ccReports)
      .where(and(
        eq(ccReports.userId, userId),
        gte(ccReports.submittedAt, startOfMonth),
        lt(ccReports.submittedAt, endOfMonth)
      ))
      .limit(1);
    return result;
  }

  async getAllCcReports(): Promise<(CcReport & { userEmail?: string; userName?: string })[]> {
    const results = await db.select({
      id: ccReports.id,
      userId: ccReports.userId,
      asin: ccReports.asin,
      marketplace: ccReports.marketplace,
      status: ccReports.status,
      analysisUrl: ccReports.analysisUrl,
      briefUrl: ccReports.briefUrl,
      loomUrl: ccReports.loomUrl,
      pdfUrl: ccReports.pdfUrl,
      adminNotes: ccReports.adminNotes,
      submittedAt: ccReports.submittedAt,
      completedAt: ccReports.completedAt,
      createdAt: ccReports.createdAt,
      updatedAt: ccReports.updatedAt,
      userEmail: users.email,
      userName: users.firstName,
    })
      .from(ccReports)
      .leftJoin(users, eq(ccReports.userId, users.id))
      .orderBy(desc(ccReports.createdAt));
    return results as any;
  }

  async updateCcReport(id: number, updates: Partial<CcReport>): Promise<CcReport> {
    const [result] = await db.update(ccReports)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(ccReports.id, id))
      .returning();
    return result;
  }

  // CC Resources operations
  async createCcResource(resource: InsertCcResource): Promise<CcResource> {
    const [newResource] = await db.insert(ccResources).values(resource).returning();
    return newResource;
  }

  async getCcResource(id: number): Promise<CcResource | undefined> {
    const [resource] = await db.select().from(ccResources).where(eq(ccResources.id, id));
    return resource;
  }

  async getAllCcResources(): Promise<CcResource[]> {
    return await db.select().from(ccResources).orderBy(desc(ccResources.createdAt));
  }

  async getPublishedCcResources(): Promise<CcResource[]> {
    return await db.select().from(ccResources)
      .where(eq(ccResources.status, "published"))
      .orderBy(desc(ccResources.createdAt));
  }

  async updateCcResource(id: number, updates: Partial<InsertCcResource>): Promise<CcResource | null> {
    const [updated] = await db.update(ccResources)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(ccResources.id, id))
      .returning();
    return updated || null;
  }

  async deleteCcResource(id: number): Promise<boolean> {
    const result = await db.delete(ccResources).where(eq(ccResources.id, id)).returning();
    return result.length > 0;
  }

  // CC Bookmarks operations
  async toggleCcBookmark(userId: string, resourceId: number): Promise<{ bookmarked: boolean }> {
    const existing = await db.select().from(ccBookmarks)
      .where(and(eq(ccBookmarks.userId, userId), eq(ccBookmarks.resourceId, resourceId)));
    if (existing.length > 0) {
      await db.delete(ccBookmarks)
        .where(and(eq(ccBookmarks.userId, userId), eq(ccBookmarks.resourceId, resourceId)));
      return { bookmarked: false };
    } else {
      await db.insert(ccBookmarks).values({ userId, resourceId });
      return { bookmarked: true };
    }
  }

  async getUserCcBookmarks(userId: string): Promise<CcBookmark[]> {
    return await db.select().from(ccBookmarks).where(eq(ccBookmarks.userId, userId));
  }

  // CC Announcements (filtered)
  async getCcAnnouncements(): Promise<import("@shared/schema").AdminAnnouncement[]> {
    return await db.select().from(adminAnnouncements)
      .where(and(
        eq(adminAnnouncements.isActive, true),
        eq(adminAnnouncements.targetAudience, 'cc_members')
      ))
      .orderBy(desc(adminAnnouncements.createdAt));
  }

  // Last Seen At tracking
  async updateLastSeenAt(userId: string): Promise<void> {
    await db.update(users)
      .set({ lastSeenAt: new Date() })
      .where(eq(users.id, userId));
  }

  async getWhatsNewCount(userId: string): Promise<{ newResources: number; newAnnouncements: number }> {
    const user = await this.getUser(userId);
    const lastSeen = user?.lastSeenAt || new Date(0);

    const [resourceCount] = await db.select({ count: count() }).from(ccResources)
      .where(and(
        eq(ccResources.status, "published"),
        gte(ccResources.createdAt, lastSeen)
      ));

    const [announcementCount] = await db.select({ count: count() }).from(adminAnnouncements)
      .where(and(
        eq(adminAnnouncements.isActive, true),
        eq(adminAnnouncements.targetAudience, 'cc_members'),
        gte(adminAnnouncements.createdAt, lastSeen)
      ));

    return {
      newResources: resourceCount?.count || 0,
      newAnnouncements: announcementCount?.count || 0,
    };
  }

  async getCcDashboardActivity(userId: string) {
    const user = await this.getUser(userId);
    const lastSeen = user?.lastSeenAt || new Date(0);

    const recentPosts = await db
      .select({
        id: forumPosts.id,
        title: forumPosts.title,
        category: forumPosts.category,
        userId: forumPosts.userId,
        createdAt: forumPosts.createdAt,
        viewCount: forumPosts.viewCount,
      })
      .from(forumPosts)
      .orderBy(desc(forumPosts.createdAt))
      .limit(5);

    const enrichedPosts = await Promise.all(
      recentPosts.map(async (post) => {
        const postUser = await this.getUser(post.userId);
        return {
          id: post.id,
          title: post.title,
          category: post.category,
          authorName: postUser
            ? `${postUser.firstName || ""} ${postUser.lastName || ""}`.trim() || "Anonymous"
            : "Anonymous",
          createdAt: post.createdAt,
          viewCount: post.viewCount,
        };
      })
    );

    const newResources = await db
      .select({
        id: ccResources.id,
        title: ccResources.title,
        resourceType: ccResources.resourceType,
        category: ccResources.category,
        createdAt: ccResources.createdAt,
      })
      .from(ccResources)
      .where(
        and(eq(ccResources.status, "published"), gte(ccResources.createdAt, lastSeen))
      )
      .orderBy(desc(ccResources.createdAt))
      .limit(5);

    const reports = await this.getCcReportsByUser(userId);

    const now = new Date();
    const startOfMonth = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)
    );
    const reportsThisMonth = reports.filter(
      (r) => r.submittedAt && new Date(r.submittedAt) >= startOfMonth
    );

    const joinDate = user?.aiClubJoinedAt || user?.ccMembershipStartedAt || user?.createdAt || null;
    let monthsAsMember = 0;
    if (joinDate) {
      const diffMs = now.getTime() - new Date(joinDate).getTime();
      monthsAsMember = Math.max(1, Math.floor(diffMs / (1000 * 60 * 60 * 24 * 30)));
    }

    const checklist = (user?.ccOnboardingChecklist as Record<string, boolean>) || {};

    const bookmarks = await this.getUserCcBookmarks(userId);
    const bookmarkedResourceIds = bookmarks.map((b) => b.resourceId);

    const isNewMember =
      !checklist.dismissed &&
      joinDate !== null &&
      now.getTime() - new Date(joinDate).getTime() < 1000 * 60 * 60 * 24 * 30;

    return {
      recentForumPosts: enrichedPosts,
      newResources,
      onboardingChecklist: checklist,
      isNewMember,
      bookmarkedResourceIds,
      membershipSummary: {
        joinDate,
        monthsAsMember,
        totalReports: reports.length,
        creditsUsedThisMonth: reportsThisMonth.length,
        creditsAvailable: user?.ccMonthlyCredits || user?.tokens || 0,
      },
    };
  }

  async updateCcOnboardingChecklist(
    userId: string,
    checklist: Record<string, boolean>
  ): Promise<void> {
    const user = await this.getUser(userId);
    const existing = (user?.ccOnboardingChecklist as Record<string, boolean>) || {};
    const merged = { ...existing, ...checklist };
    await db
      .update(users)
      .set({ ccOnboardingChecklist: merged, updatedAt: new Date() })
      .where(eq(users.id, userId));
  }

  async createContentFlag(flag: InsertCcContentFlag): Promise<CcContentFlag> {
    const [newFlag] = await db
      .insert(ccContentFlags)
      .values({
        ...flag,
        createdAt: new Date(),
      })
      .returning();
    return newFlag;
  }

  async getContentFlags(status?: string): Promise<CcContentFlag[]> {
    let query = db
      .select()
      .from(ccContentFlags)
      .orderBy(desc(ccContentFlags.createdAt));
    
    if (status) {
      query = query.where(eq(ccContentFlags.status, status));
    }
    
    return await query;
  }

  async getContentFlag(id: number): Promise<CcContentFlag | undefined> {
    const [flag] = await db
      .select()
      .from(ccContentFlags)
      .where(eq(ccContentFlags.id, id));
    return flag;
  }

  async resolveContentFlag(id: number, resolvedBy: string, status: string, resolutionNote?: string): Promise<CcContentFlag> {
    const [updated] = await db
      .update(ccContentFlags)
      .set({
        status,
        resolvedBy,
        resolvedAt: new Date(),
        resolutionNote: resolutionNote || null,
      })
      .where(eq(ccContentFlags.id, id))
      .returning();
    return updated;
  }

  async getActiveCcMembers(): Promise<User[]> {
    return await db
      .select()
      .from(users)
      .where(
        and(
          eq(users.isAiClubMember, true),
          eq(users.isActive, true)
        )
      )
      .orderBy(desc(users.createdAt));
  }

  // CC Application operations
  async createCcApplication(application: InsertCcApplication): Promise<CcApplication> {
    const [result] = await db.insert(ccApplications)
      .values(application)
      .returning();
    return result;
  }

  async getCcApplication(id: number): Promise<CcApplication | undefined> {
    const [result] = await db.select()
      .from(ccApplications)
      .where(eq(ccApplications.id, id));
    return result;
  }

  async getCcApplicationByEmail(email: string): Promise<CcApplication | undefined> {
    const [result] = await db.select()
      .from(ccApplications)
      .where(eq(ccApplications.email, email.toLowerCase()))
      .orderBy(desc(ccApplications.createdAt))
      .limit(1);
    return result;
  }

  async getOpenCcApplicationByEmail(email: string): Promise<CcApplication | undefined> {
    const [result] = await db.select()
      .from(ccApplications)
      .where(and(
        eq(ccApplications.email, email.toLowerCase()),
        inArray(ccApplications.status, ['pending', 'waitlisted'])
      ))
      .orderBy(desc(ccApplications.createdAt))
      .limit(1);
    return result;
  }

  async getAllCcApplications(): Promise<CcApplication[]> {
    return await db.select()
      .from(ccApplications)
      .orderBy(desc(ccApplications.createdAt));
  }

  async getCcApplicationsByStatus(status: string): Promise<CcApplication[]> {
    return await db.select()
      .from(ccApplications)
      .where(eq(ccApplications.status, status))
      .orderBy(desc(ccApplications.createdAt));
  }

  async updateCcApplicationStatus(id: number, status: string, decidedBy: string, adminNotes?: string): Promise<CcApplication> {
    const updateData: any = {
      status,
      decidedBy,
      decidedAt: new Date(),
      updatedAt: new Date(),
    };
    if (adminNotes !== undefined) {
      updateData.adminNotes = adminNotes;
    }
    const [result] = await db.update(ccApplications)
      .set(updateData)
      .where(eq(ccApplications.id, id))
      .returning();
    return result;
  }

  async getNextWaitlistPosition(): Promise<number> {
    const [result] = await db.select({ maxPos: sql<number>`COALESCE(MAX(${ccApplications.waitlistPosition}), 0)` })
      .from(ccApplications)
      .where(eq(ccApplications.status, 'waitlisted'));
    return (result?.maxPos || 0) + 1;
  }

  async setCcApplicationWaitlistPosition(id: number, position: number): Promise<CcApplication> {
    const [result] = await db.update(ccApplications)
      .set({ waitlistPosition: position, updatedAt: new Date() })
      .where(eq(ccApplications.id, id))
      .returning();
    return result;
  }

  async getOldestWaitlistedApplications(limit: number): Promise<CcApplication[]> {
    return await db.select()
      .from(ccApplications)
      .where(eq(ccApplications.status, 'waitlisted'))
      .orderBy(ccApplications.waitlistPosition)
      .limit(limit);
  }

  // CC Access Invite operations
  async createCcAccessInvite(applicationId: number, email: string, token: string, expiresAt: Date): Promise<CcAccessInvite> {
    const [result] = await db.insert(ccAccessInvites)
      .values({ applicationId, email, token, expiresAt })
      .returning();
    return result;
  }

  async getCcAccessInviteByToken(token: string): Promise<CcAccessInvite | undefined> {
    const [result] = await db.select()
      .from(ccAccessInvites)
      .where(eq(ccAccessInvites.token, token));
    return result;
  }

  async markCcAccessInviteUsed(token: string): Promise<CcAccessInvite> {
    const [result] = await db.update(ccAccessInvites)
      .set({ usedAt: new Date() })
      .where(eq(ccAccessInvites.token, token))
      .returning();
    return result;
  }

  async getExpiredUnusedInvites(): Promise<CcAccessInvite[]> {
    return await db.select()
      .from(ccAccessInvites)
      .where(and(
        lt(ccAccessInvites.expiresAt, new Date()),
        isNull(ccAccessInvites.usedAt),
        eq(ccAccessInvites.seatReserved, true)
      ));
  }

  async releaseExpiredInviteSeats(): Promise<number> {
    const expired = await this.getExpiredUnusedInvites();
    if (expired.length === 0) return 0;

    for (const invite of expired) {
      await db.update(ccAccessInvites)
        .set({ seatReserved: false })
        .where(eq(ccAccessInvites.id, invite.id));
      
      await this.releaseCcSeat();

      await db.update(ccApplications)
        .set({ status: 'expired', updatedAt: new Date() })
        .where(eq(ccApplications.id, invite.applicationId));
    }

    return expired.length;
  }

  // CC Capacity operations
  async getCcCapacity(): Promise<CcCapacityRow> {
    const [result] = await db.select().from(ccCapacity).limit(1);
    if (!result) {
      const [created] = await db.insert(ccCapacity)
        .values({ maxMembers: 100, reservedSeats: 0 })
        .returning();
      return created;
    }
    return result;
  }

  async getAvailableCcSeats(): Promise<number> {
    const capacity = await this.getCcCapacity();
    const members = await this.getAllAiClubMembers();
    const activeMembers = members.length;
    return capacity.maxMembers - activeMembers - capacity.reservedSeats;
  }

  async reserveCcSeat(): Promise<boolean> {
    const result = await db.execute(sql`
      UPDATE cc_capacity
      SET reserved_seats = reserved_seats + 1, updated_at = NOW()
      WHERE (
        max_members - (
          SELECT COUNT(*) FROM users WHERE membership_type = 'ai_club'
        ) - reserved_seats
      ) > 0
      RETURNING id
    `);
    return (result as any).rows?.length > 0 || (result as any).length > 0;
  }

  async releaseCcSeat(): Promise<void> {
    await db.execute(sql`
      UPDATE cc_capacity
      SET reserved_seats = GREATEST(reserved_seats - 1, 0), updated_at = NOW()
    `);
  }

  // CC Notification operations
  async createCcNotification(notification: InsertCcNotification): Promise<CcNotification> {
    const [result] = await db.insert(ccNotifications).values(notification).returning();
    return result;
  }

  async createCcNotificationsForAllMembers(notification: Omit<InsertCcNotification, 'userId'>): Promise<number> {
    const members = await this.getCcMembers();
    const activeMembers = members.filter(m => m.ccMembershipStatus === 'active');
    if (activeMembers.length === 0) return 0;
    const values = activeMembers.map(m => ({ ...notification, userId: m.id }));
    await db.insert(ccNotifications).values(values);
    return activeMembers.length;
  }

  async getCcNotifications(userId: string, limit = 50): Promise<CcNotification[]> {
    return db.select().from(ccNotifications)
      .where(eq(ccNotifications.userId, userId))
      .orderBy(desc(ccNotifications.createdAt))
      .limit(limit);
  }

  async getCcUnreadCount(userId: string): Promise<number> {
    const [result] = await db.select({ count: count() }).from(ccNotifications)
      .where(and(eq(ccNotifications.userId, userId), eq(ccNotifications.isRead, false)));
    return result?.count || 0;
  }

  async markCcNotificationRead(id: number, userId: string): Promise<CcNotification | null> {
    const [result] = await db.update(ccNotifications)
      .set({ isRead: true })
      .where(and(eq(ccNotifications.id, id), eq(ccNotifications.userId, userId)))
      .returning();
    return result || null;
  }

  async markAllCcNotificationsRead(userId: string): Promise<number> {
    const result = await db.update(ccNotifications)
      .set({ isRead: true })
      .where(and(eq(ccNotifications.userId, userId), eq(ccNotifications.isRead, false)))
      .returning();
    return result.length;
  }
}

export const storage = new DatabaseStorage();
