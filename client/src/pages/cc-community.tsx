import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'wouter';
import { MessageSquare, Users, Plus, Clock, TrendingUp, ChevronUp, ChevronDown, Eye, Pin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import CcLayout from '@/components/layout/CcLayout';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import { CC_FORUM_CATEGORY_LABELS } from '@shared/schema';

interface ForumPost {
  id: number;
  title: string;
  content: string;
  category: string;
  userId: string;
  author: { id: string; name: string; email: string; profileImageUrl?: string | null } | null;
  viewCount: number;
  upvotes: number;
  downvotes: number;
  userVoteType: 'up' | 'down' | null;
  isPinned: boolean;
  isLocked: boolean;
  createdAt: string;
}

const CATEGORY_COLORS: Record<string, string> = {
  'listing-images': 'bg-green-500/10 text-green-500',
  'copy-content': 'bg-purple-500/10 text-purple-500',
  'ab-testing': 'bg-blue-500/10 text-blue-500',
  'data-analytics': 'bg-cyan-500/10 text-cyan-500',
  'general-discussion': 'bg-gray-500/10 text-gray-400',
  'wins-case-studies': 'bg-amber-500/10 text-amber-500',
};

function formatRelativeDate(dateString: string) {
  const diffMs = Date.now() - new Date(dateString).getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffHours / 24);
  if (diffHours < 1) return 'Just now';
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(dateString).toLocaleDateString();
}

function stripMarkdown(text: string): string {
  return text
    .replace(/!\[.*?\]\(.*?\)/g, '')
    .replace(/\[([^\]]*)\]\(.*?\)/g, '$1')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    .replace(/^#+\s/gm, '')
    .replace(/^[-*]\s/gm, '')
    .replace(/\n{2,}/g, ' ')
    .replace(/\n/g, ' ')
    .trim();
}

function getPreviewSnippet(content: string, maxLength = 150): string {
  const stripped = stripMarkdown(content);
  if (stripped.length <= maxLength) return stripped;
  return stripped.substring(0, maxLength).trim() + '...';
}

function getInitials(name: string): string {
  const parts = name.split(' ').filter(Boolean);
  return parts.map(p => p[0]).join('').toUpperCase().substring(0, 2) || '?';
}

function PostCardSkeleton() {
  return (
    <Card className="keplo-card p-4">
      <div className="flex items-start gap-4">
        <div className="flex flex-col items-center gap-1 min-w-[50px]">
          <Skeleton className="h-5 w-5 rounded" />
          <Skeleton className="h-4 w-6" />
          <Skeleton className="h-5 w-5 rounded" />
        </div>
        <div className="flex-1 space-y-3">
          <div className="flex items-center gap-2">
            <Skeleton className="h-5 w-16 rounded-full" />
            <Skeleton className="h-5 w-24 rounded-full" />
          </div>
          <Skeleton className="h-6 w-4/5" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/5" />
          <div className="flex gap-4 pt-1">
            <Skeleton className="h-3 w-3 rounded-full" />
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-3 w-12" />
          </div>
        </div>
      </div>
    </Card>
  );
}

