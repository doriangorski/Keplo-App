import {
  type User,
  type UpsertUser,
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
  type AnalysisTypeData,
  type InsertAnalysisTypeData,
  type FeatureRequest,
  type InsertFeatureRequest,
  type StripeError,
  type InsertStripeError,
  type ChatConversation,
  type InsertChatConversation,
  type ChatMessage,
  type InsertChatMessage,
  type ChatEdit,
  type InsertChatEdit,
  type UserActivity,
  type InsertUserActivity,
  type CommentAuthor,
  type InsertCommentAuthor,
  type BriefComment,
  type InsertBriefComment,
} from "@shared/schema";
import { IStorage } from "./storage";

// In-memory storage implementation for testing and development
export class MemStorage implements IStorage {
  private users: Map<string, User> = new Map();
  private analyses: Map<number, Analysis> = new Map();
  private tokenPurchases: Map<number, TokenPurchase> = new Map();
  private feedbackMessages: Map<number, FeedbackMessage> = new Map();
  private emailVerifications: Map<number, EmailVerification> = new Map();
  private errorReports: Map<number, ErrorReport> = new Map();
  private designBriefs: Map<number, DesignBrief> = new Map();
  private briefElements: Map<number, BriefElement> = new Map();
  private briefFeedback: Map<number, BriefFeedback> = new Map();
  private contentPlanAssistantRequests: Map<number, ContentPlanAssistantRequest> = new Map();
  private imageGenerationPrompts: Map<string, ImageGenerationPrompt> = new Map();
  private imageBillingTransactions: Map<number, ImageBillingTransaction> = new Map();
  private imageOptimizations: Map<number, ImageOptimization> = new Map();
  private optimizationIterations: Map<number, OptimizationIteration> = new Map();
  private adminAnnouncements: Map<number, AdminAnnouncement> = new Map();
  private analysisTypeData: Map<number, AnalysisTypeData> = new Map();
  private stripeErrors: Map<number, StripeError> = new Map();
  private featureRequests: Map<number, FeatureRequest> = new Map();
  private chatConversations: Map<string, ChatConversation> = new Map();
  private chatMessages: Map<string, ChatMessage> = new Map();
  private chatEdits: Map<string, ChatEdit> = new Map();
  private userActivities: Map<number, UserActivity> = new Map();
  private systemSettings: Map<string, string> = new Map();
  private processedWebhookEvents: Map<string, { eventId: string; eventType: string; processedAt: Date }> = new Map();
  
  // Comment-specific storage
  private commentAuthors: Map<number, CommentAuthor> = new Map();
  private briefComments: Map<number, BriefComment> = new Map();
  private nextCommentAuthorId = 1;
  private nextBriefCommentId = 1;

  // Auto-incrementing IDs
  private nextAnalysisId = 1;
  private nextTokenPurchaseId = 1;
  private nextFeedbackMessageId = 1;
  private nextEmailVerificationId = 1;
  private nextErrorReportId = 1;
  private nextDesignBriefId = 1;
  private nextBriefElementId = 1;
  private nextBriefFeedbackId = 1;
  private nextContentPlanAssistantRequestId = 1;
  private nextImageBillingTransactionId = 1;
  private nextImageOptimizationId = 1;
  private nextOptimizationIterationId = 1;
  private nextAdminAnnouncementId = 1;
  private nextAnalysisTypeDataId = 1;
  private nextStripeErrorId = 1;
  private nextFeatureRequestId = 1;
  private nextUserActivityId = 1;

  // Comment operations
  async createCommentAuthor(name: string, email: string): Promise<CommentAuthor> {
    const sessionToken = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const author: CommentAuthor = {
      id: this.nextCommentAuthorId++,
      name,
      email,
      sessionToken,
      createdAt: new Date(),
    };
    this.commentAuthors.set(author.id, author);
    return author;
  }

  async getCommentAuthorByToken(token: string): Promise<CommentAuthor | undefined> {
    for (const author of this.commentAuthors.values()) {
      if (author.sessionToken === token) {
        return author;
      }
    }
    return undefined;
  }

