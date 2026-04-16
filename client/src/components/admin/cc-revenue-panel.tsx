import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DollarSign, Users, AlertTriangle, TrendingDown, CreditCard } from "lucide-react";

export function CcRevenuePanel() {
  const { data, isLoading } = useQuery<any>({
    queryKey: ["/api/admin/cc-revenue"],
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

  if (isLoading) {
    return (
      <div className="text-center py-8 text-on-surface-variant">Loading revenue data...</div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-8 text-on-surface-variant">No revenue data available</div>
    );
  }

  const statusColors: Record<string, string> = {
    active: "bg-green-600",
    past_due: "bg-red-600",
    cancelled: "bg-gray-600",
    approved: "bg-blue-600",
    applied: "bg-yellow-600",
    trialing: "bg-purple-600",
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        <Card className="keplo-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <DollarSign className="h-5 w-5 text-green-400" />
            </div>
            <div className="text-2xl font-bold text-white">${data.mrr?.toLocaleString()}</div>
            <p className="text-xs text-on-surface-variant mt-1">Monthly Recurring Revenue</p>
          </CardContent>
        </Card>

        <Card className="keplo-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <Users className="h-5 w-5 text-blue-400" />
            </div>
            <div className="text-2xl font-bold text-white">{data.activeMembers}</div>
            <p className="text-xs text-on-surface-variant mt-1">Active Members</p>
          </CardContent>
        </Card>

        <Card className="keplo-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <Users className="h-5 w-5 text-keplo-accent" />
            </div>
            <div className="text-2xl font-bold text-white">{data.totalMembers}</div>
            <p className="text-xs text-on-surface-variant mt-1">Total Members (all statuses)</p>
          </CardContent>
        </Card>

        <Card className="keplo-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <AlertTriangle className="h-5 w-5 text-red-400" />
            </div>
            <div className="text-2xl font-bold text-white">{data.pastDueMembers?.length || 0}</div>
            <p className="text-xs text-on-surface-variant mt-1">Past Due</p>
          </CardContent>
        </Card>
      </div>

      <Card className="keplo-card">
        <CardHeader>
          <CardTitle className="text-white text-lg flex items-center gap-2">
            <Users className="w-5 h-5 text-keplo-accent" />
            Members by Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            {data.statusCounts && Object.entries(data.statusCounts).map(([status, cnt]) => (
              <div key={status} className="flex items-center gap-2 bg-surface-base rounded-lg px-4 py-2 border border-surface-bright">
                <Badge className={`${statusColors[status] || 'bg-gray-500'} text-white text-xs`}>
                  {status}
                </Badge>
                <span className="text-white font-semibold">{cnt as number}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {data.pastDueMembers && data.pastDueMembers.length > 0 && (
        <Card className="keplo-card border-red-500/30">
          <CardHeader>
            <CardTitle className="text-red-400 text-lg flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" />
              Past Due Members ({data.pastDueMembers.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {data.pastDueMembers.map((m: any) => (
                <div key={m.id} className="flex items-center justify-between p-3 bg-red-900/20 rounded-lg border border-red-500/20">
                  <div>
                    <span className="text-white font-medium">
                      {m.firstName && m.lastName ? `${m.firstName} ${m.lastName}` : m.email}
                    </span>
                    {m.email && <p className="text-xs text-on-surface-variant">{m.email}</p>}
                  </div>
                  <span className="text-xs text-on-surface-variant">Since {formatDate(m.memberSince)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {data.recentCancellations && data.recentCancellations.length > 0 && (
        <Card className="keplo-card">
          <CardHeader>
            <CardTitle className="text-white text-lg flex items-center gap-2">
              <TrendingDown className="w-5 h-5 text-orange-400" />
              Recent Cancellations (Last 30 Days)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {data.recentCancellations.map((m: any) => (
                <div key={m.id} className="flex items-center justify-between p-3 bg-surface-base rounded-lg border border-surface-bright">
                  <div>
                    <span className="text-white font-medium">
                      {m.firstName && m.lastName ? `${m.firstName} ${m.lastName}` : m.email}
                    </span>
                    {m.email && <p className="text-xs text-on-surface-variant">{m.email}</p>}
                  </div>
                  <span className="text-xs text-on-surface-variant">Cancelled {formatDate(m.cancelledAt)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {data.failedPayments && data.failedPayments.length > 0 && (
        <Card className="keplo-card border-yellow-500/30">
          <CardHeader>
            <CardTitle className="text-yellow-400 text-lg flex items-center gap-2">
              <CreditCard className="w-5 h-5" />
              Failed Payment Events (Last 30 Days)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {data.failedPayments.map((event: any) => (
                <div key={event.id} className="flex items-center justify-between p-3 bg-yellow-900/10 rounded-lg border border-yellow-500/20">
                  <div>
                    <span className="text-white text-sm font-mono">{event.eventType}</span>
                    {event.userId && <p className="text-xs text-on-surface-variant">User: {event.userId}</p>}
                  </div>
                  <span className="text-xs text-on-surface-variant">{formatDate(event.processedAt)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
