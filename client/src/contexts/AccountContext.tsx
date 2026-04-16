import { createContext, useContext, useState, useEffect, useMemo, ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { rateLimitHandler } from "@/utils/rate-limit-handler";

type ViewingMode = 'self' | 'team_owner';

interface TeamOwnerInfo {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
}

interface TeamOwnerData {
  tokens: number;
  isAiClubMember: boolean;
  ai_club_verified: boolean;
  monthlyCreditsAllocatedAt: string | null;
  aiClubJoinedAt: string | null;
}

interface AccountContextType {
  viewingAs: ViewingMode;
  teamOwnerInfo: TeamOwnerInfo | null;
  isTeamMember: boolean;
  setViewingAs: (mode: ViewingMode) => void;
  effectiveTokens: number | null;
  effectiveIsAiClubMember: boolean;
}

const AccountContext = createContext<AccountContextType | undefined>(undefined);

const STORAGE_KEY = 'keplo_account_view';

interface AccountProviderProps {
  children: ReactNode;
}

export function AccountProvider({ children }: AccountProviderProps) {
  const [viewingAs, setViewingAsState] = useState<ViewingMode>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === 'self' || stored === 'team_owner') {
        return stored;
      }
    }
    return 'self';
  });

  const { data: user } = useQuery<any>({
    queryKey: ["/api/auth/user"],
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });

  const isTeamMember = user?.isTeamMember === true;
  
  const teamOwnerInfo: TeamOwnerInfo | null = isTeamMember && user?.teamOwnerId ? {
    id: user.teamOwnerId,
    email: user.teamOwnerEmail || '',
    firstName: user.teamOwnerFirstName || '',
    lastName: user.teamOwnerLastName || '',
  } : null;

  const teamOwnerData: TeamOwnerData | null = isTeamMember && user?.teamOwnerData ? user.teamOwnerData : null;

  useEffect(() => {
    if (!isTeamMember) {
      setViewingAsState('self');
      localStorage.removeItem(STORAGE_KEY);
    }
  }, [isTeamMember]);

  useEffect(() => {
    if (user?.viewingAs && isTeamMember) {
      const serverPref = user.viewingAs as ViewingMode;
      if (serverPref === 'self' || serverPref === 'team_owner') {
        setViewingAsState(serverPref);
        localStorage.setItem(STORAGE_KEY, serverPref);
      }
    }
  }, [user?.viewingAs, isTeamMember]);

  const setViewingAs = async (mode: ViewingMode) => {
    console.log(`🔄 AccountContext.setViewingAs called: mode=${mode}, isTeamMember=${isTeamMember}, current=${viewingAs}`);
    if (!isTeamMember && mode === 'team_owner') {
      console.log('🔄 AccountContext: Blocked - not a team member');
      return;
    }
    
    try {
      await apiRequest('POST', '/api/user/viewing-preference', { viewingAs: mode });
      console.log(`🔄 AccountContext: viewingAs saved to database: ${mode}`);
    } catch (error) {
      console.error('Failed to save viewing preference to server:', error);
    }
    
    setViewingAsState(mode);
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, mode);
    }
    console.log(`🔄 AccountContext: viewingAs set to ${mode}`);
    rateLimitHandler.clearCache();
    queryClient.removeQueries({ queryKey: ["/api/analyses"] });
    queryClient.removeQueries({ queryKey: ["/api/analyses/completion-status"] });
    queryClient.removeQueries({ queryKey: ["/api/design-briefs"] });
    queryClient.removeQueries({ queryKey: ["/api/tokens/purchases"] });
    queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
    queryClient.refetchQueries({ queryKey: ["/api/auth/user"] });
  };

  const effectiveViewingAs = isTeamMember ? viewingAs : 'self';

  const effectiveTokens = useMemo(() => {
    if (!user) return null;
    if (effectiveViewingAs === 'team_owner' && teamOwnerData) {
      return teamOwnerData.tokens;
    }
    return user.tokens;
  }, [user, effectiveViewingAs, teamOwnerData]);

  const effectiveIsAiClubMember = useMemo(() => {
    if (!user) return false;
    if (effectiveViewingAs === 'team_owner' && teamOwnerData) {
      return teamOwnerData.isAiClubMember;
    }
    return user.isAiClubMember;
  }, [user, effectiveViewingAs, teamOwnerData]);

  return (
    <AccountContext.Provider
      value={{
        viewingAs: effectiveViewingAs,
        teamOwnerInfo,
        isTeamMember,
        setViewingAs,
        effectiveTokens,
        effectiveIsAiClubMember,
      }}
    >
      {children}
    </AccountContext.Provider>
  );
}

export function useAccountContext() {
  const context = useContext(AccountContext);
  if (context === undefined) {
    throw new Error('useAccountContext must be used within an AccountProvider');
  }
  return context;
}
