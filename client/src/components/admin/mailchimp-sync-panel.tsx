import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { apiRequest } from "@/lib/queryClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Users, Mail, CheckCircle, AlertCircle, RefreshCw } from "lucide-react";

interface MailchimpSyncStats {
  totalUsers: number;
  estimatedSyncTime: string;
  lastSyncDate?: string;
}

interface MailchimpSyncResult {
  totalUsers: number;
  successfulSyncs: number;
  failedSyncs: number;
  errors: string[];
}

export default function MailchimpSyncPanel() {
  const [syncProgress, setSyncProgress] = useState(0);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'completed' | 'error'>('idle');
  const [syncResult, setSyncResult] = useState<MailchimpSyncResult | null>(null);
  
  const queryClient = useQueryClient();

  // Get sync statistics
  const { data: syncStats, isLoading: statsLoading } = useQuery({
    queryKey: ['/api/admin/mailchimp/sync-stats'],
    queryFn: () => apiRequest('GET', '/api/admin/mailchimp/sync-stats').then(res => res.json())
  });

  // Full user sync mutation
  const syncAllUsersMutation = useMutation({
    mutationFn: () => apiRequest('POST', '/api/admin/mailchimp/sync-all-users').then(res => res.json()),
    onMutate: () => {
      setSyncStatus('syncing');
      setSyncProgress(0);
      setSyncResult(null);
    },
    onSuccess: (data) => {
      setSyncStatus('completed');
      setSyncProgress(100);
      setSyncResult(data.result);
      queryClient.invalidateQueries({ queryKey: ['/api/admin/mailchimp/sync-stats'] });
    },
    onError: (error) => {
      setSyncStatus('error');
      setSyncProgress(0);
      console.error('Sync failed:', error);
    }
  });

  const handleFullSync = () => {
    setSyncStatus('syncing');
    
    // Simulate progress for better UX
    let progress = 0;
    const progressInterval = setInterval(() => {
      progress += Math.random() * 10;
      if (progress < 90) {
        setSyncProgress(progress);
      }
    }, 500);

    syncAllUsersMutation.mutate();

    // Clear progress simulation when mutation completes
    setTimeout(() => {
      clearInterval(progressInterval);
    }, 30000); // Maximum 30 seconds of simulation
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'syncing': return 'bg-blue-500';
      case 'completed': return 'bg-green-500';
      case 'error': return 'bg-red-500';
      default: return 'bg-surface-bright';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'syncing': return <RefreshCw className="h-4 w-4 animate-spin" />;
      case 'completed': return <CheckCircle className="h-4 w-4" />;
      case 'error': return <AlertCircle className="h-4 w-4" />;
      default: return <Mail className="h-4 w-4" />;
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Mailchimp User Sync
          </CardTitle>
          <CardDescription>
            Sync all users to Mailchimp with appropriate tags and segments
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Sync Statistics */}
          {!statsLoading && syncStats && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-center gap-3 p-4 bg-surface-lowest dark:bg-surface-low rounded-lg">
                <Users className="h-8 w-8 text-blue-500" />
                <div>
                  <p className="text-sm text-muted-foreground dark:text-on-surface-variant">Total Users</p>
                  <p className="text-2xl font-bold">{syncStats.totalUsers.toLocaleString()}</p>
                </div>
              </div>
              
              <div className="flex items-center gap-3 p-4 bg-surface-lowest dark:bg-surface-low rounded-lg">
                <RefreshCw className="h-8 w-8 text-green-500" />
                <div>
                  <p className="text-sm text-muted-foreground dark:text-on-surface-variant">Estimated Time</p>
                  <p className="text-2xl font-bold">{syncStats.estimatedSyncTime}</p>
                </div>
              </div>
              
              <div className="flex items-center gap-3 p-4 bg-surface-lowest dark:bg-surface-low rounded-lg">
                <Badge className={`flex items-center gap-1 ${getStatusColor(syncStatus)}`}>
                  {getStatusIcon(syncStatus)}
                  {syncStatus.charAt(0).toUpperCase() + syncStatus.slice(1)}
                </Badge>
              </div>
            </div>
          )}

          {/* Sync Controls */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold">Full User Sync</h3>
                <p className="text-sm text-muted-foreground dark:text-on-surface-variant">
                  Sync all existing users to Mailchimp with proper tags
                </p>
              </div>
              <Button 
                onClick={handleFullSync}
                disabled={syncStatus === 'syncing'}
                size="lg"
              >
                {syncStatus === 'syncing' ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Syncing...
                  </>
                ) : (
                  <>
                    <Users className="h-4 w-4 mr-2" />
                    Sync All Users
                  </>
                )}
              </Button>
            </div>

            {/* Progress Bar */}
            {syncStatus === 'syncing' && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Syncing users to Mailchimp...</span>
                  <span>{Math.round(syncProgress)}%</span>
                </div>
                <Progress value={syncProgress} className="w-full" />
              </div>
            )}
          </div>

          {/* Sync Results */}
          {syncResult && (
            <Alert className={syncStatus === 'completed' ? 'border-green-500' : 'border-red-500'}>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <div className="space-y-2">
                  <p className="font-semibold">
                    Sync {syncStatus === 'completed' ? 'Completed' : 'Failed'}
                  </p>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                    <div>
                      <span className="text-muted-foreground">Total:</span>
                      <span className="ml-1 font-medium">{syncResult.totalUsers}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Success:</span>
                      <span className="ml-1 font-medium text-green-600">{syncResult.successfulSyncs}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Failed:</span>
                      <span className="ml-1 font-medium text-red-600">{syncResult.failedSyncs}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Success Rate:</span>
                      <span className="ml-1 font-medium">
                        {Math.round((syncResult.successfulSyncs / syncResult.totalUsers) * 100)}%
                      </span>
                    </div>
                  </div>
                  
                  {syncResult.errors.length > 0 && (
                    <details className="mt-2">
                      <summary className="cursor-pointer text-sm font-medium">
                        View Errors ({syncResult.errors.length})
                      </summary>
                      <div className="mt-2 p-2 bg-red-50 dark:bg-red-900/20 rounded max-h-32 overflow-y-auto">
                        {syncResult.errors.map((error, index) => (
                          <div key={index} className="text-xs text-red-600 dark:text-red-400">
                            {error}
                          </div>
                        ))}
                      </div>
                    </details>
                  )}
                </div>
              </AlertDescription>
            </Alert>
          )}

          {/* Information */}
          <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
            <h4 className="font-semibold text-blue-900 dark:text-blue-100 mb-2">
              Automatic Sync Features
            </h4>
            <ul className="text-sm text-blue-800 dark:text-blue-200 space-y-1">
              <li>• New users are automatically synced to Mailchimp on signup</li>
              <li>• Conversion Club members get "Conversion Club Member" tag</li>
              <li>• Admin users get "Admin" tag</li>
              <li>• Active users (with tokens) get "Active User" tag</li>
              <li>• All users get "Keplo User" base tag</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}