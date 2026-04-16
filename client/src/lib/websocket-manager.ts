/**
 * Singleton WebSocket Manager
 * This ensures only one WebSocket connection is created per user session
 * and manages subscriptions from multiple components
 */

import type { User } from '@shared/schema';

interface AnalysisUpdate {
  type: 'analysis_update';
  analysisId: number;
  status: string;
  asin?: string;
  marketplace?: string;
  results?: any;
  errorMessage?: string;
  message?: string;
  retryCount?: number;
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
  updatedElements?: Array<{ id: number; newDirection: string }>;
  error?: string;
}

interface CreativeDirectionUpdate {
  type: 'creative_direction_update';
  briefId: number;
  elementId: number;
  newDirection: string;
  elementType?: string;
  target?: string;
  timestamp: string;
}

interface CompetitorSearchUpdate {
  type: 'competitor_search_completed';
  analysisId: number;
  keyword: string;
  results: any[];
  competitorCount: number;
  message: string;
}

interface ManualAsinUpdate {
  type: 'MANUAL_ASIN_COMPLETED';
  data: {
    analysisId: number;
    webhookId: string;
    products: any[];
    totalProducts: number;
    status: string;
  };
  timestamp: string;
}

interface ChatUpdate {
  type: 'chat_update';
  conversationId: string;
  messageId?: string;
  briefId?: number;
  status: 'success' | 'error' | 'processing';
  modificationsApplied?: number;
  message?: any;
  error?: string;
  timestamp?: string;
}

interface VideoStoryboardUpdate {
  type: 'video_storyboard_update';
  storyboardId: number;
  analysisId: number;
  status: 'processing' | 'completed' | 'failed';
  storyboard?: any;
  error?: string;
  message?: string;
  timestamp?: string;
}

// Main Image Ideas Generator updates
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

// Base message with optional channel for routing
interface BaseWebSocketMessage {
  channel?: string;
}

type WebSocketMessage = (AnalysisUpdate | ImageGenerationUpdate | RevisionUpdate | CompetitorSearchUpdate | ManualAsinUpdate | ChatUpdate | VideoStoryboardUpdate | CreativeDirectionUpdate | MainImageProgressUpdate | MainImageIdeaReadyUpdate | MainImagePreviewReadyUpdate | MainImageHQReadyUpdate) & BaseWebSocketMessage;

class WebSocketManager {
  private static instance: WebSocketManager | null = null;
  private ws: WebSocket | null = null;
  private user: User | null = null;
  private messageHandlers: Map<string, (message: WebSocketMessage) => void> = new Map();
  private reconnectTimeout: NodeJS.Timeout | null = null;
  private reconnectAttempts = 0;
  private readonly maxReconnectAttempts = 10;
  private isConnected = false;
  private connectionPromise: Promise<void> | null = null;
  private isIntentionalDisconnect = false;
  private heartbeatInterval: NodeJS.Timeout | null = null;

