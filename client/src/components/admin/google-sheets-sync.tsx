import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { 
  RefreshCw, 
  FileSpreadsheet, 
  Users, 
  UserMinus, 
  CheckCircle, 
  AlertCircle,
  ExternalLink,
  Loader2,
  Eye,
  Clock,
  Play,
  Square
} from "lucide-react";

interface SyncResults {
  added: number;
  removed: number;
  errors: string[];
}

interface SchedulerStatus {
  isRunning: boolean;
  lastSyncTime: string | null;
  lastSyncResults: SyncResults | null;
  nextSync: string | null;
}

interface SheetsData {
  membersToAdd: string[];
  membersToRemove: string[];
  summary: {
    addCount: number;
    removeCount: number;
  };
}

export function GoogleSheetsSync() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [syncResults, setSyncResults] = useState<SyncResults | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  // Get scheduler status
  const { data: schedulerStatus, refetch: refetchSchedulerStatus, isLoading: isLoadingStatus } = useQuery({
    queryKey: ["/api/admin/scheduler-status"],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Test Google Sheets connection
  const { data: connectionTest, refetch: testConnection, isLoading: isTestingConnection } = useQuery({
    queryKey: ["/api/admin/test-sheets"],
    enabled: false,
    retry: false,
  });

  // Get sheets preview data
  const { data: sheetsPreview, isLoading: isLoadingPreview } = useQuery({
    queryKey: ["/api/admin/sheets-preview"],
    enabled: showPreview,
    retry: false,
  });

  // Sync Conversion Club members mutation
  const syncMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/admin/sync-sheets"),
    onSuccess: (data: any) => {
      setSyncResults(data.results);
      // Removed toast notification as requested by user
      // toast({
      //   title: "Sync Completed",
      //   description: data.message,
      // });
      // Refresh user data and scheduler status
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      refetchSchedulerStatus();
    },
    onError: (error: any) => {
      toast({
        title: "Sync Failed",
        description: error.message || "Failed to sync Conversion Club members",
        variant: "destructive",
      });
    },
  });

  // Start scheduler mutation
  const startSchedulerMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/admin/scheduler/start"),
    onSuccess: (data: any) => {
      // Removed toast notification as requested by user
      // toast({
      //   title: "Scheduler Started",
      //   description: "Automatic sync every 10 minutes is now active",
      // });
      refetchSchedulerStatus();
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Start Scheduler",
        description: error.message || "Unable to start automatic sync",
        variant: "destructive",
      });
    },
  });

  // Stop scheduler mutation
  const stopSchedulerMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/admin/scheduler/stop"),
    onSuccess: (data: any) => {
      // Removed toast notification as requested by user
      // toast({
      //   title: "Scheduler Stopped",
      //   description: "Automatic sync has been disabled",
      // });
      refetchSchedulerStatus();
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Stop Scheduler",
        description: error.message || "Unable to stop automatic sync",
        variant: "destructive",
      });
    },
  });

  const handleTestConnection = async () => {
    try {
      const result = await testConnection();
      const data = result as any;
      if (data?.success) {
        // Removed toast notification as requested by user
        // toast({
        //   title: "Connection Successful",
        //   description: `Found ${data.data?.addSheetEmails || 0} emails to add, ${data.data?.removeSheetEmails || 0} to remove`,
        // });
      }
    } catch (error) {
      toast({
        title: "Connection Failed",
        description: "Unable to connect to Google Sheets",
        variant: "destructive",
      });
    }
  };

  const handleSync = () => {
    syncMutation.mutate();
  };

  const handleStartScheduler = () => {
    startSchedulerMutation.mutate();
  };

  const handleStopScheduler = () => {
    stopSchedulerMutation.mutate();
  };

  const togglePreview = () => {
    setShowPreview(!showPreview);
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Never';
    return new Date(dateString).toLocaleString();
  };

  return (
    <div className="keplo-container space-y-6">
      <div className="keplo-section">
        <h2 className="text-keplo-heading-lg mb-4">Google Sheets Conversion Club Sync</h2>
        <p className="text-keplo-body text-keplo-text-muted mb-6">
          Manage Conversion Club membership by syncing with Google Sheets. Add new members or remove existing ones automatically.
        </p>

        {/* Scheduler Status */}
        <Card className="keplo-card mb-6">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Automatic Sync Schedule
              </div>
              {isLoadingStatus ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-keplo-accent"></div>
              ) : (
                <Badge variant={(schedulerStatus as any)?.status?.isRunning ? "default" : "secondary"} className="keplo-status-active">
                  {(schedulerStatus as any)?.status?.isRunning ? "Active" : "Inactive"}
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <p className="text-keplo-caption text-keplo-text-muted">Schedule</p>
                <p className="text-keplo-body font-medium">Every 10 minutes</p>
                <p className="text-keplo-caption text-keplo-text-muted">Continuous monitoring</p>
              </div>
              <div>
                <p className="text-keplo-caption text-keplo-text-muted">Last Run</p>
                <p className="text-keplo-body font-medium">{formatDate((schedulerStatus as any)?.status?.lastSyncTime)}</p>
              </div>
              <div>
                <p className="text-keplo-caption text-keplo-text-muted">Next Run</p>
                <p className="text-keplo-body font-medium">{formatDate((schedulerStatus as any)?.status?.nextSync)}</p>
              </div>
              <div>
                <p className="text-keplo-caption text-keplo-text-muted">Total Runs</p>
                <p className="text-keplo-body font-medium">{(schedulerStatus as any)?.status?.totalRuns || 0}</p>
              </div>
            </div>

            <div className="flex gap-2">
              <Button
                onClick={handleStartScheduler}
                disabled={startSchedulerMutation.isPending || (schedulerStatus as any)?.status?.isRunning}
                variant="accent"
                size="sm"
              >
                {startSchedulerMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Play className="h-4 w-4 mr-2" />
                )}
                Start Scheduler
              </Button>
              <Button
                onClick={handleStopScheduler}
                disabled={stopSchedulerMutation.isPending || !(schedulerStatus as any)?.status?.isRunning}
                variant="destructive"
                size="sm"
              >
                {stopSchedulerMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Square className="h-4 w-4 mr-2" />
                )}
                Stop Scheduler
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Connection Status */}
        <Card className="keplo-card mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5" />
              Google Sheets Connection
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-keplo-body">Test connection to both spreadsheets</p>
                <p className="text-keplo-caption text-keplo-text-muted">
                  Verify access to add and remove member sheets
                </p>
              </div>
              <Button
                onClick={handleTestConnection}
                disabled={isTestingConnection}
                variant="outline"
              >
                {isTestingConnection ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <RefreshCw className="h-4 w-4 mr-2" />
                )}
                Test Connection
              </Button>
            </div>

            {(connectionTest as any)?.success && (
              <Alert className="keplo-status-active">
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>
                  Connection successful! Found {(connectionTest as any).data?.addSheetEmails || 0} emails to add, {(connectionTest as any).data?.removeSheetEmails || 0} to remove.
                </AlertDescription>
              </Alert>
            )}

            {(connectionTest as any)?.success === false && (
              <Alert className="keplo-status-error">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  {(connectionTest as any).message || "Failed to connect to Google Sheets"}
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {/* Spreadsheet Links */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <Card className="keplo-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-keplo-heading-md">
                <Users className="h-4 w-4 text-keplo-accent" />
                Add Members Sheet
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-keplo-caption text-keplo-text-muted mb-3">
                Add new Conversion Club members from this spreadsheet
              </p>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => window.open('https://docs.google.com/spreadsheets/d/1GnCbN7PzxyYIZQ0k20CDODXHK3Br4jybl1Q7_y302gc/edit?usp=sharing', '_blank')}
              >
                <ExternalLink className="h-4 w-4 mr-2" />
                Open Add Members Sheet
              </Button>
            </CardContent>
          </Card>

          <Card className="keplo-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-keplo-heading-md">
                <UserMinus className="h-4 w-4 text-keplo-status-error" />
                Remove Members Sheet
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-keplo-caption text-keplo-text-muted mb-3">
                Remove Conversion Club privileges from listed members
              </p>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => window.open('https://docs.google.com/spreadsheets/d/1tY2BhxyhnYreNDSZE10ANc1ck3wsnPPBnK3J_QXumuY/edit?usp=sharing', '_blank')}
              >
                <ExternalLink className="h-4 w-4 mr-2" />
                Open Remove Members Sheet
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Preview Section */}
        <Card className="keplo-card mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Eye className="h-5 w-5" />
              Preview Changes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between mb-4">
              <p className="text-keplo-body">
                Preview emails that will be processed before syncing
              </p>
              <Button
                onClick={togglePreview}
                variant="outline"
                disabled={isLoadingPreview}
              >
                {isLoadingPreview ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Eye className="h-4 w-4 mr-2" />
                )}
                {showPreview ? 'Hide Preview' : 'Show Preview'}
              </Button>
            </div>

            {showPreview && (sheetsPreview as any)?.success && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="keplo-bg-secondary p-4 rounded-lg">
                    <h4 className="text-keplo-heading-sm text-keplo-accent mb-2">
                      Members to Add ({(sheetsPreview as any).data?.summary?.addCount || 0})
                    </h4>
                    <div className="space-y-1 max-h-40 overflow-y-auto">
                      {((sheetsPreview as any).data?.membersToAdd || []).slice(0, 10).map((email: string) => (
                        <div key={email} className="text-keplo-caption bg-keplo-bg-primary px-2 py-1 rounded">
                          {email}
                        </div>
                      ))}
                      {((sheetsPreview as any).data?.membersToAdd?.length || 0) > 10 && (
                        <div className="text-keplo-caption text-keplo-text-muted">
                          ... and {((sheetsPreview as any).data?.membersToAdd?.length || 0) - 10} more
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="keplo-bg-secondary p-4 rounded-lg">
                    <h4 className="text-keplo-heading-sm text-keplo-status-error mb-2">
                      Members to Remove ({(sheetsPreview as any).data?.summary?.removeCount || 0})
                    </h4>
                    <div className="space-y-1 max-h-40 overflow-y-auto">
                      {((sheetsPreview as any).data?.membersToRemove || []).slice(0, 10).map((email: string) => (
                        <div key={email} className="text-keplo-caption bg-keplo-bg-primary px-2 py-1 rounded">
                          {email}
                        </div>
                      ))}
                      {((sheetsPreview as any).data?.membersToRemove?.length || 0) > 10 && (
                        <div className="text-keplo-caption text-keplo-text-muted">
                          ... and {((sheetsPreview as any).data?.membersToRemove?.length || 0) - 10} more
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Sync Actions */}
        <Card className="keplo-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <RefreshCw className="h-5 w-5" />
              Sync Conversion Club Members
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-keplo-body">Run synchronization with Google Sheets</p>
                <p className="text-keplo-caption text-keplo-text-muted">
                  This will add new members (with 100 monthly credits) and remove listed members
                </p>
              </div>
              <Button
                onClick={handleSync}
                disabled={syncMutation.isPending}
                variant="accent"
              >
                {syncMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <RefreshCw className="h-4 w-4 mr-2" />
                )}
                {syncMutation.isPending ? 'Syncing...' : 'Sync Now'}
              </Button>
            </div>

            {/* Sync Results */}
            {syncResults && (
              <div className="mt-4 space-y-2">
                <Separator />
                <div className="flex items-center gap-4">
                  <Badge variant="secondary" className="keplo-muted-tags">
                    <Users className="h-3 w-3 mr-1" />
                    {syncResults.added} Added
                  </Badge>
                  <Badge variant="secondary" className="keplo-muted-tags">
                    <UserMinus className="h-3 w-3 mr-1" />
                    {syncResults.removed} Removed
                  </Badge>
                  {syncResults.errors.length > 0 && (
                    <Badge variant="destructive" className="keplo-status-error">
                      <AlertCircle className="h-3 w-3 mr-1" />
                      {syncResults.errors.length} Errors
                    </Badge>
                  )}
                </div>

                {syncResults.errors.length > 0 && (
                  <Alert className="keplo-status-warning">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      <div className="space-y-1">
                        <p>Sync completed with errors:</p>
                        {syncResults.errors.slice(0, 3).map((error, index) => (
                          <p key={index} className="text-keplo-caption">• {error}</p>
                        ))}
                        {syncResults.errors.length > 3 && (
                          <p className="text-keplo-caption">... and {syncResults.errors.length - 3} more errors</p>
                        )}
                      </div>
                    </AlertDescription>
                  </Alert>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}