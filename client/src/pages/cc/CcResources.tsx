import { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import CcLayout from '@/components/layout/CcLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import {
  Search, BookOpen, FileText, Video, Wrench, Bookmark, BookmarkCheck,
  ExternalLink, ArrowLeft, Filter, X
} from 'lucide-react';
import { useLocation } from 'wouter';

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

interface CcBookmark {
  id: number;
  userId: string;
  resourceId: number;
  createdAt: string;
}

const TYPE_OPTIONS = ['guide', 'template', 'recording', 'tool'];

export default function CcResources() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [showSaved, setShowSaved] = useState(false);
  const [selectedResource, setSelectedResource] = useState<CcResource | null>(null);

  const { data: resources = [], isLoading } = useQuery<CcResource[]>({
    queryKey: ['/api/cc/resources'],
  });

  const { data: bookmarks = [] } = useQuery<CcBookmark[]>({
    queryKey: ['/api/cc/bookmarks'],
  });

  const bookmarkMutation = useMutation({
    mutationFn: async (resourceId: number) => {
      const res = await apiRequest('POST', `/api/cc/bookmarks/${resourceId}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/cc/bookmarks'] });
    },
  });

  useEffect(() => {
    apiRequest('POST', '/api/cc/mark-seen').catch(() => {});
    queryClient.invalidateQueries({ queryKey: ['/api/cc/whats-new'] });
  }, []);

  const bookmarkedIds = new Set(bookmarks.map(b => b.resourceId));
  const categories = [...new Set(resources.map(r => r.category).filter(Boolean))] as string[];

  const filtered = resources.filter(r => {
    if (search && !r.title.toLowerCase().includes(search.toLowerCase()) &&
        !(r.description || '').toLowerCase().includes(search.toLowerCase())) return false;
    if (typeFilter && r.resourceType !== typeFilter) return false;
    if (categoryFilter && r.category !== categoryFilter) return false;
    if (showSaved && !bookmarkedIds.has(r.id)) return false;
    return true;
  });

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'guide': return <BookOpen className="w-5 h-5 text-blue-400" />;
      case 'template': return <FileText className="w-5 h-5 text-green-400" />;
      case 'recording': return <Video className="w-5 h-5 text-purple-400" />;
      case 'tool': return <Wrench className="w-5 h-5 text-keplo-accent" />;
      default: return <FileText className="w-5 h-5" />;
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

  if (selectedResource) {
    return (
      <CcLayout>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Button variant="ghost" onClick={() => setSelectedResource(null)} className="text-on-surface-variant hover:text-foreground mb-6">
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to Resources
          </Button>

          <div className="flex items-center gap-3 mb-4">
            {getTypeIcon(selectedResource.resourceType)}
            <h1 className="text-2xl font-bold text-foreground">{selectedResource.title}</h1>
            <Badge className={getTypeBadgeColor(selectedResource.resourceType)}>{selectedResource.resourceType}</Badge>
            {selectedResource.category && (
              <Badge variant="outline" className="text-on-surface-variant border-surface-bright">{selectedResource.category}</Badge>
            )}
          </div>

          {selectedResource.description && (
            <p className="text-on-surface mb-6">{selectedResource.description}</p>
          )}

          <div className="flex items-center gap-3 mb-6">
            <Button
              variant="outline"
              size="sm"
              onClick={() => bookmarkMutation.mutate(selectedResource.id)}
              className={bookmarkedIds.has(selectedResource.id)
                ? "border-keplo-accent text-keplo-accent"
                : "border-surface-bright text-on-surface-variant hover:text-foreground"}
            >
              {bookmarkedIds.has(selectedResource.id)
                ? <><BookmarkCheck className="w-4 h-4 mr-1" /> Saved</>
                : <><Bookmark className="w-4 h-4 mr-1" /> Save</>}
            </Button>

            {selectedResource.externalUrl && (
              <a href={selectedResource.externalUrl} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" size="sm" className="border-surface-bright text-on-surface-variant hover:text-foreground">
                  <ExternalLink className="w-4 h-4 mr-1" /> Open Link
                </Button>
              </a>
            )}
          </div>

          {selectedResource.content && (
            <Card className="bg-surface-low/50 border-surface-bright">
              <CardContent className="p-6">
                <div className="text-on-surface whitespace-pre-wrap leading-relaxed">
                  {selectedResource.content}
                </div>
              </CardContent>
            </Card>
          )}

          <p className="text-sm text-muted-foreground mt-4">
            Published: {new Date(selectedResource.createdAt).toLocaleDateString()}
          </p>
        </div>
      </CcLayout>
    );
  }

  return (
    <CcLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-foreground mb-2">Resources</h1>
          <p className="text-on-surface-variant">Guides, templates, recordings, and tools for Conversion Club members</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 mb-8">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search resources..."
              className="pl-10 bg-surface-low border-surface-bright text-foreground"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-8">
          <Button
            variant={showSaved ? "default" : "outline"}
            size="sm"
            onClick={() => setShowSaved(!showSaved)}
            className={showSaved ? "" : "border-surface-bright text-on-surface-variant hover:text-foreground"}
          >
            <BookmarkCheck className="w-3.5 h-3.5 mr-1" /> Saved
          </Button>

          {TYPE_OPTIONS.map(type => (
            <Button
              key={type}
              variant={typeFilter === type ? "default" : "outline"}
              size="sm"
              onClick={() => setTypeFilter(typeFilter === type ? null : type)}
              className={typeFilter === type ? "" : "border-surface-bright text-on-surface-variant hover:text-foreground"}
            >
              {type.charAt(0).toUpperCase() + type.slice(1)}
            </Button>
          ))}

          {categories.map(cat => (
            <Button
              key={cat}
              variant={categoryFilter === cat ? "default" : "outline"}
              size="sm"
              onClick={() => setCategoryFilter(categoryFilter === cat ? null : cat)}
              className={categoryFilter === cat ? "" : "border-surface-bright text-on-surface-variant hover:text-foreground"}
            >
              {cat}
            </Button>
          ))}

          {(typeFilter || categoryFilter || showSaved || search) && (
            <Button variant="ghost" size="sm" onClick={() => { setTypeFilter(null); setCategoryFilter(null); setShowSaved(false); setSearch(''); }}
              className="text-muted-foreground hover:text-foreground">
              <X className="w-3.5 h-3.5 mr-1" /> Clear
            </Button>
          )}
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-on-surface-variant">Loading resources...</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12">
            <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-on-surface-variant">
              {search || typeFilter || categoryFilter || showSaved
                ? 'No resources match your filters'
                : 'No resources available yet'}
            </p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map(resource => (
              <Card
                key={resource.id}
                className="bg-surface-low/50 border-surface-bright hover:border-keplo-accent/40 transition-colors cursor-pointer group"
                onClick={() => setSelectedResource(resource)}
              >
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-2">
                      {getTypeIcon(resource.resourceType)}
                      <Badge className={`text-xs ${getTypeBadgeColor(resource.resourceType)}`}>{resource.resourceType}</Badge>
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); bookmarkMutation.mutate(resource.id); }}
                      className="text-muted-foreground hover:text-keplo-accent transition-colors"
                    >
                      {bookmarkedIds.has(resource.id)
                        ? <BookmarkCheck className="w-4 h-4 text-keplo-accent" />
                        : <Bookmark className="w-4 h-4" />}
                    </button>
                  </div>
                  <h3 className="text-foreground font-semibold mb-3 group-hover:text-keplo-accent transition-colors line-clamp-2">
                    {resource.title}
                  </h3>
                  {resource.description && (
                    <p className="text-on-surface-variant text-sm line-clamp-2 mb-4">{resource.description}</p>
                  )}
                  <div className="flex items-center justify-between">
                    {resource.category && (
                      <Badge variant="outline" className="text-xs text-on-surface-variant border-surface-bright">
                        {resource.category}
                      </Badge>
                    )}
                    <span className="text-xs text-muted-foreground ml-auto">
                      {new Date(resource.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </CcLayout>
  );
}
