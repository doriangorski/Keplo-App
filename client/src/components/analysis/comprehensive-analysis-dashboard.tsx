import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Star, Copy, AlertTriangle, TrendingUp, Users, Target, Lightbulb, Bug, BarChart3, Download, Grid3X3, Package, Trophy, Video, RefreshCw, Search, Send, CheckCircle, XCircle, Globe, MessageSquare, ShoppingCart } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { N8NReviewAnalysisSection } from "./N8NReviewAnalysisSection";
import { RawReviewsSection } from "./RawReviewsSection";
import { PriorityActionsSection } from "./PriorityActionsSection";
import { DeepResearchSection } from "./DeepResearchSection";
import { ContentPlanSection } from "./ContentPlanSection";
import { DemographicsSection } from "./DemographicsSection";
import { RufusAnalysisSection } from "./RufusAnalysisSection";
import FeatureMatrixSection from "./FeatureMatrixSection";
import ComprehensiveReviewAnalysisEnhanced from "./comprehensive-review-analysis-enhanced";
import { CompetitorsSection } from "./CompetitorsSection";
import { KeywordResearchSection } from "./KeywordResearchSection";
import { useToast } from "@/hooks/use-toast";
import { SummarySection } from "./SummarySection";
import { AnalysisChatbot } from "./analysis-chatbot";
import { ErrorReportModal } from "@/components/ui/error-report-modal";
import { VideoRequestDialog } from "./video-request-dialog";
import { VideoStoryboardLoading } from "./video-storyboard-loading";
import { VideoStoryboardViewer } from "./video-storyboard-viewer";

import { CreateBriefButton } from "@/components/ui/create-brief-button";

import { useAuth } from "@/hooks/useAuth";
import { useWebSocket } from "@/hooks/useWebSocket";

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

interface ComprehensiveAnalysisDashboardProps {
  analysis: any;
  isSharedView?: boolean;
  isAdminView?: boolean;
  isDemoAnalysis?: boolean;
  isAiClubMember?: boolean;
}

