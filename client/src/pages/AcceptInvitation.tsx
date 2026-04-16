import { useEffect, useState } from "react";
import { useLocation, useParams } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Loader2, CheckCircle, XCircle, Users, Mail, AlertCircle, LogIn } from "lucide-react";

interface InvitationDetails {
  id: number;
  invitedEmail: string;
  status: string;
  invitedAt: string;
  teamOwner: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
  } | null;
}

export default function AcceptInvitation() {
  const params = useParams<{ invitationId: string }>();
  const [, setLocation] = useLocation();
  const { isAuthenticated, isLoading: authLoading, user } = useAuth();
  const { toast } = useToast();
  const [status, setStatus] = useState<"loading" | "ready" | "accepting" | "success" | "error">("loading");
  const [invitation, setInvitation] = useState<InvitationDetails | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  const [autoAcceptTriggered, setAutoAcceptTriggered] = useState(false);

  useEffect(() => {
    if (authLoading) return;

    const fetchInvitation = async () => {
      try {
        const response = await fetch(`/api/team/invitation/${params?.invitationId}`);
        const data = await response.json();
        
        if (!response.ok) {
          setStatus("error");
          setErrorMessage(data.message || "Failed to load invitation");
          return;
        }
        
        if (data.status === "active") {
          setStatus("error");
          setErrorMessage("This invitation has already been accepted");
          return;
        }
        
        if (data.status !== "pending") {
          setStatus("error");
          setErrorMessage("This invitation is no longer valid");
          return;
        }
        
        setInvitation(data);
        setStatus("ready");
      } catch (error: any) {
        setStatus("error");
        setErrorMessage("Failed to load invitation details");
      }
    };

    if (params?.invitationId) {
      fetchInvitation();
    }
  }, [params?.invitationId, authLoading]);

  useEffect(() => {
    if (status !== "ready" || !isAuthenticated || autoAcceptTriggered) return;
    const pending = localStorage.getItem("pendingInvitation");
    if (pending && pending === params?.invitationId) {
      localStorage.removeItem("pendingInvitation");
      setAutoAcceptTriggered(true);
      handleAccept();
    }
  }, [status, isAuthenticated, autoAcceptTriggered]);

  const handleAccept = async () => {
    setStatus("accepting");
    try {
      await apiRequest("POST", `/api/team/accept/${params?.invitationId}`);
      setStatus("success");
      toast({
        title: "Welcome to the team!",
        description: "You've successfully joined the team.",
      });
    } catch (error: any) {
      setStatus("error");
      const msg = error?.message || "Failed to accept invitation";
      if (msg.includes("different email")) {
        setErrorMessage(`This invitation was sent to ${invitation?.invitedEmail}. You're logged in as ${(user as any)?.email}. Please log in with the correct account.`);
      } else {
        setErrorMessage(msg);
      }
      toast({
        title: "Error",
        description: msg,
        variant: "destructive",
      });
    }
  };

  const getOwnerName = () => {
    if (!invitation?.teamOwner) return "Unknown";
    const { firstName, lastName, email } = invitation.teamOwner;
    if (firstName || lastName) {
      return `${firstName || ""} ${lastName || ""}`.trim();
    }
    return email;
  };

  if (authLoading || status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: 'var(--keplo-bg-primary)' }}>
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin mx-auto mb-4" style={{ color: 'var(--keplo-accent)' }} />
          <p style={{ color: 'var(--keplo-text-primary)' }}>Loading invitation...</p>
        </div>
      </div>
    );
  }

  if (status === "accepting") {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: 'var(--keplo-bg-primary)' }}>
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin mx-auto mb-4" style={{ color: 'var(--keplo-accent)' }} />
          <p style={{ color: 'var(--keplo-text-primary)' }}>Joining team...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ backgroundColor: 'var(--keplo-bg-primary)' }}>
      <div className="keplo-card p-8 max-w-md w-full text-center">
        {!isAuthenticated && status === "ready" && invitation ? (
          <>
            <div className="w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center" style={{ backgroundColor: 'rgba(245, 190, 1, 0.1)' }}>
              <Users className="w-8 h-8" style={{ color: 'var(--keplo-accent)' }} />
            </div>
            <h1 className="text-xl font-semibold mb-2" style={{ color: 'var(--keplo-text-primary)' }}>
              Team Invitation
            </h1>
            <p className="mb-6" style={{ color: 'var(--keplo-text-secondary)' }}>
              <strong>{getOwnerName()}</strong> has invited you to join their Keplo team.
            </p>
            
            <div className="keplo-card p-4 mb-6 text-left" style={{ backgroundColor: 'rgba(255,255,255,0.02)' }}>
              <div className="flex items-center gap-3 mb-3">
                <Mail className="w-4 h-4" style={{ color: 'var(--keplo-text-muted)' }} />
                <div>
                  <p className="text-xs" style={{ color: 'var(--keplo-text-muted)' }}>Invited email</p>
                  <p className="text-sm" style={{ color: 'var(--keplo-text-primary)' }}>{invitation.invitedEmail}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Users className="w-4 h-4" style={{ color: 'var(--keplo-text-muted)' }} />
                <div>
                  <p className="text-xs" style={{ color: 'var(--keplo-text-muted)' }}>Team owner</p>
                  <p className="text-sm" style={{ color: 'var(--keplo-text-primary)' }}>{invitation.teamOwner?.email}</p>
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2 p-3 rounded-lg mb-4" style={{ backgroundColor: 'rgba(245, 190, 1, 0.1)' }}>
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: 'var(--keplo-accent)' }} />
              <p className="text-xs text-left" style={{ color: 'var(--keplo-text-secondary)' }}>
                You need to log in or create an account to accept this invitation.
              </p>
            </div>

            <p className="text-xs mb-6" style={{ color: 'var(--keplo-text-muted)' }}>
              By joining, you'll get access to the team owner's credits, analyses, and design briefs.
            </p>
            
            <div className="flex flex-col gap-3">
              <button
                onClick={() => {
                  localStorage.setItem("pendingInvitation", params?.invitationId || "");
                  window.location.href = '/api/login';
                }}
                className="w-full px-4 py-3 rounded-lg text-sm font-medium flex items-center justify-center gap-2"
                style={{ backgroundColor: 'var(--keplo-accent)', color: 'var(--keplo-bg-primary)' }}
              >
                <LogIn className="w-4 h-4" />
                Log In to Accept Invitation
              </button>
            </div>
          </>
        ) : !isAuthenticated && status === "error" ? (
          <>
            <XCircle className="w-16 h-16 mx-auto mb-4" style={{ color: '#ef4444' }} />
            <h1 className="text-xl font-semibold mb-2" style={{ color: 'var(--keplo-text-primary)' }}>
              Unable to Load Invitation
            </h1>
            <p className="mb-6" style={{ color: 'var(--keplo-text-secondary)' }}>{errorMessage}</p>
            <button
              onClick={() => window.location.href = '/api/login'}
              className="w-full px-4 py-3 rounded-lg text-sm font-medium flex items-center justify-center gap-2"
              style={{ backgroundColor: 'var(--keplo-accent)', color: 'var(--keplo-bg-primary)' }}
            >
              <LogIn className="w-4 h-4" />
              Log In
            </button>
          </>
        ) : status === "success" ? (
          <>
            <CheckCircle className="w-16 h-16 mx-auto mb-4" style={{ color: '#22c55e' }} />
            <h1 className="text-xl font-semibold mb-2" style={{ color: 'var(--keplo-text-primary)' }}>
              Welcome to the Team!
            </h1>
            <p className="mb-4" style={{ color: 'var(--keplo-text-secondary)' }}>
              You've successfully joined {getOwnerName()}'s team.
            </p>
            <p className="mb-6 text-sm" style={{ color: 'var(--keplo-text-muted)' }}>
              You now have access to their credits, analyses, and design briefs.
            </p>
            <button
              onClick={() => setLocation("/")}
              className="w-full px-4 py-3 rounded-lg text-sm font-medium"
              style={{ backgroundColor: 'var(--keplo-accent)', color: 'var(--keplo-bg-primary)' }}
            >
              Go to Dashboard
            </button>
          </>
        ) : status === "error" ? (
          <>
            <XCircle className="w-16 h-16 mx-auto mb-4" style={{ color: '#ef4444' }} />
            <h1 className="text-xl font-semibold mb-2" style={{ color: 'var(--keplo-text-primary)' }}>
              Unable to Accept Invitation
            </h1>
            <p className="mb-6" style={{ color: 'var(--keplo-text-secondary)' }}>{errorMessage}</p>
            <button
              onClick={() => setLocation("/")}
              className="w-full px-4 py-3 rounded-lg text-sm font-medium"
              style={{ backgroundColor: 'var(--keplo-accent)', color: 'var(--keplo-bg-primary)' }}
            >
              Go to Dashboard
            </button>
          </>
        ) : (
          <>
            <div className="w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center" style={{ backgroundColor: 'rgba(245, 190, 1, 0.1)' }}>
              <Users className="w-8 h-8" style={{ color: 'var(--keplo-accent)' }} />
            </div>
            <h1 className="text-xl font-semibold mb-2" style={{ color: 'var(--keplo-text-primary)' }}>
              Team Invitation
            </h1>
            <p className="mb-6" style={{ color: 'var(--keplo-text-secondary)' }}>
              <strong>{getOwnerName()}</strong> has invited you to join their Keplo team.
            </p>
            
            <div className="keplo-card p-4 mb-6 text-left" style={{ backgroundColor: 'rgba(255,255,255,0.02)' }}>
              <div className="flex items-center gap-3 mb-3">
                <Mail className="w-4 h-4" style={{ color: 'var(--keplo-text-muted)' }} />
                <div>
                  <p className="text-xs" style={{ color: 'var(--keplo-text-muted)' }}>Invited email</p>
                  <p className="text-sm" style={{ color: 'var(--keplo-text-primary)' }}>{invitation?.invitedEmail}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Users className="w-4 h-4" style={{ color: 'var(--keplo-text-muted)' }} />
                <div>
                  <p className="text-xs" style={{ color: 'var(--keplo-text-muted)' }}>Team owner</p>
                  <p className="text-sm" style={{ color: 'var(--keplo-text-primary)' }}>{invitation?.teamOwner?.email}</p>
                </div>
              </div>
            </div>

            <p className="text-xs mb-6" style={{ color: 'var(--keplo-text-muted)' }}>
              By joining, you'll get access to the team owner's credits, analyses, and design briefs.
            </p>
            
            <div className="flex flex-col gap-3">
              <button
                onClick={handleAccept}
                className="w-full px-4 py-3 rounded-lg text-sm font-medium"
                style={{ backgroundColor: 'var(--keplo-accent)', color: 'var(--keplo-bg-primary)' }}
              >
                Accept Invitation
              </button>
              <button
                onClick={() => setLocation("/")}
                className="w-full px-4 py-3 rounded-lg text-sm font-medium border"
                style={{ borderColor: 'var(--keplo-border)', color: 'var(--keplo-text-secondary)' }}
              >
                Decline
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
