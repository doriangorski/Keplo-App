import React, { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import WorkflowNodeConfig from './workflow-node-config';
import { 
  Play, 
  Pause, 
  Settings, 
  Eye, 
  Edit3,
  ArrowRight,
  ArrowDown,
  CheckCircle,
  AlertCircle,
  Clock,
  Zap,
  Brain,
  Image,
  FileText,
  Users,
  BarChart3,
  Workflow,
  RefreshCw,
  Activity,
  TrendingUp
} from 'lucide-react';

interface WorkflowNode {
  id: string;
  type: 'trigger' | 'process' | 'ai' | 'output';
  title: string;
  description: string;
  status: 'active' | 'idle' | 'processing' | 'error';
  icon: React.ReactNode;
  position: { x: number; y: number };
  connections: string[];
  metrics?: {
    processed: number;
    success: number;
    avgTime: string;
  };
}

const workflowNodes: WorkflowNode[] = [
  {
    id: 'analysis-trigger',
    type: 'trigger',
    title: 'Analysis Complete',
    description: 'Triggers when product analysis finishes',
    status: 'active',
    icon: <CheckCircle className="w-5 h-5" />,
    position: { x: 50, y: 100 },
    connections: ['data-extraction'],
    metrics: { processed: 247, success: 239, avgTime: '0.5s' }
  },
  {
    id: 'data-extraction',
    type: 'process',
    title: 'Data Extraction',
    description: 'Extracts key insights from analysis',
    status: 'active',
    icon: <BarChart3 className="w-5 h-5" />,
    position: { x: 300, y: 100 },
    connections: ['ai-summary'],
    metrics: { processed: 239, success: 235, avgTime: '1.2s' }
  },
  {
    id: 'ai-summary',
    type: 'ai',
    title: 'AI Summary Generation',
    description: 'Creates brief summary using OpenAI',
    status: 'processing',
    icon: <Brain className="w-5 h-5" />,
    position: { x: 550, y: 100 },
    connections: ['brief-creation'],
    metrics: { processed: 235, success: 231, avgTime: '3.7s' }
  },
  {
    id: 'brief-creation',
    type: 'process',
    title: 'Brief Creation',
    description: 'Creates design brief record',
    status: 'active',
    icon: <FileText className="w-5 h-5" />,
    position: { x: 800, y: 100 },
    connections: ['element-generation'],
    metrics: { processed: 231, success: 230, avgTime: '0.8s' }
  },
  {
    id: 'element-generation',
    type: 'process',
    title: 'Element Generation',
    description: 'Generates hero images and A+ modules',
    status: 'active',
    icon: <Image className="w-5 h-5" />,
    position: { x: 300, y: 300 },
    connections: ['ai-directions'],
    metrics: { processed: 230, success: 228, avgTime: '2.1s' }
  },
  {
    id: 'ai-directions',
    type: 'ai',
    title: 'Creative Directions',
    description: 'Generates creative guidance for each element',
    status: 'active',
    icon: <Edit3 className="w-5 h-5" />,
    position: { x: 550, y: 300 },
    connections: ['brief-completion'],
    metrics: { processed: 228, success: 225, avgTime: '4.2s' }
  },
  {
    id: 'brief-completion',
    type: 'output',
    title: 'Brief Completion',
    description: 'Finalizes and notifies stakeholders',
    status: 'active',
    icon: <CheckCircle className="w-5 h-5" />,
    position: { x: 800, y: 300 },
    connections: [],
    metrics: { processed: 225, success: 224, avgTime: '1.0s' }
  }
];

const getNodeTypeColor = (type: string) => {
  switch (type) {
    case 'trigger': return 'bg-blue-500/20 border-blue-500';
    case 'process': return 'bg-green-500/20 border-green-500';
    case 'ai': return 'bg-purple-500/20 border-purple-500';
    case 'output': return 'bg-orange-500/20 border-orange-500';
    default: return 'bg-surface-high/20 border-surface-bright';
  }
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'active': return 'text-green-400';
    case 'processing': return 'text-keplo-accent';
    case 'error': return 'text-red-400';
    default: return 'text-on-surface-variant';
  }
};

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'active': return <CheckCircle className="w-3 h-3" />;
    case 'processing': return <RefreshCw className="w-3 h-3 animate-spin" />;
    case 'error': return <AlertCircle className="w-3 h-3" />;
    default: return <Clock className="w-3 h-3" />;
  }
};

