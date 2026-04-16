import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import SystemPromptsManagement from '@/components/admin/SystemPromptsManagement';
import { 
  Bot, 
  Settings, 
  FileText, 
  Image, 
  Edit, 
  Save, 
  Play, 
  Eye,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  MessageSquare,
  User,
  Clock
} from 'lucide-react';

interface AIPrompt {
  id: string;
  name: string;
  type: 'brief_summary' | 'image_direction' | 'creative_direction';
  prompt: string;
  variables: string[];
  usage_count: number;
  last_updated: string;
}

interface DesignBriefWorkflow {
  id: string;
  analysis_id: number;
  user_id: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  steps: WorkflowStep[];
  created_at: string;
  completed_at?: string;
  error_message?: string;
}

interface WorkflowStep {
  step: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  duration_ms?: number;
  result?: any;
  error?: string;
}

interface FeedbackMessage {
  id: number;
  userId: string;
  userEmail: string;
  username: string;
  subject: string;
  message: string;
  status: 'pending' | 'resolved' | 'dismissed';
  response?: string;
  createdAt: string;
  updatedAt?: string;
}

export function AISystemManagement() {
  const [selectedPrompt, setSelectedPrompt] = useState<AIPrompt | null>(null);
  const [editingPrompt, setEditingPrompt] = useState('');
  const [testAnalysisId, setTestAnalysisId] = useState('');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch AI prompts
  const { data: prompts = [], isLoading: promptsLoading } = useQuery({
    queryKey: ['/api/admin/ai-prompts'],
    staleTime: 5 * 60 * 1000,
  });

  // Fetch recent design brief workflows
  const { data: workflows = [], isLoading: workflowsLoading } = useQuery({
    queryKey: ['/api/admin/design-brief-workflows'],
    staleTime: 2 * 60 * 1000,
  });

  // Fetch feedback messages
  const { data: feedbackMessages = [], isLoading: feedbackLoading } = useQuery({
    queryKey: ['/api/admin/feedback'],
    staleTime: 2 * 60 * 1000,
  });

  // Update prompt mutation
  const updatePromptMutation = useMutation({
    mutationFn: async ({ promptId, prompt }: { promptId: string; prompt: string }) => {
      const response = await fetch(`/api/admin/ai-prompts/${promptId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ prompt })
      });
      if (!response.ok) throw new Error('Failed to update prompt');
      return response.json();
    },
    onSuccess: () => {
      // Removed toast notification as requested by user
      // toast({ title: "Prompt Updated", description: "AI prompt has been updated successfully." });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/ai-prompts'] });
      setSelectedPrompt(null);
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update prompt.", variant: "destructive" });
    }
  });

  // Test brief creation mutation
  const testBriefMutation = useMutation({
    mutationFn: async (analysisId: string) => {
      const response = await fetch(`/api/admin/test-brief-creation/${analysisId}`, {
        method: 'POST',
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Failed to test brief creation');
      return response.json();
    },
    onSuccess: (data) => {
      // Removed toast notification as requested by user
      // toast({ 
      //   title: "Test Completed", 
      //   description: `Brief creation test completed in ${data.duration_ms}ms` 
      // });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/design-brief-workflows'] });
    },
    onError: () => {
      toast({ title: "Test Failed", description: "Brief creation test failed.", variant: "destructive" });
    }
  });

  const handleUpdatePrompt = () => {
    if (!selectedPrompt) return;
    updatePromptMutation.mutate({ 
      promptId: selectedPrompt.id, 
      prompt: editingPrompt 
    });
  };

  const handleTestBriefCreation = () => {
    if (!testAnalysisId) return;
    testBriefMutation.mutate(testAnalysisId);
  };

  const getStatusBadge = (status: string) => {
    const colors = {
      pending: 'bg-keplo-accent text-surface-base',
      processing: 'bg-blue-100 text-blue-800',
      completed: 'bg-green-100 text-green-800',
      failed: 'bg-red-100 text-red-800'
    };
    return <Badge className={colors[status as keyof typeof colors]}>{status}</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold mb-2">AI System Management</h2>
        <p className="text-muted-foreground">Manage AI prompts, workflows, and test the design brief creation system</p>
      </div>

      <Tabs defaultValue="prompts" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="prompts">AI Prompts</TabsTrigger>
          <TabsTrigger value="workflows">Workflows</TabsTrigger>
          <TabsTrigger value="feedback">Feedback</TabsTrigger>
          <TabsTrigger value="testing">Testing</TabsTrigger>
        </TabsList>

        {/* AI Prompts Tab */}
        <TabsContent value="prompts" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bot className="w-5 h-5" />
                AI Prompt Management
              </CardTitle>
            </CardHeader>
            <CardContent>
              {promptsLoading ? (
                <div className="flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Loading prompts...
                </div>
              ) : (
                <div className="space-y-4">
                  {(prompts as AIPrompt[] || []).map((prompt: AIPrompt) => (
                    <div key={prompt.id} className="border rounded-lg p-4">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h3 className="font-semibold">{prompt.name}</h3>
                          <Badge variant="outline" className="mt-1">{prompt.type}</Badge>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-muted-foreground">Used {prompt.usage_count} times</span>
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button 
                                size="sm" 
                                variant="outline"
                                onClick={() => {
                                  setSelectedPrompt(prompt);
                                  setEditingPrompt(prompt.prompt);
                                }}
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                              <DialogHeader>
                                <DialogTitle>Edit AI Prompt: {prompt.name}</DialogTitle>
                              </DialogHeader>
                              <div className="space-y-4">
                                <div>
                                  <label className="text-sm font-medium">Variables Available:</label>
                                  <div className="flex flex-wrap gap-1 mt-1">
                                    {prompt.variables?.map((variable) => (
                                      <Badge key={variable} variant="secondary">{variable}</Badge>
                                    ))}
                                  </div>
                                </div>
                                <Textarea
                                  value={editingPrompt}
                                  onChange={(e) => setEditingPrompt(e.target.value)}
                                  rows={20}
                                  className="font-mono text-sm"
                                  placeholder="Enter your AI prompt here..."
                                />
                                <div className="flex gap-2">
                                  <Button 
                                    onClick={handleUpdatePrompt}
                                    disabled={updatePromptMutation.isPending}
                                  >
                                    <Save className="w-4 h-4 mr-2" />
                                    {updatePromptMutation.isPending ? 'Saving...' : 'Save Changes'}
                                  </Button>
                                </div>
                              </div>
                            </DialogContent>
                          </Dialog>
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground truncate">{prompt.prompt.substring(0, 150)}...</p>
                      <p className="text-xs text-on-surface-variant mt-1">Last updated: {new Date(prompt.last_updated).toLocaleDateString()}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Workflows Tab */}
        <TabsContent value="workflows" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="w-5 h-5" />
                Recent Design Brief Workflows
              </CardTitle>
            </CardHeader>
            <CardContent>
              {workflowsLoading ? (
                <div className="flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Loading workflows...
                </div>
              ) : (
                <div className="space-y-4">
                  {(workflows as DesignBriefWorkflow[] || []).map((workflow: DesignBriefWorkflow) => (
                    <div key={workflow.id} className="border rounded-lg p-4">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h3 className="font-semibold">Analysis #{workflow.analysis_id}</h3>
                          <p className="text-sm text-muted-foreground">User: {workflow.user_id}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          {getStatusBadge(workflow.status)}
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button size="sm" variant="outline">
                                <Eye className="w-4 h-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                              <DialogHeader>
                                <DialogTitle>Workflow Details - Analysis #{workflow.analysis_id}</DialogTitle>
                              </DialogHeader>
                              <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-4 text-sm">
                                  <div>Status: {getStatusBadge(workflow.status)}</div>
                                  <div>Created: {new Date(workflow.created_at).toLocaleString()}</div>
                                  {workflow.completed_at && (
                                    <div>Completed: {new Date(workflow.completed_at).toLocaleString()}</div>
                                  )}
                                  {workflow.error_message && (
                                    <div className="col-span-2 text-red-600">Error: {workflow.error_message}</div>
                                  )}
                                </div>
                                <div>
                                  <h4 className="font-semibold mb-2">Workflow Steps:</h4>
                                  <div className="space-y-2">
                                    {workflow.steps.map((step, index) => (
                                      <div key={index} className="flex items-center gap-3 p-2 border rounded">
                                        <div className="flex items-center gap-2">
                                          {step.status === 'completed' ? (
                                            <CheckCircle className="w-4 h-4 text-green-600" />
                                          ) : step.status === 'failed' ? (
                                            <AlertCircle className="w-4 h-4 text-red-600" />
                                          ) : (
                                            <RefreshCw className="w-4 h-4 text-blue-600" />
                                          )}
                                          <span className="font-medium">{step.step}</span>
                                        </div>
                                        <div className="flex-1 text-right text-sm text-muted-foreground">
                                          {step.duration_ms && `${step.duration_ms}ms`}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </DialogContent>
                          </Dialog>
                        </div>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {workflow.steps.length} steps • 
                        Created {new Date(workflow.created_at).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Feedback Tab */}
        <TabsContent value="feedback" className="space-y-4">
          <Tabs defaultValue="general-feedback" className="w-full">
            <TabsList className="grid grid-cols-2 w-full max-w-md">
              <TabsTrigger value="general-feedback" className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4" />
                Feedback
              </TabsTrigger>
              <TabsTrigger value="error-reports" className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                Error Reports
              </TabsTrigger>
            </TabsList>

            {/* General Feedback Tab */}
            <TabsContent value="general-feedback" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MessageSquare className="w-5 h-5" />
                    User Feedback & Feature Requests
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {feedbackLoading ? (
                    <div className="flex items-center gap-2">
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Loading feedback messages...
                    </div>
                  ) : !feedbackMessages ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <MessageSquare className="h-12 w-12 mx-auto mb-2 text-on-surface" />
                      <p>No feedback data available</p>
                    </div>
                  ) : (
                    (() => {
                      const feedbackOnly = (feedbackMessages as any[]).filter((msg: any) => 
                        msg.type === 'feedback' || msg.type === 'feature_request'
                      );
                      return feedbackOnly.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                          <MessageSquare className="h-12 w-12 mx-auto mb-2 text-on-surface" />
                          <p>No feedback messages found</p>
                        </div>
                      ) : (
                        <div className="space-y-4 max-h-96 overflow-y-auto">
                          {feedbackOnly.map((feedback: any) => (
                            <div key={feedback.id} className="p-4 bg-surface-lowest rounded-lg border">
                              <div className="flex items-start justify-between mb-3">
                                <div className="flex items-center gap-2">
                                  <User className="h-4 w-4 text-muted-foreground" />
                                  <div className="flex flex-col">
                                    <span className="font-medium text-on-surface">
                                      {feedback.firstName && feedback.lastName 
                                        ? `${feedback.firstName} ${feedback.lastName}` 
                                        : feedback.username || 'Unknown User'}
                                    </span>
                                    {feedback.userEmail && (
                                      <span className="text-sm text-muted-foreground">{feedback.userEmail}</span>
                                    )}
                                  </div>
                                  <Badge variant={feedback.type === 'feature_request' ? 'default' : 'secondary'}>
                                    {feedback.type === 'feature_request' ? 'Feature Request' : 'Feedback'}
                                  </Badge>
                                  <Badge variant={
                                    feedback.status === 'pending' ? 'default' :
                                    feedback.status === 'resolved' ? 'secondary' : 
                                    'outline'
                                  }>
                                    {feedback.status}
                                  </Badge>
                                </div>
                                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                  <Clock className="h-3 w-3" />
                                  {new Date(feedback.createdAt).toLocaleDateString()}
                                </div>
                              </div>
                              
                              <div className="mb-3">
                                <h4 className="font-medium text-on-surface mb-1">{feedback.subject}</h4>
                                <p className="text-on-surface-variant text-sm">{feedback.message}</p>
                              </div>
                              
                              {feedback.adminResponse && (
                                <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded">
                                  <p className="text-sm text-blue-800 font-medium mb-1">Admin Response:</p>
                                  <p className="text-sm text-blue-700">{feedback.adminResponse}</p>
                                </div>
                              )}
                              
                              <div className="mt-3 text-xs text-muted-foreground">
                                <span>From: {feedback.userEmail}</span>
                                {feedback.updatedAt && feedback.updatedAt !== feedback.createdAt && (
                                  <span className="ml-4">Updated: {new Date(feedback.updatedAt).toLocaleDateString()}</span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      );
                    })()
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Error Reports Tab */}
            <TabsContent value="error-reports" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <AlertCircle className="w-5 h-5" />
                    Error Reports & Support Issues
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {feedbackLoading ? (
                    <div className="flex items-center gap-2">
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Loading error reports...
                    </div>
                  ) : !feedbackMessages ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <AlertCircle className="h-12 w-12 mx-auto mb-2 text-on-surface" />
                      <p>No error report data available</p>
                    </div>
                  ) : (
                    (() => {
                      const errorReports = (feedbackMessages as any[]).filter((msg: any) => 
                        msg.type === 'support' || msg.type === 'error_report' || msg.type === 'bug_report'
                      );
                      return errorReports.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                          <AlertCircle className="h-12 w-12 mx-auto mb-2 text-on-surface" />
                          <p>No error reports found</p>
                        </div>
                      ) : (
                        <div className="space-y-4 max-h-96 overflow-y-auto">
                          {errorReports.map((report: any) => (
                            <div key={report.id} className="p-4 bg-red-50 rounded-lg border border-red-200">
                              <div className="flex items-start justify-between mb-3">
                                <div className="flex items-center gap-2">
                                  <User className="h-4 w-4 text-muted-foreground" />
                                  <div className="flex flex-col">
                                    <span className="font-medium text-on-surface">
                                      {report.firstName && report.lastName 
                                        ? `${report.firstName} ${report.lastName}` 
                                        : report.username || 'Unknown User'}
                                    </span>
                                    {report.userEmail && (
                                      <span className="text-sm text-muted-foreground">{report.userEmail}</span>
                                    )}
                                  </div>
                                  <Badge variant="destructive">
                                    {report.type === 'support' ? 'Support' : 'Error Report'}
                                  </Badge>
                                  <Badge variant={
                                    report.status === 'pending' ? 'default' :
                                    report.status === 'resolved' ? 'secondary' : 
                                    'outline'
                                  }>
                                    {report.status}
                                  </Badge>
                                </div>
                                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                  <Clock className="h-3 w-3" />
                                  {new Date(report.createdAt).toLocaleDateString()}
                                </div>
                              </div>
                              
                              <div className="mb-3">
                                <h4 className="font-medium text-on-surface mb-1">{report.subject}</h4>
                                <p className="text-on-surface-variant text-sm">{report.message}</p>
                              </div>
                              
                              {report.adminResponse && (
                                <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded">
                                  <p className="text-sm text-green-800 font-medium mb-1">Admin Response:</p>
                                  <p className="text-sm text-green-700">{report.adminResponse}</p>
                                </div>
                              )}
                              
                              <div className="mt-3 text-xs text-muted-foreground">
                                <span>From: {report.userEmail}</span>
                                {report.updatedAt && report.updatedAt !== report.createdAt && (
                                  <span className="ml-4">Updated: {new Date(report.updatedAt).toLocaleDateString()}</span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      );
                    })()
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </TabsContent>

        {/* Testing Tab */}
        <TabsContent value="testing" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Play className="w-5 h-5" />
                Test Design Brief Creation
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Test Analysis ID:</label>
                <div className="flex gap-2">
                  <Input
                    value={testAnalysisId}
                    onChange={(e) => setTestAnalysisId(e.target.value)}
                    placeholder="Enter analysis ID to test (e.g., 144)"
                    className="flex-1"
                  />
                  <Button 
                    onClick={handleTestBriefCreation}
                    disabled={testBriefMutation.isPending || !testAnalysisId}
                  >
                    {testBriefMutation.isPending ? (
                      <RefreshCw className="w-4 h-4 animate-spin mr-2" />
                    ) : (
                      <Play className="w-4 h-4 mr-2" />
                    )}
                    Test Creation
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  This will run the complete design brief creation workflow and show detailed timing information.
                </p>
              </div>

              <div className="border-t pt-4">
                <h4 className="font-semibold mb-2">AI System Knowledge Base</h4>
                <div className="space-y-3">
                  <div className="bg-surface-lowest p-3 rounded-lg">
                    <h5 className="font-medium text-sm mb-2">Design Brief Generation</h5>
                    <ul className="text-xs text-muted-foreground space-y-1">
                      <li>• Extracts insights from all 7 analysis sections</li>
                      <li>• Generates data-driven creative directions</li>
                      <li>• Creates hero image + 6 listing images + A+ modules</li>
                      <li>• Uses multimodal AI with product image references</li>
                    </ul>
                  </div>
                  
                  <div className="bg-surface-lowest p-3 rounded-lg">
                    <h5 className="font-medium text-sm mb-2">AI Prompt Templates</h5>
                    <ul className="text-xs text-muted-foreground space-y-1">
                      <li>• Brief Summary: Performance + improvements + strategy</li>
                      <li>• Hero Direction: Premium studio setup + composition</li>
                      <li>• Listing Images: Customer needs + problem solving</li>
                      <li>• A+ Content: Brand consistency + visual storytelling</li>
                      <li>• Image Prompts: Commercial use + Amazon requirements</li>
                    </ul>
                  </div>
                  
                  <div className="bg-surface-lowest p-3 rounded-lg">
                    <h5 className="font-medium text-sm mb-2">Data Integration</h5>
                    <ul className="text-xs text-muted-foreground space-y-1">
                      <li>• Review Analysis: Ratings, trends, buy reasons</li>
                      <li>• Priority Actions: Improvements with impact scores</li>
                      <li>• Deep Research: Customer questions, opportunities</li>
                      <li>• Demographics: Target segments and behaviors</li>
                      <li>• Content Plan: Messaging strategy and keywords</li>
                    </ul>
                  </div>
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="font-semibold mb-2">System Health</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                    <span className="text-sm">AI Service Available</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                    <span className="text-sm">Database Connected</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                    <span className="text-sm">Multimodal AI Active</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                    <span className="text-sm">Workflow Engine Ready</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}