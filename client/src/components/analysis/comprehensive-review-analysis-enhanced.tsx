import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Star, TrendingUp, AlertTriangle, Users, Target, ShoppingCart, CheckCircle, XCircle, ChevronDown, ChevronUp, Search, BarChart3, DollarSign, ThumbsDown, AlertCircle, Eye, EyeOff, ChevronLeft, ChevronRight } from "lucide-react";
import { useState, useEffect } from "react";
import { useReviewData } from "@/hooks/useReviewData";

import { useReviewModal } from "@/hooks/useReviewModal";
import { EnhancedReviewModal } from "./EnhancedReviewModal";

import { DashboardOverview } from "./DashboardOverview";

function fixMissingSpaces(text: string): string {
  if (!text || typeof text !== 'string') return text;
  return text
    .split(' ')
    .map(token => {
      if (token.length < 15) return token;
      return token
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .replace(/([a-zA-Z]),([a-zA-Z])/g, '$1, $2')
        .replace(/([a-zA-Z])\.([A-Z])/g, '$1. $2')
        .replace(/([a-z])(\()/g, '$1 $2')
        .replace(/(\))([a-zA-Z])/g, '$1 $2')
        .replace(/([a-z])(\/)/g, '$1 $2')
        .replace(/(\/\s?)([a-z])/g, '$1 $2')
        .replace(/([a-z]{3,})([a-z]{3,})/g, (match) => {
          if (match.length >= 15) {
            return match
              .replace(/([a-z])and([a-z])/gi, '$1 and $2')
              .replace(/([a-z])or([a-z])/gi, '$1 or $2')
              .replace(/([a-z])with([a-z])/gi, '$1 with $2')
              .replace(/([a-z])for([a-z])/gi, '$1 for $2')
              .replace(/([a-z])the([a-z])/gi, '$1 the $2')
              .replace(/([a-z])to([a-z])/gi, '$1 to $2')
              .replace(/([a-z])of([a-z])/gi, '$1 of $2')
              .replace(/([a-z])in([a-z])/gi, '$1 in $2')
              .replace(/([a-z])on([a-z])/gi, '$1 on $2')
              .replace(/([a-z])is([a-z])/gi, '$1 is $2')
              .replace(/([a-z])but([a-z])/gi, '$1 but $2')
              .replace(/([a-z])not([a-z])/gi, '$1 not $2');
          }
          return match;
        });
    })
    .join(' ');
}

interface ComprehensiveReviewAnalysisProps {
  analysis: any;
}

interface AnalysisSectionProps {
  title: string;
  icon: React.ReactNode;
  items: any[];
  type: 'positive' | 'negative' | 'usage' | 'intent';
}

