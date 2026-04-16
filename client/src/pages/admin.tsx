import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { UserManagement } from "@/components/admin/user-management";
import { AdminAnalysesPanel } from "@/components/admin/admin-analyses-panel";
import { FinancialDashboard } from "@/components/admin/financial-dashboard";
import { ConsecutiveTimeoutMonitor } from "@/components/admin/ConsecutiveTimeoutMonitor";

import VisualWorkflowPanel from "@/components/admin/visual-workflow-panel";

import MailchimpSyncPanel from "@/components/admin/mailchimp-sync-panel";
import { ConversionClubSync } from "@/components/admin/conversion-club-sync";
import { Navigation } from "@/components/layout/navigation";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Select as SelectPrimitive, SelectContent as SelectContentPrimitive, SelectItem as SelectItemPrimitive, SelectTrigger as SelectTriggerPrimitive, SelectValue as SelectValuePrimitive } from "@/components/ui/select";
import { 
  Users, 
  FileText, 
  DollarSign, 
  AlertCircle,
  CheckCircle,
  Clock,
  MessageSquare,
  BarChart3,
  Bug,
  ExternalLink,
  CreditCard,
  FileSpreadsheet,
  Workflow,
  ImageIcon,
  Briefcase,
  Megaphone,
  Mail,
  Upload,
  User,
  Settings,
  Trophy,
  RefreshCw,
  Crown,
  BookOpen,
  Flag,
  TrendingUp
} from "lucide-react";
import AdminDesignBriefs from './admin-design-briefs';
import { CcApplicationsPanel } from '@/components/admin/cc-applications-panel';
import AdminAnnouncements from './admin/AdminAnnouncements';
import AdminCcResources from './admin/AdminCcResources';
import N8NProductionManager from './admin/n8n-production-manager';
import SystemSettings from '@/components/admin/system-settings';
import { StripeErrorsDashboard } from './StripeErrorsDashboard';
import { AdminRegeneratePanel } from '@/components/admin/admin-regenerate-panel';
import { CCMembersPanel } from '@/components/admin/cc-members';
import { CcReportsPanel } from '@/components/admin/cc-reports-panel';
import { CcRevenuePanel } from '@/components/admin/cc-revenue-panel';
import { CcAnalyticsPanel } from '@/components/admin/cc-analytics-panel';
import { Link } from "wouter";

