/**
 * WebSocket Service for Real-time Analysis Updates
 * Provides broadcasting functionality for analysis status changes
 */

import type { Server } from "http";

interface AnalysisUpdate {
  type: 'analysis_update';
  analysisId: number;
  status: string;
  asin?: string;
  marketplace?: string;
  results?: any;
  errorMessage?: string;
  timestamp: string;
}

interface ImageGenerationUpdate {
  type: 'image_generation_update';
  briefId: number;
  elementId: number;
  imageUrl?: string;
  status: 'completed' | 'failed';
  timestamp: string;
}

interface RevisionUpdate {
  type: 'revision_update';
  briefId: number;
  revisionId?: number;
  status: 'processing' | 'completed' | 'failed';
  message?: string;
  timestamp: string;
}

interface ManualAsinUpdate {
  type: 'MANUAL_ASIN_COMPLETED';
  analysisId: number;
  webhookId: string;
  products: any[];
  timestamp: string;
}

interface VideoStoryboardUpdate {
  type: 'video_storyboard_update';
  storyboardId: number;
  analysisId: number;
  status: 'generating' | 'completed' | 'failed' | 'video_generating' | 'video_completed' | 'video_failed';
  scenes?: any[];
  videoUrl?: string;
  errorMessage?: string;
  timestamp: string;
}

interface CreativeDirectionUpdate {
  type: 'creative_direction_update';
  briefId: number;
  elementId: number;
  elementType: string;
  newDirection: string;
  timestamp: string;
}

interface MainImageProgressUpdate {
  type: 'main_image_progress';
  data: {
    jobId: string;
    percent: number;
    stage: string;
    jobType: 'ideas' | 'hq';
    message?: string;
  };
  timestamp: string;
}

interface MainImageIdeaReadyUpdate {
  type: 'main_image_idea_ready';
  data: {
    jobId: string;
    ideaIndex: number;
    idea: {
      id: string;
      rank: number;
      ideaName: string;
      sopRulesApplied: number[];
      conceptDescription: string;
      whyHighImpact: string;
      implementationType: string;
      difficulty: string;
      imageGenerationPrompt: string;
      previewImageUrl: string | null;
    };
  };
  timestamp: string;
}

interface MainImagePreviewReadyUpdate {
  type: 'main_image_preview_ready';
  data: {
    jobId: string;
    ideaId: string;
    previewUrl: string;
  };
  timestamp: string;
}

interface MainImageHQReadyUpdate {
  type: 'main_image_hq_ready';
  data: {
    jobId: string;
    ideaId: string;
    imageIndex: number;
    imageUrl: string;
  };
  timestamp: string;
}

interface QueuedNotification {
  elementId: number;
  message: any;
  timestamp: number;
}

export class WebSocketService {
  private static httpServer: Server | null = null;
  private static pendingNotifications = new Map<string, Map<number, QueuedNotification[]>>();
  private static readonly MAX_QUEUE_AGE_MS = 5 * 60 * 1000;
  private static readonly MAX_QUEUE_SIZE = 50;

  static initialize(server: Server) {
    this.httpServer = server;
    console.log('📡 WebSocket service initialized');
  }

  static isUserConnected(userId: string): boolean {
    if (!this.httpServer || !(this.httpServer as any).isUserConnected) {
      return false;
    }
    return (this.httpServer as any).isUserConnected(userId);
  }

  static queueNotificationForUser(userId: string, elementId: number, message: any) {
    if (!this.pendingNotifications.has(userId)) {
      this.pendingNotifications.set(userId, new Map());
    }
    const userQueue = this.pendingNotifications.get(userId)!;
    if (!userQueue.has(elementId)) {
      userQueue.set(elementId, []);
    }
    const queue = userQueue.get(elementId)!;
    queue.push({ elementId, message, timestamp: Date.now() });
    if (queue.length > this.MAX_QUEUE_SIZE) {
      queue.shift();
    }
    console.log(`📬 Queued notification for user ${userId}, element ${elementId} (${queue.length} pending)`);
  }

  static getAndClearPendingNotifications(userId: string, elementId: number): QueuedNotification[] {
    const userQueue = this.pendingNotifications.get(userId);
    if (!userQueue) return [];
    const queue = userQueue.get(elementId) || [];
    userQueue.delete(elementId);
    if (userQueue.size === 0) {
      this.pendingNotifications.delete(userId);
    }
    const now = Date.now();
    const valid = queue.filter(n => (now - n.timestamp) < this.MAX_QUEUE_AGE_MS);
    if (valid.length > 0) {
      console.log(`📬 Flushing ${valid.length} queued notifications for user ${userId}, element ${elementId}`);
    }
    return valid;
  }

