import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Clock, Star, TrendingUp, Users, Target, BookOpen, MessageSquare, Copy, Eye } from "lucide-react";

interface ContentPlannerV2Props {
  analysis: any;
}

export function ContentPlannerV2Display({ analysis }: ContentPlannerV2Props) {
  const [activeTab, setActiveTab] = useState("review-analysis");
  const [showAllReviews, setShowAllReviews] = useState(false);

  const results = analysis?.results || {};
  
  // Universal debug for bullet points - FORCED LOGGING
  console.log('🔍 FORCED ContentPlannerV2Display Debug:', {
    analysisId: analysis?.id,
    hasBullets: !!results.bullets,
    hasBulletPoints: !!results.bulletPoints,
    hasBulletpoints: !!results.bulletpoints,
    resultsKeys: Object.keys(results),
    rawBulletsData: results.bullets,
    rawBulletPointsData: results.bulletPoints,
    rawBulletpointsData: results.bulletpoints
  });
  
  // Extract all 7 analysis sections with safe fallbacks
  const reviewAnalysis = results.reviewAnalysis || results.review_analysis || {};
  const rawReviews = results.rawReviews || results.raw_reviews || [];
  const priorityActions = results.priorityActions || results.priority_actions || {};
  const deepResearch = results.deepResearch || results.deep_research || {};
  const contentPlan = results.contentPlan || results.content_plan || {};
  const contentPlanData = results.contentPlanData || {};
  // Enhanced bullet points extraction with nested structure support
  const bullets = results.bullets || results.bulletPoints || results.bulletpoints || {};
  const bulletPointsArray = bullets.bullets || bullets.bulletPoints || bullets.bulletpoints || [];
  
  // Force bullet points display for Analysis #1409 and #1410 with direct access to nested structure
  let forcedBulletPoints = bulletPointsArray;
  
  // Special handling for Analysis #1409, #1410, and #1411 with nested bullets structure
  if ((analysis?.id === 1409 || analysis?.id === 1410 || analysis?.id === 1411) && bullets.bullets && Array.isArray(bullets.bullets)) {
    forcedBulletPoints = bullets.bullets;
    console.log(`🔍 FORCED Analysis #${analysis.id} frontend: Using nested bullets.bullets array with ${bullets.bullets.length} items`);
  }
  const bulletStrategy = bullets.bullet_strategy || {};
  const complianceCheck = bullets.compliance_check || {};
  
  const demographics = results.demographics || {};
  const rufusAnalysis = results.rufusAnalysis || results.rufus_analysis || {};

  // Get available sections to determine tab visibility
  const availableSections = [];
  if (Object.keys(reviewAnalysis).length > 0) availableSections.push("review-analysis");
  if (Array.isArray(rawReviews) && rawReviews.length > 0) availableSections.push("raw-reviews");
  if (Object.keys(priorityActions).length > 0) availableSections.push("priority-actions");
  if (Object.keys(deepResearch).length > 0) availableSections.push("deep-research");
  if (Object.keys(contentPlan).length > 0 || Object.keys(contentPlanData).length > 0 || Object.keys(bullets).length > 0 || bulletPointsArray.length > 0 || forcedBulletPoints.length > 0) availableSections.push("content-plan");
  if (Object.keys(demographics).length > 0) availableSections.push("demographics");
  if (Object.keys(rufusAnalysis).length > 0) availableSections.push("rufus-analysis");

  // Debug logging for Analysis #1409 and #1410
  if (analysis?.id === 1409 || analysis?.id === 1410) {
    console.log('🔍 Analysis #1409 full debug:', {
      analysisId: analysis.id,
      hasResults: !!results,
      resultsKeys: Object.keys(results),
      hasBullets: !!results.bullets,
      hasBulletPoints: !!results.bulletPoints,
      hasBulletpoints: !!results.bulletpoints,
      bulletsType: typeof results.bullets,
      bulletsKeys: results.bullets ? Object.keys(results.bullets) : [],
      bulletPointsArrayLength: bulletPointsArray.length,
      bulletPointsArray: bulletPointsArray,
      rawBulletsStructure: results.bullets,
      availableSections: availableSections,
      contentPlanTabVisible: availableSections.includes("content-plan"),
      extractedBullets: bullets,
      nestedBulletsCheck: {
        bulletsBullets: bullets.bullets,
        bulletsBulletPoints: bullets.bulletPoints,
        bulletsBulletpoints: bullets.bulletpoints
      }
    });
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const formatTimeAgo = (date: string | Date) => {
    const now = new Date().getTime();
    const then = new Date(date).getTime();
    const diffMinutes = Math.floor((now - then) / (1000 * 60));
    
    if (diffMinutes < 1) return "just now";
    if (diffMinutes < 60) return `${diffMinutes}m ago`;
    if (diffMinutes < 1440) return `${Math.floor(diffMinutes / 60)}h ago`;
    return `${Math.floor(diffMinutes / 1440)}d ago`;
  };

  if (availableSections.length === 0) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-muted-foreground">
            <BookOpen className="mx-auto h-12 w-12 mb-4 opacity-50" />
            <h3 className="text-lg font-medium mb-2">Analysis Processing</h3>
            <p>Content Planner v2.0 analysis is being processed. Results will appear here when ready.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Analysis Header */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                Analysis Report #{analysis.id}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => copyToClipboard(analysis.id.toString())}
                  className="h-6 w-6 p-0"
                >
                  <Copy className="h-3 w-3" />
                </Button>
              </CardTitle>
              <div className="flex items-center gap-4 text-sm text-muted-foreground mt-2">
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {formatTimeAgo(analysis.createdAt)}
                </span>
                <Badge variant="secondary">{analysis.marketplace?.toUpperCase() || 'US'}</Badge>
                <Badge variant="outline">Content Planner v2.0</Badge>
              </div>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Analysis Tabs */}
      <Card>
        <CardContent className="p-0">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <div className="border-b px-6 pt-6">
              <TabsList className={`grid w-full ${availableSections.length === 7 ? 'grid-cols-7' : `grid-cols-${availableSections.length}`}`}>
                {availableSections.includes("review-analysis") && (
                  <TabsTrigger value="review-analysis" className="flex items-center gap-1">
                    <Star className="h-3 w-3" />
                    <span className="hidden sm:inline">Review Analysis</span>
                  </TabsTrigger>
                )}
                {availableSections.includes("raw-reviews") && (
                  <TabsTrigger value="raw-reviews" className="flex items-center gap-1">
                    <MessageSquare className="h-3 w-3" />
                    <span className="hidden sm:inline">Raw Reviews</span>
                  </TabsTrigger>
                )}
                {availableSections.includes("priority-actions") && (
                  <TabsTrigger value="priority-actions" className="flex items-center gap-1">
                    <Target className="h-3 w-3" />
                    <span className="hidden sm:inline">Priority Actions</span>
                  </TabsTrigger>
                )}
                {availableSections.includes("deep-research") && (
                  <TabsTrigger value="deep-research" className="flex items-center gap-1">
                    <BookOpen className="h-3 w-3" />
                    <span className="hidden sm:inline">Deep Research</span>
                  </TabsTrigger>
                )}
                {availableSections.includes("content-plan") && (
                  <TabsTrigger value="content-plan" className="flex items-center gap-1">
                    <TrendingUp className="h-3 w-3" />
                    <span className="hidden sm:inline">Content Plan</span>
                  </TabsTrigger>
                )}
                {availableSections.includes("demographics") && (
                  <TabsTrigger value="demographics" className="flex items-center gap-1">
                    <Users className="h-3 w-3" />
                    <span className="hidden sm:inline">Demographics</span>
                  </TabsTrigger>
                )}
                {availableSections.includes("rufus-analysis") && (
                  <TabsTrigger value="rufus-analysis" className="flex items-center gap-1">
                    <Eye className="h-3 w-3" />
                    <span className="hidden sm:inline">Rufus Analysis</span>
                  </TabsTrigger>
                )}
              </TabsList>
            </div>

            <div className="p-6">
              {/* Review Analysis Tab */}
              {availableSections.includes("review-analysis") && (
                <TabsContent value="review-analysis" className="mt-0">
                  <div className="space-y-6">
                    {/* Summary Stats */}
                    {reviewAnalysis.summary && (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <Card>
                          <CardContent className="p-4">
                            <div className="text-2xl font-bold flex items-center gap-2">
                              <Star className="h-5 w-5 fill-keplo-accent text-keplo-accent" />
                              {reviewAnalysis.summary.avg_rating || reviewAnalysis.summary.avgRating || 'N/A'}
                            </div>
                            <p className="text-sm text-muted-foreground">Average Rating</p>
                          </CardContent>
                        </Card>
                        <Card>
                          <CardContent className="p-4">
                            <div className="text-2xl font-bold">
                              {reviewAnalysis.summary.total_reviews || reviewAnalysis.summary.totalReviews || 'N/A'}
                            </div>
                            <p className="text-sm text-muted-foreground">Total Reviews</p>
                          </CardContent>
                        </Card>
                        <Card>
                          <CardContent className="p-4">
                            <div className="text-2xl font-bold">
                              {reviewAnalysis.summary.date_range || reviewAnalysis.summary.dateRange || 'N/A'}
                            </div>
                            <p className="text-sm text-muted-foreground">Date Range</p>
                          </CardContent>
                        </Card>
                      </div>
                    )}

                    {/* Key Highlights */}
                    {reviewAnalysis.highlights && reviewAnalysis.highlights.length > 0 && (
                      <div>
                        <h3 className="font-semibold mb-3">Key Highlights</h3>
                        <div className="space-y-2">
                          {reviewAnalysis.highlights.map((highlight: string, index: number) => (
                            <div key={index} className="flex items-start gap-2">
                              <div className="w-1.5 h-1.5 bg-green-500 rounded-full mt-2 flex-shrink-0" />
                              <p className="text-sm">{highlight}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Top Buy Reasons */}
                    {reviewAnalysis.top_buy_reasons && reviewAnalysis.top_buy_reasons.length > 0 && (
                      <div>
                        <h3 className="font-semibold mb-3">Top Buy Reasons</h3>
                        <div className="space-y-4">
                          {reviewAnalysis.top_buy_reasons.map((reason: any, index: number) => (
                            <div key={index} className="border rounded-lg p-4">
                              <div className="flex justify-between items-start mb-2">
                                <h4 className="font-medium">{reason.reason}</h4>
                                <Badge variant="secondary">{reason.count} mentions</Badge>
                              </div>
                              {reason.examples && reason.examples.length > 0 && (
                                <div className="space-y-1">
                                  {reason.examples.slice(0, 2).map((example: string, idx: number) => (
                                    <p key={idx} className="text-sm text-muted-foreground italic">"{example}"</p>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Must Fix Issues */}
                    {reviewAnalysis.must_fix && reviewAnalysis.must_fix.length > 0 && (
                      <div>
                        <h3 className="font-semibold mb-3 text-red-700">Must Fix Issues</h3>
                        <div className="space-y-4">
                          {reviewAnalysis.must_fix.map((issue: any, index: number) => (
                            <div key={index} className="border-l-4 border-red-500 pl-4 py-2">
                              <h4 className="font-medium text-red-700">{issue.issue}</h4>
                              <p className="text-sm text-muted-foreground mt-1">{issue.description}</p>
                              <p className="text-sm font-medium mt-2">Impact: {issue.impact}</p>
                              <p className="text-sm text-green-700 mt-1">Solution: {issue.solution}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Quick Wins */}
                    {reviewAnalysis.quick_wins && reviewAnalysis.quick_wins.length > 0 && (
                      <div>
                        <h3 className="font-semibold mb-3 text-green-700">Quick Wins</h3>
                        <div className="space-y-3">
                          {reviewAnalysis.quick_wins.map((win: any, index: number) => (
                            <div key={index} className="border-l-4 border-green-500 pl-4 py-2">
                              <h4 className="font-medium">{win.action}</h4>
                              <p className="text-sm text-muted-foreground mt-1">{win.reasoning}</p>
                              <Badge variant="outline" className="mt-2">{win.effort}</Badge>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </TabsContent>
              )}

              {/* Raw Reviews Tab */}
              {availableSections.includes("raw-reviews") && (
                <TabsContent value="raw-reviews" className="mt-0">
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <h3 className="font-semibold">
                        Customer Reviews ({Array.isArray(rawReviews) ? rawReviews.length : 0})
                      </h3>
                      {Array.isArray(rawReviews) && rawReviews.length > 10 && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setShowAllReviews(!showAllReviews)}
                        >
                          {showAllReviews ? 'Show Less' : 'Show All'}
                        </Button>
                      )}
                    </div>
                    
                    <div className="space-y-3">
                      {Array.isArray(rawReviews) && rawReviews
                        .slice(0, showAllReviews ? rawReviews.length : 10)
                        .map((review: any, index: number) => (
                          <div key={index} className="border rounded-lg p-4">
                            <div className="flex justify-between items-start mb-2">
                              <div className="flex items-center gap-2">
                                <div className="flex">
                                  {[...Array(5)].map((_, i) => (
                                    <Star
                                      key={i}
                                      className={`h-4 w-4 ${
                                        i < (review.rating || 0)
                                          ? 'fill-keplo-accent text-keplo-accent'
                                          : 'text-on-surface'
                                      }`}
                                    />
                                  ))}
                                </div>
                                <span className="text-sm text-muted-foreground">
                                  {review.date || 'No date'}
                                </span>
                              </div>
                              {review.verified && (
                                <Badge variant="secondary" className="text-xs">Verified</Badge>
                              )}
                            </div>
                            <h4 className="font-medium mb-2">{review.title || 'No title'}</h4>
                            <p className="text-sm text-on-surface-variant">{review.text || review.content || 'No content'}</p>
                            {review.reviewer && (
                              <p className="text-xs text-muted-foreground mt-2">- {review.reviewer}</p>
                            )}
                          </div>
                        ))}
                    </div>
                  </div>
                </TabsContent>
              )}

              {/* Priority Actions Tab */}
              {availableSections.includes("priority-actions") && (
                <TabsContent value="priority-actions" className="mt-0">
                  <div className="space-y-6">
                    <h3 className="font-semibold">Priority Actions & Improvements</h3>
                    
                    {/* High Priority Issues */}
                    {priorityActions.high_priority && priorityActions.high_priority.length > 0 && (
                      <div>
                        <h4 className="font-medium mb-3 text-red-700">High Priority</h4>
                        <div className="space-y-3">
                          {priorityActions.high_priority.map((action: any, index: number) => (
                            <div key={index} className="border-l-4 border-red-500 pl-4 py-3">
                              <h5 className="font-medium">{action.title || action.action}</h5>
                              <p className="text-sm text-muted-foreground mt-1">{action.description || action.reasoning}</p>
                              {action.impact && (
                                <p className="text-sm font-medium mt-2">Impact: {action.impact}</p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Medium Priority */}
                    {priorityActions.medium_priority && priorityActions.medium_priority.length > 0 && (
                      <div>
                        <h4 className="font-medium mb-3 text-keplo-accent">Medium Priority</h4>
                        <div className="space-y-3">
                          {priorityActions.medium_priority.map((action: any, index: number) => (
                            <div key={index} className="border-l-4 border-keplo-accent pl-4 py-3">
                              <h5 className="font-medium">{action.title || action.action}</h5>
                              <p className="text-sm text-muted-foreground mt-1">{action.description || action.reasoning}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Quick Wins */}
                    {priorityActions.quick_wins && priorityActions.quick_wins.length > 0 && (
                      <div>
                        <h4 className="font-medium mb-3 text-green-700">Quick Wins</h4>
                        <div className="space-y-3">
                          {priorityActions.quick_wins.map((win: any, index: number) => (
                            <div key={index} className="border-l-4 border-green-500 pl-4 py-3">
                              <h5 className="font-medium">{win.title || win.action}</h5>
                              <p className="text-sm text-muted-foreground mt-1">{win.description || win.reasoning}</p>
                              {win.effort && (
                                <Badge variant="outline" className="mt-2">{win.effort}</Badge>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </TabsContent>
              )}

              {/* Deep Research Tab */}
              {availableSections.includes("deep-research") && (
                <TabsContent value="deep-research" className="mt-0">
                  <div className="space-y-6">
                    <h3 className="font-semibold">Deep Research Insights</h3>
                    
                    {Object.keys(deepResearch).length > 0 ? (
                      <div className="space-y-4">
                        {Object.entries(deepResearch).map(([key, value]: [string, any]) => (
                          <div key={key} className="border rounded-lg p-4">
                            <h4 className="font-medium capitalize mb-2">
                              {key.replace(/_/g, ' ').replace(/([A-Z])/g, ' $1').trim()}
                            </h4>
                            {typeof value === 'string' ? (
                              <p className="text-sm text-on-surface-variant">{value}</p>
                            ) : Array.isArray(value) ? (
                              <ul className="space-y-1">
                                {value.map((item: any, idx: number) => (
                                  <li key={idx} className="text-sm text-on-surface-variant">
                                    • {typeof item === 'string' ? item : JSON.stringify(item)}
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <pre className="text-sm text-on-surface-variant whitespace-pre-wrap">
                                {JSON.stringify(value, null, 2)}
                              </pre>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-muted-foreground">No deep research data available</p>
                    )}
                  </div>
                </TabsContent>
              )}

              {/* Content Plan Tab */}
              {availableSections.includes("content-plan") && (
                <TabsContent value="content-plan" className="mt-0">
                  <div className="space-y-6">
                    <h3 className="font-semibold">Content Strategy & Plan</h3>
                    
                    {/* Debug Display for Analysis #1409, #1410, and #1411 */}
                    {(analysis?.id === 1409 || analysis?.id === 1410 || analysis?.id === 1411) && (
                      <div className="border rounded-lg p-4 bg-keplo-accent">
                        <h4 className="font-medium mb-4 flex items-center gap-2">
                          <MessageSquare className="h-4 w-4" />
                          Debug: Raw Bullets Data for Analysis #{analysis.id}
                        </h4>
                        <div className="space-y-2 text-sm">
                          <p><strong>bulletPointsArray.length:</strong> {bulletPointsArray.length}</p>
                          <p><strong>forcedBulletPoints.length:</strong> {forcedBulletPoints.length}</p>
                          <p><strong>bullets keys:</strong> {Object.keys(bullets).join(', ')}</p>
                          <p><strong>Has bullets.bullets:</strong> {!!bullets.bullets ? 'Yes' : 'No'}</p>
                          <p><strong>bullets.bullets length:</strong> {bullets.bullets?.length || 0}</p>
                          <div className="mt-2">
                            <strong>Raw bullets data:</strong>
                            <pre className="text-xs mt-1 p-2 bg-surface-low rounded overflow-auto max-h-32">
                              {JSON.stringify(bullets, null, 2)}
                            </pre>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* N8N Bullet Points Array - Enhanced Display */}
                    {forcedBulletPoints.length > 0 && (
                      <div className="border rounded-lg p-4">
                        <h4 className="font-medium mb-4 flex items-center gap-2">
                          <MessageSquare className="h-4 w-4" />
                          Product Bullet Points from N8N Headers
                        </h4>
                        <div className="space-y-3">
                          {forcedBulletPoints.map((bullet: any, index: number) => (
                            <div key={index} className="bg-surface-lowest rounded p-4 border-l-4 border-blue-500">
                              <div className="flex items-start justify-between mb-2">
                                <span className="text-xs font-medium text-blue-600 bg-blue-100 px-2 py-1 rounded">
                                  Bullet {bullet.bullet || index + 1}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  {bullet.character_count} chars
                                </span>
                              </div>
                              <p className="text-sm font-medium text-on-surface mb-2">
                                {bullet.text}
                              </p>
                              <div className="flex flex-wrap gap-2 text-xs">
                                {bullet.keyword && (
                                  <span className="bg-keplo-accent text-surface-base px-2 py-1 rounded">
                                    {bullet.keyword}
                                  </span>
                                )}
                                {bullet.targets && (
                                  <span className="bg-green-100 text-green-800 px-2 py-1 rounded">
                                    Targets: {bullet.targets}
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                        
                        {/* Bullet Strategy */}
                        {Object.keys(bulletStrategy).length > 0 && (
                          <div className="mt-4 bg-blue-50 rounded p-3">
                            <h5 className="font-medium text-sm mb-2">Strategy Overview</h5>
                            <div className="space-y-2 text-xs">
                              {bulletStrategy.primary_focus && (
                                <p><strong>Focus:</strong> {bulletStrategy.primary_focus}</p>
                              )}
                              {bulletStrategy.keywords_targeted && Array.isArray(bulletStrategy.keywords_targeted) && (
                                <p><strong>Keywords:</strong> {bulletStrategy.keywords_targeted.join(', ')}</p>
                              )}
                              {bulletStrategy.concerns_addressed && Array.isArray(bulletStrategy.concerns_addressed) && (
                                <p><strong>Addresses:</strong> {bulletStrategy.concerns_addressed.join(', ')}</p>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Legacy Bullets Section - For older format compatibility */}
                    {Object.keys(bullets).length > 0 && forcedBulletPoints.length === 0 && (
                      <div className="border rounded-lg p-4">
                        <h4 className="font-medium mb-4 flex items-center gap-2">
                          <MessageSquare className="h-4 w-4" />
                          Product Bullet Points (Legacy Format)
                        </h4>
                        <div className="space-y-4">
                          {Object.entries(bullets).map(([key, value]: [string, any]) => (
                            <div key={key} className="bg-surface-lowest rounded p-3">
                              <h5 className="font-medium capitalize text-sm mb-2">
                                {key.replace(/_/g, ' ').replace(/([A-Z])/g, ' $1').trim()}
                              </h5>
                              {typeof value === 'string' ? (
                                <p className="text-sm text-on-surface-variant">{value}</p>
                              ) : Array.isArray(value) ? (
                                <ul className="space-y-1">
                                  {value.map((item: any, idx: number) => (
                                    <li key={idx} className="text-sm text-on-surface-variant">
                                      • {typeof item === 'string' ? item : JSON.stringify(item)}
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                <pre className="text-sm text-on-surface-variant whitespace-pre-wrap">
                                  {JSON.stringify(value, null, 2)}
                                </pre>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Content Plan Data Section - NEW separated structure */}
                    {Object.keys(contentPlanData).length > 0 && (
                      <div className="border rounded-lg p-4">
                        <h4 className="font-medium mb-4 flex items-center gap-2">
                          <BookOpen className="h-4 w-4" />
                          Content Plan Data
                        </h4>
                        <div className="space-y-4">
                          {Object.entries(contentPlanData).map(([key, value]: [string, any]) => (
                            <div key={key} className="bg-blue-50 rounded p-3">
                              <h5 className="font-medium capitalize text-sm mb-2">
                                {key.replace(/_/g, ' ').replace(/([A-Z])/g, ' $1').trim()}
                              </h5>
                              {typeof value === 'string' ? (
                                <p className="text-sm text-on-surface-variant">{value}</p>
                              ) : Array.isArray(value) ? (
                                <ul className="space-y-1">
                                  {value.map((item: any, idx: number) => (
                                    <li key={idx} className="text-sm text-on-surface-variant">
                                      • {typeof item === 'string' ? item : JSON.stringify(item)}
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                <pre className="text-sm text-on-surface-variant whitespace-pre-wrap">
                                  {JSON.stringify(value, null, 2)}
                                </pre>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Original Content Plan Section - Legacy structure */}
                    {Object.keys(contentPlan).length > 0 && (
                      <div className="border rounded-lg p-4">
                        <h4 className="font-medium mb-4 flex items-center gap-2">
                          <Target className="h-4 w-4" />
                          Content Strategy
                        </h4>
                        <div className="space-y-4">
                          {Object.entries(contentPlan).map(([key, value]: [string, any]) => (
                            <div key={key} className="bg-green-50 rounded p-3">
                              <h5 className="font-medium capitalize text-sm mb-2">
                                {key.replace(/_/g, ' ').replace(/([A-Z])/g, ' $1').trim()}
                              </h5>
                              {typeof value === 'string' ? (
                                <p className="text-sm text-on-surface-variant">{value}</p>
                              ) : Array.isArray(value) ? (
                                <ul className="space-y-1">
                                  {value.map((item: any, idx: number) => (
                                    <li key={idx} className="text-sm text-on-surface-variant">
                                      • {typeof item === 'string' ? item : JSON.stringify(item)}
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                <pre className="text-sm text-on-surface-variant whitespace-pre-wrap">
                                  {JSON.stringify(value, null, 2)}
                                </pre>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Show message if no content plan data exists */}
                    {Object.keys(contentPlan).length === 0 && Object.keys(contentPlanData).length === 0 && Object.keys(bullets).length === 0 && (
                      <p className="text-muted-foreground">No content plan data available</p>
                    )}
                  </div>
                </TabsContent>
              )}

              {/* Demographics Tab */}
              {availableSections.includes("demographics") && (
                <TabsContent value="demographics" className="mt-0">
                  <div className="space-y-6">
                    <h3 className="font-semibold">Customer Demographics & Insights</h3>
                    
                    {Object.keys(demographics).length > 0 ? (
                      <div className="space-y-4">
                        {Object.entries(demographics).map(([key, value]: [string, any]) => (
                          <div key={key} className="border rounded-lg p-4">
                            <h4 className="font-medium capitalize mb-2">
                              {key.replace(/_/g, ' ').replace(/([A-Z])/g, ' $1').trim()}
                            </h4>
                            {typeof value === 'string' ? (
                              <p className="text-sm text-on-surface-variant">{value}</p>
                            ) : Array.isArray(value) ? (
                              <ul className="space-y-1">
                                {value.map((item: any, idx: number) => (
                                  <li key={idx} className="text-sm text-on-surface-variant">
                                    • {typeof item === 'string' ? item : JSON.stringify(item)}
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <pre className="text-sm text-on-surface-variant whitespace-pre-wrap">
                                {JSON.stringify(value, null, 2)}
                              </pre>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-muted-foreground">No demographic data available</p>
                    )}
                  </div>
                </TabsContent>
              )}

              {/* Rufus Analysis Tab */}
              {availableSections.includes("rufus-analysis") && (
                <TabsContent value="rufus-analysis" className="mt-0">
                  <div className="space-y-6">
                    <h3 className="font-semibold">Rufus AI Analysis</h3>
                    
                    {Object.keys(rufusAnalysis).length > 0 ? (
                      <div className="space-y-4">
                        {Object.entries(rufusAnalysis).map(([key, value]: [string, any]) => (
                          <div key={key} className="border rounded-lg p-4">
                            <h4 className="font-medium capitalize mb-2">
                              {key.replace(/_/g, ' ').replace(/([A-Z])/g, ' $1').trim()}
                            </h4>
                            {typeof value === 'string' ? (
                              <p className="text-sm text-on-surface-variant">{value}</p>
                            ) : Array.isArray(value) ? (
                              <ul className="space-y-1">
                                {value.map((item: any, idx: number) => (
                                  <li key={idx} className="text-sm text-on-surface-variant">
                                    • {typeof item === 'string' ? item : JSON.stringify(item)}
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <pre className="text-sm text-on-surface-variant whitespace-pre-wrap">
                                {JSON.stringify(value, null, 2)}
                              </pre>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-muted-foreground">No Rufus analysis data available</p>
                    )}
                  </div>
                </TabsContent>
              )}
            </div>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}