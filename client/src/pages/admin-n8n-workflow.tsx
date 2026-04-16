import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Copy, ExternalLink, Settings, Zap, Database, Brain, MessageSquare, Download, Code, Eye } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

// Complete N8N Workflow JSON data - Content Planner 3.0
const workflowData = {
  "name": "Content Planner 3.0",
  "nodes": [
    {
      "parameters": {
        "options": {}
      },
      "type": "n8n-nodes-base.splitInBatches",
      "typeVersion": 3,
      "position": [-600, 480],
      "id": "3cf330ce-3a9e-4aa3-a0c4-f59d8bc5d70a",
      "name": "Loop Over Items",
      "retryOnFail": true
    },
    {
      "parameters": {
        "jsCode": "// Get current page reviews - handle cases where no reviews exist\nconst response = $input.first().json;\nconst currentReviews = response.reviews || [];\nconst currentPage = $json.pageNumber;\n\n// Only process if we have reviews\nif (currentReviews.length > 0) {\n  return [{\n    json: {\n      currentPage: currentPage,\n      reviewsThisPage: currentReviews.length,\n      reviews: currentReviews\n    }\n  }];\n} else {\n  // No reviews on this page - return empty\n  return [];\n}"
      },
      "type": "n8n-nodes-base.code",
      "typeVersion": 2,
      "position": [20, 500],
      "id": "392d3964-31a7-4bb0-8803-7b61e61aef17",
      "name": "Collect Reviews"
    },
    {
      "parameters": {
        "jsCode": "// Generate array of page numbers (1-10 max - API limit)\nconst pages = [];\nfor (let i = 1; i <= 10; i++) {  // Maximum 10 pages allowed by API\n  pages.push({ pageNumber: i });\n}\n\nreturn pages;"
      },
      "type": "n8n-nodes-base.code",
      "typeVersion": 2,
      "position": [-820, 520],
      "id": "62d8135f-d90c-4cad-abb4-fc5232c1e180",
      "name": "Create Pages"
    },
    {
      "parameters": {
        "httpMethod": "POST",
        "path": "0670b13e-4c30-47c5-b469-0bcd32a873fc",
        "options": {}
      },
      "type": "n8n-nodes-base.webhook",
      "typeVersion": 2,
      "position": [-1660, 620],
      "id": "ecbe626d-7fec-4efa-905c-54832f8803d9",
      "name": "Webhook",
      "webhookId": "0670b13e-4c30-47c5-b469-0bcd32a873fc"
    },
    {
      "parameters": {
        "url": "https://api.sellerapp.com/sellmetricsv2/reviews",
        "sendQuery": true,
        "queryParameters": {
          "parameters": [
            {
              "name": "productId",
              "value": "={{ $('Webhook').item.json.body.asin }}"
            },
            {
              "name": "GEO",
              "value": "={{ $('Webhook').item.json.body.marketplace }}"
            },
            {
              "name": "pagenumber",
              "value": "={{ $node[\"Set\"].json.pageNumber }}"
            }
          ]
        },
        "sendHeaders": true,
        "headerParameters": {
          "parameters": [
            {
              "name": "client-id",
              "value": "wrsav-keplo"
            },
            {
              "name": "token",
              "value": "1da47284-d663-4ae3-aa46-05e38b292318"
            }
          ]
        }
      },
      "type": "n8n-nodes-base.httpRequest",
      "typeVersion": 4.2,
      "position": [-160, 500],
      "id": "6fba4adf-3e4b-41bb-957c-8c71a38c7b8f",
      "name": "Review Request",
      "retryOnFail": true
    },
    {
      "parameters": {
        "method": "POST",
        "url": "https://a1f983bf-2bf2-4f9c-9266-c540c8cc925c-00-11nm3327qfgoa.picard.replit.dev/api/webhook/processed",
        "sendHeaders": true,
        "headerParameters": {
          "parameters": [
            {
              "name": "Content-Type",
              "value": "application/json"
            }
          ]
        },
        "sendBody": true,
        "contentType": "raw",
        "rawContentType": "application/json",
        "body": "={{ JSON.stringify($input.first().json) }}",
        "options": {
          "timeout": 30000
        }
      },
      "type": "n8n-nodes-base.httpRequest",
      "typeVersion": 4.2,
      "position": [4560, 1100],
      "id": "83bda80a-0959-47d7-9df3-8709f9502715",
      "name": "HTTP Request1",
      "retryOnFail": true,
      "maxTries": 3,
      "waitBetweenTries": 2000,
      "continueOnFail": true
    }
  ],
  "pinData": {},
  "connections": {},
  "active": false,
  "settings": {
    "executionOrder": "v1"
  },
  "versionId": "06cb591e-0b12-4dee-9ff2-aa30ac4fd354",
  "meta": {
    "instanceId": "5a8bd2a673ccb5a3783d551481edf8a5823e5465a0d33beafbe463cb0ca22ce1"
  },
  "id": "JTc2AcVIb72aKBI9",
  "tags": []
};

