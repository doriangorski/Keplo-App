import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { ComprehensiveAnalysisDashboard } from "@/components/analysis/comprehensive-analysis-dashboard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Share2, ExternalLink, Unlink, ArrowRight } from "lucide-react";
import keploLogo from "@assets/Profile Picture Circle_1750447992040.png";
import keploLogoLight from "@assets/Profile_Picture_Circle_1775555388018.png";

interface SharedAnalysis {
  id: number;
  asin: string;
  marketplace: string;
  status: string;
  results: any;
  productTitle?: string;
  productImageUrl?: string;
  createdAt: string;
  completedAt?: string;
}

export default function SharedAnalysis() {
  const { shareId, id } = useParams();

  const { data: analysis, isLoading, error } = useQuery({
    queryKey: ["/api/shared", shareId || id],
    queryFn: async (): Promise<SharedAnalysis> => {
      if (id) {
        const response = await fetch(`/api/shared-analysis/${id}`);
        if (!response.ok) {
          throw new Error("Analysis not found or not publicly available");
        }
        return response.json();
      } else {
        const response = await fetch(`/api/shared/${shareId}`);
        if (!response.ok) {
          throw new Error("Shared analysis not found");
        }
        return response.json();
      }
    },
  });

  const isDark = document.documentElement.classList.contains('dark');

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <img src={isDark ? keploLogo : keploLogoLight} alt="Keplo" className="w-12 h-12" />
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
          <p className="text-sm text-muted-foreground">Loading shared analysis...</p>
        </div>
      </div>
    );
  }

  if (error || !analysis) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <div className="border-b border-border bg-card">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <a href="https://keplo.com" className="flex items-center gap-2">
                <img src={isDark ? keploLogo : keploLogoLight} alt="Keplo" className="w-8 h-8" />
                <span className="font-semibold text-foreground">Keplo</span>
              </a>
            </div>
          </div>
        </div>

        <div className="flex-1 flex items-center justify-center px-4">
          <div className="max-w-lg w-full text-center space-y-6">
            <div className="mx-auto w-16 h-16 rounded-full bg-muted flex items-center justify-center">
              <Unlink className="w-8 h-8 text-muted-foreground" />
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl font-bold text-foreground">This link is no longer available</h1>
              <p className="text-muted-foreground leading-relaxed">
                The shared analysis you're looking for may have been removed or the link may have been updated by its owner.
              </p>
            </div>

            <div className="p-4 rounded-lg bg-muted/50 border border-border">
              <p className="text-sm text-muted-foreground">
                If you received this link from someone, ask them to share it again — they may have generated a new link.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
              <a href="https://keplo.com">
                <Button className="gap-2 w-full sm:w-auto">
                  <ArrowRight className="w-4 h-4" />
                  Go to Keplo
                </Button>
              </a>
            </div>

            <p className="text-xs text-muted-foreground pt-4">
              Keplo — AI-powered Amazon product intelligence and creative content planning
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (analysis.status !== "completed") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="max-w-md mx-auto">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Share2 className="h-5 w-5" />
              Analysis Not Ready
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              This analysis is still processing. Please check back later.
            </p>
            <Badge variant="outline" className="mt-2">
              Status: {analysis.status}
            </Badge>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <Share2 className="h-5 w-5 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Shared Analysis</span>
              </div>
              <Badge variant="outline">
                {analysis.marketplace.toUpperCase()} - {analysis.asin}
              </Badge>
            </div>
            <a
              href="https://keplo.com"
              className="flex items-center gap-2 text-sm text-primary hover:underline"
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink className="h-4 w-4" />
              Try Keplo
            </a>
          </div>
          
          {analysis.productTitle && (
            <div className="mt-3 flex items-center gap-3">
              {analysis.productImageUrl && (
                <img
                  src={analysis.productImageUrl}
                  alt={analysis.productTitle}
                  className="w-12 h-12 object-cover rounded border"
                />
              )}
              <div>
                <h1 className="text-lg font-semibold">{analysis.productTitle}</h1>
                <p className="text-sm text-muted-foreground">
                  Analyzed on {new Date(analysis.createdAt).toLocaleDateString()}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        <ComprehensiveAnalysisDashboard 
          analysis={analysis}
          isSharedView={true}
        />
      </div>

      <div className="border-t border-border bg-card mt-12">
        <div className="container mx-auto px-4 py-6 text-center">
          <p className="text-sm text-muted-foreground">
            This analysis was created with{" "}
            <a href="https://keplo.com" className="text-primary hover:underline font-medium" target="_blank" rel="noopener noreferrer">
              Keplo Content Planner
            </a>
            {" "}— AI-powered Amazon product intelligence
          </p>
        </div>
      </div>
    </div>
  );
}
