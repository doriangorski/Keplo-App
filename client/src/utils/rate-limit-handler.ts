// Rate Limit Handler with Exponential Backoff
import { toast } from '@/hooks/use-toast';
import { chatQueue, apiRequestQueue } from './request-queue';

interface RequestConfig {
  url: string;
  options?: RequestInit;
  maxRetries?: number;
  initialDelay?: number;
  maxDelay?: number;
}

interface PendingRequest {
  resolve: (value: Response) => void;
  reject: (error: any) => void;
  config: RequestConfig;
  retryCount: number;
}

class RateLimitHandler {
  private queue: PendingRequest[] = [];
  private isProcessing = false;
  private requestCache = new Map<string, { data: any; timestamp: number }>();
  private cacheTimeout = 60000; // 1 minute cache for GET requests
  private rateLimitResetTime: number | null = null;
  private consecutiveRateLimits = 0;

  // Request deduplication map
  private inFlightRequests = new Map<string, Promise<Response>>();

  // Circuit breaker state
  private circuitBreakerOpen = false;
  private circuitBreakerResetTime: number | null = null;

  // Helper to detect if this is a chat endpoint
  private isChatEndpoint(url: string): boolean {
    return url.includes('/chat/conversations/') && url.includes('/messages');
  }

  async fetch(url: string, options?: RequestInit, config?: Partial<RequestConfig>): Promise<Response> {
    const requestKey = this.getRequestKey(url, options);
    const isChatRequest = this.isChatEndpoint(url);
    
    // Circuit breaker check
    if (this.circuitBreakerOpen && this.circuitBreakerResetTime) {
      if (Date.now() < this.circuitBreakerResetTime) {
        const waitTime = Math.ceil((this.circuitBreakerResetTime - Date.now()) / 1000);
        throw new Error(`Service temporarily unavailable. Please wait ${waitTime} seconds.`);
      } else {
        // Reset circuit breaker
        this.circuitBreakerOpen = false;
        this.circuitBreakerResetTime = null;
        this.consecutiveRateLimits = 0;
      }
    }

    // Check for cached GET requests
    if (options?.method === 'GET' || !options?.method) {
      const cached = this.requestCache.get(requestKey);
      if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
        console.log(`📦 Returning cached response for ${url}`);
        return new Response(JSON.stringify(cached.data), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }

    // Check for in-flight requests (deduplication) - only for GET requests
    // POST/PUT/PATCH requests with different bodies should not be deduplicated
    if (options?.method === 'GET' || !options?.method) {
      const inFlight = this.inFlightRequests.get(requestKey);
      if (inFlight) {
        console.log(`🔄 Deduplicating request for ${url}`);
        return inFlight;
      }
    }

    // Create request promise with retry logic
    // Chat requests get special handling with longer delays
    const requestPromise = this.executeWithRetry({
      url,
      options,
      maxRetries: config?.maxRetries ?? 3,
      initialDelay: isChatRequest ? 3000 : (config?.initialDelay ?? 1000),
      maxDelay: isChatRequest ? 60000 : (config?.maxDelay ?? 30000),
    });

    // Store in-flight request only for GET requests to prevent deduplication of POST/PUT/PATCH
    if (options?.method === 'GET' || !options?.method) {
      this.inFlightRequests.set(requestKey, requestPromise);
    }

    // Clean up after completion (only for GET requests since we only store those)
    if (options?.method === 'GET' || !options?.method) {
      requestPromise.finally(() => {
        this.inFlightRequests.delete(requestKey);
      });
    }

    return requestPromise;
  }

  private async executeWithRetry(config: RequestConfig): Promise<Response> {
    let retryCount = 0;
    const maxRetries = config.maxRetries ?? 3;
    const isChatRequest = this.isChatEndpoint(config.url);

    while (retryCount <= maxRetries) {
      try {
        const response = await fetch(config.url, config.options);

        // Handle rate limiting (429)
        if (response.status === 429) {
          this.consecutiveRateLimits++;
          
          // Open circuit breaker after 50 consecutive rate limits (much higher threshold)
          if (this.consecutiveRateLimits >= 50) {
            this.openCircuitBreaker();
            throw new Error('Too many rate limit errors. Service temporarily disabled.');
          }

          // Get retry-after header if available
          const retryAfter = response.headers.get('Retry-After');
          let delay = this.calculateDelay(retryCount, config.initialDelay ?? 1000, config.maxDelay ?? 30000, isChatRequest);
          
          if (retryAfter) {
            // If retry-after is a number (seconds), use it
            const retryAfterSeconds = parseInt(retryAfter, 10);
            if (!isNaN(retryAfterSeconds)) {
              delay = retryAfterSeconds * 1000;
            }
          }

          if (retryCount >= maxRetries) {
            // Show user-friendly error on final retry
            this.showRateLimitError(delay);
            throw new Error('Rate limit exceeded. Please try again later.');
          }

          console.log(`⏳ Rate limited. Retrying in ${delay}ms (attempt ${retryCount + 1}/${maxRetries})`);
          
          // Show toast only for longer delays
          if (delay > 2000 && retryCount > 0) {
            toast({
              title: '⏳ Rate Limited',
              description: `Too many requests. Retrying in ${Math.ceil(delay / 1000)} seconds...`,
            });
          }

          await this.sleep(delay);
          retryCount++;
          continue;
        }

        // Reset consecutive rate limits on successful response
        if (response.ok) {
          this.consecutiveRateLimits = 0;
          
          // Cache GET requests
          if (config.options?.method === 'GET' || !config.options?.method) {
            try {
              const data = await response.clone().json();
              const requestKey = this.getRequestKey(config.url, config.options);
              this.requestCache.set(requestKey, { data, timestamp: Date.now() });
            } catch {
              // Ignore cache errors for non-JSON responses
            }
          }
        }

        return response;
      } catch (error: any) {
        // Network errors or other failures
        if (retryCount >= maxRetries) {
          throw error;
        }

        const delay = this.calculateDelay(retryCount, config.initialDelay ?? 1000, config.maxDelay ?? 30000, isChatRequest);
        console.log(`🔄 Request failed. Retrying in ${delay}ms (attempt ${retryCount + 1}/${maxRetries})`);
        await this.sleep(delay);
        retryCount++;
      }
    }

    throw new Error('Max retries exceeded');
  }

  private calculateDelay(retryCount: number, initialDelay: number, maxDelay: number, isChatEndpoint: boolean = false): number {
    // For chat endpoints, use a more aggressive backoff: 3s, 6s, 12s, 24s
    if (isChatEndpoint) {
      const chatDelays = [3000, 6000, 12000, 24000];
      const baseDelay = chatDelays[Math.min(retryCount, chatDelays.length - 1)];
      const jitter = Math.random() * 0.2 * baseDelay; // 20% jitter for chat
      return Math.floor(baseDelay + jitter);
    }
    
    // Standard exponential backoff with jitter for other endpoints
    const exponentialDelay = Math.min(initialDelay * Math.pow(2, retryCount), maxDelay);
    const jitter = Math.random() * 0.3 * exponentialDelay; // 30% jitter
    return Math.floor(exponentialDelay + jitter);
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private getRequestKey(url: string, options?: RequestInit): string {
    const method = options?.method || 'GET';
    const headers = options?.headers as Record<string, string> | undefined;
    const viewingAs = headers?.['X-Viewing-As'] || '';
    return `${method}:${url}:${viewingAs}`;
  }

  private showRateLimitError(retryDelay: number): void {
    const waitTime = Math.ceil(retryDelay / 1000);
    toast({
      title: '⚠️ Too Many Requests',
      description: `The server is rate limiting requests. Please wait ${waitTime} seconds before trying again.`,
      variant: 'destructive',
      duration: 5000,
    });
  }

  private openCircuitBreaker(): void {
    this.circuitBreakerOpen = true;
    this.circuitBreakerResetTime = Date.now() + 10000; // 10 seconds cooldown (reduced from 60)
    
    toast({
      title: '🔌 Service Temporarily Disabled',
      description: 'Too many rate limit errors detected. Service will resume in 10 seconds.',
      variant: 'destructive',
      duration: 10000,
    });
  }

  // Clear cache for specific URL pattern
  clearCache(urlPattern?: string): void {
    if (urlPattern) {
      const keysToDelete: string[] = [];
      for (const key of this.requestCache.keys()) {
        if (key.includes(urlPattern)) {
          keysToDelete.push(key);
        }
      }
      keysToDelete.forEach(key => this.requestCache.delete(key));
    } else {
      this.requestCache.clear();
    }
  }

  // Get cache statistics
  getCacheStats(): { size: number; entries: string[] } {
    return {
      size: this.requestCache.size,
      entries: Array.from(this.requestCache.keys()),
    };
  }
}

// Export singleton instance
export const rateLimitHandler = new RateLimitHandler();

// Export convenience fetch wrapper
export const fetchWithRateLimit = (url: string, options?: RequestInit, config?: Partial<RequestConfig>) => {
  return rateLimitHandler.fetch(url, options, config);
};