// Analysis workflow steps
const analysisSteps = [
  { name: "Review Analysis", type: "reviewAnalysis", number: 1, icon: MessageSquare, description: "Analyzes customer reviews for insights" },
  { name: "Raw Reviews", type: "rawReviews", number: 2, icon: Database, description: "Collects up to 100 raw customer reviews" },
  { name: "Priority Actions", type: "priorityActions", number: 3, icon: Zap, description: "Identifies critical improvements and quick wins" },
  { name: "Deep Research", type: "deepResearch", number: 4, icon: Brain, description: "Purchase barriers and marketing opportunities" },
  { name: "Content Plan", type: "contentPlan", number: 5, icon: Settings, description: "Strategic content and listing optimization" },
  { name: "Demographics", type: "demographics", number: 6, icon: Database, description: "Customer profile and target audience analysis" },
  { name: "Rufus Analysis", type: "rufusAnalysis", number: 7, icon: Brain, description: "Amazon AI optimization insights" }
];

// Key configuration details
const configDetails = {
  webhookUrl: "https://a1f983bf-2bf2-4f9c-9266-c540c8cc925c-00-11nm3327qfgoa.picard.replit.dev/api/webhook/processed",
  webhookId: "e12344db-9351-47e0-ae69-58ee0b627979",
  sellerAppClientId: "wrsav-keplo",
  anthropicModel: "claude-opus-4-20250514",
  maxRetries: 3,
  timeout: 30000
};