function ModerationQueuePanel() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = useState("pending");

  const { data: flags = [], isLoading } = useQuery({
    queryKey: ["/api/admin/content-flags", statusFilter],
    queryFn: async () => {
      const params = statusFilter ? `?status=${statusFilter}` : '';
      const response = await fetch(`/api/admin/content-flags${params}`, { credentials: 'include' });
      if (!response.ok) throw new Error('Failed to fetch flags');
      return response.json();
    },
  });

  const resolveMutation = useMutation({
    mutationFn: async ({ flagId, status, resolutionNote }: { flagId: number; status: string; resolutionNote?: string }) => {
      const response = await apiRequest('POST', `/api/admin/content-flags/${flagId}/resolve`, { status, resolutionNote });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/content-flags"] });
      toast({ title: "Flag resolved" });
    },
  });

  const formatDate = (date: string | null) => {
    if (!date) return "-";
    return new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
  };

  return (
    <Card className="keplo-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-white">
          <Flag className="w-5 h-5 text-red-400" />
          Content Moderation Queue
        </CardTitle>
        <div className="flex gap-2 mt-2">
          {["pending", "resolved", "dismissed"].map((s) => (
            <Button key={s} size="sm" variant={statusFilter === s ? "default" : "outline"}
              onClick={() => setStatusFilter(s)}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </Button>
          ))}
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-center py-8 text-on-surface-variant">Loading flags...</div>
        ) : (flags as any[]).length === 0 ? (
          <div className="text-center py-8 text-on-surface-variant">
            <Flag className="h-12 w-12 mx-auto mb-2 text-muted-foreground" />
            <p>No {statusFilter} flags</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead>Content</TableHead>
                <TableHead>Reporter</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(flags as any[]).map((flag: any) => (
                <TableRow key={flag.id}>
                  <TableCell>
                    <Badge variant={flag.contentType === 'post' ? 'default' : 'secondary'}>
                      {flag.contentType}
                    </Badge>
                  </TableCell>
                  <TableCell className="max-w-[200px]">
                    <div className="flex items-center gap-1">
                      <span className="truncate">{flag.contentPreview}</span>
                      {flag.contentId && (
                        <a
                          href={flag.contentType === 'post' ? `/community/post/${flag.contentId}` : flag.contentType === 'comment' ? `/community/post/${flag.postId || flag.contentId}` : '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-shrink-0 text-blue-400 hover:text-blue-300"
                          title="View flagged content"
                        >
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>{flag.reporterName}</TableCell>
                  <TableCell className="max-w-[200px] truncate">{flag.reason}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{formatDate(flag.createdAt)}</TableCell>
                  <TableCell>
                    {flag.status === 'pending' ? (
                      <div className="flex gap-1">
                        <Button size="sm" variant="destructive"
                          onClick={() => resolveMutation.mutate({ flagId: flag.id, status: 'resolved', resolutionNote: 'Reviewed and resolved' })}
                          disabled={resolveMutation.isPending}>
                          <CheckCircle className="h-3 w-3 mr-1" />Resolve
                        </Button>
                        <Button size="sm" variant="outline"
                          onClick={() => resolveMutation.mutate({ flagId: flag.id, status: 'dismissed' })}
                          disabled={resolveMutation.isPending}>
                          Dismiss
                        </Button>
                      </div>
                    ) : (
                      <Badge variant={flag.status === 'resolved' ? 'destructive' : 'secondary'}>
                        {flag.status}
                      </Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

function ChallengeParticipantsPanel() {
  const { data: participants = [], isLoading } = useQuery({
    queryKey: ["/api/admin/challenge-participants"],
    retry: false,
  });

  const formatDate = (date: string | null) => {
    if (!date) return "-";
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const truncateText = (text: string | null, maxLength: number = 50) => {
    if (!text) return "-";
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + "...";
  };

  return (
    <Card className="keplo-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-white">
          <Trophy className="w-5 h-5 text-keplo-accent" />
          Challenge Participants
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-center py-8 text-on-surface-variant">Loading participants...</div>
        ) : (participants as any[])?.length === 0 ? (
          <div className="text-center py-8 text-on-surface-variant">
            <Trophy className="h-12 w-12 mx-auto mb-2 text-muted-foreground" />
            <p>No challenge participants found</p>
          </div>
        ) : (
          <>
          {/* Mobile: Card layout */}
          <div className="md:hidden space-y-3">
            {(participants as any[]).map((p: any) => (
              <div key={p.id} className="p-3 bg-surface-base rounded-lg border border-surface-bright" data-testid={`row-participant-${p.id}`}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-white font-medium text-sm">
                    {p.firstName || p.lastName 
                      ? `${p.firstName || ""} ${p.lastName || ""}`.trim() 
                      : "-"}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {p.isAiClubMember === true ? (
                      <Badge className="bg-green-600 text-white text-xs">CC</Badge>
                    ) : p.isAiClubMember === false ? (
                      <Badge variant="secondary" className="text-xs">No CC</Badge>
                    ) : (
                      <Badge variant="outline" className="text-on-surface-variant text-xs">N/A</Badge>
                    )}
                    {p.verificationStatus === "verified" ? (
                      <Badge className="bg-blue-600 text-white text-xs">Verified</Badge>
                    ) : (
                      <Badge variant="outline" className="text-keplo-accent border-keplo-accent text-xs">Pending</Badge>
                    )}
                  </div>
                </div>
                <p className="text-on-surface text-xs mb-1 truncate">{p.email}</p>
                {p.selectedAsin && (
                  <p className="text-on-surface text-xs font-mono mb-1">ASIN: {p.selectedAsin}</p>
                )}
                {p.goals && (
                  <p className="text-on-surface-variant text-xs mb-1 line-clamp-2" title={p.goals}>{p.goals}</p>
                )}
                <p className="text-on-surface-variant text-xs">Enrolled: {formatDate(p.enrolledAt)}</p>
              </div>
            ))}
          </div>

          {/* Desktop: Table layout */}
          <div className="hidden md:block overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-surface-bright">
                  <TableHead className="text-on-surface">Name</TableHead>
                  <TableHead className="text-on-surface">Email</TableHead>
                  <TableHead className="text-on-surface">CC Member</TableHead>
                  <TableHead className="text-on-surface">Goals</TableHead>
                  <TableHead className="text-on-surface">ASIN</TableHead>
                  <TableHead className="text-on-surface">Enrolled At</TableHead>
                  <TableHead className="text-on-surface">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(participants as any[]).map((p: any) => (
                  <TableRow key={p.id} className="border-surface-bright" data-testid={`row-participant-${p.id}`}>
                    <TableCell className="text-white font-medium">
                      {p.firstName || p.lastName 
                        ? `${p.firstName || ""} ${p.lastName || ""}`.trim() 
                        : "-"}
                    </TableCell>
                    <TableCell className="text-on-surface">{p.email}</TableCell>
                    <TableCell>
                      {p.isAiClubMember === true ? (
                        <Badge className="bg-green-600 text-white">Yes</Badge>
                      ) : p.isAiClubMember === false ? (
                        <Badge variant="secondary">No</Badge>
                      ) : (
                        <Badge variant="outline" className="text-on-surface-variant">N/A</Badge>
                      )}
                    </TableCell>
                    <TableCell 
                      className="text-on-surface max-w-[200px]" 
                      title={p.goals || ""}
                    >
                      {truncateText(p.goals)}
                    </TableCell>
                    <TableCell className="text-on-surface font-mono text-sm">{p.selectedAsin || "-"}</TableCell>
                    <TableCell className="text-on-surface">{formatDate(p.enrolledAt)}</TableCell>
                    <TableCell>
                      {p.verificationStatus === "verified" ? (
                        <Badge className="bg-blue-600 text-white">Verified</Badge>
                      ) : (
                        <Badge variant="outline" className="text-keplo-accent border-keplo-accent">Pending</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default function Admin() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: analytics } = useQuery({
    queryKey: ["/api/admin/analytics"],
    retry: false,
  });

  const { data: users = [] } = useQuery({
    queryKey: ["/api/admin/users"],
    retry: false,
  });

  const { data: feedback = [] } = useQuery({
    queryKey: ["/api/admin/feedback"],
    retry: false,
  });

  const { data: errorReports = [] } = useQuery({
    queryKey: ["/api/admin/error-reports"],
    retry: false,
  });

  const { data: featureRequests = [] } = useQuery({
    queryKey: ["/api/admin/feature-requests"],
    retry: false,
  });


  const respondToFeedbackMutation = useMutation({
    mutationFn: async ({ id, response, status }: { id: number; response: string; status: string }) => {
      const res = await apiRequest("POST", `/api/admin/feedback/${id}/respond`, { response, status });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/feedback"] });
      toast({
        title: "Success",
        description: "Response sent successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const resolveFeedbackMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("PUT", `/api/admin/feedback/${id}/resolve`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/feedback"] });
      toast({
        title: "Success",
        description: "Feedback marked as resolved",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to resolve feedback",
        variant: "destructive",
      });
    },
  });

  const deleteFeedbackMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("DELETE", `/api/admin/feedback/${id}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/feedback"] });
      toast({
        title: "Success",
        description: "Feedback deleted successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete feedback",
        variant: "destructive",
      });
    },
  });

  const resolveErrorReportMutation = useMutation({
    mutationFn: async ({ id, response, status }: { id: number; response: string; status: string }) => {
      const res = await apiRequest("POST", `/api/admin/error-reports/${id}/respond`, { response, status });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/error-reports"] });
      toast({
        title: "Success",
        description: "Error report updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteErrorReportMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("DELETE", `/api/admin/error-reports/${id}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/error-reports"] });
      toast({
        title: "Success",
        description: "Error report deleted successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete error report",
        variant: "destructive",
      });
    },
  });

  const [activeTab, setActiveTab] = useState("analyses");

  const tabItems = [
    { value: "analyses", label: "Analysis", icon: BarChart3 },
    { value: "users", label: "Users", icon: Users },
    { value: "design-briefs", label: "Briefs", icon: Briefcase },
    { value: "financial", label: "Finance", icon: DollarSign },
    { value: "feedback", label: "Feedback", icon: MessageSquare },
    { value: "error-reports", label: "Errors", icon: AlertCircle },
    { value: "announcements", label: "Messages", icon: Megaphone },
    { value: "mailchimp", label: "Mailchimp", icon: Mail },
    { value: "csv-sync", label: "Stan CSV", icon: Upload },
    { value: "challenge", label: "Challenge", icon: Trophy },
    { value: "system", label: "System", icon: Settings },
    { value: "feature-requests", label: "Features", icon: FileSpreadsheet },
    { value: "stripe-errors", label: "Stripe", icon: CreditCard },
    { value: "regenerate", label: "Regenerate", icon: RefreshCw },
    { value: "cc-members", label: "CC", icon: Crown },
    { value: "cc-reports", label: "CC Reports", icon: FileText },
    { value: "cc-revenue", label: "CC Revenue", icon: DollarSign },
    { value: "cc-analytics", label: "CC Analytics", icon: TrendingUp },
    { value: "cc-resources", label: "CC Resources", icon: BookOpen },
    { value: "moderation", label: "Moderation", icon: Flag },
    { value: "cc-applications", label: "CC Apps", icon: FileText },
  ];

  const openFeedback = (feedback as any[])?.filter((msg: any) => msg.status === "open") || [];

  return (
    <div className="min-h-screen keplo-bg-gradient">
      <Navigation />
      
      <div className="keplo-container py-4 md:py-8">
        <div className="mb-6">
          <h1 className="text-xl md:text-2xl font-bold text-white mb-2">Admin Dashboard</h1>
          <p className="text-on-surface text-sm md:text-base">Platform operations and user management</p>
        </div>

        {/* Mobile-First Analytics Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-6 mb-6">
          <div className="keplo-card p-3 md:p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs md:text-sm font-medium text-on-surface">Users</div>
              <Users className="h-3 w-3 md:h-4 md:w-4 text-keplo-accent" />
            </div>
            <div className="text-lg md:text-2xl font-bold text-white">{(analytics as any)?.totalUsers || 0}</div>
          </div>

          <div className="keplo-card p-3 md:p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs md:text-sm font-medium text-on-surface">Analyses</div>
              <FileText className="h-3 w-3 md:h-4 md:w-4 text-keplo-accent" />
            </div>
            <div className="text-lg md:text-2xl font-bold text-white">{(analytics as any)?.totalAnalyses || 0}</div>
          </div>

          <div className="keplo-card p-3 md:p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs md:text-sm font-medium text-on-surface">Revenue</div>
              <DollarSign className="h-3 w-3 md:h-4 md:w-4 text-keplo-accent" />
            </div>
            <div className="text-lg md:text-2xl font-bold text-white">
              ${(analytics as any)?.revenueData?.total?.toLocaleString() || 0}
            </div>
          </div>

          <div className="keplo-card p-3 md:p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs md:text-sm font-medium text-on-surface">Issues</div>
              <MessageSquare className="h-3 w-3 md:h-4 md:w-4 text-keplo-accent" />
            </div>
            <div className="text-lg md:text-2xl font-bold text-white">{openFeedback.length}</div>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          {/* Mobile: Select dropdown */}
          <div className="md:hidden mb-6">
            <SelectPrimitive value={activeTab} onValueChange={setActiveTab}>
              <SelectTriggerPrimitive className="w-full h-12 bg-black/50 border border-keplo-accent/30 text-white">
                <SelectValuePrimitive />
              </SelectTriggerPrimitive>
              <SelectContentPrimitive>
                {tabItems.map((tab) => (
                  <SelectItemPrimitive key={tab.value} value={tab.value}>
                    <span className="flex items-center gap-2">
                      <tab.icon className="w-4 h-4" />
                      {tab.label}
                    </span>
                  </SelectItemPrimitive>
                ))}
              </SelectContentPrimitive>
            </SelectPrimitive>
          </div>

          {/* Desktop: Tab strip */}
          <div className="hidden md:block w-full overflow-x-auto mb-6">
            <TabsList className="flex h-14 gap-2 bg-black/50 border border-keplo-accent/30 rounded-lg p-2 min-w-max">
              {tabItems.map((tab) => (
                <TabsTrigger 
                  key={tab.value}
                  value={tab.value} 
                  className="flex items-center gap-2 px-4 py-2.5 text-sm text-white data-[state=active]:bg-keplo-accent data-[state=active]:text-black rounded-md whitespace-nowrap hover:bg-surface-low/10 transition-all"
                >
                  <tab.icon className="w-4 h-4" />
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          <TabsContent value="analyses" className="mt-4">
            <AdminAnalysesPanel />
          </TabsContent>

          <TabsContent value="users" className="mt-4">
            <UserManagement users={users as any[]} />
          </TabsContent>

          <TabsContent value="financial" className="mt-4">
            <FinancialDashboard />
          </TabsContent>





          <TabsContent value="announcements" className="mt-4">
            <AdminAnnouncements />
          </TabsContent>

          <TabsContent value="mailchimp" className="mt-4">
            <MailchimpSyncPanel />
          </TabsContent>

          <TabsContent value="csv-sync" className="mt-4">
            <ConversionClubSync />
          </TabsContent>

          <TabsContent value="challenge" className="mt-4">
            <ChallengeParticipantsPanel />
          </TabsContent>

          <TabsContent value="cc-members" className="mt-4">
            <CCMembersPanel />
          </TabsContent>

          <TabsContent value="system" className="mt-4">
            <div className="space-y-6">
              <ConsecutiveTimeoutMonitor />
              <SystemSettings />
            </div>
          </TabsContent>

          <TabsContent value="design-briefs" className="mt-4">
            <AdminDesignBriefs />
          </TabsContent>

          <TabsContent value="regenerate" className="mt-4">
            <AdminRegeneratePanel />
          </TabsContent>

          <TabsContent value="cc-reports" className="mt-4">
            <CcReportsPanel />
          </TabsContent>

          <TabsContent value="cc-revenue" className="mt-4">
            <CcRevenuePanel />
          </TabsContent>

          <TabsContent value="cc-analytics" className="mt-4">
            <CcAnalyticsPanel />
          </TabsContent>

          <TabsContent value="cc-resources" className="mt-4">
            <AdminCcResources />
          </TabsContent>

          <TabsContent value="moderation" className="mt-4">
            <ModerationQueuePanel />
          </TabsContent>

          <TabsContent value="cc-applications" className="mt-4">
            <CcApplicationsPanel />
          </TabsContent>

          <TabsContent value="feedback" className="mt-4">
            <Card className="keplo-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <MessageSquare className="w-5 h-5 text-blue-400" />
                  User Feedback, Support & Feature Requests
                </CardTitle>
              </CardHeader>
              <CardContent>
                {(feedback as any[])?.filter((msg: any) => 
                  msg.type === 'feedback' || msg.type === 'feature_request' || msg.type === 'support'
                ).length === 0 ? (
                  <div className="text-center py-8 text-on-surface-variant">
                    <MessageSquare className="h-12 w-12 mx-auto mb-2 text-muted-foreground" />
                    <p>No feedback messages found</p>
                  </div>
                ) : (
                  <div className="space-y-4 max-h-96 overflow-y-auto">
                    {(feedback as any[])?.filter((msg: any) => 
                      msg.type === 'feedback' || msg.type === 'feature_request' || msg.type === 'support'
                    ).map((feedbackMsg: any) => (
                      <div key={feedbackMsg.id} className="p-3 md:p-4 bg-blue-900/20 rounded-lg border border-blue-500/30">
                        <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between mb-3">
                          <div className="flex items-start gap-2 flex-wrap">
                            <User className="h-4 w-4 text-on-surface-variant flex-shrink-0 mt-0.5" />
                            <div className="flex flex-col min-w-0">
                              <span className="font-medium text-white text-sm">
                                {feedbackMsg.firstName && feedbackMsg.lastName 
                                  ? `${feedbackMsg.firstName} ${feedbackMsg.lastName}` 
                                  : feedbackMsg.username || 'Unknown User'}
                              </span>
                              {feedbackMsg.userEmail && (
                                <span className="text-xs md:text-sm text-on-surface truncate">{feedbackMsg.userEmail}</span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <Badge variant={
                                feedbackMsg.type === 'feature_request' ? 'default' : 
                                feedbackMsg.type === 'support' ? 'destructive' : 
                                'secondary'
                              } className="text-xs">
                                {feedbackMsg.type === 'feature_request' ? 'Feature Request' : 
                                 feedbackMsg.type === 'support' ? 'Support' : 
                                 'Feedback'}
                              </Badge>
                              <Badge variant={
                                feedbackMsg.status === 'pending' ? 'default' :
                                feedbackMsg.status === 'resolved' ? 'secondary' : 
                                'outline'
                              } className="text-xs">
                                {feedbackMsg.status}
                              </Badge>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 text-xs text-on-surface-variant flex-shrink-0">
                            <Clock className="h-3 w-3" />
                            {new Date(feedbackMsg.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                        
                        <div className="mb-3">
                          <h4 className="font-medium text-white mb-1 text-sm md:text-base">{feedbackMsg.subject}</h4>
                          <p className="text-on-surface text-xs md:text-sm">{feedbackMsg.message}</p>
                        </div>
                        
                        {feedbackMsg.adminResponse && (
                          <div className="mt-3 p-2 md:p-3 bg-blue-900/30 border border-blue-500/40 rounded">
                            <p className="text-xs md:text-sm text-blue-400 font-medium mb-1">Admin Response:</p>
                            <p className="text-xs md:text-sm text-blue-300">{feedbackMsg.adminResponse}</p>
                          </div>
                        )}
                        
                        <div className="mt-3 text-xs text-on-surface-variant flex flex-wrap gap-x-4 gap-y-1">
                          <span>From: {feedbackMsg.userEmail}</span>
                          {feedbackMsg.updatedAt && feedbackMsg.updatedAt !== feedbackMsg.createdAt && (
                            <span>Updated: {new Date(feedbackMsg.updatedAt).toLocaleDateString()}</span>
                          )}
                        </div>
                        
                        <div className="mt-3 flex flex-wrap gap-2">
                          {feedbackMsg.status !== 'resolved' && (
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => resolveFeedbackMutation.mutate(feedbackMsg.id)}
                              disabled={resolveFeedbackMutation.isPending}
                              className="text-xs"
                            >
                              {resolveFeedbackMutation.isPending ? "Resolving..." : "Mark Resolved"}
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => {
                              if (confirm("Are you sure you want to delete this feedback? This action cannot be undone.")) {
                                deleteFeedbackMutation.mutate(feedbackMsg.id);
                              }
                            }}
                            disabled={deleteFeedbackMutation.isPending}
                            className="text-xs"
                          >
                            {deleteFeedbackMutation.isPending ? "Deleting..." : "Delete"}
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="error-reports" className="mt-4">
            <Card className="keplo-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <AlertCircle className="w-5 h-5 text-red-400" />
                  Error Reports & Support Issues
                </CardTitle>
              </CardHeader>
              <CardContent>
                {(errorReports as any[])?.length === 0 ? (
                  <div className="text-center py-8 text-on-surface-variant">
                    <AlertCircle className="h-12 w-12 mx-auto mb-2 text-muted-foreground" />
                    <p>No error reports found</p>
                  </div>
                ) : (
                  <div className="space-y-4 max-h-96 overflow-y-auto">
                    {(errorReports as any[])?.map((report: any) => (
                      <div key={report.id} className="p-3 md:p-4 bg-red-900/20 rounded-lg border border-red-500/30">
                        <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between mb-3">
                          <div className="flex items-start gap-2 flex-wrap">
                            <User className="h-4 w-4 text-on-surface-variant flex-shrink-0 mt-0.5" />
                            <div className="flex flex-col min-w-0">
                              <span className="font-medium text-white text-sm">
                                {report.userFirstName && report.userLastName 
                                  ? `${report.userFirstName} ${report.userLastName}` 
                                  : report.userEmail || 'Unknown User'}
                              </span>
                              {report.userEmail && (
                                <span className="text-xs md:text-sm text-on-surface truncate">{report.userEmail}</span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <Badge variant="destructive" className="text-xs">
                                Error Report
                              </Badge>
                              <Badge variant={
                                report.status === 'open' ? 'default' :
                                report.status === 'resolved' ? 'secondary' : 
                                report.status === 'investigating' ? 'outline' :
                                'outline'
                              } className="text-xs">
                                {report.status}
                              </Badge>
                              <Badge variant={
                                report.priority === 'critical' ? 'destructive' :
                                report.priority === 'high' ? 'default' :
                                report.priority === 'medium' ? 'secondary' :
                                'outline'
                              } className="text-xs">
                                {report.priority}
                              </Badge>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 text-xs text-on-surface-variant flex-shrink-0">
                            <Clock className="h-3 w-3" />
                            {new Date(report.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                        
                        <div className="mb-3">
                          <h4 className="font-medium text-white mb-1 text-sm md:text-base">{report.subject}</h4>
                          <p className="text-on-surface text-xs md:text-sm">{report.description}</p>
                        </div>
                        
                        {report.analysis && (
                          <div className="mb-3 p-2 md:p-3 bg-blue-900/20 border border-blue-500/30 rounded">
                            <p className="text-xs md:text-sm text-blue-400 font-medium mb-1">Related Analysis:</p>
                            <div className="text-xs md:text-sm text-blue-300">
                              <div>Analysis #{report.analysis.id} - {report.analysis.asin}</div>
                              <div className="text-xs text-blue-400">Status: {report.analysis.status} | Market: {report.analysis.marketplace}</div>
                              {report.analysis.productTitle && (
                                <div className="text-xs text-blue-400 truncate">{report.analysis.productTitle}</div>
                              )}
                            </div>
                          </div>
                        )}
                        
                        {report.adminResponse && (
                          <div className="mt-3 p-2 md:p-3 bg-green-900/20 border border-green-500/30 rounded">
                            <p className="text-xs md:text-sm text-green-400 font-medium mb-1">Admin Response:</p>
                            <p className="text-xs md:text-sm text-green-300">{report.adminResponse}</p>
                          </div>
                        )}
                        
                        <div className="mt-3 text-xs text-on-surface-variant flex flex-wrap gap-x-4 gap-y-1">
                          <span>From: {report.userEmail}</span>
                          {report.webhookId && (
                            <span>Webhook: {report.webhookId}</span>
                          )}
                          {report.updatedAt && report.updatedAt !== report.createdAt && (
                            <span>Updated: {new Date(report.updatedAt).toLocaleDateString()}</span>
                          )}
                        </div>
                        
                        <div className="mt-3 flex flex-wrap gap-2">
                          {report.status !== 'resolved' && (
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => resolveErrorReportMutation.mutate({ 
                                id: report.id, 
                                response: "Issue resolved by admin", 
                                status: "resolved" 
                              })}
                              disabled={resolveErrorReportMutation.isPending}
                              className="text-xs"
                            >
                              {resolveErrorReportMutation.isPending ? "Resolving..." : "Mark Resolved"}
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => {
                              if (confirm("Are you sure you want to delete this error report? This action cannot be undone.")) {
                                deleteErrorReportMutation.mutate(report.id);
                              }
                            }}
                            disabled={deleteErrorReportMutation.isPending}
                            className="text-xs"
                          >
                            {deleteErrorReportMutation.isPending ? "Deleting..." : "Delete"}
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="feature-requests" className="mt-4">
            <Card className="keplo-card">
              <CardHeader>
                <CardTitle className="text-xl text-white">Feature Requests</CardTitle>
              </CardHeader>
              <CardContent>
                {(featureRequests as any[])?.length === 0 ? (
                  <p className="text-on-surface-variant">No feature requests yet.</p>
                ) : (
                  <div className="space-y-4">
                    {(featureRequests as any[])?.map((request: any) => (
                      <div key={request.id} className="p-3 md:p-4 bg-surface-base rounded-lg">
                        <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between mb-3">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <Badge variant={
                              request.priority === 'critical' ? 'destructive' :
                              request.priority === 'high' ? 'default' :
                              request.priority === 'medium' ? 'secondary' :
                              'outline'
                            } className="text-xs">
                              {request.priority}
                            </Badge>
                            <Badge variant={
                              request.status === 'pending' ? 'outline' :
                              request.status === 'reviewing' ? 'secondary' :
                              request.status === 'planned' ? 'default' :
                              request.status === 'in_progress' ? 'default' :
                              request.status === 'completed' ? 'secondary' :
                              'destructive'
                            } className="text-xs">
                              {request.status}
                            </Badge>
                            {request.upvotes > 0 && (
                              <Badge variant="outline" className="text-xs">
                                👍 {request.upvotes}
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-1 text-xs text-on-surface-variant flex-shrink-0">
                            <Clock className="h-3 w-3" />
                            {new Date(request.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                        
                        <div className="mb-3">
                          <h4 className="font-medium text-white mb-1 text-sm md:text-base">{request.title}</h4>
                          <p className="text-on-surface text-xs md:text-sm">{request.description}</p>
                        </div>
                        
                        {request.productAsin && (
                          <div className="mb-2 text-xs text-on-surface-variant">
                            Product ASIN: {request.productAsin}
                          </div>
                        )}
                        
                        {request.source && (
                          <div className="mb-2 text-xs text-on-surface-variant">
                            Source: {request.source}
                          </div>
                        )}
                        
                        {request.adminNotes && (
                          <div className="mt-3 p-2 md:p-3 bg-blue-900/20 border border-blue-500/30 rounded">
                            <p className="text-xs md:text-sm text-blue-400 font-medium mb-1">Admin Notes:</p>
                            <p className="text-xs md:text-sm text-blue-300">{request.adminNotes}</p>
                          </div>
                        )}
                        
                        <div className="mt-3 flex flex-col sm:flex-row gap-2">
                          <select
                            className="keplo-input text-xs flex-1 sm:flex-none"
                            value={request.status}
                            onChange={(e) => {
                              apiRequest("PUT", `/api/admin/feature-requests/${request.id}`, {
                                status: e.target.value
                              }).then(() => {
                                queryClient.invalidateQueries({ queryKey: ["/api/admin/feature-requests"] });
                                toast({
                                  title: "Status updated",
                                  description: "Feature request status updated successfully",
                                });
                              });
                            }}
                          >
                            <option value="pending">Pending</option>
                            <option value="reviewing">Reviewing</option>
                            <option value="planned">Planned</option>
                            <option value="in_progress">In Progress</option>
                            <option value="completed">Completed</option>
                            <option value="rejected">Rejected</option>
                          </select>
                          
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => {
                              if (confirm("Are you sure you want to delete this feature request?")) {
                                apiRequest("DELETE", `/api/admin/feature-requests/${request.id}`)
                                  .then(() => {
                                    queryClient.invalidateQueries({ queryKey: ["/api/admin/feature-requests"] });
                                    toast({
                                      title: "Deleted",
                                      description: "Feature request deleted successfully",
                                    });
                                  });
                              }
                            }}
                            className="text-xs w-full sm:w-auto"
                          >
                            Delete
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="stripe-errors" className="mt-4">
            <StripeErrorsDashboard />
          </TabsContent>

          <TabsContent value="n8n-production" className="mt-4">
            <N8NProductionManager />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
