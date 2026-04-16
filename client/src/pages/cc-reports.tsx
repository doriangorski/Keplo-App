import { useQuery } from "@tanstack/react-query";
import CcLayout from "@/components/layout/CcLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";
import { FileText, ArrowLeft, Loader2, Clock, CheckCircle, Send } from "lucide-react";

const statusConfig: Record<string, { label: string; color: string; icon: any }> = {
  submitted: { label: "Submitted", color: "bg-blue-600", icon: Clock },
  in_progress: { label: "In Progress", color: "bg-yellow-600", icon: Loader2 },
  ready: { label: "Ready", color: "bg-green-600", icon: CheckCircle },
};

export default function CcReports() {
  const { data: reports = [], isLoading } = useQuery({
    queryKey: ["/api/cc/reports"],
  });

  const formatDate = (date: string | null) => {
    if (!date) return "N/A";
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <CcLayout>
      <div className="keplo-container py-8 md:py-12">

        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Report History</h1>
            <p className="text-on-surface-variant">All your monthly ASIN reports</p>
          </div>
          <Link href="/cc/submit">
            <Button className="bg-keplo-accent hover:bg-keplo-accent/90 text-black font-semibold">
              <Send className="w-4 h-4 mr-2" />
              Submit ASIN
            </Button>
          </Link>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-keplo-accent" />
          </div>
        ) : (reports as any[]).length === 0 ? (
          <Card className="keplo-card">
            <CardContent className="p-10 text-center">
              <FileText className="w-12 h-12 mx-auto mb-4 text-on-surface-variant" />
              <p className="text-on-surface mb-4">No reports yet. Submit your first ASIN to get started.</p>
              <Link href="/cc/submit">
                <Button className="bg-keplo-accent hover:bg-keplo-accent/90 text-black font-semibold">
                  <Send className="w-4 h-4 mr-2" />
                  Submit Your First ASIN
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {(reports as any[]).map((report: any) => {
              const cfg = statusConfig[report.status] || statusConfig.submitted;
              const Icon = cfg.icon;
              return (
                <Link key={report.id} href={`/cc/reports/${report.id}`}>
                  <Card className="keplo-card hover:border-keplo-accent/40 transition-colors cursor-pointer">
                    <CardContent className="p-5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-lg bg-surface-base flex items-center justify-center">
                            <FileText className="w-5 h-5 text-on-surface" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-foreground font-medium">{report.asin}</span>
                              <span className="text-on-surface-variant text-sm">{report.marketplace?.toUpperCase()}</span>
                            </div>
                            <p className="text-sm text-on-surface-variant">Submitted {formatDate(report.submittedAt)}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <Badge className={`${cfg.color} text-white`}>
                            <Icon className="w-3 h-3 mr-1" />
                            {cfg.label}
                          </Badge>
                          {report.completedAt && (
                            <span className="text-sm text-on-surface-variant hidden sm:block">
                              Completed {formatDate(report.completedAt)}
                            </span>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </CcLayout>
  );
}