function IncompleteAnalysisSection({ analysis, isSharedView, isRestartEligible, retryCount, handleRetryAnalysis, retryAnalysisMutation }: {
  analysis: any;
  isSharedView: boolean;
  isRestartEligible: boolean;
  retryCount: number;
  handleRetryAnalysis: () => void;
  retryAnalysisMutation: any;
}) {
  const [ticketSubmitted, setTicketSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const handleSubmitTicket = async () => {
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/analyses/${analysis.id}/support-ticket`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ reason: "Incomplete analysis — user requested review" }),
      });
      if (res.ok) {
        setTicketSubmitted(true);
        toast({ title: "Ticket Submitted", description: "Our support team will review your analysis and get back to you." });
      } else {
        throw new Error("Failed to submit");
      }
    } catch {
      toast({ title: "Error", description: "Could not submit the ticket. Please try again.", variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="keplo-section">
      <div className="keplo-card border border-amber-500/30">
        <div className="p-6 md:p-8">
          <div className="text-center mb-6">
            <div className="flex justify-center mb-4">
              <div className="w-12 h-12 rounded-full bg-amber-500/20 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-amber-400" />
              </div>
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Analysis Data Incomplete</h3>
            <p className="text-on-surface-variant max-w-md mx-auto mb-5">
              We couldn't retrieve the full analysis data for this product. This is usually caused by one of the following:
            </p>

            <div className="max-w-sm mx-auto text-left space-y-2.5">
              <div className="flex items-start gap-2.5">
                <XCircle className="w-4 h-4 mt-0.5 text-amber-400 flex-shrink-0" />
                <p className="text-sm text-on-surface">Wrong ASIN entered</p>
              </div>
              <div className="flex items-start gap-2.5">
                <Globe className="w-4 h-4 mt-0.5 text-amber-400 flex-shrink-0" />
                <p className="text-sm text-on-surface">Wrong marketplace selected</p>
              </div>
              <div className="flex items-start gap-2.5">
                <Search className="w-4 h-4 mt-0.5 text-amber-400 flex-shrink-0" />
                <p className="text-sm text-on-surface">Hero product is too weak to find competitors</p>
              </div>
              <div className="flex items-start gap-2.5">
                <MessageSquare className="w-4 h-4 mt-0.5 text-amber-400 flex-shrink-0" />
                <p className="text-sm text-on-surface">Not enough reviews on the product</p>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center gap-3">
            {!isSharedView && isRestartEligible && (
              <div className="flex flex-col items-center gap-2">
                <Button
                  onClick={handleRetryAnalysis}
                  disabled={retryAnalysisMutation.isPending}
                  className="bg-[var(--keplo-accent)] text-black hover:bg-[#e5b832] font-semibold px-6 py-2"
                >
                  {retryAnalysisMutation.isPending ? (
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <RefreshCw className="w-4 h-4 mr-2" />
                  )}
                  Restart Analysis
                </Button>
                <p className="text-xs text-muted-foreground">No additional tokens will be charged for restarting.</p>
              </div>
            )}

            {!isSharedView && !ticketSubmitted && (
              <Button
                onClick={handleSubmitTicket}
                disabled={isSubmitting}
                variant="outline"
                className="border-amber-500/40 text-amber-400 hover:bg-amber-500/10 hover:text-amber-300 px-6 py-2"
              >
                {isSubmitting ? (
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Send className="w-4 h-4 mr-2" />
                )}
                Submit Ticket for Review
              </Button>
            )}

            {ticketSubmitted && (
              <div className="flex items-center gap-2 text-green-400 text-sm">
                <CheckCircle className="w-4 h-4" />
                <span>Ticket submitted — our team will review this analysis</span>
              </div>
            )}

            {!isSharedView && retryCount >= 3 && (
              <p className="text-sm text-on-surface-variant">
                Max retries reached. Please contact support at{" "}
                <a href="mailto:support@keplo.com" className="text-amber-400 hover:underline">support@keplo.com</a>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ComprehensiveAnalysisDashboard({ 
  analysis, 
  isSharedView = false, 
  isAdminView = false,
  isDemoAnalysis = false,
  isAiClubMember: propIsAiClubMember
}: ComprehensiveAnalysisDashboardProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const { subscribe } = useWebSocket();
  const [activeTab, setActiveTab] = useState<string>('');
  const [errorReportModalOpen, setErrorReportModalOpen] = useState(false);
  const [videoRequestDialogOpen, setVideoRequestDialogOpen] = useState(false);
  const [showStoryboardViewer, setShowStoryboardViewer] = useState(false);
  
  // Video storyboard state
  const [storyboardState, setStoryboardState] = useState<{
    isGenerating: boolean;
    storyboardId: number | null;
    purpose: string;
    orientation: string;
    duration: number;
  }>({
    isGenerating: false,
    storyboardId: null,
    purpose: '',
    orientation: 'horizontal',
    duration: 12
  });
  
  // Use prop value if provided (for demo), otherwise use user's actual membership
  const isAiClubMember = propIsAiClubMember !== undefined ? propIsAiClubMember : (user?.isAiClubMember || false);

  const retryCount = analysis.retryCount || 0;
  const isRestartEligible = ['failed', 'timeout', 'error'].includes(analysis.status) && retryCount < 3;

  const retryAnalysisMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/analyses/${analysis.id}/restart`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: "Failed to restart analysis" }));
        throw new Error(err.message || "Failed to restart analysis");
      }
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/analyses"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analyses/completion-status"] });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      toast({
        title: "Analysis Restarted",
        description: `Attempt ${data.retryCount || (retryCount + 1)} of 3 — your analysis is being reprocessed.`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Restart Failed",
        description: error.message || "Could not restart the analysis. Please try again later.",
        variant: "destructive",
      });
    },
  });

  const handleRetryAnalysis = () => {
    retryAnalysisMutation.mutate();
  };

  const [showRefreshConfirm, setShowRefreshConfirm] = useState(false);

  const reviewAmount = analysis.reviewAmount || (analysis.results as any)?.reviewAmount || 100;
  const refreshTokenCost = reviewAmount === 500 ? 5 : 1;

  const refreshAnalysisMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/analyses/${analysis.id}/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: "Failed to refresh analysis" }));
        throw new Error(err.message || "Failed to refresh analysis");
      }
      return res.json();
    },
    onSuccess: () => {
      setShowRefreshConfirm(false);
      queryClient.invalidateQueries({ queryKey: ["/api/analyses"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analyses/completion-status"] });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      toast({
        title: "Analysis Refreshing",
        description: "Your analysis is being re-run with the latest review data.",
      });
    },
    onError: (error: Error) => {
      setShowRefreshConfirm(false);
      toast({
        title: "Refresh Failed",
        description: error.message || "Could not refresh the analysis. Please try again later.",
        variant: "destructive",
      });
    },
  });

  // Set up WebSocket listener for video storyboard updates
  useEffect(() => {
    if (!storyboardState.isGenerating || !storyboardState.storyboardId) {
      return;
    }

    const unsubscribe = subscribe('video-storyboard-listener', (message: any) => {
      if (message.type === 'video_storyboard_update' && 
          message.storyboardId === storyboardState.storyboardId) {
        
        console.log('📹 Video storyboard update received:', message);
        
        if (message.status === 'completed') {
          // Hide loading screen and show completed storyboard
          setStoryboardState(prev => ({
            ...prev,
            isGenerating: false
          }));
          
          // Show the storyboard viewer
          setShowStoryboardViewer(true);
          
          toast({
            title: "Video Storyboard Ready!",
            description: "Your video storyboard has been generated successfully.",
          });
        } else if (message.status === 'failed') {
          // Handle error state
          setStoryboardState(prev => ({
            ...prev,
            isGenerating: false,
            storyboardId: null
          }));
          
          toast({
            title: "Storyboard Generation Failed",
            description: message.error || "An error occurred while generating your storyboard.",
            variant: "destructive",
          });
        }
      }
    });

    return () => {
      unsubscribe();
    };
  }, [storyboardState.isGenerating, storyboardState.storyboardId, subscribe]);

  // Parse results safely
  let results: any = {};
  try {
    results = typeof analysis.results === 'string' ? JSON.parse(analysis.results) : analysis.results || {};
  } catch (error) {
    console.error("Failed to parse analysis results:", error);
    results = {};
  }

  // Safe data extraction with fallbacks
  const safeGet = (obj: any, path: string, fallback: any = null) => {
    try {
      return path.split('.').reduce((curr, key) => curr?.[key], obj) || fallback;
    } catch {
      return fallback;
    }
  };

  // Extract JSON from markdown-wrapped N8N data with enhanced truncation handling
  const extractN8NJson = (data: any): any => {
    if (!data) return {};
    
    // If data has a 'text' field with markdown-wrapped JSON, extract it
    if (data.text && typeof data.text === 'string') {
      try {
        // Try complete JSON block first
        let jsonMatch = data.text.match(/```json\s*\n?([\s\S]*?)```/);
        
        // If no closing ```, extract everything after ```json (handle truncated data)
        if (!jsonMatch) {
          const startMatch = data.text.match(/```json\s*\n?([\s\S]*)/);
          if (startMatch) {
            jsonMatch = [null, startMatch[1]];
          }
        }
        
        if (jsonMatch && jsonMatch[1]) {
          let jsonStr = jsonMatch[1];
          
          // Handle truncated JSON by attempting to fix common truncation issues
          if (!jsonStr.trim().endsWith('}')) {
            // Try to find the last complete object or array
            let braceCount = 0;
            let lastValidIndex = -1;
            
            for (let i = 0; i < jsonStr.length; i++) {
              if (jsonStr[i] === '{') braceCount++;
              if (jsonStr[i] === '}') {
                braceCount--;
                if (braceCount === 0) {
                  lastValidIndex = i;
                }
              }
            }
            
            if (lastValidIndex > -1) {
              jsonStr = jsonStr.substring(0, lastValidIndex + 1);
            }
          }
          
          return JSON.parse(jsonStr);
        }
      } catch (error) {
        console.warn('Failed to parse complete JSON, trying partial extraction for content plan');
        
        // For content plan specifically, try to extract known sections from truncated text
        if (data.text.includes('strategy_focus') || data.text.includes('aplus_focus') || data.text.includes('bullets')) {
          try {
            const text = data.text;
            const result: any = {};
            
            // Extract strategy_focus
            const strategyMatch = text.match(/"strategy_focus":\s*{[^}]*}/);
            if (strategyMatch) {
              try {
                const strategyJson = `{${strategyMatch[0]}}`;
                const parsed = JSON.parse(strategyJson);
                result.strategy_focus = parsed.strategy_focus;
              } catch (e) {
                console.warn('Failed to parse strategy_focus');
              }
            }
            
            // Extract bullets array
            const bulletsMatch = text.match(/"bullets":\s*\[[^\]]*\]/);
            if (bulletsMatch) {
              try {
                const bulletsJson = `{${bulletsMatch[0]}}`;
                const parsed = JSON.parse(bulletsJson);
                result.bullets = parsed.bullets;
              } catch (e) {
                console.warn('Failed to parse bullets');
              }
            }
            
            // Extract aplus_focus (even if truncated)
            const aplusFocusStart = text.indexOf('"aplus_focus"');
            if (aplusFocusStart > -1) {
              try {
                // Extract everything from aplus_focus to end of available text
                const aplusText = text.substring(aplusFocusStart);
                const moduleMatches = aplusText.match(/"module_\d+":\s*{[^}]*}/g);
                
                if (moduleMatches && moduleMatches.length > 0) {
                  result.aplus_focus = {};
                  moduleMatches.forEach((match: string, index: number) => {
                    try {
                      const moduleJson = `{${match}}`;
                      const parsed = JSON.parse(moduleJson);
                      Object.assign(result.aplus_focus, parsed);
                    } catch (e) {
                      console.warn(`Failed to parse module ${index + 1}`);
                    }
                  });
                }
              } catch (e) {
                console.warn('Failed to extract aplus_focus modules');
              }
            }
            
            return Object.keys(result).length > 0 ? result : {};
          } catch (error) {
            console.warn('Partial extraction failed:', error);
            return {};
          }
        }
      }
    }
    
    // If it's already a parsed object, return as-is
    if (typeof data === 'object') {
      return data;
    }
    
    return {};
  };

  // Enhanced content plan extraction with fallback handling
  const extractContentPlan = (data: any): any => {
    // First try the enhanced N8N JSON extraction
    const extracted = extractN8NJson(data);
    if (extracted && Object.keys(extracted).length > 0) {
      return extracted;
    }
    
    // Fallback to direct data access
    if (data && typeof data === 'object') {
      return data;
    }
    
    return {};
  };

  const productTitle = safeGet(results, 'productInfo.title') || analysis.productTitle || analysis.asin;
  const productImageUrl = safeGet(results, 'productInfo.imageUrl') || analysis.productImageUrl;

  // Debug mode - set to true to always show Competitors tab
  const DEBUG_COMPETITORS = false;

  // Check if section has meaningful data
  const hasData = (section: any, sectionKey?: string): boolean => {
    // Debug mode: Always show competitors tab
    if (DEBUG_COMPETITORS && sectionKey === 'competitors') {
      console.log('🐛 DEBUG MODE: Forcing Competitors tab to show');
      return true;
    }

    if (!section) return false;
    if (sectionKey === 'kwResearch') {
      if (Array.isArray(section) && section.length > 0) {
        if (section[0]?.keyword_list?.length > 0) return true;
        if (section[0]?.data?.keywords?.length > 0) return true;
        if (section[0]?.keyword) return true;
      }
      if (section?.data?.keywords?.length > 0) return true;
      if (section?.keywords?.length > 0) return true;
      return false;
    }
    if (Array.isArray(section)) return section.length > 0;
    if (typeof section === 'object') {
      const alwaysShowSections = ['summary', 'reviewAnalysis', 'rawReviews', 'priorityActions', 'deepResearch', 'contentPlan', 'demographics', 'rufusAnalysis'];
      if (sectionKey && alwaysShowSections.includes(sectionKey) && Object.keys(section).length > 0) {
        return true;
      }
      
      if (Object.keys(section).some(key => [
        'summary', 'reviews', 'mustFix', 'quickWins', 'marketAnalysis', 'contentStrategy', 'primaryCustomer', 'rufusAccuracy',
        // Comprehensive analysis structure keys
        'analysis_results', 'buyer_intent_analysis', 'positive_analysis', 'negative_analysis', 'usage_analysis',
        // Research summary keys
        'why_people_buy', 'how_they_use', 'content_priorities', 'how_to_wow'
      ].includes(key))) {
        return true;
      }
      
      return Object.values(section).some(value => {
        if (Array.isArray(value)) return value.length > 0;
        if (typeof value === 'string') return value.trim().length > 0;
        if (typeof value === 'number') return value >= 0; // Allow 0 values
        return value !== null && value !== undefined;
      });
    }
    return true;
  };

  const isSectionMinimal = (sectionKey: string, data: any): boolean => {
    if (!data) return true;
    if (Array.isArray(data)) return data.length === 0;
    if (typeof data !== 'object') return false;

    if (sectionKey === 'contentPlan') {
      const defaultKeys = ['bullets', 'bullet_strategy', 'compliance_check', 'keywordResearch'];
      const contentKeys = ['strategy_focus', 'aplus_focus', 'title', 'main_image', 'listing_strategy', 'brand_story'];
      const keys = Object.keys(data).filter(k => !defaultKeys.includes(k));
      const hasKnownContent = contentKeys.some(k => data[k] && typeof data[k] === 'object' && Object.keys(data[k]).length > 0);
      const hasExtractedContent = keys.some(k => {
        const v = data[k];
        if (v === null || v === undefined) return false;
        if (typeof v === 'string' && v.trim() === '') return false;
        if (typeof v === 'object' && Object.keys(v).length === 0) return false;
        return true;
      });
      const hasBullets = Array.isArray(data.bullets) && data.bullets.length > 0;
      return !hasKnownContent && !hasExtractedContent && !hasBullets;
    }

    const values = Object.values(data);
    if (values.length === 0) return true;
    if (values.length <= 1) {
      return values.every(v => {
        if (v === null || v === undefined) return true;
        if (typeof v === 'string' && v.trim() === '') return true;
        if (Array.isArray(v) && v.length === 0) return true;
        if (typeof v === 'object' && Object.keys(v).length === 0) return true;
        return false;
      });
    }
    return values.every(v => v === null || v === undefined || (typeof v === 'string' && v.trim() === '') || (Array.isArray(v) && v.length === 0) || (typeof v === 'object' && v !== null && Object.keys(v).length === 0));
  };

  // Debug: Check what comprehensive analysis data we have
  console.log('🔍 COMPREHENSIVE ANALYSIS DEBUG:', {
    hasComprehensiveAnalysis: !!results.comprehensiveAnalysis,
    comprehensiveAnalysisKeys: results.comprehensiveAnalysis ? Object.keys(results.comprehensiveAnalysis) : null,
    hasN8nReviewAnalysis: !!results.n8nReviewAnalysis,
    n8nReviewAnalysisKeys: results.n8nReviewAnalysis ? Object.keys(results.n8nReviewAnalysis) : null,
    resultsKeys: results ? Object.keys(results) : null,
    hasAnalysisResults: !!results.analysis_results,
    analysisResultsKeys: results.analysis_results ? Object.keys(results.analysis_results) : null,
    resultsStructure: results
  });

  // Extract bullets data from N8N nested structure
  const extractBullets = (): any[] => {
    // Check for improved bulletPoints structure with keyword research (Analysis #2281+)
    if (results.bulletPoints?.data?.bullets && Array.isArray(results.bulletPoints.data.bullets)) {
      console.log('📊 Found improved bulletPoints.data.bullets structure');
      return results.bulletPoints.data.bullets;
    }
    
    // Check for nested bullets structure (Analysis #1409, #1410, #1411)
    if (results.bullets?.bullets && Array.isArray(results.bullets.bullets)) {
      return results.bullets.bullets;
    }
    
    // Check for flat bullets structure
    if (results.bullets && Array.isArray(results.bullets)) {
      return results.bullets;
    }
    
    // Check for bulletPoints/bulletpoints fields
    if (results.bulletPoints && Array.isArray(results.bulletPoints)) {
      return results.bulletPoints;
    }
    
    if (results.bulletpoints && Array.isArray(results.bulletpoints)) {
      return results.bulletpoints;
    }
    
    return [];
  };

  // Extract referencedReviews data from the new payload format
  const extractReferencedReviews = () => {
    // Check for referencedReviews in the main results object (new garlic press format)
    if (results.referencedReviews) {
      console.log('📊 Found referencedReviews data:', results.referencedReviews);
      return results.referencedReviews;
    }
    
    // For existing analyses, extract rawReviews.reviews array for Raw Reviews tab
    if (results.rawReviews?.reviews && Array.isArray(results.rawReviews.reviews)) {
      console.log('📊 Found rawReviews.reviews data for Raw Reviews tab:', results.rawReviews.reviews.length, 'reviews');
      return {
        reviews: results.rawReviews.reviews,
        totalReviewsCollected: results.rawReviews.totalReviewsCollected,
        averageRating: results.rawReviews.averageRating,
        ratings: results.rawReviews.ratings
      };
    }
    
    // Fallback to existing rawReviews extraction methods
    return extractN8NJson(results.rawReviews) || results.rawReviews || {};
  };

  // Transform bulletPoints.data from snake_case to camelCase for frontend compatibility
  const transformBulletPointsData = (bp: any) => {
    if (!bp) return undefined;
    
    return {
      productTitle: bp.product_title ? {
        text: bp.product_title.text || bp.product_title,
        characterCount: bp.product_title.character_count || bp.product_title.characterCount || bp.metadata?.title_character_count,
        primaryKeywords: bp.product_title.primary_keywords || bp.product_title.primaryKeywords || [],
        keywordVolumes: bp.product_title.keyword_volumes || bp.product_title.keywordVolumes || [],
        titleStructure: bp.product_title.title_structure ? {
          brand: bp.product_title.title_structure.brand,
          productType: bp.product_title.title_structure.product_type || bp.product_title.title_structure.productType,
          keyFeatures: bp.product_title.title_structure.key_features || bp.product_title.title_structure.keyFeatures,
          sizeQuantity: bp.product_title.title_structure.size_quantity || bp.product_title.title_structure.sizeQuantity,
          targetUse: bp.product_title.title_structure.target_use || bp.product_title.title_structure.targetUse,
        } : undefined,
      } : undefined,
      keywordAnalysis: bp.keyword_analysis ? {
        selectedKeywords: (bp.keyword_analysis.selected_keywords || []).map((k: any) => ({
          keyword: k.keyword,
          searchVolume: String(k.search_volume || k.searchVolume || ''),
          relevanceScore: String(k.relevance_score || k.relevanceScore || ''),
          usageLocation: k.usage_location || k.usageLocation || [],
          selectionReason: k.selection_reason || k.selectionReason || '',
        })),
        totalKeywordsUtilized: bp.keyword_analysis.total_keywords_utilized || bp.keyword_analysis.totalKeywordsUtilized || 0,
        highVolumeKeywordsUsed: bp.keyword_analysis.high_volume_keywords_used || bp.keyword_analysis.highVolumeKeywordsUsed || [],
        keywordCoverageScore: bp.keyword_analysis.keyword_coverage_score || bp.keyword_analysis.keywordCoverageScore || '',
      } : undefined,
      bulletStrategy: bp.bullet_strategy ? {
        primaryFocus: bp.bullet_strategy.primary_focus || bp.bullet_strategy.primaryFocus,
        keyBenefitsHighlighted: bp.bullet_strategy.key_benefits_highlighted || bp.bullet_strategy.keyBenefitsHighlighted || [],
        concernsAddressed: bp.bullet_strategy.concerns_addressed || bp.bullet_strategy.concernsAddressed || [],
        keywordsTargeted: bp.bullet_strategy.keywords_targeted || bp.bullet_strategy.keywordsTargeted || [],
      } : undefined,
      bullets: bp.bullets ? bp.bullets.map((b: any) => ({
        bullet: b.bullet || b.index || b.number,
        text: b.text,
        characterCount: b.character_count || b.characterCount,
        targets: b.targets,
        keyword: b.keyword,
        keywordSearchVolume: String(b.keyword_search_volume || b.keywordSearchVolume || b.search_volume || ''),
      })) : [],
      complianceCheck: bp.compliance_check ? {
        titleCompliant: bp.compliance_check.title_compliant !== undefined ? bp.compliance_check.title_compliant : bp.compliance_check.titleCompliant,
        noCompetitorMentions: bp.compliance_check.no_competitor_mentions !== undefined ? bp.compliance_check.no_competitor_mentions : bp.compliance_check.noCompetitorMentions,
        noWarrantyClaims: bp.compliance_check.no_warranty_claims !== undefined ? bp.compliance_check.no_warranty_claims : bp.compliance_check.noWarrantyClaims,
        noPriceReferences: bp.compliance_check.no_price_references !== undefined ? bp.compliance_check.no_price_references : bp.compliance_check.noPriceReferences,
        noReviewQuotes: bp.compliance_check.no_review_quotes !== undefined ? bp.compliance_check.no_review_quotes : bp.compliance_check.noReviewQuotes,
        amazonCompliant: bp.compliance_check.amazon_compliant !== undefined ? bp.compliance_check.amazon_compliant : bp.compliance_check.amazonCompliant,
      } : undefined,
      metadata: bp.metadata ? {
        processedAt: bp.metadata.processed_at || bp.metadata.processedAt,
        titleCharacterCount: bp.metadata.title_character_count || bp.metadata.titleCharacterCount,
        totalBullets: bp.metadata.total_bullets || bp.metadata.totalBullets,
        totalKeywords: bp.metadata.total_keywords || bp.metadata.totalKeywords,
        keywordsInTitle: bp.metadata.keywords_in_title || bp.metadata.keywordsInTitle,
        avgBulletCharacterCount: bp.metadata.avg_bullet_character_count || bp.metadata.avgBulletCharacterCount,
        validationSummary: bp.metadata.validation_summary ? {
          titleWithinLimit: bp.metadata.validation_summary.title_within_limit || bp.metadata.validation_summary.titleWithinLimit,
          bulletsWithinLimit: bp.metadata.validation_summary.bullets_within_limit || bp.metadata.validation_summary.bulletsWithinLimit,
          hasKeywords: bp.metadata.validation_summary.has_keywords || bp.metadata.validation_summary.hasKeywords,
          compliant: bp.metadata.validation_summary.compliant,
          hasTitle: bp.metadata.validation_summary.has_title || bp.metadata.validation_summary.hasTitle,
          hasBullets: bp.metadata.validation_summary.has_bullets || bp.metadata.validation_summary.hasBullets,
          complete: bp.metadata.validation_summary.complete,
        } : undefined,
        validationMessages: bp.metadata.validation_messages || bp.metadata.validationMessages || [],
      } : undefined,
    };
  };

  // Extract available sections with N8N data handling
  const sections = {
    reviewAnalysis: results.analysis_results || results.comprehensiveAnalysis || extractN8NJson(results.n8nReviewAnalysis) || results.n8nReviewAnalysis || {},
    rawReviews: extractReferencedReviews(),
    priorityActions: extractN8NJson(results.priorityActions) || results.priorityActions || {},
    deepResearch: extractN8NJson(results.deepResearch) || results.deepResearch || {},
    contentPlan: {
      ...extractContentPlan(results.contentPlan),
      bullets: extractBullets(),
      bullet_strategy: results.bullets?.bullet_strategy || results.bulletPoints?.data?.bullet_strategy,
      compliance_check: results.bullets?.compliance_check || results.bulletPoints?.data?.compliance_check,
      // Transform and include keyword research data from improved bulletPoints structure
      keywordResearch: transformBulletPointsData(results.bulletPoints?.data)
    },
    demographics: extractN8NJson(results.demographics) || results.demographics || {},
    rufusAnalysis: extractN8NJson(results.rufusAnalysis) || results.rufusAnalysis || {},
    summary: (() => {
      const hasSummaryKeys = (obj: any) => obj?.why_people_buy || obj?.how_they_use || obj?.main_purchase_barriers || obj?.content_priorities || obj?.how_to_wow;

      const raw = results.summary;
      if (Array.isArray(raw)) {
        const first = raw[0]?.research_summary;
        if (first && hasSummaryKeys(first)) return first;
        if (raw[0] && typeof raw[0] === 'object' && Object.keys(raw[0]).length > 0) return raw[0];
        return {};
      }
      if (raw?.research_summary) {
        if (hasSummaryKeys(raw.research_summary)) return raw.research_summary;
        if (typeof raw.research_summary === 'object' && Object.keys(raw.research_summary).length > 0) return raw.research_summary;
      }
      if (hasSummaryKeys(raw)) return raw;
      if (raw && typeof raw === 'object' && Object.keys(raw).length > 0) return raw;

      const topLevel = results.research_summary;
      if (topLevel?.research_summary) return topLevel.research_summary;
      if (hasSummaryKeys(topLevel)) return topLevel;

      const sources = [results.deepResearch, results.reviewAnalysis, results.analysis_results];
      for (const src of sources) {
        const parsed = extractN8NJson(src) || src;
        if (parsed) {
          const s = parsed.research_summary || parsed.summary;
          if (hasSummaryKeys(s)) return s;
        }
      }

      return {};
    })(),
    kwResearch: analysis.kwResearch || null,
    competitors: (analysis.competitors || []).map((comp: any) => ({
      asin: comp.asin,
      title: comp.title,
      imageUrl: comp.imageUrl || comp.image_url,  // Handle both camelCase and snake_case
      price: comp.price || comp.listing_price,
      rating: typeof comp.rating === 'number' ? comp.rating : parseFloat(comp.rating) || 0,
      reviewCount: comp.reviewCount || comp.number_of_ratings || 0,
      bestSellerRank: comp.bestSellerRank || comp.best_seller_rank,
      isPrimeEligible: comp.isPrimeEligible || comp.is_prime_eligible
    })) // Transform competitors data to match component interface
  };
  
  // Debug logging for improved bulletPoints structure
  if (results.bulletPoints?.data) {
    console.log('📊 Improved bulletPoints data found for analysis #' + analysis.id + ':', {
      hasProductTitle: !!results.bulletPoints.data.product_title,
      hasKeywordAnalysis: !!results.bulletPoints.data.keyword_analysis,
      bulletCount: results.bulletPoints.data.bullets?.length,
      keywordResearchExtracted: !!sections.contentPlan.keywordResearch,
      keywordResearchKeys: sections.contentPlan.keywordResearch ? Object.keys(sections.contentPlan.keywordResearch) : []
    });
  }

  // Extract rating distribution from N8N data structure
  const ratingDistribution = 
    safeGet(sections.rawReviews, 'ratings') ||
    safeGet(sections.reviewAnalysis, 'rating_distribution') ||
    safeGet(sections.reviewAnalysis, 'ratingDistribution') ||
    {};
  
  const ratingDistributionData = Object.entries(ratingDistribution)
    .map(([rating, count]) => ({ rating: Number(rating), count: Number(count) }))
    .sort((a, b) => a.rating - b.rating);

  // Determine which tabs to show
  const availableTabs = Object.entries(sections)
    .filter(([key, data]) => hasData(data, key))
    .map(([key]) => key);

  // Initialize active tab when component mounts - prioritize Actions tab
  useEffect(() => {
    if (!activeTab && availableTabs.length > 0) {
      // Prioritize tabs in order: Actions, Research, Demo, Rufus, Review Analysis, Competitors, Raw, Plan, AI
      const preferredOrder = ['summary', 'priorityActions', 'deepResearch', 'demographics', 'rufusAnalysis', 'reviewAnalysis', 'competitors', 'rawReviews', 'contentPlan'];
      const firstAvailable = preferredOrder.find(tab => availableTabs.includes(tab)) || availableTabs[0];
      setActiveTab(firstAvailable);
    }
  }, [activeTab, availableTabs]);

  const copyToClipboard = async (text: string, description: string) => {
    await navigator.clipboard.writeText(text);
    toast({
      title: "Copied!",
      description: `${description} copied to clipboard`,
    });
  };

  // CSV Export functionality - Complete N8N JSON transformation
  const exportToCSV = () => {
    try {
      const csvData = [];
      
      // Helper function to flatten nested objects into CSV rows
      const flattenObject = (obj: any, prefix = '', depth = 0): void => {
        if (depth > 10) return; // Prevent infinite recursion
        
        if (obj === null || obj === undefined) {
          csvData.push([prefix || 'N/A', 'N/A']);
          return;
        }

        if (Array.isArray(obj)) {
          if (obj.length === 0) {
            csvData.push([prefix || 'Array', 'Empty']);
            return;
          }
          
          obj.forEach((item, index) => {
            const arrayPrefix = prefix ? `${prefix}[${index}]` : `Item ${index + 1}`;
            if (typeof item === 'object' && item !== null) {
              csvData.push([arrayPrefix, '=== OBJECT START ===']);
              flattenObject(item, arrayPrefix, depth + 1);
              csvData.push([arrayPrefix, '=== OBJECT END ===']);
            } else {
              csvData.push([arrayPrefix, String(item || 'N/A')]);
            }
          });
          return;
        }

        if (typeof obj === 'object') {
          Object.entries(obj).forEach(([key, value]) => {
            const newPrefix = prefix ? `${prefix}.${key}` : key;
            
            if (value === null || value === undefined) {
              csvData.push([newPrefix, 'N/A']);
            } else if (typeof value === 'object') {
              csvData.push([newPrefix, '=== SECTION START ===']);
              flattenObject(value, newPrefix, depth + 1);
              csvData.push([newPrefix, '=== SECTION END ===']);
            } else {
              csvData.push([newPrefix, String(value)]);
            }
          });
          return;
        }

        // Primitive value
        csvData.push([prefix || 'Value', String(obj)]);
      };

      // Add analysis metadata first
      csvData.push(['ANALYSIS METADATA', '']);
      csvData.push(['Analysis ID', analysis.id]);
      csvData.push(['ASIN', analysis.asin]);
      csvData.push(['Marketplace', analysis.marketplace?.toUpperCase() || 'US']);
      csvData.push(['Product Title', productTitle || 'N/A']);
      csvData.push(['Product Image URL', productImageUrl || 'N/A']);
      csvData.push(['Created Date', new Date(analysis.createdAt).toLocaleDateString()]);
      csvData.push(['Status', analysis.status]);
      csvData.push(['User ID', analysis.userId]);
      csvData.push(['Webhook ID', analysis.webhookId || 'N/A']);
      if (analysis.errorMessage) {
        csvData.push(['Error Message', analysis.errorMessage]);
      }
      csvData.push(['', '']); // Empty row

      // Add complete N8N results data
      csvData.push(['N8N ANALYSIS RESULTS', '']);
      csvData.push(['Field Path', 'Value']);
      csvData.push(['', '']); // Empty row

      // Process the entire results object
      if (results && Object.keys(results).length > 0) {
        flattenObject(results, 'results');
      } else {
        csvData.push(['No Analysis Results', 'Analysis may still be processing or failed']);
      }

      // Add raw analysis data if different from results
      if (analysis.results && typeof analysis.results === 'string') {
        csvData.push(['', '']);
        csvData.push(['RAW ANALYSIS JSON', '']);
        csvData.push(['Raw Data', analysis.results]);
      }

      // Convert to CSV string with proper escaping
      const csvContent = csvData.map(row => 
        row.map(cell => {
          const cellStr = String(cell || '');
          // Escape quotes and wrap in quotes if contains comma, quote, or newline
          if (cellStr.includes(',') || cellStr.includes('"') || cellStr.includes('\n') || cellStr.includes('\r')) {
            return `"${cellStr.replace(/"/g, '""')}"`;
          }
          return cellStr;
        }).join(',')
      ).join('\n');

      // Create and download file
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      if (link.download !== undefined) {
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `complete_analysis_${analysis.id}_${analysis.asin}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }

      toast({
        title: "Complete Export Successful",
        description: "Full N8N analysis JSON exported to CSV",
      });

    } catch (error) {
      console.error('CSV export error:', error);
      toast({
        title: "Export Failed",
        description: "Failed to export complete analysis data",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="keplo-bg-gradient">
      <div className="keplo-container">
        {/* Analysis Header */}
        <div className="keplo-card p-4 md:p-6">
          <div className="flex flex-col gap-4">
            {/* Mobile-First Layout */}
            <div className="flex items-start gap-3 md:gap-4">
              {productImageUrl && (
                <img
                  src={productImageUrl}
                  alt={productTitle || analysis.asin}
                  className="w-16 h-16 md:w-20 md:h-20 object-cover border-2 border-keplo-accent rounded-lg flex-shrink-0"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                  }}
                />
              )}
              <div className="flex-1 min-w-0">
                <h1 className="text-lg md:text-xl font-bold text-white mb-2">Analysis Report #{analysis.id}</h1>
                <p className="text-sm md:text-base text-on-surface mb-3 line-clamp-2">
                  {productTitle || analysis.asin || "Product Analysis"}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={getAmazonUrl(analysis.asin, analysis.marketplace)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-keplo-accent text-black px-2 py-1 rounded text-xs font-medium hover:bg-keplo-accent transition-colors cursor-pointer"
                  >
                    ASIN: {analysis.asin}
                  </a>
                  <span className="border border-keplo-accent text-white bg-black/50 px-2 py-1 rounded text-xs">
                    {analysis.marketplace?.toUpperCase() || 'US'}
                  </span>
                </div>
              </div>
            </div>
            
            {/* Action Buttons Row */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              {!isSharedView && analysis.status === 'completed' && (
                <div className="flex-1">
                  <CreateBriefButton analysisId={analysis.id} />
                </div>
              )}
              
              <div className="flex gap-2 items-center">
                {!isSharedView && analysis.status === 'completed' && (
                  <button
                    onClick={() => setShowRefreshConfirm(true)}
                    disabled={refreshAnalysisMutation.isPending}
                    className="text-on-surface-variant hover:text-keplo-accent text-xs flex items-center gap-1 transition-colors disabled:opacity-50"
                    title={`Refresh analysis (${refreshTokenCost} token${refreshTokenCost > 1 ? 's' : ''})`}
                  >
                    <RefreshCw className={`w-3 h-3 ${refreshAnalysisMutation.isPending ? 'animate-spin' : ''}`} />
                    <span>Refresh</span>
                  </button>
                )}
                <button
                  onClick={exportToCSV}
                  className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-md text-white transition-colors"
                  style={{ background: 'var(--keplo-btn-success)' }}
                >
                  <Download className="w-3 h-3" />
                  <span className="hidden sm:inline">Export CSV</span>
                </button>
                {!isSharedView && (
                  <button
                    onClick={() => setErrorReportModalOpen(true)}
                    className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-md text-white transition-colors"
                    style={{ background: 'var(--keplo-error)' }}
                  >
                    <Bug className="w-3 h-3" />
                    <span className="hidden sm:inline">Report Error</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Custom Tab Navigation - Enhanced Active State */}
        <div className="flex w-full gap-1 mb-8 mt-8 overflow-x-auto">
          {/* 0. Summary */}
          {availableTabs.includes('summary') && (
            <button 
              onClick={() => setActiveTab('summary')}
              className={`flex-1 min-w-0 text-xs px-2 py-2 h-8 rounded border transition-all duration-200 flex items-center justify-center ${
                activeTab === 'summary' 
                  ? 'bg-[var(--keplo-accent)] text-black border-[var(--keplo-accent)] shadow-lg font-semibold' 
                  : 'bg-black text-white border-white/30 opacity-70 hover:opacity-100 hover:border-white/50 hover:bg-surface-base'
              }`}
            >
              <Lightbulb className="w-3 h-3 mr-1 flex-shrink-0" />
              <span className="truncate">Summary</span>
            </button>
          )}
          {/* 1. Actions */}
          {availableTabs.includes('priorityActions') && (
            <button 
              onClick={() => setActiveTab('priorityActions')}
              className={`flex-1 min-w-0 text-xs px-2 py-2 h-8 rounded border transition-all duration-200 flex items-center justify-center ${
                activeTab === 'priorityActions' 
                  ? 'bg-[var(--keplo-accent)] text-black border-[var(--keplo-accent)] shadow-lg font-semibold' 
                  : 'bg-black text-white border-white/30 opacity-70 hover:opacity-100 hover:border-white/50 hover:bg-surface-base'
              }`}
            >
              <Target className="w-3 h-3 mr-1 flex-shrink-0" />
              <span className="truncate">Actions</span>
            </button>
          )}
          {/* 2. Research */}
          {availableTabs.includes('deepResearch') && (
            <button 
              onClick={() => setActiveTab('deepResearch')}
              className={`flex-1 min-w-0 text-xs px-2 py-2 h-8 rounded border transition-all duration-200 flex items-center justify-center ${
                activeTab === 'deepResearch' 
                  ? 'bg-[var(--keplo-accent)] text-black border-[var(--keplo-accent)] shadow-lg font-semibold' 
                  : 'bg-black text-white border-white/30 opacity-70 hover:opacity-100 hover:border-white/50 hover:bg-surface-base'
              }`}
            >
              <TrendingUp className="w-3 h-3 mr-1 flex-shrink-0" />
              <span className="truncate">Research</span>
            </button>
          )}
          {/* 3. Demo */}
          {availableTabs.includes('demographics') && (
            <button 
              onClick={() => setActiveTab('demographics')}
              className={`flex-1 min-w-0 text-xs px-2 py-2 h-8 rounded border transition-all duration-200 flex items-center justify-center ${
                activeTab === 'demographics' 
                  ? 'bg-[var(--keplo-accent)] text-black border-[var(--keplo-accent)] shadow-lg font-semibold' 
                  : 'bg-black text-white border-white/30 opacity-70 hover:opacity-100 hover:border-white/50 hover:bg-surface-base'
              }`}
            >
              <Users className="w-3 h-3 mr-1 flex-shrink-0" />
              <span className="truncate">Demo</span>
            </button>
          )}
          {/* 4. Rufus */}
          {availableTabs.includes('rufusAnalysis') && (
            <button 
              onClick={() => setActiveTab('rufusAnalysis')}
              className={`flex-1 min-w-0 text-xs px-2 py-2 h-8 rounded border transition-all duration-200 flex items-center justify-center ${
                activeTab === 'rufusAnalysis' 
                  ? 'bg-[var(--keplo-accent)] text-black border-[var(--keplo-accent)] shadow-lg font-semibold' 
                  : 'bg-black text-white border-white/30 opacity-70 hover:opacity-100 hover:border-white/50 hover:bg-surface-base'
              }`}
            >
              <BarChart3 className="w-3 h-3 mr-1 flex-shrink-0" />
              <span className="truncate">Rufus</span>
            </button>
          )}
          {/* 5. Review Analysis */}
          {availableTabs.includes('reviewAnalysis') && (
            <button 
              onClick={() => setActiveTab('reviewAnalysis')}
              className={`flex-1 min-w-0 text-xs px-2 py-2 h-8 rounded border transition-all duration-200 flex items-center justify-center ${
                activeTab === 'reviewAnalysis' 
                  ? 'bg-[var(--keplo-accent)] text-black border-[var(--keplo-accent)] shadow-lg font-semibold' 
                  : 'bg-black text-white border-white/30 opacity-70 hover:opacity-100 hover:border-white/50 hover:bg-surface-base'
              }`}
            >
              <BarChart3 className="w-3 h-3 mr-1 flex-shrink-0" />
              <span className="truncate">Review Analysis</span>
            </button>
          )}
          {/* 6. Competitors (third to last) */}
          {availableTabs.includes('competitors') && (
            <button 
              onClick={() => setActiveTab('competitors')}
              className={`flex-1 min-w-0 text-xs px-2 py-2 h-8 rounded border transition-all duration-200 flex items-center justify-center ${
                activeTab === 'competitors' 
                  ? 'bg-[var(--keplo-accent)] text-black border-[var(--keplo-accent)] shadow-lg font-semibold' 
                  : 'bg-black text-white border-white/30 opacity-70 hover:opacity-100 hover:border-white/50 hover:bg-surface-base'
              }`}
            >
              <Trophy className="w-3 h-3 mr-1 flex-shrink-0" />
              <span className="truncate">Competitors</span>
            </button>
          )}
          {/* 7. Key Phrases */}
          {availableTabs.includes('kwResearch') && (
            <button 
              onClick={() => setActiveTab('kwResearch')}
              className={`flex-1 min-w-0 text-xs px-2 py-2 h-8 rounded border transition-all duration-200 flex items-center justify-center ${
                activeTab === 'kwResearch' 
                  ? 'bg-[var(--keplo-accent)] text-black border-[var(--keplo-accent)] shadow-lg font-semibold' 
                  : 'bg-black text-white border-white/30 opacity-70 hover:opacity-100 hover:border-white/50 hover:bg-surface-base'
              }`}
            >
              <Search className="w-3 h-3 mr-1 flex-shrink-0" />
              <span className="truncate">Key Phrases</span>
            </button>
          )}
          {/* 8. Plan */}
          {availableTabs.includes('contentPlan') && (
            <button 
              onClick={() => setActiveTab('contentPlan')}
              className={`flex-1 min-w-0 text-xs px-2 py-2 h-8 rounded border transition-all duration-200 flex items-center justify-center ${
                activeTab === 'contentPlan' 
                  ? 'bg-[var(--keplo-accent)] text-black border-[var(--keplo-accent)] shadow-lg font-semibold' 
                  : 'bg-black text-white border-white/30 opacity-70 hover:opacity-100 hover:border-white/50 hover:bg-surface-base'
              }`}
            >
              <Lightbulb className="w-3 h-3 mr-1 flex-shrink-0" />
              <span className="truncate">Plan</span>
            </button>
          )}
          {/* 8. Raw Review */}
          {availableTabs.includes('rawReviews') && (
            <button 
              onClick={() => setActiveTab('rawReviews')}
              className={`flex-1 min-w-0 text-xs px-2 py-2 h-8 rounded border transition-all duration-200 flex items-center justify-center ${
                activeTab === 'rawReviews' 
                  ? 'bg-[var(--keplo-accent)] text-black border-[var(--keplo-accent)] shadow-lg font-semibold' 
                  : 'bg-black text-white border-white/30 opacity-70 hover:opacity-100 hover:border-white/50 hover:bg-surface-base'
              }`}
            >
              <span className="truncate">Raw</span>
            </button>
          )}
          {/* 9. AI */}
          {!isSharedView && availableTabs.length > 0 && (
            <button 
              onClick={() => setActiveTab('chat')}
              className={`flex-1 min-w-0 text-xs px-2 py-2 h-8 rounded border transition-all duration-200 flex items-center justify-center ${
                activeTab === 'chat' 
                  ? 'bg-[var(--keplo-accent)] text-black border-[var(--keplo-accent)] shadow-lg font-semibold' 
                  : 'bg-black text-white border-white/30 opacity-70 hover:opacity-100 hover:border-white/50 hover:bg-surface-base'
              }`}
            >
              <span className="truncate">AI</span>
            </button>
          )}
        </div>

        {/* Tab Content */}
        {activeTab === 'summary' && availableTabs.includes('summary') && (
          <div className="keplo-section">
            {isSectionMinimal('summary', sections.summary) && (
              <div className="mb-3 px-4 py-2 rounded border border-amber-500/20 bg-amber-500/5 flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                <p className="text-xs text-on-surface-variant">Some data in this section may be incomplete. If this persists, try restarting the analysis.</p>
              </div>
            )}
            <SummarySection data={sections.summary} />
          </div>
        )}

        {activeTab === 'competitors' && availableTabs.includes('competitors') && (
          <div className="keplo-section">
            {isSectionMinimal('competitors', sections.competitors) && (
              <div className="mb-3 px-4 py-2 rounded border border-amber-500/20 bg-amber-500/5 flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                <p className="text-xs text-on-surface-variant">Some data in this section may be incomplete. If this persists, try restarting the analysis.</p>
              </div>
            )}
            <CompetitorsSection 
              competitors={sections.competitors} 
              marketplace={analysis.marketplace}
            />
          </div>
        )}

        {activeTab === 'reviewAnalysis' && availableTabs.includes('reviewAnalysis') && (
          <div className="keplo-section">
            {isSectionMinimal('reviewAnalysis', sections.reviewAnalysis) && (
              <div className="mb-3 px-4 py-2 rounded border border-amber-500/20 bg-amber-500/5 flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                <p className="text-xs text-on-surface-variant">Some data in this section may be incomplete. If this persists, try restarting the analysis.</p>
              </div>
            )}
            <ComprehensiveReviewAnalysisEnhanced analysis={results} />
          </div>
        )}

        {activeTab === 'rawReviews' && availableTabs.includes('rawReviews') && (
          <div className="keplo-section">
            {isSectionMinimal('rawReviews', sections.rawReviews) && (
              <div className="mb-3 px-4 py-2 rounded border border-amber-500/20 bg-amber-500/5 flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                <p className="text-xs text-on-surface-variant">Some data in this section may be incomplete. If this persists, try restarting the analysis.</p>
              </div>
            )}
            <RawReviewsSection data={sections.rawReviews} />
          </div>
        )}

        {activeTab === 'priorityActions' && availableTabs.includes('priorityActions') && (
          <div className="keplo-section">
            {isSectionMinimal('priorityActions', sections.priorityActions) && (
              <div className="mb-3 px-4 py-2 rounded border border-amber-500/20 bg-amber-500/5 flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                <p className="text-xs text-on-surface-variant">Some data in this section may be incomplete. If this persists, try restarting the analysis.</p>
              </div>
            )}
            <PriorityActionsSection data={sections.priorityActions} />
          </div>
        )}

        {activeTab === 'deepResearch' && availableTabs.includes('deepResearch') && (
          <div className="keplo-section">
            {isSectionMinimal('deepResearch', sections.deepResearch) && (
              <div className="mb-3 px-4 py-2 rounded border border-amber-500/20 bg-amber-500/5 flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                <p className="text-xs text-on-surface-variant">Some data in this section may be incomplete. If this persists, try restarting the analysis.</p>
              </div>
            )}
            <DeepResearchSection data={sections.deepResearch} />
          </div>
        )}

        {activeTab === 'contentPlan' && availableTabs.includes('contentPlan') && (
          <div className="keplo-section">
            {isSectionMinimal('contentPlan', sections.contentPlan) && (
              <div className="mb-3 px-4 py-2 rounded border border-amber-500/20 bg-amber-500/5 flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                <p className="text-xs text-on-surface-variant">Some data in this section may be incomplete. If this persists, try restarting the analysis.</p>
              </div>
            )}
            <ContentPlanSection data={sections.contentPlan} />
          </div>
        )}

        {activeTab === 'demographics' && availableTabs.includes('demographics') && (
          <div className="keplo-section">
            {isSectionMinimal('demographics', sections.demographics) && (
              <div className="mb-3 px-4 py-2 rounded border border-amber-500/20 bg-amber-500/5 flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                <p className="text-xs text-on-surface-variant">Some data in this section may be incomplete. If this persists, try restarting the analysis.</p>
              </div>
            )}
            <DemographicsSection 
              data={sections.demographics} 
              isDemoAnalysis={isDemoAnalysis}
              isAiClubMember={isAiClubMember}
              analysisId={analysis.id}
            />
          </div>
        )}



        {activeTab === 'rufusAnalysis' && availableTabs.includes('rufusAnalysis') && (
          <div className="keplo-section">
            {isSectionMinimal('rufusAnalysis', sections.rufusAnalysis) && (
              <div className="mb-3 px-4 py-2 rounded border border-amber-500/20 bg-amber-500/5 flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                <p className="text-xs text-on-surface-variant">Some data in this section may be incomplete. If this persists, try restarting the analysis.</p>
              </div>
            )}
            <RufusAnalysisSection data={sections.rufusAnalysis} />
          </div>
        )}

        {activeTab === 'kwResearch' && availableTabs.includes('kwResearch') && (
          <div className="keplo-section">
            <KeywordResearchSection 
              data={sections.kwResearch}
              analyzedAsin={analysis.asin}
              marketplace={analysis.marketplace}
            />
          </div>
        )}

        {activeTab === 'chat' && !isSharedView && availableTabs.length > 0 && (
          <div className="keplo-section">
            <AnalysisChatbot analysisId={analysis.id} />
          </div>
        )}

        {availableTabs.length === 0 && (
          <IncompleteAnalysisSection
            analysis={analysis}
            isSharedView={isSharedView}
            isRestartEligible={isRestartEligible}
            retryCount={retryCount}
            handleRetryAnalysis={handleRetryAnalysis}
            retryAnalysisMutation={retryAnalysisMutation}
          />
        )}

        {showRefreshConfirm && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={() => setShowRefreshConfirm(false)}>
            <div className="bg-surface-low rounded-lg p-5 max-w-sm w-full" onClick={(e) => e.stopPropagation()}>
              <h3 className="text-white font-semibold text-base mb-2">Refresh Analysis?</h3>
              <p className="text-on-surface-variant text-sm mb-4">
                This will re-run the analysis for <span className="text-white font-medium">{analysis.asin}</span> with the latest review data. It will use <span className="text-keplo-accent font-medium">{refreshTokenCost} token{refreshTokenCost > 1 ? 's' : ''}</span>.
              </p>
              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => setShowRefreshConfirm(false)}
                  className="px-3 py-1.5 text-sm text-on-surface hover:text-white rounded transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => refreshAnalysisMutation.mutate()}
                  disabled={refreshAnalysisMutation.isPending}
                  className="px-3 py-1.5 text-sm font-medium rounded transition-colors disabled:opacity-50 flex items-center gap-1.5"
                  style={{ background: 'var(--keplo-accent)', color: '#000' }}
                >
                  {refreshAnalysisMutation.isPending ? (
                    <>
                      <RefreshCw className="w-3 h-3 animate-spin" />
                      Refreshing...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="w-3 h-3" />
                      Refresh
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Error Report Modal */}
        <ErrorReportModal
          isOpen={errorReportModalOpen}
          onClose={() => setErrorReportModalOpen(false)}
          analysisId={analysis.id}
          webhookId={analysis.webhookId}
          asin={analysis.asin}
        />

        {/* Video Request Dialog */}
        <VideoRequestDialog
          open={videoRequestDialogOpen}
          onOpenChange={setVideoRequestDialogOpen}
          analysisId={analysis.id.toString()}
          asin={analysis.asin}
          mainImageUrl={productImageUrl}
          onSuccess={(storyboardId, purpose, orientation, duration) => {
            // Set the storyboard generation state
            setStoryboardState({
              isGenerating: true,
              storyboardId,
              purpose,
              orientation,
              duration
            });
          }}
        />

        {/* Video Storyboard Loading Component */}
        {storyboardState.isGenerating && storyboardState.storyboardId && (
          <VideoStoryboardLoading
            storyboardId={storyboardState.storyboardId}
            analysisId={parseInt(analysis.id)}
            purpose={storyboardState.purpose}
            orientation={storyboardState.orientation}
            duration={storyboardState.duration}
          />
        )}

        {/* Video Storyboard Viewer Component */}
        {showStoryboardViewer && (
          <VideoStoryboardViewer
            analysisId={parseInt(analysis.id)}
            onClose={() => setShowStoryboardViewer(false)}
          />
        )}

      </div>
    </div>
  );
}