  private constructor() {}

  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.heartbeatInterval = setInterval(() => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'ping' }));
        console.log('💓 WebSocket Manager: Heartbeat ping sent');
      }
    }, 30000); // Every 30 seconds
  }

  private stopHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  static getInstance(): WebSocketManager {
    if (!WebSocketManager.instance) {
      WebSocketManager.instance = new WebSocketManager();
    }
    return WebSocketManager.instance;
  }

  async connect(user: User): Promise<void> {
    // If already connected with same user, return existing connection
    if (this.ws?.readyState === WebSocket.OPEN && this.user?.id === user.id) {
      console.log('♻️ WebSocket: Reusing existing connection for user:', user.id);
      return;
    }

    // If different user, disconnect first
    if (this.user && this.user.id !== user.id) {
      console.log('🔄 WebSocket: User changed, disconnecting old connection');
      this.disconnect();
    }

    // Store user
    this.user = user;
    this.isIntentionalDisconnect = false;

    // If already connecting, wait for it
    if (this.connectionPromise) {
      return this.connectionPromise;
    }

    // Create new connection promise
    this.connectionPromise = this._createConnection();
    
    try {
      await this.connectionPromise;
    } finally {
      this.connectionPromise = null;
    }
  }

  private async _createConnection(): Promise<void> {
    return new Promise((resolve, reject) => {
      // Clear any existing reconnect timeout
      if (this.reconnectTimeout) {
        clearTimeout(this.reconnectTimeout);
        this.reconnectTimeout = null;
      }

      // Don't create new connection if one is already connecting or open
      if (this.ws?.readyState === WebSocket.CONNECTING || this.ws?.readyState === WebSocket.OPEN) {
        console.log('♻️ WebSocket: Connection already exists in state:', this.ws.readyState);
        resolve();
        return;
      }

      // Close any existing connection first
      if (this.ws) {
        this.ws.close();
        this.ws = null;
      }

      try {
        // Determine the WebSocket URL based on the current environment
        const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
        let wsUrl: string;
        
        // Check if we're on a Replit domain or keploscraper.com
        const hostname = window.location.hostname;
        const isReplitDomain = hostname.includes('.replit.dev') || hostname.includes('.repl.co');
        const isProductionDomain = hostname === 'keploscraper.com' || hostname === 'www.keploscraper.com';
        
        if (isProductionDomain) {
          // If on production domain, use it directly
          wsUrl = `${protocol}//${window.location.host}/ws`;
        } else if (isReplitDomain) {
          // If on Replit, use the current Replit domain
          wsUrl = `${protocol}//${window.location.host}/ws`;
        } else {
          // Fallback to current host
          wsUrl = `${protocol}//${window.location.host}/ws`;
        }

        console.log('🔌 WebSocket Manager: Connecting to:', wsUrl);
        console.log('📍 Current hostname:', hostname);
        console.log('🏢 Is Replit domain:', isReplitDomain);
        console.log('🌐 Is production domain:', isProductionDomain);
        
        this.ws = new WebSocket(wsUrl);

        // Set connection timeout
        const connectionTimeout = setTimeout(() => {
          if (this.ws?.readyState === WebSocket.CONNECTING) {
            console.warn('⏱️ WebSocket Manager: Connection timeout');
            this.ws?.close();
            reject(new Error('Connection timeout'));
          }
        }, 10000); // 10 second timeout

        this.ws.onopen = () => {
          clearTimeout(connectionTimeout);
          console.log('✅ WebSocket Manager: Connected');
          this.isConnected = true;
          
          // Start heartbeat to keep connection alive
          this.startHeartbeat();

          // Send authentication after connection
          if (this.ws && this.user?.id) {
            console.log('🔐 WebSocket Manager: Sending authentication for user:', this.user.id);
            this.ws.send(JSON.stringify({
              type: 'auth',
              userId: this.user.id
            }));
          }
          
          // Broadcast reconnection event if this was a reconnection
          if (this.reconnectAttempts > 0) {
            console.log('🔄 WebSocket Manager: Reconnected - notifying components to refresh');
            this.messageHandlers.forEach((handler) => {
              try {
                handler({ type: 'websocket_reconnected', timestamp: new Date().toISOString() } as any);
              } catch (handlerError) {
                console.error('Error in reconnection handler:', handlerError);
              }
            });
          }
          
          this.reconnectAttempts = 0; // Reset reconnection attempts on successful connection
          
          resolve();
        };

        this.ws.onmessage = (event) => {
          try {
            const message: any = JSON.parse(event.data);

            // Handle authentication messages first
            if (message.type === 'auth_success') {
              console.log('📨 WebSocket Manager: auth_success');
              // Authentication successful, connection is ready
              return;
            } else if (message.type === 'auth_failed') {
              console.error('❌ WebSocket Manager: Authentication failed:', {
                reason: message.reason,
                message: message.message
              });
              
              // If auth fails, disconnect and show error
              if (this.ws) {
                this.ws.close();
                this.ws = null;
              }
              
              // Show user-friendly error message
              if (message.reason === 'no_session' || message.reason === 'not_authenticated') {
                console.error('🔐 Session expired. Please log in again.');
              } else if (message.reason === 'user_mismatch') {
                console.error('🔐 User ID mismatch. Please refresh the page.');
              } else {
                console.error('🔐 Authentication error. Please try refreshing the page.');
              }
              return;
            }

            // Reduce logging verbosity in production
            if (process.env.NODE_ENV === 'development') {
              console.log('📨 WebSocket Manager: message:', message.type);

              // Special debug logging for MANUAL_ASIN_COMPLETED messages
              if (message.type === 'MANUAL_ASIN_COMPLETED') {
                console.log('🚨 MANUAL_ASIN_COMPLETED MESSAGE DETECTED!');
                console.log('🎯 Analysis ID:', message.data?.analysisId);
                console.log('🎯 Products count:', message.data?.products?.length);
              }
            }

            // Broadcast to all registered handlers
            this.messageHandlers.forEach((handler) => {
              try {
                handler(message as WebSocketMessage);
              } catch (handlerError) {
                console.error('Error in WebSocket message handler:', handlerError);
              }
            });
          } catch (error) {
            console.error('Failed to parse WebSocket message:', error);
          }
        };

        this.ws.onclose = (event) => {
          console.log('🔌 WebSocket Manager: Disconnected', event.code, event.reason);
          this.isConnected = false;
          this.ws = null;
          
          // Stop heartbeat on disconnect
          this.stopHeartbeat();

          // Only reconnect if user is still available and connection wasn't closed intentionally
          // Codes 1000 (normal) and 1001 (going away) should not trigger reconnect
          if (this.user && !this.isIntentionalDisconnect && event.code !== 1000 && event.code !== 1001 && event.code !== 1005) {
            // Check if we haven't exceeded max reconnection attempts
            if (this.reconnectAttempts < this.maxReconnectAttempts) {
              // Use exponential backoff with jitter
              const baseDelay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000);
              const jitter = Math.random() * 1000;
              const retryDelay = baseDelay + jitter;
              
              console.log(`🔄 WebSocket Manager: Scheduling reconnect attempt ${this.reconnectAttempts + 1}/${this.maxReconnectAttempts} in ${Math.round(retryDelay)}ms`);
              
              this.reconnectTimeout = setTimeout(() => {
                if (this.user && !this.ws && !this.isIntentionalDisconnect) {
                  this.reconnectAttempts++;
                  console.log(`🔁 WebSocket Manager: Reconnect attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts}`);
                  this.connect(this.user);
                }
              }, retryDelay);
            } else {
              console.error(`❌ WebSocket Manager: Reconnection failed after ${this.maxReconnectAttempts} attempts`);
              console.log('💡 Please refresh the page to reconnect');
            }
          }
        };

        this.ws.onerror = (error) => {
          clearTimeout(connectionTimeout);
          // Don't log generic WebSocket errors to reduce console noise
          if (process.env.NODE_ENV === 'development') {
            console.warn('⚠️ WebSocket Manager: error occurred');
          }
          this.isConnected = false;
          reject(error);
        };

      } catch (error) {
        console.error('Failed to create WebSocket connection:', error);
        reject(error);
      }
    });
  }

  disconnect(): void {
    this.isIntentionalDisconnect = true;
    
    // Stop heartbeat
    this.stopHeartbeat();
    
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }

    if (this.ws) {
      // Clean close with proper code
      this.ws.close(1000, 'Client disconnect');
      this.ws = null;
    }

    this.isConnected = false;
    this.user = null;
    this.messageHandlers.clear();
    this.reconnectAttempts = 0;
  }

  subscribe(id: string, handler: (message: WebSocketMessage) => void): () => void {
    console.log(`📝 WebSocket Manager: Subscribing handler with ID: ${id}`);
    
    // Extract channel from the ID if it contains a channel pattern
    // Pattern: componentId-channel or just channel
    const channelMatch = id.match(/^(?:component-[a-z0-9]+-)?(.*)/);
    const channel = channelMatch ? channelMatch[1] : id;
    
    // Create a wrapper handler that filters messages by channel
    const channelFilteredHandler = (message: WebSocketMessage) => {
      // If message has a channel property, only deliver to matching subscribers
      if ('channel' in message && typeof message.channel === 'string') {
        if (message.channel === channel) {
          console.log(`📬 WebSocket Manager: Delivering message to channel ${channel}`);
          handler(message);
        }
      } else {
        // No channel specified, deliver to all handlers (backward compatibility)
        handler(message);
      }
    };
    
    this.messageHandlers.set(id, channelFilteredHandler);

    // Return unsubscribe function
    return () => {
      console.log(`🗑️ WebSocket Manager: Unsubscribing handler with ID: ${id}`);
      this.messageHandlers.delete(id);
    };
  }

  getConnectionState(): { isConnected: boolean; readyState: number | undefined } {
    return {
      isConnected: this.isConnected,
      readyState: this.ws?.readyState
    };
  }

  // Clean up static instance on module unload (for hot reloading)
  static cleanup(): void {
    if (WebSocketManager.instance) {
      WebSocketManager.instance.disconnect();
      WebSocketManager.instance = null;
    }
  }
}

// Clean up on hot module reload
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    WebSocketManager.cleanup();
  });
}

export default WebSocketManager;
export type { WebSocketMessage };