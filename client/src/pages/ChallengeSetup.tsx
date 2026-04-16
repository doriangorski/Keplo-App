import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckCircle, Loader2, ChevronRight, Rocket } from "lucide-react";
import keploLogo from "@assets/Profile Picture Circle_1750447992040.png";
import keploLogoLight from "@assets/Profile_Picture_Circle_1775555388018.png";
import { useTheme } from "@/contexts/ThemeContext";

const marketplaces = [
  { value: "us", label: "United States (amazon.com)" },
  { value: "uk", label: "United Kingdom (amazon.co.uk)" },
  { value: "de", label: "Germany (amazon.de)" },
  { value: "fr", label: "France (amazon.fr)" },
  { value: "it", label: "Italy (amazon.it)" },
  { value: "es", label: "Spain (amazon.es)" },
  { value: "ca", label: "Canada (amazon.ca)" },
  { value: "mx", label: "Mexico (amazon.com.mx)" },
  { value: "jp", label: "Japan (amazon.co.jp)" },
];

export default function ChallengeSetup() {
  const [, setLocation] = useLocation();
  const { theme } = useTheme();
  const [step, setStep] = useState(1);
  const [asin, setAsin] = useState("");
  const [marketplace, setMarketplace] = useState("us");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const email = localStorage.getItem("challenge_email") || "";

  const handleEnroll = async () => {
    if (!asin.trim()) {
      setError("Please enter your ASIN");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/challenge/enroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          asin: asin.trim().toUpperCase(),
          marketplace,
        }),
      });

      if (response.ok) {
        localStorage.removeItem("challenge_email");
        setLocation("/");
      } else {
        const data = await response.json();
        setError(data.message || "Something went wrong. Please try again.");
      }
    } catch (err) {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-white">
      <div className="max-w-lg mx-auto px-4 py-8 sm:py-16">
        <div className="flex justify-center mb-8">
          <img src={theme === 'dark' ? keploLogo : keploLogoLight} alt="Keplo" className="w-12 h-12" />
        </div>

        <div className="flex justify-center gap-2 mb-8">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`w-3 h-3 rounded-full transition-colors ${
                s === step ? "bg-keplo-accent" : s < step ? "bg-keplo-accent/50" : "bg-surface-bright"
              }`}
              data-testid={`indicator-step-${s}`}
            />
          ))}
        </div>

        {step === 1 && (
          <div className="text-center" data-testid="section-step-1">
            <div 
              className="w-20 h-20 mx-auto mb-6 rounded-full flex items-center justify-center"
              style={{ backgroundColor: "rgba(245, 190, 1, 0.1)" }}
            >
              <CheckCircle className="w-10 h-10" style={{ color: "var(--keplo-accent)" }} />
            </div>

            <h1 
              className="text-3xl sm:text-4xl font-bold mb-4"
              style={{ color: "var(--keplo-accent)" }}
              data-testid="text-welcome-title"
            >
              You're in!
            </h1>
            <p className="text-on-surface mb-8" data-testid="text-welcome-message">
              Welcome to the Double Your Conversion Challenge. Let's set up your account so you can start optimizing.
            </p>

            <Button
              onClick={() => setStep(2)}
              className="h-12 px-8 font-semibold"
              style={{ backgroundColor: "var(--keplo-accent)", color: "#000" }}
              data-testid="button-continue-step-1"
            >
              Let's Get Started
              <ChevronRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        )}

        {step === 2 && (
          <div data-testid="section-step-2">
            <h1 className="text-2xl font-bold text-white mb-2 text-center" data-testid="text-asin-title">
              Select Your Primary ASIN
            </h1>
            <p className="text-on-surface-variant text-center mb-8" data-testid="text-asin-description">
              This is the product we'll focus on optimizing during the challenge.
            </p>

            <div className="space-y-4 mb-8">
              <div>
                <label className="block text-sm font-medium text-on-surface mb-2">
                  ASIN (Amazon Standard Identification Number)
                </label>
                <Input
                  type="text"
                  placeholder="e.g., B0XXXXXXXX"
                  value={asin}
                  onChange={(e) => setAsin(e.target.value.toUpperCase())}
                  className="bg-surface-base text-white placeholder:text-muted-foreground h-12 uppercase"
                  maxLength={10}
                  data-testid="input-asin"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-on-surface mb-2">
                  Marketplace
                </label>
                <Select value={marketplace} onValueChange={setMarketplace}>
                  <SelectTrigger 
                    className="bg-surface-base text-white h-12"
                    data-testid="select-marketplace"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-surface-base">
                    {marketplaces.map((mp) => (
                      <SelectItem 
                        key={mp.value} 
                        value={mp.value}
                        className="text-white hover:bg-surface-low"
                      >
                        {mp.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button
              onClick={() => setStep(3)}
              disabled={!asin.trim()}
              className="w-full h-12 font-semibold"
              style={{ backgroundColor: "var(--keplo-accent)", color: "#000" }}
              data-testid="button-continue-step-2"
            >
              Continue
              <ChevronRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        )}

        {step === 3 && (
          <div className="text-center" data-testid="section-step-3">
            <div 
              className="w-20 h-20 mx-auto mb-6 rounded-full flex items-center justify-center"
              style={{ backgroundColor: "rgba(245, 190, 1, 0.1)" }}
            >
              <Rocket className="w-10 h-10" style={{ color: "var(--keplo-accent)" }} />
            </div>

            <h1 className="text-2xl font-bold text-white mb-2" data-testid="text-ready-title">
              Ready to Start!
            </h1>
            <p className="text-on-surface-variant mb-4" data-testid="text-ready-summary">
              We'll begin optimizing:
            </p>

            <div className="bg-surface-base/50 rounded-xl p-4 mb-8">
              <p className="text-lg font-mono text-white" data-testid="text-selected-asin">
                {asin}
              </p>
              <p className="text-sm text-on-surface-variant">
                {marketplaces.find((m) => m.value === marketplace)?.label}
              </p>
            </div>

            {error && (
              <p className="text-red-400 text-sm mb-4" data-testid="text-error-message">
                {error}
              </p>
            )}

            <Button
              onClick={handleEnroll}
              disabled={isSubmitting}
              className="w-full sm:w-auto h-12 px-8 font-semibold"
              style={{ backgroundColor: "var(--keplo-accent)", color: "#000" }}
              data-testid="button-start-challenge"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                "Start the Challenge →"
              )}
            </Button>

            <button
              onClick={() => setStep(2)}
              className="block w-full mt-4 text-muted-foreground hover:text-on-surface text-sm transition-colors"
              data-testid="link-back-to-step-2"
            >
              ← Change ASIN
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
