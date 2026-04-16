import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Pencil, Eye, Save, X, RefreshCw, Settings, Code, MessageSquare, Image, Brain } from 'lucide-react';

// VariableCard component for displaying individual variables
const VariableCard = ({ variable }: { variable: PromptVariable }) => {
  const { toast } = useToast();
  
  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      // Removed toast notification as requested by user
      // toast({
      //   title: "Copied!",
      //   description: `Variable ${text} copied to clipboard`,
      // });
    } catch (err) {
      toast({
        title: "Copy failed",
        description: "Unable to copy to clipboard",
        variant: "destructive"
      });
    }
  };

  return (
    <div 
      className="p-3 bg-surface-lowest rounded-lg cursor-pointer hover:bg-surface-low transition-colors"
      onClick={() => copyToClipboard(variable.name)}
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2 flex-1">
          <Code className="w-4 h-4 text-blue-600 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="font-mono text-sm font-medium text-blue-600 break-all">
              {variable.name}
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              {variable.description}
            </div>
            <div className="text-xs text-muted-foreground mt-1 font-mono bg-surface-low px-2 py-1 rounded">
              Example: {variable.example}
            </div>
          </div>
        </div>
        <Badge variant="outline" className="text-xs ml-2">
          {variable.type}
        </Badge>
      </div>
    </div>
  );
};

interface SystemPrompt {
  id: string;
  name: string;
  type: string;
  category: string;
  description: string;
  prompt: string;
  variables: string[];
  usage_count: number;
  last_updated: string;
  status: 'active' | 'draft' | 'deprecated';
  version: string;
}

interface PromptVariable {
  name: string;
  type: string;
  description: string;
  required: boolean;
  example: string;
}

