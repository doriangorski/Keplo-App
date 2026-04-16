import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'wouter';
import { MessageSquare, Eye, ChevronUp, ChevronDown, Plus, Clock, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface ForumPost {
  id: number;
  title: string;
  content: string;
  category: string;
  userId: string;
  author: {
    id: string;
    name: string;
    email: string;
  } | null;
  viewCount: number;
  upvotes: number;
  downvotes: number;
  userVoteType: 'up' | 'down' | null;
  isPinned: boolean;
  isLocked: boolean;
  createdAt: string;
  updatedAt: string;
}

export function ForumPostList() {
  const [category, setCategory] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'popular' | 'trending'>('recent');
  
  const { data: posts, isLoading } = useQuery<ForumPost[]>({
    queryKey: ['/api/forum/posts', category],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (category !== 'all') {
        params.append('category', category);
      }
      const response = await fetch(`/api/forum/posts?${params}`, {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Failed to fetch posts');
      return response.json();
    }
  });

  const sortedPosts = posts ? [...posts].sort((a, b) => {
    if (sortBy === 'recent') {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    } else if (sortBy === 'popular') {
      return (b.upvotes - b.downvotes) - (a.upvotes - a.downvotes);
    } else {
      // Trending: combination of recency and popularity
      const scoreA = (a.upvotes - a.downvotes) / (Date.now() - new Date(a.createdAt).getTime());
      const scoreB = (b.upvotes - b.downvotes) / (Date.now() - new Date(b.createdAt).getTime());
      return scoreB - scoreA;
    }
  }) : [];

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffHours < 1) return 'Just now';
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const getCategoryColor = (cat: string) => {
    const colors: Record<string, string> = {
      general: 'bg-blue-500/10 text-blue-500',
      'product-feedback': 'bg-purple-500/10 text-purple-500',
      'image-testing': 'bg-green-500/10 text-green-500',
      'feature-request': 'bg-keplo-accent/10 text-keplo-accent',
      help: 'bg-red-500/10 text-red-500'
    };
    return colors[cat] || 'bg-surface-high/10 text-muted-foreground';
  };

  return (
    <div className="space-y-6">
      {/* Filters and Controls */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="w-[180px] keplo-input" data-testid="select-category-filter">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              <SelectItem value="general">General Discussion</SelectItem>
              <SelectItem value="product-feedback">Product Feedback</SelectItem>
              <SelectItem value="image-testing">Image Testing</SelectItem>
              <SelectItem value="feature-request">Feature Requests</SelectItem>
              <SelectItem value="help">Help & Support</SelectItem>
            </SelectContent>
          </Select>

          <Select value={sortBy} onValueChange={(v) => setSortBy(v as any)}>
            <SelectTrigger className="w-[140px] keplo-input" data-testid="select-sort-filter">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="recent">
                <div className="flex items-center gap-2">
                  <Clock className="h-3 w-3" />
                  Recent
                </div>
              </SelectItem>
              <SelectItem value="popular">
                <div className="flex items-center gap-2">
                  <ChevronUp className="h-3 w-3" />
                  Popular
                </div>
              </SelectItem>
              <SelectItem value="trending">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-3 w-3" />
                  Trending
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Link href="/forum/new">
          <Button variant="accent" data-testid="button-new-post">
            <Plus className="mr-2 h-4 w-4" />
            New Post
          </Button>
        </Link>
      </div>

      {/* Posts List */}
      <div className="space-y-3">
        {isLoading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <Card key={i} className="keplo-card p-4">
              <div className="space-y-3">
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <div className="flex gap-4">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-4 w-20" />
                </div>
              </div>
            </Card>
          ))
        ) : sortedPosts.length === 0 ? (
          <Card className="keplo-card p-12 text-center">
            <div className="text-muted-foreground space-y-4">
              <MessageSquare className="h-12 w-12 mx-auto opacity-50" />
              <p className="text-lg font-medium">No posts yet</p>
              <p className="text-sm">Be the first to start a discussion!</p>
              <Link href="/forum/new">
                <Button variant="accent">
                  <Plus className="mr-2 h-4 w-4" />
                  Create First Post
                </Button>
              </Link>
            </div>
          </Card>
        ) : (
          sortedPosts.map((post) => (
            <Link key={post.id} href={`/forum/post/${post.id}`}>
              <Card className="keplo-card p-4 hover:border-[var(--keplo-accent)]/30 transition-colors cursor-pointer" data-testid={`card-post-${post.id}`}>
                <div className="flex items-start gap-4">
                  {/* Vote Section */}
                  <div className="flex flex-col items-center gap-1 min-w-[50px]">
                    <button 
                      className={cn(
                        "p-1 rounded hover:bg-surface-low/5",
                        post.userVoteType === 'up' && "text-[var(--keplo-accent)]"
                      )}
                      onClick={(e) => e.preventDefault()}
                      data-testid={`button-upvote-${post.id}`}
                    >
                      <ChevronUp className="h-5 w-5" />
                    </button>
                    <span className="text-sm font-medium" data-testid={`text-score-${post.id}`}>
                      {post.upvotes - post.downvotes}
                    </span>
                    <button 
                      className={cn(
                        "p-1 rounded hover:bg-surface-low/5",
                        post.userVoteType === 'down' && "text-red-500"
                      )}
                      onClick={(e) => e.preventDefault()}
                      data-testid={`button-downvote-${post.id}`}
                    >
                      <ChevronDown className="h-5 w-5" />
                    </button>
                  </div>

                  {/* Post Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          {post.isPinned && (
                            <Badge className="bg-[var(--keplo-accent)] text-black" data-testid={`badge-pinned-${post.id}`}>
                              Pinned
                            </Badge>
                          )}
                          {post.isLocked && (
                            <Badge variant="secondary" data-testid={`badge-locked-${post.id}`}>
                              Locked
                            </Badge>
                          )}
                          <Badge className={cn("text-xs", getCategoryColor(post.category))} data-testid={`badge-category-${post.id}`}>
                            {post.category}
                          </Badge>
                        </div>
                        
                        <h3 className="text-lg font-semibold line-clamp-2" data-testid={`text-title-${post.id}`}>
                          {post.title}
                        </h3>
                        
                        <p className="text-sm text-on-surface-variant line-clamp-2" data-testid={`text-content-${post.id}`}>
                          {post.content}
                        </p>

                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <span data-testid={`text-author-${post.id}`}>
                            by {post.author?.name || 'Anonymous'}
                          </span>
                          <span>•</span>
                          <span data-testid={`text-time-${post.id}`}>
                            {formatDate(post.createdAt)}
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-1" data-testid={`text-views-${post.id}`}>
                            <Eye className="h-3 w-3" />
                            {post.viewCount}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}