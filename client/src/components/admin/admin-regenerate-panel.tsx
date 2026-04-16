import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { RefreshCw, FileText, Image, Loader2, CheckCircle, AlertCircle, Play } from "lucide-react";

interface RegenerateResult {
  success: boolean;
  message: string;
  details?: any;
}

export function AdminRegeneratePanel() {
  const { toast } = useToast();
  const [analysisId, setAnalysisId] = useState("");
  const [elementId, setElementId] = useState("");
  const [analysisResult, setAnalysisResult] = useState<RegenerateResult | null>(null);
  const [elementResult, setElementResult] = useState<RegenerateResult | null>(null);

  const restartAnalysisMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("POST", "/api/admin/reset-analysis", { analysisId: id });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || `Failed with status ${res.status}`);
      }
      return data;
    },
    onSuccess: (data) => {
      setAnalysisResult({ success: true, message: "Analysis restart triggered successfully", details: data });
      toast({
        title: "Success",
        description: `Analysis ${analysisId} restart triggered`,
      });
    },
    onError: (error: any) => {
      setAnalysisResult({ success: false, message: error.message || "Failed to restart analysis" });
      toast({
        title: "Error",
        description: error.message || "Failed to restart analysis",
        variant: "destructive",
      });
    },
  });

  const regenerateElementMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("POST", "/api/admin/regenerate-element", { elementId: id });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || `Failed with status ${res.status}`);
      }
      return data;
    },
    onSuccess: (data) => {
      setElementResult({ success: true, message: "Element image regeneration triggered successfully", details: data });
      toast({
        title: "Success",
        description: `Element ${elementId} regeneration triggered`,
      });
    },
    onError: (error: any) => {
      setElementResult({ success: false, message: error.message || "Failed to regenerate element" });
      toast({
        title: "Error",
        description: error.message || "Failed to regenerate element",
        variant: "destructive",
      });
    },
  });

  const handleRestartAnalysis = () => {
    const id = parseInt(analysisId);
    if (isNaN(id) || id <= 0) {
      toast({
        title: "Invalid ID",
        description: "Please enter a valid analysis ID",
        variant: "destructive",
      });
      return;
    }
    setAnalysisResult(null);
    restartAnalysisMutation.mutate(id);
  };

  const handleRegenerateElement = () => {
    const id = parseInt(elementId);
    if (isNaN(id) || id <= 0) {
      toast({
        title: "Invalid ID",
        description: "Please enter a valid element ID",
        variant: "destructive",
      });
      return;
    }
    setElementResult(null);
    regenerateElementMutation.mutate(id);
  };

  return (
    <Card className="keplo-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-white">
          <RefreshCw className="w-5 h-5 text-keplo-accent" />
          Regenerate Tools
        </CardTitle>
        <CardDescription className="text-on-surface-variant">
          Quickly restart analyses or regenerate brief element images by ID
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="analysis" className="w-full">
          <TabsList className="grid w-full grid-cols-2 bg-black/50">
            <TabsTrigger 
              value="analysis" 
              className="flex items-center gap-2 data-[state=active]:bg-keplo-accent data-[state=active]:text-black"
            >
              <FileText className="w-4 h-4" />
              Analysis
            </TabsTrigger>
            <TabsTrigger 
              value="element" 
              className="flex items-center gap-2 data-[state=active]:bg-keplo-accent data-[state=active]:text-black"
            >
              <Image className="w-4 h-4" />
              Brief Element
            </TabsTrigger>
          </TabsList>

          <TabsContent value="analysis" className="mt-6">
            <div className="space-y-4">
              <div className="p-4 bg-blue-900/20 border border-blue-500/30 rounded-lg">
                <h4 className="text-sm font-medium text-blue-400 mb-2">Restart Analysis</h4>
                <p className="text-xs text-on-surface-variant mb-4">
                  Restarts a failed or timed out analysis by triggering the N8N workflow again. 
                  The analysis will be reset to "processing" status.
                </p>
                
                <div className="flex gap-3">
                  <div className="flex-1">
                    <Label htmlFor="analysisId" className="text-on-surface text-sm">Analysis ID</Label>
                    <Input
                      id="analysisId"
                      type="number"
                      placeholder="e.g., 1234"
                      value={analysisId}
                      onChange={(e) => setAnalysisId(e.target.value)}
                      className="mt-1 bg-black/50 text-white"
                    />
                  </div>
                  <div className="flex items-end">
                    <Button
                      onClick={handleRestartAnalysis}
                      disabled={restartAnalysisMutation.isPending || !analysisId}
                      variant="accent"
                    >
                      {restartAnalysisMutation.isPending ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Restarting...
                        </>
                      ) : (
                        <>
                          <Play className="w-4 h-4 mr-2" />
                          Restart
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                {analysisResult && (
                  <div className={`mt-4 p-3 rounded-lg ${
                    analysisResult.success 
                      ? 'bg-green-900/20 border border-green-500/30' 
                      : 'bg-red-900/20 border border-red-500/30'
                  }`}>
                    <div className="flex items-center gap-2">
                      {analysisResult.success ? (
                        <CheckCircle className="w-4 h-4 text-green-400" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-red-400" />
                      )}
                      <span className={analysisResult.success ? 'text-green-400' : 'text-red-400'}>
                        {analysisResult.message}
                      </span>
                    </div>
                    {analysisResult.details && (
                      <pre className="mt-2 text-xs text-on-surface-variant overflow-x-auto">
                        {JSON.stringify(analysisResult.details, null, 2)}
                      </pre>
                    )}
                  </div>
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="element" className="mt-6">
            <div className="space-y-4">
              <div className="p-4 bg-purple-900/20 border border-purple-500/30 rounded-lg">
                <h4 className="text-sm font-medium text-purple-400 mb-2">Regenerate Element Image</h4>
                <p className="text-xs text-on-surface-variant mb-4">
                  Triggers the N8N workflow to generate a new image for the specified brief element.
                  Works for hero, listing, and A+ content images.
                </p>
                
                <div className="flex gap-3">
                  <div className="flex-1">
                    <Label htmlFor="elementId" className="text-on-surface text-sm">Element ID</Label>
                    <Input
                      id="elementId"
                      type="number"
                      placeholder="e.g., 1382"
                      value={elementId}
                      onChange={(e) => setElementId(e.target.value)}
                      className="mt-1 bg-black/50 text-white"
                    />
                  </div>
                  <div className="flex items-end">
                    <Button
                      onClick={handleRegenerateElement}
                      disabled={regenerateElementMutation.isPending || !elementId}
                      variant="accent"
                    >
                      {regenerateElementMutation.isPending ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Regenerating...
                        </>
                      ) : (
                        <>
                          <RefreshCw className="w-4 h-4 mr-2" />
                          Regenerate
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                {elementResult && (
                  <div className={`mt-4 p-3 rounded-lg ${
                    elementResult.success 
                      ? 'bg-green-900/20 border border-green-500/30' 
                      : 'bg-red-900/20 border border-red-500/30'
                  }`}>
                    <div className="flex items-center gap-2">
                      {elementResult.success ? (
                        <CheckCircle className="w-4 h-4 text-green-400" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-red-400" />
                      )}
                      <span className={elementResult.success ? 'text-green-400' : 'text-red-400'}>
                        {elementResult.message}
                      </span>
                    </div>
                    {elementResult.details && (
                      <pre className="mt-2 text-xs text-on-surface-variant overflow-x-auto">
                        {JSON.stringify(elementResult.details, null, 2)}
                      </pre>
                    )}
                  </div>
                )}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
