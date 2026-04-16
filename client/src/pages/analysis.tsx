import { useParams, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ComprehensiveAnalysisDashboard } from "@/components/analysis/comprehensive-analysis-dashboard";
import { Navigation } from "@/components/layout/navigation";
import { useState } from "react";
import { 
  ArrowLeft, 
  AlertCircle,
  Package,
  Info
} from "lucide-react";
import { ShareButton } from "@/components/ui/share-button";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function Analysis() {
  const { id } = useParams();
  const { user } = useAuth();
  
  // Check if this is the demo analysis
  const isDemoAnalysis = id === "9999";

  const { data: analysis, isLoading } = useQuery({
    queryKey: [`/api/analyses/${id}`],
    retry: false,
  });






  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse space-y-6">
            <div className="flex items-center justify-between">
              <div className="h-8 bg-secondary rounded w-48" />
              <div className="h-8 bg-secondary rounded w-24" />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="bg-secondary rounded-lg p-4 space-y-2">
                  <div className="h-3 bg-secondary/70 rounded w-2/3" />
                  <div className="h-6 bg-secondary/70 rounded w-1/2" />
                  <div className="h-3 bg-secondary/70 rounded w-3/4" />
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-9 bg-secondary rounded-md w-24" />
              ))}
            </div>
            <div className="bg-secondary rounded-lg h-80" />
          </div>
        </div>
      </div>
    );
  }

  if (!analysis) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Card className="bg-surface-high/50">
            <CardContent className="pt-6">
              <div className="text-center">
                <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                <h1 className="text-2xl font-bold text-white mb-2">Analysis Not Found</h1>
                <p className="text-on-surface mb-4">
                  The analysis you're looking for doesn't exist or you don't have permission to view it.
                </p>
                <Link href="/">
                  <Button variant="ghost" size="sm" className="text-on-surface-variant hover:text-white">
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back to Dashboard
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if ((analysis as any)?.status !== "completed") {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <Package className="w-12 h-12 text-keplo-accent mx-auto mb-4" />
                <h1 className="text-2xl font-bold text-white mb-2">Analysis In Progress</h1>
                <p className="text-on-surface-variant mb-4">
                  Your analysis for ASIN {(analysis as any)?.asin} is still being processed.
                </p>
                <div className="max-w-md mx-auto mb-6">
                  <Progress value={75} className="h-2" />
                  <p className="text-sm text-on-surface-variant mt-2">Estimated time remaining: ~3 minutes</p>
                </div>
                <Link href="/">
                  <Button variant="ghost" size="sm" className="text-on-surface-variant hover:text-white">
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back to Dashboard
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Enhanced analysis display for all devices

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
        {/* Demo Banner for Analysis 9999 */}
        {isDemoAnalysis && (
          <Alert className="mb-6 bg-blue-950/20 border-blue-500/50">
            <Info className="h-4 w-4 text-blue-400" />
            <AlertDescription className="text-on-surface">
              <span className="font-semibold">Demo Analysis:</span> You're viewing a sample analysis to explore Keplo's features. 
              {!user && (
                <span> <Link href="/login" className="text-blue-400 hover:text-blue-300 underline">Sign in</Link> to access your own analyses.</span>
              )}
              {user && !user.isAiClubMember && (
                <span> AI Chatbot and Demographics image generation are available exclusively for <span className="text-keplo-accent">Conversion Club members</span>.</span>
              )}
            </AlertDescription>
          </Alert>
        )}
        
        {/* Header with Navigation */}
        <div className="flex items-center justify-between mb-6 gap-4">
          <Link href="/">
            <Button variant="ghost" size="sm" className="text-on-surface-variant hover:text-white">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>
          
          <ShareButton 
            analysisId={parseInt(id!)} 
            analysisTitle={(analysis as any)?.productTitle}
          />
        </div>

        {/* Comprehensive Analysis Dashboard - All 7 Sections */}
        <ComprehensiveAnalysisDashboard 
          analysis={analysis as any} 
          isDemoAnalysis={isDemoAnalysis}
          isAiClubMember={user?.isAiClubMember || false}
        />
      </div>
    </div>
  );
}