  static broadcastAnalysisUpdate(userId: string, update: Omit<AnalysisUpdate, 'type' | 'timestamp'>) {
    if (!this.httpServer || !(this.httpServer as any).broadcastToUser) {
      console.warn('⚠️ WebSocket service not initialized');
      return;
    }

    const message: AnalysisUpdate = {
      type: 'analysis_update',
      timestamp: new Date().toISOString(),
      ...update
    };

    (this.httpServer as any).broadcastToUser(userId, message);
    console.log(`📊 Analysis update broadcasted to user ${userId}: Analysis ${update.analysisId} -> ${update.status}`);
  }

  static broadcastImageGenerationUpdate(userId: string, update: Omit<ImageGenerationUpdate, 'type' | 'timestamp'>) {
    if (!this.httpServer || !(this.httpServer as any).broadcastToUser) {
      console.warn('⚠️ WebSocket service not initialized');
      return;
    }

    const message: ImageGenerationUpdate = {
      type: 'image_generation_update',
      timestamp: new Date().toISOString(),
      ...update
    };

    (this.httpServer as any).broadcastToUser(userId, message);
    console.log(`🖼️ Image generation update broadcasted to user ${userId}: Brief ${update.briefId} Element ${update.elementId} -> ${update.status}`);
  }

  static broadcastRevisionUpdate(userId: string, update: Omit<RevisionUpdate, 'type' | 'timestamp'>) {
    if (!this.httpServer || !(this.httpServer as any).broadcastToUser) {
      console.warn('⚠️ WebSocket service not initialized');
      return;
    }

    const message: RevisionUpdate = {
      type: 'revision_update',
      timestamp: new Date().toISOString(),
      ...update
    };

    (this.httpServer as any).broadcastToUser(userId, message);
    console.log(`🔄 Revision update broadcasted to user ${userId}: Brief ${update.briefId} -> ${update.status}`);
  }

  static broadcastChatUpdate(userId: string, update: any) {
    if (!this.httpServer || !(this.httpServer as any).broadcastToUser) {
      console.warn('⚠️ WebSocket service not initialized');
      return;
    }

    const message = {
      type: 'chat_update',
      timestamp: new Date().toISOString(),
      ...update
    };

    (this.httpServer as any).broadcastToUser(userId, message);
    console.log(`💬 Chat update broadcasted to user ${userId}: Conversation ${update.conversationId} -> ${update.status || 'message'}`);
  }

  static broadcastToAll(message: any) {
    if (!this.httpServer || !(this.httpServer as any).broadcastToAll) {
      console.warn('⚠️ WebSocket service not initialized for broadcast to all');
      return;
    }

    (this.httpServer as any).broadcastToAll(message);
    console.log(`📡 Message broadcasted to all WebSocket connections`);
  }

  static broadcastToUser(userId: string, message: any) {
    if (!this.httpServer || !(this.httpServer as any).broadcastToUser) {
      console.warn('⚠️ WebSocket service not initialized');
      return;
    }

    (this.httpServer as any).broadcastToUser(userId, message);
    console.log(`📡 Message broadcasted to user ${userId}:`, message.type || 'generic');
  }

  static sendManualAsinUpdate(userId: string, update: ManualAsinUpdate) {
    if (!this.httpServer || !(this.httpServer as any).broadcastToUser) {
      console.warn('⚠️ WebSocket service not initialized');
      return;
    }

    const message = {
      type: 'MANUAL_ASIN_COMPLETED',
      data: update,
      timestamp: new Date().toISOString()
    };

    (this.httpServer as any).broadcastToUser(userId, message);
    console.log(`🎯 Manual ASIN update broadcasted to user ${userId}: Analysis ${update.analysisId} with ${update.products.length} products`);
  }

  static broadcastVideoStoryboardUpdate(userId: string, update: Omit<VideoStoryboardUpdate, 'type' | 'timestamp'>) {
    if (!this.httpServer || !(this.httpServer as any).broadcastToUser) {
      console.warn('⚠️ WebSocket service not initialized');
      return;
    }

    const message: VideoStoryboardUpdate = {
      type: 'video_storyboard_update',
      timestamp: new Date().toISOString(),
      ...update
    };

    (this.httpServer as any).broadcastToUser(userId, message);
    console.log(`🎬 Video storyboard update broadcasted to user ${userId}: Storyboard ${update.storyboardId} -> ${update.status}`);
  }

