import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { ArrowLeft, Send, Plus, X, Link as LinkIcon, Image as ImageIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

export function CreatePostForm() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('general');
  const [links, setLinks] = useState<string[]>([]);
  const [newLink, setNewLink] = useState('');
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [newImageUrl, setNewImageUrl] = useState('');

  const createPostMutation = useMutation({
    mutationFn: async (data: {
      title: string;
      content: string;
      category: string;
      links: string[];
      imageUrls: string[];
    }) => {
      const response = await apiRequest('POST', '/api/forum/posts', data);
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Post created",
        description: "Your post has been published successfully."
      });
      setLocation(`/forum/post/${data.id}`);
    },
    onError: (error: any) => {
      toast({
        title: "Failed to create post",
        description: error.message || "Something went wrong",
        variant: "destructive"
      });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!title.trim() || !content.trim()) {
      toast({
        title: "Missing information",
        description: "Please provide both title and content for your post",
        variant: "destructive"
      });
      return;
    }

    createPostMutation.mutate({
      title,
      content,
      category,
      links,
      imageUrls
    });
  };

  const addLink = () => {
    if (newLink.trim()) {
      // Basic URL validation
      try {
        new URL(newLink);
        setLinks([...links, newLink]);
        setNewLink('');
      } catch {
        toast({
          title: "Invalid URL",
          description: "Please enter a valid URL",
          variant: "destructive"
        });
      }
    }
  };

  const removeLink = (index: number) => {
    setLinks(links.filter((_, i) => i !== index));
  };

  const addImageUrl = () => {
    if (newImageUrl.trim()) {
      // Basic URL validation
      try {
        new URL(newImageUrl);
        setImageUrls([...imageUrls, newImageUrl]);
        setNewImageUrl('');
      } catch {
        toast({
          title: "Invalid URL",
          description: "Please enter a valid image URL",
          variant: "destructive"
        });
      }
    }
  };

  const removeImageUrl = (index: number) => {
    setImageUrls(imageUrls.filter((_, i) => i !== index));
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Create New Post</h1>
        <Button 
          variant="ghost"
          onClick={() => setLocation('/polls#forum')}
          data-testid="button-back"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Forum
        </Button>
      </div>

      {/* Form */}
      <Card className="keplo-card p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Title */}
          <div>
            <Label htmlFor="title" className="text-white">Title *</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter a descriptive title for your post"
              className="keplo-input mt-2"
              required
              data-testid="input-title"
            />
          </div>

          {/* Category */}
          <div>
            <Label htmlFor="category" className="text-white">Category</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="keplo-input mt-2" data-testid="select-category">
                <SelectValue placeholder="Select a category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="general">General Discussion</SelectItem>
                <SelectItem value="product-feedback">Product Feedback</SelectItem>
                <SelectItem value="image-testing">Image Testing</SelectItem>
                <SelectItem value="feature-request">Feature Requests</SelectItem>
                <SelectItem value="help">Help & Support</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Content */}
          <div>
            <Label htmlFor="content" className="text-white">Content *</Label>
            <Textarea
              id="content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Share your thoughts, ideas, or questions..."
              className="keplo-input mt-2 min-h-[200px]"
              required
              data-testid="textarea-content"
            />
          </div>

          {/* Links */}
          <div>
            <Label className="text-white flex items-center gap-2">
              <LinkIcon className="h-4 w-4" />
              Links (optional)
            </Label>
            <div className="mt-2 space-y-2">
              {links.map((link, index) => (
                <div key={index} className="flex items-center gap-2" data-testid={`link-item-${index}`}>
                  <Input 
                    value={link}
                    readOnly
                    className="keplo-input flex-1"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => removeLink(index)}
                    data-testid={`button-remove-link-${index}`}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <div className="flex items-center gap-2">
                <Input
                  value={newLink}
                  onChange={(e) => setNewLink(e.target.value)}
                  placeholder="https://example.com"
                  className="keplo-input flex-1"
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addLink();
                    }
                  }}
                  data-testid="input-new-link"
                />
                <Button
                  type="button"
                  size="sm"
                  onClick={addLink}
                  disabled={!newLink.trim()}
                  data-testid="button-add-link"
                >
                  <Plus className="h-4 w-4" />
                  Add
                </Button>
              </div>
            </div>
          </div>

          {/* Image URLs */}
          <div>
            <Label className="text-white flex items-center gap-2">
              <ImageIcon className="h-4 w-4" />
              Image URLs (optional)
            </Label>
            <p className="text-xs text-on-surface-variant mt-1">
              Add URLs to images to include in your post
            </p>
            <div className="mt-2 space-y-2">
              {imageUrls.map((url, index) => (
                <div key={index} className="space-y-2" data-testid={`image-item-${index}`}>
                  <div className="flex items-center gap-2">
                    <Input 
                      value={url}
                      readOnly
                      className="keplo-input flex-1"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => removeImageUrl(index)}
                      data-testid={`button-remove-image-${index}`}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                  <img 
                    src={url}
                    alt={`Preview ${index + 1}`}
                    className="max-h-32 rounded-lg"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                </div>
              ))}
              <div className="flex items-center gap-2">
                <Input
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  placeholder="https://example.com/image.jpg"
                  className="keplo-input flex-1"
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addImageUrl();
                    }
                  }}
                  data-testid="input-new-image"
                />
                <Button
                  type="button"
                  size="sm"
                  onClick={addImageUrl}
                  disabled={!newImageUrl.trim()}
                  data-testid="button-add-image"
                >
                  <Plus className="h-4 w-4" />
                  Add
                </Button>
              </div>
            </div>
          </div>

          {/* Submit buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
            <Button
              type="button"
              variant="outline"
              onClick={() => setLocation('/polls#forum')}
              data-testid="button-cancel"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="accent"
              disabled={createPostMutation.isPending || !title.trim() || !content.trim()}
              data-testid="button-submit"
            >
              <Send className="mr-2 h-4 w-4" />
              {createPostMutation.isPending ? 'Creating...' : 'Create Post'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}