import React, { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { 
  Search, 
  Hash, 
  Eye, 
  RotateCcw, 
  Clock, 
  AlertTriangle,
  Copy,
  User,
  Mail,
  Users,
  RefreshCw,
  Download,
  FileText,
  Timer
} from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";

// Helper function to format completion time
const formatCompletionTime = (seconds: number | null): string => {
  if (!seconds) return "N/A";
  
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  
  if (minutes >= 60) {
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return `${hours}h ${remainingMinutes}m`;
  }
  
  if (minutes > 0) {
    return `${minutes}m ${remainingSeconds}s`;
  }
  
  return `${seconds}s`;
};

export function AdminAnalysesPanel() {
  const [searchTerm, setSearchTerm] = useState("");
  const [showFailedOnly, setShowFailedOnly] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [allAnalyses, setAllAnalyses] = useState<any[]>([]);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Copy email to clipboard
  const copyEmail = async (email: string) => {
    try {
      await navigator.clipboard.writeText(email);
      // Removed toast notification as requested by user
      // toast({
      //   title: "Email Copied",
      //   description: `${email} copied to clipboard`
      // });
    } catch (err) {
      toast({
        title: "Copy Failed",
        description: "Could not copy email to clipboard",
        variant: "destructive"
      });
    }
  };

  // Copy all visible emails to clipboard
  const copyAllEmails = async () => {
    try {
      const emails = filteredAnalyses
        .map((analysis: any) => analysis.user?.email)
        .filter((email: string) => email && email.trim() !== '')
        .filter((email: string, index: number, arr: string[]) => arr.indexOf(email) === index); // Remove duplicates

      if (emails.length === 0) {
        toast({
          title: "No Emails Found",
          description: "No user emails available to copy",
          variant: "destructive"
        });
        return;
      }

      const emailList = emails.join('\n');
      await navigator.clipboard.writeText(emailList);
      
      // Removed toast notification as requested by user
      // toast({
      //   title: "All Emails Copied",
      //   description: `${emails.length} unique email addresses copied to clipboard`
      // });
    } catch (err) {
      toast({
        title: "Copy Failed",
        description: "Could not copy emails to clipboard",
        variant: "destructive"
      });
    }
  };

  // Fetch paginated analyses with more frequent updates
  const { data: analysesData, isLoading: analysesLoading, refetch: refetchAnalyses } = useQuery({
    queryKey: ['/api/admin/analyses', currentPage],
    queryFn: async () => {
      const response = await fetch(`/api/admin/analyses?page=${currentPage}`, {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Failed to fetch analyses');
      const data = await response.json();
      
      // Append new analyses to existing ones for "load more" functionality
      if (currentPage === 1) {
        setAllAnalyses(data.analyses);
      } else {
        setAllAnalyses(prev => [...prev, ...data.analyses]);
      }
      
      return data;
    },
    refetchInterval: 10000, // Check every 10 seconds for real-time admin monitoring
    refetchOnWindowFocus: true,
    refetchOnMount: true
  });
  
  // Load more analyses
  const loadMore = () => {
    setCurrentPage(prev => prev + 1);
  };
  
  // Reset when refreshing
  const handleRefresh = () => {
    setCurrentPage(1);
    setAllAnalyses([]);
    refetchAnalyses();
  };

  // Reset and restart analysis mutation - restarts with new N8N webhook
  const resetAnalysisMutation = useMutation({
    mutationFn: async ({ analysisId }: { analysisId: number }) => {
      const response = await fetch(`/api/admin/reset-analysis`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ analysisId })
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(error || 'Failed to reset and restart analysis');
      }

      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/analyses'] });
      // Removed toast notification as requested by user
      // toast({
      //   title: "Analysis Restarted",
      //   description: `Analysis ${data.analysisId} is now processing from scratch with new N8N data`
      // });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to reset and restart analysis",
        variant: "destructive"
      });
    }
  });

  // Re-run analysis mutation
  const rerunAnalysisMutation = useMutation({
    mutationFn: async ({ analysisId }: { analysisId: number }) => {
      const response = await fetch(`/api/admin/rerun-analysis`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ analysisId })
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(error);
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/analyses'] });
      // Removed toast notification as requested by user
      // toast({
      //   title: "Analysis Restarted",
      //   description: "The analysis has been restarted and will begin processing"
      // });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to restart analysis",
        variant: "destructive"
      });
    }
  });

  // Sync analysis mutation (for when N8N succeeded but webhook failed)
  const syncAnalysisMutation = useMutation({
    mutationFn: async ({ analysisId }: { analysisId: number }) => {
      const response = await fetch(`/api/admin/sync-analysis`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ analysisId })
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(error);
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/analyses'] });
      // Removed toast notification as requested by user
      // toast({
      //   title: "Analysis Synced",
      //   description: "The analysis status has been updated to completed"
      // });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to sync analysis",
        variant: "destructive"
      });
    }
  });

  // Recover data mutation (for completed analyses without data)
  const recoverDataMutation = useMutation({
    mutationFn: async ({ analysisId }: { analysisId: number }) => {
      const response = await fetch(`/api/admin/recover-analysis-data`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ analysisId })
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(error);
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/analyses'] });
      // Removed toast notification as requested by user
      // toast({
      //   title: "Data Recovery Initiated",
      //   description: "Data recovery request sent to N8N. Analysis will be updated when data is received."
      // });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to recover analysis data",
        variant: "destructive"
      });
    }
  });

  const problemCounts = useMemo(() => {
    if (!allAnalyses || !Array.isArray(allAnalyses)) return { failed: 0, timeout: 0, missingData: 0, total: 0 };
    const failed = allAnalyses.filter((a: any) => a.status === 'failed').length;
    const timeout = allAnalyses.filter((a: any) => a.status === 'timeout').length;
    const missingData = allAnalyses.filter((a: any) => a.status === 'completed' && !a.results).length;
    return { failed, timeout, missingData, total: failed + timeout + missingData };
  }, [allAnalyses]);

  // Filter analyses based on search term and failed status
  const filteredAnalyses = useMemo(() => {
    if (!allAnalyses || !Array.isArray(allAnalyses)) return [];
    
    return allAnalyses.filter((analysis: any) => {
      // Search filter
      const searchLower = searchTerm.toLowerCase();
      const matchesSearch = !searchTerm || (
        analysis.asin?.toLowerCase().includes(searchLower) ||
        analysis.user?.email?.toLowerCase().includes(searchLower) ||
        analysis.id?.toString().includes(searchLower)
      );
      
      // Status filter
      const matchesStatus = !showFailedOnly || 
        analysis.status === 'failed' || 
        analysis.status === 'timeout';
      
      return matchesSearch && matchesStatus;
    });
  }, [allAnalyses, searchTerm, showFailedOnly]);

  return (
    <div className="space-y-4">
      {/* Search Section - Mobile Optimized */}
      <div className="keplo-card p-3 md:p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-on-surface-variant" />
            <Input
              placeholder="Search by ASIN, email, or ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 h-12 md:h-10 bg-black/50 border-keplo-accent/30 text-white placeholder:text-on-surface-variant focus:border-keplo-accent text-base md:text-sm"
            />
          </div>
          
          <div className="flex items-center justify-between gap-3 md:gap-4">
            {/* Failed Analysis Filter Toggle */}
            <div className="flex items-center gap-2">
              <Switch
                checked={showFailedOnly}
                onCheckedChange={setShowFailedOnly}
                className="data-[state=checked]:bg-red-600"
              />
              <span className="text-sm md:text-sm text-on-surface whitespace-nowrap">
                Failed Only
              </span>
            </div>
            
            {/* Bulk Copy Emails Button */}
            <Button
              onClick={copyAllEmails}
              variant="outline"
              className="flex items-center gap-2 bg-keplo-accent hover:bg-keplo-accent text-black border-keplo-accent px-3 md:px-4 py-2 h-12 md:h-10 text-sm md:text-sm font-medium"
              disabled={!filteredAnalyses || filteredAnalyses.length === 0}
            >
              <Users className="w-4 h-4" />
              <span className="hidden sm:inline">Copy All Emails</span>
              <span className="sm:hidden">Copy All</span>
              {filteredAnalyses && (
                <Badge variant="secondary" className="ml-1 bg-black/20 text-xs">
                  {filteredAnalyses.filter((a: any) => a.user?.email).length}
                </Badge>
              )}
            </Button>
          </div>
        </div>
      </div>

      {problemCounts.total > 0 && (
        <div className="rounded-lg border border-red-500/40 bg-red-950/30 p-3 md:p-4">
          <div className="flex items-center gap-3 flex-wrap">
            <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0" />
            <span className="text-sm font-semibold text-red-300">Attention Required</span>
            <div className="flex items-center gap-2 flex-wrap">
              {problemCounts.failed > 0 && (
                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-900/40 text-red-400 border border-red-400/30">
                  {problemCounts.failed} Failed
                </span>
              )}
              {problemCounts.timeout > 0 && (
                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-orange-900/40 text-orange-400 border border-orange-400/30">
                  {problemCounts.timeout} Timeout
                </span>
              )}
              {problemCounts.missingData > 0 && (
                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-keplo-accent/40 text-keplo-accent border border-keplo-accent/30">
                  {problemCounts.missingData} Missing Data
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Analysis List Header - Mobile Optimized */}
      <div className="keplo-card p-3 md:p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-4 mb-4">
          <div className="flex items-center gap-2 flex-wrap">
            {showFailedOnly ? (
              <AlertTriangle className="w-5 h-5 text-red-400" />
            ) : (
              <Hash className="w-5 h-5 text-keplo-accent" />
            )}
            <h2 className="text-base md:text-lg font-bold text-white">
              {showFailedOnly ? 'Failed Analyses' : 'All Analyses'} ({filteredAnalyses.length})
            </h2>
            {showFailedOnly && (
              <Badge variant="secondary" className="bg-red-900/30 text-red-400 border-red-400/30 text-xs">
                Failed Filter Active
              </Badge>
            )}
          </div>
          <div className="flex items-center justify-between gap-3 md:gap-4">
            <div className="flex items-center gap-2 text-xs md:text-sm text-on-surface-variant">
              <Mail className="w-3 md:w-4 h-3 md:h-4" />
              <span>
                {filteredAnalyses?.filter((a: any) => a.user?.email).length || 0} emails
              </span>
            </div>
            <Button
              onClick={handleRefresh}
              variant="outline"
              size="sm"
              className="flex items-center gap-2 h-10 md:h-8 px-3 bg-blue-600 hover:bg-blue-700 text-white border-blue-600 text-sm"
              disabled={analysesLoading}
            >
              <RefreshCw className={`w-3 h-3 ${analysesLoading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
          </div>
        </div>
        {/* Analysis Items */}
        {analysesLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin w-6 h-6 border-2 border-keplo-accent border-t-transparent rounded-full" />
          </div>
        ) : filteredAnalyses.length === 0 ? (
          <div className="text-center py-8 text-on-surface-variant">
            No analyses found
          </div>
        ) : (
          <div className="space-y-3">
            {filteredAnalyses.map((analysis: any) => (
              <div key={analysis.id} className="keplo-card p-3 md:p-4 hover:bg-surface-high/50 transition-colors">
                <div className="flex flex-col gap-3">
                  {/* Analysis Info Row - Mobile Optimized */}
                  <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <div className="w-10 h-10 md:w-10 md:h-10 bg-keplo-accent/20 rounded-lg flex items-center justify-center flex-shrink-0">
                        <Hash className="w-4 h-4 md:w-5 md:h-5 text-keplo-accent" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <span className="font-semibold text-white text-sm md:text-sm">#{analysis.id}</span>
                          <span className="text-on-surface-variant">•</span>
                          <span className="font-medium text-on-surface text-sm md:text-sm">{analysis.asin}</span>
                          <span className="text-xs text-on-surface-variant uppercase px-2 py-1 bg-black/30 rounded">
                            {analysis.marketplace || 'US'}
                          </span>
                          {/* Review Count Badge */}
                          <span 
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                              analysis.reviewAmount === 500 
                                ? 'bg-purple-900/30 text-purple-400 border border-purple-400/30' 
                                : 'bg-blue-900/30 text-blue-400 border border-blue-400/30'
                            }`}
                            title={`Analysis of ${analysis.reviewAmount || 100} reviews`}
                          >
                            <FileText className="w-3 h-3" />
                            {analysis.reviewAmount || 100} reviews
                          </span>
                          {/* Retry Count Badge (for 500-review analyses) */}
                          {analysis.reviewAmount === 500 && analysis.retryCount > 0 && (
                            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-orange-900/30 text-orange-400 border border-orange-400/30">
                              Restart {analysis.retryCount}/2
                            </span>
                          )}
                        </div>
                        <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-3 text-xs text-on-surface-variant">
                          <div className="flex items-center gap-2">
                            <User className="w-3 h-3" />
                            <span className="text-on-surface text-sm md:text-xs">
                              {analysis.user?.firstName && analysis.user?.lastName 
                                ? `${analysis.user.firstName} ${analysis.user.lastName}`
                                : analysis.user?.firstName || analysis.user?.lastName || analysis.user?.email?.split('@')[0] || 'Unknown User'}
                            </span>
                          </div>
                          <button 
                            onClick={() => copyEmail(analysis.user?.email || '')}
                            className="flex items-center gap-1 px-3 py-2 md:px-2 md:py-1 rounded bg-keplo-accent/20 hover:bg-keplo-accent/40 text-keplo-accent hover:text-keplo-accent transition-all duration-200 border border-keplo-accent/30 hover:border-keplo-accent/60 text-sm md:text-xs w-fit"
                            disabled={!analysis.user?.email}
                            title="Click to copy email address"
                          >
                            <Mail className="w-4 h-4 md:w-3 md:h-3" />
                            <span className="truncate max-w-[200px] md:max-w-[160px] font-medium">
                              {analysis.user?.email || 'No email'}
                            </span>
                            <Copy className="w-4 h-4 md:w-3 md:h-3 opacity-70" />
                          </button>
                          <span className="text-sm md:text-xs">{new Date(analysis.createdAt).toLocaleDateString()}</span>
                          {/* Completion Time Display */}
                          {analysis.status === 'completed' && (
                            <span className="inline-flex items-center gap-1 text-xs text-green-400">
                              <Timer className="w-3 h-3" />
                              Completed in {formatCompletionTime(analysis.completionTime)}
                            </span>
                          )}
                          {analysis.status === 'processing' && analysis.processingStartedAt && (
                            <span className="inline-flex items-center gap-1 text-xs text-blue-400">
                              <Clock className="w-3 h-3 animate-spin" />
                              Processing for {formatCompletionTime(
                                Math.floor((Date.now() - new Date(analysis.processingStartedAt).getTime()) / 1000)
                              )}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    {/* Status Badge and Stuck States */}
                    <div className="flex-shrink-0 self-start flex flex-col gap-2">
                      {analysis.status === 'completed' && (
                        <span className="inline-flex items-center px-3 py-2 md:px-3 md:py-1 rounded-full text-sm md:text-xs font-medium bg-green-900/20 text-green-400 border border-green-400/30">
                          Completed
                        </span>
                      )}
                      {analysis.status === 'processing' && (
                        <span className="inline-flex items-center px-3 py-2 md:px-3 md:py-1 rounded-full text-sm md:text-xs font-medium bg-blue-900/20 text-blue-400 border border-blue-400/30">
                          Processing
                        </span>
                      )}
                      {analysis.status === 'failed' && (
                        <span className="inline-flex items-center px-3 py-2 md:px-3 md:py-1 rounded-full text-sm md:text-xs font-medium bg-red-900/20 text-red-400 border border-red-400/30">
                          Failed
                        </span>
                      )}
                      {analysis.status === 'timeout' && (
                        <span className="inline-flex items-center px-3 py-2 md:px-3 md:py-1 rounded-full text-sm md:text-xs font-medium bg-orange-900/20 text-orange-400 border border-orange-400/30">
                          <Clock className="w-4 h-4 md:w-3 md:h-3 mr-1" />
                          Timeout
                        </span>
                      )}
                      {analysis.status === 'completed' && !analysis.results && (
                        <span className="inline-flex items-center px-3 py-2 md:px-3 md:py-1 rounded-full text-sm md:text-xs font-medium bg-keplo-accent/20 text-keplo-accent border border-keplo-accent/30">
                          <AlertTriangle className="w-4 h-4 md:w-3 md:h-3 mr-1" />
                          Missing Data
                        </span>
                      )}
                    </div>
                  </div>
                  
                  {(analysis.status === 'failed' || analysis.status === 'timeout') && analysis.errorMessage && (
                    <div className="mt-2 px-3 py-2 rounded-md bg-red-950/30 border border-red-500/20">
                      <p className="text-xs text-red-300/80 line-clamp-2">{analysis.errorMessage}</p>
                    </div>
                  )}

                  {/* Action Buttons Row - Mobile Optimized */}
                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between pt-3 border-t">
                    <div className="flex items-center">
                      <Link href={`/admin/analysis/${analysis.id}`} className="flex-1 md:flex-initial">
                        <Button size="sm" variant="outline" className="w-full md:w-auto h-12 md:h-8 px-4 md:px-3 text-sm md:text-xs bg-blue-600 hover:bg-blue-700 text-white border-blue-600 font-medium">
                          <Eye className="w-4 h-4 md:w-3 md:h-3 mr-2 md:mr-1" />
                          View Report
                        </Button>
                      </Link>
                    </div>
                    
                    <div className="flex items-center gap-2 md:gap-2">
                      {/* Reset Button for Timeout Analyses - Restarts with new N8N webhook */}
                      {analysis.status === "timeout" && (
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="flex-1 md:flex-initial h-12 md:h-8 px-4 md:px-3 text-sm md:text-xs bg-orange-600 hover:bg-orange-700 text-white border-orange-600 font-medium"
                          onClick={() => resetAnalysisMutation.mutate({ analysisId: analysis.id })}
                          disabled={resetAnalysisMutation.isPending}
                        >
                          {resetAnalysisMutation.isPending ? (
                            <div className="w-4 h-4 md:w-3 md:h-3 animate-spin border border-white border-t-transparent rounded-full mr-2 md:mr-1" />
                          ) : (
                            <RotateCcw className="w-4 h-4 md:w-3 md:h-3 mr-2 md:mr-1" />
                          )}
                          Restart
                        </Button>
                      )}
                      
                      {/* Sync Button for Processing Analyses (when N8N succeeded but webhook failed) */}
                      {analysis.status === "processing" && (
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="flex-1 md:flex-initial h-12 md:h-8 px-4 md:px-3 text-sm md:text-xs bg-green-600 hover:bg-green-700 text-white border-green-600 font-medium"
                          onClick={() => syncAnalysisMutation.mutate({ analysisId: analysis.id })}
                          disabled={syncAnalysisMutation.isPending}
                        >
                          {syncAnalysisMutation.isPending ? (
                            <div className="w-4 h-4 md:w-3 md:h-3 animate-spin border border-white border-t-transparent rounded-full mr-2 md:mr-1" />
                          ) : (
                            <RefreshCw className="w-4 h-4 md:w-3 md:h-3 mr-2 md:mr-1" />
                          )}
                          Sync
                        </Button>
                      )}
                      
                      {/* Recover Data Button for Completed Analyses without Data */}
                      {analysis.status === "completed" && !analysis.results && (
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="flex-1 md:flex-initial h-12 md:h-8 px-4 md:px-3 text-sm md:text-xs bg-purple-600 hover:bg-purple-700 text-white border-purple-600 font-medium"
                          onClick={() => recoverDataMutation.mutate({ analysisId: analysis.id })}
                          disabled={recoverDataMutation.isPending}
                        >
                          {recoverDataMutation.isPending ? (
                            <div className="w-4 h-4 md:w-3 md:h-3 animate-spin border border-white border-t-transparent rounded-full mr-2 md:mr-1" />
                          ) : (
                            <Download className="w-4 h-4 md:w-3 md:h-3 mr-2 md:mr-1" />
                          )}
                          <span className="hidden sm:inline">Recover Data</span>
                          <span className="sm:hidden">Recover</span>
                        </Button>
                      )}

                      {/* Retry Button for Failed Analyses */}
                      {(analysis.status === "failed" || analysis.status === "timeout") && (
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="flex-1 md:flex-initial h-12 md:h-8 px-4 md:px-3 text-sm md:text-xs bg-keplo-accent hover:bg-keplo-accent text-black border-keplo-accent font-medium"
                          onClick={() => rerunAnalysisMutation.mutate({ analysisId: analysis.id })}
                          disabled={rerunAnalysisMutation.isPending}
                        >
                          {rerunAnalysisMutation.isPending ? (
                            <div className="w-4 h-4 md:w-3 md:h-3 animate-spin border border-black border-t-transparent rounded-full mr-2 md:mr-1" />
                          ) : (
                            <RotateCcw className="w-4 h-4 md:w-3 md:h-3 mr-2 md:mr-1" />
                          )}
                          Retry
                        </Button>
                      )}

                      {/* Reanalyze Button for Completed Analyses */}
                      {analysis.status === "completed" && (
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="flex-1 md:flex-initial h-12 md:h-8 px-4 md:px-3 text-sm md:text-xs bg-amber-600 hover:bg-amber-700 text-black border-amber-600 font-medium"
                          onClick={() => rerunAnalysisMutation.mutate({ analysisId: analysis.id })}
                          disabled={rerunAnalysisMutation.isPending}
                        >
                          {rerunAnalysisMutation.isPending ? (
                            <div className="w-4 h-4 md:w-3 md:h-3 animate-spin border border-black border-t-transparent rounded-full mr-2 md:mr-1" />
                          ) : (
                            <RotateCcw className="w-4 h-4 md:w-3 md:h-3 mr-2 md:mr-1" />
                          )}
                          Reanalyze
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
            
            {/* Load More Button */}
            {analysesData?.pagination?.hasMore && (
              <div className="flex justify-center pt-4">
                <Button
                  onClick={loadMore}
                  variant="outline"
                  className="bg-blue-600 hover:bg-blue-700 text-white border-blue-600"
                  disabled={analysesLoading}
                >
                  Load More Analyses
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}