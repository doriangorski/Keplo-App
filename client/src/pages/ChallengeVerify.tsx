import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Loader2, RefreshCw, AlertCircle, Mail } from "lucide-react";
import keploLogo from "@assets/Profile Picture Circle_1750447992040.png";
import keploLogoLight from "@assets/Profile_Picture_Circle_1775555388018.png";
import { useTheme } from "@/contexts/ThemeContext";

const POLL_INTERVAL = 2 * 60 * 1000; // 2 minutes
const REASSURANCE_TIME = 5 * 60 * 1000; // 5 minutes
const MANUAL_RETRY_TIME = 15 * 60 * 1000; // 15 minutes
const TIMEOUT_TIME = 30 * 60 * 1000; // 30 minutes

export default function ChallengeVerify() {
  const [, setLocation] = useLocation();
  const { theme } = useTheme();
  const [status, setStatus] = useState<"polling" | "reassurance" | "manual_retry" | "timeout">("polling");
  const [elapsedTime, setElapsedTime] = useState(0);
  const [isManualChecking, setIsManualChecking] = useState(false);
  const startTimeRef = useRef(Date.now());
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const email = localStorage.getItem("challenge_email") || "";

  const checkMembership = async () => {
    if (!email) {
      setLocation("/challenge");
      return false;
    }

    try {
      const response = await fetch(`/api/challenge/verify-email?email=${encodeURIComponent(email)}`);
      const data = await response.json();

      if (data.isMember) {
        // User is now verified - send confirmation email and update status
        try {
          await fetch("/api/challenge/verify-confirm", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email }),
          });
        } catch (confirmError) {
          console.error("Failed to confirm verification:", confirmError);
        }
        
        setLocation("/challenge/setup");
        return true;
      }
    } catch (err) {
      console.error("Verification check failed:", err);
    }
    return false;
  };

  useEffect(() => {
    if (!email) {
      setLocation("/challenge");
      return;
    }

    checkMembership();

    pollIntervalRef.current = setInterval(() => {
      checkMembership();
    }, POLL_INTERVAL);

    const timerInterval = setInterval(() => {
      const elapsed = Date.now() - startTimeRef.current;
      setElapsedTime(elapsed);

      if (elapsed >= TIMEOUT_TIME) {
        setStatus("timeout");
        if (pollIntervalRef.current) {
          clearInterval(pollIntervalRef.current);
        }
      } else if (elapsed >= MANUAL_RETRY_TIME) {
        setStatus("manual_retry");
      } else if (elapsed >= REASSURANCE_TIME) {
        setStatus("reassurance");
      }
    }, 1000);

    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
      clearInterval(timerInterval);
    };
  }, [email, setLocation]);

  const handleManualCheck = async () => {
    setIsManualChecking(true);
    await checkMembership();
    setIsManualChecking(false);
  };

  if (status === "timeout") {
    return (
      <div className="min-h-screen bg-background text-white">
        <div className="max-w-md mx-auto px-4 py-16 text-center">
          <div className="flex justify-center mb-8">
            <img src={theme === 'dark' ? keploLogo : keploLogoLight} alt="Keplo" className="w-12 h-12" />
          </div>

          <div 
            className="w-16 h-16 mx-auto mb-6 rounded-full flex items-center justify-center"
            style={{ backgroundColor: "rgba(239, 68, 68, 0.1)" }}
          >
            <AlertCircle className="w-8 h-8 text-red-400" />
          </div>

          <h1 className="text-2xl font-bold text-white mb-4" data-testid="text-timeout-title">
            Verification Timed Out
          </h1>
          <p className="text-on-surface-variant mb-6" data-testid="text-timeout-message">
            We couldn't verify your membership. This sometimes happens if there's a delay in processing your payment.
          </p>

          <div className="space-y-4">
            <Button
              onClick={handleManualCheck}
              disabled={isManualChecking}
              className="w-full h-12"
              style={{ backgroundColor: "var(--keplo-accent)", color: "#000" }}
              data-testid="button-try-again"
            >
              {isManualChecking ? <Loader2 className="w-4 h-4 animate-spin" /> : "Try Again"}
            </Button>

            <a
              href="mailto:support@keplo.com"
              className="inline-flex items-center gap-2 text-on-surface-variant hover:text-white transition-colors"
              data-testid="link-contact-support"
            >
              <Mail className="w-4 h-4" />
              Contact Support
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-white">
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <div className="flex justify-center mb-8">
          <img src={theme === 'dark' ? keploLogo : keploLogoLight} alt="Keplo" className="w-12 h-12" />
        </div>

        <div 
          className="w-16 h-16 mx-auto mb-6 rounded-full flex items-center justify-center"
          style={{ backgroundColor: "rgba(245, 190, 1, 0.1)" }}
        >
          <Loader2 className="w-8 h-8 animate-spin" style={{ color: "var(--keplo-accent)" }} />
        </div>

        <h1 className="text-2xl font-bold text-white mb-2" data-testid="text-verify-title">
          Completing your registration...
        </h1>
        <p className="text-on-surface-variant mb-8" data-testid="text-verify-email">
          Verifying: {email}
        </p>

        {status === "reassurance" && (
          <div 
            className="bg-surface-base/50 rounded-xl p-4 mb-6"
            data-testid="text-reassurance"
          >
            <p className="text-on-surface text-sm">
              Still working on it! This can take a few minutes while we sync your membership. Thanks for your patience.
            </p>
          </div>
        )}

        {status === "manual_retry" && (
          <div className="space-y-4" data-testid="section-manual-retry">
            <div className="bg-surface-base/50 rounded-xl p-4">
              <p className="text-on-surface text-sm mb-4">
                Taking longer than expected? Try checking manually or ensure you've completed the purchase.
              </p>
            </div>

            <Button
              onClick={handleManualCheck}
              disabled={isManualChecking}
              variant="outline"
              className="inline-flex items-center gap-2 text-on-surface hover:bg-surface-low"
              data-testid="button-manual-check"
            >
              {isManualChecking ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  Check Now
                </>
              )}
            </Button>
          </div>
        )}

        <div className="mt-8">
          <button
            onClick={() => setLocation("/challenge")}
            className="text-muted-foreground hover:text-on-surface text-sm transition-colors"
            data-testid="link-back-to-start"
          >
            ← Back to Challenge
          </button>
        </div>
      </div>
    </div>
  );
}
