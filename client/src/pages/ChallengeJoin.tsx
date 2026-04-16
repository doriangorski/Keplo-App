import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Check, ArrowLeft } from "lucide-react";
import keploLogo from "@assets/Profile Picture Circle_1750447992040.png";
import keploLogoLight from "@assets/Profile_Picture_Circle_1775555388018.png";
import { useTheme } from "@/contexts/ThemeContext";

const benefits = [
  "Double Your Conversion Challenge (4-month program)",
  "Step-by-step video tutorials for each optimization lever",
  "Full access to Keplo app with AI-powered listing analysis",
  "Private community of Amazon sellers",
  "Weekly live workshops with conversion experts",
];

export default function ChallengeJoin() {
  const [, setLocation] = useLocation();
  const { theme } = useTheme();

  const handleJoin = () => {
    window.open("https://stan.store/keplo/p/amazon-ai-club", "_blank");
    setLocation("/challenge/verify");
  };

  return (
    <div className="min-h-screen bg-background text-white">
      <div className="max-w-2xl mx-auto px-4 py-8 sm:py-16">
        <div className="flex justify-center mb-8">
          <img src={theme === 'dark' ? keploLogo : keploLogoLight} alt="Keplo" className="w-12 h-12" />
        </div>

        <div className="text-center mb-10">
          <h1 
            className="text-2xl sm:text-4xl font-bold mb-4"
            style={{ color: "var(--keplo-accent)" }}
            data-testid="text-join-headline"
          >
            The Challenge runs inside Conversion Club
          </h1>
          <p className="text-on-surface" data-testid="text-join-subhead">
            Join now to get access to the full 4-month program
          </p>
        </div>

        <div className="bg-surface-base/50 rounded-2xl p-6 sm:p-8 mb-8">
          <h2 className="text-xl font-bold text-white mb-6">What's included:</h2>
          <ul className="space-y-4 mb-8">
            {benefits.map((benefit, index) => (
              <li key={index} className="flex items-start gap-3" data-testid={`text-benefit-${index + 1}`}>
                <div 
                  className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
                  style={{ backgroundColor: "rgba(245, 190, 1, 0.2)" }}
                >
                  <Check className="w-3 h-3" style={{ color: "var(--keplo-accent)" }} />
                </div>
                <span className="text-on-surface">{benefit}</span>
              </li>
            ))}
          </ul>

          <div className="text-center border-t pt-6">
            <div className="mb-4">
              <span 
                className="text-4xl font-bold"
                style={{ color: "var(--keplo-accent)" }}
                data-testid="text-price"
              >
                $229
              </span>
              <span className="text-on-surface-variant">/month</span>
            </div>
            <p className="text-muted-foreground text-sm mb-6" data-testid="text-cancel-note">
              Cancel anytime. No long-term commitment.
            </p>

            <Button
              onClick={handleJoin}
              className="w-full sm:w-auto h-12 px-8 font-semibold text-lg"
              style={{ backgroundColor: "var(--keplo-accent)", color: "#000" }}
              data-testid="button-join-club"
            >
              Join Conversion Club →
            </Button>
          </div>
        </div>

        <div className="text-center">
          <button
            onClick={() => setLocation("/challenge")}
            className="inline-flex items-center gap-2 text-on-surface-variant hover:text-white transition-colors text-sm"
            data-testid="link-check-again"
          >
            <ArrowLeft className="w-4 h-4" />
            Already a member? Check again →
          </button>
        </div>
      </div>
    </div>
  );
}
