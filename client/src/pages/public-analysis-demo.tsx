import React from "react";
import { useQuery } from "@tanstack/react-query";
import { ComprehensiveAnalysisDashboard } from "@/components/analysis/comprehensive-analysis-dashboard";
import { Navigation } from "@/components/layout/navigation";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { ArrowLeft, Lock, Sparkles } from "lucide-react";

export default function PublicAnalysisDemo() {
  // Fetch the demo analysis (ID 9999)
  const { data: analysis, isLoading, error } = useQuery({
    queryKey: ["/api/analyses/9999"],
    queryFn: async () => {
      const response = await fetch("/api/analyses/9999");
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error("Demo analysis not found. Please ensure analysis 9999 exists in the database.");
        }
        throw new Error("Failed to load demo analysis");
      }
      return response.json();
    },
    retry: 1
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-on-surface-variant">Loading demo analysis...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="max-w-md">
          <Alert className="bg-red-900/20 border-red-800">
            <AlertDescription className="text-red-300">
              {error instanceof Error ? error.message : "Failed to load demo analysis"}
            </AlertDescription>
          </Alert>
          <div className="mt-4 text-center">
            <Link href="/">
              <Button variant="outline" className="bg-surface-base text-on-surface hover:bg-surface-low">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Home
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      {/* Demo Banner */}
      <div className="bg-gradient-to-r from-amber-500/10 to-purple-500/10 border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Sparkles className="w-5 h-5 text-amber-400" />
              <div>
                <h2 className="text-lg font-semibold text-white">Demo Analysis</h2>
                <p className="text-sm text-on-surface-variant">
                  Explore our analysis features with this sample product
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-sm text-on-surface-variant">
                <Lock className="w-4 h-4" />
                <span>AI features require membership</span>
              </div>
              <Link href="/signup">
                <Button className="bg-amber-500 hover:bg-amber-600 text-black font-semibold">
                  Get Full Access
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Main Analysis Dashboard */}
      <div className="container mx-auto px-4 py-8">
        {analysis && (
          <ComprehensiveAnalysisDashboard 
            analysis={analysis}
            isSharedView={false}
            isAdminView={false}
            isDemoAnalysis={true}
            isAiClubMember={false}
          />
        )}
      </div>

      {/* Bottom CTA */}
      <div className="fixed bottom-0 left-0 right-0 bg-surface-base border-t p-4">
        <div className="container mx-auto flex items-center justify-between">
          <div>
            <p className="text-white font-medium">Ready to analyze your products?</p>
            <p className="text-sm text-on-surface-variant">Get instant insights with full access</p>
          </div>
          <div className="flex gap-3">
            <Link href="/signup">
              <Button className="bg-amber-500 hover:bg-amber-600 text-black font-semibold">
                Start Free Trial
              </Button>
            </Link>
            <Link href="/pricing">
              <Button variant="outline" className="bg-transparent text-white hover:bg-surface-low">
                View Pricing
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}