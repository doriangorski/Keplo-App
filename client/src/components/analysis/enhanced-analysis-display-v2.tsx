import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronUp, Star, Copy, CheckCircle, AlertTriangle, TrendingUp } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { AnalysisChatbot } from "./analysis-chatbot";
import { AuthenticReviewAnalysis } from "./authentic-review-analysis";
import { dataExtractor } from "@/lib/authentic-data-extractor";
import { useAuth } from "@/hooks/useAuth";

interface EnhancedAnalysisDisplayProps {
  analysis: any;
}

export function EnhancedAnalysisDisplayV2({ analysis }: EnhancedAnalysisDisplayProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  
  const isAiClubMember = user?.isAiClubMember || false;

  // Parse results safely and handle both string and object formats
  let results: any = {};
  try {
    results = typeof analysis.results === 'string' ? JSON.parse(analysis.results) : analysis.results || {};
    console.log("=== ENHANCED ANALYSIS DISPLAY V2 ===");
    console.log("Available sections:", Object.keys(results));
  } catch (error) {
    console.error("Failed to parse analysis results:", error);
    results = {};
  }

  // Extract authentic data using the data extractor
  const authenticSections = dataExtractor.extractAllSections(results);
  const reviewAnalysisData = dataExtractor.extractReviewAnalysis(results);
  
  // Only show sections that have authentic data
  const availableSections = Object.keys(authenticSections).filter(section => 
    authenticSections[section] && dataExtractor.validateDataIntegrity(authenticSections[section])
  );

  console.log("Available authentic sections:", availableSections);
  console.log("Review analysis data:", reviewAnalysisData ? "Found" : "Not found");

  const copyToClipboard = async (text: string, description: string) => {
    await navigator.clipboard.writeText(text);
    toast({
      title: "Copied!",
      description: `${description} copied to clipboard`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Analysis Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Analysis Report #{analysis.id}</h1>
          <p className="text-muted-foreground">
            {analysis.productTitle || analysis.asin || "Product Analysis"}
          </p>
        </div>
        <Badge 
          variant="outline" 
          className="cursor-pointer hover:bg-muted"
          onClick={() => copyToClipboard(analysis.id.toString(), "Analysis ID")}
        >
          ID: {analysis.id} <Copy className="w-3 h-3 ml-1" />
        </Badge>
      </div>

      {/* Dynamic Tab Navigation - Only Show Sections With Authentic Data */}
      <Tabs defaultValue={availableSections.includes('reviewAnalysis') ? 'analysis' : availableSections[0] || 'nodata'} className="w-full">
        <TabsList className="grid w-full h-auto grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-6 md:h-10 gap-1">
          {availableSections.includes('reviewAnalysis') && (
            <TabsTrigger value="analysis" className="text-xs md:text-sm px-2 py-2">Analysis</TabsTrigger>
          )}
          {availableSections.includes('rawReviews') && (
            <TabsTrigger value="reviews" className="text-xs md:text-sm px-2 py-2">Reviews</TabsTrigger>
          )}
          {availableSections.includes('priorityActions') && (
            <TabsTrigger value="actions" className="text-xs md:text-sm px-2 py-2">Actions</TabsTrigger>
          )}
          {availableSections.includes('deepResearch') && (
            <TabsTrigger value="research" className="text-xs md:text-sm px-2 py-2">Research</TabsTrigger>
          )}
          {availableSections.includes('contentPlan') && (
            <TabsTrigger value="content" className="text-xs md:text-sm px-2 py-2">Content</TabsTrigger>
          )}
          {availableSections.includes('demographics') && (
            <TabsTrigger value="demographics" className="text-xs md:text-sm px-2 py-2">Demo</TabsTrigger>
          )}
          {availableSections.includes('rufusAnalysis') && (
            <TabsTrigger value="rufus" className="text-xs md:text-sm px-2 py-2">Rufus</TabsTrigger>
          )}
          {availableSections.length > 0 && (
            <TabsTrigger value="chat" className="text-xs md:text-sm px-2 py-2">Ask AI</TabsTrigger>
          )}
          {availableSections.length === 0 && (
            <TabsTrigger value="nodata" className="text-xs md:text-sm px-2 py-2">No Data</TabsTrigger>
          )}
        </TabsList>

        {/* Authentic Review Analysis Tab - Only Show If Data Exists */}
        {reviewAnalysisData && (
          <TabsContent value="analysis" className="space-y-6">
            <AuthenticReviewAnalysis 
              data={reviewAnalysisData} 
              productTitle={analysis.productTitle}
            />
          </TabsContent>
        )}

        {/* Raw Reviews Tab - Only Show If Data Exists */}
        {authenticSections.rawReviews && (
          <TabsContent value="reviews" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Raw Reviews Data</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Raw reviews data available with {authenticSections.rawReviews.reviews?.length || 0} reviews.
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {/* Priority Actions Tab - Only Show If Data Exists */}
        {authenticSections.priorityActions && (
          <TabsContent value="actions" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Priority Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Priority actions data available with authentic recommendations.
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {/* Deep Research Tab - Only Show If Data Exists */}
        {authenticSections.deepResearch && (
          <TabsContent value="research" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Deep Research</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Deep research data available with market insights.
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {/* Content Plan Tab - Only Show If Data Exists */}
        {authenticSections.contentPlan && (
          <TabsContent value="content" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Content Plan</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Content plan data available with optimization strategies.
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {/* Demographics Tab - Only Show If Data Exists */}
        {authenticSections.demographics && (
          <TabsContent value="demographics" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Demographics</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Demographics data available with customer profiles.
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {/* Rufus Analysis Tab - Only Show If Data Exists */}
        {authenticSections.rufusAnalysis && (
          <TabsContent value="rufus" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Rufus Analysis</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Rufus analysis data available with AI accuracy metrics.
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {/* AI Chatbot Tab - Available to all users */}
        {availableSections.length > 0 && (
          <TabsContent value="chat" className="space-y-6">
            <AnalysisChatbot analysisId={analysis.id} />
          </TabsContent>
        )}

        {/* No Data Available Message */}
        {availableSections.length === 0 && (
          <TabsContent value="nodata" className="space-y-6">
            <div className="text-center py-12">
              <div className="max-w-md mx-auto">
                <AlertTriangle className="w-12 h-12 text-keplo-accent mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-on-surface mb-2">No Analysis Data Available</h3>
                <p className="text-muted-foreground">
                  This analysis doesn't contain authentic data from your workflow yet. 
                  The system only displays verified authentic analysis results.
                </p>
              </div>
            </div>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}