  static broadcastCreativeDirectionUpdate(userId: string, update: Omit<CreativeDirectionUpdate, 'type' | 'timestamp'>) {
    if (!this.httpServer || !(this.httpServer as any).broadcastToUser) {
      console.warn('⚠️ WebSocket service not initialized');
      return;
    }

    const message: CreativeDirectionUpdate = {
      type: 'creative_direction_update',
      timestamp: new Date().toISOString(),
      ...update
    };

    (this.httpServer as any).broadcastToUser(userId, message);
    console.log(`✨ Creative direction update broadcasted to user ${userId}: Brief ${update.briefId} Element ${update.elementId} (${update.elementType})`);
  }

  static broadcastMainImageProgress(userId: string, data: MainImageProgressUpdate['data']) {
    if (!this.httpServer || !(this.httpServer as any).broadcastToUser) {
      console.warn('⚠️ WebSocket service not initialized');
      return;
    }

    const message: MainImageProgressUpdate = {
      type: 'main_image_progress',
      timestamp: new Date().toISOString(),
      data
    };

    (this.httpServer as any).broadcastToUser(userId, message);
    console.log(`🖼️ Main image progress broadcasted to user ${userId}: Job ${data.jobId} -> ${data.percent}% (${data.stage})`);
  }

  static broadcastIdeaReady(userId: string, data: MainImageIdeaReadyUpdate['data']) {
    if (!this.httpServer || !(this.httpServer as any).broadcastToUser) {
      console.warn('⚠️ WebSocket service not initialized');
      return;
    }

    const message: MainImageIdeaReadyUpdate = {
      type: 'main_image_idea_ready',
      timestamp: new Date().toISOString(),
      data
    };

    (this.httpServer as any).broadcastToUser(userId, message);
    console.log(`💡 Main image idea ready broadcasted to user ${userId}: Job ${data.jobId} idea #${data.ideaIndex}`);
  }

  static broadcastPreviewReady(userId: string, data: MainImagePreviewReadyUpdate['data']) {
    if (!this.httpServer || !(this.httpServer as any).broadcastToUser) {
      console.warn('⚠️ WebSocket service not initialized');
      return;
    }

    const message: MainImagePreviewReadyUpdate = {
      type: 'main_image_preview_ready',
      timestamp: new Date().toISOString(),
      data
    };

    (this.httpServer as any).broadcastToUser(userId, message);
    console.log(`🔍 Main image preview ready broadcasted to user ${userId}: Job ${data.jobId} idea ${data.ideaId}`);
  }

  static broadcastHQImageReady(userId: string, data: MainImageHQReadyUpdate['data']) {
    if (!this.httpServer || !(this.httpServer as any).broadcastToUser) {
      console.warn('⚠️ WebSocket service not initialized');
      return;
    }

    const message: MainImageHQReadyUpdate = {
      type: 'main_image_hq_ready',
      timestamp: new Date().toISOString(),
      data
    };

    (this.httpServer as any).broadcastToUser(userId, message);
    console.log(`✨ Main image HQ ready broadcasted to user ${userId}: Job ${data.jobId} image #${data.imageIndex}`);
  }

  /**
   * Broadcast to an element channel - used for Wild Card image generation updates
   * This broadcasts to all connected clients since we may not have userId context in webhook handlers
   * The frontend filters messages by elementId
   */
  static broadcastToElementChannel(elementId: number, message: any, targetUserId?: string) {
    const fullMessage = {
      ...message,
      elementId,
      timestamp: new Date().toISOString()
    };

    if (!this.httpServer || !(this.httpServer as any).broadcastToAll) {
      console.warn('⚠️ WebSocket service not initialized for element channel broadcast — queuing notification');
      if (targetUserId && (message.type === 'image_received' || message.type === 'batch_complete')) {
        this.queueNotificationForUser(targetUserId, elementId, fullMessage);
      }
      return;
    }

    (this.httpServer as any).broadcastToAll(fullMessage);
    console.log(`📡 Element channel broadcast for element ${elementId}: ${message.type || 'update'}`);

    if (targetUserId && (message.type === 'image_received' || message.type === 'batch_complete')) {
      if (!this.isUserConnected(targetUserId)) {
        this.queueNotificationForUser(targetUserId, elementId, fullMessage);
      }
    }
  }

  static isInitialized(): boolean {
    return this.httpServer !== null && !!(this.httpServer as any).broadcastToUser;
  }
}