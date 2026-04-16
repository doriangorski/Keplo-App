import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Trash2, Edit, Plus, Eye, EyeOff, BookOpen, FileText, Video, Wrench } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';

interface CcResource {
  id: number;
  title: string;
  description: string | null;
  resourceType: string;
  category: string | null;
  content: string | null;
  externalUrl: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
}

const AdminCcResources = () => {
  const [resources, setResources] = useState<CcResource[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingResource, setEditingResource] = useState<CcResource | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    resourceType: 'guide',
    category: '',
    content: '',
    externalUrl: '',
    status: 'draft' as string,
  });
  const { toast } = useToast();

  useEffect(() => {
    fetchResources();
  }, []);

  const fetchResources = async () => {
    try {
      const response = await fetch('/api/admin/cc-resources', { credentials: 'include' });
      if (response.ok) {
        const data = await response.json();
        setResources(data);
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to fetch resources", variant: "destructive" });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const url = editingResource
        ? `/api/admin/cc-resources/${editingResource.id}`
        : '/api/admin/cc-resources';
      const method = editingResource ? 'PUT' : 'POST';
      const payload = {
        ...formData,
        description: formData.description || null,
        category: formData.category || null,
        content: formData.content || null,
        externalUrl: formData.externalUrl || null,
      };
      const response = await fetch(url, {
        method,
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (response.ok) {
        await fetchResources();
        setIsDialogOpen(false);
        resetForm();
        toast({
          title: "Success",
          description: editingResource ? "Resource updated" : "Resource created"
        });
      } else {
        throw new Error(`HTTP ${response.status}`);
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to save resource", variant: "destructive" });
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this resource?')) return;
    try {
      const response = await fetch(`/api/admin/cc-resources/${id}`, { method: 'DELETE', credentials: 'include' });
      if (response.ok) {
        await fetchResources();
        toast({ title: "Success", description: "Resource deleted" });
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to delete resource", variant: "destructive" });
    }
  };

  const handleToggleStatus = async (resource: CcResource) => {
    const newStatus = resource.status === 'published' ? 'draft' : 'published';
    try {
      const response = await fetch(`/api/admin/cc-resources/${resource.id}`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (response.ok) {
        await fetchResources();
        toast({ title: "Success", description: `Resource ${newStatus === 'published' ? 'published' : 'unpublished'}` });
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to update resource", variant: "destructive" });
    }
  };

  const openEditDialog = (resource: CcResource) => {
    setEditingResource(resource);
    setFormData({
      title: resource.title,
      description: resource.description || '',
      resourceType: resource.resourceType,
      category: resource.category || '',
      content: resource.content || '',
      externalUrl: resource.externalUrl || '',
      status: resource.status,
    });
    setIsDialogOpen(true);
  };

  const resetForm = () => {
    setEditingResource(null);
    setFormData({ title: '', description: '', resourceType: 'guide', category: '', content: '', externalUrl: '', status: 'draft' });
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'guide': return <BookOpen className="w-4 h-4 text-blue-400" />;
      case 'template': return <FileText className="w-4 h-4 text-green-400" />;
      case 'recording': return <Video className="w-4 h-4 text-purple-400" />;
      case 'tool': return <Wrench className="w-4 h-4 text-keplo-accent" />;
      default: return <FileText className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const getTypeBadgeColor = (type: string) => {
    switch (type) {
      case 'guide': return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
      case 'template': return 'bg-green-500/20 text-green-300 border-green-500/30';
      case 'recording': return 'bg-purple-500/20 text-purple-300 border-purple-500/30';
      case 'tool': return 'bg-keplo-accent/20 text-keplo-accent border-keplo-accent/30';
      default: return 'bg-surface-high/20 text-on-surface border-surface-bright/30';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-white">CC Resources</h1>
          <p className="text-on-surface-variant mt-1">Manage guides, templates, recordings, and tools for CC members</p>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={(open) => { setIsDialogOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button variant="accent">
              <Plus className="w-4 h-4 mr-2" />
              New Resource
            </Button>
          </DialogTrigger>

          <DialogContent className="bg-card border-border max-w-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-white">
                {editingResource ? 'Edit Resource' : 'Create New Resource'}
              </DialogTitle>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="title" className="text-on-surface">Title</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  className="bg-surface-low border-surface-bright text-white"
                  placeholder="Resource title"
                  required
                />
              </div>

              <div>
                <Label htmlFor="description" className="text-on-surface">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  className="bg-surface-low border-surface-bright text-white min-h-[60px]"
                  placeholder="Brief description"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="type" className="text-on-surface">Type</Label>
                  <Select value={formData.resourceType} onValueChange={(value) => setFormData(prev => ({ ...prev, resourceType: value }))}>
                    <SelectTrigger className="bg-surface-low border-surface-bright text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-surface-low border-surface-bright">
                      <SelectItem value="guide">Guide</SelectItem>
                      <SelectItem value="template">Template</SelectItem>
                      <SelectItem value="recording">Recording</SelectItem>
                      <SelectItem value="tool">Tool</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="category" className="text-on-surface">Category</Label>
                  <Input
                    id="category"
                    value={formData.category}
                    onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                    className="bg-surface-low border-surface-bright text-white"
                    placeholder="e.g. Marketing, Design"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="content" className="text-on-surface">Content</Label>
                <Textarea
                  id="content"
                  value={formData.content}
                  onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
                  className="bg-surface-low border-surface-bright text-white min-h-[150px]"
                  placeholder="Resource content (supports plain text)"
                />
              </div>

              <div>
                <Label htmlFor="externalUrl" className="text-on-surface">External Link</Label>
                <Input
                  id="externalUrl"
                  value={formData.externalUrl}
                  onChange={(e) => setFormData(prev => ({ ...prev, externalUrl: e.target.value }))}
                  className="bg-surface-low border-surface-bright text-white"
                  placeholder="https://..."
                />
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="published"
                  checked={formData.status === 'published'}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, status: checked ? 'published' : 'draft' }))}
                />
                <Label htmlFor="published" className="text-on-surface">Published</Label>
              </div>

              <div className="flex gap-2 pt-4">
                <Button type="submit" className="flex-1">
                  {editingResource ? 'Update' : 'Create'} Resource
                </Button>
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}
                  className="border-surface-bright text-on-surface hover:bg-surface-low">
                  Cancel
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4">
        {resources.length === 0 ? (
          <Card className="bg-surface-low/50 border-surface-bright">
            <CardContent className="py-12 text-center">
              <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-on-surface-variant">No resources yet</p>
              <p className="text-sm text-muted-foreground mt-1">Create your first resource to get started</p>
            </CardContent>
          </Card>
        ) : (
          resources.map((resource) => (
            <Card key={resource.id} className="bg-surface-low/50 border-surface-bright">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    {getTypeIcon(resource.resourceType)}
                    <CardTitle className="text-white text-lg">{resource.title}</CardTitle>
                    <Badge className={getTypeBadgeColor(resource.resourceType)}>{resource.resourceType}</Badge>
                    {resource.category && (
                      <Badge variant="outline" className="text-on-surface-variant border-surface-bright">
                        {resource.category}
                      </Badge>
                    )}
                    {resource.status === 'published' ? (
                      <Badge variant="outline" className="text-green-400 border-green-400">
                        <Eye className="w-3 h-3 mr-1" /> Published
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-muted-foreground border-surface-bright">
                        <EyeOff className="w-3 h-3 mr-1" /> Draft
                      </Badge>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <Button variant="ghost" size="sm" onClick={() => handleToggleStatus(resource)} className="text-on-surface-variant hover:text-white">
                      {resource.status === 'published' ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => openEditDialog(resource)} className="text-on-surface-variant hover:text-white">
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleDelete(resource.id)} className="text-red-400 hover:text-red-300">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>

              <CardContent>
                {resource.description && <p className="text-on-surface mb-2">{resource.description}</p>}
                {resource.externalUrl && (
                  <a href={resource.externalUrl} target="_blank" rel="noopener noreferrer"
                    className="text-keplo-accent hover:underline text-sm">
                    {resource.externalUrl}
                  </a>
                )}
                <p className="text-xs text-muted-foreground mt-2">
                  Created: {new Date(resource.createdAt).toLocaleString()}
                </p>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};

export default AdminCcResources;
