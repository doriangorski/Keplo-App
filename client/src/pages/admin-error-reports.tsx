import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertTriangle, Clock, CheckCircle, X, User, Calendar, Bug, Copy, ArrowUpDown } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";

interface ErrorReport {
  id: number;
  userId: string;
  subject: string;
  description: string;
  priority: string;
  status: string;
  analysisId?: number;
  webhookId?: string;
  adminResponse?: string;
  adminUserId?: string;
  createdAt: string;
  updatedAt: string;
  analysis?: {
    id: number;
    asin: string;
    productTitle?: string;
    productImageUrl?: string;
    marketplace: string;
    status: string;
  };
}

export default function AdminErrorReports() {
  const [selectedReport, setSelectedReport] = useState<ErrorReport | null>(null);
  const [response, setResponse] = useState("");
  const [newStatus, setNewStatus] = useState("open");
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: errorReports = [], isLoading } = useQuery<ErrorReport[]>({
    queryKey: ["/api/admin/error-reports"],
  });

  const respondMutation = useMutation({
    mutationFn: async ({ reportId, response, status }: { reportId: number; response: string; status: string }) => {
      return await apiRequest("POST", `/api/admin/error-reports/${reportId}/respond`, { response, status });
    },
    onSuccess: () => {
      toast({
        title: "Response Sent",
        description: "Error report response has been saved successfully"
      });
      setSelectedReport(null);
      setResponse("");
      setNewStatus("open");
      queryClient.invalidateQueries({ queryKey: ["/api/admin/error-reports"] });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Send Response",
        description: error.message || "Failed to save response",
        variant: "destructive"
      });
    }
  });

  const handleRespond = () => {
    if (!selectedReport || !response.trim()) {
      toast({
        title: "Missing Information",
        description: "Please enter a response message",
        variant: "destructive"
      });
      return;
    }

    respondMutation.mutate({
      reportId: selectedReport.id,
      response: response.trim(),
      status: newStatus
    });
  };

  const copyToClipboard = async (text: string, description: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({
        title: "Copied!",
        description: `${description} copied to clipboard`
      });
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "critical": return "bg-red-500 text-white";
      case "high": return "bg-orange-500 text-white";
      case "medium": return "bg-keplo-accent text-white";
      case "low": return "bg-green-500 text-white";
      default: return "bg-surface-high text-white";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "open": return "bg-blue-500 text-white";
      case "in_progress": return "bg-keplo-accent text-white";
      case "resolved": return "bg-green-500 text-white";
      case "closed": return "bg-surface-high text-white";
      default: return "bg-surface-high text-white";
    }
  };

  const sortedReports = [...errorReports].sort((a, b) => {
    const getValue = (report: ErrorReport, field: string) => {
      switch (field) {
        case "priority":
          const priorityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
          return priorityOrder[report.priority as keyof typeof priorityOrder] || 0;
        case "createdAt":
        case "updatedAt":
          return new Date(report[field as keyof ErrorReport] as string).getTime();
        default:
          return report[field as keyof ErrorReport] || "";
      }
    };

    const aVal = getValue(a, sortBy);
    const bVal = getValue(b, sortBy);
    
    if (sortOrder === "asc") {
      return aVal > bVal ? 1 : -1;
    } else {
      return aVal < bVal ? 1 : -1;
    }
  });

  const reportsByStatus = {
    open: sortedReports.filter(r => r.status === "open"),
    in_progress: sortedReports.filter(r => r.status === "in_progress"),
    resolved: sortedReports.filter(r => r.status === "resolved"),
    closed: sortedReports.filter(r => r.status === "closed")
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-surface-high rounded w-64"></div>
          <div className="h-32 bg-surface-high rounded"></div>
          <div className="h-32 bg-surface-high rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Error Reports Management</h1>
          <p className="text-muted-foreground">Review and respond to user-reported issues</p>
        </div>
        
        <div className="flex items-center gap-4">
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="createdAt">Created Date</SelectItem>
              <SelectItem value="priority">Priority</SelectItem>
              <SelectItem value="status">Status</SelectItem>
              <SelectItem value="updatedAt">Updated Date</SelectItem>
            </SelectContent>
          </Select>
          
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
          >
            <ArrowUpDown className="w-4 h-4 mr-2" />
            {sortOrder === "asc" ? "Ascending" : "Descending"}
          </Button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Open</p>
                <p className="text-2xl font-bold text-blue-600">{reportsByStatus.open.length}</p>
              </div>
              <AlertTriangle className="w-8 h-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">In Progress</p>
                <p className="text-2xl font-bold text-keplo-accent">{reportsByStatus.in_progress.length}</p>
              </div>
              <Clock className="w-8 h-8 text-keplo-accent" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Resolved</p>
                <p className="text-2xl font-bold text-green-600">{reportsByStatus.resolved.length}</p>
              </div>
              <CheckCircle className="w-8 h-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total</p>
                <p className="text-2xl font-bold">{errorReports.length}</p>
              </div>
              <Bug className="w-8 h-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Error Reports by Status */}
      <Tabs defaultValue="open" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="open">Open ({reportsByStatus.open.length})</TabsTrigger>
          <TabsTrigger value="in_progress">In Progress ({reportsByStatus.in_progress.length})</TabsTrigger>
          <TabsTrigger value="resolved">Resolved ({reportsByStatus.resolved.length})</TabsTrigger>
          <TabsTrigger value="closed">Closed ({reportsByStatus.closed.length})</TabsTrigger>
        </TabsList>

        {Object.entries(reportsByStatus).map(([status, reports]) => (
          <TabsContent key={status} value={status} className="space-y-4">
            {reports.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center text-muted-foreground">
                  No {status.replace('_', ' ')} error reports
                </CardContent>
              </Card>
            ) : (
              reports.map((report) => (
                <Card key={report.id} className="cursor-pointer hover:shadow-md transition-shadow">
                  <CardHeader onClick={() => setSelectedReport(report)}>
                    <div className="flex gap-4">
                      {/* Product Image */}
                      {report.analysis?.productImageUrl && (
                        <div className="flex-shrink-0">
                          <img
                            src={report.analysis.productImageUrl}
                            alt={report.analysis.productTitle || report.analysis.asin}
                            className="w-16 h-16 object-cover rounded-lg border"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        </div>
                      )}
                      
                      <div className="flex-1 space-y-2">
                        <div className="flex items-start justify-between">
                          <div className="space-y-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <CardTitle className="text-lg">#{report.id} - {report.subject}</CardTitle>
                              <Badge className={getPriorityColor(report.priority)}>
                                {report.priority}
                              </Badge>
                              <Badge className={getStatusColor(report.status)}>
                                {report.status.replace('_', ' ')}
                              </Badge>
                            </div>
                            
                            {/* Product Title */}
                            {report.analysis?.productTitle && (
                              <div className="text-sm font-medium text-blue-600 bg-blue-50 px-2 py-1 rounded inline-block">
                                Product: {report.analysis.productTitle.slice(0, 80)}
                                {report.analysis.productTitle.length > 80 ? '...' : ''}
                              </div>
                            )}
                            
                            <div className="flex items-center gap-4 text-sm text-muted-foreground flex-wrap">
                              <div className="flex items-center gap-1">
                                <User className="w-4 h-4" />
                                User: {report.userId}
                              </div>
                              <div className="flex items-center gap-1">
                                <Calendar className="w-4 h-4" />
                                {formatDistanceToNow(new Date(report.createdAt), { addSuffix: true })}
                              </div>
                              {report.analysis && (
                                <div className="flex items-center gap-1">
                                  Analysis: {report.analysis.id} | ASIN: {report.analysis.asin}
                                </div>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground line-clamp-2">
                              {report.description}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                </Card>
              ))
            )}
          </TabsContent>
        ))}
      </Tabs>

      {/* Error Report Detail Modal */}
      {selectedReport && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-surface-low rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between p-6 border-b">
              <div className="flex gap-4 flex-1">
                {/* Product Image */}
                {selectedReport.analysis?.productImageUrl && (
                  <div className="flex-shrink-0">
                    <img
                      src={selectedReport.analysis.productImageUrl}
                      alt={selectedReport.analysis.productTitle || selectedReport.analysis.asin}
                      className="w-20 h-20 object-cover rounded-lg border shadow-sm"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  </div>
                )}
                
                <div className="flex-1">
                  <h2 className="text-xl font-bold">Error Report #{selectedReport.id}</h2>
                  
                  {/* Product Title */}
                  {selectedReport.analysis?.productTitle && (
                    <div className="mt-2 mb-3">
                      <div className="text-sm font-medium text-blue-700 bg-blue-50 px-3 py-2 rounded-lg border border-blue-200">
                        <div className="font-semibold text-xs text-blue-600 mb-1">PRODUCT</div>
                        {selectedReport.analysis.productTitle}
                      </div>
                    </div>
                  )}
                  
                  <div className="flex items-center gap-2 mt-2">
                    <Badge className={getPriorityColor(selectedReport.priority)}>
                      {selectedReport.priority}
                    </Badge>
                    <Badge className={getStatusColor(selectedReport.status)}>
                      {selectedReport.status.replace('_', ' ')}
                    </Badge>
                    {selectedReport.analysis && (
                      <Badge variant="outline" className="text-xs">
                        {selectedReport.analysis.asin} | {selectedReport.analysis.marketplace}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
              
              <Button variant="ghost" size="sm" onClick={() => setSelectedReport(null)}>
                <X className="w-4 h-4" />
              </Button>
            </div>

            <div className="p-6 space-y-6">
              {/* Report Details */}
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold mb-2">Subject</h3>
                  <p className="text-sm bg-surface-lowest p-3 rounded">{selectedReport.subject}</p>
                </div>

                <div>
                  <h3 className="font-semibold mb-2">Description</h3>
                  <p className="text-sm bg-surface-lowest p-3 rounded whitespace-pre-wrap">{selectedReport.description}</p>
                </div>

                {/* Context Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <h3 className="font-semibold mb-2">User Information</h3>
                    <div className="text-sm space-y-1">
                      <div className="flex items-center justify-between">
                        <span>User ID:</span>
                        <div className="flex items-center gap-2">
                          <span>{selectedReport.userId}</span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => copyToClipboard(selectedReport.userId, "User ID")}
                          >
                            <Copy className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                      <div>
                        <span>Reported:</span> {formatDistanceToNow(new Date(selectedReport.createdAt), { addSuffix: true })}
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-semibold mb-2">Analysis Context</h3>
                    <div className="text-sm space-y-2">
                      {selectedReport.analysis && (
                        <div className="bg-surface-lowest p-3 rounded-lg border">
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <span className="font-medium">Analysis ID:</span>
                              <div className="flex items-center gap-2 mt-1">
                                <span className="font-mono text-xs bg-surface-low px-2 py-1 rounded border">{selectedReport.analysis.id}</span>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => copyToClipboard(selectedReport.analysis!.id.toString(), "Analysis ID")}
                                >
                                  <Copy className="w-3 h-3" />
                                </Button>
                              </div>
                            </div>
                            <div>
                              <span className="font-medium">Status:</span>
                              <div className="mt-1">
                                <Badge variant="outline" className="text-xs">
                                  {selectedReport.analysis.status}
                                </Badge>
                              </div>
                            </div>
                            <div>
                              <span className="font-medium">ASIN:</span>
                              <div className="flex items-center gap-2 mt-1">
                                <span className="font-mono text-xs bg-surface-low px-2 py-1 rounded border">{selectedReport.analysis.asin}</span>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => copyToClipboard(selectedReport.analysis!.asin, "ASIN")}
                                >
                                  <Copy className="w-3 h-3" />
                                </Button>
                              </div>
                            </div>
                            <div>
                              <span className="font-medium">Marketplace:</span>
                              <div className="mt-1">
                                <span className="text-xs bg-surface-low px-2 py-1 rounded border">{selectedReport.analysis.marketplace}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                      
                      {selectedReport.webhookId && (
                        <div>
                          <span className="font-medium">Webhook ID:</span>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="font-mono text-xs bg-surface-low px-2 py-1 rounded">{selectedReport.webhookId.slice(0, 12)}...</span>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => copyToClipboard(selectedReport.webhookId!, "Webhook ID")}
                            >
                              <Copy className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Previous Admin Response */}
                {selectedReport.adminResponse && (
                  <div>
                    <h3 className="font-semibold mb-2">Previous Admin Response</h3>
                    <p className="text-sm bg-blue-50 p-3 rounded border-l-4 border-blue-500 whitespace-pre-wrap">
                      {selectedReport.adminResponse}
                    </p>
                  </div>
                )}
              </div>

              {/* Response Form */}
              <div className="border-t pt-6 space-y-4">
                <h3 className="font-semibold">Admin Response</h3>
                
                <div>
                  <label className="text-sm font-medium mb-2 block">Status</label>
                  <Select value={newStatus} onValueChange={setNewStatus}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="open">Open</SelectItem>
                      <SelectItem value="in_progress">In Progress</SelectItem>
                      <SelectItem value="resolved">Resolved</SelectItem>
                      <SelectItem value="closed">Closed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">Response Message</label>
                  <Textarea
                    placeholder="Enter your response to the user..."
                    value={response}
                    onChange={(e) => setResponse(e.target.value)}
                    rows={6}
                    maxLength={2000}
                  />
                  <div className="text-xs text-muted-foreground mt-1">
                    {response.length}/2000 characters
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={() => setSelectedReport(null)}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleRespond}
                    disabled={respondMutation.isPending}
                    className="flex-1"
                  >
                    {respondMutation.isPending ? (
                      <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2" />
                    ) : (
                      <CheckCircle className="w-4 h-4 mr-2" />
                    )}
                    Send Response
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}