// Request Queue Manager for throttling batch API calls
interface QueuedRequest {
  execute: () => Promise<any>;
  resolve: (value: any) => void;
  reject: (error: any) => void;
  priority: number;
}

class RequestQueue {
  private queue: QueuedRequest[] = [];
  private concurrentRequests = 0;
  private maxConcurrent: number;
  private requestDelay: number;
  private lastRequestTime = 0;

  constructor(maxConcurrent: number = 3, requestDelay: number = 200) {
    this.maxConcurrent = maxConcurrent;
    this.requestDelay = requestDelay; // Minimum delay between requests
  }

  async add<T>(execute: () => Promise<T>, priority: number = 0): Promise<T> {
    return new Promise((resolve, reject) => {
      this.queue.push({
        execute,
        resolve,
        reject,
        priority
      });

      // Sort queue by priority (higher priority first)
      this.queue.sort((a, b) => b.priority - a.priority);

      // Try to process requests up to maxConcurrent limit
      while (this.concurrentRequests < this.maxConcurrent && this.queue.length > 0) {
        this.process();
      }
    });
  }

  private async process() {
    // Check if we've reached the maximum concurrent requests
    if (this.concurrentRequests >= this.maxConcurrent) {
      return;
    }

    const request = this.queue.shift();
    if (!request) {
      return;
    }

    this.concurrentRequests++;

    // Enforce minimum delay between requests
    const timeSinceLastRequest = Date.now() - this.lastRequestTime;
    if (timeSinceLastRequest < this.requestDelay) {
      await this.sleep(this.requestDelay - timeSinceLastRequest);
    }

    this.lastRequestTime = Date.now();

    try {
      const result = await request.execute();
      request.resolve(result);
    } catch (error) {
      request.reject(error);
    } finally {
      this.concurrentRequests--;
      
      // Process next request if available (allows multiple concurrent workers)
      if (this.queue.length > 0 && this.concurrentRequests < this.maxConcurrent) {
        this.process();
      }
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Get current queue status
  getStatus() {
    return {
      queueLength: this.queue.length,
      activeRequests: this.concurrentRequests,
      maxConcurrent: this.maxConcurrent
    };
  }

  // Clear the queue (useful for emergency stops)
  clear() {
    const cleared = this.queue.length;
    this.queue.forEach(request => {
      request.reject(new Error('Queue cleared'));
    });
    this.queue = [];
    return cleared;
  }

  // Adjust concurrency dynamically based on rate limit feedback
  adjustConcurrency(increase: boolean) {
    if (increase && this.maxConcurrent < 5) {
      this.maxConcurrent++;
      console.log(`📈 Increased max concurrent requests to ${this.maxConcurrent}`);
    } else if (!increase && this.maxConcurrent > 1) {
      this.maxConcurrent--;
      console.log(`📉 Decreased max concurrent requests to ${this.maxConcurrent}`);
    }
  }

  // Adjust delay based on rate limit feedback
  adjustDelay(increaseDelay: boolean) {
    if (increaseDelay) {
      this.requestDelay = Math.min(this.requestDelay * 1.5, 2000);
      console.log(`⏰ Increased request delay to ${this.requestDelay}ms`);
    } else {
      this.requestDelay = Math.max(this.requestDelay * 0.8, 100);
      console.log(`⚡ Decreased request delay to ${this.requestDelay}ms`);
    }
  }
}

// Create singleton instances for different types of requests
export const imageGenerationQueue = new RequestQueue(3, 300); // Image generation (more concurrent)
export const apiRequestQueue = new RequestQueue(5, 100); // Standard API requests (faster)
export const wildcardQueue = new RequestQueue(2, 500); // Wild Card generation (relaxed)
export const chatQueue = new RequestQueue(2, 500); // Chat queue: 2 concurrent, 500ms delay (much faster)
export const n8nWebhookQueue = new RequestQueue(3, 500); // N8N webhook queue: 3 concurrent workers, 500ms delay - allows batch generation without blocking

// Export convenience function for queued requests
export async function queuedApiRequest<T>(
  execute: () => Promise<T>,
  queue: RequestQueue = apiRequestQueue,
  priority: number = 0
): Promise<T> {
  return queue.add(execute, priority);
}

// Export function to get all queue statuses
export function getQueueStatuses() {
  return {
    imageGeneration: imageGenerationQueue.getStatus(),
    apiRequests: apiRequestQueue.getStatus(),
    wildcard: wildcardQueue.getStatus(),
    chat: chatQueue.getStatus(),
    n8nWebhook: n8nWebhookQueue.getStatus()
  };
}