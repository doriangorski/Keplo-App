import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import {
  FileText,
  Clock,
  CheckCircle,
  Loader2,
  ExternalLink,
  Video,
  Download,
  MessageSquare,
  Edit,
  AlertTriangle,
} from "lucide-react";

const statusConfig: Record<string, { label: string; color: string; icon: any }> = {
  submitted: { label: "Submitted", color: "bg-blue-600", icon: Clock },
  in_progress: { label: "In Progress", color: "bg-yellow-600", icon: Loader2 },
  ready: { label: "Ready", color: "bg-green-600", icon: CheckCircle },
};

const statusFilters = [
  { value: "all", label: "All" },
  { value: "submitted", label: "Submitted" },
  { value: "in_progress", label: "In Progress" },
  { value: "ready", label: "Ready" },
];

export function CcReportsPanel() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("all");
  const [editingReport, setEditingReport] = useState<any>(null);
  const [editForm, setEditForm] = useState({
    status: "",
    analysisUrl: "",
    briefUrl: "",
    loomUrl: "",
    pdfUrl: "",
    adminNotes: "",
  });

  const { data: reports = [], isLoading } = useQuery({
    queryKey: ["/api/admin/cc-reports"],
    retry: false,
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: number; updates: any }) => {
      const res = await apiRequest("PATCH", `/api/admin/cc-reports/${id}`, updates);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/cc-reports"] });
      setEditingReport(null);
      toast({ title: "Report updated", description: "The report has been updated successfully." });
    },
    onError: (error: any) => {
      toast({ title: "Update failed", description: error.message, variant: "destructive" });
    },
  });

  const openEdit = (report: any) => {
    setEditingReport(report);
    setEditForm({
      status: report.status || "submitted",
      analysisUrl: report.analysisUrl || "",
      briefUrl: report.briefUrl || "",
      loomUrl: report.loomUrl || "",
      pdfUrl: report.pdfUrl || "",
      adminNotes: report.adminNotes || "",
    });
  };

  const handleSave = () => {
    if (!editingReport) return;
    updateMutation.mutate({ id: editingReport.id, updates: editForm });
  };

  const filteredReports = (reports as any[]).filter(
    (r: any) => statusFilter === "all" || r.status === statusFilter
  );

  const isOverdue = (report: any) => {
    if (!report.submittedAt) return false;
    const now = new Date();
    const submitted = new Date(report.submittedAt);
    const daysSinceSubmission = (now.getTime() - submitted.getTime()) / (1000 * 60 * 60 * 24);
    if (report.status === 'submitted' && daysSinceSubmission > 5) return true;
    if (report.status === 'in_progress' && daysSinceSubmission > 10) return true;
    return false;
  };

  const overdueCount = (reports as any[]).filter((r: any) => isOverdue(r)).length;

  const counts = {
    submitted: (reports as any[]).filter((r: any) => r.status === "submitted").length,
    in_progress: (reports as any[]).filter((r: any) => r.status === "in_progress").length,
    ready: (reports as any[]).filter((r: any) => r.status === "ready").length,
  };

  const formatDate = (date: string | null) => {
    if (!date) return "-";
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <>
      <Card className="keplo-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-white">
            <FileText className="w-5 h-5 text-keplo-accent" />
            CC Reports Pipeline
            {overdueCount > 0 && (
              <Badge className="bg-red-600 text-white text-xs ml-2 flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" />
                {overdueCount} overdue
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3 mb-6 flex-wrap">
            {statusFilters.map((f) => (
              <Button
                key={f.value}
                variant={statusFilter === f.value ? "default" : "outline"}
                size="sm"
                onClick={() => setStatusFilter(f.value)}
                className={statusFilter === f.value
                  ? "bg-keplo-accent text-black"
                  : "border-surface-bright text-on-surface hover:bg-surface-low"
                }
              >
                {f.label}
                {f.value !== "all" && (
                  <span className="ml-1.5 text-xs">
                    ({counts[f.value as keyof typeof counts] || 0})
                  </span>
                )}
              </Button>
            ))}
          </div>

          {isLoading ? (
            <div className="text-center py-8 text-on-surface-variant">Loading reports...</div>
          ) : filteredReports.length === 0 ? (
            <div className="text-center py-8 text-on-surface-variant">
              <FileText className="h-12 w-12 mx-auto mb-2 text-muted-foreground" />
              <p>No reports found</p>
            </div>
          ) : (
            <>
              <div className="md:hidden space-y-3">
                {filteredReports.map((r: any) => {
                  const cfg = statusConfig[r.status] || statusConfig.submitted;
                  const overdue = isOverdue(r);
                  return (
                    <div key={r.id} className={`p-3 rounded-lg border ${overdue ? 'bg-red-900/20 border-red-500/30' : 'bg-surface-base border-surface-bright'}`}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-white text-sm">{r.asin}</span>
                          {overdue && <AlertTriangle className="w-3.5 h-3.5 text-red-400" />}
                        </div>
                        <Badge className={`${cfg.color} text-white text-xs`}>{cfg.label}</Badge>
                      </div>
                      <p className="text-on-surface text-xs mb-1">{r.userEmail || r.userId}</p>
                      <p className="text-on-surface-variant text-xs mb-2">
                        {r.marketplace?.toUpperCase()} | {formatDate(r.submittedAt)}
                        {overdue && <span className="text-red-400 ml-2 font-medium">OVERDUE</span>}
                      </p>
                      <Button size="sm" variant="outline" onClick={() => openEdit(r)}
                        className="border-surface-bright text-on-surface hover:bg-surface-low w-full">
                        <Edit className="w-3 h-3 mr-1" /> Edit
                      </Button>
                    </div>
                  );
                })}
              </div>

              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-surface-bright text-left">
                      <th className="text-on-surface font-medium p-2">ID</th>
                      <th className="text-on-surface font-medium p-2">Member</th>
                      <th className="text-on-surface font-medium p-2">ASIN</th>
                      <th className="text-on-surface font-medium p-2">Marketplace</th>
                      <th className="text-on-surface font-medium p-2">Submitted</th>
                      <th className="text-on-surface font-medium p-2">Status</th>
                      <th className="text-on-surface font-medium p-2">Links</th>
                      <th className="text-on-surface font-medium p-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredReports.map((r: any) => {
                      const cfg = statusConfig[r.status] || statusConfig.submitted;
                      const overdue = isOverdue(r);
                      return (
                        <tr key={r.id} className={`border-b ${overdue ? 'border-red-500/30 bg-red-900/10' : 'border-surface-bright/50'}`}>
                          <td className="text-on-surface-variant p-2">#{r.id}</td>
                          <td className="text-on-surface p-2 max-w-[150px] truncate" title={r.userEmail}>
                            {r.userName || r.userEmail || r.userId}
                          </td>
                          <td className="text-white font-mono p-2">{r.asin}</td>
                          <td className="text-on-surface p-2">{r.marketplace?.toUpperCase()}</td>
                          <td className="text-on-surface-variant p-2">
                            {formatDate(r.submittedAt)}
                            {overdue && (
                              <span className="ml-1 inline-flex items-center gap-0.5 text-red-400 text-xs font-medium">
                                <AlertTriangle className="w-3 h-3" /> OVERDUE
                              </span>
                            )}
                          </td>
                          <td className="p-2">
                            <Badge className={`${cfg.color} text-white text-xs`}>{cfg.label}</Badge>
                          </td>
                          <td className="p-2">
                            <div className="flex gap-1">
                              {r.analysisUrl && <ExternalLink className="w-3.5 h-3.5 text-blue-400" title="Analysis" />}
                              {r.briefUrl && <FileText className="w-3.5 h-3.5 text-purple-400" title="Brief" />}
                              {r.loomUrl && <Video className="w-3.5 h-3.5 text-pink-400" title="Loom" />}
                              {r.pdfUrl && <Download className="w-3.5 h-3.5 text-red-400" title="PDF" />}
                              {r.adminNotes && <MessageSquare className="w-3.5 h-3.5 text-green-400" title="Notes" />}
                            </div>
                          </td>
                          <td className="p-2">
                            <Button size="sm" variant="outline" onClick={() => openEdit(r)}
                              className="border-surface-bright text-on-surface hover:bg-surface-low h-7 text-xs">
                              <Edit className="w-3 h-3 mr-1" /> Edit
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!editingReport} onOpenChange={() => setEditingReport(null)}>
        <DialogContent className="bg-surface-base border-surface-bright text-white max-w-lg">
          <DialogHeader>
            <DialogTitle>
              Edit Report #{editingReport?.id} - {editingReport?.asin}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-sm text-on-surface">Status</label>
              <Select value={editForm.status} onValueChange={(v) => setEditForm({ ...editForm, status: v })}>
                <SelectTrigger className="bg-surface-base border-surface-bright text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="submitted">Submitted</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="ready">Ready</SelectItem>
                </SelectContent>
              </Select>
              {editForm.status === "ready" && editingReport?.status !== "ready" && (
                <p className="text-xs text-green-400">Changing to "Ready" will email the member.</p>
              )}
            </div>
            <div className="space-y-1.5">
              <label className="text-sm text-on-surface">Analysis URL</label>
              <Input
                placeholder="https://..."
                value={editForm.analysisUrl}
                onChange={(e) => setEditForm({ ...editForm, analysisUrl: e.target.value })}
                className="bg-surface-base border-surface-bright text-white"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm text-on-surface">Design Brief URL</label>
              <Input
                placeholder="https://..."
                value={editForm.briefUrl}
                onChange={(e) => setEditForm({ ...editForm, briefUrl: e.target.value })}
                className="bg-surface-base border-surface-bright text-white"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm text-on-surface">Loom Video URL</label>
              <Input
                placeholder="https://www.loom.com/share/..."
                value={editForm.loomUrl}
                onChange={(e) => setEditForm({ ...editForm, loomUrl: e.target.value })}
                className="bg-surface-base border-surface-bright text-white"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm text-on-surface">PDF URL</label>
              <Input
                placeholder="https://..."
                value={editForm.pdfUrl}
                onChange={(e) => setEditForm({ ...editForm, pdfUrl: e.target.value })}
                className="bg-surface-base border-surface-bright text-white"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm text-on-surface">Admin Notes</label>
              <Textarea
                placeholder="Notes visible to the member..."
                value={editForm.adminNotes}
                onChange={(e) => setEditForm({ ...editForm, adminNotes: e.target.value })}
                className="bg-surface-base border-surface-bright text-white"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingReport(null)}
              className="border-surface-bright text-on-surface">
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={updateMutation.isPending}
              className="bg-keplo-accent hover:bg-keplo-accent/90 text-black font-semibold">
              {updateMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
