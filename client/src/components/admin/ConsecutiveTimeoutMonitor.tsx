import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { AlertTriangle, Shield, Clock, RefreshCw, CheckCircle, XCircle } from "lucide-react";

interface TimeoutState {
  consecutiveTimeouts: number;
  lastTimeoutAnalysisId: number | null;
  autoBlockTimestamp: number | null;
  lastCheckedAnalysisId: number | null;
  isAutoBlocked: boolean;
  hoursUntilAutoRecovery: number | null;
  threshold: number;
}

export function ConsecutiveTimeoutMonitor() {
  const [state, setState] = useState<TimeoutState | null>(null);
  const [loading, setLoading] = useState(true);
  const [unblocking, setUnblocking] = useState(false);
  const { toast } = useToast();

  const fetchTimeoutStatus = async () => {
    try {
      const response = await fetch('/api/admin/consecutive-timeout-status');
      if (response.ok) {
        const data = await response.json();
        setState(data);
      } else {
        console.error('Failed to fetch timeout status');
      }
    } catch (error) {
      console.error('Error fetching timeout status:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleManualUnblock = async () => {
    setUnblocking(true);
    try {
      const response = await fetch('/api/admin/consecutive-timeout-manual-unblock', {
        method: 'POST',
      });

      if (response.ok) {
        // Removed toast notification as requested by user
        // toast({
        //   title: "System Unblocked",
        //   description: "Analysis system has been manually unblocked successfully.",
        // });
        await fetchTimeoutStatus(); // Refresh the status
      } else {
        throw new Error('Failed to unblock system');
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to unblock analysis system. Please try again.",
        variant: "destructive",
      });
    } finally {
      setUnblocking(false);
    }
  };

  useEffect(() => {
    fetchTimeoutStatus();
    
    // Refresh status every 30 seconds
    const interval = setInterval(fetchTimeoutStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5" />
            Consecutive Timeout Monitor
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <RefreshCw className="w-6 h-6 animate-spin" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!state) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5" />
            Consecutive Timeout Monitor
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert>
            <AlertTriangle className="w-4 h-4" />
            <AlertDescription>
              Unable to load timeout monitoring status.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  const getStatusBadge = () => {
    if (state.isAutoBlocked) {
      return (
        <Badge variant="destructive" className="flex items-center gap-1">
          <XCircle className="w-3 h-3" />
          AUTO-BLOCKED
        </Badge>
      );
    } else if (state.consecutiveTimeouts >= state.threshold - 1) {
      return (
        <Badge variant="outline" className="border-orange-500 text-orange-700 flex items-center gap-1">
          <AlertTriangle className="w-3 h-3" />
          WARNING ({state.consecutiveTimeouts}/{state.threshold})
        </Badge>
      );
    } else {
      return (
        <Badge variant="outline" className="border-green-500 text-green-700 flex items-center gap-1">
          <CheckCircle className="w-3 h-3" />
          ACTIVE
        </Badge>
      );
    }
  };

  const formatAutoRecoveryTime = () => {
    if (!state.hoursUntilAutoRecovery) return null;
    
    const hours = Math.floor(state.hoursUntilAutoRecovery);
    const minutes = Math.floor((state.hoursUntilAutoRecovery - hours) * 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else {
      return `${minutes}m`;
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5" />
            Consecutive Timeout Monitor
          </div>
          {getStatusBadge()}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {state.isAutoBlocked && (
          <Alert variant="destructive">
            <AlertTriangle className="w-4 h-4" />
            <AlertDescription>
              Analysis system is auto-blocked due to {state.consecutiveTimeouts} consecutive timeouts.
              {state.hoursUntilAutoRecovery && (
                <> Auto-recovery in {formatAutoRecoveryTime()}.</>
              )}
            </AlertDescription>
          </Alert>
        )}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">Consecutive Timeouts</p>
            <p className="text-2xl font-bold text-on-surface">
              {state.consecutiveTimeouts}
              <span className="text-sm font-normal text-muted-foreground">
                /{state.threshold}
              </span>
            </p>
          </div>

          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">Last Timeout Analysis</p>
            <p className="text-2xl font-bold text-on-surface">
              {state.lastTimeoutAnalysisId ? `#${state.lastTimeoutAnalysisId}` : 'None'}
            </p>
          </div>

          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">Last Checked Analysis</p>
            <p className="text-2xl font-bold text-on-surface">
              {state.lastCheckedAnalysisId ? `#${state.lastCheckedAnalysisId}` : 'None'}
            </p>
          </div>

          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">Auto-Recovery</p>
            <p className="text-lg font-bold text-on-surface">
              {state.hoursUntilAutoRecovery ? (
                <span className="flex items-center gap-1 text-orange-600">
                  <Clock className="w-4 h-4" />
                  {formatAutoRecoveryTime()}
                </span>
              ) : (
                <span className="text-green-600">N/A</span>
              )}
            </p>
          </div>
        </div>

        {state.autoBlockTimestamp && (
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">Auto-Block Details</p>
            <div className="bg-surface-lowest p-3 rounded-lg text-sm">
              <p><strong>Blocked At:</strong> {new Date(state.autoBlockTimestamp).toLocaleString()}</p>
              <p><strong>Reason:</strong> {state.consecutiveTimeouts} consecutive analysis timeouts</p>
              <p><strong>Threshold:</strong> {state.threshold} timeouts</p>
            </div>
          </div>
        )}

        <div className="flex gap-3 pt-4 border-t">
          <Button
            onClick={fetchTimeoutStatus}
            variant="outline"
            size="sm"
            className="flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh Status
          </Button>

          {state.isAutoBlocked && (
            <Button
              onClick={handleManualUnblock}
              disabled={unblocking}
              size="sm"
              className="flex items-center gap-2"
            >
              {unblocking ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Shield className="w-4 h-4" />
              )}
              Manual Unblock
            </Button>
          )}
        </div>

        <div className="text-xs text-muted-foreground space-y-1">
          <p><strong>How it works:</strong></p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Monitors all analyses for consecutive timeout failures</li>
            <li>Auto-blocks analysis creation after {state.threshold} consecutive timeouts</li>
            <li>Auto-recovery occurs after 6 hours, or can be manually unblocked</li>
            <li>Successful analysis completion resets the timeout counter</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}