export default function AdminN8NWorkflow() {
  const [selectedNode, setSelectedNode] = useState<any>(null);
  const [showNodeConfig, setShowNodeConfig] = useState(false);
  const { toast } = useToast();

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied to clipboard",
      description: `${label} copied successfully`,
    });
  };

  const downloadWorkflow = () => {
    const dataStr = JSON.stringify(workflowData, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = 'Content_Planner_3.0_workflow.json';
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
    
    toast({
      title: "Download started",
      description: "N8N workflow JSON file is downloading",
    });
  };

  const viewNodeConfiguration = (node: any) => {
    setSelectedNode(node);
    setShowNodeConfig(true);
  };

  const getNodeIcon = (nodeType: string) => {
    if (nodeType.includes('webhook')) return ExternalLink;
    if (nodeType.includes('httpRequest')) return Database;
    if (nodeType.includes('anthropic') || nodeType.includes('chainLlm')) return Brain;
    if (nodeType.includes('code')) return Settings;
    return Zap;
  };

  const getNodeColor = (nodeType: string) => {
    if (nodeType.includes('webhook')) return 'bg-blue-100 text-blue-800';
    if (nodeType.includes('httpRequest')) return 'bg-green-100 text-green-800';
    if (nodeType.includes('anthropic') || nodeType.includes('chainLlm')) return 'bg-purple-100 text-purple-800';
    if (nodeType.includes('code')) return 'bg-orange-100 text-orange-800';
    return 'bg-surface-low text-on-surface';
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-on-surface">N8N Workflow Viewer</h1>
          <p className="text-muted-foreground mt-2">Content Planner 3.0 - Amazon Product Analysis Pipeline</p>
        </div>
        <div className="flex items-center gap-4">
          <Badge variant="outline" className="text-lg px-4 py-2">
            {workflowData.nodes.length} Nodes
          </Badge>
          <Button onClick={downloadWorkflow} className="flex items-center gap-2">
            <Download className="w-4 h-4" />
            Download Workflow
          </Button>
        </div>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="workflow">Workflow Steps</TabsTrigger>
          <TabsTrigger value="configuration">Configuration</TabsTrigger>
          <TabsTrigger value="nodes">All Nodes</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">Workflow Status</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Total Nodes:</span>
                    <Badge variant="secondary">{workflowData.nodes.length}</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Analysis Steps:</span>
                    <Badge variant="secondary">7</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">AI Models:</span>
                    <Badge variant="secondary">Claude Opus 4</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">Webhook Configuration</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Webhook ID:</p>
                    <div className="flex items-center space-x-2">
                      <code className="text-xs bg-surface-low px-2 py-1 rounded font-mono">
                        {configDetails.webhookId.slice(0, 12)}...
                      </code>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyToClipboard(configDetails.webhookId, "Webhook ID")}
                      >
                        <Copy className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Backend URL:</p>
                    <div className="flex items-center space-x-2">
                      <code className="text-xs bg-surface-low px-2 py-1 rounded font-mono">
                        /api/webhook/processed
                      </code>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyToClipboard(configDetails.webhookUrl, "Webhook URL")}
                      >
                        <Copy className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">Data Sources</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <Database className="w-4 h-4 text-green-600" />
                    <span className="text-sm">SellerApp API</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Brain className="w-4 h-4 text-purple-600" />
                    <span className="text-sm">Anthropic Claude</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <ExternalLink className="w-4 h-4 text-blue-600" />
                    <span className="text-sm">Amazon Rufus API</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="workflow" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>7-Step Analysis Pipeline</CardTitle>
              <p className="text-sm text-muted-foreground">
                Each analysis is sent sequentially to prevent data loss
              </p>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {analysisSteps.map((step) => {
                  const Icon = step.icon;
                  return (
                    <div key={step.number} className="border rounded-lg p-4">
                      <div className="flex items-center space-x-3 mb-2">
                        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                          <span className="text-sm font-bold text-blue-600">{step.number}</span>
                        </div>
                        <Icon className="w-5 h-5 text-muted-foreground" />
                        <h3 className="font-semibold">{step.name}</h3>
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">{step.description}</p>
                      <Badge variant="outline" className="text-xs">
                        {step.type}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="configuration" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Webhook Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-on-surface-variant">Backend URL</label>
                  <div className="flex items-center space-x-2 mt-1">
                    <code className="flex-1 text-xs bg-surface-low px-3 py-2 rounded font-mono">
                      {configDetails.webhookUrl}
                    </code>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(configDetails.webhookUrl, "Webhook URL")}
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-on-surface-variant">Webhook ID</label>
                  <div className="flex items-center space-x-2 mt-1">
                    <code className="flex-1 text-xs bg-surface-low px-3 py-2 rounded font-mono">
                      {configDetails.webhookId}
                    </code>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(configDetails.webhookId, "Webhook ID")}
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>API Configuration</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-on-surface-variant">SellerApp Client ID</label>
                  <code className="block text-xs bg-surface-low px-3 py-2 rounded font-mono mt-1">
                    {configDetails.sellerAppClientId}
                  </code>
                </div>
                <div>
                  <label className="text-sm font-medium text-on-surface-variant">AI Model</label>
                  <code className="block text-xs bg-surface-low px-3 py-2 rounded font-mono mt-1">
                    {configDetails.anthropicModel}
                  </code>
                </div>
                <div>
                  <label className="text-sm font-medium text-on-surface-variant">Retry Settings</label>
                  <div className="flex space-x-4 mt-1">
                    <span className="text-xs bg-surface-low px-2 py-1 rounded">
                      Max Tries: {configDetails.maxRetries}
                    </span>
                    <span className="text-xs bg-surface-low px-2 py-1 rounded">
                      Timeout: {configDetails.timeout}ms
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="nodes" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>All Workflow Nodes</CardTitle>
              <p className="text-sm text-muted-foreground">
                Complete list of nodes in the Content Planner 3.0 workflow
              </p>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-96">
                <div className="space-y-3">
                  {workflowData.nodes.map((node) => {
                    const Icon = getNodeIcon(node.type);
                    return (
                      <div
                        key={node.id}
                        className="border rounded-lg p-4 hover:bg-surface-lowest"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <Icon className="w-5 h-5 text-muted-foreground" />
                            <div>
                              <h3 className="font-semibold">{node.name}</h3>
                              <p className="text-sm text-muted-foreground">{node.type}</p>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Badge className={getNodeColor(node.type)}>
                              {node.type.split('.').pop()}
                            </Badge>
                            {node.retryOnFail && (
                              <Badge variant="outline" className="text-xs">
                                Retry
                              </Badge>
                            )}
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => viewNodeConfiguration(node)}
                              className="flex items-center gap-1"
                            >
                              <Eye className="w-3 h-3" />
                              View
                            </Button>
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => copyToClipboard(JSON.stringify(node, null, 2), `${node.name} configuration`)}
                              className="flex items-center gap-1"
                            >
                              <Copy className="w-3 h-3" />
                              Copy
                            </Button>
                          </div>
                        </div>
                        <div className="mt-2 text-xs text-muted-foreground">
                          Position: [{node.position[0]}, {node.position[1]}] | ID: {node.id.slice(0, 8)}...
                        </div>
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Node Configuration Dialog */}
      <Dialog open={showNodeConfig} onOpenChange={setShowNodeConfig}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Code className="w-5 h-5" />
              Node Configuration: {selectedNode?.name}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {selectedNode && (
              <>
                <div className="grid grid-cols-2 gap-4 p-4 bg-surface-lowest rounded-lg">
                  <div>
                    <label className="text-sm font-medium text-on-surface-variant">Node Type</label>
                    <p className="text-sm text-on-surface">{selectedNode.type}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-on-surface-variant">Version</label>
                    <p className="text-sm text-on-surface">v{selectedNode.typeVersion}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-on-surface-variant">Position</label>
                    <p className="text-sm text-on-surface">[{selectedNode.position[0]}, {selectedNode.position[1]}]</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-on-surface-variant">Node ID</label>
                    <p className="text-sm text-on-surface font-mono">{selectedNode.id}</p>
                  </div>
                </div>
                
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium text-on-surface-variant">Complete JSON Configuration</label>
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => copyToClipboard(JSON.stringify(selectedNode, null, 2), `${selectedNode.name} configuration`)}
                      className="flex items-center gap-1"
                    >
                      <Copy className="w-3 h-3" />
                      Copy JSON
                    </Button>
                  </div>
                  <ScrollArea className="h-96 w-full border rounded-lg">
                    <pre className="text-xs p-4 font-mono leading-relaxed">
                      {JSON.stringify(selectedNode, null, 2)}
                    </pre>
                  </ScrollArea>
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}