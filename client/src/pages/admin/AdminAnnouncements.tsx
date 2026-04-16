import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Trash2, Edit, Plus, AlertTriangle, Info, Megaphone, Zap, Eye, EyeOff } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';

interface Announcement {
  id: number;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'critical' | 'update' | 'news';
  targetAudience: 'all' | 'cc_members';
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

const AdminAnnouncements: React.FC = () => {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState<Announcement | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    message: '',
    type: 'info' as const,
    targetAudience: 'all' as 'all' | 'cc_members',
    isActive: true
  });
  const { toast } = useToast();

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const fetchAnnouncements = async () => {
    try {
      const response = await fetch('/api/admin/announcements', {
        credentials: 'include'
      });
      if (response.ok) {
        const data = await response.json();
        setAnnouncements(data);
      }
    } catch (error) {
      console.error('Failed to fetch announcements:', error);
      toast({
        title: "Error",
        description: "Failed to fetch announcements",
        variant: "destructive"
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const url = editingAnnouncement 
        ? `/api/admin/announcements/${editingAnnouncement.id}`
        : '/api/admin/announcements';
      
      const method = editingAnnouncement ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        await fetchAnnouncements();
        setIsDialogOpen(false);
        resetForm();
        toast({
          title: "Success",
          description: editingAnnouncement 
            ? "Announcement updated successfully" 
            : "Announcement created successfully"
        });
      } else {
        const errorText = await response.text();
        console.error('Response error:', response.status, errorText);
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }
    } catch (error) {
      console.error('Failed to save announcement:', error);
      toast({
        title: "Error",
        description: "Failed to save announcement",
        variant: "destructive"
      });
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this announcement?')) {
      return;
    }

    try {
      const response = await fetch(`/api/admin/announcements/${id}`, {
        method: 'DELETE',
        credentials: 'include'
      });

      if (response.ok) {
        await fetchAnnouncements();
        toast({
          title: "Success",
          description: "Announcement deleted successfully"
        });
      }
    } catch (error) {
      console.error('Failed to delete announcement:', error);
      toast({
        title: "Error",
        description: "Failed to delete announcement",
        variant: "destructive"
      });
    }
  };

  const handleToggleActive = async (announcement: Announcement) => {
    try {
      const response = await fetch(`/api/admin/announcements/${announcement.id}`, {
        method: 'PUT',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          ...announcement,
          isActive: !announcement.isActive 
        }),
      });

      if (response.ok) {
        await fetchAnnouncements();
        toast({
          title: "Success",
          description: `Announcement ${!announcement.isActive ? 'activated' : 'deactivated'}`
        });
      }
    } catch (error) {
      console.error('Failed to toggle announcement:', error);
      toast({
        title: "Error",
        description: "Failed to update announcement",
        variant: "destructive"
      });
    }
  };

  const openEditDialog = (announcement: Announcement) => {
    setEditingAnnouncement(announcement);
    setFormData({
      title: announcement.title,
      message: announcement.message,
      type: announcement.type,
      targetAudience: announcement.targetAudience || 'all',
      isActive: announcement.isActive
    });
    setIsDialogOpen(true);
  };

  const resetForm = () => {
    setEditingAnnouncement(null);
    setFormData({
      title: '',
      message: '',
      type: 'info',
      targetAudience: 'all',
      isActive: true
    });
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'critical':
        return <AlertTriangle className="w-4 h-4 text-red-500" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-keplo-accent" />;
      case 'update':
        return <Zap className="w-4 h-4 text-keplo-yellow" />;
      case 'news':
        return <Megaphone className="w-4 h-4 text-blue-500" />;
      default:
        return <Info className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const getTypeBadgeColor = (type: string) => {
    switch (type) {
      case 'critical':
        return 'bg-red-500/20 text-red-300 border-red-500/30';
      case 'warning':
        return 'bg-keplo-accent/20 text-keplo-accent border-keplo-accent/30';
      case 'update':
        return 'bg-keplo-yellow/20 text-keplo-yellow border-keplo-yellow/30';
      case 'news':
        return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
      default:
        return 'bg-surface-high/20 text-on-surface border-surface-bright/30';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-white">Admin Announcements</h1>
          <p className="text-on-surface-variant mt-1">Manage dashboard announcements for all users</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button variant="accent">
              <Plus className="w-4 h-4 mr-2" />
              New Announcement
            </Button>
          </DialogTrigger>
          
          <DialogContent className="bg-card border-border">
            <DialogHeader>
              <DialogTitle className="text-white">
                {editingAnnouncement ? 'Edit Announcement' : 'Create New Announcement'}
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
                  placeholder="Enter announcement title"
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="message" className="text-on-surface">Message</Label>
                <Textarea
                  id="message"
                  value={formData.message}
                  onChange={(e) => setFormData(prev => ({ ...prev, message: e.target.value }))}
                  className="bg-surface-low border-surface-bright text-white min-h-[100px]"
                  placeholder="Enter announcement message"
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="type" className="text-on-surface">Type</Label>
                <Select
                  value={formData.type}
                  onValueChange={(value: any) => setFormData(prev => ({ ...prev, type: value }))}
                >
                  <SelectTrigger className="bg-surface-low border-surface-bright text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-surface-low border-surface-bright">
                    <SelectItem value="info">Info</SelectItem>
                    <SelectItem value="news">News</SelectItem>
                    <SelectItem value="update">Update</SelectItem>
                    <SelectItem value="warning">Warning</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="targetAudience" className="text-on-surface">Target Audience</Label>
                <Select
                  value={formData.targetAudience}
                  onValueChange={(value: any) => setFormData(prev => ({ ...prev, targetAudience: value }))}
                >
                  <SelectTrigger className="bg-surface-low border-surface-bright text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-surface-low border-surface-bright">
                    <SelectItem value="all">All Users</SelectItem>
                    <SelectItem value="cc_members">CC Members Only</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="active"
                  checked={formData.isActive}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isActive: checked }))}
                />
                <Label htmlFor="active" className="text-on-surface">Active</Label>
              </div>
              
              <div className="flex gap-2 pt-4">
                <Button type="submit" className="flex-1">
                  {editingAnnouncement ? 'Update' : 'Create'} Announcement
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsDialogOpen(false)}
                  className="border-surface-bright text-on-surface hover:bg-surface-low"
                >
                  Cancel
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4">
        {announcements.length === 0 ? (
          <Card className="bg-surface-low/50 border-surface-bright">
            <CardContent className="py-12 text-center">
              <Megaphone className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-on-surface-variant">No announcements yet</p>
              <p className="text-sm text-muted-foreground mt-1">Create your first announcement to get started</p>
            </CardContent>
          </Card>
        ) : (
          announcements.map((announcement) => (
            <Card key={announcement.id} className="bg-surface-low/50 border-surface-bright">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    {getIcon(announcement.type)}
                    <CardTitle className="text-white text-lg">{announcement.title}</CardTitle>
                    <Badge className={getTypeBadgeColor(announcement.type)}>
                      {announcement.type}
                    </Badge>
                    {announcement.targetAudience === 'cc_members' && (
                      <Badge variant="outline" className="text-purple-400 border-purple-400">
                        CC Only
                      </Badge>
                    )}
                    {announcement.isActive ? (
                      <Badge variant="outline" className="text-green-400 border-green-400">
                        <Eye className="w-3 h-3 mr-1" />
                        Active
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-muted-foreground border-surface-bright">
                        <EyeOff className="w-3 h-3 mr-1" />
                        Inactive
                      </Badge>
                    )}
                  </div>
                  
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleToggleActive(announcement)}
                      className="text-on-surface-variant hover:text-white"
                    >
                      {announcement.isActive ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openEditDialog(announcement)}
                      className="text-on-surface-variant hover:text-white"
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(announcement.id)}
                      className="text-red-400 hover:text-red-300"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              
              <CardContent>
                <p className="text-on-surface mb-3">{announcement.message}</p>
                <p className="text-xs text-muted-foreground">
                  Created: {new Date(announcement.createdAt).toLocaleString()}
                  {announcement.updatedAt !== announcement.createdAt && (
                    <span className="ml-4">
                      Updated: {new Date(announcement.updatedAt).toLocaleString()}
                    </span>
                  )}
                </p>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};

export default AdminAnnouncements;