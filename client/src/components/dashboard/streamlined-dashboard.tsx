import React, { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

import { rateLimitHandler } from "@/utils/rate-limit-handler";
import { FeedbackModal } from "@/components/ui/feedback-modal";
import { SpecialWelcomeModal } from "@/components/ui/special-welcome-modal";
import { MainImageOptimiserComingSoonModal } from "@/components/ui/main-image-optimiser-coming-soon";
import { OutOfCreditsModal } from "@/components/ui/out-of-credits-modal";

import { 
  Plus,
  RotateCcw,
  CheckCircle,
  XCircle,
  Eye,
  RefreshCw,
  ChevronDown,
  Search,
  MoreVertical,
  Package,
  Calendar,
  AlertTriangle,
  MessageSquare,
  Trash2,
  BarChart3,
  Upload,
  FileText,
  ImageIcon,
  Trophy,
  ArrowRight,
  Users,
  FolderOpen,
  FolderPlus,
  Archive,
  FolderInput,
  Check,
  Filter,
  ArrowUp,
  ArrowDown,
  X
} from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useWebSocket } from "@/hooks/useWebSocket";
import { useAccountContext } from "@/contexts/AccountContext";
import { KeploPollsSection } from "@/components/polls/keplo-polls-section";
import { SupportTicketNotification } from "@/components/admin/SupportTicketNotification";

