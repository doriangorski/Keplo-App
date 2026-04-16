import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Navigation } from "@/components/layout/navigation";
import { User, UserPlus, AlertCircle } from "lucide-react";

export default function AccountChoice() {
  return (
    <div className="min-h-screen bg-background text-white">
      <Navigation />
      
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center mb-12">
          <h1 className="text-4xl sm:text-5xl font-bold mb-4">
            Choose Your Account Option
          </h1>
          <p className="text-xl text-on-surface max-w-2xl mx-auto">
            We've detected you may have an existing Replit account. Choose how you'd like to proceed.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {/* Continue with Existing Account */}
          <Card className="bg-surface-base hover:border-keplo-accent/50 transition-colors">
            <CardHeader>
              <div className="flex items-center gap-3 mb-2">
                <User className="w-8 h-8 text-keplo-accent" />
                <CardTitle className="text-2xl">Continue with Existing Account</CardTitle>
              </div>
              <CardDescription className="text-on-surface text-lg">
                Use your current Replit account to access Keplo
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3 mb-6 text-on-surface">
                <li className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-keplo-accent rounded-full"></div>
                  Keep your existing account data
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-keplo-accent rounded-full"></div>
                  Access any previous analyses
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-keplo-accent rounded-full"></div>
                  Fastest setup process
                </li>
              </ul>
              <Button 
                size="lg" 
                variant="accent"
                className="w-full font-semibold"
                onClick={() => window.location.href = '/api/login'}
              >
                Continue with Existing Account
              </Button>
            </CardContent>
          </Card>

          {/* Create New Account */}
          <Card className="bg-surface-base hover:border-keplo-accent/50 transition-colors">
            <CardHeader>
              <div className="flex items-center gap-3 mb-2">
                <UserPlus className="w-8 h-8 text-keplo-accent" />
                <CardTitle className="text-2xl">Create New Account</CardTitle>
              </div>
              <CardDescription className="text-on-surface text-lg">
                Start fresh with a brand new Keplo account
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3 mb-6 text-on-surface">
                <li className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-keplo-accent rounded-full"></div>
                  Fresh start with new credentials
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-keplo-accent rounded-full"></div>
                  Get 1 free analysis token
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-keplo-accent rounded-full"></div>
                  Separate from existing account
                </li>
              </ul>
              <Button 
                size="lg" 
                variant="outline"
                className="w-full font-semibold"
                onClick={() => window.location.href = '/api/login?force_new=true'}
              >
                Create New Account
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Information Notice */}
        <div className="mt-12 p-6 bg-blue-950/30 border border-blue-700/30 rounded-lg max-w-2xl mx-auto">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-6 h-6 text-blue-400 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-blue-300 mb-2">Account Information</h3>
              <p className="text-blue-200 text-sm leading-relaxed">
                Both options use Replit's secure authentication system. If you're not sure which to choose, 
                we recommend continuing with your existing account to maintain access to any previous data.
              </p>
            </div>
          </div>
        </div>

        <p className="mt-8 text-center text-sm text-on-surface-variant">
          By signing up, you agree to our{" "}
          <a href="/terms" className="text-primary hover:underline">Terms of Service</a>{" "}
          and{" "}
          <a href="/privacy" className="text-primary hover:underline">Privacy Policy</a>.
        </p>
      </div>
    </div>
  );
}