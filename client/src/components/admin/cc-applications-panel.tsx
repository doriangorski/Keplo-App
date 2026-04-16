import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { CheckCircle, XCircle, Clock, Users, FileText, Loader2, Eye } from "lucide-react";

const STATUS_BADGE: Record<string, { variant: string; className: string; label: string }> = {
  pending: { variant: "outline", className: "text-blue-400 border-blue-400", label: "Pending" },
  approved: { variant: "default", className: "bg-green-600 text-white", label: "Approved" },
  rejected: { variant: "default", className: "bg-red-600 text-white", label: "Rejected" },
  waitlisted: { variant: "default", className: "bg-yellow-600 text-white", label: "Waitlisted" },
  expired: { variant: "default", className: "bg-orange-600 text-white", label: "Expired" },
};

const REVENUE_LABELS: Record<string, string> = {
  under_10k: "< $10K",
  "10k_25k": "$10K-$25K",
  "25k_50k": "$25K-$50K",
  "50k_100k": "$50K-$100K",
  "100k_250k": "$100K-$250K",
  "250k_plus": "$250K+",
};

const ASIN_LABELS: Record<string, string> = {
  "1_5": "1-5",
  "6_15": "6-15",
  "16_50": "16-50",
  "51_100": "51-100",
  "100_plus": "100+",
};

