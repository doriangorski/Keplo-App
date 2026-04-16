import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronUp, Star, Copy, CheckCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { ReviewAnalysisDashboard } from "./review-analysis-dashboard";
import { RawReviewsDashboard } from "./raw-reviews-dashboard";
import { AnalysisChatbot } from "./analysis-chatbot";
import { LockedAIChat } from "./locked-ai-chat";
import { useAuth } from "@/hooks/useAuth";

// Helper function to get Amazon URL based on marketplace
const getAmazonUrl = (asin: string, marketplace?: string) => {
  const marketplaceDomains: { [key: string]: string } = {
    'US': 'amazon.com',
    'UK': 'amazon.co.uk',
    'DE': 'amazon.de',
    'FR': 'amazon.fr',
    'IT': 'amazon.it',
    'ES': 'amazon.es',
    'CA': 'amazon.ca',
    'AU': 'amazon.com.au',
    'JP': 'amazon.co.jp',
    'IN': 'amazon.in',
    'MX': 'amazon.com.mx'
  };
  
  const domain = marketplaceDomains[marketplace?.toUpperCase() || 'US'] || 'amazon.com';
  return `https://www.${domain}/dp/${asin}`;
};

interface AnalysisDisplayProps {
  analysis: any;
}

export function AnalysisDisplayV2({ analysis }: AnalysisDisplayProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});
  const [showAllReviews, setShowAllReviews] = useState(false);
  
  const isAiClubMember = user?.isAiClubMember || false;

  // Safe data extraction with fallbacks
  const safeGet = (obj: any, path: string, fallback: any = null) => {
    try {
      return path.split('.').reduce((current, key) => current?.[key], obj) ?? fallback;
    } catch {
      return fallback;
    }
  };

  // Parse results safely
  let results: any = {};
  try {
    results = typeof analysis.results === 'string' ? JSON.parse(analysis.results) : analysis.results || {};
  } catch (error) {
    console.error("Failed to parse analysis results:", error);
    results = {};
  }

  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const copyToClipboard = (text: string, description: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied to clipboard",
      description: `${description} copied successfully`,
    });
  };

  // Extract review analysis data
  const reviewAnalysis = safeGet(results, 'reviewAnalysis', {});
  const summary = safeGet(reviewAnalysis, 'summary', {});
  const ratingDistribution = safeGet(reviewAnalysis, 'ratingDistribution', {});
  const topBuyReasons = safeGet(reviewAnalysis, 'topBuyReasons', []);
  const topPositives = safeGet(reviewAnalysis, 'topPositives', []);
  const topIssues = safeGet(reviewAnalysis, 'topIssues', []);

  // Extract raw reviews data
  const rawReviews = safeGet(results, 'rawReviews', {});
  const reviews = safeGet(rawReviews, 'reviews', []);
  const totalReviews = reviews.length;

  // Extract priority actions data - check both priorityActions section and reviewAnalysis section for N8N compatibility
  const priorityActions = safeGet(results, 'priorityActions', {});
  const mustFix = safeGet(priorityActions, 'mustFix', []).length > 0 ? 
    safeGet(priorityActions, 'mustFix', []) : safeGet(reviewAnalysis, 'mustFix', []);
  const quickWins = safeGet(priorityActions, 'quickWins', []).length > 0 ? 
    safeGet(priorityActions, 'quickWins', []) : safeGet(reviewAnalysis, 'quickWins', []);
  const highlights = safeGet(priorityActions, 'highlights', []).length > 0 ? 
    safeGet(priorityActions, 'highlights', []) : safeGet(reviewAnalysis, 'highlights', []);

  // Extract deep research data
  const deepResearch = safeGet(results, 'deepResearch', {});
  const marketAnalysis = safeGet(deepResearch, 'marketAnalysis', {});
  const consumerBehavior = safeGet(deepResearch, 'consumerBehavior', {});
  const recommendations = safeGet(deepResearch, 'recommendations', []);

  // Extract content plan data
  const contentPlan = safeGet(results, 'contentPlan', {});
  const listingOptimization = safeGet(contentPlan, 'listingOptimization', {});
  const contentStrategy = safeGet(contentPlan, 'contentStrategy', {});

  // Extract demographics data
  const demographics = safeGet(results, 'demographics', {});
  const primaryCustomer = safeGet(demographics, 'primaryCustomer', {});
  const secondarySegments = safeGet(demographics, 'secondarySegments', []);

  // Extract rufus analysis data
  const rufusAnalysis = safeGet(results, 'rufusAnalysis', {});

  const renderStars = (rating: number) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;
    
    for (let i = 0; i < fullStars; i++) {
      stars.push(<Star key={i} className="w-4 h-4 fill-keplo-accent text-keplo-accent" />);
    }
    
    if (hasHalfStar) {
      stars.push(<Star key="half" className="w-4 h-4 fill-keplo-accent/50 text-keplo-accent" />);
    }
    
    const remainingStars = 5 - Math.ceil(rating);
    for (let i = 0; i < remainingStars; i++) {
      stars.push(<Star key={`empty-${i}`} className="w-4 h-4 text-on-surface" />);
    }
    
    return stars;
  };

  const formatNumber = (num: any) => {
    const parsed = typeof num === 'number' ? num : parseInt(num) || 0;
    return parsed.toLocaleString();
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString();
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header with Analysis Info */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-start">
            <div className="space-y-2">
              <CardTitle className="text-2xl">Analysis Report #{analysis.id}</CardTitle>
              <p className="text-muted-foreground">
                ASIN: <a 
                  href={getAmazonUrl(analysis.asin, analysis.marketplace)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:no-underline text-blue-600 hover:text-blue-800"
                >
                  {analysis.asin}
                </a> | {analysis.marketplace?.toUpperCase()}
              </p>
            </div>
            
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="bg-green-50 text-green-700">
                <CheckCircle className="w-3 h-3 mr-1" />
                Completed
              </Badge>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Main Analysis Tabs */}
      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full h-auto md:h-10 grid-cols-9">
          <TabsTrigger value="overview" className="text-xs md:text-sm px-2 py-2 md:px-3">Review Analysis</TabsTrigger>
          <TabsTrigger value="reviews" className="text-xs md:text-sm px-2 py-2 md:px-3">Analysis</TabsTrigger>
          <TabsTrigger value="raw-reviews" className="text-xs md:text-sm px-2 py-2 md:px-3">Reviews</TabsTrigger>
          <TabsTrigger value="actions" className="text-xs md:text-sm px-2 py-2 md:px-3">Actions</TabsTrigger>
          <TabsTrigger value="research" className="text-xs md:text-sm px-2 py-2 md:px-3">Research</TabsTrigger>
          <TabsTrigger value="content" className="text-xs md:text-sm px-2 py-2 md:px-3">Content</TabsTrigger>
          <TabsTrigger value="demographics" className="text-xs md:text-sm px-2 py-2 md:px-3">Demo</TabsTrigger>
          <TabsTrigger value="rufus" className="text-xs md:text-sm px-2 py-2 md:px-3">Rufus</TabsTrigger>
          <TabsTrigger value="chat" className="text-xs md:text-sm px-2 py-2 md:px-3">
            Ask AI
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-4 md:space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
            <Card>
              <CardContent className="p-4 md:p-6">
                <div className="text-lg md:text-2xl font-bold">{formatNumber(safeGet(summary, 'totalReviews', 0))}</div>
                <p className="text-xs text-muted-foreground">Total Reviews</p>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4 md:p-6">
                <div className="flex items-center gap-1 md:gap-2">
                  <span className="text-lg md:text-2xl font-bold">{safeGet(summary, 'avgRating', 0)}</span>
                  <div className="flex">
                    {renderStars(safeGet(summary, 'avgRating', 0))}
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">Average Rating</p>
              </CardContent>
            </Card>
            
            <Card className="col-span-2 lg:col-span-1">
              <CardContent className="p-4 md:p-6">
                <div className="text-sm md:text-xl font-bold">{safeGet(summary, 'dateRange', 'N/A')}</div>
                <p className="text-xs text-muted-foreground">Review Period</p>
              </CardContent>
            </Card>
            
            <Card className="col-span-2 lg:col-span-1">
              <CardContent className="p-4 md:p-6">
                <div className="text-lg md:text-2xl font-bold">{Object.keys(ratingDistribution).length}</div>
                <p className="text-xs text-muted-foreground">Rating Levels</p>
              </CardContent>
            </Card>
          </div>

          {/* Key Highlights */}
          {highlights.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Key Highlights</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {highlights.map((highlight: string, index: number) => (
                    <li key={index} className="flex items-start gap-2">
                      <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                      <span className="text-sm">{highlight}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Must Fix Issues (Critical Action Items) */}
          {mustFix.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-red-600">Must Fix Issues</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {mustFix.map((issue: any, index: number) => (
                    <div key={index} className="border-l-4 border-red-500 pl-4">
                      <h4 className="font-semibold text-red-600">{safeGet(issue, 'issue', 'Issue not specified')}</h4>
                      <p className="text-sm mt-1">{safeGet(issue, 'description', 'No description available')}</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        <strong>Impact:</strong> {safeGet(issue, 'impact', 'Impact not specified')}
                      </p>
                      <p className="text-sm text-blue-600 mt-1">
                        <strong>Solution:</strong> {safeGet(issue, 'solution', 'Solution not provided')}
                      </p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Quick Wins */}
          {quickWins.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-blue-600">Quick Wins</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {quickWins.map((win: any, index: number) => (
                    <div key={index} className="border-l-4 border-blue-500 pl-4">
                      <h4 className="font-semibold text-blue-600">{safeGet(win, 'action', 'Action not specified')}</h4>
                      <p className="text-sm mt-1">{safeGet(win, 'reasoning', 'No reasoning provided')}</p>
                      <Badge variant="outline" className="mt-2">
                        {safeGet(win, 'effort', 'Effort not specified')}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Top Buy Reasons */}
          {topBuyReasons.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Top Buy Reasons</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {topBuyReasons.map((reason: any, index: number) => (
                    <div key={index} className="border-l-4 border-blue-500 pl-4">
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="font-semibold">{safeGet(reason, 'reason', 'N/A')}</h4>
                        <Badge variant="secondary">{formatNumber(safeGet(reason, 'count', 0))} mentions</Badge>
                      </div>
                      {safeGet(reason, 'examples', []).length > 0 && (
                        <div className="text-sm text-muted-foreground space-y-1">
                          <p>"{safeGet(reason, 'examples.0', 'No example available')}"</p>
                          {safeGet(reason, 'examples', []).length > 1 && (
                            <div className="space-y-1">
                              {safeGet(reason, 'examples', []).slice(1, 3).map((example: string, exIndex: number) => (
                                <p key={exIndex} className="text-xs">"{example}"</p>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Top Positives and Issues in Two Columns */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
            {/* Top Positives */}
            {topPositives.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-green-600">Top Positives</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {topPositives.map((positive: string, index: number) => (
                      <div key={index} className="flex items-start gap-3">
                        <div className="w-6 h-6 bg-green-100 text-green-800 rounded-full flex items-center justify-center text-sm font-medium flex-shrink-0">
                          {index + 1}
                        </div>
                        <p className="text-sm text-on-surface-variant">{positive}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Top Issues */}
            {topIssues.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-red-600">Top Issues</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {topIssues.map((issue: string, index: number) => (
                      <div key={index} className="flex items-start gap-3">
                        <div className="w-6 h-6 bg-red-100 text-red-800 rounded-full flex items-center justify-center text-sm font-medium flex-shrink-0">
                          {index + 1}
                        </div>
                        <p className="text-sm text-on-surface-variant">{issue}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        {/* Review Analysis Tab */}
        <TabsContent value="reviews" className="space-y-6">
          {(() => {
            // Extract review analysis data from results
            const reviewAnalysisData = safeGet(results, 'reviewAnalysis', null) || 
                                     safeGet(results, 'review_analysis', null) ||
                                     safeGet(results, 'analyses.reviewAnalysis', null);
            
            if (reviewAnalysisData && Array.isArray(reviewAnalysisData) && reviewAnalysisData.length > 0) {
              return <ReviewAnalysisDashboard data={reviewAnalysisData[0]} />;
            }
            
            // Fallback to show basic review data if structured analysis not available
            return (
              <Card>
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <CardTitle>Raw Customer Reviews ({totalReviews} total)</CardTitle>
                    {totalReviews > 10 && (
                      <Button
                        variant="outline"
                        onClick={() => setShowAllReviews(!showAllReviews)}
                      >
                        {showAllReviews ? (
                          <>
                            <ChevronUp className="w-4 h-4 mr-2" />
                            Show Less
                          </>
                        ) : (
                          <>
                            <ChevronDown className="w-4 h-4 mr-2" />
                            Show All {totalReviews}
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {(showAllReviews ? reviews : reviews.slice(0, 10)).map((review: any, index: number) => (
                      <div key={index} className="border rounded-lg p-4">
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex items-center gap-2">
                            <div className="flex">
                              {renderStars(safeGet(review, 'rating', 0))}
                            </div>
                            <span className="font-semibold">{safeGet(review, 'title', 'No title')}</span>
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {formatDate(safeGet(review, 'review_date', ''))}
                          </div>
                        </div>
                        <div className="text-sm text-muted-foreground mb-2">
                          By {safeGet(review, 'author', 'Anonymous')} • {safeGet(review, 'place', 'Unknown location')}
                          {safeGet(review, 'is_verified', false) && (
                            <Badge variant="outline" className="ml-2">Verified Purchase</Badge>
                          )}
                        </div>
                        <p className="text-sm">{safeGet(review, 'description', 'No description available')}</p>
                        {safeGet(review, 'variation_details') && (
                          <p className="text-xs text-muted-foreground mt-2">
                            Variation: {safeGet(review, 'variation_details', '')}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })()}
        </TabsContent>

        {/* Raw Reviews Tab */}
        <TabsContent value="raw-reviews" className="space-y-6">
          {(() => {
            // Extract raw reviews data from results
            const rawReviewsData = safeGet(results, 'rawReviews', null) || 
                                 safeGet(results, 'raw_reviews', null) ||
                                 safeGet(results, 'analyses.rawReviews', null);
            
            if (rawReviewsData && Array.isArray(rawReviewsData) && rawReviewsData.length > 0) {
              return <RawReviewsDashboard data={rawReviewsData[0]} />;
            }
            
            // Fallback to show basic review data if structured data not available
            return (
              <Card>
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <CardTitle>Raw Customer Reviews ({totalReviews} total)</CardTitle>
                    {totalReviews > 10 && (
                      <Button
                        variant="outline"
                        onClick={() => setShowAllReviews(!showAllReviews)}
                      >
                        {showAllReviews ? (
                          <>
                            <ChevronUp className="w-4 h-4 mr-2" />
                            Show Less
                          </>
                        ) : (
                          <>
                            <ChevronDown className="w-4 h-4 mr-2" />
                            Show All {totalReviews}
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {(showAllReviews ? reviews : reviews.slice(0, 10)).map((review: any, index: number) => (
                      <div key={index} className="border rounded-lg p-4">
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex items-center gap-2">
                            <div className="flex">
                              {renderStars(safeGet(review, 'rating', 0))}
                            </div>
                            <span className="font-semibold">{safeGet(review, 'title', 'No title')}</span>
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {formatDate(safeGet(review, 'review_date', ''))}
                          </div>
                        </div>
                        <div className="text-sm text-muted-foreground mb-2">
                          By {safeGet(review, 'author', 'Anonymous')} • {safeGet(review, 'place', 'Unknown location')}
                          {safeGet(review, 'is_verified', false) && (
                            <Badge variant="outline" className="ml-2">Verified Purchase</Badge>
                          )}
                        </div>
                        <p className="text-sm">{safeGet(review, 'description', 'No description available')}</p>
                        {safeGet(review, 'variation_details') && (
                          <p className="text-xs text-muted-foreground mt-2">
                            Variation: {safeGet(review, 'variation_details', '')}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })()}
        </TabsContent>

        {/* Priority Actions Tab */}
        <TabsContent value="actions" className="space-y-6">
          {/* Must Fix Issues */}
          {mustFix.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-red-600">Must Fix Issues</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {mustFix.map((issue: any, index: number) => (
                    <div key={index} className="border-l-4 border-red-500 pl-4">
                      <h4 className="font-semibold text-red-600">{safeGet(issue, 'issue', 'Issue not specified')}</h4>
                      <p className="text-sm mt-1">{safeGet(issue, 'description', 'No description available')}</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        <strong>Impact:</strong> {safeGet(issue, 'impact', 'Impact not specified')}
                      </p>
                      <p className="text-sm text-blue-600 mt-1">
                        <strong>Solution:</strong> {safeGet(issue, 'solution', 'Solution not provided')}
                      </p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Quick Wins */}
          {quickWins.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-green-600">Quick Wins</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {quickWins.map((win: any, index: number) => (
                    <div key={index} className="border-l-4 border-green-500 pl-4">
                      <h4 className="font-semibold text-green-600">{safeGet(win, 'action', 'Action not specified')}</h4>
                      <p className="text-sm mt-1">{safeGet(win, 'reasoning', 'No reasoning provided')}</p>
                      <Badge variant="outline" className="mt-2">
                        {safeGet(win, 'effort', 'Effort not specified')}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Highlights */}
          {highlights.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Key Highlights</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {highlights.map((highlight: string, index: number) => (
                    <li key={index} className="flex items-start gap-2">
                      <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                      <span className="text-sm">{highlight}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Deep Research Tab */}
        <TabsContent value="research" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Market Analysis</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <span className="font-semibold">Category:</span>
                  <p className="text-sm text-muted-foreground">{safeGet(marketAnalysis, 'category', 'Not specified')}</p>
                </div>
                <div>
                  <span className="font-semibold">Market Size:</span>
                  <p className="text-sm text-muted-foreground">{safeGet(marketAnalysis, 'marketSize', 'Not specified')}</p>
                </div>
                <div>
                  <span className="font-semibold">Price Point:</span>
                  <p className="text-sm text-muted-foreground">{safeGet(marketAnalysis, 'pricePoint', 'Not specified')}</p>
                </div>
                <div>
                  <span className="font-semibold">Competition:</span>
                  <p className="text-sm text-muted-foreground">{safeGet(marketAnalysis, 'competition', 'Not specified')}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Consumer Behavior</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <span className="font-semibold">Primary Use:</span>
                  <p className="text-sm text-muted-foreground">{safeGet(consumerBehavior, 'primaryUse', 'Not specified')}</p>
                </div>
                <div>
                  <span className="font-semibold">Buying Triggers:</span>
                  <ul className="text-sm text-muted-foreground ml-4">
                    {safeGet(consumerBehavior, 'buyingTriggers', []).map((trigger: string, index: number) => (
                      <li key={index} className="list-disc">{trigger}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <span className="font-semibold">Value Drivers:</span>
                  <ul className="text-sm text-muted-foreground ml-4">
                    {safeGet(consumerBehavior, 'valueDrivers', []).map((driver: string, index: number) => (
                      <li key={index} className="list-disc">{driver}</li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>
          </div>

          {recommendations.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Strategic Recommendations</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {recommendations.map((recommendation: string, index: number) => (
                    <li key={index} className="flex items-start gap-2">
                      <CheckCircle className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
                      <span className="text-sm">{recommendation}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Content Plan Tab */}
        <TabsContent value="content" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Listing Optimization</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <span className="font-semibold">Title Strategy:</span>
                  <p className="text-sm text-muted-foreground">{safeGet(listingOptimization, 'title', 'No title strategy provided')}</p>
                </div>
                <div>
                  <span className="font-semibold">Bullet Points:</span>
                  <ul className="text-sm text-muted-foreground ml-4 mt-2">
                    {safeGet(listingOptimization, 'bulletPoints', []).map((point: string, index: number) => (
                      <li key={index} className="list-disc mb-1">{point}</li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Content Strategy</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <span className="font-semibold">Key Messages:</span>
                  <ul className="text-sm text-muted-foreground ml-4 mt-2">
                    {safeGet(contentStrategy, 'keyMessages', []).map((message: string, index: number) => (
                      <li key={index} className="list-disc mb-1">{message}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <span className="font-semibold">Visual Requirements:</span>
                  <ul className="text-sm text-muted-foreground ml-4 mt-2">
                    {safeGet(contentStrategy, 'visualRequirements', []).map((requirement: string, index: number) => (
                      <li key={index} className="list-disc mb-1">{requirement}</li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Demographics Tab */}
        <TabsContent value="demographics" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Primary Customer Profile</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <span className="font-semibold">Profile:</span>
                <p className="text-sm text-muted-foreground">{safeGet(primaryCustomer, 'profile', 'No profile available')}</p>
              </div>
              <div>
                <span className="font-semibold">Characteristics:</span>
                <ul className="text-sm text-muted-foreground ml-4 mt-2">
                  {safeGet(primaryCustomer, 'characteristics', []).map((char: string, index: number) => (
                    <li key={index} className="list-disc mb-1">{char}</li>
                  ))}
                </ul>
              </div>
              <div>
                <span className="font-semibold">Pain Points:</span>
                <ul className="text-sm text-muted-foreground ml-4 mt-2">
                  {safeGet(primaryCustomer, 'painPoints', []).map((pain: string, index: number) => (
                    <li key={index} className="list-disc mb-1">{pain}</li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>

          {secondarySegments.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Secondary Customer Segments</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {secondarySegments.map((segment: any, index: number) => (
                    <div key={index} className="border rounded-lg p-4">
                      <h4 className="font-semibold mb-2">{safeGet(segment, 'segment', 'Unnamed segment')}</h4>
                      <div className="mb-2">
                        <span className="text-sm font-medium">Characteristics:</span>
                        <ul className="text-sm text-muted-foreground ml-4 mt-1">
                          {safeGet(segment, 'characteristics', []).map((char: string, charIndex: number) => (
                            <li key={charIndex} className="list-disc">{char}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <span className="text-sm font-medium">Marketing Approach:</span>
                        <p className="text-sm text-muted-foreground">{safeGet(segment, 'marketingApproach', 'No approach specified')}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Rufus Analysis Tab */}
        <TabsContent value="rufus" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-6">
                <div className="text-2xl font-bold">{formatNumber(safeGet(rufusAnalysis, 'questionsAnalyzed', 0))}</div>
                <p className="text-xs text-muted-foreground">Questions Analyzed</p>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6">
                <div className="text-2xl font-bold text-red-600">{formatNumber(safeGet(rufusAnalysis, 'criticalIssues', 0))}</div>
                <p className="text-xs text-muted-foreground">Critical Issues</p>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6">
                <div className="text-2xl font-bold">{safeGet(rufusAnalysis, 'rufusAccuracy', 'N/A')}</div>
                <p className="text-xs text-muted-foreground">Rufus Accuracy</p>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6">
                <div className="text-2xl font-bold">{safeGet(rufusAnalysis, 'aiRecommendations', []).length}</div>
                <p className="text-xs text-muted-foreground">AI Recommendations</p>
              </CardContent>
            </Card>
          </div>

          {safeGet(rufusAnalysis, 'aiRecommendations', []).length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>AI Recommendations</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {safeGet(rufusAnalysis, 'aiRecommendations', []).map((recommendation: string, index: number) => (
                    <li key={index} className="flex items-start gap-2">
                      <CheckCircle className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
                      <span className="text-sm">{recommendation}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {safeGet(rufusAnalysis, 'improvementAreas', []).length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Improvement Areas</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {safeGet(rufusAnalysis, 'improvementAreas', []).map((area: string, index: number) => (
                    <li key={index} className="flex items-start gap-2">
                      <CheckCircle className="w-4 h-4 text-orange-500 mt-0.5 flex-shrink-0" />
                      <span className="text-sm">{area}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Chatbot Tab - AI Club check REMOVED - Everyone can use AI chat now */}
        <TabsContent value="chat" className="space-y-4 md:space-y-6">
          <AnalysisChatbot analysisId={analysis.id} />
        </TabsContent>
      </Tabs>
    </div>
  );
}