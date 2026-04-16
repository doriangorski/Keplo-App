import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Camera, ArrowRight } from "lucide-react";

export default function ImageOnboarding() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-surface-base to-surface-low p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-4">
          <div className="flex items-center justify-center space-x-2">
            <Camera className="h-8 w-8 text-blue-400" />
            <h1 className="text-3xl font-bold text-white">Image Service Setup</h1>
          </div>
          <p className="text-on-surface-variant">Professional Amazon listing images service onboarding</p>
        </div>

        {/* Setup Steps */}
        <div className="grid gap-6 md:grid-cols-3">
          <Card className="bg-surface-high/50">
            <CardHeader className="text-center">
              <div className="w-12 h-12 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto mb-2">
                <span className="text-xl font-bold text-blue-400">1</span>
              </div>
              <CardTitle className="text-lg text-white">Choose Plan</CardTitle>
            </CardHeader>
            <CardContent className="text-center">
              <p className="text-on-surface-variant text-sm mb-4">
                Select your monthly image service plan based on your product needs
              </p>
              <div className="space-y-2 text-xs text-muted-foreground">
                <p>• Starter: 1 product, 2 images/month</p>
                <p>• Growth: 3 products, 6 images/month</p>
                <p>• Scale: 10 products, 20 images/month</p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-surface-high/50">
            <CardHeader className="text-center">
              <div className="w-12 h-12 bg-keplo-accent/10 rounded-full flex items-center justify-center mx-auto mb-2">
                <span className="text-xl font-bold text-keplo-accent">2</span>
              </div>
              <CardTitle className="text-lg text-white">Setup Payment</CardTitle>
            </CardHeader>
            <CardContent className="text-center">
              <p className="text-on-surface-variant text-sm mb-4">
                Configure Stripe subscription for automated monthly billing
              </p>
              <div className="space-y-2 text-xs text-muted-foreground">
                <p>• Secure Stripe integration</p>
                <p>• Monthly recurring billing</p>
                <p>• Cancel anytime</p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-surface-high/50">
            <CardHeader className="text-center">
              <div className="w-12 h-12 bg-green-500/10 rounded-full flex items-center justify-center mx-auto mb-2">
                <span className="text-xl font-bold text-green-400">3</span>
              </div>
              <CardTitle className="text-lg text-white">Start Creating</CardTitle>
            </CardHeader>
            <CardContent className="text-center">
              <p className="text-on-surface-variant text-sm mb-4">
                Upload assets and start your first professional image project
              </p>
              <div className="space-y-2 text-xs text-muted-foreground">
                <p>• Upload product images</p>
                <p>• Add brand assets</p>
                <p>• Submit project brief</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Placeholder Content */}
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-xl text-white flex items-center gap-2">
              <Camera className="h-5 w-5" />
              Onboarding Flow
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="text-center py-8">
              <Camera className="h-12 w-12 text-blue-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-white mb-2">Coming Soon</h3>
              <p className="text-on-surface-variant max-w-md mx-auto">
                The full onboarding experience with subscription management and payment integration is coming soon. Stay tuned!
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}