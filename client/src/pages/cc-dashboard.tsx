import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Navigation } from "@/components/layout/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { CC_FORUM_CATEGORY_LABELS } from "@shared/schema";
import type { LucideIcon } from "lucide-react";
import {
  Crown,
  FileText,
  Send,
  Clock,
  CheckCircle,
  Loader2,
  Calendar,
  CreditCard,
  ArrowRight,
  BarChart3,
  MessageSquare,
  BookOpen,
  Video,
  Wrench,
  Users,
  Settings,
  CheckSquare,
  Square,
  X,
  Sparkles,
  Eye,
  Award,
  Bookmark,
  BookmarkCheck,
  FileBarChart,
  PlayCircle,
  FileDown,
} from "lucide-react";

interface ForumPostSummary {
  id: number;
  title: string;
  category: string | null;
  authorName: string;
  createdAt: string;
  viewCount: number;
}

interface ResourceSummary {
  id: number;
  title: string;
  resourceType: string;
  category: string;
  createdAt: string | null;
}

interface MembershipSummary {
  joinDate: string | null;
  monthsAsMember: number;
  totalReports: number;
  creditsUsedThisMonth: number;
  creditsAvailable: number;
}

interface DashboardActivityData {
  recentForumPosts: ForumPostSummary[];
  newResources: ResourceSummary[];
  onboardingChecklist: Record<string, boolean>;
  isNewMember: boolean;
  bookmarkedResourceIds: number[];
  membershipSummary: MembershipSummary;
}

interface ReportData {
  id: number;
  asin: string;
  marketplace: string;
  status: string;
  analysisUrl: string | null;
  briefUrl: string | null;
  loomUrl: string | null;
  pdfUrl: string | null;
  submittedAt: string | null;
}

interface DashboardData {
  membership: {
    isActive: boolean;
    memberSince: string | null;
    credits: number;
  };
  currentMonth: {
    hasSubmitted: boolean;
    report: ReportData | null;
    nextSubmissionDate: string | null;
  };
  totalReports: number;
  recentReports: ReportData[];
}

interface DeliverableInfo {
  icon: LucideIcon;
  label: string;
  color: string;
}

const statusConfig: Record<string, { label: string; color: string; icon: LucideIcon }> = {
  submitted: { label: "Submitted", color: "bg-blue-600", icon: Clock },
  in_progress: { label: "In Progress", color: "bg-yellow-600", icon: Loader2 },
  ready: { label: "Ready", color: "bg-green-600", icon: CheckCircle },
};

const CATEGORY_COLORS: Record<string, string> = {
  "listing-images": "bg-green-500/10 text-green-500",
  "copy-content": "bg-purple-500/10 text-purple-500",
  "ab-testing": "bg-blue-500/10 text-blue-500",
  "data-analytics": "bg-cyan-500/10 text-cyan-500",
  "general-discussion": "bg-gray-500/10 text-gray-400",
  "wins-case-studies": "bg-amber-500/10 text-amber-500",
};

function formatRelativeDate(dateString: string) {
  const diffMs = Date.now() - new Date(dateString).getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffHours / 24);
  if (diffHours < 1) return "Just now";
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(dateString).toLocaleDateString();
}

