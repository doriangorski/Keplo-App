import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Plus, Edit, Trash2, Settings, Zap, ImageIcon, RefreshCw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface ImageGenerationPrompt {
  id: string;
  name: string;
  description?: string;
  promptType: string;
  content: string;
  elementType?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface WorkflowNode {
  id: string;
  type: 'system' | 'process' | 'output';
  title: string;
  description: string;
  status: 'active' | 'inactive' | 'error';
  prompts: ImageGenerationPrompt[];
}

export function ImageGenerationWorkflowPanel() {
  const [selectedNode, setSelectedNode] = useState<WorkflowNode | null>(null);
  const [editingPrompt, setEditingPrompt] = useState<ImageGenerationPrompt | null>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch image generation prompts
  const { data: prompts = [], isLoading } = useQuery({
    queryKey: ['/api/admin/image-generation-prompts'],
    queryFn: async () => {
      const response = await fetch('/api/admin/image-generation-prompts', {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Failed to fetch prompts');
      return response.json();
    }
  });

  // Create workflow nodes from prompts
  const workflowNodes: WorkflowNode[] = [
    {
      id: 'system_prompts',
      type: 'system',
      title: 'System Prompts',
      description: 'Core AI system instructions for image generation',
      status: 'active',
      prompts: prompts.filter((p: ImageGenerationPrompt) => p.promptType === 'system')
    },
    {
      id: 'creative_direction',
      type: 'process',
      title: 'Creative Direction',
      description: 'Templates for generating creative image prompts',
      status: 'active',
      prompts: prompts.filter((p: ImageGenerationPrompt) => p.promptType === 'creative_direction')
    },
    {
      id: 'element_specific',
      type: 'process',
      title: 'Element Specific',
      description: 'Specialized prompts for different image types',
      status: 'active',
      prompts: prompts.filter((p: ImageGenerationPrompt) => p.promptType === 'element_specific')
    },
    {
      id: 'gpt_image_api',
      type: 'output',
      title: 'GPT Image 1 API',
      description: 'Final processing with reference images',
      status: 'active',
      prompts: []
    }
  ];

  // Mutations for CRUD operations
  const createPromptMutation = useMutation({
    mutationFn: async (prompt: Partial<ImageGenerationPrompt>) => {
      const response = await fetch('/api/admin/image-generation-prompts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(prompt)
      });
      if (!response.ok) throw new Error('Failed to create prompt');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/image-generation-prompts'] });
      setIsCreateDialogOpen(false);
      // Removed toast notification as requested by user
      // toast({ title: 'Success', description: 'Prompt created successfully' });
    },
    onError: (error: any) => {
      toast({ 
        title: 'Error', 
        description: error.message || 'Failed to create prompt', 
        variant: 'destructive' 
      });
    }
  });

  const updatePromptMutation = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<ImageGenerationPrompt> & { id: string }) => {
      const response = await fetch(`/api/admin/image-generation-prompts/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(updates)
      });
      if (!response.ok) throw new Error('Failed to update prompt');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/image-generation-prompts'] });
      setEditingPrompt(null);
      // Removed toast notification as requested by user
      // toast({ title: 'Success', description: 'Prompt updated successfully' });
    },
    onError: (error: any) => {
      toast({ 
        title: 'Error', 
        description: error.message || 'Failed to update prompt', 
        variant: 'destructive' 
      });
    }
  });

  const deletePromptMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/admin/image-generation-prompts/${id}`, {
        method: 'DELETE',
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Failed to delete prompt');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/image-generation-prompts'] });
      // Removed toast notification as requested by user
      // toast({ title: 'Success', description: 'Prompt deleted successfully' });
    },
    onError: (error: any) => {
      toast({ 
        title: 'Error', 
        description: error.message || 'Failed to delete prompt', 
        variant: 'destructive' 
      });
    }
  });

  const getNodeIcon = (type: string) => {
    switch (type) {
      case 'system': return <Settings className="w-5 h-5" />;
      case 'process': return <Zap className="w-5 h-5" />;
      case 'output': return <ImageIcon className="w-5 h-5" />;
      default: return <RefreshCw className="w-5 h-5" />;
    }
  };

  const getNodeColor = (type: string) => {
    switch (type) {
      case 'system': return 'bg-blue-500/20 border-blue-500/50 text-blue-300';
      case 'process': return 'bg-purple-500/20 border-purple-500/50 text-purple-300';
      case 'output': return 'bg-green-500/20 border-green-500/50 text-green-300';
      default: return 'bg-surface-lowest/20 text-on-surface';
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 bg-surface-bright rounded animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-48 bg-surface-bright rounded animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Image Generation Workflow</h2>
          <p className="text-on-surface-variant">Manage GPT Image 1 system prompts and workflow configuration</p>
        </div>
        <Button 
          onClick={() => setIsCreateDialogOpen(true)}
          variant="accent"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Prompt
        </Button>
      </div>

      {/* Workflow Visual */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {workflowNodes.map((node, index) => (
          <div key={node.id} className="relative">
            {/* Connection Line */}
            {index < workflowNodes.length - 1 && (
              <div className="absolute top-1/2 -right-2 w-4 h-0.5 bg-surface-high z-10 hidden lg:block" />
            )}
            
            {/* Node Card */}
            <Card 
              className={`keplo-card border-2 transition-all duration-200 hover:scale-105 cursor-pointer ${getNodeColor(node.type)}`}
              onClick={() => setSelectedNode(node)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  {getNodeIcon(node.type)}
                  <CardTitle className="text-lg">{node.title}</CardTitle>
                </div>
                <CardDescription className="text-sm text-on-surface-variant">
                  {node.description}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Badge 
                      variant={node.status === 'active' ? 'default' : 'secondary'}
                      className="text-xs"
                    >
                      {node.status}
                    </Badge>
                    <span className="text-xs text-on-surface-variant">
                      {node.prompts.length} prompts
                    </span>
                  </div>
                  
                  {node.prompts.length > 0 && (
                    <div className="space-y-1">
                      {node.prompts.slice(0, 2).map(prompt => (
                        <div key={prompt.id} className="text-xs text-on-surface truncate">
                          {prompt.name}
                        </div>
                      ))}
                      {node.prompts.length > 2 && (
                        <div className="text-xs text-muted-foreground">
                          +{node.prompts.length - 2} more
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        ))}
      </div>

      {/* Node Detail Dialog */}
      {selectedNode && (
        <Dialog open={!!selectedNode} onOpenChange={() => setSelectedNode(null)}>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                {getNodeIcon(selectedNode.type)}
                {selectedNode.title} - Prompts Management
              </DialogTitle>
            </DialogHeader>
            
            <div className="space-y-4">
              {selectedNode.prompts.length === 0 ? (
                <div className="text-center py-8 text-on-surface-variant">
                  No prompts configured for this node
                </div>
              ) : (
                <div className="grid gap-4">
                  {selectedNode.prompts.map(prompt => (
                    <Card key={prompt.id} className="keplo-card">
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <CardTitle className="text-lg">{prompt.name}</CardTitle>
                            <CardDescription>{prompt.description}</CardDescription>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant={prompt.isActive ? 'default' : 'secondary'}>
                              {prompt.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                            {prompt.elementType && (
                              <Badge variant="outline">{prompt.elementType}</Badge>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setEditingPrompt(prompt)}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => deletePromptMutation.mutate(prompt.id)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="bg-surface-low p-3 rounded text-sm text-on-surface max-h-32 overflow-y-auto">
                          {prompt.content}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Create/Edit Prompt Dialog */}
      <PromptEditDialog
        prompt={editingPrompt}
        isOpen={!!editingPrompt || isCreateDialogOpen}
        onClose={() => {
          setEditingPrompt(null);
          setIsCreateDialogOpen(false);
        }}
        onSave={(prompt) => {
          if (editingPrompt) {
            updatePromptMutation.mutate({ ...prompt, id: editingPrompt.id });
          } else {
            createPromptMutation.mutate(prompt);
          }
        }}
      />
    </div>
  );
}

interface PromptEditDialogProps {
  prompt: ImageGenerationPrompt | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (prompt: Partial<ImageGenerationPrompt>) => void;
}

function PromptEditDialog({ prompt, isOpen, onClose, onSave }: PromptEditDialogProps) {
  const [formData, setFormData] = useState({
    id: '',
    name: '',
    description: '',
    promptType: 'system',
    content: '',
    elementType: '',
    isActive: true
  });

  React.useEffect(() => {
    if (prompt) {
      setFormData({
        id: prompt.id,
        name: prompt.name,
        description: prompt.description || '',
        promptType: prompt.promptType,
        content: prompt.content,
        elementType: prompt.elementType || '',
        isActive: prompt.isActive
      });
    } else {
      setFormData({
        id: `prompt_${Date.now()}`,
        name: '',
        description: '',
        promptType: 'system',
        content: '',
        elementType: '',
        isActive: true
      });
    }
  }, [prompt]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {prompt ? 'Edit Prompt' : 'Create New Prompt'}
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                required
              />
            </div>
            <div>
              <Label htmlFor="promptType">Type</Label>
              <Select 
                value={formData.promptType} 
                onValueChange={(value) => setFormData(prev => ({ ...prev, promptType: value }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="system">System</SelectItem>
                  <SelectItem value="creative_direction">Creative Direction</SelectItem>
                  <SelectItem value="element_specific">Element Specific</SelectItem>
                  <SelectItem value="user_template">User Template</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="description">Description</Label>
            <Input
              id="description"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
            />
          </div>

          <div>
            <Label htmlFor="elementType">Element Type (optional)</Label>
            <Select 
              value={formData.elementType} 
              onValueChange={(value) => setFormData(prev => ({ ...prev, elementType: value }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select element type..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">None</SelectItem>
                <SelectItem value="hero">Hero Image</SelectItem>
                <SelectItem value="listing_image">Listing Image</SelectItem>
                <SelectItem value="aplus_module">A+ Module</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="content">Prompt Content</Label>
            <Textarea
              id="content"
              value={formData.content}
              onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
              rows={8}
              required
            />
          </div>

          <div className="flex items-center space-x-2">
            <Switch
              id="isActive"
              checked={formData.isActive}
              onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isActive: checked }))}
            />
            <Label htmlFor="isActive">Active</Label>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="accent">
              {prompt ? 'Update' : 'Create'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}