export default function CcCommunity() {
  const { user } = useAuth();
  const [category, setCategory] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'popular' | 'trending'>('recent');

  const { data: posts, isLoading, error } = useQuery<ForumPost[]>({
    queryKey: ['/api/forum/posts', category],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (category !== 'all') params.append('category', category);
      const response = await fetch(`/api/forum/posts?${params}`, { credentials: 'include' });
      if (response.status === 403) throw new Error('CC_MEMBERSHIP_REQUIRED');
      if (!response.ok) throw new Error('Failed to fetch posts');
      return response.json();
    },
  });

  if (error?.message === 'CC_MEMBERSHIP_REQUIRED') {
    return (
      <CcLayout>
        <div className="max-w-lg mx-auto py-12 px-4 text-center">
          <Card className="keplo-card p-12">
            <Users className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
            <h2 className="text-2xl font-bold text-foreground mb-2">Conversion Club Members Only</h2>
            <p className="text-on-surface-variant mb-6">The community forum is exclusively available to active Conversion Club members.</p>
            <Link href="/">
              <Button variant="default">Back to Dashboard</Button>
            </Link>
          </Card>
        </div>
      </CcLayout>
    );
  }

  const sortedPosts = posts ? [...posts].sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    if (sortBy === 'recent') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    if (sortBy === 'popular') return (b.upvotes - b.downvotes) - (a.upvotes - a.downvotes);
    const scoreA = (a.upvotes - a.downvotes + 1) / (Date.now() - new Date(a.createdAt).getTime());
    const scoreB = (b.upvotes - b.downvotes + 1) / (Date.now() - new Date(b.createdAt).getTime());
    return scoreB - scoreA;
  }) : [];

  return (
    <CcLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Community</h1>
            <p className="text-on-surface-variant">Conversion Club member discussions</p>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/cc/community/members">
              <Button variant="outline" size="sm">
                <Users className="mr-2 h-4 w-4" />
                Members
              </Button>
            </Link>
            <Link href="/cc/community/new">
              <Button variant="default">
                <Plus className="mr-2 h-4 w-4" />
                New Post
              </Button>
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-4 mb-8">
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {Object.entries(CC_FORUM_CATEGORY_LABELS).map(([key, label]) => (
                <SelectItem key={key} value={key}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={sortBy} onValueChange={(v) => setSortBy(v as any)}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="recent"><span className="flex items-center gap-2"><Clock className="h-3 w-3" />Recent</span></SelectItem>
              <SelectItem value="popular"><span className="flex items-center gap-2"><ChevronUp className="h-3 w-3" />Popular</span></SelectItem>
              <SelectItem value="trending"><span className="flex items-center gap-2"><TrendingUp className="h-3 w-3" />Trending</span></SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-4">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <PostCardSkeleton key={i} />
            ))
          ) : sortedPosts.length === 0 ? (
            <Card className="keplo-card p-12 text-center">
              <MessageSquare className="h-12 w-12 mx-auto opacity-50 text-muted-foreground" />
              <p className="text-lg font-medium text-foreground mt-4">No posts yet</p>
              <p className="text-sm text-on-surface-variant">Be the first to start a discussion!</p>
              <Link href="/cc/community/new">
                <Button variant="default" className="mt-4"><Plus className="mr-2 h-4 w-4" />Create First Post</Button>
              </Link>
            </Card>
          ) : (
            sortedPosts.map((post) => (
              <Link key={post.id} href={`/cc/community/post/${post.id}`}>
                <Card className="keplo-card p-5 hover:border-primary/30 transition-colors cursor-pointer">
                  <div className="flex items-start gap-4">
                    <div className="flex flex-col items-center gap-1 min-w-[50px]">
                      <ChevronUp className={cn("h-5 w-5", post.userVoteType === 'up' && "text-primary")} />
                      <span className="text-sm font-medium">{post.upvotes - post.downvotes}</span>
                      <ChevronDown className={cn("h-5 w-5", post.userVoteType === 'down' && "text-red-500")} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        {post.isPinned && <Badge className="bg-primary text-primary-foreground"><Pin className="h-3 w-3 mr-1" />Pinned</Badge>}
                        {post.isLocked && <Badge variant="secondary">Locked</Badge>}
                        <Badge className={cn("text-xs", CATEGORY_COLORS[post.category] || 'bg-gray-500/10 text-gray-400')}>
                          {CC_FORUM_CATEGORY_LABELS[post.category] || post.category}
                        </Badge>
                      </div>
                      <h3 className="text-lg font-semibold line-clamp-2 text-foreground">{post.title}</h3>
                      <p className="text-sm text-on-surface-variant mt-1">{getPreviewSnippet(post.content)}</p>
                      {getPreviewSnippet(post.content).endsWith('...') && (
                        <span className="text-xs text-primary mt-0.5 inline-block">Read more</span>
                      )}
                      <div className="flex items-center gap-3 text-sm text-muted-foreground mt-2">
                        <div className="flex items-center gap-1.5">
                          <Avatar className="h-4 w-4">
                            <AvatarImage src={post.author?.profileImageUrl || undefined} />
                            <AvatarFallback className="bg-primary/20 text-primary text-[8px]">{getInitials(post.author?.name || 'A')}</AvatarFallback>
                          </Avatar>
                          <span>{post.author?.name || 'Anonymous'}</span>
                        </div>
                        <span>·</span>
                        <span>{formatRelativeDate(post.createdAt)}</span>
                        <span>·</span>
                        <span className="flex items-center gap-1"><Eye className="h-3 w-3" />{post.viewCount}</span>
                      </div>
                    </div>
                  </div>
                </Card>
              </Link>
            ))
          )}
        </div>
      </div>
    </CcLayout>
  );
}