function getDeliveryEstimate(submittedAt: string | null): string {
  if (!submittedAt) return "Pending submission";
  const submitted = new Date(submittedAt);
  const estimatedDelivery = new Date(submitted);
  estimatedDelivery.setDate(estimatedDelivery.getDate() + 14);
  const now = new Date();
  if (now >= estimatedDelivery) return "Due any day now";
  const daysLeft = Math.ceil((estimatedDelivery.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  return `Est. delivery in ~${daysLeft} day${daysLeft !== 1 ? "s" : ""}`;
}

function getResourceTypeIcon(type: string) {
  switch (type) {
    case "guide": return <BookOpen className="w-4 h-4 text-blue-400" />;
    case "template": return <FileText className="w-4 h-4 text-green-400" />;
    case "recording": return <Video className="w-4 h-4 text-purple-400" />;
    case "tool": return <Wrench className="w-4 h-4 text-keplo-accent" />;
    default: return <FileText className="w-4 h-4" />;
  }
}

function getResourceTypeBadgeColor(type: string) {
  switch (type) {
    case "guide": return "bg-blue-500/20 text-blue-300 border-blue-500/30";
    case "template": return "bg-green-500/20 text-green-300 border-green-500/30";
    case "recording": return "bg-purple-500/20 text-purple-300 border-purple-500/30";
    case "tool": return "bg-keplo-accent/20 text-keplo-accent border-keplo-accent/30";
    default: return "bg-surface-high/20 text-on-surface border-surface-bright/30";
  }
}

function getDeliverables(report: ReportData): DeliverableInfo[] {
  const deliverables: DeliverableInfo[] = [];
  if (report.analysisUrl) deliverables.push({ icon: FileBarChart, label: "Analysis", color: "text-blue-400" });
  if (report.briefUrl) deliverables.push({ icon: FileText, label: "Brief", color: "text-green-400" });
  if (report.loomUrl) deliverables.push({ icon: PlayCircle, label: "Loom", color: "text-purple-400" });
  if (report.pdfUrl) deliverables.push({ icon: FileDown, label: "PDF", color: "text-orange-400" });
  return deliverables;
}

const EXPECTED_DELIVERABLES: DeliverableInfo[] = [
  { icon: FileBarChart, label: "Analysis", color: "text-blue-400" },
  { icon: FileText, label: "Brief", color: "text-green-400" },
  { icon: PlayCircle, label: "Loom", color: "text-purple-400" },
  { icon: FileDown, label: "PDF", color: "text-orange-400" },
];

interface OnboardingChecklistProps {
  checklist: Record<string, boolean>;
  onUpdate: (checklist: Record<string, boolean>) => void;
  onDismiss: () => void;
}

const CHECKLIST_ITEMS: Array<{ key: string; label: string; description: string; link: string; icon: LucideIcon }> = [
  { key: "submitAsin", label: "Submit your first ASIN", description: "Get your monthly listing report", link: "/cc/submit", icon: Send },
  { key: "exploreResources", label: "Explore resources", description: "Browse guides, templates & recordings", link: "/cc/resources", icon: BookOpen },
  { key: "visitCommunity", label: "Visit the community", description: "Connect with fellow CC members", link: "/cc/community", icon: Users },
  { key: "configureSettings", label: "Set up notifications", description: "Customize your notification preferences", link: "/cc/settings", icon: Settings },
];

function OnboardingChecklist({ checklist, onUpdate, onDismiss }: OnboardingChecklistProps) {
  const completedCount = CHECKLIST_ITEMS.filter((item) => checklist[item.key]).length;
  const allDone = completedCount === CHECKLIST_ITEMS.length;

  if (checklist.dismissed) return null;

  const toggleItem = (key: string) => {
    onUpdate({ ...checklist, [key]: !checklist[key] });
  };

  return (
    <Card className="keplo-card border-keplo-accent/40 relative overflow-hidden">
      <div className="absolute top-0 left-0 right-0 h-1 bg-surface-bright">
        <div
          className="h-full bg-keplo-accent transition-all duration-500"
          style={{ width: `${(completedCount / CHECKLIST_ITEMS.length) * 100}%` }}
        />
      </div>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-foreground">
            <Sparkles className="w-5 h-5 text-keplo-accent" />
            Welcome to Conversion Club!
          </CardTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onDismiss()}
            className="text-on-surface-variant hover:text-on-surface h-8 w-8 p-0"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
        <p className="text-sm text-on-surface-variant">
          {allDone
            ? "You're all set! You've completed all the getting started steps."
            : `Complete these steps to get the most out of your membership (${completedCount}/${CHECKLIST_ITEMS.length})`}
        </p>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {CHECKLIST_ITEMS.map((item) => {
            const Icon = item.icon;
            const done = !!checklist[item.key];
            return (
              <div
                key={item.key}
                className={`flex items-start gap-3 p-4 rounded-lg border transition-colors ${
                  done
                    ? "bg-green-500/5 border-green-500/20"
                    : "bg-surface-base border-surface-bright hover:border-keplo-accent/30"
                }`}
              >
                <button
                  onClick={() => toggleItem(item.key)}
                  className="mt-0.5 flex-shrink-0"
                >
                  {done ? (
                    <CheckSquare className="w-5 h-5 text-green-500" />
                  ) : (
                    <Square className="w-5 h-5 text-on-surface-variant hover:text-keplo-accent" />
                  )}
                </button>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <Icon className={`w-4 h-4 ${done ? "text-green-500" : "text-on-surface-variant"}`} />
                    <span className={`text-sm font-medium ${done ? "text-green-400 line-through" : "text-foreground"}`}>
                      {item.label}
                    </span>
                  </div>
                  <p className="text-sm text-on-surface-variant mt-0.5">{item.description}</p>
                  {!done && (
                    <Link href={item.link}>
                      <span className="text-sm text-keplo-accent hover:underline mt-1 inline-block">
                        Go &rarr;
                      </span>
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

export default function CcDashboard() {
  const { user } = useAuth();

  const { data: dashboard, isLoading } = useQuery<DashboardData>({
    queryKey: ["/api/cc/dashboard"],
  });

  const { data: activityData, isLoading: activityLoading } = useQuery<DashboardActivityData>({
    queryKey: ["/api/cc/dashboard-activity"],
  });

  const checklistMutation = useMutation({
    mutationFn: async (checklist: Record<string, boolean>) => {
      const res = await apiRequest("PATCH", "/api/cc/onboarding-checklist", { checklist });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cc/dashboard-activity"] });
    },
  });

  const bookmarkMutation = useMutation({
    mutationFn: async (resourceId: number) => {
      const res = await apiRequest("POST", `/api/cc/bookmarks/${resourceId}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cc/dashboard-activity"] });
      queryClient.invalidateQueries({ queryKey: ["/api/cc/bookmarks"] });
    },
  });

  const formatDate = (date: string | null) => {
    if (!date) return "N/A";
    return new Date(date).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  const getCurrentMonthName = () => {
    return new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" });
  };

  const bookmarkedIds = new Set(activityData?.bookmarkedResourceIds ?? []);
  const showOnboarding = activityData?.isNewMember && !activityData?.onboardingChecklist?.dismissed;

  return (
    <div className="min-h-screen keplo-bg-gradient">
      <Navigation />
      <div className="keplo-container py-8 md:py-12">
        <div className="mb-10">
          <h1 className="text-2xl md:text-3xl font-bold text-on-surface mb-2">Conversion Club Dashboard</h1>
          <p className="text-on-surface">Your membership overview and monthly ASIN reports</p>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-keplo-accent" />
          </div>
        ) : (
          <div className="space-y-8">
            {showOnboarding && activityData && (
              <OnboardingChecklist
                checklist={activityData.onboardingChecklist}
                onUpdate={(checklist) => checklistMutation.mutate(checklist)}
                onDismiss={() =>
                  checklistMutation.mutate({
                    ...activityData.onboardingChecklist,
                    dismissed: true,
                  })
                }
              />
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="keplo-card border-keplo-accent/30">
                <CardContent className="p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-full bg-keplo-accent/20 flex items-center justify-center">
                      <Crown className="w-5 h-5 text-keplo-accent" />
                    </div>
                    <div>
                      <p className="text-sm text-on-surface">Membership</p>
                      <Badge className={dashboard?.membership?.isActive ? "bg-green-600 text-white" : "bg-red-600 text-white"}>
                        {dashboard?.membership?.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  </div>
                  <div className="text-sm text-on-surface-variant">
                    Member since {formatDate(dashboard?.membership?.memberSince ?? null)}
                  </div>
                </CardContent>
              </Card>

              <Card className="keplo-card">
                <CardContent className="p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center">
                      <CreditCard className="w-5 h-5 text-blue-400" />
                    </div>
                    <div>
                      <p className="text-sm text-on-surface">Credits Balance</p>
                      <p className="text-2xl font-bold text-on-surface">{dashboard?.membership?.credits ?? 0}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="keplo-card">
                <CardContent className="p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-full bg-purple-500/20 flex items-center justify-center">
                      <BarChart3 className="w-5 h-5 text-purple-400" />
                    </div>
                    <div>
                      <p className="text-sm text-on-surface">Total Reports</p>
                      <p className="text-2xl font-bold text-on-surface">{dashboard?.totalReports ?? 0}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {activityData?.membershipSummary && (
              <Card className="keplo-card border-keplo-accent/20">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-foreground text-base">
                    <Award className="w-5 h-5 text-keplo-accent" />
                    Your Membership
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="text-center p-4 rounded-lg bg-surface-base border border-surface-bright">
                      <p className="text-sm text-on-surface-variant mb-1">Join Date</p>
                      <p className="text-sm font-medium text-on-surface">
                        {activityData.membershipSummary.joinDate
                          ? new Date(activityData.membershipSummary.joinDate).toLocaleDateString("en-US", { month: "short", year: "numeric" })
                          : "N/A"}
                      </p>
                    </div>
                    <div className="text-center p-4 rounded-lg bg-surface-base border border-surface-bright">
                      <p className="text-sm text-on-surface-variant mb-1">Months Active</p>
                      <p className="text-sm font-medium text-on-surface">
                        {activityData.membershipSummary.monthsAsMember}
                      </p>
                    </div>
                    <div className="text-center p-4 rounded-lg bg-surface-base border border-surface-bright">
                      <p className="text-sm text-on-surface-variant mb-1">Total Reports</p>
                      <p className="text-sm font-medium text-on-surface">
                        {activityData.membershipSummary.totalReports}
                      </p>
                    </div>
                    <div className="text-center p-4 rounded-lg bg-surface-base border border-surface-bright">
                      <p className="text-sm text-on-surface-variant mb-1">Credits This Month</p>
                      <p className="text-sm font-medium text-on-surface">
                        {activityData.membershipSummary.creditsUsedThisMonth} / {activityData.membershipSummary.creditsAvailable}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            <Card className="keplo-card border-keplo-accent/20">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-foreground">
                  <Calendar className="w-5 h-5 text-keplo-accent" />
                  {getCurrentMonthName()} Report
                </CardTitle>
              </CardHeader>
              <CardContent>
                {dashboard?.currentMonth?.hasSubmitted && dashboard.currentMonth.report ? (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-3">
                      {(() => {
                        const cfg = statusConfig[dashboard.currentMonth.report.status] || statusConfig.submitted;
                        const Icon = cfg.icon;
                        return (
                          <>
                            <Badge className={`${cfg.color} text-white`}>
                              <Icon className="w-3 h-3 mr-1" />
                              {cfg.label}
                            </Badge>
                            <span className="text-on-surface text-sm">
                              ASIN: <span className="font-mono text-foreground">{dashboard.currentMonth.report.asin}</span>
                            </span>
                            <span className="text-on-surface-variant text-sm">
                              ({dashboard.currentMonth.report.marketplace?.toUpperCase()})
                            </span>
                          </>
                        );
                      })()}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm text-on-surface-variant mr-1">Deliverables:</span>
                      {dashboard.currentMonth.report.status === "ready" ? (
                        getDeliverables(dashboard.currentMonth.report).length > 0 ? (
                          getDeliverables(dashboard.currentMonth.report).map((d) => {
                            const DIcon = d.icon;
                            return (
                              <Badge
                                key={d.label}
                                variant="outline"
                                className="border-surface-bright text-xs gap-1"
                              >
                                <DIcon className={`w-3 h-3 ${d.color}`} />
                                {d.label}
                              </Badge>
                            );
                          })
                        ) : (
                          <span className="text-xs text-on-surface-variant">Being prepared</span>
                        )
                      ) : (
                        EXPECTED_DELIVERABLES.map((d) => {
                          const DIcon = d.icon;
                          return (
                            <Badge
                              key={d.label}
                              variant="outline"
                              className="border-surface-bright/50 text-xs gap-1 opacity-50"
                            >
                              <DIcon className={`w-3 h-3 ${d.color}`} />
                              {d.label}
                            </Badge>
                          );
                        })
                      )}
                    </div>

                    {dashboard.currentMonth.report.status !== "ready" && (
                      <p className="text-sm text-on-surface-variant italic">
                        {getDeliveryEstimate(dashboard.currentMonth.report.submittedAt)}
                      </p>
                    )}

                    {dashboard.currentMonth.report.status === "ready" && (
                      <Link href={`/cc/reports/${dashboard.currentMonth.report.id}`}>
                        <Button className="bg-green-600 hover:bg-green-700 text-white">
                          <CheckCircle className="w-4 h-4 mr-2" />
                          View Your Report
                        </Button>
                      </Link>
                    )}
                    {dashboard.currentMonth.nextSubmissionDate && (
                      <p className="text-sm text-on-surface-variant">
                        Next submission available: {formatDate(dashboard.currentMonth.nextSubmissionDate)}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4">
                    <p className="text-on-surface">You haven't submitted your ASIN for this month yet.</p>
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className="text-sm text-on-surface-variant">You'll receive:</span>
                      {EXPECTED_DELIVERABLES.map((d) => {
                        const DIcon = d.icon;
                        return (
                          <Badge
                            key={d.label}
                            variant="outline"
                            className="border-surface-bright text-xs gap-1"
                          >
                            <DIcon className={`w-3 h-3 ${d.color}`} />
                            {d.label}
                          </Badge>
                        );
                      })}
                    </div>
                    <Link href="/cc/submit">
                      <Button className="bg-keplo-accent hover:bg-keplo-accent/90 text-black font-semibold">
                        <Send className="w-4 h-4 mr-2" />
                        Submit Your ASIN
                      </Button>
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <Card className="keplo-card">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-foreground text-base">
                      <MessageSquare className="w-5 h-5 text-blue-400" />
                      Recent Community Activity
                    </CardTitle>
                    <Link href="/cc/community">
                      <Button variant="ghost" size="sm" className="text-keplo-accent hover:text-keplo-accent/80 text-xs">
                        View All <ArrowRight className="w-3 h-3 ml-1" />
                      </Button>
                    </Link>
                  </div>
                </CardHeader>
                <CardContent>
                  {activityLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="w-5 h-5 animate-spin text-on-surface-variant" />
                    </div>
                  ) : (activityData?.recentForumPosts?.length ?? 0) > 0 ? (
                    <div className="space-y-2">
                      {activityData!.recentForumPosts.map((post) => (
                        <Link key={post.id} href={`/cc/community/post/${post.id}`}>
                          <div className="p-3 rounded-lg bg-surface-base hover:bg-surface-low/50 transition-colors cursor-pointer border border-surface-bright">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex-1 min-w-0">
                                <h4 className="text-sm font-medium text-on-surface line-clamp-1">{post.title}</h4>
                                <div className="flex flex-wrap items-center gap-2 mt-1">
                                  {post.category && (
                                    <Badge className={`text-xs px-1.5 py-0 ${CATEGORY_COLORS[post.category] || "bg-gray-500/10 text-gray-400"}`}>
                                      {CC_FORUM_CATEGORY_LABELS[post.category] || post.category}
                                    </Badge>
                                  )}
                                  <span className="text-xs text-on-surface-variant">
                                    by {post.authorName}
                                  </span>
                                  <span className="text-xs text-muted-foreground">
                                    {formatRelativeDate(post.createdAt)}
                                  </span>
                                </div>
                              </div>
                              <div className="flex items-center gap-1 text-muted-foreground flex-shrink-0">
                                <Eye className="w-3 h-3" />
                                <span className="text-xs">{post.viewCount}</span>
                              </div>
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-6">
                      <MessageSquare className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                      <p className="text-sm text-on-surface-variant">No community posts yet</p>
                      <Link href="/cc/community/new">
                        <Button variant="ghost" size="sm" className="mt-2 text-keplo-accent">
                          Start a Discussion
                        </Button>
                      </Link>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="keplo-card">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-foreground text-base">
                      <Bookmark className="w-5 h-5 text-green-400" />
                      New Resources
                    </CardTitle>
                    <Link href="/cc/resources">
                      <Button variant="ghost" size="sm" className="text-keplo-accent hover:text-keplo-accent/80 text-xs">
                        Browse All <ArrowRight className="w-3 h-3 ml-1" />
                      </Button>
                    </Link>
                  </div>
                </CardHeader>
                <CardContent>
                  {activityLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="w-5 h-5 animate-spin text-on-surface-variant" />
                    </div>
                  ) : (activityData?.newResources?.length ?? 0) > 0 ? (
                    <div className="space-y-2">
                      {activityData!.newResources.map((resource) => (
                        <div
                          key={resource.id}
                          className="p-3 rounded-lg bg-surface-base hover:bg-surface-low/50 transition-colors border border-surface-bright"
                        >
                          <div className="flex items-start gap-3">
                            {getResourceTypeIcon(resource.resourceType)}
                            <div className="flex-1 min-w-0">
                              <Link href="/cc/resources">
                                <h4 className="text-sm font-medium text-on-surface line-clamp-1 cursor-pointer hover:text-keplo-accent transition-colors">
                                  {resource.title}
                                </h4>
                              </Link>
                              <div className="flex items-center gap-2 mt-1">
                                <Badge className={`text-xs px-1.5 py-0 ${getResourceTypeBadgeColor(resource.resourceType)}`}>
                                  {resource.resourceType}
                                </Badge>
                                {resource.category && (
                                  <span className="text-xs text-on-surface-variant">{resource.category}</span>
                                )}
                              </div>
                            </div>
                            <button
                              onClick={() => bookmarkMutation.mutate(resource.id)}
                              className="flex-shrink-0 text-muted-foreground hover:text-keplo-accent transition-colors"
                            >
                              {bookmarkedIds.has(resource.id) ? (
                                <BookmarkCheck className="w-4 h-4 text-keplo-accent" />
                              ) : (
                                <Bookmark className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-6">
                      <BookOpen className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                      <p className="text-sm text-on-surface-variant">You're all caught up!</p>
                      <p className="text-xs text-muted-foreground mt-1">No new resources since your last visit</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {(dashboard?.recentReports?.length ?? 0) > 0 && (
              <Card className="keplo-card">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-foreground">
                      <FileText className="w-5 h-5 text-blue-400" />
                      Recent Reports
                    </CardTitle>
                    <Link href="/cc/reports">
                      <Button variant="ghost" size="sm" className="text-keplo-accent hover:text-keplo-accent/80">
                        View All <ArrowRight className="w-4 h-4 ml-1" />
                      </Button>
                    </Link>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {dashboard!.recentReports.map((report) => {
                      const cfg = statusConfig[report.status] || statusConfig.submitted;
                      const deliverables = getDeliverables(report);
                      return (
                        <Link key={report.id} href={`/cc/reports/${report.id}`}>
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-lg bg-surface-base hover:bg-surface-low/50 transition-colors cursor-pointer border border-surface-bright gap-2">
                            <div className="flex items-center gap-3">
                              <span className="font-mono text-on-surface text-sm">{report.asin}</span>
                              <span className="text-on-surface-variant text-sm">{report.marketplace?.toUpperCase()}</span>
                              {deliverables.length > 0 && (
                                <div className="hidden sm:flex items-center gap-1">
                                  {deliverables.map((d) => {
                                    const DIcon = d.icon;
                                    return <DIcon key={d.label} className={`w-3.5 h-3.5 ${d.color}`} />;
                                  })}
                                </div>
                              )}
                            </div>
                            <div className="flex items-center gap-3">
                              <Badge className={`${cfg.color} text-white text-xs`}>{cfg.label}</Badge>
                              <span className="text-on-surface-variant text-sm">{formatDate(report.submittedAt)}</span>
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
