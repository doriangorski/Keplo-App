import { useQuery } from "@tanstack/react-query";
import { useRoute } from "wouter";
import CcLayout from "@/components/layout/CcLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";
import {
  ArrowLeft,
  Loader2,
  Clock,
  CheckCircle,
  ExternalLink,
  FileText,
  Video,
  Download,
  MessageSquare,
} from "lucide-react";

const statusConfig: Record<string, { label: string; color: string; icon: any }> = {
  submitted: { label: "Submitted", color: "bg-blue-600", icon: Clock },
  in_progress: { label: "In Progress", color: "bg-yellow-600", icon: Loader2 },
  ready: { label: "Ready", color: "bg-green-600", icon: CheckCircle },
};

function extractLoomEmbedUrl(url: string): string | null {
  if (!url) return null;
  const match = url.match(/loom\.com\/share\/([a-zA-Z0-9]+)/);
  if (match) return `https://www.loom.com/embed/${match[1]}`;
  if (url.includes("loom.com/embed/")) return url;
  return null;
}

export default function CcReportDetail() {
  const [, params] = useRoute("/cc/reports/:id");
  const reportId = params?.id;

  const { data: report, isLoading } = useQuery({
    queryKey: ["/api/cc/reports", reportId],
    queryFn: async () => {
      const res = await fetch(`/api/cc/reports/${reportId}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch report");
      return res.json();
    },
    enabled: !!reportId,
  });

  const r = report as any;

  const formatDate = (date: string | null) => {
    if (!date) return "N/A";
    return new Date(date).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <CcLayout>
      <div className="keplo-container py-8 md:py-12 max-w-3xl mx-auto">

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-keplo-accent" />
          </div>
        ) : !r ? (
          <Card className="keplo-card">
            <CardContent className="p-10 text-center">
              <p className="text-on-surface">Report not found</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-8">
            <Card className="keplo-card">
              <CardHeader>
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div>
                    <CardTitle className="text-foreground text-xl">
                      Report #{r.id}
                    </CardTitle>
                    <p className="text-on-surface-variant text-sm mt-1">
                      Submitted {formatDate(r.submittedAt)}
                    </p>
                  </div>
                  {(() => {
                    const cfg = statusConfig[r.status] || statusConfig.submitted;
                    const Icon = cfg.icon;
                    return (
                      <Badge className={`${cfg.color} text-white text-sm px-3 py-1`}>
                        <Icon className="w-4 h-4 mr-1" />
                        {cfg.label}
                      </Badge>
                    );
                  })()}
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-5">
                  <div>
                    <p className="text-sm text-on-surface-variant mb-1">ASIN</p>
                    <p className="font-mono text-foreground">{r.asin}</p>
                  </div>
                  <div>
                    <p className="text-sm text-on-surface-variant mb-1">Marketplace</p>
                    <p className="text-foreground">{r.marketplace?.toUpperCase()}</p>
                  </div>
                  {r.completedAt && (
                    <div>
                      <p className="text-sm text-on-surface-variant mb-1">Completed</p>
                      <p className="text-foreground">{formatDate(r.completedAt)}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {r.status === "ready" && (
              <Card className="keplo-card border-green-500/30">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-foreground">
                    <CheckCircle className="w-5 h-5 text-green-400" />
                    Report Deliverables
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {r.analysisUrl && (
                    <a href={r.analysisUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 p-4 rounded-lg bg-surface-base hover:bg-surface-low/50 transition-colors border border-surface-bright">
                      <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
                        <ExternalLink className="w-5 h-5 text-blue-400" />
                      </div>
                      <div className="flex-1">
                        <p className="text-foreground font-medium">Keplo Analysis</p>
                        <p className="text-on-surface-variant text-sm">Full product analysis</p>
                      </div>
                      <ExternalLink className="w-4 h-4 text-on-surface-variant" />
                    </a>
                  )}

                  {r.briefUrl && (
                    <a href={r.briefUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 p-4 rounded-lg bg-surface-base hover:bg-surface-low/50 transition-colors border border-surface-bright">
                      <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
                        <FileText className="w-5 h-5 text-purple-400" />
                      </div>
                      <div className="flex-1">
                        <p className="text-foreground font-medium">Design Brief</p>
                        <p className="text-on-surface-variant text-sm">Listing optimization recommendations</p>
                      </div>
                      <ExternalLink className="w-4 h-4 text-on-surface-variant" />
                    </a>
                  )}

                  {r.pdfUrl && (
                    <a href={r.pdfUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 p-4 rounded-lg bg-surface-base hover:bg-surface-low/50 transition-colors border border-surface-bright">
                      <div className="w-10 h-10 rounded-lg bg-red-500/20 flex items-center justify-center">
                        <Download className="w-5 h-5 text-red-400" />
                      </div>
                      <div className="flex-1">
                        <p className="text-foreground font-medium">PDF Report</p>
                        <p className="text-on-surface-variant text-sm">Downloadable report</p>
                      </div>
                      <Download className="w-4 h-4 text-on-surface-variant" />
                    </a>
                  )}
                </CardContent>
              </Card>
            )}

            {r.loomUrl && extractLoomEmbedUrl(r.loomUrl) && (
              <Card className="keplo-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-foreground">
                    <Video className="w-5 h-5 text-purple-400" />
                    Walkthrough Video
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="relative w-full" style={{ paddingBottom: "56.25%" }}>
                    <iframe
                      src={extractLoomEmbedUrl(r.loomUrl)!}
                      className="absolute inset-0 w-full h-full rounded-lg"
                      frameBorder="0"
                      allowFullScreen
                      allow="autoplay; fullscreen; picture-in-picture"
                    />
                  </div>
                </CardContent>
              </Card>
            )}

            {r.adminNotes && (
              <Card className="keplo-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-foreground">
                    <MessageSquare className="w-5 h-5 text-keplo-accent" />
                    Notes
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="p-4 rounded-lg bg-surface-base border border-surface-bright">
                    <p className="text-on-surface text-sm whitespace-pre-wrap leading-relaxed">{r.adminNotes}</p>
                  </div>
                </CardContent>
              </Card>
            )}

            {r.status !== "ready" && (
              <Card className="keplo-card border-blue-500/20">
                <CardContent className="p-6 text-center">
                  <Clock className="w-10 h-10 mx-auto mb-3 text-blue-400" />
                  <p className="text-foreground font-medium mb-1">
                    {r.status === "in_progress" ? "Your report is being worked on" : "Your report is in the queue"}
                  </p>
                  <p className="text-on-surface-variant text-sm">
                    You'll receive an email notification when your report is ready.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </CcLayout>
  );
}