// Available variables for prompt templates
const AVAILABLE_VARIABLES: PromptVariable[] = [
  // Analysis Data Variables
  { name: "{{analysis.productTitle}}", type: "string", description: "Product title from analysis", required: false, example: "Premium Wireless Headphones" },
  { name: "{{analysis.asin}}", type: "string", description: "Amazon ASIN identifier", required: false, example: "B0123456789" },
  { name: "{{analysis.marketplace}}", type: "string", description: "Amazon marketplace", required: false, example: "amazon.com" },
  
  // Review Analysis Variables
  { name: "{{reviewAnalysis.summary}}", type: "string", description: "Overall review analysis summary", required: false, example: "4.2/5 rating with 1,245 reviews" },
  { name: "{{reviewAnalysis.top_buy_reasons}}", type: "array", description: "Top reasons customers buy this product", required: false, example: "[{reason: 'Excellent sound quality', count: 89}]" },
  { name: "{{reviewAnalysis.top_positives}}", type: "array", description: "Most mentioned positive aspects", required: false, example: "[{feature: 'Battery life', mentions: 156}]" },
  { name: "{{reviewAnalysis.top_issues}}", type: "array", description: "Most common customer complaints", required: false, example: "[{issue: 'Charging problems', frequency: 23}]" },
  { name: "{{reviewAnalysis.rating_breakdown}}", type: "object", description: "Star rating distribution", required: false, example: "{5_star: 45%, 4_star: 30%, 3_star: 15%}" },
  
  // Priority Actions Variables
  { name: "{{priorityActions.top_5_improvements}}", type: "array", description: "Top priority improvements needed", required: false, example: "[{issue: 'Unclear battery indicators', impact: 8.5}]" },
  { name: "{{priorityActions.quick_wins}}", type: "array", description: "Easy fixes for immediate impact", required: false, example: "[{action: 'Add size chart', effort: 'Low'}]" },
  { name: "{{priorityActions.mustFix}}", type: "array", description: "Critical issues that must be addressed", required: false, example: "[{problem: 'Confusing product images'}]" },
  
  // Content Plan Variables
  { name: "{{contentPlan.strategy_focus}}", type: "object", description: "Main messaging strategy", required: false, example: "{main_message: 'Professional audio for creators'}" },
  { name: "{{contentPlan.listing_images}}", type: "array", description: "Recommended listing image strategy", required: false, example: "[{type: 'Hero', visual: 'Product on clean background'}]" },
  { name: "{{contentPlan.aplus_content}}", type: "array", description: "A+ content module recommendations", required: false, example: "[{title: 'Superior Sound', type: 'Features'}]" },
  { name: "{{contentPlan.bullets}}", type: "array", description: "Optimized bullet point suggestions", required: false, example: "['Premium 40mm drivers', 'All-day comfort']" },
  
  // Demographics Variables
  { name: "{{demographics.primary_customer_profile}}", type: "object", description: "Main customer segment", required: false, example: "{summary: 'Tech-savvy millennials aged 25-40'}" },
  { name: "{{demographics.secondary_segments}}", type: "array", description: "Additional customer groups", required: false, example: "[{segment: 'Fitness enthusiasts', percentage: 25}]" },
  { name: "{{demographics.psychographics}}", type: "object", description: "Customer motivations and values", required: false, example: "{values: ['Quality', 'Innovation', 'Style']}" },
  
  // Deep Research Variables
  { name: "{{deepResearch.customer_questions}}", type: "array", description: "Common customer questions", required: false, example: "[{question: 'Are these waterproof?', category: 'product'}]" },
  { name: "{{deepResearch.marketing_opportunities}}", type: "array", description: "Marketing improvement opportunities", required: false, example: "[{opportunity: 'Highlight noise cancellation'}]" },
  { name: "{{deepResearch.purchase_barriers}}", type: "array", description: "Barriers preventing purchase", required: false, example: "[{barrier: 'Price concerns', impact: 7.2}]" },
  { name: "{{deepResearch.competitive_insights}}", type: "object", description: "Competitive analysis insights", required: false, example: "{advantages: ['Better battery life', 'Lower price']}" },
  
  // Rufus Analysis Variables
  { name: "{{rufusAnalysis.accuracy_score}}", type: "number", description: "Rufus AI accuracy rating", required: false, example: "7.8" },
  { name: "{{rufusAnalysis.question_gaps}}", type: "array", description: "Questions Rufus can't answer well", required: false, example: "['Compatibility with older devices']" },
  { name: "{{rufusAnalysis.trust_builders}}", type: "array", description: "Elements that build customer trust", required: false, example: "['Customer reviews', 'Brand reputation']" },
  
  // Raw Reviews Variables
  { name: "{{rawReviews}}", type: "array", description: "Array of authentic customer reviews", required: false, example: "[{rating: 5, text: 'Amazing sound quality!', date: '2024-01-15'}]" },
  { name: "{{rawReviews.length}}", type: "number", description: "Total number of reviews analyzed", required: false, example: "1,245" },
  
  // Design Brief Variables
  { name: "{{brief.title}}", type: "string", description: "Design brief title", required: false, example: "Premium Headphones Marketing Assets" },
  { name: "{{brief.summary}}", type: "string", description: "Brief summary of design requirements", required: false, example: "Create compelling visuals emphasizing audio quality" },
  { name: "{{brief.target_audience}}", type: "string", description: "Target audience for the design", required: false, example: "Audio enthusiasts and professionals" },
  
  // User Context Variables
  { name: "{{user.id}}", type: "string", description: "User identifier", required: false, example: "42850877" },
  { name: "{{user.email}}", type: "string", description: "User email address", required: false, example: "user@example.com" },
  { name: "{{user.isAiClubMember}}", type: "boolean", description: "Whether user is Conversion Club member", required: false, example: "true" },
  
  // System Variables
  { name: "{{timestamp}}", type: "string", description: "Current timestamp", required: false, example: "2024-06-20T12:00:00Z" },
  { name: "{{date}}", type: "string", description: "Current date", required: false, example: "June 20, 2024" },
  { name: "{{platform}}", type: "string", description: "Platform name", required: false, example: "Keplo Content Planner" }
];

