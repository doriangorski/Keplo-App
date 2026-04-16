import React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  Settings, 
  CheckCircle, 
  XCircle, 
  AlertTriangle,
  Database,
  Globe,
  Users,
  FileText
} from "lucide-react";

export default function SystemSettings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch current system settings
  const { data: systemSettings, isLoading } = useQuery({
    queryKey: ["/api/admin/system-settings"],
    refetchInterval: 10000, // Check every 10 seconds for real-time updates
  });

  // Mutation to update analysis system toggle
  const updateAnalysisSystemMutation = useMutation({
    mutationFn: async (enabled: boolean) => {
      const res = await apiRequest("PUT", "/api/admin/system-settings/analysis-system", { enabled });
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/system-settings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/system-settings/analysis-enabled"] });
      // Removed toast notification as requested by user
      // toast({
      //   title: "System Updated",
      //   description: data.message,
      // });
    },
    onError: (error: any) => {
      toast({
        title: "Update Failed",
        description: error.message || "Failed to update system settings",
        variant: "destructive",
      });
    },
  });

  const handleAnalysisSystemToggle = (enabled: boolean) => {
    updateAnalysisSystemMutation.mutate(enabled);
  };

  // Mutation to update brief system toggle
  const updateBriefSystemMutation = useMutation({
    mutationFn: async (enabled: boolean) => {
      const res = await apiRequest("PUT", "/api/admin/system-settings/brief-system", { enabled });
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/system-settings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/system-status/brief-enabled"] });
    },
    onError: (error: any) => {
      toast({
        title: "Update Failed",
        description: error.message || "Failed to update brief system settings",
        variant: "destructive",
      });
    },
  });

  const handleBriefSystemToggle = (enabled: boolean) => {
    updateBriefSystemMutation.mutate(enabled);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  const analysisSystemEnabled = systemSettings?.analysisSystemEnabled !== false;
  const briefSystemEnabled = systemSettings?.briefSystemEnabled !== false;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold keplo-text-primary mb-2">System Settings</h2>
        <p className="keplo-text-secondary">Control system-wide functionality and reliability</p>
      </div>

      {/* Analysis System Control */}
      <Card className="keplo-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 keplo-text-primary">
            <Settings className="w-5 h-5 text-keplo-accent" />
            Analysis System Control
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label className="keplo-text-primary font-medium">
                Enable Analysis Submissions
              </Label>
              <p className="text-sm keplo-text-secondary">
                Controls whether users can submit new product analyses. 
                Disable during N8N maintenance or technical issues.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Badge 
                variant={analysisSystemEnabled ? "default" : "destructive"}
                className={analysisSystemEnabled ? "keplo-status-active" : "keplo-status-error"}
              >
                {analysisSystemEnabled ? (
                  <>
                    <CheckCircle className="w-3 h-3 mr-1" />
                    Enabled
                  </>
                ) : (
                  <>
                    <XCircle className="w-3 h-3 mr-1" />
                    Disabled
                  </>
                )}
              </Badge>
              <Switch
                checked={analysisSystemEnabled}
                onCheckedChange={handleAnalysisSystemToggle}
                disabled={updateAnalysisSystemMutation.isPending}
              />
            </div>
          </div>

          {!analysisSystemEnabled && (
            <div className="p-3 bg-red-900/20 border border-red-500/30 rounded-lg">
              <div className="flex items-center gap-2 text-red-400">
                <AlertTriangle className="w-4 h-4" />
                <span className="font-medium">Analysis System Disabled</span>
              </div>
              <p className="text-sm text-red-300 mt-1">
                Users will see "System Disabled" and cannot submit new analyses. 
                Existing analyses will continue processing normally.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Brief Creation System Control */}
      <Card className="keplo-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 keplo-text-primary">
            <FileText className="w-5 h-5 text-purple-400" />
            Brief Creation System Control
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label className="keplo-text-primary font-medium">
                Enable Brief Creation
              </Label>
              <p className="text-sm keplo-text-secondary">
                Controls whether users can create new design briefs from analyses. 
                Disable during N8N maintenance or technical issues.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Badge 
                variant={briefSystemEnabled ? "default" : "destructive"}
                className={briefSystemEnabled ? "keplo-status-active" : "keplo-status-error"}
              >
                {briefSystemEnabled ? (
                  <>
                    <CheckCircle className="w-3 h-3 mr-1" />
                    Enabled
                  </>
                ) : (
                  <>
                    <XCircle className="w-3 h-3 mr-1" />
                    Disabled
                  </>
                )}
              </Badge>
              <Switch
                checked={briefSystemEnabled}
                onCheckedChange={handleBriefSystemToggle}
                disabled={updateBriefSystemMutation.isPending}
              />
            </div>
          </div>

          {!briefSystemEnabled && (
            <div className="p-3 bg-red-900/20 border border-red-500/30 rounded-lg">
              <div className="flex items-center gap-2 text-red-400">
                <AlertTriangle className="w-4 h-4" />
                <span className="font-medium">Brief Creation Disabled</span>
              </div>
              <p className="text-sm text-red-300 mt-1">
                Users will see "Apologies, will be back soon" and cannot create new design briefs. 
                Existing briefs remain accessible.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* System Status Overview */}
      <Card className="keplo-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 keplo-text-primary">
            <Database className="w-5 h-5 text-blue-400" />
            System Status Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center gap-3 p-3 bg-green-900/20 border border-green-500/30 rounded-lg">
              <CheckCircle className="w-5 h-5 text-green-400" />
              <div>
                <p className="font-medium keplo-text-primary">Database</p>
                <p className="text-sm keplo-text-secondary">Connected</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3 p-3 bg-green-900/20 border border-green-500/30 rounded-lg">
              <CheckCircle className="w-5 h-5 text-green-400" />
              <div>
                <p className="font-medium keplo-text-primary">API Services</p>
                <p className="text-sm keplo-text-secondary">Operational</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3 p-3 bg-blue-900/20 border border-blue-500/30 rounded-lg">
              <Globe className="w-5 h-5 text-blue-400" />
              <div>
                <p className="font-medium keplo-text-primary">N8N Webhooks</p>
                <p className="text-sm keplo-text-secondary">
                  {analysisSystemEnabled ? 'Accepting' : 'Blocked'}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Usage Impact */}
      <Card className="keplo-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 keplo-text-primary">
            <Users className="w-5 h-5 text-purple-400" />
            User Impact
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-2 h-2 rounded-full bg-keplo-accent mt-2" />
              <div>
                <p className="keplo-text-primary font-medium">When Analysis System is Disabled:</p>
                <ul className="text-sm keplo-text-secondary mt-1 space-y-1">
                  <li>• "Start Analysis" button shows "System Disabled"</li>
                  <li>• Users see friendly message about temporary unavailability</li>
                  <li>• Existing processing analyses continue normally</li>
                  <li>• No new N8N webhook requests are created</li>
                </ul>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}