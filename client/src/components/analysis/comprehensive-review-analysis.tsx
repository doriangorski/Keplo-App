import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Star, TrendingUp, AlertTriangle, Users, Target, ShoppingCart, CheckCircle, XCircle, ChevronDown, ChevronUp, ExternalLink, DollarSign, ThumbsDown, AlertCircle, Search, BarChart3 } from "lucide-react";
import { useState } from "react";
import { useReviewData } from "@/hooks/useReviewData";
import { useAnalysisFilter } from "@/hooks/useAnalysisFilter";
import { useReviewModal } from "@/hooks/useReviewModal";
import { EnhancedReviewModal } from "./EnhancedReviewModal";
import { AnalysisFilterControls } from "./AnalysisFilterControls";
import { DashboardOverview } from "./DashboardOverview";

interface ComprehensiveReviewAnalysisProps {
  analysis: any;
}



interface AnalysisSectionProps {
  title: string;
  icon: React.ReactNode;
  items: any[];
  type: 'positive' | 'negative' | 'usage' | 'intent';
}

function AnalysisSection({ title, icon, items, type }: AnalysisSectionProps) {
  const [expandedItems, setExpandedItems] = useState<number[]>([]);
  const [selectedReview, setSelectedReview] = useState<any>(null);

  const toggleExpanded = (index: number) => {
    setExpandedItems(prev => 
      prev.includes(index) 
        ? prev.filter(i => i !== index)
        : [...prev, index]
    );
  };

  const getImpactColor = (level: string) => {
    switch (level?.toLowerCase()) {
      case 'critical': case 'urgent': return 'destructive';
      case 'high': return 'default';
      case 'medium': return 'secondary';
      case 'low': return 'outline';
      default: return 'outline';
    }
  };

  if (!items || items.length === 0) {
    return (
      <Card>
        <CardContent className="p-6 text-center text-muted-foreground">
          <div className="flex items-center justify-center gap-2">
            {icon}
            <span>No {title.toLowerCase()} data available</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {items.map((item, index) => {
        const isExpanded = expandedItems.includes(index);
        const hasReviews = item.referenced_reviews && item.referenced_reviews.length > 0;
        
        // Debug log for all items to check referenced reviews data
        if (title === "Purchase Drivers") {
          console.log(`🔍 ${title} item ${index} debug:`, {
            reason: item.reason,
            mention_count: item.mention_count,
            hasReviews,
            reviewCount: hasReviews ? item.referenced_reviews.length : 0,
            referenced_reviews: item.referenced_reviews
          });
        }
        
        return (
          <Card key={index}>
            <Collapsible open={isExpanded} onOpenChange={() => toggleExpanded(index)}>
              <div 
                className="w-full cursor-pointer"
                onClick={() => toggleExpanded(index)}
                style={{ backgroundColor: 'transparent', background: 'transparent' }}
              >
                <CardHeader className="hover:bg-surface-lowest transition-colors pb-3">
                  <div className="flex items-start justify-between text-left">
                    <div className="flex-1">
                      <h4 className="font-medium text-base mb-2">
                        {item.reason || item.feature || item.expectation || item.use_case || item.motivation || item.signal || 'Analysis Item'}
                      </h4>
                      <div className="flex items-center gap-2 text-sm">
                        <span className="text-muted-foreground">
                          {item.mention_count || item.frequency_mentioned || item.frequency || 0} mentions
                        </span>
                        
                        {item.impact_level && (
                          <Badge variant={getImpactColor(item.impact_level)} className="text-xs">
                            {item.impact_level}
                          </Badge>
                        )}
                        
                        {item.satisfaction_level && (
                          <Badge variant="outline" className="text-xs text-green-600 border-green-300">
                            {item.satisfaction_level}
                          </Badge>
                        )}
                        
                        {item.success_rate && (
                          <Badge variant="outline" className="text-xs text-blue-600 border-blue-300">
                            {item.success_rate} Success Rate
                          </Badge>
                        )}
                        
                        {item.disappointment_level && (
                          <Badge variant="destructive" className="text-xs">
                            {item.disappointment_level}
                          </Badge>
                        )}
                        
                        {item.value_aspect && (
                          <Badge variant="outline" className="text-xs text-purple-600 border-purple-300">
                            {item.value_aspect}
                          </Badge>
                        )}
                        
                        {hasReviews && (
                          <Badge variant="outline" className="text-xs text-blue-600 border-blue-300">
                            {item.referenced_reviews.length} review{item.referenced_reviews.length !== 1 ? 's' : ''}
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-on-surface-variant italic mt-2 leading-relaxed">
                        "{item.example_quote}"
                      </p>
                    </div>
                    <div className="ml-4 flex-shrink-0">
                      {isExpanded ? <ChevronUp className="w-5 h-5 text-on-surface-variant" /> : <ChevronDown className="w-5 h-5 text-on-surface-variant" />}
                    </div>
                  </div>
                </CardHeader>
              </div>
              
              <CollapsibleContent>
                <CardContent className="pt-0">
                  {hasReviews && (
                    <div className="border-t pt-4">
                      <h5 className="font-medium mb-3 text-sm">Referenced Reviews</h5>
                      <div className="space-y-3">
                        {item.referenced_reviews.map((review: any, reviewIndex: number) => (
                          <div key={reviewIndex} className="border rounded-lg p-3 bg-surface-lowest">
                            <div className="flex items-start justify-between mb-2">
                              <div className="flex items-center gap-2">
                                <div className="flex items-center gap-1">
                                  {[...Array(5)].map((_, i) => (
                                    <Star
                                      key={i}
                                      className={`w-3 h-3 ${i < review.rating ? 'text-orange-400 fill-current' : 'text-on-surface'}`}
                                    />
                                  ))}
                                </div>
                                <span className="font-medium text-sm">{review.author}</span>
                                {review.verified && <Badge variant="outline" className="text-xs">Verified</Badge>}
                                <span className="text-xs text-muted-foreground">{review.date}</span>
                              </div>
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedReview(review);
                                }}
                                className="text-xs h-7"
                              >
                                <ExternalLink className="w-3 h-3 mr-1" />
                                View
                              </Button>
                            </div>
                            {review.title && (
                              <h6 className="font-medium text-sm mb-1 text-on-surface">"{review.title}"</h6>
                            )}
                            <p className="text-sm text-on-surface-variant leading-relaxed">
                              {review.content?.substring(0, 200)}
                              {review.content?.length > 200 && '...'}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </CollapsibleContent>
            </Collapsible>
          </Card>
        );
      })}
      
      <ReviewModal 
        review={selectedReview}
        isOpen={!!selectedReview}
        onClose={() => setSelectedReview(null)}
      />
    </div>
  );
}

export default function ComprehensiveReviewAnalysis({ analysis }: ComprehensiveReviewAnalysisProps) {
  if (!analysis || !analysis.analysis_results) {
    return (
      <Card>
        <CardContent className="p-8 text-center text-muted-foreground">
          No comprehensive review analysis data available
        </CardContent>
      </Card>
    );
  }

  const { summary, analysis_results } = analysis;
  const positiveAnalysis = analysis_results.positive_analysis || {};
  const negativeAnalysis = analysis_results.negative_analysis || {};
  const usageAnalysis = analysis_results.usage_analysis || {};
  const buyerIntentAnalysis = analysis_results.buyer_intent_analysis || {};

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-blue-600">{summary?.total_reviews || 'N/A'}</div>
            <div className="text-sm text-muted-foreground">Total Reviews</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-on-surface flex items-center justify-center gap-1">
              <Star className="w-5 h-5 fill-current text-keplo-accent" />
              {summary?.average_rating || 'N/A'}
            </div>
            <div className="text-sm text-muted-foreground">Average Rating</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-sm font-semibold text-green-700 mb-1">Top Driver</div>
            <div className="text-xs text-muted-foreground leading-tight">
              {summary?.key_insights?.top_purchase_driver || 'N/A'}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-sm font-semibold text-purple-700 mb-1">Primary Use</div>
            <div className="text-xs text-muted-foreground leading-tight">
              {summary?.key_insights?.primary_use_case || 'N/A'}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Analysis Tabs */}
      <Tabs defaultValue="positive" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="positive" className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4" />
            <span className="hidden sm:inline">Positive</span>
          </TabsTrigger>
          <TabsTrigger value="negative" className="flex items-center gap-2">
            <XCircle className="h-4 w-4" />
            <span className="hidden sm:inline">Issues</span>
          </TabsTrigger>
          <TabsTrigger value="usage" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            <span className="hidden sm:inline">Usage</span>
          </TabsTrigger>
          <TabsTrigger value="intent" className="flex items-center gap-2">
            <ShoppingCart className="h-4 w-4" />
            <span className="hidden sm:inline">Intent</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="positive" className="space-y-6 mt-4">
          <AnalysisSection
            title="Purchase Drivers"
            icon={<TrendingUp className="w-5 h-5 text-green-500" />}
            items={positiveAnalysis.purchase_drivers || []}
            type="positive"
          />
          
          {positiveAnalysis.product_strengths && positiveAnalysis.product_strengths.length > 0 && (
            <AnalysisSection
              title="Product Strengths"
              icon={<CheckCircle className="w-5 h-5 text-green-500" />}
              items={positiveAnalysis.product_strengths || []}
              type="positive"
            />
          )}
          
          {positiveAnalysis.value_perceptions && positiveAnalysis.value_perceptions.length > 0 && (
            <AnalysisSection
              title="Value Perceptions"
              icon={<DollarSign className="w-5 h-5 text-green-500" />}
              items={positiveAnalysis.value_perceptions || []}
              type="positive"
            />
          )}
          
          {positiveAnalysis.marketing_highlights && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Star className="w-5 h-5 text-keplo-accent" />
                  Marketing Highlights
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-3 bg-green-50 rounded-lg">
                    <div className="font-medium text-sm text-green-800">Top Selling Point</div>
                    <div className="text-sm text-green-700">{positiveAnalysis.marketing_highlights.top_selling_point}</div>
                  </div>
                  <div className="p-3 bg-blue-50 rounded-lg">
                    <div className="font-medium text-sm text-blue-800">Customer Favorite</div>
                    <div className="text-sm text-blue-700">{positiveAnalysis.marketing_highlights.customer_favorite_feature}</div>
                  </div>
                  <div className="p-3 bg-purple-50 rounded-lg">
                    <div className="font-medium text-sm text-purple-800">Best Use Case</div>
                    <div className="text-sm text-purple-700">{positiveAnalysis.marketing_highlights.best_use_case}</div>
                  </div>
                  <div className="p-3 bg-orange-50 rounded-lg">
                    <div className="font-medium text-sm text-orange-800">Value Proposition</div>
                    <div className="text-sm text-orange-700">{positiveAnalysis.marketing_highlights.value_proposition}</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="negative" className="space-y-6 mt-4">
          <AnalysisSection
            title="Unmet Expectations"
            icon={<AlertTriangle className="w-5 h-5 text-red-500" />}
            items={negativeAnalysis.unmet_expectations || []}
            type="negative"
          />
          
          {negativeAnalysis.product_defects && negativeAnalysis.product_defects.length > 0 && (
            <AnalysisSection
              title="Product Defects"
              icon={<XCircle className="w-5 h-5 text-red-500" />}
              items={negativeAnalysis.product_defects || []}
              type="negative"
            />
          )}
          
          {negativeAnalysis.service_issues && negativeAnalysis.service_issues.length > 0 && (
            <AnalysisSection
              title="Service Issues"
              icon={<AlertCircle className="w-5 h-5 text-red-500" />}
              items={negativeAnalysis.service_issues || []}
              type="negative"
            />
          )}
          
          {negativeAnalysis.negative_usage_patterns && negativeAnalysis.negative_usage_patterns.length > 0 && (
            <AnalysisSection
              title="Problem Usage Patterns"
              icon={<ThumbsDown className="w-5 h-5 text-red-500" />}
              items={negativeAnalysis.negative_usage_patterns || []}
              type="negative"
            />
          )}
        </TabsContent>

        <TabsContent value="usage" className="space-y-6 mt-4">
          <AnalysisSection
            title="Primary Use Cases"
            icon={<Users className="w-5 h-5 text-blue-500" />}
            items={positiveAnalysis.positive_usage_patterns || usageAnalysis.primary_use_cases || []}
            type="usage"
          />
          
          {usageAnalysis.usage_contexts && usageAnalysis.usage_contexts.length > 0 && (
            <AnalysisSection
              title="Usage Contexts"
              icon={<Target className="w-5 h-5 text-blue-500" />}
              items={usageAnalysis.usage_contexts || []}
              type="usage"
            />
          )}
          
          {usageAnalysis.customer_segments && usageAnalysis.customer_segments.length > 0 && (
            <AnalysisSection
              title="Customer Segments"
              icon={<Users className="w-5 h-5 text-purple-500" />}
              items={usageAnalysis.customer_segments || []}
              type="usage"
            />
          )}
        </TabsContent>

        <TabsContent value="intent" className="space-y-6 mt-4">
          <AnalysisSection
            title="Purchase Motivations"
            icon={<Target className="w-5 h-5 text-purple-500" />}
            items={buyerIntentAnalysis.purchase_motivations || []}
            type="intent"
          />
          {buyerIntentAnalysis.intent_signals && buyerIntentAnalysis.intent_signals.length > 0 && (
            <AnalysisSection
              title="Intent Signals"
              icon={<ShoppingCart className="w-5 h-5 text-purple-500" />}
              items={buyerIntentAnalysis.intent_signals || []}
              type="intent"
            />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}