export default function VisualWorkflowPanel() {
  const [selectedNode, setSelectedNode] = useState<WorkflowNode | null>(null);
  const [workflowStatus, setWorkflowStatus] = useState<'running' | 'paused'>('running');
  const [configDialogOpen, setConfigDialogOpen] = useState(false);
  const [configNodeId, setConfigNodeId] = useState<string>('');
  const canvasRef = useRef<HTMLDivElement>(null);

  const handleNodeConfig = (nodeId: string) => {
    setConfigNodeId(nodeId);
    setConfigDialogOpen(true);
  };

  const handleConfigSave = (config: any) => {
    console.log('Saving config for node:', config.nodeId, config.config);
    // Here you would typically make an API call to save the configuration
  };

  const renderConnection = (from: WorkflowNode, toId: string) => {
    const toNode = workflowNodes.find(n => n.id === toId);
    if (!toNode) return null;

    const fromX = from.position.x + 120;
    const fromY = from.position.y + 50;
    const toX = toNode.position.x;
    const toY = toNode.position.y + 50;

    // Create curved path for connections
    const midX = (fromX + toX) / 2;
    const path = `M ${fromX} ${fromY} C ${midX} ${fromY}, ${midX} ${toY}, ${toX} ${toY}`;

    return (
      <path
        key={`${from.id}-${toId}`}
        d={path}
        stroke="rgb(148 163 184)"
        strokeWidth="2"
        fill="none"
        className="opacity-60"
        markerEnd="url(#arrowhead)"
      />
    );
  };

  const totalProcessed = workflowNodes.reduce((sum, node) => sum + (node.metrics?.processed || 0), 0);
  const totalSuccess = workflowNodes.reduce((sum, node) => sum + (node.metrics?.success || 0), 0);
  const successRate = totalProcessed > 0 ? ((totalSuccess / totalProcessed) * 100).toFixed(1) : '0';

  return (
    <div className="space-y-6">
      {/* Workflow Controls */}
      <Card className="keplo-card">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Workflow className="w-6 h-6 text-keplo-accent" />
              <div>
                <CardTitle className="keplo-text-primary">AI Brief Creation Workflow</CardTitle>
                <p className="text-sm keplo-text-secondary mt-1">
                  Visual workflow management for design brief automation
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={workflowStatus === 'running' ? 'default' : 'secondary'}>
                {workflowStatus === 'running' ? (
                  <>
                    <Play className="w-3 h-3 mr-1" />
                    Running
                  </>
                ) : (
                  <>
                    <Pause className="w-3 h-3 mr-1" />
                    Paused
                  </>
                )}
              </Badge>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setWorkflowStatus(workflowStatus === 'running' ? 'paused' : 'running')}
                variant="blue"
              >
                {workflowStatus === 'running' ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-4 gap-4 mb-6">
            <div className="text-center">
              <div className="text-2xl font-bold keplo-text-primary">{totalProcessed}</div>
              <div className="text-sm keplo-text-secondary">Total Processed</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-400">{totalSuccess}</div>
              <div className="text-sm keplo-text-secondary">Successful</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-keplo-accent">{successRate}%</div>
              <div className="text-sm keplo-text-secondary">Success Rate</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-400">~8.5s</div>
              <div className="text-sm keplo-text-secondary">Avg Time</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="workflow" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="workflow">Workflow Canvas</TabsTrigger>
          <TabsTrigger value="nodes">Node Details</TabsTrigger>
          <TabsTrigger value="metrics">Performance</TabsTrigger>
          <TabsTrigger value="monitor">Live Monitor</TabsTrigger>
        </TabsList>

        <TabsContent value="workflow" className="space-y-4">
          <Card className="keplo-card">
            <CardContent className="p-6">
              <div 
                ref={canvasRef}
                className="relative bg-keplo-bg-primary border border-keplo-muted rounded-lg p-6 overflow-auto"
                style={{ height: '600px', minWidth: '1200px' }}
              >
                {/* SVG for connections */}
                <svg 
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  style={{ zIndex: 1 }}
                >
                  <defs>
                    <marker
                      id="arrowhead"
                      markerWidth="10"
                      markerHeight="7"
                      refX="9"
                      refY="3.5"
                      orient="auto"
                    >
                      <polygon
                        points="0 0, 10 3.5, 0 7"
                        fill="rgb(148 163 184)"
                        className="opacity-60"
                      />
                    </marker>
                  </defs>
                  {workflowNodes.map(node =>
                    node.connections.map(connectionId =>
                      renderConnection(node, connectionId)
                    )
                  )}
                </svg>

                {/* Workflow nodes */}
                {workflowNodes.map((node) => (
                  <div
                    key={node.id}
                    className={`absolute cursor-pointer transition-all duration-200 hover:scale-105 ${
                      selectedNode?.id === node.id ? 'ring-2 ring-keplo-accent' : ''
                    }`}
                    style={{ 
                      left: node.position.x, 
                      top: node.position.y,
                      zIndex: 2
                    }}
                    onClick={() => setSelectedNode(node)}
                  >
                    <Card className={`w-48 h-24 ${getNodeTypeColor(node.type)} backdrop-blur-sm`}>
                      <CardContent className="p-3">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center gap-2">
                            {node.icon}
                            <Badge variant="outline" className="text-xs">
                              {node.type}
                            </Badge>
                          </div>
                          <div className={`flex items-center gap-1 ${getStatusColor(node.status)}`}>
                            {getStatusIcon(node.status)}
                          </div>
                        </div>
                        <div>
                          <h4 className="font-medium text-sm keplo-text-primary truncate">
                            {node.title}
                          </h4>
                          <p className="text-xs keplo-text-secondary truncate">
                            {node.description}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                ))}

                {/* Legend */}
                <div className="absolute bottom-4 left-4 bg-keplo-bg-secondary border border-keplo-muted rounded-lg p-3">
                  <h4 className="font-medium keplo-text-primary mb-2">Node Types</h4>
                  <div className="space-y-1 text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded border border-blue-500 bg-blue-500/20"></div>
                      <span>Trigger</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded border border-green-500 bg-green-500/20"></div>
                      <span>Process</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded border border-purple-500 bg-purple-500/20"></div>
                      <span>AI Engine</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded border border-orange-500 bg-orange-500/20"></div>
                      <span>Output</span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="nodes" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {workflowNodes.map((node) => (
              <Card key={node.id} className="keplo-card">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {node.icon}
                      <div>
                        <CardTitle className="text-lg keplo-text-primary">{node.title}</CardTitle>
                        <Badge variant="outline" className="mt-1">
                          {node.type}
                        </Badge>
                      </div>
                    </div>
                    <div className={`flex items-center gap-2 ${getStatusColor(node.status)}`}>
                      {getStatusIcon(node.status)}
                      <span className="text-sm font-medium">{node.status}</span>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="keplo-text-secondary">{node.description}</p>
                  
                  {node.metrics && (
                    <div className="grid grid-cols-3 gap-3">
                      <div className="text-center p-2 bg-keplo-bg-secondary rounded">
                        <div className="text-lg font-bold keplo-text-primary">{node.metrics.processed}</div>
                        <div className="text-xs keplo-text-secondary">Processed</div>
                      </div>
                      <div className="text-center p-2 bg-keplo-bg-secondary rounded">
                        <div className="text-lg font-bold text-green-400">{node.metrics.success}</div>
                        <div className="text-xs keplo-text-secondary">Success</div>
                      </div>
                      <div className="text-center p-2 bg-keplo-bg-secondary rounded">
                        <div className="text-lg font-bold text-blue-400">{node.metrics.avgTime}</div>
                        <div className="text-xs keplo-text-secondary">Avg Time</div>
                      </div>
                    </div>
                  )}

                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => handleNodeConfig(node.id)}
                    >
                      <Settings className="w-4 h-4 mr-2" />
                      Configure
                    </Button>
                    <Button variant="outline" size="sm">
                      <Eye className="w-4 h-4 mr-2" />
                      View Logs
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="metrics" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="keplo-card">
              <CardHeader>
                <CardTitle className="keplo-text-primary">Processing Times</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {workflowNodes.filter(n => n.metrics).map((node) => (
                    <div key={node.id} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {node.icon}
                        <span className="text-sm keplo-text-primary">{node.title}</span>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium keplo-text-primary">{node.metrics!.avgTime}</div>
                        <div className="text-xs keplo-text-secondary">avg</div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="keplo-card">
              <CardHeader>
                <CardTitle className="keplo-text-primary">Success Rates</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {workflowNodes.filter(n => n.metrics).map((node) => {
                    const rate = node.metrics!.processed > 0 
                      ? ((node.metrics!.success / node.metrics!.processed) * 100).toFixed(1)
                      : '0';
                    return (
                      <div key={node.id} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {node.icon}
                          <span className="text-sm keplo-text-primary">{node.title}</span>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-medium text-green-400">{rate}%</div>
                          <div className="text-xs keplo-text-secondary">{node.metrics!.success}/{node.metrics!.processed}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="monitor" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="keplo-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 keplo-text-primary">
                  <Activity className="w-5 h-5" />
                  Real-time Activity
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 max-h-64 overflow-y-auto">
                  <div className="flex items-center gap-3 p-3 bg-keplo-bg-secondary rounded animate-pulse">
                    <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                    <div className="flex-1">
                      <div className="text-sm keplo-text-primary">Analysis ID 201 completed successfully</div>
                      <div className="text-xs keplo-text-secondary">AI Summary → Brief Creation</div>
                    </div>
                    <div className="text-xs keplo-text-secondary">2s ago</div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-keplo-bg-secondary rounded">
                    <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
                    <div className="flex-1">
                      <div className="text-sm keplo-text-primary">Processing analysis ID 202</div>
                      <div className="text-xs keplo-text-secondary">Data Extraction</div>
                    </div>
                    <div className="text-xs keplo-text-secondary">5s ago</div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-keplo-bg-secondary rounded">
                    <div className="w-2 h-2 bg-purple-400 rounded-full"></div>
                    <div className="flex-1">
                      <div className="text-sm keplo-text-primary">AI generating creative directions</div>
                      <div className="text-xs keplo-text-secondary">Analysis ID 200</div>
                    </div>
                    <div className="text-xs keplo-text-secondary">12s ago</div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-keplo-bg-secondary rounded">
                    <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                    <div className="flex-1">
                      <div className="text-sm keplo-text-primary">Brief elements created</div>
                      <div className="text-xs keplo-text-secondary">6 listing images + 2 A+ modules</div>
                    </div>
                    <div className="text-xs keplo-text-secondary">18s ago</div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-keplo-bg-secondary rounded">
                    <div className="w-2 h-2 bg-orange-400 rounded-full"></div>
                    <div className="flex-1">
                      <div className="text-sm keplo-text-primary">Analysis trigger activated</div>
                      <div className="text-xs keplo-text-secondary">New product: B0D4F7G8H9</div>
                    </div>
                    <div className="text-xs keplo-text-secondary">25s ago</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="keplo-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 keplo-text-primary">
                  <TrendingUp className="w-5 h-5" />
                  Performance Trends
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="keplo-text-secondary">Processing Speed</span>
                      <span className="keplo-text-primary">↑ 12% from yesterday</span>
                    </div>
                    <div className="w-full bg-keplo-bg-secondary rounded-full h-2">
                      <div className="bg-green-400 h-2 rounded-full" style={{ width: '87%' }}></div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="keplo-text-secondary">Success Rate</span>
                      <span className="keplo-text-primary">↑ 2.3% this week</span>
                    </div>
                    <div className="w-full bg-keplo-bg-secondary rounded-full h-2">
                      <div className="bg-blue-400 h-2 rounded-full" style={{ width: '96%' }}></div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="keplo-text-secondary">AI Token Efficiency</span>
                      <span className="keplo-text-primary">↑ 8% optimization</span>
                    </div>
                    <div className="w-full bg-keplo-bg-secondary rounded-full h-2">
                      <div className="bg-purple-400 h-2 rounded-full" style={{ width: '78%' }}></div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="keplo-text-secondary">System Load</span>
                      <span className="keplo-text-primary">Normal range</span>
                    </div>
                    <div className="w-full bg-keplo-bg-secondary rounded-full h-2">
                      <div className="bg-keplo-accent h-2 rounded-full" style={{ width: '34%' }}></div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="keplo-card">
              <CardHeader>
                <CardTitle className="keplo-text-primary">Queue Status</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-3 bg-keplo-bg-secondary rounded">
                    <div className="text-xl font-bold text-blue-400">3</div>
                    <div className="text-sm keplo-text-secondary">Pending</div>
                  </div>
                  <div className="text-center p-3 bg-keplo-bg-secondary rounded">
                    <div className="text-xl font-bold text-keplo-accent">2</div>
                    <div className="text-sm keplo-text-secondary">Processing</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="keplo-card">
              <CardHeader>
                <CardTitle className="keplo-text-primary">System Health</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm keplo-text-secondary">Database</span>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                      <span className="text-sm keplo-text-primary">Healthy</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm keplo-text-secondary">OpenAI API</span>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                      <span className="text-sm keplo-text-primary">Operational</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm keplo-text-secondary">N8N Connection</span>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                      <span className="text-sm keplo-text-primary">Connected</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm keplo-text-secondary">Google Sheets</span>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-orange-400 rounded-full"></div>
                      <span className="text-sm keplo-text-primary">Degraded</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Selected Node Details */}
      {selectedNode && (
        <Card className="keplo-card border-keplo-accent">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {selectedNode.icon}
                <div>
                  <CardTitle className="keplo-text-primary">{selectedNode.title}</CardTitle>
                  <p className="keplo-text-secondary">{selectedNode.description}</p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedNode(null)}
                variant="blue"
              >
                Close
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-3 bg-keplo-bg-secondary rounded">
                <div className="text-xl font-bold keplo-text-primary">
                  {selectedNode.metrics?.processed || 0}
                </div>
                <div className="text-sm keplo-text-secondary">Total Processed</div>
              </div>
              <div className="text-center p-3 bg-keplo-bg-secondary rounded">
                <div className="text-xl font-bold text-green-400">
                  {selectedNode.metrics?.success || 0}
                </div>
                <div className="text-sm keplo-text-secondary">Successful</div>
              </div>
              <div className="text-center p-3 bg-keplo-bg-secondary rounded">
                <div className="text-xl font-bold text-red-400">
                  {selectedNode.metrics ? selectedNode.metrics.processed - selectedNode.metrics.success : 0}
                </div>
                <div className="text-sm keplo-text-secondary">Failed</div>
              </div>
              <div className="text-center p-3 bg-keplo-bg-secondary rounded">
                <div className="text-xl font-bold text-blue-400">
                  {selectedNode.metrics?.avgTime || 'N/A'}
                </div>
                <div className="text-sm keplo-text-secondary">Avg Time</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Node Configuration Dialog */}
      <WorkflowNodeConfig
        nodeId={configNodeId}
        isOpen={configDialogOpen}
        onClose={() => setConfigDialogOpen(false)}
        onSave={handleConfigSave}
      />
    </div>
  );
}