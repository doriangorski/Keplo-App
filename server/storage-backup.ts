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
  contentPlanAssistantRequests,
  imageGenerationPrompts,
  imageBillingTransactions,
  imageOptimizations,
  optimizationIterations,
  adminAnnouncements,
  systemSettings,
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
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, gte, lte, count, sum, sql, or, isNull, isNotNull, lt, inArray } from "drizzle-orm";

export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: Omit<UpsertUser, 'id'>): Promise<User>;
}

export class Storage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0];
  }

  async upsertUser(user: UpsertUser): Promise<User> {
    const result = await db.insert(users).values(user).onConflictDoUpdate({
      target: users.id,
      set: user
    }).returning();
    return result[0];
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
    return result[0];
  }

  async createUser(user: Omit<UpsertUser, 'id'>): Promise<User> {
    const result = await db.insert(users).values(user).returning();
    return result[0];
  }
}

export const storage = new Storage();