// Component to display review IDs with arrow navigation
const ReviewIdsDisplay = ({ 
  reviewIds, 
  allReviews, 
  itemTitle 
}: { 
  reviewIds: string[], 
  allReviews: any[], 
  itemTitle: string 
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedReview, setSelectedReview] = useState<any>(null);
  
  // Load the review for the current index
  const loadReview = (index: number) => {
    const reviewId = reviewIds[index];
    // Find the review in the raw reviews data
    const review = allReviews?.find((r: any) => 
      r.review_id === reviewId || 
      r.id === reviewId ||
      r.reviewId === reviewId
    );
    
    if (review) {
      setSelectedReview(review);
    } else {
      // If review not found, show placeholder
      setSelectedReview({
        id: reviewId,
        author: 'Review ID',
        content: `Review ${reviewId} - Full content would be displayed here when available.`,
        rating: 0,
        verified: false
      });
    }
  };
  
  // Load initial review
  useEffect(() => {
    if (reviewIds.length > 0) {
      loadReview(0);
    }
  }, [reviewIds.length]);
  
  const handlePrevious = () => {
    const newIndex = currentIndex > 0 ? currentIndex - 1 : reviewIds.length - 1;
    setCurrentIndex(newIndex);
    loadReview(newIndex);
  };
  
  const handleNext = () => {
    const newIndex = currentIndex < reviewIds.length - 1 ? currentIndex + 1 : 0;
    setCurrentIndex(newIndex);
    loadReview(newIndex);
  };
  
  const renderStars = (rating: number) => {
    return [...Array(5)].map((_, i) => (
      <Star
        key={i}
        className={`w-3 h-3 ${i < rating ? 'text-keplo-accent fill-current' : 'text-on-surface'}`}
      />
    ));
  };
  
  if (reviewIds.length === 0) {
    return null;
  }
  
  return (
    <div className="space-y-3">
      {/* Simple arrow navigation */}
      <div className="flex items-center justify-between bg-surface-high/30 rounded-lg p-3">
        <button
          onClick={handlePrevious}
          className="p-1.5 hover:bg-surface-bright/50 rounded-lg transition-colors"
          title="Previous review"
        >
          <ChevronLeft className="w-5 h-5 text-on-surface hover:text-white" />
        </button>
        
        <div className="flex flex-col items-center">
          <span className="text-xs text-on-surface-variant mb-1">
            Review {currentIndex + 1} of {reviewIds.length}
          </span>
          <span className="font-mono text-sm text-on-surface">
            {reviewIds[currentIndex]}
          </span>
        </div>
        
        <button
          onClick={handleNext}
          className="p-1.5 hover:bg-surface-bright/50 rounded-lg transition-colors"
          title="Next review"
        >
          <ChevronRight className="w-5 h-5 text-on-surface hover:text-white" />
        </button>
      </div>
      
      {/* Display selected review content */}
      {selectedReview && (
        <div className="p-3 bg-surface-base/50 rounded-lg/50">
          <div className="flex items-start justify-between mb-2">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="font-medium text-sm text-white">{selectedReview.author || 'Anonymous'}</span>
                <div className="flex">{renderStars(selectedReview.rating || 0)}</div>
                {selectedReview.is_verified && (
                  <Badge variant="outline" className="text-xs">Verified</Badge>
                )}
              </div>
            </div>
          </div>
          {selectedReview.title && (
            <h4 className="font-medium text-sm text-white mb-1">{selectedReview.title}</h4>
          )}
          <p className="text-sm text-on-surface">
            {selectedReview.description || selectedReview.content || 'No review content available'}
          </p>
          {selectedReview.review_date && (
            <div className="text-xs text-on-surface-variant mt-2">
              {new Date(selectedReview.review_date).toLocaleDateString()}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default function ComprehensiveReviewAnalysisEnhanced({ analysis }: ComprehensiveReviewAnalysisProps) {
  console.log('🔍 Enhanced Comprehensive Review Analysis data received:', analysis);
  console.log('🔍 Analysis.results structure:', analysis?.results);
  console.log('🔍 Analysis.results keys:', analysis?.results ? Object.keys(analysis.results) : 'No results');

  // Initialize enhanced hooks
  const { processedData, reviewIndex, metrics, isLoading } = useReviewData(analysis);
  const [activeAnalysis, setActiveAnalysis] = useState<'positive' | 'negative' | 'usage' | 'buyer_intent'>('positive');
  
  const { 
    isOpen: isModalOpen, 
    selectedReviews, 
    context: modalContext, 
    openModal, 
    closeModal 
  } = useReviewModal();

  // Extract analysis data - handles both old format and new comprehensive N8N format
  const extractAnalysisData = () => {
    console.log('🔍 FRONTEND DATA EXTRACTION - Raw analysis data:', analysis);
    
    // Check for results.usagePatterns format (Recovery system data structure)
    if (analysis?.results?.usagePatterns && typeof analysis.results.usagePatterns === 'object') {
      console.log('📊 Using recovered usagePatterns format');
      console.log('🔍 UsagePatterns structure:', analysis.results.usagePatterns);
      
      // Handle case where usagePatterns might contain error with raw_response
      let usageData = analysis.results.usagePatterns;
      if (usageData.error && usageData.raw_response) {
        console.log('⚠️ Usage patterns has error, attempting to parse raw_response');
        console.log('🔍 Raw response preview:', usageData.raw_response.substring(0, 500));
        try {
          // Apply the same JSON fix logic used in the backend
          let fixedJson = usageData.raw_response;
          
          // Fix unquoted review IDs in arrays - more comprehensive approach
          fixedJson = fixedJson.replace(/("review_ids":\s*\[)([^\]]+)(\])/g, (match, prefix, content, suffix) => {
            // Split the content by commas and fix unquoted IDs
            const fixedContent = content.split(',').map(item => {
              const trimmed = item.trim();
              // If it's already quoted or is a number, leave it
              if (trimmed.startsWith('"') || /^\d+$/.test(trimmed)) {
                return item;
              }
              // If it looks like a review ID, quote it
              if (/^[A-Z0-9]{10,}$/.test(trimmed)) {
                return ` "${trimmed}"`;
              }
              return item;
            }).join(',');
            return prefix + fixedContent + suffix;
          });
          
          usageData = JSON.parse(fixedJson);
          console.log('✅ Successfully parsed and fixed usage patterns from raw_response:', usageData);
        } catch (parseError) {
          console.log('❌ Failed to parse raw_response, error:', parseError);
          // If parsing still fails, create a fallback structure
          usageData = {
            primary_use_cases: [],
            usage_frequency: [],
            usage_contexts: [],
            customer_segments: []
          };
        }
      }
      
      console.log('🔍 Final usage data structure:', usageData);
      
      return {
        analysis_results: {
          positive_analysis: analysis.results.positiveMentions || {},
          negative_analysis: analysis.results.negativeMentions || {},
          usage_analysis: usageData || {},
          buyer_intent_analysis: analysis.results.buyerIntent || {}
        }
      };
    }
    
    // Check for consolidated reviewAnalysis format (Analysis 1200 fix)
    if (analysis?.reviewAnalysis?.positive_analysis) {
      console.log('📊 Using consolidated reviewAnalysis format');
      const extractData = (section: any) => section?.data || section;
      
      return {
        analysis_results: {
          positive_analysis: extractData(analysis.reviewAnalysis.positive_analysis),
          negative_analysis: extractData(analysis.reviewAnalysis.negative_analysis),
          usage_analysis: extractData(analysis.reviewAnalysis.usage_analysis),
          buyer_intent_analysis: extractData(analysis.reviewAnalysis.buyer_intent_analysis)
        }
      };
    }
    
    // Check for backend-transformed data structure
    if (analysis?.analysis_results?.positive_analysis) {
      console.log('📊 Using backend-transformed data structure');
      return analysis;
    }
    
    // Check for new comprehensive N8N format (direct from webhook)
    if (analysis?.analysis_results && analysis?.summary) {
      console.log('📊 Using direct comprehensive N8N format');
      return analysis;
    }
    
    // Check for comprehensiveAnalysis wrapper
    if (analysis?.comprehensiveAnalysis?.analysis_results) {
      console.log('📊 Using wrapped comprehensive analysis format');
      return analysis.comprehensiveAnalysis;
    }
    
    // Check for n8nReviewAnalysis format
    if (analysis?.n8nReviewAnalysis?.analysis_results) {
      console.log('📊 Using n8nReviewAnalysis format');
      return analysis.n8nReviewAnalysis;
    }
    
    // Check for raw analysis data directly
    if (analysis?.analysis_results) {
      console.log('📊 Using direct analysis results');
      return analysis;
    }
    
    // Check if analysis is an array (N8N array format)
    if (Array.isArray(analysis) && analysis[0] && analysis[0].analysis_results) {
      console.log('📊 Using N8N array format');
      return analysis[0];
    }
    
    // Legacy format fallback
    console.log('📊 Using legacy format fallback');
    return analysis;
  };

  // Initialize all variables properly to avoid uninitialized variable errors
  let analysisData = {};
  let positiveAnalysis = {};
  let negativeAnalysis = {};
  let usageAnalysis = {};
  let buyerIntentAnalysis = {};
  
  try {
    analysisData = extractAnalysisData();
    positiveAnalysis = analysisData?.analysis_results?.positive_analysis || {};
    negativeAnalysis = analysisData?.analysis_results?.negative_analysis || {};
    usageAnalysis = analysisData?.analysis_results?.usage_analysis || {};
    buyerIntentAnalysis = analysisData?.analysis_results?.buyer_intent_analysis || {};
    console.log('✅ Data extraction completed successfully');
  } catch (error) {
    console.error('❌ Error during data extraction:', error);
    analysisData = {};
    positiveAnalysis = {};
    negativeAnalysis = {};
    usageAnalysis = {};
    buyerIntentAnalysis = {};
  }

  console.log('🔍 Final extracted analysisData:', analysisData);
  console.log('🔍 Positive analysis extracted:', positiveAnalysis);
  console.log('🔍 Negative analysis extracted:', negativeAnalysis);
  console.log('🔍 Usage analysis extracted:', usageAnalysis);
  console.log('🔍 Buyer intent analysis extracted:', buyerIntentAnalysis);
  
  // Check if we have valid data for each analysis type
  console.log('🔍 Data validation check:', {
    hasPositiveData: positiveAnalysis && Object.keys(positiveAnalysis).length > 0,
    hasNegativeData: negativeAnalysis && Object.keys(negativeAnalysis).length > 0,
    hasUsageData: usageAnalysis && Object.keys(usageAnalysis).length > 0,
    hasBuyerIntentData: buyerIntentAnalysis && Object.keys(buyerIntentAnalysis).length > 0,
    positiveKeys: positiveAnalysis ? Object.keys(positiveAnalysis) : [],
    negativeKeys: negativeAnalysis ? Object.keys(negativeAnalysis) : []
  });



  // Enhanced AnalysisSection with modal integration
  const EnhancedAnalysisSection = ({ title, icon, items, type }: AnalysisSectionProps) => {
    const [expandedItems, setExpandedItems] = useState<number[]>([]);

    const toggleExpanded = (index: number) => {
      setExpandedItems(prev => 
        prev.includes(index) 
          ? prev.filter(i => i !== index)
          : [...prev, index]
      );
    };

    const handleReviewClick = (reviews: any[], itemTitle: string, metric: string) => {
      openModal(reviews, {
        title: itemTitle,
        analysisType: title,
        metric: metric,
        itemType: type === 'positive' ? 'purchase_driver' : 'unmet_expectation'
      });
    };

    const handleReviewIdClick = (reviewId: string) => {
      // Try to find the review in the analysis data - handle new rawReviews format
      const rawReviewsData = analysisData?.rawReviews || analysis?.rawReviews || {};
      const reviewsArray = Array.isArray(rawReviewsData) ? rawReviewsData : (rawReviewsData.reviews || []);
      
      console.log('🔍 Review ID clicked:', reviewId);
      console.log('🔍 Raw reviews data type:', typeof rawReviewsData, 'is array:', Array.isArray(rawReviewsData));
      console.log('🔍 Reviews array length:', reviewsArray?.length || 0);
      console.log('🔍 All available review IDs:', reviewsArray?.map((r: any) => r.review_id || r.id) || []);
      console.log('🔍 Sample review data:', reviewsArray?.[0] || 'No reviews found');
      
      const review = reviewsArray.find((r: any) => r.id === reviewId || r.review_id === reviewId);
      
      if (review) {
        // Show the specific review in a modal
        openModal([review], {
          title: `Review ${reviewId}`,
          analysisType: 'Individual Review',
          metric: 'Review Content',
          itemType: 'review'
        });
      } else {
        // Show a placeholder indicating the review ID
        const placeholderReview = {
          id: reviewId,
          author: 'Review ID',
          content: `This is review ID: ${reviewId}. Full review content would be displayed here when available in the raw reviews data.`,
          rating: 0,
          verified: false,
          date: 'N/A'
        };
        openModal([placeholderReview], {
          title: `Review ${reviewId}`,
          analysisType: 'Review ID Reference',
          metric: 'Placeholder',
          itemType: 'review'
        });
      }
    };

    // Display all items (filtering removed)
    const displayItems = items;

    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {icon}
            {title}
            <Badge variant="outline" className="ml-auto">
              {displayItems?.length || 0} items
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {(!displayItems || displayItems.length === 0) ? (
              <div className="text-center py-8 text-muted-foreground">
                <div className="text-sm">No data available for this analysis type</div>
                <div className="text-xs mt-1">This section may be populated in future analysis updates</div>
              </div>
            ) : (
              displayItems?.map((item: any, index: number) => {
              const isExpanded = expandedItems.includes(index);
              const hasReviews = item.referenced_reviews && item.referenced_reviews.length > 0;
              const hasExampleQuote = item.example_quote && item.example_quote.trim().length > 0;
              const hasMentionCount = item.mention_count && item.mention_count > 0;
              
              return (
                <div key={index} className="border rounded-lg p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <h4 className="font-medium">{getItemTitle(item, type)}</h4>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        {getItemBadges(item, type)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 ml-4">
                      {hasReviews && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleReviewClick(
                            item.referenced_reviews, 
                            getItemTitle(item, type),
                            getItemMetric(item, type)
                          )}
                          className="text-xs"
                          title={`View ${item.referenced_reviews.length} representative review example${item.referenced_reviews.length !== 1 ? 's' : ''} for this insight`}
                        >
                          <Search className="w-3 h-3 mr-1" />
                          {item.referenced_reviews.length} Example{item.referenced_reviews.length !== 1 ? 's' : ''}
                        </Button>
                      )}
                      {(hasExampleQuote || hasMentionCount) && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleExpanded(index)}
                        >
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </Button>
                      )}
                    </div>
                  </div>
                  
                  <Collapsible open={isExpanded} onOpenChange={() => toggleExpanded(index)}>
                    <CollapsibleContent className="space-y-3">
                      {getItemDescription(item, type) && (
                        <p className="text-sm text-muted-foreground">{getItemDescription(item, type)}</p>
                      )}
                      
                      {/* Show example quote and mention count if available */}
                      {(hasExampleQuote || hasMentionCount) && (
                        <div className="border-t pt-3">
                          {hasMentionCount && (
                            <div className="mb-3">
                              <h5 className="font-medium text-sm mb-1">Analysis Metrics</h5>
                              <div className="flex items-center gap-2">
                                <Badge variant="outline" className="text-xs">
                                  <span className="font-medium">{item.mention_count}</span> reviews
                                </Badge>
                                {item.impact_level && (
                                  <Badge variant={item.impact_level === 'High' ? 'default' : 'outline'} className="text-xs">
                                    {item.impact_level} impact
                                  </Badge>
                                )}
                                {item.satisfaction_level && (
                                  <Badge variant="outline" className="text-xs">
                                    {item.satisfaction_level} satisfaction
                                  </Badge>
                                )}
                              </div>
                            </div>
                          )}
                          
                          {hasExampleQuote && (
                            <div>
                              <h5 className="font-medium text-sm mb-2">Customer Quote</h5>
                              <div className="p-3 bg-surface-lowest rounded-lg border-l-4 border-blue-400">
                                <p className="text-sm text-on-surface-variant italic">
                                  "{item.example_quote}"
                                </p>
                              </div>
                            </div>
                          )}
                          
                          {/* Enhanced Review IDs Display - Clickable with expand/collapse */}
                          {item.review_ids && item.review_ids.length > 0 && (
                            <div className="mt-3">
                              <h5 className="font-medium text-sm mb-2 text-on-surface">
                                Mentioned in Reviews ({item.review_ids.length})
                              </h5>
                              <ReviewIdsDisplay 
                                reviewIds={item.review_ids}
                                allReviews={(() => {
                                  const rawReviewsData = analysisData?.rawReviews || analysis?.rawReviews || {};
                                  return Array.isArray(rawReviewsData) ? rawReviewsData : (rawReviewsData.reviews || []);
                                })()}
                                itemTitle={getItemTitle(item, type)}
                              />
                            </div>
                          )}
                        </div>
                      )}

                      {/* Keep original review examples if they exist */}
                      {hasReviews && (
                        <div className="border-t pt-3">
                          <h5 className="font-medium text-sm mb-2">Review Examples</h5>
                          <div className="space-y-2">
                            {item.referenced_reviews.slice(0, 3).map((review: any, reviewIndex: number) => (
                              <div key={reviewIndex} className="p-2 bg-surface-lowest rounded text-xs">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="font-medium">{review.author}</span>
                                  <div className="flex items-center gap-1">
                                    {[...Array(5)].map((_, i) => (
                                      <Star
                                        key={i}
                                        className={`w-3 h-3 ${i < review.rating ? 'text-on-surface-variant fill-current' : 'text-on-surface'}`}
                                      />
                                    ))}
                                  </div>
                                  {review.verified && <Badge variant="outline" className="text-xs">Verified</Badge>}
                                </div>
                                <p className="text-muted-foreground line-clamp-2">
                                  {review.content?.substring(0, 200)}...
                                </p>
                              </div>
                            ))}
                            {item.referenced_reviews.length > 3 && (
                              <Button
                                variant="link"
                                size="sm"
                                onClick={() => handleReviewClick(
                                  item.referenced_reviews,
                                  getItemTitle(item, type),
                                  getItemMetric(item, type)
                                )}
                                className="text-xs p-0 h-auto"
                              >
                                View all {item.referenced_reviews.length} examples →
                              </Button>
                            )}
                          </div>
                        </div>
                      )}
                    </CollapsibleContent>
                  </Collapsible>
                </div>
              );
            }))}
          </div>
        </CardContent>
      </Card>
    );
  };

  if (!analysisData || !analysisData.analysis_results) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center h-32">
          <div className="text-muted-foreground">No comprehensive analysis data available</div>
        </CardContent>
      </Card>
    );
  }



  return (
    <div className="space-y-6">
      {/* Dashboard Overview */}
      {processedData && metrics && (
        <DashboardOverview metrics={metrics} processedData={processedData} />
      )}

      {/* Analysis Summaries - Hidden per user request */}
      <div className="hidden">
        {/* Summary cards hidden */}
      </div>

      {/* Analysis Content */}
      <Tabs value={activeAnalysis} onValueChange={(value) => setActiveAnalysis(value as any)} className="w-full">
        <TabsList className="grid w-full grid-cols-4 gap-2 p-2 mt-[0px] mb-[0px] pt-[0px] pb-[0px]">
          <TabsTrigger value="positive" className="flex items-center gap-2 px-4 py-3">
            <TrendingUp className="w-4 h-4" />
            Positive
          </TabsTrigger>
          <TabsTrigger value="negative" className="flex items-center gap-2 px-4 py-3">
            <AlertTriangle className="w-4 h-4" />
            Negative
          </TabsTrigger>
          <TabsTrigger value="usage" className="flex items-center gap-2 px-4 py-3">
            <Users className="w-4 h-4" />
            Usage
          </TabsTrigger>
          <TabsTrigger value="buyer_intent" className="flex items-center gap-2 px-4 py-3">
            <Target className="w-4 h-4" />
            Intent
          </TabsTrigger>
        </TabsList>

        {/* Analysis Summaries - Hidden per user request */}
        <div className="hidden">
          {/* Summary cards hidden */}
        </div>

        <TabsContent value="positive" className="space-y-6 mt-4">
          {(positiveAnalysis.marketing_highlights || positiveAnalysis?.data?.marketing_highlights || (positiveAnalysis.purchase_drivers && positiveAnalysis.purchase_drivers.length > 0) || (positiveAnalysis?.data?.purchase_drivers && positiveAnalysis.data.purchase_drivers.length > 0)) && (
            <Card className="border-surface-high bg-surface-lowest">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-muted-foreground">
                  <Target className="w-5 h-5" />
                  Marketing Highlights
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-3 bg-surface-low rounded-lg">
                    <div className="font-medium text-sm text-muted-foreground">Top Selling Points</div>
                    <div className="text-sm text-muted-foreground space-y-1">
                      {positiveAnalysis.marketing_highlights?.top_selling_points?.map((point: string, index: number) => (
                        <div key={index}>• {point}</div>
                      )) || 
                      positiveAnalysis.purchase_drivers?.slice(0, 3).map((driver: any, index: number) => (
                        <div key={index}>• {driver.reason || driver.feature || 'Key benefit'}</div>
                      )) || <div>No selling points available</div>}
                    </div>
                  </div>
                  <div className="p-3 bg-surface-low rounded-lg">
                    <div className="font-medium text-sm text-muted-foreground">Best Use Cases</div>
                    <div className="text-sm text-muted-foreground space-y-1">
                      {positiveAnalysis.marketing_highlights?.best_use_cases?.map((useCase: string, index: number) => (
                        <div key={index}>• {useCase}</div>
                      )) || 
                      (usageAnalysis.primary_use_cases?.slice(0, 3).map((useCase: any, index: number) => (
                        <div key={index}>• {useCase.use_case || useCase.context || 'Primary use'}</div>
                      ))) || <div>No use cases available</div>}
                    </div>
                  </div>
                  <div className="p-3 bg-surface-low rounded-lg">
                    <div className="font-medium text-sm text-muted-foreground">Customer Favorite Features</div>
                    <div className="text-sm text-muted-foreground space-y-1">
                      {positiveAnalysis.marketing_highlights?.customer_favorite_features?.map((feature: string, index: number) => (
                        <div key={index}>• {feature}</div>
                      )) || 
                      positiveAnalysis.product_strengths?.slice(0, 3).map((strength: any, index: number) => (
                        <div key={index}>• {strength.feature || strength.reason || 'Key feature'}</div>
                      )) || <div>No favorite features available</div>}
                    </div>
                  </div>
                  <div className="p-3 bg-surface-low rounded-lg">
                    <div className="font-medium text-sm text-muted-foreground">Value Proposition</div>
                    <div className="text-sm text-muted-foreground">
                      {positiveAnalysis.marketing_highlights?.value_proposition || 
                       (positiveAnalysis.purchase_drivers?.[0] && 
                        `${positiveAnalysis.purchase_drivers[0].reason || positiveAnalysis.purchase_drivers[0].feature} - ${positiveAnalysis.purchase_drivers[0].example_quote || 'Key customer benefit'}`) ||
                       'High-quality product with strong customer satisfaction'}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <EnhancedAnalysisSection
            title="Purchase Drivers"
            icon={<ShoppingCart className="w-5 h-5 text-green-500" />}
            items={positiveAnalysis?.data?.purchase_drivers || positiveAnalysis.purchase_drivers || []}
            type="positive"
          />
          
          <EnhancedAnalysisSection
            title="Product Strengths"
            icon={<CheckCircle className="w-5 h-5 text-green-500" />}
            items={positiveAnalysis?.data?.product_strengths || positiveAnalysis.product_strengths || []}
            type="positive"
          />
          
          {(positiveAnalysis?.data?.value_perceptions && positiveAnalysis.data.value_perceptions.length > 0) || 
           (positiveAnalysis.value_perceptions && positiveAnalysis.value_perceptions.length > 0) ? (
            <EnhancedAnalysisSection
              title="Value Perceptions"
              icon={<DollarSign className="w-5 h-5 text-green-500" />}
              items={positiveAnalysis?.data?.value_perceptions || positiveAnalysis.value_perceptions || []}
              type="positive"
            />
          ) : null}
        </TabsContent>

        <TabsContent value="negative" className="space-y-6 mt-4">
          {/* Critical Action Items section - NEW */}
          {negativeAnalysis.critical_action_items && (
            <Card className="border-surface-high bg-surface-lowest">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-muted-foreground">
                  <AlertTriangle className="w-5 h-5" />
                  Critical Action Items
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {negativeAnalysis.critical_action_items.immediate_fixes_needed && (
                    <div className="p-3 bg-surface-low rounded-lg">
                      <div className="font-medium text-sm text-muted-foreground mb-2">Immediate Fixes Needed</div>
                      <div className="text-sm text-muted-foreground space-y-1">
                        {negativeAnalysis.critical_action_items.immediate_fixes_needed.map((fix: string, index: number) => (
                          <div key={index}>• {fix}</div>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {negativeAnalysis.critical_action_items.quality_control_focus && (
                    <div className="p-3 bg-surface-low rounded-lg">
                      <div className="font-medium text-sm text-muted-foreground mb-2">Quality Control Focus</div>
                      <div className="text-sm text-muted-foreground break-words" style={{ overflowWrap: 'anywhere' }}>{fixMissingSpaces(negativeAnalysis.critical_action_items.quality_control_focus)}</div>
                    </div>
                  )}
                  
                  {negativeAnalysis.critical_action_items.customer_service_alerts && (
                    <div className="p-3 bg-surface-low rounded-lg">
                      <div className="font-medium text-sm text-muted-foreground mb-2">Customer Service Alerts</div>
                      <div className="text-sm text-muted-foreground space-y-1">
                        {negativeAnalysis.critical_action_items.customer_service_alerts.map((alert: string, index: number) => (
                          <div key={index}>• {alert}</div>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {negativeAnalysis.critical_action_items.listing_corrections && (
                    <div className="p-3 bg-surface-low rounded-lg">
                      <div className="font-medium text-sm text-muted-foreground mb-2">Listing Corrections</div>
                      <div className="text-sm text-muted-foreground space-y-1">
                        {negativeAnalysis.critical_action_items.listing_corrections.map((correction: string, index: number) => (
                          <div key={index}>• {correction}</div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Always show Unmet Expectations section */}
          <EnhancedAnalysisSection
            title="Unmet Expectations"
            icon={<AlertTriangle className="w-5 h-5 text-red-500" />}
            items={negativeAnalysis?.data?.unmet_expectations || negativeAnalysis.unmet_expectations || []}
            type="negative"
          />
          
          {/* Always show Product Defects section if field exists, even if empty */}
          <EnhancedAnalysisSection
            title="Product Defects"
            icon={<XCircle className="w-5 h-5 text-red-500" />}
            items={negativeAnalysis?.data?.product_defects || negativeAnalysis.product_defects || []}
            type="negative"
          />
          
          {/* Usage Failures section - NEW */}
          {((negativeAnalysis?.data?.usage_failures && negativeAnalysis.data.usage_failures.length > 0) || 
            (negativeAnalysis.usage_failures && negativeAnalysis.usage_failures.length > 0)) && (
            <EnhancedAnalysisSection
              title="Usage Failures"
              icon={<AlertTriangle className="w-5 h-5 text-red-500" />}
              items={negativeAnalysis?.data?.usage_failures || negativeAnalysis.usage_failures || []}
              type="negative"
            />
          )}
          
          {/* Value Concerns section - NEW */}
          {((negativeAnalysis?.data?.value_concerns && negativeAnalysis.data.value_concerns.length > 0) || 
            (negativeAnalysis.value_concerns && negativeAnalysis.value_concerns.length > 0)) && (
            <EnhancedAnalysisSection
              title="Value Concerns"
              icon={<DollarSign className="w-5 h-5 text-red-500" />}
              items={negativeAnalysis?.data?.value_concerns || negativeAnalysis.value_concerns || []}
              type="negative"
            />
          )}
          
          {/* Always show Service Issues section if field exists, even if empty */}
          <EnhancedAnalysisSection
            title="Service Issues"
            icon={<AlertCircle className="w-5 h-5 text-red-500" />}
            items={negativeAnalysis?.data?.service_issues || negativeAnalysis.service_issues || []}
            type="negative"
          />
          
          {/* Always show Problem Usage Patterns section if field exists, even if empty */}
          <EnhancedAnalysisSection
            title="Problem Usage Patterns"
            icon={<ThumbsDown className="w-5 h-5 text-red-500" />}
            items={negativeAnalysis?.data?.negative_usage_patterns || negativeAnalysis.negative_usage_patterns || []}
            type="negative"
          />

          {/* Show message when no negative analysis data is available */}
          {(!negativeAnalysis.unmet_expectations || negativeAnalysis.unmet_expectations.length === 0) &&
           (!negativeAnalysis.product_defects || negativeAnalysis.product_defects.length === 0) &&
           (!negativeAnalysis.service_issues || negativeAnalysis.service_issues.length === 0) &&
           (!negativeAnalysis.negative_usage_patterns || negativeAnalysis.negative_usage_patterns.length === 0) && (
            <Card className="border-surface-high bg-surface-lowest">
              <CardContent className="flex items-center justify-center h-32">
                <div className="text-center text-muted-foreground">
                  <CheckCircle className="w-8 h-8 mx-auto mb-2 text-green-500" />
                  <div className="font-medium">No significant negative feedback found</div>
                  <div className="text-sm">This product has overwhelmingly positive reviews</div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="usage" className="space-y-6 mt-4">
          {/* Usage Insights Summary - NEW */}
          {usageAnalysis.usage_insights && (
            <Card className="border-surface-high bg-surface-lowest">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-muted-foreground">
                  <BarChart3 className="w-5 h-5" />
                  Usage Insights Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {usageAnalysis.usage_insights.most_common_use && (
                    <div className="p-3 bg-surface-low rounded-lg">
                      <div className="font-medium text-sm text-muted-foreground">Most Common Use</div>
                      <div className="text-sm text-muted-foreground break-words" style={{ overflowWrap: 'anywhere' }}>{fixMissingSpaces(usageAnalysis.usage_insights.most_common_use)}</div>
                    </div>
                  )}
                  
                  {usageAnalysis.usage_insights.typical_frequency && (
                    <div className="p-3 bg-surface-low rounded-lg">
                      <div className="font-medium text-sm text-muted-foreground">Typical Frequency</div>
                      <div className="text-sm text-muted-foreground break-words" style={{ overflowWrap: 'anywhere' }}>{fixMissingSpaces(usageAnalysis.usage_insights.typical_frequency)}</div>
                    </div>
                  )}
                  
                  {usageAnalysis.usage_insights.primary_user_group && (
                    <div className="p-3 bg-surface-low rounded-lg">
                      <div className="font-medium text-sm text-muted-foreground">Primary User Group</div>
                      <div className="text-sm text-muted-foreground break-words" style={{ overflowWrap: 'anywhere' }}>{fixMissingSpaces(usageAnalysis.usage_insights.primary_user_group)}</div>
                    </div>
                  )}
                  
                  {usageAnalysis.usage_insights.ideal_application && (
                    <div className="p-3 bg-surface-low rounded-lg">
                      <div className="font-medium text-sm text-muted-foreground">Ideal Application</div>
                      <div className="text-sm text-muted-foreground break-words" style={{ overflowWrap: 'anywhere' }}>{fixMissingSpaces(usageAnalysis.usage_insights.ideal_application)}</div>
                    </div>
                  )}
                  
                  {usageAnalysis.usage_insights.usage_evolution && (
                    <div className="p-3 bg-surface-low rounded-lg md:col-span-2">
                      <div className="font-medium text-sm text-muted-foreground">Usage Evolution</div>
                      <div className="text-sm text-muted-foreground break-words" style={{ overflowWrap: 'anywhere' }}>{fixMissingSpaces(usageAnalysis.usage_insights.usage_evolution)}</div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Always show Primary Use Cases section */}
          <EnhancedAnalysisSection
            title="Primary Use Cases"
            icon={<Users className="w-5 h-5 text-blue-500" />}
            items={usageAnalysis?.data?.primary_use_cases || usageAnalysis.primary_use_cases || []}
            type="usage"
          />
          
          {/* Usage Frequency section - NEW */}
          {((usageAnalysis?.data?.usage_frequency && usageAnalysis.data.usage_frequency.length > 0) || 
            (usageAnalysis.usage_frequency && usageAnalysis.usage_frequency.length > 0)) && (
            <EnhancedAnalysisSection
              title="Usage Frequency"
              icon={<BarChart3 className="w-5 h-5 text-green-500" />}
              items={usageAnalysis?.data?.usage_frequency || usageAnalysis.usage_frequency || []}
              type="usage"
            />
          )}
          
          {/* Always show Usage Contexts section */}
          <EnhancedAnalysisSection
            title="Usage Contexts"
            icon={<Target className="w-5 h-5 text-blue-500" />}
            items={usageAnalysis?.data?.usage_contexts || usageAnalysis.usage_contexts || []}
            type="usage"
          />
          
          {/* User Demographics section - NEW */}
          {((usageAnalysis?.data?.user_demographics && usageAnalysis.data.user_demographics.length > 0) || 
            (usageAnalysis.user_demographics && usageAnalysis.user_demographics.length > 0)) && (
            <EnhancedAnalysisSection
              title="User Demographics"
              icon={<Users className="w-5 h-5 text-purple-500" />}
              items={usageAnalysis?.data?.user_demographics || usageAnalysis.user_demographics || []}
              type="usage"
            />
          )}
          
          {/* Application Scenarios section - NEW */}
          {((usageAnalysis?.data?.application_scenarios && usageAnalysis.data.application_scenarios.length > 0) || 
            (usageAnalysis.application_scenarios && usageAnalysis.application_scenarios.length > 0)) && (
            <EnhancedAnalysisSection
              title="Application Scenarios"
              icon={<Target className="w-5 h-5 text-muted-foreground" />}
              items={usageAnalysis?.data?.application_scenarios || usageAnalysis.application_scenarios || []}
              type="usage"
            />
          )}
          
          {/* Always show Customer Segments section */}
          <EnhancedAnalysisSection
            title="Customer Segments"
            icon={<Users className="w-5 h-5 text-purple-500" />}
            items={usageAnalysis?.data?.customer_segments || usageAnalysis.customer_segments || []}
            type="usage"
          />

          {/* Show message when limited usage data is available */}
          {(!usageAnalysis.usage_contexts || usageAnalysis.usage_contexts.length === 0) &&
           (!usageAnalysis.customer_segments || usageAnalysis.customer_segments.length === 0) &&
           (!usageAnalysis.usage_frequency || usageAnalysis.usage_frequency.length === 0) &&
           (!usageAnalysis.user_demographics || usageAnalysis.user_demographics.length === 0) &&
           (!usageAnalysis.application_scenarios || usageAnalysis.application_scenarios.length === 0) &&
           (usageAnalysis.primary_use_cases && usageAnalysis.primary_use_cases.length > 0) && (
            <Card className="border-surface-high bg-surface-lowest">
              <CardContent className="p-4">
                <div className="text-center text-muted-foreground">
                  <Target className="w-6 h-6 mx-auto mb-2" />
                  <div className="font-medium">Limited Usage Analysis Available</div>
                  <div className="text-sm">Basic usage patterns identified. Additional context may be available in customer reviews.</div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="buyer_intent" className="space-y-6 mt-4">
          {buyerIntentAnalysis.purchase_intelligence && (
            <Card className="border-surface-high bg-surface-lowest">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-muted-foreground">
                  <Target className="w-5 h-5" />
                  Purchase Intelligence Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-3 bg-surface-low rounded-lg">
                    <div className="font-medium text-sm text-muted-foreground">Top Purchase Driver</div>
                    <div className="text-sm text-muted-foreground break-words" style={{ overflowWrap: 'anywhere' }}>
                      {fixMissingSpaces(buyerIntentAnalysis.purchase_intelligence.top_purchase_driver || 'Quality and performance')}
                    </div>
                  </div>
                  <div className="p-3 bg-surface-low rounded-lg">
                    <div className="font-medium text-sm text-muted-foreground">Most Influential Factor</div>
                    <div className="text-sm text-muted-foreground break-words" style={{ overflowWrap: 'anywhere' }}>
                      {fixMissingSpaces(buyerIntentAnalysis.purchase_intelligence.most_influential_factor || 'Product effectiveness')}
                    </div>
                  </div>
                  <div className="p-3 bg-surface-low rounded-lg">
                    <div className="font-medium text-sm text-muted-foreground">Primary Problem Solved</div>
                    <div className="text-sm text-muted-foreground break-words" style={{ overflowWrap: 'anywhere' }}>
                      {fixMissingSpaces(buyerIntentAnalysis.purchase_intelligence.primary_problem_solved || 'Customer need fulfillment')}
                    </div>
                  </div>
                  <div className="p-3 bg-surface-low rounded-lg">
                    <div className="font-medium text-sm text-muted-foreground">Typical Buyer Profile</div>
                    <div className="text-sm text-muted-foreground break-words" style={{ overflowWrap: 'anywhere' }}>
                      {fixMissingSpaces(buyerIntentAnalysis.purchase_intelligence.typical_buyer_profile || 'Practical users')}
                    </div>
                  </div>
                  {buyerIntentAnalysis.purchase_intelligence.competitive_differentiator && (
                    <div className="p-3 bg-surface-low rounded-lg md:col-span-2">
                      <div className="font-medium text-sm text-muted-foreground">Competitive Differentiator</div>
                      <div className="text-sm text-muted-foreground break-words" style={{ overflowWrap: 'anywhere' }}>
                        {fixMissingSpaces(buyerIntentAnalysis.purchase_intelligence.competitive_differentiator)}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          <EnhancedAnalysisSection
            title="Purchase Motivations"
            icon={<Target className="w-5 h-5 text-muted-foreground" />}
            items={buyerIntentAnalysis?.data?.purchase_motivations || buyerIntentAnalysis.purchase_motivations || []}
            type="intent"
          />
          
          {((buyerIntentAnalysis?.data?.decision_factors && buyerIntentAnalysis.data.decision_factors.length > 0) ||
            (buyerIntentAnalysis.decision_factors && buyerIntentAnalysis.decision_factors.length > 0)) && (
            <EnhancedAnalysisSection
              title="Decision Factors"
              icon={<BarChart3 className="w-5 h-5 text-muted-foreground" />}
              items={buyerIntentAnalysis?.data?.decision_factors || buyerIntentAnalysis.decision_factors || []}
              type="intent"
            />
          )}
          
          {((buyerIntentAnalysis?.data?.research_behavior && buyerIntentAnalysis.data.research_behavior.length > 0) ||
            (buyerIntentAnalysis.research_behavior && buyerIntentAnalysis.research_behavior.length > 0)) && (
            <EnhancedAnalysisSection
              title="Research Behavior"
              icon={<Search className="w-5 h-5 text-muted-foreground" />}
              items={buyerIntentAnalysis?.data?.research_behavior || buyerIntentAnalysis.research_behavior || []}
              type="intent"
            />
          )}
          
          {((buyerIntentAnalysis?.data?.competitive_considerations && buyerIntentAnalysis.data.competitive_considerations.length > 0) ||
            (buyerIntentAnalysis.competitive_considerations && buyerIntentAnalysis.competitive_considerations.length > 0)) && (
            <EnhancedAnalysisSection
              title="Competitive Considerations"
              icon={<TrendingUp className="w-5 h-5 text-muted-foreground" />}
              items={buyerIntentAnalysis?.data?.competitive_considerations || buyerIntentAnalysis.competitive_considerations || []}
              type="intent"
            />
          )}
          
          {((buyerIntentAnalysis?.data?.buyer_personas && buyerIntentAnalysis.data.buyer_personas.length > 0) ||
            (buyerIntentAnalysis.buyer_personas && buyerIntentAnalysis.buyer_personas.length > 0)) && (
            <EnhancedAnalysisSection
              title="Buyer Personas"
              icon={<Users className="w-5 h-5 text-muted-foreground" />}
              items={buyerIntentAnalysis?.data?.buyer_personas || buyerIntentAnalysis.buyer_personas || []}
              type="intent"
            />
          )}
          
          {((buyerIntentAnalysis?.data?.intent_signals && buyerIntentAnalysis.data.intent_signals.length > 0) ||
            (buyerIntentAnalysis.intent_signals && buyerIntentAnalysis.intent_signals.length > 0)) && (
            <EnhancedAnalysisSection
              title="Intent Signals"
              icon={<ShoppingCart className="w-5 h-5 text-muted-foreground" />}
              items={buyerIntentAnalysis?.data?.intent_signals || buyerIntentAnalysis.intent_signals || []}
              type="intent"
            />
          )}
        </TabsContent>
      </Tabs>

      {/* Enhanced Review Modal */}
      <EnhancedReviewModal
        isOpen={isModalOpen}
        onClose={closeModal}
        reviews={selectedReviews}
        context={modalContext}
      />
    </div>
  );
}

// Helper functions
function getAnalysisKey(type: string) {
  switch (type) {
    case 'positive': return 'purchase_drivers';
    case 'negative': return 'unmet_expectations';
    case 'usage': return 'primary_use_cases';
    case 'intent': return 'purchase_motivations';
    default: return 'purchase_drivers';
  }
}

function getItemTitle(item: any, type: string) {
  let title: string;
  switch (type) {
    case 'positive':
      title = item.reason || item.feature || item.value_aspect || item.highlight || item.pattern || 'Positive Insight';
      break;
    case 'negative':
      title = item.expectation || item.defect || item.failure_scenario || item.concern || item.defect_type || item.issue || item.pattern || 'Negative Insight';
      break;
    case 'usage':
      title = item.use_case || item.frequency_pattern || item.context || item.user_type || item.scenario || item.segment || item.persona_type || 'Usage Pattern';
      break;
    case 'intent':
      title = item.motivation || item.factor || item.research_method || item.comparison_factor || item.persona_type || item.signal || 'Intent Signal';
      break;
    default:
      title = 'Analysis Item';
  }
  return fixMissingSpaces(title);
}

function getItemDescription(item: any, type: string) {
  const desc = item.description || item.explanation || item.details || '';
  return fixMissingSpaces(desc);
}

function getItemMetric(item: any, type: string) {
  const mentionCount = item.mention_count || item.frequency_mentioned || item.frequency || 0;
  return `${mentionCount} mentions`;
}

function getItemBadges(item: any, type: string) {
  const badges = [];
  
  // Mention count badge
  const mentionCount = item.mention_count || item.frequency_mentioned || item.frequency || 0;
  if (mentionCount > 0) {
    badges.push(
      <Badge key="mentions" variant="outline" className="text-xs" title={`Found in ${mentionCount} reviews across the dataset`}>
        {mentionCount} mentions
      </Badge>
    );
  }
  
  // Impact level badge
  if (item.impact_level) {
    const color = getImpactColor(item.impact_level);
    badges.push(
      <Badge key="impact" variant="outline" className={`text-xs ${color}`}>
        {item.impact_level}
      </Badge>
    );
  }
  
  // Satisfaction level badge
  if (item.satisfaction_level) {
    badges.push(
      <Badge key="satisfaction" variant="outline" className="text-xs text-muted-foreground">
        {item.satisfaction_level}
      </Badge>
    );
  }
  
  // Disappointment level badge
  if (item.disappointment_level) {
    badges.push(
      <Badge key="disappointment" variant="outline" className="text-xs text-muted-foreground">
        {item.disappointment_level}
      </Badge>
    );
  }
  
  // Urgency level badge (buyer intent)
  if (item.urgency_level) {
    badges.push(
      <Badge key="urgency" variant="outline" className="text-xs text-muted-foreground">
        {item.urgency_level}
      </Badge>
    );
  }
  
  // Decision impact badge (buyer intent)
  if (item.decision_impact) {
    badges.push(
      <Badge key="decision" variant="outline" className="text-xs text-muted-foreground">
        {item.decision_impact}
      </Badge>
    );
  }
  
  // Influence strength badge (decision factors)
  if (item.influence_strength) {
    badges.push(
      <Badge key="influence" variant="outline" className="text-xs text-muted-foreground">
        {item.influence_strength}
      </Badge>
    );
  }
  
  // Research depth badge (research behavior)
  if (item.research_depth) {
    badges.push(
      <Badge key="research" variant="outline" className="text-xs text-muted-foreground">
        {item.research_depth}
      </Badge>
    );
  }
  
  // Decision timeframe badge (research behavior)
  if (item.decision_timeframe) {
    badges.push(
      <Badge key="timeframe" variant="outline" className="text-xs text-muted-foreground">
        {item.decision_timeframe}
      </Badge>
    );
  }
  
  // Decision style badge (buyer personas)
  if (item.decision_style) {
    badges.push(
      <Badge key="style" variant="outline" className="text-xs text-muted-foreground">
        {item.decision_style}
      </Badge>
    );
  }
  
  // Popularity badge (usage analysis)
  if (item.popularity) {
    badges.push(
      <Badge key="popularity" variant="outline" className="text-xs text-muted-foreground">
        {item.popularity}
      </Badge>
    );
  }
  
  // Success rate badge (usage analysis)
  if (item.success_rate) {
    badges.push(
      <Badge key="success" variant="outline" className="text-xs text-muted-foreground">
        {item.success_rate}
      </Badge>
    );
  }
  
  // Severity badge (negative analysis)
  if (item.severity) {
    badges.push(
      <Badge key="severity" variant="outline" className="text-xs text-muted-foreground">
        {item.severity}
      </Badge>
    );
  }
  
  // Frequency badge (negative analysis)
  if (item.frequency) {
    badges.push(
      <Badge key="frequency" variant="outline" className="text-xs text-muted-foreground">
        {item.frequency}
      </Badge>
    );
  }
  
  // Impact badge (usage failures)
  if (item.impact) {
    badges.push(
      <Badge key="impact" variant="outline" className="text-xs text-muted-foreground">
        {item.impact}
      </Badge>
    );
  }
  
  // Price sensitivity badge (value concerns)
  if (item.price_sensitivity) {
    badges.push(
      <Badge key="price_sensitivity" variant="outline" className="text-xs text-muted-foreground">
        Price Sensitivity: {item.price_sensitivity}
      </Badge>
    );
  }
  
  // Time period badge (usage frequency)
  if (item.time_period) {
    badges.push(
      <Badge key="time_period" variant="outline" className="text-xs text-muted-foreground">
        {item.time_period}
      </Badge>
    );
  }
  
  // User commitment badge (usage frequency)
  if (item.user_commitment) {
    badges.push(
      <Badge key="user_commitment" variant="outline" className="text-xs text-muted-foreground">
        Commitment: {item.user_commitment}
      </Badge>
    );
  }
  
  // Environment badge (usage contexts)
  if (item.environment) {
    badges.push(
      <Badge key="environment" variant="outline" className="text-xs text-muted-foreground">
        {item.environment}
      </Badge>
    );
  }
  
  // Timing badge (usage contexts)
  if (item.timing) {
    badges.push(
      <Badge key="timing" variant="outline" className="text-xs text-muted-foreground">
        {item.timing}
      </Badge>
    );
  }
  
  // Age group badge (user demographics)
  if (item.age_group) {
    badges.push(
      <Badge key="age_group" variant="outline" className="text-xs text-muted-foreground">
        {item.age_group}
      </Badge>
    );
  }
  
  // Experience level badge (user demographics)
  if (item.experience_level) {
    badges.push(
      <Badge key="experience_level" variant="outline" className="text-xs text-muted-foreground">
        {item.experience_level}
      </Badge>
    );
  }
  
  // Complexity badge (application scenarios)
  if (item.complexity) {
    badges.push(
      <Badge key="complexity" variant="outline" className="text-xs text-muted-foreground">
        {item.complexity}
      </Badge>
    );
  }
  
  // Duration badge (application scenarios)
  if (item.duration) {
    badges.push(
      <Badge key="duration" variant="outline" className="text-xs text-muted-foreground">
        {item.duration}
      </Badge>
    );
  }
  
  return badges;
}

function getImpactColor(level: string) {
  switch (level?.toLowerCase()) {
    case 'critical': return 'text-red-600 border-red-300';
    case 'high': return 'text-red-500 border-red-200';
    case 'medium': return 'text-keplo-accent border-keplo-accent';
    case 'low': return 'text-muted-foreground border-surface-bright';
    default: return 'text-muted-foreground border-surface-bright';
  }
}