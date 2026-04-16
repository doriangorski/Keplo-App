import { QueryClient, QueryFunction } from "@tanstack/react-query";
import { fetchWithRateLimit } from '@/utils/rate-limit-handler';
import { chatQueue, apiRequestQueue } from '@/utils/request-queue';

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

// Create the query client instance
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: undefined, // Will be set below
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000, // 5 minutes instead of Infinity
      retry: 3, // Enable retries for failed requests
      retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000), // Exponential backoff
    },
    mutations: {
      retry: 1, // Allow one retry for mutations
    },
  },
});

// Helper function to get auth headers for Zapier users
function getAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};
  
  // Try to get user data from the query cache
  const userData = queryClient.getQueryData(["/api/auth/user"]) as any;
  
  if (userData?.authToken) {
    // User has an auth token (Zapier user), send it as Bearer token
    console.log('🔑 Adding auth token to request for Zapier user');
    headers['Authorization'] = `Bearer ${userData.authToken}`;
  }
  
  return headers;
}

// Helper to detect if this is a chat endpoint
function isChatEndpoint(url: string): boolean {
  return url.includes('/chat/conversations/') && url.includes('/messages');
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
  options?: { timeout?: number } // Optional timeout in milliseconds
): Promise<Response> {
  const authHeaders = getAuthHeaders();
  const isChat = isChatEndpoint(url);
  
  // Create AbortController for timeout handling
  const controller = new AbortController();
  const timeoutMs = options?.timeout || 30000; // Default to 30 seconds
  
  // Set up timeout
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, timeoutMs);
  
  // Choose appropriate queue based on request type
  const queue = isChat ? chatQueue : apiRequestQueue;
  
  // Execute the request through the appropriate queue
  const executeRequest = async () => {
    try {
      const res = await fetchWithRateLimit(url, {
        method,
        headers: {
          ...(data ? { "Content-Type": "application/json" } : {}),
          ...authHeaders, // Include auth token for Zapier users
        },
        body: data ? JSON.stringify(data) : undefined,
        credentials: "include",
        signal: controller.signal, // Add abort signal for timeout
      }, {
        maxRetries: isChat ? 4 : 3, // More retries for chat
        initialDelay: isChat ? 3000 : 1000, // Longer initial delay for chat
      });

      clearTimeout(timeoutId); // Clear timeout on successful response
      await throwIfResNotOk(res);
      return res;
    } catch (error: any) {
      clearTimeout(timeoutId); // Clear timeout on error
      
      // Check if it was an abort/timeout error
      if (error.name === 'AbortError') {
        throw new Error(`Request timeout after ${timeoutMs / 1000} seconds`);
      }
      
      // Re-throw other errors
      throw error;
    }
  };
  
  // If it's a chat request, queue it through the chat queue
  if (isChat) {
    console.log(`💬 Queueing chat request to ${url} through dedicated chat queue`);
    return queue.add(executeRequest, 10); // High priority for chat
  }
  
  // For non-chat requests, execute directly (fetchWithRateLimit already handles queueing)
  return executeRequest();
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const authHeaders = getAuthHeaders();
    const baseUrl = queryKey[0] as string;
    
    const res = await fetchWithRateLimit(baseUrl, {
      headers: authHeaders,
      credentials: "include",
    }, {
      maxRetries: 3,
      initialDelay: 1000,
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

// Set the default query function after queryClient is created
queryClient.setDefaultOptions({
  queries: {
    ...queryClient.getDefaultOptions().queries,
    queryFn: getQueryFn({ on401: "throw" }),
  },
});