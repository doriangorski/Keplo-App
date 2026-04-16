import { useState, useRef } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { ArrowLeft, Send, Plus, X, Link as LinkIcon, Image as ImageIcon, Upload, Bold, Italic, List, LinkIcon as LinkToolIcon, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import CcLayout from '@/components/layout/CcLayout';
import { CC_FORUM_CATEGORY_LABELS } from '@shared/schema';
import Markdown from 'react-markdown';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

function MarkdownToolbar({ textareaRef, value, onChange }: { textareaRef: React.RefObject<HTMLTextAreaElement | null>; value: string; onChange: (v: string) => void }) {
  const insertMarkdown = (before: string, after: string = '') => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = value.substring(start, end);
    const newText = value.substring(0, start) + before + (selected || 'text') + after + value.substring(end);
    onChange(newText);
    setTimeout(() => {
      textarea.focus();
      const cursorPos = start + before.length + (selected || 'text').length + after.length;
      textarea.setSelectionRange(cursorPos, cursorPos);
    }, 0);
  };

  return (
    <div className="flex items-center gap-1 p-1 border-b border-border bg-muted/30 rounded-t-md">
      <Button type="button" size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => insertMarkdown('**', '**')} title="Bold">
        <Bold className="h-3.5 w-3.5" />
      </Button>
      <Button type="button" size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => insertMarkdown('*', '*')} title="Italic">
        <Italic className="h-3.5 w-3.5" />
      </Button>
      <Button type="button" size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => insertMarkdown('[', '](url)')} title="Link">
        <LinkToolIcon className="h-3.5 w-3.5" />
      </Button>
      <Button type="button" size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => insertMarkdown('\n- ', '')} title="List">
        <List className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}

export default function CcCommunityNew() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('general-discussion');
  const [links, setLinks] = useState<string[]>([]);
  const [newLink, setNewLink] = useState('');
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const contentRef = useRef<HTMLTextAreaElement>(null);

  const createPostMutation = useMutation({
    mutationFn: async (data: { title: string; content: string; category: string; links: string[]; imageUrls: string[] }) => {
      const response = await apiRequest('POST', '/api/forum/posts', data);
      return response.json();
    },
    onSuccess: (data) => {
      toast({ title: "Post created" });
      setLocation(`/cc/community/post/${data.id}`);
    },
    onError: (error: any) => {
      toast({ title: "Failed to create post", description: error.message, variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      toast({ title: "Missing information", description: "Please provide both title and content", variant: "destructive" });
      return;
    }
    createPostMutation.mutate({ title, content, category, links, imageUrls });
  };

  const addLink = () => {
    if (newLink.trim()) {
      try { new URL(newLink); setLinks([...links, newLink]); setNewLink(''); }
      catch { toast({ title: "Invalid URL", variant: "destructive" }); }
    }
  };

  const handleImageUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setIsUploading(true);
    try {
      for (const file of Array.from(files)) {
        const formData = new FormData();
        formData.append('image', file);
        const response = await fetch('/api/forum/upload-image', {
          method: 'POST',
          credentials: 'include',
          body: formData,
        });
        if (!response.ok) {
          const err = await response.json();
          throw new Error(err.message || 'Upload failed');
        }
        const data = await response.json();
        setImageUrls(prev => [...prev, data.url]);
      }
      toast({ title: "Image uploaded" });
    } catch (error: any) {
      toast({ title: "Upload failed", description: error.message, variant: "destructive" });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <CcLayout>
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-foreground">Create New Post</h1>
          <Button variant="ghost" size="sm" onClick={() => setLocation('/cc/community')}>
            <ArrowLeft className="mr-2 h-4 w-4" />Back
          </Button>
        </div>

        <Card className="keplo-card p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <Label htmlFor="title">Title *</Label>
              <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Enter a descriptive title" className="mt-2" required />
            </div>

            <div>
              <Label htmlFor="category">Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="mt-2">
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(CC_FORUM_CATEGORY_LABELS).map(([key, label]) => (
                    <SelectItem key={key} value={key}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="content">Content * <span className="text-xs text-muted-foreground ml-1">Supports markdown formatting</span></Label>
              <Tabs defaultValue="write" className="mt-2">
                <TabsList className="h-8">
                  <TabsTrigger value="write" className="text-xs">Write</TabsTrigger>
                  <TabsTrigger value="preview" className="text-xs">Preview</TabsTrigger>
                </TabsList>
                <TabsContent value="write" className="mt-2">
                  <div className="border border-border rounded-md">
                    <MarkdownToolbar textareaRef={contentRef} value={content} onChange={setContent} />
                    <Textarea
                      ref={contentRef}
                      id="content"
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      placeholder="Share your thoughts... (supports **bold**, *italic*, [links](url), and - lists)"
                      className="min-h-[200px] border-0 rounded-t-none focus-visible:ring-0"
                      required
                    />
                  </div>
                </TabsContent>
                <TabsContent value="preview" className="mt-2">
                  <div className="min-h-[200px] p-4 border border-border rounded-md prose dark:prose-invert prose-sm max-w-none">
                    {content ? (
                      <Markdown>{content}</Markdown>
                    ) : (
                      <p className="text-muted-foreground italic">Nothing to preview yet...</p>
                    )}
                  </div>
                </TabsContent>
              </Tabs>
            </div>

            <div>
              <Label className="flex items-center gap-2"><LinkIcon className="h-4 w-4" />Links (optional)</Label>
              <div className="mt-2 space-y-2">
                {links.map((link, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Input value={link} readOnly className="flex-1" />
                    <Button type="button" size="sm" variant="ghost" onClick={() => setLinks(links.filter((_, j) => j !== i))}><X className="h-4 w-4" /></Button>
                  </div>
                ))}
                <div className="flex items-center gap-2">
                  <Input value={newLink} onChange={(e) => setNewLink(e.target.value)} placeholder="https://..." className="flex-1"
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addLink(); } }} />
                  <Button type="button" size="sm" variant="outline" onClick={addLink} disabled={!newLink.trim()}><Plus className="h-4 w-4" /></Button>
                </div>
              </div>
            </div>

            <div>
              <Label className="flex items-center gap-2"><ImageIcon className="h-4 w-4" />Images (optional)</Label>
              <div className="mt-2 space-y-3">
                {imageUrls.length > 0 && (
                  <div className="flex gap-3 flex-wrap">
                    {imageUrls.map((url, i) => (
                      <div key={i} className="relative group">
                        <img src={url} alt={`Upload ${i + 1}`} className="h-24 w-24 object-cover rounded-lg border border-border" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                        <button
                          type="button"
                          onClick={() => setImageUrls(imageUrls.filter((_, j) => j !== i))}
                          className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="hidden"
                  onChange={(e) => handleImageUpload(e.target.files)}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                >
                  {isUploading ? (
                    <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Uploading...</>
                  ) : (
                    <><Upload className="mr-2 h-4 w-4" />Upload Images</>
                  )}
                </Button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
              <Button type="button" variant="outline" onClick={() => setLocation('/cc/community')}>Cancel</Button>
              <Button type="submit" disabled={createPostMutation.isPending || !title.trim() || !content.trim()}>
                <Send className="mr-2 h-4 w-4" />{createPostMutation.isPending ? 'Creating...' : 'Create Post'}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </CcLayout>
  );
}
