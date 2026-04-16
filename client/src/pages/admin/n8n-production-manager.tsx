import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { RefreshCw, Download, AlertCircle, CheckCircle, Clock } from 'lucide-react';

interface ProcessingAnalysis {
  id: number;
  asin: string;
  marketplace: string;
  status: string;
  createdAt: string;
  processingStartedAt?: string;
}

export default function N8NProductionManager() {
  const [selectedAnalysisId, setSelectedAnalysisId] = useState<string>('');
  const queryClient = useQueryClient();

  // Fetch processing analyses
  const { data: processingAnalyses, isLoading } = useQuery({
    queryKey: ['/api/admin/analyses/processing'],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Manual data retrieval mutation
  const retrieveDataMutation = useMutation({
    mutationFn: async (analysisId: number) => {
      const response = await fetch('/api/n8n/retrieve-production', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ analysisId }),
      });
      
      if (!response.ok) {
        throw new Error(`Failed to retrieve data: ${response.statusText}`);
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/analyses/processing'] });
      queryClient.invalidateQueries({ queryKey: ['/api/analyses'] });
    },
  });

  const getAnalysisAge = (createdAt: string, processingStartedAt?: string) => {
    const startTime = processingStartedAt || createdAt;
    const ageMs = Date.now() - new Date(startTime).getTime();
    const ageMinutes = Math.floor(ageMs / 60000);
    
    if (ageMinutes < 60) {
      return `${ageMinutes}m`;
    } else {
      const ageHours = Math.floor(ageMinutes / 60);
      return `${ageHours}h ${ageMinutes % 60}m`;
    }
  };

  const getStatusColor = (analysis: ProcessingAnalysis) => {
    const ageMs = Date.now() - new Date(analysis.processingStartedAt || analysis.createdAt).getTime();
    const ageMinutes = Math.floor(ageMs / 60000);
    
    if (ageMinutes > 45) return 'destructive'; // Over 45 minutes
    if (ageMinutes > 20) return 'secondary'; // Over 20 minutes
    return 'default'; // Normal processing time
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white mb-2">N8N Production Manager</h1>
        <p className="text-on-surface-variant">
          Alternative data retrieval methods for production N8N workflows
        </p>
      </div>

      {/* Manual Retrieval Section */}
      <Card className="bg-surface-low border-surface-bright">
        <CardHeader>
          <CardTitle className="text-white">Manual Data Retrieval</CardTitle>
          <CardDescription>
            Manually trigger data retrieval for specific analysis when N8N webhooks fail
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              placeholder="Enter Analysis ID..."
              value={selectedAnalysisId}
              onChange={(e) => setSelectedAnalysisId(e.target.value)}
              className="bg-surface-bright border-surface-bright text-white"
            />
            <Button
              onClick={() => {
                const id = parseInt(selectedAnalysisId);
                if (id) {
                  retrieveDataMutation.mutate(id);
                }
              }}
              disabled={!selectedAnalysisId || retrieveDataMutation.isPending}
              className="bg-keplo-yellow text-black hover:bg-keplo-yellow/90"
            >
              {retrieveDataMutation.isPending && <RefreshCw className="w-4 h-4 mr-2 animate-spin" />}
              Retrieve Data
            </Button>
          </div>
          
          {retrieveDataMutation.isSuccess && (
            <Alert className="border-green-500 bg-green-500/10">
              <CheckCircle className="h-4 w-4 text-green-500" />
              <AlertDescription className="text-green-400">
                Successfully retrieved data via {retrieveDataMutation.data?.source}
              </AlertDescription>
            </Alert>
          )}
          
          {retrieveDataMutation.isError && (
            <Alert className="border-red-500 bg-red-500/10">
              <AlertCircle className="h-4 w-4 text-red-500" />
              <AlertDescription className="text-red-400">
                {retrieveDataMutation.error?.message || 'Failed to retrieve data'}
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Processing Analyses Monitor */}
      <Card className="bg-surface-low border-surface-bright">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Clock className="w-5 h-5" />
            Processing Analyses Monitor
          </CardTitle>
          <CardDescription>
            Currently processing analyses that may need manual intervention
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="w-6 h-6 animate-spin text-on-surface-variant" />
              <span className="ml-2 text-on-surface-variant">Loading processing analyses...</span>
            </div>
          ) : processingAnalyses?.length > 0 ? (
            <div className="space-y-3">
              {processingAnalyses.map((analysis: ProcessingAnalysis) => (
                <div
                  key={analysis.id}
                  className="flex items-center justify-between p-3 bg-surface-bright rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <Badge variant={getStatusColor(analysis)}>
                      ID: {analysis.id}
                    </Badge>
                    <div>
                      <div className="text-white font-medium">
                        {analysis.asin} ({analysis.marketplace})
                      </div>
                      <div className="text-sm text-on-surface-variant">
                        Processing for {getAnalysisAge(analysis.createdAt, analysis.processingStartedAt)}
                      </div>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => retrieveDataMutation.mutate(analysis.id)}
                    disabled={retrieveDataMutation.isPending}
                    className="bg-keplo-yellow text-black hover:bg-keplo-yellow/90"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Retrieve
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-on-surface-variant">
              No analyses currently processing
            </div>
          )}
        </CardContent>
      </Card>

      {/* Data Sources Status */}
      <Card className="bg-surface-low border-surface-bright">
        <CardHeader>
          <CardTitle className="text-white">Data Sources Status</CardTitle>
          <CardDescription>
            Status of alternative N8N data retrieval methods
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-3 bg-surface-bright rounded-lg">
              <div className="text-green-400 font-medium">Webhooks</div>
              <div className="text-sm text-on-surface-variant">Primary Method</div>
            </div>
            <div className="text-center p-3 bg-surface-bright rounded-lg">
              <div className="text-blue-400 font-medium">Google Sheets</div>
              <div className="text-sm text-on-surface-variant">Fallback #1</div>
            </div>
            <div className="text-center p-3 bg-surface-bright rounded-lg">
              <div className="text-keplo-accent font-medium">Polling</div>
              <div className="text-sm text-on-surface-variant">Fallback #2</div>
            </div>
            <div className="text-center p-3 bg-surface-bright rounded-lg">
              <div className="text-purple-400 font-medium">Database</div>
              <div className="text-sm text-on-surface-variant">Always Available</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}