  async addComment(
    briefId: number,
    elementId: number | null,
    authorId: number,
    content: string,
    parentId?: number | null
  ): Promise<BriefComment> {
    const comment: BriefComment = {
      id: this.nextBriefCommentId++,
      briefId,
      elementId,
      authorId,
      content,
      parentId: parentId || null,
      status: 'active',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.briefComments.set(comment.id, comment);
    return comment;
  }

  async getCommentsByBrief(briefId: number): Promise<BriefComment[]> {
    const comments: BriefComment[] = [];
    for (const comment of this.briefComments.values()) {
      if (comment.briefId === briefId) {
        comments.push(comment);
      }
    }
    return comments.sort((a, b) => b.createdAt!.getTime() - a.createdAt!.getTime());
  }

  async getCommentsByElement(elementId: number): Promise<BriefComment[]> {
    const comments: BriefComment[] = [];
    for (const comment of this.briefComments.values()) {
      if (comment.elementId === elementId) {
        comments.push(comment);
      }
    }
    return comments.sort((a, b) => b.createdAt!.getTime() - a.createdAt!.getTime());
  }

  async updateCommentStatus(commentId: number, status: string, userId: string): Promise<BriefComment> {
    const comment = this.briefComments.get(commentId);
    if (!comment) {
      throw new Error('Comment not found');
    }

    // Check if user owns the brief
    const brief = this.designBriefs.get(comment.briefId);
    if (!brief || brief.userId !== userId) {
      throw new Error('Unauthorized: Only brief owner can update comment status');
    }

    comment.status = status;
    comment.updatedAt = new Date();
    this.briefComments.set(commentId, comment);
    return comment;
  }

  async getCommentCountsByBrief(briefId: number): Promise<{ elementId: number | null; count: number }[]> {
    const counts = new Map<number | null, number>();
    
    for (const comment of this.briefComments.values()) {
      if (comment.briefId === briefId) {
        const currentCount = counts.get(comment.elementId) || 0;
        counts.set(comment.elementId, currentCount + 1);
      }
    }

    const result: { elementId: number | null; count: number }[] = [];
    for (const [elementId, count] of counts.entries()) {
      result.push({ elementId, count });
    }
    
    return result;
  }

  // Stub implementations for all other required methods
  // These would need to be implemented for a fully functional MemStorage
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async upsertUser(user: UpsertUser): Promise<User> {
    const existingUser = this.users.get(user.id);
    const updatedUser: User = {
      ...existingUser,
      ...user,
      createdAt: existingUser?.createdAt || new Date(),
      updatedAt: new Date(),
    } as User;
    this.users.set(user.id, updatedUser);
    return updatedUser;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    for (const user of this.users.values()) {
      if (user.email === email) {
        return user;
      }
    }
    return undefined;
  }

  async createUser(user: Omit<UpsertUser, 'id'>): Promise<User> {
    const id = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const newUser: User = {
      ...user,
      id,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as User;
    this.users.set(id, newUser);
    return newUser;
  }

  // Placeholder implementations for all other interface methods
  // These would throw errors indicating they're not implemented
  // In a real implementation, you would implement all of these methods
  
  async getAllUsers(): Promise<User[]> {
    return Array.from(this.users.values());
  }

  async updateUserTokens(userId: string, tokens: number): Promise<User> {
    const user = this.users.get(userId);
    if (!user) throw new Error('User not found');
    user.tokens = tokens;
    user.updatedAt = new Date();
    this.users.set(userId, user);
    return user;
  }

  async addTokensToUser(userId: string, tokensToAdd: number): Promise<User> {
    const user = this.users.get(userId);
    if (!user) throw new Error('User not found');
    user.tokens = (user.tokens || 0) + tokensToAdd;
    user.updatedAt = new Date();
    this.users.set(userId, user);
    return user;
  }

  // Note: The remaining methods would follow a similar pattern
  // For brevity, I'm adding placeholder implementations that throw "not implemented" errors
  // In a production environment, all methods would be fully implemented

  async updateUserAiClubStatus(userId: string, verified: boolean): Promise<User> {
    throw new Error('Method not implemented in MemStorage');
  }

  async updateUserStripeInfo(userId: string, customerId: string, subscriptionId?: string): Promise<User> {
    throw new Error('Method not implemented in MemStorage');
  }

  async updateUserEmail(userId: string, email: string): Promise<User> {
    throw new Error('Method not implemented in MemStorage');
  }

  async updateUserProfile(userId: string, profileData: Partial<User>): Promise<User> {
    throw new Error('Method not implemented in MemStorage');
  }

  async deleteUser(userId: string): Promise<void> {
    this.users.delete(userId);
  }

  async getUserSettings(userId: string): Promise<{ emailNotifications: boolean; email: string; firstName: string; lastName: string; } | null> {
    throw new Error('Method not implemented in MemStorage');
  }

  async updateUserNotificationPreferences(userId: string, emailNotifications: boolean): Promise<User> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getMonthlyUsageStats(userId: string): Promise<any> {
    throw new Error('Method not implemented in MemStorage');
  }

  // Analysis operations placeholder
  async createAnalysisFromN8N(userId: string, n8nId: string, asin: string, marketplace: string, productInfo?: any): Promise<Analysis> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getAnalysis(id: number): Promise<Analysis | undefined> {
    return this.analyses.get(id);
  }

  async getAnalysisById(id: number): Promise<Analysis | undefined> {
    return this.analyses.get(id);
  }

  async getAnalysesByUser(userId: string): Promise<Analysis[]> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getAnalysisByN8NId(n8nId: string): Promise<Analysis | undefined> {
    throw new Error('Method not implemented in MemStorage');
  }

  async updateAnalysisWithN8NData(n8nId: string, status: string, results?: any, errorMessage?: string): Promise<Analysis> {
    throw new Error('Method not implemented in MemStorage');
  }

  async deleteAnalysis(id: number): Promise<void> {
    this.analyses.delete(id);
  }

  async createAnalysis(analysis: InsertAnalysis): Promise<Analysis> {
    throw new Error('Method not implemented in MemStorage');
  }

  async updateAnalysisStatus(id: number, status: string, results?: any, errorMessage?: string): Promise<Analysis> {
    throw new Error('Method not implemented in MemStorage');
  }

  async updateAnalysisWebhookId(id: number, webhookId: string): Promise<Analysis> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getAnalysisByWebhookId(webhookId: string): Promise<Analysis | undefined> {
    throw new Error('Method not implemented in MemStorage');
  }

  async updateAnalysisWithN8NId(id: number, status: string, results?: any, n8nId?: string): Promise<Analysis> {
    throw new Error('Method not implemented in MemStorage');
  }

  async updateAnalysis(id: number, updateData: Partial<Analysis>): Promise<Analysis> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getTimedOutAnalyses(timeoutMinutes: number, internationalTimeoutMinutes: number): Promise<Analysis[]> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getProcessingAnalyses(): Promise<Analysis[]> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getPendingAnalyses(): Promise<Analysis[]> {
    throw new Error('Method not implemented in MemStorage');
  }

  async generateShareUrl(analysisId: number, userId: string): Promise<string> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getSharedAnalysis(shareId: string): Promise<Analysis | undefined> {
    throw new Error('Method not implemented in MemStorage');
  }

  async updateAnalysisResults(analysisId: string, updateData: { status: string; results: any }): Promise<Analysis> {
    throw new Error('Method not implemented in MemStorage');
  }

  // Placeholder for remaining methods - in production, all would be implemented
  async storeAnalysisTypeData(data: InsertAnalysisTypeData): Promise<AnalysisTypeData> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getAnalysisTypeData(analysisId: string): Promise<AnalysisTypeData[]> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getAnalysisTypeDataByType(analysisId: string, analysisType: string): Promise<AnalysisTypeData | undefined> {
    throw new Error('Method not implemented in MemStorage');
  }

  async createTokenPurchase(purchase: InsertTokenPurchase): Promise<TokenPurchase> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getTokenPurchasesByUser(userId: string): Promise<TokenPurchase[]> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getTokenPurchaseByPaymentIntent(paymentIntentId: string): Promise<TokenPurchase | undefined> {
    throw new Error('Method not implemented in MemStorage');
  }

  async updateTokenPurchaseStatus(id: number, status: string): Promise<TokenPurchase> {
    throw new Error('Method not implemented in MemStorage');
  }

  async updateTokenPurchasePaymentIntent(id: number, paymentIntentId: string): Promise<TokenPurchase> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getPendingTokenPurchases(daysBack: number): Promise<TokenPurchase[]> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getProcessedWebhookEvent(eventId: string): Promise<{ eventId: string; eventType: string; processedAt: Date } | undefined> {
    return this.processedWebhookEvents.get(eventId);
  }

  async recordProcessedWebhookEvent(eventId: string, eventType: string): Promise<void> {
    this.processedWebhookEvents.set(eventId, { eventId, eventType, processedAt: new Date() });
  }

  async createFeedbackMessage(message: InsertFeedbackMessage): Promise<FeedbackMessage> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getAllFeedbackMessages(): Promise<FeedbackMessage[]> {
    return Array.from(this.feedbackMessages.values());
  }

  async updateFeedbackMessage(id: number, adminResponse: string | null, status: string): Promise<FeedbackMessage> {
    throw new Error('Method not implemented in MemStorage');
  }

  async deleteFeedbackMessage(id: number): Promise<void> {
    this.feedbackMessages.delete(id);
  }

  async createEmailVerification(verification: InsertEmailVerification): Promise<EmailVerification> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getEmailVerification(email: string, code: string): Promise<EmailVerification | undefined> {
    throw new Error('Method not implemented in MemStorage');
  }

  async markEmailVerified(id: number): Promise<EmailVerification> {
    throw new Error('Method not implemented in MemStorage');
  }

  async createErrorReport(report: InsertErrorReport): Promise<ErrorReport> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getAllErrorReports(): Promise<ErrorReport[]> {
    return Array.from(this.errorReports.values());
  }

  async updateErrorReport(id: number, status: string, adminResponse?: string, adminUserId?: string): Promise<ErrorReport> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getErrorReportsByStatus(status: string): Promise<ErrorReport[]> {
    throw new Error('Method not implemented in MemStorage');
  }

  async deleteErrorReport(id: number): Promise<void> {
    this.errorReports.delete(id);
  }

  async logStripeError(error: InsertStripeError): Promise<StripeError> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getStripeErrors(filters?: any): Promise<StripeError[]> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getStripeErrorById(id: number): Promise<StripeError | undefined> {
    throw new Error('Method not implemented in MemStorage');
  }

  async resolveStripeError(id: number, resolvedBy: string, notes: string): Promise<StripeError> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getUnresolvedStripeErrors(): Promise<StripeError[]> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getStripeErrorsByPaymentIntent(paymentIntentId: string): Promise<StripeError[]> {
    throw new Error('Method not implemented in MemStorage');
  }

  async updateUserAdminStatus(userId: string, isAdmin: boolean): Promise<User> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getAnalyticsData(): Promise<any> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getCostAnalytics(): Promise<any> {
    throw new Error('Method not implemented in MemStorage');
  }

  async createDesignBrief(brief: InsertDesignBrief): Promise<DesignBrief> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getDesignBrief(id: number): Promise<DesignBrief | undefined> {
    return this.designBriefs.get(id);
  }

  async getDesignBriefByShareId(shareId: string): Promise<DesignBrief | undefined> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getDesignBriefsByUser(userId: string): Promise<DesignBrief[]> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getAllDesignBriefs(): Promise<DesignBrief[]> {
    return Array.from(this.designBriefs.values());
  }

  async updateDesignBrief(id: number, updates: Partial<InsertDesignBrief>): Promise<DesignBrief> {
    throw new Error('Method not implemented in MemStorage');
  }

  async deleteDesignBrief(id: number): Promise<void> {
    this.designBriefs.delete(id);
  }

  async getRecentDesignBriefWorkflows(limit: number): Promise<any[]> {
    throw new Error('Method not implemented in MemStorage');
  }

  async shareDesignBrief(id: number, shareId: string): Promise<DesignBrief> {
    throw new Error('Method not implemented in MemStorage');
  }

  async createBriefElement(element: InsertBriefElement): Promise<BriefElement> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getBriefElements(briefId: number): Promise<BriefElement[]> {
    throw new Error('Method not implemented in MemStorage');
  }

  async updateBriefElement(id: number, updates: Partial<InsertBriefElement>): Promise<BriefElement> {
    throw new Error('Method not implemented in MemStorage');
  }

  async deleteBriefElement(id: number): Promise<void> {
    this.briefElements.delete(id);
  }

  async updateBriefElementByBriefId(briefId: number, elementId: number, updates: Partial<InsertBriefElement>): Promise<BriefElement> {
    throw new Error('Method not implemented in MemStorage');
  }

  async updateContentPlan(briefId: number, updates: any): Promise<ContentPlanAssistantRequest> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getBriefContext(briefId: number): Promise<any> {
    throw new Error('Method not implemented in MemStorage');
  }

  async addImageToElement(elementId: number, imageUrl: string, imageId?: string, modelUsed?: string): Promise<BriefElement> {
    throw new Error('Method not implemented in MemStorage');
  }

  async removeImageFromElement(elementId: number, imageUrl: string): Promise<BriefElement> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getElementImages(elementId: number): Promise<{ images: string[]; imageData: any[] }> {
    throw new Error('Method not implemented in MemStorage');
  }

  async bulkUpdateElementImages(elementId: number, images: string[], imageData: any[]): Promise<BriefElement> {
    throw new Error('Method not implemented in MemStorage');
  }

  async validateElementImageIntegrity(elementId: number): Promise<{ valid: boolean; issues: string[] }> {
    throw new Error('Method not implemented in MemStorage');
  }

  async syncElementImageState(elementId: number): Promise<BriefElement> {
    throw new Error('Method not implemented in MemStorage');
  }

  async createBriefFeedback(feedback: InsertBriefFeedback): Promise<BriefFeedback> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getBriefFeedback(briefId: number): Promise<BriefFeedback[]> {
    throw new Error('Method not implemented in MemStorage');
  }

  async updateBriefFeedback(id: number, updates: Partial<InsertBriefFeedback>): Promise<BriefFeedback> {
    throw new Error('Method not implemented in MemStorage');
  }

  async deleteBriefFeedback(id: number): Promise<void> {
    this.briefFeedback.delete(id);
  }

  async createContentPlanAssistantRequest(request: InsertContentPlanAssistantRequest): Promise<ContentPlanAssistantRequest> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getContentPlanAssistantRequest(id: number): Promise<ContentPlanAssistantRequest | undefined> {
    throw new Error('Method not implemented in MemStorage');
  }

  async updateContentPlanAssistantRequest(id: number, updates: Partial<InsertContentPlanAssistantRequest>): Promise<ContentPlanAssistantRequest> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getContentPlanAssistantRequestByBrief(briefId: number): Promise<ContentPlanAssistantRequest[]> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getAllImageGenerationPrompts(): Promise<ImageGenerationPrompt[]> {
    return Array.from(this.imageGenerationPrompts.values());
  }

  async getImageGenerationPrompt(id: string): Promise<ImageGenerationPrompt | undefined> {
    return this.imageGenerationPrompts.get(id);
  }

  async createImageGenerationPrompt(prompt: InsertImageGenerationPrompt): Promise<ImageGenerationPrompt> {
    throw new Error('Method not implemented in MemStorage');
  }

  async updateImageGenerationPrompt(id: string, updates: Partial<InsertImageGenerationPrompt>): Promise<ImageGenerationPrompt> {
    throw new Error('Method not implemented in MemStorage');
  }

  async deleteImageGenerationPrompt(id: string): Promise<void> {
    this.imageGenerationPrompts.delete(id);
  }

  async getImageGenerationPromptsByType(promptType: string): Promise<ImageGenerationPrompt[]> {
    throw new Error('Method not implemented in MemStorage');
  }

  async createImageOptimization(optimization: InsertImageOptimization): Promise<ImageOptimization> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getImageOptimization(id: number): Promise<ImageOptimization | undefined> {
    return this.imageOptimizations.get(id);
  }

  async getUserImageOptimizations(userId: string): Promise<ImageOptimization[]> {
    throw new Error('Method not implemented in MemStorage');
  }

  async updateImageOptimization(id: number, updates: Partial<InsertImageOptimization>): Promise<ImageOptimization> {
    throw new Error('Method not implemented in MemStorage');
  }

  async deleteImageOptimization(id: number): Promise<void> {
    this.imageOptimizations.delete(id);
  }

  async createOptimizationIteration(iteration: InsertOptimizationIteration): Promise<OptimizationIteration> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getOptimizationIterations(optimizationId: number): Promise<OptimizationIteration[]> {
    throw new Error('Method not implemented in MemStorage');
  }

  async updateOptimizationIteration(id: number, updates: Partial<InsertOptimizationIteration>): Promise<OptimizationIteration> {
    throw new Error('Method not implemented in MemStorage');
  }

  async markIterationAsSelected(optimizationId: number, iterationId: number): Promise<void> {
    throw new Error('Method not implemented in MemStorage');
  }

  async createImageBillingTransaction(transaction: InsertImageBillingTransaction): Promise<ImageBillingTransaction> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getImageBillingTransactions(briefId: number): Promise<ImageBillingTransaction[]> {
    throw new Error('Method not implemented in MemStorage');
  }

  async updateBriefImageCount(briefId: number, incrementBy: number): Promise<DesignBrief> {
    throw new Error('Method not implemented in MemStorage');
  }

  async incrementRetryCount(analysisId: number): Promise<void> {
    throw new Error('Method not implemented in MemStorage');
  }

  async resetAnalysisRetryCount(analysisId: number): Promise<void> {
    throw new Error('Method not implemented in MemStorage');
  }

  async resetAnalysisProcessingTime(analysisId: number): Promise<void> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getSystemSetting(key: string): Promise<string | undefined> {
    return this.systemSettings.get(key);
  }

  async updateSystemSetting(key: string, value: string, updatedBy: string): Promise<void> {
    this.systemSettings.set(key, value);
  }

  async isAnalysisSystemEnabled(): Promise<boolean> {
    const setting = this.systemSettings.get('analysis_system_enabled');
    return setting === 'true';
  }

  async recordUserActivity(activity: InsertUserActivity): Promise<void> {
    const id = this.nextUserActivityId++;
    const userActivity: UserActivity = {
      ...activity,
      id,
      createdAt: new Date(),
    } as UserActivity;
    this.userActivities.set(id, userActivity);
  }

  async getUserActivities(userId: string): Promise<UserActivity[]> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getUserActivitiesWithDeleted(userId: string): Promise<UserActivity[]> {
    throw new Error('Method not implemented in MemStorage');
  }

  async createFeatureRequest(request: InsertFeatureRequest & { userId: string }): Promise<FeatureRequest> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getFeatureRequest(id: number): Promise<FeatureRequest | undefined> {
    return this.featureRequests.get(id);
  }

  async getFeatureRequestsByUser(userId: string): Promise<FeatureRequest[]> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getAllFeatureRequests(): Promise<FeatureRequest[]> {
    return Array.from(this.featureRequests.values());
  }

  async updateFeatureRequestStatus(id: number, status: string, adminNotes?: string): Promise<FeatureRequest> {
    throw new Error('Method not implemented in MemStorage');
  }

  async updateFeatureRequest(id: number, updates: Partial<FeatureRequest>): Promise<FeatureRequest> {
    throw new Error('Method not implemented in MemStorage');
  }

  async deleteFeatureRequest(id: number): Promise<void> {
    this.featureRequests.delete(id);
  }

  async upvoteFeatureRequest(id: number): Promise<FeatureRequest> {
    throw new Error('Method not implemented in MemStorage');
  }

  async createConversation(userId: string, briefId?: number, analysisId?: number): Promise<ChatConversation> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getConversations(userId: string): Promise<ChatConversation[]> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getConversationMessages(conversationId: string, userId: string): Promise<ChatMessage[]> {
    throw new Error('Method not implemented in MemStorage');
  }

  async addMessage(conversationId: string, userId: string, role: string, content: string, attachments?: any[], metadata?: any): Promise<ChatMessage> {
    throw new Error('Method not implemented in MemStorage');
  }

  async updateConversationTitle(conversationId: string, title: string): Promise<ChatConversation> {
    throw new Error('Method not implemented in MemStorage');
  }

  async createChatEdit(messageId: string, editType: string, targetId: string | null, previousContent: string | null, newContent: string | null): Promise<ChatEdit> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getChatEdits(conversationId: string): Promise<ChatEdit[]> {
    throw new Error('Method not implemented in MemStorage');
  }

  async getConversation(conversationId: string, userId: string): Promise<ChatConversation | undefined> {
    throw new Error('Method not implemented in MemStorage');
  }
}

export const memStorage = new MemStorage();