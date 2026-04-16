import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Save, 
  RotateCcw, 
  Play, 
  Pause, 
  Settings,
  Clock,
  Zap,
  AlertTriangle,
  CheckCircle
} from 'lucide-react';

interface WorkflowNodeConfigProps {
  nodeId: string;
  isOpen: boolean;
  onClose: () => void;
  onSave: (config: any) => void;
}

const nodeConfigurations = {
  'analysis-trigger': {
    name: 'Analysis Complete Trigger',
    type: 'trigger',
    config: {
      enabled: true,
      retryCount: 3,
      retryDelay: 5000,
      webhookTimeout: 30000,
      conditions: ['status === "completed"', 'analysisData.length > 0']
    },
    monitoring: {
      successRate: 97.2,
      avgResponseTime: '0.8s',
      lastTriggered: '2 minutes ago',
      totalTriggers: 247
    }
  },
  'data-extraction': {
    name: 'Data Extraction Process',
    type: 'process',
    config: {
      enabled: true,
      batchSize: 10,
      maxRetries: 2,
      extractionFields: ['reviewAnalysis', 'priorityActions', 'demographics', 'productInfo'],
      validationRules: ['required fields present', 'data format validation']
    },
    monitoring: {
      successRate: 98.3,
      avgResponseTime: '1.2s',
      lastProcessed: '1 minute ago',
      totalProcessed: 239
    }
  },
  'ai-summary': {
    name: 'AI Summary Generation',
    type: 'ai',
    config: {
      enabled: true,
      model: 'gpt-4',
      maxTokens: 2000,
      temperature: 0.7,
      systemPrompt: 'Create a comprehensive design brief summary...',
      fallbackModel: 'gpt-3.5-turbo'
    },
    monitoring: {
      successRate: 95.7,
      avgResponseTime: '3.7s',
      lastGenerated: '30 seconds ago',
      totalGenerated: 235,
      tokenUsage: '1,847,392'
    }
  },
  'brief-creation': {
    name: 'Brief Creation Process',
    type: 'process',
    config: {
      enabled: true,
      autoAssignOwner: true,
      generateElements: ['hero_image', 'listing_images', 'aplus_modules'],
      notificationSettings: {
        email: true,
        dashboard: true,
        webhook: false
      }
    },
    monitoring: {
      successRate: 99.1,
      avgResponseTime: '0.8s',
      lastCreated: '45 seconds ago',
      totalCreated: 231
    }
  }
};

