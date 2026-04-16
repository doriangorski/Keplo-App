import { useQuery } from "@tanstack/react-query";
import { getQueryFn } from "@/lib/queryClient";
import type { User } from "@shared/schema";

export function useAuth() {
  const { data: user, isLoading, error } = useQuery<User | null>({
    queryKey: ["/api/auth/user"],
    queryFn: async () => {
      try {
        const response = await fetch("/api/auth/user", {
          credentials: "include",
        });
        
        if (response.status === 429) {
          // Rate limited - use cached data or wait
          console.log("Authentication rate limited - using cached data");
          throw new Error("RATE_LIMITED");
        }
        
        if (response.status === 401) {
          return null;
        }
        
        if (!response.ok) {
          throw new Error(`Auth request failed: ${response.status}`);
        }
        
        return response.json();
      } catch (error) {
        if (error instanceof Error && error.message === "RATE_LIMITED") {
          // For rate limiting, don't throw - just return cached data
          return undefined;
        }
        throw error;
      }
    },
    retry: (failureCount, error) => {
      // Don't retry rate limited requests
      if (error instanceof Error && error.message === "RATE_LIMITED") {
        return false;
      }
      return failureCount < 2;
    },
    staleTime: 5 * 60 * 1000, // Cache auth state for 5 minutes (allow token updates)
    gcTime: 30 * 60 * 1000, // Keep in cache for 30 minutes
    refetchOnWindowFocus: false, // Don't check on every focus
    refetchOnMount: false, // Don't check on every mount
    refetchOnReconnect: false, // Disable reconnect checks
    refetchInterval: false, // Disable automatic polling
    networkMode: 'online', // Only fetch when online
    enabled: true, // Always enabled but cached heavily
  });

  return {
    user,
    isLoading,
    isAuthenticated: !!user,
  };
}