export function CcApplicationsPanel() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("all");
  const [reviewingApp, setReviewingApp] = useState<any | null>(null);
  const [adminNotes, setAdminNotes] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["/api/admin/cc-applications", statusFilter],
    queryFn: async () => {
      const url = statusFilter === "all"
        ? "/api/admin/cc-applications"
        : `/api/admin/cc-applications?status=${statusFilter}`;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  const decideMutation = useMutation({
    mutationFn: async ({ id, decision, notes }: { id: number; decision: string; notes: string }) => {
      const res = await apiRequest("POST", `/api/admin/cc-applications/${id}/decide`, { decision, notes });
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/cc-applications"] });
      setReviewingApp(null);
      setAdminNotes("");
      toast({
        title: "Decision Recorded",
        description: `Application ${variables.decision} successfully.`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to process decision",
        variant: "destructive",
      });
    },
  });

  const applications = data?.applications || [];
  const capacity = data?.capacity;

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  const handleDecision = (decision: string) => {
    if (!reviewingApp) return;
    decideMutation.mutate({ id: reviewingApp.id, decision, notes: adminNotes });
  };

  const statusCounts = applications.reduce((acc: Record<string, number>, app: any) => {
    acc[app.status] = (acc[app.status] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      {/* Capacity summary */}
      {capacity && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Card className="keplo-card p-3">
            <div className="text-xs text-on-surface mb-1">Available Seats</div>
            <div className="text-2xl font-bold text-white">{capacity.availableSeats}</div>
          </Card>
          <Card className="keplo-card p-3">
            <div className="text-xs text-on-surface mb-1">Max Members</div>
            <div className="text-2xl font-bold text-white">{capacity.maxMembers}</div>
          </Card>
          <Card className="keplo-card p-3">
            <div className="text-xs text-on-surface mb-1">Reserved Seats</div>
            <div className="text-2xl font-bold text-yellow-400">{capacity.reservedSeats}</div>
          </Card>
          <Card className="keplo-card p-3">
            <div className="text-xs text-on-surface mb-1">Pending Apps</div>
            <div className="text-2xl font-bold text-blue-400">{statusCounts.pending || 0}</div>
          </Card>
        </div>
      )}

      <Card className="keplo-card">
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <CardTitle className="flex items-center gap-2 text-white">
              <FileText className="w-5 h-5 text-keplo-accent" />
              CC Applications
            </CardTitle>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40 bg-surface-base border-surface-bright text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All ({applications.length})</SelectItem>
                <SelectItem value="pending">Pending ({statusCounts.pending || 0})</SelectItem>
                <SelectItem value="approved">Approved ({statusCounts.approved || 0})</SelectItem>
                <SelectItem value="rejected">Rejected ({statusCounts.rejected || 0})</SelectItem>
                <SelectItem value="waitlisted">Waitlisted ({statusCounts.waitlisted || 0})</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-on-surface-variant">
              <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
              Loading applications...
            </div>
          ) : applications.length === 0 ? (
            <div className="text-center py-8 text-on-surface-variant">
              <FileText className="w-12 h-12 mx-auto mb-2 text-muted-foreground" />
              <p>No applications found</p>
            </div>
          ) : (
            <>
              {/* Mobile card layout */}
              <div className="md:hidden space-y-3">
                {applications.map((app: any) => {
                  const badge = STATUS_BADGE[app.status] || STATUS_BADGE.pending;
                  return (
                    <div key={app.id} className="p-3 bg-surface-base rounded-lg border border-surface-bright">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-white font-medium text-sm">{app.name}</span>
                        <Badge className={badge.className}>{badge.label}</Badge>
                      </div>
                      <p className="text-on-surface text-xs mb-1">{app.email}</p>
                      <p className="text-on-surface-variant text-xs mb-2">
                        {REVENUE_LABELS[app.monthlyRevenueRange] || app.monthlyRevenueRange} · {ASIN_LABELS[app.asinCount] || app.asinCount} ASINs
                      </p>
                      <div className="flex items-center justify-between">
                        <span className="text-on-surface-variant text-xs">{formatDate(app.createdAt)}</span>
                        <Button size="sm" variant="outline" className="text-xs border-keplo-accent text-keplo-accent" onClick={() => { setReviewingApp(app); setAdminNotes(app.adminNotes || ""); }}>
                          <Eye className="w-3 h-3 mr-1" /> Review
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop table */}
              <div className="hidden md:block overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-surface-bright">
                      <TableHead className="text-on-surface">Name</TableHead>
                      <TableHead className="text-on-surface">Email</TableHead>
                      <TableHead className="text-on-surface">Revenue</TableHead>
                      <TableHead className="text-on-surface">ASINs</TableHead>
                      <TableHead className="text-on-surface">Status</TableHead>
                      <TableHead className="text-on-surface">Applied</TableHead>
                      <TableHead className="text-on-surface">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {applications.map((app: any) => {
                      const badge = STATUS_BADGE[app.status] || STATUS_BADGE.pending;
                      return (
                        <TableRow key={app.id} className="border-surface-bright">
                          <TableCell className="text-white font-medium">{app.name}</TableCell>
                          <TableCell className="text-on-surface">{app.email}</TableCell>
                          <TableCell className="text-on-surface">{REVENUE_LABELS[app.monthlyRevenueRange] || app.monthlyRevenueRange}</TableCell>
                          <TableCell className="text-on-surface">{ASIN_LABELS[app.asinCount] || app.asinCount}</TableCell>
                          <TableCell>
                            <Badge className={badge.className}>{badge.label}</Badge>
                            {app.status === "waitlisted" && app.waitlistPosition && (
                              <span className="text-xs text-on-surface-variant ml-1">#{app.waitlistPosition}</span>
                            )}
                          </TableCell>
                          <TableCell className="text-on-surface">{formatDate(app.createdAt)}</TableCell>
                          <TableCell>
                            <Button size="sm" variant="outline" className="text-xs border-keplo-accent text-keplo-accent" onClick={() => { setReviewingApp(app); setAdminNotes(app.adminNotes || ""); }}>
                              <Eye className="w-3 h-3 mr-1" /> Review
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Review dialog */}
      <Dialog open={!!reviewingApp} onOpenChange={() => { setReviewingApp(null); setAdminNotes(""); }}>
        <DialogContent className="bg-surface-base border-surface-bright text-white max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-white">Review Application</DialogTitle>
          </DialogHeader>
          {reviewingApp && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-on-surface-variant">Name</label>
                  <p className="text-white font-medium">{reviewingApp.name}</p>
                </div>
                <div>
                  <label className="text-xs text-on-surface-variant">Email</label>
                  <p className="text-white">{reviewingApp.email}</p>
                </div>
                <div>
                  <label className="text-xs text-on-surface-variant">Monthly Revenue</label>
                  <p className="text-white">{REVENUE_LABELS[reviewingApp.monthlyRevenueRange] || reviewingApp.monthlyRevenueRange}</p>
                </div>
                <div>
                  <label className="text-xs text-on-surface-variant">ASINs</label>
                  <p className="text-white">{ASIN_LABELS[reviewingApp.asinCount] || reviewingApp.asinCount}</p>
                </div>
              </div>

              <div>
                <label className="text-xs text-on-surface-variant">Amazon Store URL</label>
                <a href={reviewingApp.amazonStoreUrl} target="_blank" rel="noopener noreferrer" className="block text-keplo-accent text-sm hover:underline break-all">
                  {reviewingApp.amazonStoreUrl}
                </a>
              </div>

              <div>
                <label className="text-xs text-on-surface-variant">Biggest Challenge</label>
                <p className="text-on-surface text-sm bg-surface-bright/30 p-3 rounded-lg mt-1">{reviewingApp.biggestChallenge}</p>
              </div>

              <div>
                <label className="text-xs text-on-surface-variant">Why They Want to Join</label>
                <p className="text-on-surface text-sm bg-surface-bright/30 p-3 rounded-lg mt-1">{reviewingApp.whyJoin}</p>
              </div>

              <div>
                <label className="text-xs text-on-surface-variant mb-1 block">Internal Notes</label>
                <Textarea
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Add any notes about this applicant..."
                  className="bg-surface-base border-surface-bright text-white min-h-[80px]"
                />
              </div>
            </div>
          )}
          <DialogFooter className="flex-col sm:flex-row gap-2">
            {(reviewingApp?.status === "pending" || reviewingApp?.status === "waitlisted") && (
              <>
                <Button
                  onClick={() => handleDecision("approved")}
                  disabled={decideMutation.isPending}
                  className="bg-green-600 hover:bg-green-700 text-white"
                >
                  {decideMutation.isPending ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <CheckCircle className="w-4 h-4 mr-1" />}
                  Approve
                </Button>
                {reviewingApp?.status === "pending" && (
                  <Button
                    onClick={() => handleDecision("waitlisted")}
                    disabled={decideMutation.isPending}
                    className="bg-yellow-600 hover:bg-yellow-700 text-white"
                  >
                    {decideMutation.isPending ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Users className="w-4 h-4 mr-1" />}
                    Waitlist
                  </Button>
                )}
                <Button
                  onClick={() => handleDecision("rejected")}
                  disabled={decideMutation.isPending}
                  variant="destructive"
                >
                  {decideMutation.isPending ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <XCircle className="w-4 h-4 mr-1" />}
                  Reject
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}