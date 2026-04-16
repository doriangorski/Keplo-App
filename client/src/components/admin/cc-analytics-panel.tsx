import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  BarChart3,
  Clock,
  MessageSquare,
  BookOpen,
  UserPlus,
  AlertTriangle,
  TrendingUp,
} from "lucide-react";

export function CcAnalyticsPanel() {
  const { data, isLoading } = useQuery<any>({
    queryKey: ["/api/admin/cc-analytics"],
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="text-center py-8 text-on-surface-variant">Loading analytics...</div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-8 text-on-surface-variant">No analytics data available</div>
    );
  }

  const totalOverdue = (data.reports?.overdueSubmitted || 0) + (data.reports?.overdueInProgress || 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        <Card className="keplo-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <Clock className="h-5 w-5 text-blue-400" />
            </div>
            <div className="text-2xl font-bold text-white">{data.reports?.avgTurnaroundDays || 0}d</div>
            <p className="text-xs text-on-surface-variant mt-1">Avg Report Turnaround</p>
          </CardContent>
        </Card>

        <Card className={`keplo-card ${totalOverdue > 0 ? 'border-red-500/30' : ''}`}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <AlertTriangle className={`h-5 w-5 ${totalOverdue > 0 ? 'text-red-400' : 'text-green-400'}`} />
            </div>
            <div className={`text-2xl font-bold ${totalOverdue > 0 ? 'text-red-400' : 'text-green-400'}`}>
              {totalOverdue}
            </div>
            <p className="text-xs text-on-surface-variant mt-1">Overdue Reports</p>
          </CardContent>
        </Card>

        <Card className="keplo-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <MessageSquare className="h-5 w-5 text-purple-400" />
            </div>
            <div className="text-2xl font-bold text-white">{data.community?.postsThisWeek || 0}</div>
            <p className="text-xs text-on-surface-variant mt-1">Forum Posts This Week</p>
          </CardContent>
        </Card>

        <Card className="keplo-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <UserPlus className="h-5 w-5 text-green-400" />
            </div>
            <div className="text-2xl font-bold text-white">{data.applications?.thisWeek || 0}</div>
            <p className="text-xs text-on-surface-variant mt-1">Applications This Week</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="keplo-card">
          <CardHeader>
            <CardTitle className="text-white text-lg flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-keplo-accent" />
              Report Pipeline
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-surface-base rounded-lg border border-surface-bright">
                <span className="text-on-surface">Total Reports</span>
                <span className="text-white font-bold">{data.reports?.total || 0}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-surface-base rounded-lg border border-surface-bright">
                <span className="text-on-surface">Submitted</span>
                <div className="flex items-center gap-2">
                  <span className="text-white font-bold">{data.reports?.byStatus?.submitted || 0}</span>
                  {data.reports?.overdueSubmitted > 0 && (
                    <Badge className="bg-red-600 text-white text-xs">
                      {data.reports.overdueSubmitted} overdue
                    </Badge>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between p-3 bg-surface-base rounded-lg border border-surface-bright">
                <span className="text-on-surface">In Progress</span>
                <div className="flex items-center gap-2">
                  <span className="text-white font-bold">{data.reports?.byStatus?.in_progress || 0}</span>
                  {data.reports?.overdueInProgress > 0 && (
                    <Badge className="bg-red-600 text-white text-xs">
                      {data.reports.overdueInProgress} overdue
                    </Badge>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between p-3 bg-surface-base rounded-lg border border-surface-bright">
                <span className="text-on-surface">Ready</span>
                <span className="text-white font-bold">{data.reports?.byStatus?.ready || 0}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-blue-900/20 rounded-lg border border-blue-500/30">
                <span className="text-blue-300">Avg Turnaround</span>
                <span className="text-blue-200 font-bold">{data.reports?.avgTurnaroundDays || 0} days</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="keplo-card">
          <CardHeader>
            <CardTitle className="text-white text-lg flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-purple-400" />
              Community Engagement
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-surface-base rounded-lg border border-surface-bright">
                <span className="text-on-surface">Posts This Week</span>
                <span className="text-white font-bold">{data.community?.postsThisWeek || 0}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-surface-base rounded-lg border border-surface-bright">
                <span className="text-on-surface">Comments This Week</span>
                <span className="text-white font-bold">{data.community?.commentsThisWeek || 0}</span>
              </div>
              {data.community?.weeklyTrends && (
                <div className="mt-3">
                  <p className="text-xs text-on-surface-variant mb-2">Weekly Trends (Last 4 Weeks)</p>
                  <div className="space-y-1">
                    {data.community.weeklyTrends.map((week: any, i: number) => {
                      const maxVal = Math.max(...data.community.weeklyTrends.map((w: any) => (w.posts || 0) + (w.comments || 0)), 1);
                      const total = (week.posts || 0) + (week.comments || 0);
                      const pct = Math.round((total / maxVal) * 100);
                      return (
                        <div key={i} className="flex items-center gap-2">
                          <span className="text-xs text-on-surface-variant w-14 flex-shrink-0">{week.week}</span>
                          <div className="flex-1 bg-surface-bright rounded-full h-4 overflow-hidden">
                            <div
                              className="bg-purple-500 h-full rounded-full transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-xs text-white w-8 text-right">{total}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="keplo-card">
          <CardHeader>
            <CardTitle className="text-white text-lg flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-green-400" />
              Application Pipeline
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-surface-base rounded-lg border border-surface-bright">
                <span className="text-on-surface">Total Applications</span>
                <span className="text-white font-bold">{data.applications?.total || 0}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-surface-base rounded-lg border border-surface-bright">
                <span className="text-on-surface">Approval Rate</span>
                <span className="text-white font-bold">{data.applications?.approvalRate || 0}%</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-yellow-900/20 rounded-lg border border-yellow-500/30">
                <span className="text-yellow-300">Pending (Waitlist)</span>
                <span className="text-yellow-200 font-bold">{data.applications?.pending || 0}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-surface-base rounded-lg border border-surface-bright">
                <span className="text-on-surface">This Week</span>
                <span className="text-white font-bold">{data.applications?.thisWeek || 0}</span>
              </div>
              {data.applications?.statusCounts && Object.keys(data.applications.statusCounts).length > 0 && (
                <div className="mt-2">
                  <p className="text-xs text-on-surface-variant mb-2">By Status</p>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(data.applications.statusCounts).map(([status, cnt]) => (
                      <Badge key={status} variant="outline" className="text-on-surface border-surface-bright text-xs">
                        {status}: {cnt as number}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="keplo-card">
          <CardHeader>
            <CardTitle className="text-white text-lg flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-blue-400" />
              Resources
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-surface-base rounded-lg border border-surface-bright">
                <span className="text-on-surface">Total Resources</span>
                <span className="text-white font-bold">{data.resources?.total || 0}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-green-900/20 rounded-lg border border-green-500/30">
                <span className="text-green-300">Published</span>
                <span className="text-green-200 font-bold">{data.resources?.published || 0}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-surface-base rounded-lg border border-surface-bright">
                <span className="text-on-surface">Draft</span>
                <span className="text-white font-bold">{data.resources?.draft || 0}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-blue-900/20 rounded-lg border border-blue-500/30">
                <span className="text-blue-300">Total Views</span>
                <span className="text-blue-200 font-bold">{data.resources?.totalViews || 0}</span>
              </div>
              {data.resources?.publishingCadence && data.resources.publishingCadence.length > 0 && (
                <div className="mt-2">
                  <p className="text-xs text-on-surface-variant mb-2">Publishing Cadence (Last 4 Weeks)</p>
                  <div className="space-y-1">
                    {data.resources.publishingCadence.map((week: any, i: number) => {
                      const maxVal = Math.max(...data.resources.publishingCadence.map((w: any) => w.published || 0), 1);
                      const pct = Math.round(((week.published || 0) / maxVal) * 100);
                      return (
                        <div key={i} className="flex items-center gap-2">
                          <span className="text-xs text-on-surface-variant w-14 flex-shrink-0">{week.week}</span>
                          <div className="flex-1 bg-surface-bright rounded-full h-4 overflow-hidden">
                            <div className="bg-blue-500 h-full rounded-full transition-all" style={{ width: `${pct}%` }} />
                          </div>
                          <span className="text-xs text-white w-8 text-right">{week.published}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