export default function WorkflowNodeConfig({ nodeId, isOpen, onClose, onSave }: WorkflowNodeConfigProps) {
  const nodeConfig = nodeConfigurations[nodeId as keyof typeof nodeConfigurations];
  const [config, setConfig] = useState(nodeConfig?.config || {});
  const [hasChanges, setHasChanges] = useState(false);

  if (!nodeConfig) return null;

  const handleConfigChange = (key: string, value: any) => {
    setConfig(prev => ({ ...prev, [key]: value }));
    setHasChanges(true);
  };

  const handleSave = () => {
    onSave({ nodeId, config });
    setHasChanges(false);
    onClose();
  };

  const handleReset = () => {
    setConfig(nodeConfig.config);
    setHasChanges(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto keplo-card" aria-describedby="workflow-config-description">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3 keplo-text-primary">
            <Settings className="w-5 h-5" />
            {nodeConfig.name} Configuration
            <Badge variant="outline">{nodeConfig.type}</Badge>
          </DialogTitle>
        </DialogHeader>
        <p id="workflow-config-description" className="sr-only">
          Configure workflow node settings including monitoring parameters, processing options, and system integration preferences.
        </p>

        <Tabs defaultValue="config" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="config">Configuration</TabsTrigger>
            <TabsTrigger value="monitoring">Monitoring</TabsTrigger>
            <TabsTrigger value="logs">Recent Logs</TabsTrigger>
          </TabsList>

          <TabsContent value="config" className="space-y-4">
            <Card className="keplo-card">
              <CardHeader>
                <CardTitle className="keplo-text-primary">Node Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="keplo-text-primary">Enable Node</Label>
                    <p className="text-sm keplo-text-secondary">
                      Controls whether this node processes incoming data
                    </p>
                  </div>
                  <Switch
                    checked={config.enabled}
                    onCheckedChange={(checked) => handleConfigChange('enabled', checked)}
                  />
                </div>

                {nodeConfig.type === 'trigger' && (
                  <>
                    <div className="space-y-2">
                      <Label className="keplo-text-primary">Retry Count</Label>
                      <Input
                        type="number"
                        value={config.retryCount || 0}
                        onChange={(e) => handleConfigChange('retryCount', parseInt(e.target.value))}
                        className="keplo-input"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="keplo-text-primary">Webhook Timeout (ms)</Label>
                      <Input
                        type="number"
                        value={config.webhookTimeout || 0}
                        onChange={(e) => handleConfigChange('webhookTimeout', parseInt(e.target.value))}
                        className="keplo-input"
                      />
                    </div>
                  </>
                )}

                {nodeConfig.type === 'ai' && (
                  <>
                    <div className="space-y-2">
                      <Label className="keplo-text-primary">AI Model</Label>
                      <Input
                        value={config.model || ''}
                        onChange={(e) => handleConfigChange('model', e.target.value)}
                        className="keplo-input"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="keplo-text-primary">Max Tokens</Label>
                      <Input
                        type="number"
                        value={config.maxTokens || 0}
                        onChange={(e) => handleConfigChange('maxTokens', parseInt(e.target.value))}
                        className="keplo-input"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="keplo-text-primary">Temperature</Label>
                      <Input
                        type="number"
                        step="0.1"
                        min="0"
                        max="2"
                        value={config.temperature || 0}
                        onChange={(e) => handleConfigChange('temperature', parseFloat(e.target.value))}
                        className="keplo-input"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="keplo-text-primary">System Prompt</Label>
                      <Textarea
                        value={config.systemPrompt || ''}
                        onChange={(e) => handleConfigChange('systemPrompt', e.target.value)}
                        className="keplo-input min-h-[100px]"
                        placeholder="Enter system prompt for AI model..."
                      />
                    </div>
                  </>
                )}

                {nodeConfig.type === 'process' && config.extractionFields && (
                  <div className="space-y-2">
                    <Label className="keplo-text-primary">Extraction Fields</Label>
                    <div className="flex flex-wrap gap-2">
                      {config.extractionFields.map((field: string, index: number) => (
                        <Badge key={index} variant="outline">
                          {field}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="monitoring" className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="keplo-card">
                <CardContent className="p-4 text-center">
                  <div className="text-2xl font-bold text-green-400">
                    {nodeConfig.monitoring.successRate}%
                  </div>
                  <div className="text-sm keplo-text-secondary">Success Rate</div>
                </CardContent>
              </Card>
              <Card className="keplo-card">
                <CardContent className="p-4 text-center">
                  <div className="text-2xl font-bold text-blue-400">
                    {nodeConfig.monitoring.avgResponseTime}
                  </div>
                  <div className="text-sm keplo-text-secondary">Avg Response</div>
                </CardContent>
              </Card>
              <Card className="keplo-card">
                <CardContent className="p-4 text-center">
                  <div className="text-2xl font-bold keplo-text-primary">
                    {nodeConfig.monitoring.totalProcessed || nodeConfig.monitoring.totalTriggers || nodeConfig.monitoring.totalGenerated || nodeConfig.monitoring.totalCreated}
                  </div>
                  <div className="text-sm keplo-text-secondary">Total Processed</div>
                </CardContent>
              </Card>
              <Card className="keplo-card">
                <CardContent className="p-4 text-center">
                  <div className="text-2xl font-bold text-keplo-accent">
                    {nodeConfig.monitoring.lastProcessed || nodeConfig.monitoring.lastTriggered || nodeConfig.monitoring.lastGenerated || nodeConfig.monitoring.lastCreated}
                  </div>
                  <div className="text-sm keplo-text-secondary">Last Activity</div>
                </CardContent>
              </Card>
            </div>

            {nodeConfig.type === 'ai' && nodeConfig.monitoring.tokenUsage && (
              <Card className="keplo-card">
                <CardHeader>
                  <CardTitle className="keplo-text-primary">Token Usage</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-purple-400">
                    {nodeConfig.monitoring.tokenUsage}
                  </div>
                  <p className="text-sm keplo-text-secondary">Total tokens consumed</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="logs" className="space-y-4">
            <Card className="keplo-card">
              <CardHeader>
                <CardTitle className="keplo-text-primary">Recent Activity</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center gap-3 p-3 bg-keplo-bg-secondary rounded">
                    <CheckCircle className="w-4 h-4 text-green-400" />
                    <div className="flex-1">
                      <div className="text-sm keplo-text-primary">Processing completed successfully</div>
                      <div className="text-xs keplo-text-secondary">2 minutes ago</div>
                    </div>
                    <Badge variant="outline">SUCCESS</Badge>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-keplo-bg-secondary rounded">
                    <Clock className="w-4 h-4 text-blue-400" />
                    <div className="flex-1">
                      <div className="text-sm keplo-text-primary">Started processing analysis ID 201</div>
                      <div className="text-xs keplo-text-secondary">3 minutes ago</div>
                    </div>
                    <Badge variant="outline">PROCESSING</Badge>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-keplo-bg-secondary rounded">
                    <Zap className="w-4 h-4 text-keplo-accent" />
                    <div className="flex-1">
                      <div className="text-sm keplo-text-primary">Configuration updated</div>
                      <div className="text-xs keplo-text-secondary">15 minutes ago</div>
                    </div>
                    <Badge variant="outline">CONFIG</Badge>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-keplo-bg-secondary rounded">
                    <AlertTriangle className="w-4 h-4 text-orange-400" />
                    <div className="flex-1">
                      <div className="text-sm keplo-text-primary">Retry attempt 2/3 for analysis ID 199</div>
                      <div className="text-xs keplo-text-secondary">18 minutes ago</div>
                    </div>
                    <Badge variant="outline">RETRY</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <div className="flex items-center justify-between pt-4 border-t border-keplo-muted">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={handleReset}
              disabled={!hasChanges}
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              Reset
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={!hasChanges}
              variant="accent"
            >
              <Save className="w-4 h-4 mr-2" />
              Save Changes
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}