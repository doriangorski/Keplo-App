// Session initialization utility for Bearer token users (e.g., Zapier users)
// This allows users authenticated via API tokens to create browser sessions

export interface SessionInitResponse {
  success: boolean;
  message: string;
  user?: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
    tokens?: number;
    isAiClubMember?: boolean;
    isZapierUser?: boolean;
  };
  sessionId?: string;
}

/**
 * Initialize a browser session using a Bearer token
 * This is useful for Zapier users who need to access the web interface
 * @param bearerToken The Bearer token to use for authentication
 * @returns SessionInitResponse with success status and user data if successful
 */
export async function initializeSessionWithToken(bearerToken: string): Promise<SessionInitResponse> {
  try {
    console.log("🔐 Initializing session with Bearer token...");
    
    const response = await fetch("/api/auth/session/init", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${bearerToken}`,
        "Content-Type": "application/json",
      },
      credentials: "include", // Important: include cookies in request
    });
    
    if (!response.ok) {
      const error = await response.json();
      console.error("❌ Session initialization failed:", error);
      return {
        success: false,
        message: error.message || "Failed to initialize session",
      };
    }
    
    const data: SessionInitResponse = await response.json();
    
    if (data.success) {
      console.log("✅ Session initialized successfully:", {
        userId: data.user?.id,
        email: data.user?.email,
        sessionId: data.sessionId,
      });
      
      // Optionally reload the page to refresh authentication state
      // window.location.reload();
    }
    
    return data;
  } catch (error) {
    console.error("❌ Session initialization error:", error);
    return {
      success: false,
      message: error instanceof Error ? error.message : "Network error during session initialization",
    };
  }
}

/**
 * Check if a Bearer token is present in URL parameters and initialize session
 * This is useful for redirects from external services like Zapier
 * @returns SessionInitResponse if token was found and session created, null otherwise
 */
export async function initializeSessionFromURLToken(): Promise<SessionInitResponse | null> {
  // Check URL parameters for token
  const urlParams = new URLSearchParams(window.location.search);
  const token = urlParams.get("token") || urlParams.get("auth_token") || urlParams.get("bearer_token");
  
  if (!token) {
    // No token in URL
    return null;
  }
  
  console.log("🔍 Found token in URL, initializing session...");
  
  // Initialize session with the token
  const result = await initializeSessionWithToken(token);
  
  // Remove token from URL for security (prevent it from being bookmarked or shared)
  if (result.success) {
    urlParams.delete("token");
    urlParams.delete("auth_token");
    urlParams.delete("bearer_token");
    
    const newUrl = urlParams.toString() 
      ? `${window.location.pathname}?${urlParams.toString()}`
      : window.location.pathname;
    
    window.history.replaceState({}, document.title, newUrl);
  }
  
  return result;
}

/**
 * Helper to check if the current user might be a Zapier user who needs session initialization
 * This checks localStorage or other indicators that suggest the user authenticated via API
 * @returns boolean indicating if session initialization might be needed
 */
export function mightNeedSessionInit(): boolean {
  // Check if there's an auth token stored locally (e.g., from previous API usage)
  const authToken = localStorage.getItem("zapier_auth_token") || localStorage.getItem("auth_token");
  
  // Check if we're coming from a Zapier redirect
  const referrer = document.referrer;
  const isFromZapier = referrer && (referrer.includes("zapier.com") || referrer.includes("n8n.io"));
  
  // Check URL for Zapier-related parameters
  const urlParams = new URLSearchParams(window.location.search);
  const hasZapierParam = urlParams.has("zapier") || urlParams.has("integration") || urlParams.has("api_user");
  
  return !!(authToken || isFromZapier || hasZapierParam);
}

/**
 * Automatically initialize session if conditions are met
 * This can be called on app startup to seamlessly handle Zapier users
 */
export async function autoInitializeSession(): Promise<void> {
  try {
    // First, try to initialize from URL token
    const urlTokenResult = await initializeSessionFromURLToken();
    if (urlTokenResult?.success) {
      console.log("✅ Auto-initialized session from URL token");
      return;
    }
    
    // Then, check if we might need session init based on other indicators
    if (mightNeedSessionInit()) {
      const authToken = localStorage.getItem("zapier_auth_token") || localStorage.getItem("auth_token");
      if (authToken) {
        console.log("🔄 Attempting auto-initialization with stored token...");
        const result = await initializeSessionWithToken(authToken);
        if (result.success) {
          console.log("✅ Auto-initialized session with stored token");
        } else {
          console.log("⚠️ Stored token may be invalid, clearing...");
          localStorage.removeItem("zapier_auth_token");
          localStorage.removeItem("auth_token");
        }
      }
    }
  } catch (error) {
    console.error("Auto-initialization error:", error);
  }
}