export function StreamlinedDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { subscribe } = useWebSocket();
  const { effectiveTokens, viewingAs } = useAccountContext();
  const [newAnalysisOpen, setNewAnalysisOpen] = useState(false);
  const [bulkUploadOpen, setBulkUploadOpen] = useState(false);
  const [mainImageOptimiserOpen, setMainImageOptimiserOpen] = useState(false);
  const [mainImageComingSoonOpen, setMainImageComingSoonOpen] = useState(false);
  const [outOfCreditsOpen, setOutOfCreditsOpen] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedMarketplace, setSelectedMarketplace] = useState("us");
  const [analyzeChildLevel, setAnalyzeChildLevel] = useState(false);
  const [newAsin, setNewAsin] = useState("");
  const [amazonUrl, setAmazonUrl] = useState("");
  const [useUrl, setUseUrl] = useState(false);
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [specialWelcomeOpen, setSpecialWelcomeOpen] = useState(false);
  const [reviewsWarningOpen, setReviewsWarningOpen] = useState(false);
  const [isCreatingAnalysis, setIsCreatingAnalysis] = useState(false);
  const [lastRequestTime, setLastRequestTime] = useState(0);
  const [reviewAmount, setReviewAmount] = useState<100 | 500>(100); // Default to 100 reviews
  
  // Main Image Optimiser states
  const [mainImageAsin, setMainImageAsin] = useState("");
  const [mainImageUrl, setMainImageUrl] = useState("");
  const [useMainImageUrl, setUseMainImageUrl] = useState(false);
  const [mainImageMarketplace, setMainImageMarketplace] = useState("us");
  const [isCreatingMainImage, setIsCreatingMainImage] = useState(false);

  // Bulk upload states
  const [bulkAsins, setBulkAsins] = useState("");
  const [bulkMarketplace, setBulkMarketplace] = useState("us");
  const [isBulkUploading, setIsBulkUploading] = useState(false);

  // Project Folders states
  const [selectedFolderId, setSelectedFolderId] = useState<number | null>(null);
  const [createFolderOpen, setCreateFolderOpen] = useState(false);
  const [editFolderOpen, setEditFolderOpen] = useState(false);
  const [editingFolder, setEditingFolder] = useState<any>(null);
  const [newFolderName, setNewFolderName] = useState("");
  const [newFolderDescription, setNewFolderDescription] = useState("");
  const [newFolderColor, setNewFolderColor] = useState("#6366f1");

  // Dashboard filter states
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [dateRangePreset, setDateRangePreset] = useState<string>("all");
  const [customDateStart, setCustomDateStart] = useState<string>("");
  const [customDateEnd, setCustomDateEnd] = useState<string>("");
  const [sortDirection, setSortDirection] = useState<"newest" | "oldest">("newest");

  // Fetch dashboard data with reduced polling to prevent server overload
  const { data: analysesResponse = { analyses: [], pagination: null }, isLoading } = useQuery({
    queryKey: ["/api/analyses", { viewingAs }],
    refetchInterval: 300000, // 5-minute refresh to reduce server load
  });
  
  // Extract analyses array from paginated response (backwards compatible with old format)
  const analyses = Array.isArray(analysesResponse) ? analysesResponse : (analysesResponse as any)?.analyses || [];

  // Mock demo items removed - users only see their own content

  // Query system status to check if analysis system is enabled
  const { data: systemStatus } = useQuery({
    queryKey: ["/api/system-status/analysis-enabled"],
    refetchInterval: 300000, // 5-minute refresh to reduce server load
  });

  // Fetch design briefs
  const { data: briefsResponse = { briefs: [] }, isLoading: briefsLoading } = useQuery({
    queryKey: ["/api/design-briefs", { viewingAs }],
    refetchInterval: false, // No automatic refresh for briefs
  });

  const designBriefs = (briefsResponse as any)?.briefs || [];

  // Fetch project folders
  const { data: projectFolders = [], isLoading: foldersLoading } = useQuery({
    queryKey: ["/api/project-folders", { viewingAs }],
  });

  // Check if there are processing analyses for conditional polling
  const hasProcessingAnalyses = Array.isArray(analyses) && analyses.some((a: any) => a.status === 'processing');

  // Check if analysis system is enabled
  const isAnalysisSystemEnabled = (systemStatus as any)?.enabled !== false;

  // WebSocket real-time analysis updates
  useEffect(() => {
    const unsubscribe = subscribe('dashboard-updates', (message) => {
      if (message.type === 'analysis_update') {
        // Immediately refresh analysis data
        queryClient.invalidateQueries({ queryKey: ["/api/analyses"] });
        
        // Show toast notification for status changes
        if (message.status === 'completed') {
          toast({
            title: "Analysis Complete! 🎉",
            description: `${message.asin || `Analysis ${message.analysisId}`} has finished processing`,
          });
        } else if (message.status === 'restarting') {
          toast({
            title: "Analysis Restarting 🔄",
            description: message.message || `Analysis is taking longer than expected. Automatically restarting...`,
            duration: 5000,
          });
        } else if (message.status === 'failed' || message.status === 'timeout') {
          toast({
            title: message.status === 'timeout' ? "Analysis Timed Out" : "Analysis Failed",
            description: message.errorMessage || `Analysis ${message.analysisId} encountered an error`,
            variant: "destructive",
          });
        }
      }
    });

    return unsubscribe;
  }, [subscribe, queryClient]);

  // Special welcome modal for aryojj@gmail.com
  useEffect(() => {
    if (user && user.email === "aryojj@gmail.com" && (user as any).specialUser) {
      const hasSeenWelcome = localStorage.getItem('specialWelcomeSeen_aryojj');
      if (!hasSeenWelcome) {
        setSpecialWelcomeOpen(true);
      }
    }
  }, [user]);

  const handleSpecialWelcomeClose = () => {
    setSpecialWelcomeOpen(false);
    localStorage.setItem('specialWelcomeSeen_aryojj', 'true');
  };

  const { data: userTokens = 0 } = useQuery({
    queryKey: ["/api/tokens/purchases"],
    select: (data: any[]) => data?.reduce((sum, purchase) => sum + (purchase.tokens || 0), 0) || 0
  });

  // Calculate status counts (with safety check for array)
  const analysesArray = Array.isArray(analyses) ? analyses : [];
  const statusCounts = {
    processing: analysesArray.filter((a: any) => a.status === 'processing').length,
    completed: analysesArray.filter((a: any) => a.status === 'completed').length,
    failed: analysesArray.filter((a: any) => a.status === 'failed').length
  };

  // Get user credits and calculate warning states
  const userCredits = effectiveTokens ?? (user as any)?.tokens ?? 0;
  const totalCredits = 100; // Default total
  const creditPercentage = (userCredits / totalCredits) * 100;
  
  // Token warning states
  const isOutOfTokens = userCredits === 0;
  const isLowOnTokens = userCredits > 0 && userCredits <= 5;
  const isVeryLowOnTokens = userCredits > 0 && userCredits <= 2;

  // Format date helper
  const formatTimeAgo = (date: string | Date) => {
    const now = new Date();
    const analysisDate = new Date(date);
    const diffTime = Math.abs(now.getTime() - analysisDate.getTime());
    const diffMinutes = Math.floor(diffTime / (1000 * 60));
    const diffHours = Math.floor(diffTime / (1000 * 60 * 60));
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffMinutes < 1) return "just now";
    if (diffMinutes < 60) return `${diffMinutes}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return "1 day ago";
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.ceil(diffDays / 7)}w ago`;
    return `${Math.ceil(diffDays / 30)}mo ago`;
  }

  const copyToClipboard = async (text: string, type: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({
        title: "Copied",
        description: `${type} copied to clipboard`,
      });
    } catch (error) {
      toast({
        title: "Copy Failed",
        description: "Could not copy to clipboard",
        variant: "destructive"
      });
    }
  };

  // Validate ASIN format
  const isValidAsin = (asin: string) => {
    return /^B[A-Z0-9]{9}$/.test(asin.toUpperCase());
  };

  // Parse Amazon URL to extract ASIN and marketplace
  const parseAmazonUrl = (url: string) => {
    try {
      const urlObj = new URL(url);
      const hostname = urlObj.hostname.toLowerCase();
      
      // Extract marketplace from domain - comprehensive mapping for all 11 marketplaces
      let marketplace = "us";
      if (hostname.includes("amazon.co.uk")) marketplace = "uk";
      else if (hostname.includes("amazon.de")) marketplace = "de";
      else if (hostname.includes("amazon.fr")) marketplace = "fr";
      else if (hostname.includes("amazon.it")) marketplace = "it";
      else if (hostname.includes("amazon.es")) marketplace = "es";
      else if (hostname.includes("amazon.ca")) marketplace = "ca";
      else if (hostname.includes("amazon.co.jp")) marketplace = "jp";
      else if (hostname.includes("amazon.com.mx")) marketplace = "mx";
      else if (hostname.includes("amazon.in")) marketplace = "in";
      
      // Extract ASIN from URL path
      const asinMatch = urlObj.pathname.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i);
      if (asinMatch) {
        return { asin: asinMatch[1], marketplace };
      }
      
      // Try alternative ASIN patterns
      const altAsinMatch = urlObj.pathname.match(/\/([A-Z0-9]{10})(?:\/|$)/i);
      if (altAsinMatch && altAsinMatch[1].startsWith('B')) {
        return { asin: altAsinMatch[1], marketplace };
      }
      
      return null;
    } catch {
      return null;
    }
  };

  const handleUrlInput = (url: string) => {
    setAmazonUrl(url);
    if (url.trim()) {
      const parsed = parseAmazonUrl(url);
      if (parsed) {
        setNewAsin(parsed.asin);
        setSelectedMarketplace(parsed.marketplace);
      }
    }
  };

  const clearModalState = () => {
    setNewAsin("");
    setAmazonUrl("");
    setUseUrl(false);
    setSelectedMarketplace("us");
    setReviewAmount(100); // Reset to default
    setAnalyzeChildLevel(false);
  };

  const clearBulkModalState = () => {
    setBulkAsins("");
    setBulkMarketplace("us");
  };

  // Show reviews warning dialog before starting analysis
  const startAnalysis = () => {
    // First validate inputs
    let finalAsin = newAsin;
    let finalMarketplace = selectedMarketplace;

    // If using URL, extract ASIN and marketplace
    if (useUrl) {
      const parsed = parseAmazonUrl(amazonUrl);
      if (!parsed) {
        toast({
          title: "Invalid URL",
          description: "Please provide a valid Amazon product URL",
          variant: "destructive"
        });
        return;
      }
      finalAsin = parsed.asin;
      finalMarketplace = parsed.marketplace;
    }

    if (!isValidAsin(finalAsin)) {
      toast({
        title: "Invalid ASIN",
        description: "ASIN must be 10 characters starting with 'B'",
        variant: "destructive"
      });
      return;
    }

    // Check token requirement based on review amount
    const tokensRequired = reviewAmount === 500 ? 5 : 1;
    if (userCredits < tokensRequired) {
      setOutOfCreditsOpen(true);
      return;
    }

    // Show the reviews warning dialog
    setReviewsWarningOpen(true);
  };

  // Actually start the analysis after user confirms
  const proceedWithAnalysis = async () => {
    const now = Date.now();
    
    // Prevent duplicate requests within 3 seconds
    if (isCreatingAnalysis || (now - lastRequestTime < 3000)) {
      return;
    }

    // Check if analysis system is enabled
    if (!isAnalysisSystemEnabled) {
      toast({
        title: "Analysis System Unavailable",
        description: "The analysis system is temporarily disabled. Please try again later.",
        variant: "destructive",
      });
      return;
    }

    let finalAsin = newAsin;
    let finalMarketplace = selectedMarketplace;

    // If using URL, extract ASIN and marketplace
    if (useUrl) {
      const parsed = parseAmazonUrl(amazonUrl);
      if (!parsed) {
        return;
      }
      finalAsin = parsed.asin;
      finalMarketplace = parsed.marketplace;
    }

    // Close warning dialog
    setReviewsWarningOpen(false);

    // Set loading state and update last request time
    setIsCreatingAnalysis(true);
    setLastRequestTime(now);

    try {
      const response = await fetch("/api/analyses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          asin: finalAsin.toUpperCase(),
          marketplace: finalMarketplace,
          reviewAmount: reviewAmount,
          variant: analyzeChildLevel
        })
      });

      if (response.ok) {
        const result = await response.json();
        toast({
          title: "Analysis Started",
          description: `Analysis #${result.id || 'pending'} is now processing`
        });
        clearModalState();
        setNewAnalysisOpen(false);
        // Force immediate refresh to show processing status and updated credits
        queryClient.invalidateQueries({ queryKey: ["/api/analyses"] });
        queryClient.invalidateQueries({ queryKey: ["/api/analyses/completion-status"] });
        queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] }); // Refresh user credits
      } else {
        // Try to parse error response, with fallback for non-JSON responses
        let error: { message?: string; code?: string } = {};
        try {
          error = await response.json();
        } catch {
          error = { message: "Failed to start analysis" };
        }
        
        // Check if this is an insufficient tokens error - show modal instead of toast
        // Also check for 400/403 status with token-related keywords
        const isInsufficientTokens = 
          error.message?.toLowerCase().includes('insufficient tokens') ||
          error.message?.toLowerCase().includes('insufficient credits') ||
          error.code === 'INSUFFICIENT_TOKENS';
          
        if (isInsufficientTokens) {
          setOutOfCreditsOpen(true);
        } else {
          toast({
            title: "Analysis Failed",
            description: error.message || "Failed to start analysis",
            variant: "destructive"
          });
        }
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to start analysis",
        variant: "destructive"
      });
    } finally {
      setIsCreatingAnalysis(false);
    }
  };

  // Delete analysis mutation
  const deleteAnalysisMutation = useMutation({
    mutationFn: async (analysisId: number) => {
      const response = await apiRequest("DELETE", `/api/analyses/${analysisId}`);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Analysis Deleted",
        description: "The analysis has been successfully deleted"
      });
      queryClient.invalidateQueries({ queryKey: ["/api/analyses"] });
    },
    onError: (error: any) => {
      toast({
        title: "Delete Failed", 
        description: error.message || "Failed to delete analysis",
        variant: "destructive"
      });
    }
  });

  const handleDeleteAnalysis = (analysisId: number, asin: string) => {
    if (confirm(`Are you sure you want to delete the analysis for ${asin}? This action cannot be undone.`)) {
      deleteAnalysisMutation.mutate(analysisId);
    }
  };

  // Delete brief mutation
  const deleteBriefMutation = useMutation({
    mutationFn: async (briefId: number) => {
      // Get auth headers for Zapier users
      const userData = queryClient.getQueryData(["/api/auth/user"]) as any;
      const authHeaders = userData?.authToken ? { 'Authorization': `Bearer ${userData.authToken}` } : {};
      
      const response = await fetch(`/api/design-briefs/${briefId}`, {
        method: "DELETE",
        credentials: "include",
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders
        }
      });
      if (!response.ok) {
        const errorText = await response.text();
        let errorMessage = "Failed to delete design brief";
        try {
          const error = JSON.parse(errorText);
          errorMessage = error.message || errorMessage;
        } catch (e) {
          errorMessage = response.status === 401 ? "Authentication required. Please refresh the page." : errorMessage;
        }
        throw new Error(errorMessage);
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Brief Deleted",
        description: "Design brief has been successfully deleted"
      });
      queryClient.invalidateQueries({ queryKey: ["/api/design-briefs"] });
    },
    onError: (error: any) => {
      toast({
        title: "Delete Failed", 
        description: error.message || "Failed to delete design brief",
        variant: "destructive"
      });
    }
  });

  const handleDeleteBrief = (briefId: number, title: string) => {
    if (confirm(`Are you sure you want to delete the design brief "${title}"? This action cannot be undone.`)) {
      deleteBriefMutation.mutate(briefId);
    }
  };

  // Project Folder mutations
  const createFolderMutation = useMutation({
    mutationFn: async (data: { name: string; description: string; color: string }) => {
      const res = await apiRequest("POST", "/api/project-folders", data);
      return res.json();
    },
    onSuccess: () => {
      rateLimitHandler.clearCache("project-folders");
      queryClient.invalidateQueries({ queryKey: ["/api/project-folders"] });
      setCreateFolderOpen(false);
      setNewFolderName("");
      setNewFolderDescription("");
      setNewFolderColor("#6366f1");
      toast({ title: "Folder Created", description: "Your project folder has been created." });
    },
  });

  const updateFolderMutation = useMutation({
    mutationFn: async ({ id, ...data }: { id: number; name?: string; description?: string; color?: string }) => {
      const res = await apiRequest("PATCH", `/api/project-folders/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      rateLimitHandler.clearCache("project-folders");
      queryClient.invalidateQueries({ queryKey: ["/api/project-folders"] });
      setEditFolderOpen(false);
      setEditingFolder(null);
      toast({ title: "Folder Updated" });
    },
  });

  const archiveFolderMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("POST", `/api/project-folders/${id}/archive`);
      return res.json();
    },
    onSuccess: () => {
      rateLimitHandler.clearCache("project-folders");
      queryClient.invalidateQueries({ queryKey: ["/api/project-folders"] });
      setSelectedFolderId(null);
      toast({ title: "Folder Archived", description: "You can access it from the Archived dropdown." });
    },
  });

  const unarchiveFolderMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("POST", `/api/project-folders/${id}/unarchive`);
      return res.json();
    },
    onSuccess: () => {
      rateLimitHandler.clearCache("project-folders");
      queryClient.invalidateQueries({ queryKey: ["/api/project-folders"] });
      toast({ title: "Folder Restored" });
    },
  });

  const assignToFolderMutation = useMutation({
    mutationFn: async ({ itemType, itemId, folderId }: { itemType: string; itemId: number; folderId: number | null }) => {
      const endpoint = itemType === 'analysis' ? '/api/project-folders/assign-analysis' : '/api/project-folders/assign-brief';
      const body = itemType === 'analysis' ? { analysisId: itemId, folderId } : { briefId: itemId, folderId };
      const res = await apiRequest("POST", endpoint, body);
      return res.json();
    },
    onSuccess: () => {
      rateLimitHandler.clearCache("project-folders");
      rateLimitHandler.clearCache("analyses");
      rateLimitHandler.clearCache("design-briefs");
      queryClient.invalidateQueries({ queryKey: ["/api/project-folders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analyses"] });
      queryClient.invalidateQueries({ queryKey: ["/api/design-briefs"] });
      toast({ title: "Item Moved" });
    },
  });

  // Retry analysis mutation - Updated to use new restart endpoint
  const retryAnalysisMutation = useMutation({
    mutationFn: async (analysis: any) => {
      const response = await fetch(`/api/analyses/${analysis.id}/restart`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include"
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to restart analysis");
      }

      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Analysis Restarted",
        description: `Your analysis has been restarted successfully (Attempt ${data.retryCount}/3)`
      });
      queryClient.invalidateQueries({ queryKey: ["/api/analyses"] });
      // Force immediate refresh to show processing status and updated credits
      queryClient.invalidateQueries({ queryKey: ["/api/analyses/completion-status"] });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] }); // Refresh user credits
    },
    onError: (error: any) => {
      toast({
        title: "Restart Failed",
        description: error.message || "Failed to restart analysis",
        variant: "destructive"
      });
    }
  });

  const handleRetryAnalysis = (analysis: any) => {
    // Check if analysis has exceeded retry limit
    if (analysis.retryCount && analysis.retryCount >= 3) {
      toast({
        title: "Retry Limit Reached",
        description: "Maximum retry attempts (3) reached. Please contact support for assistance.",
        variant: "destructive"
      });
      return;
    }
    
    // No token charge for retries of failed/timeout analyses
    retryAnalysisMutation.mutate(analysis);
  };

  // Main Image Optimiser handler function
  const startMainImageOptimiser = async () => {
    // Check if user is admin before proceeding
    if (!user?.isAdmin) {
      toast({
        title: "Coming Soon",
        description: "Main Image Optimiser is currently in beta and will be available soon!",
        variant: "destructive"
      });
      setMainImageOptimiserOpen(false);
      setMainImageComingSoonOpen(true);
      return;
    }

    const now = Date.now();
    
    // Prevent duplicate requests within 3 seconds
    if (now - lastRequestTime < 3000) {
      toast({
        title: "Request Too Soon",
        description: "Please wait a moment before making another request",
        variant: "destructive"
      });
      return;
    }
    setLastRequestTime(now);

    let asinToUse = mainImageAsin;
    
    if (useMainImageUrl) {
      const parsed = parseAmazonUrl(mainImageUrl);
      if (!parsed) {
        toast({
          title: "Invalid URL",
          description: "Please enter a valid Amazon product URL",
          variant: "destructive"
        });
        return;
      }
      asinToUse = parsed.asin;
    }

    if (!isValidAsin(asinToUse)) {
      toast({
        title: "Invalid ASIN",
        description: "Please enter a valid 10-character ASIN",
        variant: "destructive"
      });
      return;
    }

    setIsCreatingMainImage(true);

    try {
      const response = await fetch("/api/main-image-optimiser", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          asin: asinToUse,
          marketplace: mainImageMarketplace
        })
      });

      if (response.ok) {
        const data = await response.json();
        toast({
          title: "Main Image Optimiser Started",
          description: `Analysis for ${asinToUse} is now processing. This will take about 10 minutes.`
        });
        // Clear modal state
        setMainImageAsin("");
        setMainImageUrl("");
        setUseMainImageUrl(false);
        setMainImageOptimiserOpen(false);
        // Force refresh
        queryClient.invalidateQueries({ queryKey: ["/api/main-image-optimiser"] });
      } else {
        const error = await response.json();
        toast({
          title: "Failed to Start",
          description: error.message || "Failed to start Main Image Optimiser",
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to start Main Image Optimiser",
        variant: "destructive"
      });
    } finally {
      setIsCreatingMainImage(false);
    }
  };

  // Bulk upload analysis function
  const handleBulkUpload = async () => {
    const now = Date.now();
    
    // Prevent duplicate requests within 3 seconds
    if (isBulkUploading || (now - lastRequestTime < 3000)) {
      return;
    }

    // Parse ASINs from text input
    const asinLines = bulkAsins
      .trim()
      .split('\n')
      .map(line => line.trim().toUpperCase())
      .filter(line => line.length > 0);

    if (asinLines.length === 0) {
      toast({
        title: "No ASINs Provided",
        description: "Please enter at least one ASIN",
        variant: "destructive"
      });
      return;
    }

    if (asinLines.length > 10) {
      toast({
        title: "Too Many ASINs",
        description: "Maximum 10 ASINs allowed per bulk upload",
        variant: "destructive"
      });
      return;
    }

    // Validate ASIN format
    const invalidAsins = asinLines.filter(asin => !isValidAsin(asin));
    if (invalidAsins.length > 0) {
      toast({
        title: "Invalid ASINs",
        description: `These ASINs are invalid: ${invalidAsins.join(', ')}`,
        variant: "destructive"
      });
      return;
    }

    // Check token requirement
    const tokensRequired = asinLines.length;
    if (userCredits < tokensRequired) {
      setOutOfCreditsOpen(true);
      return;
    }

    // Check if analysis system is enabled
    if (!isAnalysisSystemEnabled) {
      toast({
        title: "Analysis System Unavailable",
        description: "The analysis system is temporarily disabled. Please try again later.",
        variant: "destructive",
      });
      return;
    }

    setIsBulkUploading(true);
    setLastRequestTime(now);

    try {
      const response = await fetch("/api/analyses/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          asins: asinLines,
          marketplace: bulkMarketplace
        })
      });

      if (response.ok) {
        const result = await response.json();
        toast({
          title: "Bulk Analysis Started",
          description: `${result.successCount || asinLines.length} analyses started successfully`
        });
        clearBulkModalState();
        setBulkUploadOpen(false);
        // Force immediate refresh to show processing status
        queryClient.invalidateQueries({ queryKey: ["/api/analyses"] });
      } else {
        const error = await response.json();
        toast({
          title: "Bulk Analysis Failed",
          description: error.message || "Failed to start bulk analysis",
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to start bulk analysis",
        variant: "destructive"
      });
    } finally {
      setIsBulkUploading(false);
    }
  };

  // CRITICAL FIX: Frontend timeout checking COMPLETELY DISABLED
  // Frontend should NEVER modify analysis status - only backend should handle timeouts
  // This was causing race conditions where frontend showed "failed" while backend was still processing
  const checkForTimeouts = (analyses: any[]) => {
    // Return analyses unchanged - let backend handle all timeout logic
    return analyses;
  };

  // Use analyses directly without any frontend timeout interference (with safety check)
  const processedAnalyses = Array.isArray(analyses) ? analyses : [];
  
  // Combine analyses and design briefs with type tags
  const combinedItems = [
    ...processedAnalyses.map((analysis: any) => ({
      ...analysis,
      itemType: analysis.itemType || 'analysis',
      title: analysis.productTitle || 'Product Analysis'
    })),
    ...(designBriefs as any[]).map((brief: any) => ({
      ...brief,
      itemType: 'brief',
      title: brief.productTitle || 'Design Brief',
      status: 'completed', // Design briefs are always completed
      createdAt: brief.createdAt,
      asin: brief.asin || 'N/A',
      marketplace: brief.marketplace || 'us',
      productImageUrl: brief.productImageUrl,
      folderId: brief.folderId || null,
    }))
  ];

  const getDateRangeStart = (): Date | null => {
    if (dateRangePreset === "all") return null;
    if (dateRangePreset === "custom") {
      return customDateStart ? new Date(customDateStart) : null;
    }
    const now = new Date();
    const days = parseInt(dateRangePreset);
    if (isNaN(days)) return null;
    const start = new Date(now);
    start.setDate(start.getDate() - days);
    start.setHours(0, 0, 0, 0);
    return start;
  };

  const getDateRangeEnd = (): Date | null => {
    if (dateRangePreset === "custom" && customDateEnd) {
      const end = new Date(customDateEnd);
      end.setHours(23, 59, 59, 999);
      return end;
    }
    return null;
  };

  const hasActiveFilters = typeFilter !== "all" || dateRangePreset !== "all" || sortDirection !== "newest";

  const filteredItems = combinedItems
    .filter((item: any) => {
      if (searchTerm) {
        const searchLower = searchTerm.toLowerCase();
        return item.asin?.toLowerCase().includes(searchLower) || 
               item.title?.toLowerCase().includes(searchLower);
      }
      return true;
    })
    .filter((item: any) => {
      if (typeFilter === "all") return true;
      return item.itemType === typeFilter;
    })
    .filter((item: any) => {
      const rangeStart = getDateRangeStart();
      const rangeEnd = getDateRangeEnd();
      if (!rangeStart && !rangeEnd) return true;
      const itemDate = new Date(item.createdAt);
      if (rangeStart && itemDate < rangeStart) return false;
      if (rangeEnd && itemDate > rangeEnd) return false;
      return true;
    })
    .sort((a: any, b: any) => {
      if (sortDirection === "newest") {
        if (a.status === 'processing' && b.status !== 'processing') return -1;
        if (b.status === 'processing' && a.status !== 'processing') return 1;
      }
      const dateA = new Date(a.createdAt).getTime();
      const dateB = new Date(b.createdAt).getTime();
      return sortDirection === "newest" ? dateB - dateA : dateA - dateB;
    })
    .filter((item: any) => {
      if (selectedFolderId !== null) {
        return item.folderId === selectedFolderId;
      }
      return !item.folderId;
    });

  if (isLoading || briefsLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-keplo-accent border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{background: 'var(--keplo-bg-primary)'}}>
      {/* Admin Support Ticket Notification */}
      {user?.isAdmin && <SupportTicketNotification isAdmin={user.isAdmin} />}

      <div className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-semibold mb-4" style={{color: 'var(--keplo-text-primary)'}}>
            Keplo Analytics
          </h1>
        </div>

        {/* Credits Display */}
        <div className="p-4 sm:p-6 lg:p-8 rounded-xl border text-center space-y-3 sm:space-y-4 lg:space-y-6" style={{backgroundColor: 'var(--keplo-card-bg)', borderColor: 'var(--keplo-muted-tags)', color: 'var(--keplo-text-primary)'}}>
          <div className="text-2xl sm:text-3xl lg:text-4xl font-bold" style={{color: 'var(--keplo-accent)'}}>
            {userCredits}/{totalCredits}
          </div>
          <div className="text-sm sm:text-base lg:text-lg" style={{color: 'var(--keplo-text-secondary)'}}>Credits Remaining</div>
          <Progress 
            value={creditPercentage} 
            className={`h-4 ${isVeryLowOnTokens ? 'bg-red-900' : isLowOnTokens ? 'bg-amber-900' : 'bg-green-900'}`} 
          />
          
          {/* Out of tokens warning */}
          {isOutOfTokens && (
            <div className="flex flex-col items-center space-y-2 sm:space-y-4 p-3 sm:p-6 rounded-lg border" style={{backgroundColor: 'var(--keplo-card-bg)', borderColor: 'var(--keplo-error)'}}>
              <div className="flex items-center space-x-2">
                <AlertTriangle className="w-5 h-5" style={{color: 'var(--keplo-error)'}} />
                <span className="font-medium" style={{color: 'var(--keplo-text-primary)'}}>No credits remaining</span>
              </div>
              <p className="text-sm text-center" style={{color: 'var(--keplo-text-secondary)'}}>
                {user?.isAiClubMember 
                  ? 'You need credits to analyze products. Purchase more to continue.'
                  : 'Join the Conversion Club to get unlimited analyses and access all features.'}
              </p>
              {user?.isAiClubMember ? (
                <Link href="/buy-tokens">
                  <Button variant="accent" size="sm" className="min-h-[44px] sm:min-h-0">
                    Buy Credits Now
                  </Button>
                </Link>
              ) : (
                <Button 
                  onClick={() => window.open('https://keplo.com', '_blank')}
                  variant="accent"
                  size="sm"
                  className="min-h-[44px] sm:min-h-0"
                >
                  Join Conversion Club
                </Button>
              )}
            </div>
          )}
          
          {/* Very low tokens warning */}
          {isVeryLowOnTokens && (
            <div className="flex flex-col items-center space-y-2 p-3 rounded-lg border" style={{backgroundColor: 'var(--keplo-card-bg)', borderColor: 'var(--keplo-warning)'}}>
              <div className="flex items-center space-x-2">
                <AlertTriangle className="w-4 h-4" style={{color: 'var(--keplo-warning)'}} />
                <span className="text-sm font-medium" style={{color: 'var(--keplo-text-primary)'}}>Only {userCredits} credit{userCredits === 1 ? '' : 's'} left</span>
              </div>
              <p className="text-xs text-center" style={{color: 'var(--keplo-text-secondary)'}}>
                Consider purchasing more credits to avoid interruptions.
              </p>
            </div>
          )}
          
          {/* Low tokens warning */}
          {isLowOnTokens && !isVeryLowOnTokens && (
            <div className="flex items-center justify-center space-x-2">
              <AlertTriangle className="w-4 h-4" style={{color: 'var(--keplo-warning)'}} />
              <span className="text-sm" style={{color: 'var(--keplo-warning)'}}>Low credits remaining ({userCredits})</span>
            </div>
          )}
          
          
          {user?.isAiClubMember && (
            <div className="pt-2">
              <div className="flex items-center justify-center space-x-2">
                <CheckCircle className="w-4 h-4" style={{color: 'var(--keplo-accent)'}} />
                <span className="text-sm" style={{color: 'var(--keplo-text-secondary)'}}>Conversion Club Member - 100 Credits Monthly</span>
              </div>
            </div>
          )}
          
          {/* Buy Credits button - visible to all users */}
          <div className="pt-3 flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/buy-tokens">
              <Button variant="accent" size="sm" className="min-h-[44px] sm:min-h-0">
                Buy More Credits
              </Button>
            </Link>
            <Link href="/team">
              <Button variant="outline" size="sm" className="min-h-[44px] sm:min-h-0 border-keplo-accent/50 text-keplo-accent hover:bg-keplo-accent/10 hover:text-keplo-accent flex items-center gap-2">
                <Users className="w-4 h-4" />
                Team Management
              </Button>
            </Link>
          </div>
        </div>

        {/* Keplo Polls Section */}
        {user?.id && (
          <KeploPollsSection userId={user.id} />
        )}

        {/* Products Section Header - Reduced Padding */}
        <div className="keplo-card">
          <div className="p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h2 className="text-lg font-semibold" style={{color: 'var(--keplo-text-primary)'}}>Your Products</h2>
              
              {/* Organized Button Layout */}
              <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                {/* Primary Action Button */}
                <Button 
                  onClick={() => setNewAnalysisOpen(true)}
                  variant="accent"
                  className="keplo-btn-responsive flex items-center justify-center space-x-2 flex-1 sm:flex-none"
                  disabled={isCreatingAnalysis}
                >
                  <Plus className="w-4 h-4" />
                  <span>New Analysis</span>
                </Button>
                
                {/* Secondary Actions Dropdown */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button 
                      variant="outline" 
                      className="keplo-btn-responsive border-keplo-accent/30 text-keplo-accent hover:bg-keplo-accent/10"
                    >
                      <MoreVertical className="w-4 h-4" />
                      <span className="sr-only">More actions</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent 
                    align="end" 
                    className="w-48 bg-card border-border backdrop-blur-sm"
                  >
                    <DropdownMenuItem
                      onClick={() => setFeedbackModalOpen(true)}
                      className="flex items-center space-x-2 text-on-surface hover:text-keplo-accent hover:bg-keplo-accent/10 cursor-pointer"
                    >
                      <MessageSquare className="w-4 h-4" />
                      <span>Send Feedback</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </div>
        </div>

        {/* Search - Improved Styling */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 keplo-text-secondary z-10" />
          <input
            placeholder="Search by ASIN or product title..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 h-11 keplo-input keplo-text-primary placeholder:keplo-text-secondary rounded-lg border-keplo-accent/20 focus:border-keplo-accent/50 transition-colors"
          />
        </div>

        {/* Filter Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 keplo-text-secondary">
            <Filter className="w-3.5 h-3.5" />
            <span className="text-xs font-medium">Filters</span>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-2 flex-1 flex-wrap">
            {/* Type Filter */}
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="h-9 w-full sm:w-[160px] text-xs keplo-input keplo-text-primary border-keplo-accent/20 focus:border-keplo-accent/50">
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="analysis">Analysis</SelectItem>
                <SelectItem value="brief">Content Plan</SelectItem>
                <SelectItem value="product_analysis">Product Development</SelectItem>
                <SelectItem value="main_image_optimiser">Main Image</SelectItem>
              </SelectContent>
            </Select>

            {/* Date Range Filter */}
            <Select value={dateRangePreset} onValueChange={(val) => {
              setDateRangePreset(val);
              if (val !== "custom") {
                setCustomDateStart("");
                setCustomDateEnd("");
              }
            }}>
              <SelectTrigger className="h-9 w-full sm:w-[150px] text-xs keplo-input keplo-text-primary border-keplo-accent/20 focus:border-keplo-accent/50">
                <Calendar className="w-3 h-3 mr-1.5 opacity-60" />
                <SelectValue placeholder="Any Date" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Any Date</SelectItem>
                <SelectItem value="7">Last 7 Days</SelectItem>
                <SelectItem value="30">Last 30 Days</SelectItem>
                <SelectItem value="90">Last 90 Days</SelectItem>
                <SelectItem value="custom">Custom Range</SelectItem>
              </SelectContent>
            </Select>

            {/* Custom Date Inputs */}
            {dateRangePreset === "custom" && (
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={customDateStart}
                  onChange={(e) => setCustomDateStart(e.target.value)}
                  className="h-9 px-2 text-xs keplo-input keplo-text-primary rounded-md border-keplo-accent/20 focus:border-keplo-accent/50"
                />
                <span className="text-xs keplo-text-secondary">to</span>
                <input
                  type="date"
                  value={customDateEnd}
                  onChange={(e) => setCustomDateEnd(e.target.value)}
                  className="h-9 px-2 text-xs keplo-input keplo-text-primary rounded-md border-keplo-accent/20 focus:border-keplo-accent/50"
                />
              </div>
            )}

            {/* Sort Direction */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSortDirection(prev => prev === "newest" ? "oldest" : "newest")}
              className="h-9 px-3 text-xs gap-1.5 keplo-input keplo-text-primary border-keplo-accent/20 hover:border-keplo-accent/50 w-full sm:w-auto"
            >
              {sortDirection === "newest" ? (
                <ArrowDown className="w-3 h-3" />
              ) : (
                <ArrowUp className="w-3 h-3" />
              )}
              {sortDirection === "newest" ? "Latest First" : "Oldest First"}
            </Button>

            {/* Clear Filters */}
            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setTypeFilter("all");
                  setDateRangePreset("all");
                  setCustomDateStart("");
                  setCustomDateEnd("");
                  setSortDirection("newest");
                }}
                className="h-9 px-2 text-xs keplo-text-secondary hover:keplo-text-primary w-full sm:w-auto"
              >
                <X className="w-3 h-3 mr-1" />
                Clear Filters
              </Button>
            )}
          </div>
        </div>

        {/* Project Folders Section */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold" style={{color: 'var(--keplo-text-secondary)'}}>Project Folders</h3>
              {selectedFolderId !== null && (
                <Button 
                  onClick={() => setSelectedFolderId(null)}
                  variant="accent"
                  size="sm"
                  className="text-xs h-auto min-h-[44px] sm:min-h-0 px-2 py-1"
                >
                  Show All
                </Button>
              )}
            </div>
            <div className="flex items-center gap-2">
              {(projectFolders as any[]).filter((f: any) => f.archived).length > 0 && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm" className="text-xs h-auto min-h-[44px] sm:min-h-0 px-2 py-1 flex items-center gap-1">
                      <Archive className="w-3 h-3" />
                      Archived
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56 bg-card border-border backdrop-blur-sm">
                    {(projectFolders as any[]).filter((f: any) => f.archived).map((folder: any) => (
                      <DropdownMenuItem
                        key={folder.id}
                        className="flex items-center justify-between text-on-surface hover:text-on-surface hover:bg-secondary/50 cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full" style={{backgroundColor: folder.color}} />
                          <span className="text-sm">{folder.name}</span>
                        </div>
                        <Button 
                          variant="ghost"
                          size="sm"
                          onClick={(e) => { e.stopPropagation(); unarchiveFolderMutation.mutate(folder.id); }}
                          className="text-xs text-blue-400 hover:text-blue-300 h-auto min-h-[44px] sm:min-h-0 px-1 py-0"
                        >
                          Restore
                        </Button>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
              <Button
                onClick={() => setCreateFolderOpen(true)}
                variant="purple"
                size="sm"
                className="text-xs h-auto min-h-[44px] sm:min-h-0 px-3 py-1.5 flex items-center gap-1"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                New Folder
              </Button>
            </div>
          </div>
          
          {(projectFolders as any[]).filter((f: any) => !f.archived).length > 0 && (
            <div className="grid grid-cols-1 min-[400px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {(projectFolders as any[]).filter((f: any) => !f.archived).map((folder: any) => {
                const itemCount = combinedItems.filter((item: any) => item.folderId === folder.id).length;
                const isSelected = selectedFolderId === folder.id;
                return (
                  <div
                    key={folder.id}
                    onClick={() => setSelectedFolderId(isSelected ? null : folder.id)}
                    className={`p-3 rounded-lg border cursor-pointer transition-all duration-200 hover:scale-[1.02] ${
                      isSelected ? 'ring-2 ring-offset-1 ring-offset-transparent' : ''
                    }`}
                    style={{
                      backgroundColor: isSelected ? `${folder.color}15` : 'var(--keplo-card-bg)',
                      borderColor: isSelected ? folder.color : 'var(--keplo-muted-tags)',
                      ...(isSelected ? { ringColor: folder.color } : {})
                    }}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{backgroundColor: `${folder.color}20`}}>
                        <FolderOpen className="w-4 h-4" style={{color: folder.color}} />
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button 
                            variant="ghost"
                            size="icon"
                            onClick={(e) => e.stopPropagation()} 
                            className="h-11 w-11 sm:h-6 sm:w-6 text-on-surface-variant hover:text-on-surface"
                          >
                            <MoreVertical className="w-3.5 h-3.5" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-40 bg-card border-border backdrop-blur-sm">
                          <DropdownMenuItem
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingFolder(folder);
                              setNewFolderName(folder.name);
                              setNewFolderDescription(folder.description || "");
                              setNewFolderColor(folder.color);
                              setEditFolderOpen(true);
                            }}
                            className="text-on-surface hover:text-on-surface hover:bg-secondary/50 cursor-pointer text-sm"
                          >
                            Edit Folder
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={(e) => { e.stopPropagation(); archiveFolderMutation.mutate(folder.id); }}
                            className="text-on-surface hover:text-on-surface hover:bg-secondary/50 cursor-pointer text-sm"
                          >
                            Archive Folder
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    <h4 className="text-sm font-medium truncate" style={{color: 'var(--keplo-text-primary)'}}>{folder.name}</h4>
                    {folder.description && (
                      <p className="text-xs mt-0.5 truncate" style={{color: 'var(--keplo-text-secondary)'}}>{folder.description}</p>
                    )}
                    <div className="flex items-center gap-1 mt-2">
                      <span className="text-xs font-medium px-1.5 py-0.5 rounded" style={{backgroundColor: `${folder.color}20`, color: folder.color}}>
                        {itemCount} {itemCount === 1 ? 'item' : 'items'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Product List - Improved Spacing */}
        <div className="space-y-3">
          {filteredItems.length === 0 ? (
            <div className="keplo-card">
              <div className="p-6 text-center">
                <Package className="w-10 h-10 keplo-text-secondary mx-auto mb-3" />
                <p className="keplo-text-primary text-sm font-medium">No items found</p>
                <p className="text-xs keplo-text-secondary mt-1 mb-4">
                  Start your first analysis or create a design brief to see items here
                </p>
                <Button
                  variant="accent"
                  size="sm"
                  className="min-h-[44px] sm:min-h-0"
                  onClick={() => setNewAnalysisOpen(true)}
                >
                  New Analysis
                </Button>
              </div>
            </div>
          ) : (
            filteredItems.map((item: any) => (
              <div key={`${item.itemType}-${item.id}`} className="keplo-card keplo-hover-effect">
                <div className="p-3 sm:p-4">
                  <div className="flex flex-col sm:flex-row sm:items-center space-y-3 sm:space-y-0 sm:space-x-4">
                    {/* Product Image or Icon */}
                    <div className="w-12 h-12 sm:w-16 sm:h-16 keplo-bg-secondary rounded-lg flex items-center justify-center flex-shrink-0 overflow-hidden" style={{border: '2px solid var(--keplo-accent)'}}>
                      {item.id === 9999 ? (
                        // Demo Product Development card specific image
                        <img 
                          src={new URL('@assets/OpenAI Playground 2025-08-06 at 12.33.04 (1)_1754495538865.png', import.meta.url).href}
                          alt="Next-Generation Garlic Press"
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            // Fallback to icon if image fails to load
                            const target = e.target as HTMLImageElement;
                            target.style.display = 'none';
                            target.parentElement!.innerHTML = '<svg class="w-8 h-8 text-on-surface-variant" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10"></path></svg>';
                          }}
                        />
                      ) : item.asin === 'B0DG3SL8ZN' ? (
                        // Gorilla Grip Garlic Press specific image
                        <img 
                          src={new URL('@assets/OpenAI Playground 2025-08-06 at 12.44.10 (1)_1754492917005.png', import.meta.url).href}
                          alt="GORILLA GRIP Garlic Press"
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            // Fallback to icon if image fails to load
                            const target = e.target as HTMLImageElement;
                            target.style.display = 'none';
                            target.parentElement!.innerHTML = '<svg class="w-8 h-8 text-on-surface-variant" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10"></path></svg>';
                          }}
                        />
                      ) : item.productImageUrl ? (
                        <img 
                          src={item.productImageUrl} 
                          alt={item.title || 'Product'}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            // Fallback to icon if image fails to load
                            const target = e.target as HTMLImageElement;
                            target.style.display = 'none';
                            target.parentElement!.innerHTML = '<svg class="w-8 h-8 text-on-surface-variant" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10"></path></svg>';
                          }}
                        />
                      ) : (
                        <Package className="w-8 h-8 keplo-text-secondary" />
                      )}
                    </div>

                    {/* Product Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-col space-y-2">
                        <h3 className="font-medium keplo-text-primary truncate text-keplo-body">
                          {item.asin === 'B0DG3SL8ZN' ? 'GORILLA GRIP Garlic Press and Peel Set, Heavy Duty Mincer Tool' : 
                           item.id === 9999 ? 'DEMO - COMING SOON - Next-Generation Garlic Press' : 
                           item.isDemoBrief || item.id === 645 ? `DEMO - ${item.title}` : item.title}
                        </h3>
                        
                        {/* Type Tag, Status and ID Row - Mobile Optimized */}
                        <div className="flex flex-wrap items-center gap-2">
                          {/* DEMO Badge for demo briefs and demo analyses */}
                          {(item.isDemoBrief || item.id === 645 || item.isDemoAnalysis || item.id === 1411 || item.id === 9999) && (
                            <span className="text-xs font-bold px-2 py-1 rounded border border-keplo-accent bg-keplo-accent/20 text-keplo-accent">
                              DEMO
                            </span>
                          )}

                          {item.pushedFromEmail && (
                            <span className="text-xs font-medium px-2 py-1 rounded border border-blue-400/50 bg-blue-950/30 text-blue-300" title={`Shared by ${item.pushedFromEmail}`}>
                              Shared by {item.pushedFromEmail.split('@')[0]}
                            </span>
                          )}
                          
                          {/* Item Type Tag */}
                          <span
                            className={`text-keplo-caption font-medium px-2 py-1 rounded border ${
                              item.itemType === 'analysis' 
                                ? 'keplo-status-info' 
                                : item.itemType === 'product_analysis'
                                ? 'border-purple-400/50 text-purple-300 bg-purple-950/30'
                                : item.itemType === 'main_image_optimiser'
                                ? 'border-purple-400 text-purple-300 bg-purple-950/50'
                                : 'keplo-status-active'
                            }`}
                          >
                            {item.itemType === 'analysis' ? 'Analysis' : 
                             item.itemType === 'product_analysis' ? 'Product Development' :
                             item.itemType === 'main_image_optimiser' ? 'Main Image' :
                             'Content Plan'}
                          </span>
                          
                          {/* Status Badge (only for analyses) - Fixed completion logic */}
                          {(item.itemType === 'analysis' || item.itemType === 'product_analysis') && (
                            <span
                              className={`text-keplo-caption px-2 py-1 rounded border ${
                                item.status === 'completed' ? 'keplo-status-active' :
                                (item.status === 'processing' || item.status === 'pending') ? 'keplo-status-warning' : 
                                'keplo-status-error'
                              }`}
                            >
                              {item.status === 'completed' ? 'Complete' : 
                               (item.status === 'processing' || item.status === 'pending') ? 'Processing' : 
                               item.status === 'failed' ? 'Failed' : 
                               'Incomplete'}
                            </span>
                          )}
                          
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 min-h-[44px] sm:min-h-0 px-2 text-xs font-mono"
                            onClick={() => copyToClipboard(item.id.toString(), `${
                              item.itemType === 'analysis' ? 'Analysis' : 
                              item.itemType === 'product_analysis' ? 'Product Development' :
                              'Brief'
                            } ID`)}
                          >
                            ID: {item.id}
                          </Button>
                        </div>
                        
                        <p className="text-keplo-body-sm keplo-text-secondary">
                          ASIN: {item.asin} | {item.marketplace?.toUpperCase() || 'US'}
                        </p>
                        
                        <div className="flex items-center space-x-1 text-xs text-on-surface-variant">
                          <Calendar className="w-3 h-3" />
                          <span className="flex flex-col sm:flex-row sm:space-x-2">
                            <span>
                              {item.itemType === 'analysis' && item.status === 'processing' 
                                ? 'Started ' + formatTimeAgo(item.createdAt)
                                : (item.itemType === 'analysis' ? 'Analyzed ' : 'Created ') + formatTimeAgo(item.createdAt)
                              }
                            </span>
                            <span className="hidden sm:inline text-muted-foreground font-mono">
                              {new Date(item.createdAt).toLocaleString('en-US', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                                hour12: true
                              })}
                            </span>
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Actions - Responsive Layout */}
                    <div className="keplo-btn-group-responsive w-full sm:w-auto">
                      {item.itemType === 'analysis' && item.status === 'completed' && (
                        <Button asChild variant="blue" className="keplo-btn-responsive flex items-center justify-center space-x-2">
                          <Link href={`/analysis/${item.id}`}>
                            <Eye className="w-4 h-4" />
                            <span>View Report</span>
                          </Link>
                        </Button>
                      )}
                      
                      {item.itemType === 'product_analysis' && (
                        <Button asChild variant="purple" className="keplo-btn-responsive flex items-center justify-center space-x-2">
                          <Link href={`/product-analysis/${item.asin}`}>
                            <BarChart3 className="w-4 h-4" />
                            <span>Product Development</span>
                          </Link>
                        </Button>
                      )}
                      
                      {item.itemType === 'main_image_optimiser' && (
                        <Button asChild variant="purple" className="keplo-btn-responsive flex items-center justify-center space-x-2">
                          <Link href={`/main-image-optimiser/${item.id}`}>
                            <ImageIcon className="w-4 h-4" />
                            <span>View Image Analysis</span>
                          </Link>
                        </Button>
                      )}
                      
                      {item.itemType === 'brief' && (
                        <Button asChild variant="success" className="keplo-btn-responsive flex items-center justify-center space-x-2">
                          <Link href={`/design-briefs/${item.id}`}>
                            <Eye className="w-4 h-4" />
                            <span>View Content Plan</span>
                          </Link>
                        </Button>
                      )}
                      
                      {item.itemType === 'analysis' && (item.status === 'processing' || item.status === 'pending') && (
                        <div className="keplo-btn-responsive flex items-center justify-center flex-wrap gap-1 sm:gap-2 bg-orange-950/50 border border-orange-400/50 text-orange-300 rounded-lg animate-pulse px-2 sm:px-3">
                          <RefreshCw className="w-4 h-4 animate-spin text-orange-400 flex-shrink-0" />
                          <span className="text-xs sm:text-sm font-medium truncate max-w-[200px] sm:max-w-none">
                            {(item as any).retryCount > 0 
                              ? `Restarted (${(item as any).retryCount + 1}/3) - Est. ${item.results?.reviewAmount === 500 ? '30' : '18'} mins`
                              : `Running - Est. ${item.results?.reviewAmount === 500 ? '30' : '18'} mins`
                            }
                          </span>
                          <div className="flex space-x-1 flex-shrink-0">
                            <div className="w-1 h-1 bg-orange-400 rounded-full animate-bounce"></div>
                            <div className="w-1 h-1 bg-orange-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                            <div className="w-1 h-1 bg-orange-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                          </div>
                        </div>
                      )}
                      
                      {item.itemType === 'analysis' && (item.status === 'failed' || item.status === 'timeout') && (
                        <div className="flex flex-col gap-2 w-full sm:w-auto">
                          {item.status === 'timeout' && (
                            <div className="text-xs text-amber-400 bg-amber-950/50 px-2 py-1 rounded border border-amber-400/30">
                              ⏱️ Analysis timed out - this can happen during high load
                            </div>
                          )}
                          <Button 
                            variant="blue"
                            className="keplo-btn-responsive flex items-center justify-center space-x-2"
                            onClick={() => handleRetryAnalysis(item)}
                            disabled={retryAnalysisMutation.isPending || item.retryCount >= 3}
                          >
                            <RefreshCw className={`w-4 h-4 ${retryAnalysisMutation.isPending ? 'animate-spin' : ''}`} />
                            <span>
                              {retryAnalysisMutation.isPending ? 'Restarting...' : 
                               item.retryCount >= 3 ? 'Max Retries Reached' :
                               item.retryCount > 0 ? `Retry Again (${3 - item.retryCount} left)` : 
                               'Retry Analysis'}
                            </span>
                          </Button>
                        </div>
                      )}
                      
                      {/* Folder Assignment */}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-on-surface-variant hover:text-indigo-400 hover:bg-indigo-400/10 h-11 w-11 sm:h-8 sm:w-8"
                            title="Move to folder"
                          >
                            <FolderInput className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48 bg-card border-border backdrop-blur-sm">
                          <DropdownMenuItem
                            onClick={() => assignToFolderMutation.mutate({ itemType: item.itemType, itemId: item.id, folderId: null })}
                            className={`text-on-surface hover:text-on-surface hover:bg-secondary/50 cursor-pointer text-sm ${!item.folderId ? 'text-keplo-accent' : ''}`}
                          >
                            No Folder
                          </DropdownMenuItem>
                          {(projectFolders as any[]).filter((f: any) => !f.archived).map((folder: any) => (
                            <DropdownMenuItem
                              key={folder.id}
                              onClick={() => assignToFolderMutation.mutate({ itemType: item.itemType, itemId: item.id, folderId: folder.id })}
                              className={`flex items-center gap-2 hover:bg-secondary/50 cursor-pointer text-sm ${item.folderId === folder.id ? 'text-keplo-accent' : 'text-on-surface hover:text-on-surface'}`}
                            >
                              <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{backgroundColor: folder.color}} />
                              <span className="truncate">{folder.name}</span>
                              {item.folderId === folder.id && <Check className="w-3 h-3 ml-auto flex-shrink-0" />}
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>

                      {/* Delete Button - Ghost Variant */}
                      <Button 
                        variant="ghost"
                        size="icon"
                        onClick={() => item.itemType === 'analysis' 
                          ? handleDeleteAnalysis(item.id, item.asin)
                          : handleDeleteBrief(item.id, item.title)
                        }
                        disabled={deleteAnalysisMutation.isPending || deleteBriefMutation.isPending}
                        className="text-on-surface-variant hover:text-red-400 hover:bg-red-400/10 h-11 w-11 sm:h-8 sm:w-8"
                        title="Delete item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* New Analysis Modal */}
        {newAnalysisOpen && (
          <div className="fixed inset-0 bg-black/80 dark:bg-black/80 flex items-center justify-center p-3 sm:p-4 z-50">
            <div className="keplo-card w-full max-w-md mx-auto border border-keplo-accent/30 max-h-[90vh] overflow-y-auto">
              <div className="p-4 sm:p-6">
                <h3 className="text-keplo-heading-md mb-6">Start New Analysis</h3>
                
                <div className="space-y-6">
                  {/* Input Method Toggle */}
                  <div className="flex gap-2 bg-card border border-keplo-accent/30 rounded-lg p-2">
                    <Button
                      variant="ghost"
                      onClick={() => {
                        setUseUrl(false);
                        setAmazonUrl("");
                      }}
                      className={`flex-1 h-12 text-sm font-medium rounded-lg select-none touch-manipulation ${
                        !useUrl 
                          ? 'bg-[var(--keplo-accent)] text-primary-foreground border-2 border-[var(--keplo-accent)]' 
                          : 'bg-transparent text-on-surface-variant border border-border'
                      }`}
                    >
                      ASIN
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => {
                        setUseUrl(true);
                        setNewAsin("");
                      }}
                      className={`flex-1 h-12 text-sm font-medium rounded-lg select-none touch-manipulation ${
                        useUrl 
                          ? 'bg-[var(--keplo-btn-blue)] text-white border-2 border-[var(--keplo-btn-blue)]' 
                          : 'bg-transparent text-on-surface-variant border border-border'
                      }`}
                    >
                      Amazon URL
                    </Button>
                  </div>

                  {/* Input Fields */}
                  {useUrl ? (
                    <div>
                      <label className="text-keplo-body-sm text-on-surface mb-2 block flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                        Amazon Product URL
                      </label>
                      <input
                        type="text"
                        placeholder="https://www.amazon.com/dp/B01234567890"
                        value={amazonUrl}
                        onChange={(e) => handleUrlInput(e.target.value)}
                        className="keplo-input w-full h-12 text-base border-2 border-blue-500/50 focus:border-blue-400"
                      />
                      {amazonUrl && !parseAmazonUrl(amazonUrl) && (
                        <p className="text-xs text-red-400 mt-2">
                          Invalid Amazon URL. Please use a valid product page URL.
                        </p>
                      )}
                    </div>
                  ) : (
                    <div>
                      <label className="text-keplo-body-sm text-on-surface mb-2 block flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-keplo-accent"></div>
                        ASIN
                      </label>
                      <input
                        type="text"
                        placeholder="B01234567890"
                        value={newAsin}
                        onChange={(e) => setNewAsin(e.target.value)}
                        maxLength={10}
                        className="keplo-input w-full h-12 text-base border-2 border-keplo-accent/50 focus:border-keplo-accent"
                      />
                    </div>
                  )}

                  <div>
                    <label className="text-keplo-body-sm text-on-surface mb-2 block">Marketplace</label>
                    <Select value={selectedMarketplace} onValueChange={setSelectedMarketplace}>
                      <SelectTrigger className="keplo-input border border-keplo-accent/30 text-on-surface">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-card border border-keplo-accent/30">
                        <SelectItem value="us" className="text-on-surface hover:bg-keplo-accent/20 hover:text-on-surface focus:bg-keplo-accent/20 focus:text-on-surface">United States</SelectItem>
                        <SelectItem value="uk" className="text-on-surface hover:bg-keplo-accent/20 hover:text-on-surface focus:bg-keplo-accent/20 focus:text-on-surface">United Kingdom</SelectItem>
                        <SelectItem value="de" className="text-on-surface hover:bg-keplo-accent/20 hover:text-on-surface focus:bg-keplo-accent/20 focus:text-on-surface">Germany</SelectItem>
                        <SelectItem value="fr" className="text-on-surface hover:bg-keplo-accent/20 hover:text-on-surface focus:bg-keplo-accent/20 focus:text-on-surface">France</SelectItem>
                        <SelectItem value="it" className="text-on-surface hover:bg-keplo-accent/20 hover:text-on-surface focus:bg-keplo-accent/20 focus:text-on-surface">Italy</SelectItem>
                        <SelectItem value="es" className="text-on-surface hover:bg-keplo-accent/20 hover:text-on-surface focus:bg-keplo-accent/20 focus:text-on-surface">Spain</SelectItem>
                        <SelectItem value="ca" className="text-on-surface hover:bg-keplo-accent/20 hover:text-on-surface focus:bg-keplo-accent/20 focus:text-on-surface">Canada</SelectItem>
                        <SelectItem value="jp" className="text-on-surface hover:bg-keplo-accent/20 hover:text-on-surface focus:bg-keplo-accent/20 focus:text-on-surface">Japan</SelectItem>
                        <SelectItem value="mx" className="text-on-surface hover:bg-keplo-accent/20 hover:text-on-surface focus:bg-keplo-accent/20 focus:text-on-surface">Mexico</SelectItem>
                        <SelectItem value="in" className="text-on-surface hover:bg-keplo-accent/20 hover:text-on-surface focus:bg-keplo-accent/20 focus:text-on-surface">India</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Analyze at Child Level */}
                  <div className="flex items-center gap-3 p-3 rounded-lg border border-border bg-secondary/30">
                    <input
                      type="checkbox"
                      id="analyzeChildLevel"
                      checked={analyzeChildLevel}
                      onChange={(e) => setAnalyzeChildLevel(e.target.checked)}
                      className="w-5 h-5 rounded border-2 border-keplo-accent/50 bg-transparent text-keplo-accent focus:ring-keplo-accent focus:ring-offset-0 cursor-pointer accent-keplo-accent"
                    />
                    <label htmlFor="analyzeChildLevel" className="text-sm text-on-surface cursor-pointer select-none flex-1">
                      Analyze at Child Level
                    </label>
                    <div className="relative group">
                      <div className="w-5 h-5 rounded-full border border-border flex items-center justify-center cursor-help text-on-surface-variant text-xs font-medium hover:border-keplo-accent hover:text-keplo-accent transition-colors">
                        ?
                      </div>
                      <div className="absolute bottom-full right-0 mb-2 w-64 p-3 rounded-lg bg-card border border-keplo-accent/30 text-xs text-on-surface leading-relaxed opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50 shadow-lg">
                        <p className="font-medium text-keplo-accent mb-1">Child vs Parent ASIN</p>
                        <p>When selected, reviews and data are analyzed at the child ASIN (specific variant) level. When not selected, analysis is done at the parent ASIN level which includes all variants.</p>
                        <div className="absolute bottom-0 right-4 translate-y-1/2 rotate-45 w-2 h-2 bg-card border-r border-b border-keplo-accent/30"></div>
                      </div>
                    </div>
                  </div>

                  {/* Review Amount Selection */}
                  <div>
                    <label className="text-keplo-body-sm text-on-surface mb-3 block">Choose Analysis Type</label>
                    <div className="grid grid-cols-2 gap-3">
                      <Button
                        variant="ghost"
                        onClick={() => setReviewAmount(100)}
                        className={`p-4 h-auto rounded-lg border-2 transition-all relative ${
                          reviewAmount === 100 
                            ? 'border-keplo-accent bg-keplo-accent shadow-lg shadow-keplo-accent/20' 
                            : 'border-border bg-secondary/50 hover:bg-secondary/50 hover:border-border'
                        }`}
                      >
                        {reviewAmount === 100 && (
                          <div className="absolute top-2 right-2 w-5 h-5 bg-card rounded-full flex items-center justify-center">
                            <span className="text-keplo-accent text-xs font-bold">✓</span>
                          </div>
                        )}
                        <div className="text-left">
                          <div className={`text-sm font-semibold mb-1 ${
                            reviewAmount === 100 ? 'text-primary-foreground' : 'text-on-surface'
                          }`}>Quick Analysis</div>
                          <div className={`text-xs mb-2 ${
                            reviewAmount === 100 ? 'text-primary-foreground/70' : 'text-on-surface'
                          }`}>100 Reviews</div>
                          <div className={`text-xs font-medium ${
                            reviewAmount === 100 ? 'text-primary-foreground' : 'text-keplo-accent'
                          }`}>1 Credit</div>
                          <div className={`text-xs mt-1 ${
                            reviewAmount === 100 ? 'text-primary-foreground/60' : 'text-on-surface-variant'
                          }`}>~18 minutes</div>
                        </div>
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() => setReviewAmount(500)}
                        className={`p-4 h-auto rounded-lg border-2 transition-all relative ${
                          reviewAmount === 500 
                            ? 'border-blue-400 bg-blue-400 shadow-lg shadow-blue-400/20' 
                            : 'border-border bg-secondary/50 hover:bg-secondary/50 hover:border-border'
                        }`}
                      >
                        {reviewAmount === 500 && (
                          <div className="absolute top-2 right-2 w-5 h-5 bg-card rounded-full flex items-center justify-center">
                            <span className="text-blue-400 text-xs font-bold">✓</span>
                          </div>
                        )}
                        <div className="text-left">
                          <div className={`text-sm font-semibold mb-1 ${
                            reviewAmount === 500 ? 'text-primary-foreground' : 'text-on-surface'
                          }`}>Deep Analysis</div>
                          <div className={`text-xs mb-2 ${
                            reviewAmount === 500 ? 'text-primary-foreground/70' : 'text-on-surface'
                          }`}>Up to 500 Reviews</div>
                          <div className={`text-xs font-medium ${
                            reviewAmount === 500 ? 'text-primary-foreground' : 'text-blue-400'
                          }`}>5 Credits</div>
                          <div className={`text-xs mt-1 ${
                            reviewAmount === 500 ? 'text-primary-foreground/60' : 'text-on-surface-variant'
                          }`}>~30 minutes</div>
                        </div>
                      </Button>
                    </div>
                  </div>

                  {/* System Status Message */}
                  {!isAnalysisSystemEnabled && (
                    <div className="bg-red-950/50 border border-red-400/30 p-4 rounded-lg">
                      <p className="text-keplo-body-sm text-red-300 font-medium">
                        ⚠️ Analysis System Temporarily Unavailable
                      </p>
                      <p className="text-keplo-body-xs text-red-400 mt-2">
                        We apologize for the inconvenience. Our analysis system is currently under maintenance and will be back soon. Please check back in a few minutes.
                      </p>
                    </div>
                  )}

                  {/* Credit Usage Info - Only show when system is enabled */}
                  {isAnalysisSystemEnabled && (
                    <div className={`p-4 rounded-lg border ${
                      reviewAmount === 500 
                        ? 'bg-blue-950/50 border-blue-400/30' 
                        : 'bg-keplo-accent/50 border-keplo-accent/30'
                    }`}>
                      <p className={`text-keplo-body-sm ${
                        reviewAmount === 500 ? 'text-blue-300' : 'text-keplo-accent'
                      }`}>
                        ⓘ This will use {reviewAmount === 500 ? 5 : 1} credit{reviewAmount === 500 ? 's' : ''}
                      </p>
                      <p className="text-keplo-body-xs text-on-surface-variant mt-1">
                        Processing time: ~{reviewAmount === 500 ? 30 : 18} minutes
                      </p>
                    </div>
                  )}

                  <div className="keplo-btn-group-responsive">
                    <Button
                      onClick={() => {
                        clearModalState();
                        setNewAnalysisOpen(false);
                      }}
                      variant="outline"
                      className="keplo-btn-responsive"
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={startAnalysis}
                      disabled={
                        isCreatingAnalysis ||
                        !isAnalysisSystemEnabled ||
                        userCredits < (reviewAmount === 500 ? 5 : 1) || 
                        (useUrl ? !amazonUrl || !parseAmazonUrl(amazonUrl) : !isValidAsin(newAsin))
                      }
                      variant="blue"
                      className="keplo-btn-responsive"
                    >
                      {isCreatingAnalysis ? (
                        <div className="flex items-center gap-2">
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          Creating...
                        </div>
                      ) : !isAnalysisSystemEnabled ? (
                        "System Disabled"
                      ) : (
                        "Start Analysis"
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Bulk Upload Modal */}
        {bulkUploadOpen && (
          <div className="fixed inset-0 bg-black/80 dark:bg-black/80 flex items-center justify-center p-3 sm:p-4 z-50">
            <div className="keplo-card w-full max-w-lg mx-auto border border-blue-400/30 max-h-[90vh] overflow-y-auto">
              <div className="p-4 sm:p-6">
                <h3 className="text-keplo-heading-md mb-6 flex items-center gap-2">
                  <Upload className="w-5 h-5 text-blue-400" />
                  Bulk Analysis Upload
                </h3>
                
                <div className="space-y-6">
                  {/* Instructions */}
                  <div className="bg-blue-950/50 border border-blue-400/30 p-4 rounded-lg">
                    <h4 className="text-sm font-medium text-blue-300 mb-2">Instructions:</h4>
                    <ul className="text-sm text-blue-200/80 space-y-1">
                      <li>• Enter up to 10 ASINs, one per line</li>
                      <li>• Each ASIN must be exactly 10 characters</li>
                      <li>• ASINs typically start with 'B' (e.g., B01234567890)</li>
                      <li>• Each ASIN will use 1 credit</li>
                    </ul>
                  </div>

                  {/* ASIN Text Area */}
                  <div>
                    <label className="text-keplo-body-sm text-on-surface mb-2 block flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                      ASINs (one per line)
                    </label>
                    <Textarea
                      placeholder={`B01234567890\nB09876543210\nB05555555555`}
                      value={bulkAsins}
                      onChange={(e) => setBulkAsins(e.target.value)}
                      className="keplo-input w-full min-h-[120px] text-base border-2 border-blue-500/50 focus:border-blue-400 resize-none"
                      rows={6}
                    />
                    {bulkAsins && (
                      <p className="text-xs text-blue-400 mt-2">
                        {bulkAsins.trim().split('\n').filter(line => line.trim().length > 0).length} ASINs entered
                      </p>
                    )}
                  </div>

                  {/* Marketplace Selection */}
                  <div>
                    <label className="text-keplo-body-sm text-on-surface mb-2 block">Marketplace</label>
                    <Select value={bulkMarketplace} onValueChange={setBulkMarketplace}>
                      <SelectTrigger className="keplo-input border border-blue-400/30 text-on-surface">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-card border border-blue-400/30">
                        <SelectItem value="us" className="text-white hover:bg-blue-400/10">United States</SelectItem>
                        <SelectItem value="uk" className="text-white hover:bg-blue-400/10">United Kingdom</SelectItem>
                        <SelectItem value="de" className="text-white hover:bg-blue-400/10">Germany</SelectItem>
                        <SelectItem value="fr" className="text-white hover:bg-blue-400/10">France</SelectItem>
                        <SelectItem value="it" className="text-white hover:bg-blue-400/10">Italy</SelectItem>
                        <SelectItem value="es" className="text-white hover:bg-blue-400/10">Spain</SelectItem>
                        <SelectItem value="ca" className="text-white hover:bg-blue-400/10">Canada</SelectItem>
                        <SelectItem value="jp" className="text-white hover:bg-blue-400/10">Japan</SelectItem>
                        <SelectItem value="mx" className="text-white hover:bg-blue-400/10">Mexico</SelectItem>
                        <SelectItem value="in" className="text-white hover:bg-blue-400/10">India</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* System Status Message */}
                  {!isAnalysisSystemEnabled && (
                    <div className="bg-red-950/50 border border-red-400/30 p-4 rounded-lg">
                      <p className="text-keplo-body-sm text-red-300 font-medium">
                        ⚠️ Analysis System Temporarily Unavailable
                      </p>
                      <p className="text-keplo-body-xs text-red-400 mt-2">
                        Our analysis system is currently under maintenance. Please check back in a few minutes.
                      </p>
                    </div>
                  )}

                  {/* Credit Usage Info */}
                  {isAnalysisSystemEnabled && bulkAsins && (
                    <div className="bg-blue-950/50 border border-blue-400/30 p-4 rounded-lg">
                      <p className="text-keplo-body-sm text-blue-300">
                        ⓘ This will use {bulkAsins.trim().split('\n').filter(line => line.trim().length > 0).length} credits
                      </p>
                      <p className="text-keplo-body-xs text-blue-400 mt-1">
                        You have {userCredits} credits available
                      </p>
                    </div>
                  )}

                  <div className="keplo-btn-group-responsive">
                    <Button
                      onClick={() => {
                        clearBulkModalState();
                        setBulkUploadOpen(false);
                      }}
                      variant="outline"
                      className="keplo-btn-responsive"
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handleBulkUpload}
                      disabled={
                        isBulkUploading ||
                        !isAnalysisSystemEnabled ||
                        !bulkAsins.trim() ||
                        bulkAsins.trim().split('\n').filter(line => line.trim().length > 0).length === 0 ||
                        bulkAsins.trim().split('\n').filter(line => line.trim().length > 0).length > 10 ||
                        userCredits < bulkAsins.trim().split('\n').filter(line => line.trim().length > 0).length
                      }
                      variant="blue"
                      className="keplo-btn-responsive"
                    >
                      {isBulkUploading ? (
                        <div className="flex items-center gap-2">
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          Uploading...
                        </div>
                      ) : !isAnalysisSystemEnabled ? (
                        "System Disabled"
                      ) : (
                        "Start Bulk Analysis"
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Main Image Optimiser Modal */}
        {mainImageOptimiserOpen && (
          <div className="fixed inset-0 bg-black/80 dark:bg-black/80 flex items-center justify-center p-3 sm:p-4 z-50">
            <div className="keplo-card w-full max-w-md mx-auto border border-purple-400/30 max-h-[90vh] overflow-y-auto">
              <div className="p-4 sm:p-6">
                <h3 className="text-keplo-heading-md mb-6 flex items-center gap-2">
                  <ImageIcon className="w-5 h-5 text-purple-400" />
                  Main Image Optimiser
                </h3>
                
                <div className="space-y-6">
                  {/* Description */}
                  <div className="bg-purple-950/50 border border-purple-400/30 p-4 rounded-lg">
                    <h4 className="text-sm font-medium text-purple-300 mb-2">What this does:</h4>
                    <ul className="text-sm text-purple-200/80 space-y-1">
                      <li>• Analyzes your main image and 7 competitors</li>
                      <li>• Simulates Amazon search results page</li>
                      <li>• Generates new main image concepts</li>
                      <li>• Compare your images side-by-side with competition</li>
                    </ul>
                  </div>

                  {/* Input Method Toggle */}
                  <div className="flex gap-2 bg-card border border-purple-400/30 rounded-lg p-2">
                    <Button
                      variant="ghost"
                      onClick={() => {
                        setUseMainImageUrl(false);
                        setMainImageUrl("");
                      }}
                      className={`flex-1 h-12 text-sm font-medium rounded-lg select-none touch-manipulation ${
                        !useMainImageUrl 
                          ? 'bg-[var(--keplo-btn-purple)] text-white border-2 border-[var(--keplo-btn-purple)]' 
                          : 'bg-surface-bright text-white border border-border'
                      }`}
                    >
                      ASIN
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => {
                        setUseMainImageUrl(true);
                        setMainImageAsin("");
                      }}
                      className={`flex-1 h-12 text-sm font-medium rounded-lg select-none touch-manipulation ${
                        useMainImageUrl 
                          ? 'bg-[var(--keplo-btn-blue)] text-white border-2 border-[var(--keplo-btn-blue)]' 
                          : 'bg-surface-bright text-white border border-border'
                      }`}
                    >
                      Amazon URL
                    </Button>
                  </div>

                  {/* Input Fields */}
                  {useMainImageUrl ? (
                    <div>
                      <label className="text-keplo-body-sm text-on-surface mb-2 block flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                        Amazon Product URL
                      </label>
                      <input
                        type="text"
                        placeholder="https://www.amazon.com/dp/B01234567890"
                        value={mainImageUrl}
                        onChange={(e) => setMainImageUrl(e.target.value)}
                        className="keplo-input w-full h-12 text-base border-2 border-blue-500/50 focus:border-blue-400"
                      />
                      {mainImageUrl && !parseAmazonUrl(mainImageUrl) && (
                        <p className="text-xs text-red-400 mt-2">
                          Invalid Amazon URL. Please use a valid product page URL.
                        </p>
                      )}
                    </div>
                  ) : (
                    <div>
                      <label className="text-keplo-body-sm text-on-surface mb-2 block flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-purple-500"></div>
                        ASIN
                      </label>
                      <input
                        type="text"
                        placeholder="B01234567890"
                        value={mainImageAsin}
                        onChange={(e) => setMainImageAsin(e.target.value)}
                        maxLength={10}
                        className="keplo-input w-full h-12 text-base border-2 border-purple-500/50 focus:border-purple-400"
                      />
                    </div>
                  )}

                  <div>
                    <label className="text-keplo-body-sm text-on-surface mb-2 block">Marketplace</label>
                    <Select value={mainImageMarketplace} onValueChange={setMainImageMarketplace}>
                      <SelectTrigger className="keplo-input border border-purple-400/30 text-on-surface">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-card border border-purple-400/30">
                        <SelectItem value="us" className="text-white hover:bg-purple-400/10">United States</SelectItem>
                        <SelectItem value="uk" className="text-white hover:bg-purple-400/10">United Kingdom</SelectItem>
                        <SelectItem value="de" className="text-white hover:bg-purple-400/10">Germany</SelectItem>
                        <SelectItem value="fr" className="text-white hover:bg-purple-400/10">France</SelectItem>
                        <SelectItem value="it" className="text-white hover:bg-purple-400/10">Italy</SelectItem>
                        <SelectItem value="es" className="text-white hover:bg-purple-400/10">Spain</SelectItem>
                        <SelectItem value="ca" className="text-white hover:bg-purple-400/10">Canada</SelectItem>
                        <SelectItem value="jp" className="text-white hover:bg-purple-400/10">Japan</SelectItem>
                        <SelectItem value="mx" className="text-white hover:bg-purple-400/10">Mexico</SelectItem>
                        <SelectItem value="in" className="text-white hover:bg-purple-400/10">India</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Credit Usage Info */}
                  <div className="bg-purple-950/50 border border-purple-400/30 p-4 rounded-lg">
                    <p className="text-keplo-body-sm text-purple-300">
                      ⓘ This will use 5 credits
                    </p>
                    <p className="text-keplo-body-xs text-purple-400 mt-1">
                      You have {userCredits} credits available
                    </p>
                  </div>

                  <div className="keplo-btn-group-responsive">
                    <Button
                      onClick={() => {
                        setMainImageAsin("");
                        setMainImageUrl("");
                        setUseMainImageUrl(false);
                        setMainImageOptimiserOpen(false);
                      }}
                      variant="outline"
                      className="keplo-btn-responsive"
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={startMainImageOptimiser}
                      disabled={
                        isCreatingMainImage ||
                        userCredits < 5 || 
                        (useMainImageUrl ? !mainImageUrl || !parseAmazonUrl(mainImageUrl) : !isValidAsin(mainImageAsin))
                      }
                      variant="purple"
                      className="keplo-btn-responsive"
                    >
                      {isCreatingMainImage ? (
                        <div className="flex items-center gap-2">
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          Starting...
                        </div>
                      ) : userCredits < 5 ? (
                        "Insufficient Credits"
                      ) : (
                        "Start Optimiser"
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Feedback Modal */}
        <FeedbackModal
          isOpen={feedbackModalOpen}
          onClose={() => setFeedbackModalOpen(false)}
        />

        {/* Main Image Optimiser Coming Soon Modal */}
        <MainImageOptimiserComingSoonModal
          open={mainImageComingSoonOpen}
          onClose={() => setMainImageComingSoonOpen(false)}
        />

        {/* Special Welcome Modal for aryojj@gmail.com */}
        <SpecialWelcomeModal
          isOpen={specialWelcomeOpen}
          onClose={handleSpecialWelcomeClose}
        />

        {/* Out of Credits Modal */}
        <OutOfCreditsModal
          isOpen={outOfCreditsOpen}
          onClose={() => setOutOfCreditsOpen(false)}
        />

        {/* Reviews Warning Dialog */}
        <Dialog open={reviewsWarningOpen} onOpenChange={setReviewsWarningOpen}>
          <DialogContent className="border-keplo-accent/30 max-w-md">
            <DialogHeader>
              <DialogTitle className="text-keplo-heading-md text-keplo-accent">
                Review Recommendation
              </DialogTitle>
              <DialogDescription className="text-keplo-body-md keplo-text-secondary">
                For the best results, we recommend the ASIN has at least 100 active customer reviews on Amazon.
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4">
              <div className="bg-keplo-accent/50 border border-keplo-accent/30 p-4 rounded-lg">
                <h4 className="text-sm font-medium text-keplo-accent mb-2">For best results:</h4>
                <ul className="text-sm text-keplo-accent/80 space-y-1">
                  <li>• Ideally the product has at least 100 active customer reviews</li>
                  <li>• Reviews (not just ratings) should be visible on Amazon</li>
                  <li>• Products with fewer reviews may produce less detailed insights</li>
                </ul>
              </div>
              
              <p className="text-sm keplo-text-secondary">
                You can still run an analysis with fewer reviews, but the quality of insights improves with more review data. Failed analyses will be automatically refunded.
              </p>
            </div>

            <DialogFooter className="keplo-btn-group-responsive">
              <Button
                onClick={() => setReviewsWarningOpen(false)}
                variant="outline"
                className="keplo-btn-responsive"
              >
                Cancel
              </Button>
              <Button
                onClick={proceedWithAnalysis}
                variant="blue"
                className="keplo-btn-responsive"
                disabled={isCreatingAnalysis}
              >
                {isCreatingAnalysis ? (
                  <div className="flex items-center gap-2">
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Starting...
                  </div>
                ) : (
                  "Continue Analysis"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Create Folder Dialog */}
        <Dialog open={createFolderOpen} onOpenChange={setCreateFolderOpen}>
          <DialogContent className="bg-card border-border text-white sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-on-surface">Create Project Folder</DialogTitle>
              <DialogDescription className="text-on-surface-variant">Organize your analyses and content plans into project folders.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div>
                <label className="text-sm font-medium text-on-surface mb-1.5 block">Folder Name</label>
                <Input
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="e.g., Kitchen Products Q1"
                  className="bg-secondary border-border text-white placeholder:text-muted-foreground"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-on-surface mb-1.5 block">Description (optional)</label>
                <Input
                  value={newFolderDescription}
                  onChange={(e) => setNewFolderDescription(e.target.value)}
                  placeholder="Short description..."
                  className="bg-secondary border-border text-white placeholder:text-muted-foreground"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-on-surface mb-1.5 block">Color</label>
                <div className="flex gap-2 flex-wrap">
                  {['#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#64748b'].map((color) => (
                    <button
                      key={color}
                      onClick={() => setNewFolderColor(color)}
                      className={`color-swatch w-8 h-8 rounded-full transition-all ${newFolderColor === color ? 'ring-2 ring-white ring-offset-2 ring-offset-surface-base scale-110' : 'hover:scale-105'}`}
                      style={{backgroundColor: color}}
                    />
                  ))}
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCreateFolderOpen(false)}>Cancel</Button>
              <Button
                onClick={() => createFolderMutation.mutate({ name: newFolderName, description: newFolderDescription, color: newFolderColor })}
                disabled={!newFolderName.trim() || createFolderMutation.isPending}
                variant="purple"
              >
                {createFolderMutation.isPending ? 'Creating...' : 'Create Folder'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Folder Dialog */}
        <Dialog open={editFolderOpen} onOpenChange={setEditFolderOpen}>
          <DialogContent className="bg-card border-border text-white sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-on-surface">Edit Folder</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div>
                <label className="text-sm font-medium text-on-surface mb-1.5 block">Folder Name</label>
                <Input
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="Folder name"
                  className="bg-secondary border-border text-white placeholder:text-muted-foreground"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-on-surface mb-1.5 block">Description</label>
                <Input
                  value={newFolderDescription}
                  onChange={(e) => setNewFolderDescription(e.target.value)}
                  placeholder="Short description..."
                  className="bg-secondary border-border text-white placeholder:text-muted-foreground"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-on-surface mb-1.5 block">Color</label>
                <div className="flex gap-2 flex-wrap">
                  {['#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#64748b'].map((color) => (
                    <button
                      key={color}
                      onClick={() => setNewFolderColor(color)}
                      className={`color-swatch w-8 h-8 rounded-full transition-all ${newFolderColor === color ? 'ring-2 ring-white ring-offset-2 ring-offset-surface-base scale-110' : 'hover:scale-105'}`}
                      style={{backgroundColor: color}}
                    />
                  ))}
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditFolderOpen(false)}>Cancel</Button>
              <Button
                onClick={() => editingFolder && updateFolderMutation.mutate({ id: editingFolder.id, name: newFolderName, description: newFolderDescription, color: newFolderColor })}
                disabled={!newFolderName.trim() || updateFolderMutation.isPending}
                variant="purple"
              >
                {updateFolderMutation.isPending ? 'Saving...' : 'Save Changes'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Floating Mobile New Analysis CTA */}
      <div className="fixed bottom-6 right-6 z-40 sm:hidden">
        <Button
          onClick={() => setNewAnalysisOpen(true)}
          variant="accent"
          size="lg"
          className="rounded-full w-14 h-14 p-0 shadow-lg shadow-keplo-accent/20"
          disabled={isCreatingAnalysis}
        >
          <Plus className="w-6 h-6" />
          <span className="sr-only">New Analysis</span>
        </Button>
      </div>
    </div>
  );
}