export default function SystemPromptsManagement() {
  const [prompts, setPrompts] = useState<SystemPrompt[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingPrompt, setEditingPrompt] = useState<SystemPrompt | null>(null);
  const [tempPromptText, setTempPromptText] = useState('');
  const [saving, setSaving] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    fetchPrompts();
  }, []);

  const fetchPrompts = async () => {
    try {
      const response = await fetch('/api/admin/system-prompts', {
        credentials: 'include'
      });
      if (response.ok) {
        const data = await response.json();
        setPrompts(data);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch system prompts",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const savePrompt = async (promptId: string, newPromptText: string) => {
    setSaving(true);
    try {
      const response = await fetch(`/api/admin/system-prompts/${promptId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ prompt: newPromptText })
      });

      if (response.ok) {
        setPrompts(prev => prev.map(p => 
          p.id === promptId 
            ? { ...p, prompt: newPromptText, last_updated: new Date().toISOString() }
            : p
        ));
        setEditingPrompt(null);
        // Removed toast notification as requested by user
        // toast({
        //   title: "Success",
        //   description: "System prompt updated successfully"
        // });
        fetchPrompts(); // Refresh to get updated usage counts
      } else {
        throw new Error('Failed to update prompt');
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update system prompt",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  const startEditing = (prompt: SystemPrompt) => {
    setEditingPrompt(prompt);
    setTempPromptText(prompt.prompt);
  };

  const cancelEditing = () => {
    setEditingPrompt(null);
    setTempPromptText('');
  };

  const categories = ['all', 'analysis', 'image_generation', 'design_brief', 'ai_chat', 'email', 'system'];
  
  const filteredPrompts = prompts.filter(prompt => {
    const matchesCategory = selectedCategory === 'all' || prompt.category === selectedCategory;
    const matchesSearch = prompt.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         prompt.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         prompt.variables.some(v => v.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'analysis': return <Brain className="w-4 h-4" />;
      case 'image_generation': return <Image className="w-4 h-4" />;
      case 'design_brief': return <Pencil className="w-4 h-4" />;
      case 'ai_chat': return <MessageSquare className="w-4 h-4" />;
      case 'email': return <MessageSquare className="w-4 h-4" />;
      case 'system': return <Settings className="w-4 h-4" />;
      default: return <Code className="w-4 h-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'draft': return 'bg-keplo-accent text-surface-base';
      case 'deprecated': return 'bg-red-100 text-red-800';
      default: return 'bg-surface-low text-on-surface';
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <RefreshCw className="w-5 h-5 animate-spin" />
          <span>Loading system prompts...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">System Prompts Management</h2>
          <p className="text-muted-foreground">Manage all AI system prompts and their variables</p>
        </div>
        <Badge variant="outline" className="px-3 py-1">
          {prompts.length} Total Prompts
        </Badge>
      </div>

      {/* Search and Filters */}
      <div className="flex gap-4 items-center">
        <div className="flex-1">
          <Input
            placeholder="Search prompts by name, description, or variables..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="max-w-md"
          />
        </div>
        <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="analysis">Analysis</TabsTrigger>
            <TabsTrigger value="image_generation">Images</TabsTrigger>
            <TabsTrigger value="design_brief">Design Briefs</TabsTrigger>
            <TabsTrigger value="ai_chat">AI Chat</TabsTrigger>
            <TabsTrigger value="email">Email</TabsTrigger>
            <TabsTrigger value="system">System</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Prompts Grid */}
      <div className="grid gap-6">
        {filteredPrompts.map((prompt) => (
          <Card key={prompt.id} className="relative">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  {getCategoryIcon(prompt.category)}
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      {prompt.name}
                      <Badge className={getStatusColor(prompt.status)}>
                        {prompt.status}
                      </Badge>
                      <Badge variant="outline" className="text-xs">
                        v{prompt.version}
                      </Badge>
                    </CardTitle>
                    <CardDescription>{prompt.description}</CardDescription>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="text-xs">
                    Used {prompt.usage_count} times
                  </Badge>
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button variant="outline" size="sm">
                        <Code className="w-4 h-4" />
                        Variables Reference
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                      <DialogHeader>
                        <DialogTitle>Variables Reference - All Available Variables</DialogTitle>
                        <DialogDescription>
                          Complete list of all variables available for prompt templates. Click any variable to copy to clipboard.
                        </DialogDescription>
                      </DialogHeader>
                      
                      <Tabs defaultValue="analysis" className="w-full">
                        <TabsList className="grid w-full grid-cols-6">
                          <TabsTrigger value="analysis">Analysis</TabsTrigger>
                          <TabsTrigger value="content">Content Plan</TabsTrigger>
                          <TabsTrigger value="reviews">Reviews</TabsTrigger>
                          <TabsTrigger value="demographics">Demographics</TabsTrigger>
                          <TabsTrigger value="brief">Design Brief</TabsTrigger>
                          <TabsTrigger value="system">System</TabsTrigger>
                        </TabsList>
                        
                        <TabsContent value="analysis" className="space-y-4">
                          <div className="space-y-3">
                            <h4 className="font-semibold text-sm">Analysis Data Variables</h4>
                            {AVAILABLE_VARIABLES.filter(v => v.name.includes('analysis.')).map((variable, index) => (
                              <VariableCard key={index} variable={variable} />
                            ))}
                            
                            <h4 className="font-semibold text-sm mt-6">Review Analysis Variables</h4>
                            {AVAILABLE_VARIABLES.filter(v => v.name.includes('reviewAnalysis.')).map((variable, index) => (
                              <VariableCard key={index} variable={variable} />
                            ))}
                            
                            <h4 className="font-semibold text-sm mt-6">Priority Actions Variables</h4>
                            {AVAILABLE_VARIABLES.filter(v => v.name.includes('priorityActions.')).map((variable, index) => (
                              <VariableCard key={index} variable={variable} />
                            ))}
                            
                            <h4 className="font-semibold text-sm mt-6">Deep Research Variables</h4>
                            {AVAILABLE_VARIABLES.filter(v => v.name.includes('deepResearch.')).map((variable, index) => (
                              <VariableCard key={index} variable={variable} />
                            ))}
                            
                            <h4 className="font-semibold text-sm mt-6">Rufus Analysis Variables</h4>
                            {AVAILABLE_VARIABLES.filter(v => v.name.includes('rufusAnalysis.')).map((variable, index) => (
                              <VariableCard key={index} variable={variable} />
                            ))}
                          </div>
                        </TabsContent>
                        
                        <TabsContent value="content" className="space-y-4">
                          <div className="space-y-3">
                            <h4 className="font-semibold text-sm">Content Plan Variables</h4>
                            {AVAILABLE_VARIABLES.filter(v => v.name.includes('contentPlan.')).map((variable, index) => (
                              <VariableCard key={index} variable={variable} />
                            ))}
                          </div>
                        </TabsContent>
                        
                        <TabsContent value="reviews" className="space-y-4">
                          <div className="space-y-3">
                            <h4 className="font-semibold text-sm">Raw Reviews Variables</h4>
                            {AVAILABLE_VARIABLES.filter(v => v.name.includes('rawReviews')).map((variable, index) => (
                              <VariableCard key={index} variable={variable} />
                            ))}
                          </div>
                        </TabsContent>
                        
                        <TabsContent value="demographics" className="space-y-4">
                          <div className="space-y-3">
                            <h4 className="font-semibold text-sm">Demographics Variables</h4>
                            {AVAILABLE_VARIABLES.filter(v => v.name.includes('demographics.')).map((variable, index) => (
                              <VariableCard key={index} variable={variable} />
                            ))}
                          </div>
                        </TabsContent>
                        
                        <TabsContent value="brief" className="space-y-4">
                          <div className="space-y-3">
                            <h4 className="font-semibold text-sm">Design Brief Variables</h4>
                            {AVAILABLE_VARIABLES.filter(v => v.name.includes('brief.')).map((variable, index) => (
                              <VariableCard key={index} variable={variable} />
                            ))}
                            
                            <h4 className="font-semibold text-sm mt-6">User Context Variables</h4>
                            {AVAILABLE_VARIABLES.filter(v => v.name.includes('user.')).map((variable, index) => (
                              <VariableCard key={index} variable={variable} />
                            ))}
                          </div>
                        </TabsContent>
                        
                        <TabsContent value="system" className="space-y-4">
                          <div className="space-y-3">
                            <h4 className="font-semibold text-sm">System Variables</h4>
                            {AVAILABLE_VARIABLES.filter(v => ['{{timestamp}}', '{{date}}', '{{platform}}'].includes(v.name)).map((variable, index) => (
                              <VariableCard key={index} variable={variable} />
                            ))}
                          </div>
                        </TabsContent>
                      </Tabs>
                    </DialogContent>
                  </Dialog>
                  
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button variant="outline" size="sm">
                        <Eye className="w-4 h-4" />
                        View Current
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl">
                      <DialogHeader>
                        <DialogTitle>Current Variables in {prompt.name}</DialogTitle>
                        <DialogDescription>
                          Variables currently used in this specific prompt
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        {prompt.variables.map((variable, index) => (
                          <div key={index} className="p-3 bg-surface-lowest rounded-lg">
                            <div className="flex items-center gap-2">
                              <Code className="w-4 h-4 text-blue-600" />
                              <span className="font-mono text-sm font-medium text-blue-600">
                                {variable}
                              </span>
                            </div>
                            <p className="text-sm text-muted-foreground mt-1">
                              Variable used for: {variable.replace(/([A-Z])/g, ' $1').toLowerCase()}
                            </p>
                          </div>
                        ))}
                      </div>
                    </DialogContent>
                  </Dialog>
                  {editingPrompt?.id === prompt.id ? (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => savePrompt(prompt.id, tempPromptText)}
                        disabled={saving}
                      >
                        {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                        Save
                      </Button>
                      <Button variant="outline" size="sm" onClick={cancelEditing}>
                        <X className="w-4 h-4" />
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <Button variant="outline" size="sm" onClick={() => startEditing(prompt)}>
                      <Pencil className="w-4 h-4" />
                      Edit
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {editingPrompt?.id === prompt.id ? (
                <div className="space-y-4">
                  <Label htmlFor="prompt-editor">Edit System Prompt</Label>
                  <Textarea
                    id="prompt-editor"
                    value={tempPromptText}
                    onChange={(e) => setTempPromptText(e.target.value)}
                    rows={12}
                    className="font-mono text-sm"
                    placeholder="Enter your system prompt here..."
                  />
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span>Characters: {tempPromptText.length}</span>
                    <span>•</span>
                    <span>Lines: {tempPromptText.split('\n').length}</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="bg-surface-lowest p-4 rounded-lg">
                    <pre className="text-sm whitespace-pre-wrap font-mono text-on-surface">
                      {prompt.prompt}
                    </pre>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span>Last updated: {new Date(prompt.last_updated).toLocaleDateString()}</span>
                    <span>•</span>
                    <span>Category: {prompt.category}</span>
                    <span>•</span>
                    <span>{prompt.variables.length} variables</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredPrompts.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <Settings className="w-12 h-12 text-on-surface-variant mx-auto mb-4" />
            <h3 className="text-lg font-medium text-on-surface mb-2">No prompts found</h3>
            <p className="text-muted-foreground">
              {searchTerm || selectedCategory !== 'all' 
                ? 'Try adjusting your search or filter criteria.'
                : 'No system prompts have been configured yet.'
              }
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}