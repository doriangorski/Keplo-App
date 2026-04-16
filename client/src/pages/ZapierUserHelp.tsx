import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertCircle, LogIn, CreditCard, CheckCircle } from "lucide-react";

export default function ZapierUserHelp() {
  return (
    <div className="min-h-screen bg-background text-white">
      <div className="max-w-4xl mx-auto px-4 py-12">
        <Card className="bg-black/90 border-[var(--keplo-accent)]/20">
          <CardHeader className="border-b border-[var(--keplo-accent)]/20">
            <CardTitle className="text-2xl text-[var(--keplo-accent)] flex items-center gap-2">
              <AlertCircle className="h-6 w-6" />
              Enable Purchases for Conversion Club Members
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6 space-y-6">
            <div className="bg-[var(--keplo-accent)]/10 rounded-lg p-4 border border-[var(--keplo-accent)]/20">
              <h3 className="font-semibold text-[var(--keplo-accent)] mb-2">Quick Fix for "User Not Found" Error</h3>
              <p className="text-on-surface">
                If you're a Conversion Club member created through our partner integration and experiencing 
                issues purchasing additional credits, you just need to activate your account with one simple step.
              </p>
            </div>

            <div className="space-y-4">
              <h3 className="text-xl font-semibold text-[var(--keplo-accent)]">How to Enable Purchases:</h3>
              
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="bg-[var(--keplo-accent)] text-black rounded-full w-8 h-8 flex items-center justify-center font-bold flex-shrink-0">
                    1
                  </div>
                  <div>
                    <p className="font-semibold">Log in with Replit</p>
                    <p className="text-sm text-on-surface-variant mt-1">
                      Click the login button and sign in with your Replit account
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="bg-[var(--keplo-accent)] text-black rounded-full w-8 h-8 flex items-center justify-center font-bold flex-shrink-0">
                    2
                  </div>
                  <div>
                    <p className="font-semibold">Account Automatically Links</p>
                    <p className="text-sm text-on-surface-variant mt-1">
                      Our system will instantly connect your Conversion Club membership to your Replit account
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="bg-[var(--keplo-accent)] text-black rounded-full w-8 h-8 flex items-center justify-center font-bold flex-shrink-0">
                    3
                  </div>
                  <div>
                    <p className="font-semibold">Purchase Credits Normally</p>
                    <p className="text-sm text-on-surface-variant mt-1">
                      You can now buy additional credits through Stripe just like any other user
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-green-900/20 rounded-lg p-4 border border-green-500/20">
              <div className="flex items-start gap-3">
                <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
                <div>
                  <p className="font-semibold text-green-400">All Your Data is Preserved</p>
                  <p className="text-sm text-on-surface-variant mt-1">
                    Your Conversion Club status, monthly tokens, and all existing analyses remain intact after linking
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-4 space-y-3">
              <Button 
                size="lg"
                className="w-full font-semibold"
                onClick={() => window.location.href = '/api/login'}
              >
                <LogIn className="h-5 w-5 mr-2" />
                Log In to Activate Purchases
              </Button>
              
              <p className="text-center text-sm text-muted-foreground">
                Don't have a Replit account? 
                <a href="https://replit.com/signup" target="_blank" rel="noopener noreferrer" className="text-[var(--keplo-accent)] hover:underline ml-1">
                  Create one free
                </a>
              </p>
            </div>

            <div className="border-t border-surface-high pt-4">
              <h4 className="font-semibold text-on-surface mb-2">Why is this needed?</h4>
              <p className="text-sm text-muted-foreground">
                Your Conversion Club membership was created through our partner integration, but to process 
                payments securely through Stripe, we need to verify your identity through Replit authentication. 
                This one-time login permanently links your accounts.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}