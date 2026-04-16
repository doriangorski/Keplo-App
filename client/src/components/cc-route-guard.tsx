import { useAuth } from "@/hooks/useAuth";
import { useLocation } from "wouter";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";

interface CCRouteGuardProps {
  children: React.ReactNode;
}

interface UserWithCC {
  ccMembershipStatus?: string | null;
}

export function CCRouteGuard({ children }: CCRouteGuardProps) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated) {
      window.location.href = `/api/login?returnTo=${encodeURIComponent(window.location.pathname)}`;
      return;
    }

    const ccUser = user as UserWithCC | null;
    const ccStatus = ccUser?.ccMembershipStatus;
    if (ccStatus !== "active") {
      setLocation("/");
    }
  }, [isLoading, isAuthenticated, user, setLocation]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-keplo-accent" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const ccUser = user as UserWithCC | null;
  const ccStatus = ccUser?.ccMembershipStatus;
  if (ccStatus !== "active") {
    return null;
  }

  return <>{children}</>;
}
