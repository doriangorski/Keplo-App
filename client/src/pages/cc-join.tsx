import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, AlertCircle, Loader2, Crown, Users, Zap } from "lucide-react";

interface InviteValidation {
  valid: boolean;
  seatsAvailable: boolean;
  maxMembers: number;
  currentMembers: number;
  message?: string;
}

export default function CCJoinPage() {
  const { token } = useParams<{ token: string }>();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  const [inviteData, setInviteData] = useState<InviteValidation | null>(null);
  const [validating, setValidating] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    setValidating(true);
    fetch("/api/cc/validate-invite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.valid) {
          setInviteData(data);
        } else {
          setError(data.message || "Invalid invite");
        }
      })
      .catch(() => setError("Failed to validate invite"))
      .finally(() => setValidating(false));
  }, [token]);

  const redeemMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/cc/redeem-invite", { token });
      return res.json();
    },
    onSuccess: (data) => {
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      }
    },
    onError: (err: Error) => {
      setError(err.message || "Failed to start checkout");
    },
  });

  if (authLoading || validating) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0F1419]">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-keplo-accent mx-auto mb-4" />
          <p className="text-on-surface">Validating your invite...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0F1419]">
        <Card className="max-w-md w-full mx-4 keplo-card">
          <CardContent className="pt-6 text-center">
            <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-white mb-2">Invite Issue</h2>
            <p className="text-on-surface-variant mb-6">{error}</p>
            <Button onClick={() => setLocation("/")} variant="outline">
              Go to Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0F1419]">
        <Card className="max-w-md w-full mx-4 keplo-card">
          <CardHeader>
            <CardTitle className="text-center text-white flex items-center justify-center gap-2">
              <Crown className="w-6 h-6 text-keplo-accent" />
              Conversion Club
            </CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-on-surface mb-6">
              Please sign in to continue with your Conversion Club membership.
            </p>
            <Button
              onClick={() => (window.location.href = `/api/login?returnTo=${encodeURIComponent(`/cc/join/${token}`)}`)}
              className="bg-keplo-accent text-black hover:bg-keplo-accent/90"
            >
              Sign In to Continue
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0F1419] py-12 px-4">
      <div className="max-w-lg mx-auto">
        <Card className="keplo-card">
          <CardHeader className="text-center">
            <Crown className="w-10 h-10 text-keplo-accent mx-auto mb-2" />
            <CardTitle className="text-2xl text-white">
              Join Conversion Club
            </CardTitle>
            <p className="text-on-surface-variant mt-2">
              You've been approved to join the Conversion Club.
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="bg-surface-base rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-on-surface">Plan</span>
                <span className="text-white font-semibold">Monthly Membership</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-on-surface">Price</span>
                <span className="text-white font-semibold text-lg">$229/month</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-on-surface">Seats Available</span>
                <Badge variant={inviteData?.seatsAvailable ? "default" : "destructive"}>
                  {inviteData?.seatsAvailable ? (
                    <>{inviteData.maxMembers - inviteData.currentMembers} remaining</>
                  ) : (
                    "Full"
                  )}
                </Badge>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-white font-medium">What's Included:</h3>
              <ul className="space-y-2 text-sm text-on-surface">
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                  Monthly listing analysis & optimization reports
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                  Design briefs with AI-generated creative direction
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                  Loom video walkthroughs of your reports
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                  Resource library & community access
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                  100 monthly analysis credits
                </li>
              </ul>
            </div>

            <Button
              onClick={() => redeemMutation.mutate()}
              disabled={redeemMutation.isPending || !inviteData?.seatsAvailable}
              className="w-full bg-keplo-accent text-black hover:bg-keplo-accent/90 h-12 text-base font-semibold"
            >
              {redeemMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Redirecting to checkout...
                </>
              ) : (
                "Subscribe — $229/month"
              )}
            </Button>

            <p className="text-center text-xs text-on-surface-variant">
              Cancel anytime. You'll be redirected to Stripe for secure payment.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
