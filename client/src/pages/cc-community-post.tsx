import { useState, useRef } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useParams, Link } from 'wouter';
import { ChevronUp, ChevronDown, ArrowLeft, Edit, Trash, Reply, Send, Flag, Lock, Pin, Bold, Italic, List, LinkIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { queryClient, apiRequest } from '@/lib/queryClient';
import CcLayout from '@/components/layout/CcLayout';
import { useAuth } from '@/hooks/useAuth';
import { CC_FORUM_CATEGORY_LABELS } from '@shared/schema';
import Markdown from 'react-markdown';

interface Author {
  id: string;
  name: string;
  email: string;
  profileImageUrl?: string | null;
}

interface ForumComment {
  id: number;
  postId: number;
  userId: string;
  content: string;
  parentId: number | null;
  author: Author | null;
  upvotes: number;
  downvotes: number;
  userVoteType: 'up' | 'down' | null;
  createdAt: string;
  editedAt?: string;
}

interface ForumPost {
  id: number;
  title: string;
  content: string;
  category: string;
  userId: string;
  author: Author | null;
  viewCount: number;
  upvotes: number;
  downvotes: number;
  userVoteType: 'up' | 'down' | null;
  isPinned: boolean;
  isLocked: boolean;
  imageUrls: string[];
  links: string[];
  comments: ForumComment[];
  createdAt: string;
  editedAt?: string;
}

const FIFTEEN_MINUTES = 15 * 60 * 1000;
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

function getInitials(name: string): string {
  const parts = name.split(' ').filter(Boolean);
  return parts.map(p => p[0]).join('').toUpperCase().substring(0, 2) || '?';
}

function MiniMarkdownToolbar({ textareaRef, value, onChange }: { textareaRef: React.RefObject<HTMLTextAreaElement | null>; value: string; onChange: (v: string) => void }) {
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
    <div className="flex items-center gap-0.5 mb-1">
      <Button type="button" size="sm" variant="ghost" className="h-6 w-6 p-0" onClick={() => insertMarkdown('**', '**')} title="Bold">
        <Bold className="h-3 w-3" />
      </Button>
      <Button type="button" size="sm" variant="ghost" className="h-6 w-6 p-0" onClick={() => insertMarkdown('*', '*')} title="Italic">
        <Italic className="h-3 w-3" />
      </Button>
      <Button type="button" size="sm" variant="ghost" className="h-6 w-6 p-0" onClick={() => insertMarkdown('[', '](url)')} title="Link">
        <LinkIcon className="h-3 w-3" />
      </Button>
      <Button type="button" size="sm" variant="ghost" className="h-6 w-6 p-0" onClick={() => insertMarkdown('\n- ', '')} title="List">
        <List className="h-3 w-3" />
      </Button>
    </div>
  );
}

function PostPageSkeleton() {
  return (
    <CcLayout>
      <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        <Skeleton className="h-8 w-40" />
        <Card className="keplo-card p-6">
          <div className="flex gap-4">
            <div className="flex flex-col items-center gap-1">
              <Skeleton className="h-6 w-6 rounded" />
              <Skeleton className="h-5 w-8" />
              <Skeleton className="h-6 w-6 rounded" />
            </div>
            <div className="flex-1 space-y-4">
              <div className="flex items-center gap-2">
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="h-5 w-28 rounded-full" />
              </div>
              <Skeleton className="h-8 w-3/4" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-4/5" />
                <Skeleton className="h-4 w-3/5" />
              </div>
              <div className="flex gap-3">
                <Skeleton className="h-4 w-4 rounded-full" />
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-16" />
              </div>
            </div>
          </div>
        </Card>
        <Card className="keplo-card p-4">
          <Skeleton className="h-24 w-full rounded" />
          <div className="flex justify-end mt-3">
            <Skeleton className="h-9 w-28" />
          </div>
        </Card>
        <Skeleton className="h-6 w-32" />
        {Array.from({ length: 3 }).map((_, i) => (
          <Card key={i} className="keplo-card p-4">
            <div className="flex gap-3">
              <div className="flex flex-col items-center gap-1">
                <Skeleton className="h-4 w-4 rounded" />
                <Skeleton className="h-3 w-5" />
                <Skeleton className="h-4 w-4 rounded" />
              </div>
              <div className="flex-1 space-y-2">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-4 w-4 rounded-full" />
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-3 w-12" />
                </div>
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            </div>
          </Card>
        ))}
      </div>
    </CcLayout>
  );
}

export default function CcCommunityPost() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const { user } = useAuth();
  const [newComment, setNewComment] = useState('');
  const [replyingTo, setReplyingTo] = useState<number | null>(null);
  const [replyContent, setReplyContent] = useState('');
  const [isEditingPost, setIsEditingPost] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [flagDialogOpen, setFlagDialogOpen] = useState(false);
  const [flagTarget, setFlagTarget] = useState<{ type: string; id: number } | null>(null);
  const [flagReason, setFlagReason] = useState('');
  const commentRef = useRef<HTMLTextAreaElement>(null);
  const replyRef = useRef<HTMLTextAreaElement>(null);

  const postQueryKey = ['/api/forum/posts', id];

  const { data: post, isLoading, error } = useQuery<ForumPost>({
    queryKey: postQueryKey,
    queryFn: async () => {
      const response = await fetch(`/api/forum/posts/${id}`, { credentials: 'include' });
      if (response.status === 403) throw new Error('CC_MEMBERSHIP_REQUIRED');
      if (!response.ok) throw new Error('Failed to fetch post');
      return response.json();
    },
    enabled: !!id,
  });

  const voteMutation = useMutation({
    mutationFn: async ({ voteType }: { voteType: 'up' | 'down' | null }) => {
      const response = await apiRequest('POST', `/api/forum/posts/${id}/vote`, { voteType });
      return response.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: postQueryKey }),
  });

  const commentVoteMutation = useMutation({
    mutationFn: async ({ commentId, voteType }: { commentId: number; voteType: 'up' | 'down' | null }) => {
      const response = await apiRequest('POST', `/api/forum/comments/${commentId}/vote`, { voteType });
      return response.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: postQueryKey }),
  });

  const createCommentMutation = useMutation({
    mutationFn: async ({ content, parentId }: { content: string; parentId?: number }) => {
      const response = await apiRequest('POST', `/api/forum/posts/${id}/comments`, { content, parentId });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: postQueryKey });
      setNewComment('');
      setReplyingTo(null);
      setReplyContent('');
      toast({ title: "Comment posted" });
    },
  });

  const updatePostMutation = useMutation({
    mutationFn: async ({ title, content }: { title: string; content: string }) => {
      const response = await apiRequest('PUT', `/api/forum/posts/${id}`, {
        title, content, category: post?.category, imageUrls: post?.imageUrls || [], links: post?.links || [],
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: postQueryKey });
      setIsEditingPost(false);
      toast({ title: "Post updated" });
    },
    onError: (error: any) => {
      toast({ title: "Cannot edit", description: error.message || "Edit window has closed", variant: "destructive" });
    },
  });

  const deletePostMutation = useMutation({
    mutationFn: async () => { await apiRequest('DELETE', `/api/forum/posts/${id}`); },
    onSuccess: () => {
      toast({ title: "Post deleted" });
      window.location.href = '/cc/community';
    },
  });

  const flagMutation = useMutation({
    mutationFn: async ({ contentType, contentId, reason }: { contentType: string; contentId: number; reason: string }) => {
      const response = await apiRequest('POST', '/api/cc/community/flag', { contentType, contentId, reason });
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Content flagged", description: "An admin will review this." });
      setFlagDialogOpen(false);
      setFlagReason('');
      setFlagTarget(null);
    },
  });

  const isAdmin = !!(user as any)?.isAdmin;
  const currentUserId = (user as any)?.id;

  const canEditPost = post && ((post.userId === currentUserId && (Date.now() - new Date(post.createdAt).getTime() < FIFTEEN_MINUTES)) || isAdmin);

  const openFlagDialog = (type: string, contentId: number) => {
    setFlagTarget({ type, id: contentId });
    setFlagReason('');
    setFlagDialogOpen(true);
  };

  const renderComments = (comments: ForumComment[], parentId: number | null = null, depth = 0) => {
    return comments
      .filter(c => c.parentId === parentId)
      .map(comment => (
        <div key={comment.id} className={cn("space-y-4", depth > 0 && "ml-6 sm:ml-10")}>
          <Card className="keplo-card p-5">
            <div className="flex gap-3">
              <div className="flex flex-col items-center gap-1">
                <button onClick={() => commentVoteMutation.mutate({ commentId: comment.id, voteType: comment.userVoteType === 'up' ? null : 'up' })}
                  className={cn("p-1 rounded hover:bg-white/5", comment.userVoteType === 'up' && "text-primary")}>
                  <ChevronUp className="h-4 w-4" />
                </button>
                <span className="text-sm font-medium">{comment.upvotes - comment.downvotes}</span>
                <button onClick={() => commentVoteMutation.mutate({ commentId: comment.id, voteType: comment.userVoteType === 'down' ? null : 'down' })}
                  className={cn("p-1 rounded hover:bg-white/5", comment.userVoteType === 'down' && "text-red-500")}>
                  <ChevronDown className="h-4 w-4" />
                </button>
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 text-sm">
                    <Avatar className="h-5 w-5">
                      <AvatarImage src={comment.author?.profileImageUrl || undefined} />
                      <AvatarFallback className="bg-primary/20 text-primary text-[8px]">{getInitials(comment.author?.name || 'A')}</AvatarFallback>
                    </Avatar>
                    <Link href={`/cc/community/members/${comment.userId}`}>
                      <span className="font-medium hover:text-primary cursor-pointer">{comment.author?.name || 'Anonymous'}</span>
                    </Link>
                    <span className="text-muted-foreground">·</span>
                    <span className="text-muted-foreground">{formatRelativeDate(comment.createdAt)}</span>
                    {comment.editedAt && <span className="text-muted-foreground text-sm">(edited)</span>}
                  </div>
                  <div className="flex items-center gap-1">
                    {!post?.isLocked && depth === 0 && (
                      <Button size="sm" variant="ghost" onClick={() => { setReplyingTo(comment.id); setReplyContent(''); }}>
                        <Reply className="h-3 w-3 mr-1" />Reply
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => openFlagDialog('comment', comment.id)}>
                      <Flag className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
                <div className="text-sm prose dark:prose-invert prose-sm max-w-none">
                  <Markdown>{comment.content}</Markdown>
                </div>
                {replyingTo === comment.id && (
                  <div className="mt-3 space-y-2">
                    <MiniMarkdownToolbar textareaRef={replyRef} value={replyContent} onChange={setReplyContent} />
                    <Textarea ref={replyRef} placeholder="Write your reply... (supports markdown)" className="min-h-[80px]" value={replyContent} onChange={(e) => setReplyContent(e.target.value)} />
                    <div className="flex gap-2">
                      <Button size="sm" disabled={!replyContent.trim()} onClick={() => createCommentMutation.mutate({ content: replyContent, parentId: comment.id })}>
                        <Send className="mr-1 h-3 w-3" />Reply
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => { setReplyingTo(null); setReplyContent(''); }}>Cancel</Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </Card>
          {renderComments(comments, comment.id, depth + 1)}
        </div>
      ));
  };

  if (error?.message === 'CC_MEMBERSHIP_REQUIRED') {
    return (
      <CcLayout>
        <div className="max-w-lg mx-auto py-12 px-4 text-center">
          <Card className="keplo-card p-12">
            <Lock className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
            <h2 className="text-2xl font-bold text-foreground mb-2">Conversion Club Members Only</h2>
            <p className="text-on-surface-variant mb-6">The community is exclusively available to active Conversion Club members.</p>
            <Link href="/"><Button>Back to Dashboard</Button></Link>
          </Card>
        </div>
      </CcLayout>
    );
  }

  if (isLoading) {
    return <PostPageSkeleton />;
  }

  if (!post) {
    return (
      <CcLayout>
        <div className="max-w-4xl mx-auto px-4 py-6">
          <Card className="keplo-card p-12 text-center">
            <p className="text-muted-foreground">Post not found</p>
            <Link href="/cc/community"><Button className="mt-4"><ArrowLeft className="mr-2 h-4 w-4" />Back to Community</Button></Link>
          </Card>
        </div>
      </CcLayout>
    );
  }

  return (
    <CcLayout>
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">

        <Card className="keplo-card p-6">
          <div className="flex gap-4">
            <div className="flex flex-col items-center gap-1">
              <button onClick={() => voteMutation.mutate({ voteType: post.userVoteType === 'up' ? null : 'up' })}
                className={cn("p-1 rounded hover:bg-white/5", post.userVoteType === 'up' && "text-primary")}>
                <ChevronUp className="h-6 w-6" />
              </button>
              <span className="text-lg font-bold">{post.upvotes - post.downvotes}</span>
              <button onClick={() => voteMutation.mutate({ voteType: post.userVoteType === 'down' ? null : 'down' })}
                className={cn("p-1 rounded hover:bg-white/5", post.userVoteType === 'down' && "text-red-500")}>
                <ChevronDown className="h-6 w-6" />
              </button>
            </div>

            <div className="flex-1 space-y-4">
              <div className="flex items-start justify-between">
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    {post.isPinned && <Badge className="bg-primary text-primary-foreground"><Pin className="h-3 w-3 mr-1" />Pinned</Badge>}
                    {post.isLocked && <Badge variant="secondary"><Lock className="h-3 w-3 mr-1" />Locked</Badge>}
                    <Badge className={cn("text-xs", CATEGORY_COLORS[post.category] || 'bg-gray-500/10 text-gray-400')}>
                      {CC_FORUM_CATEGORY_LABELS[post.category] || post.category}
                    </Badge>
                  </div>

                  {isEditingPost ? (
                    <div className="space-y-3">
                      <input type="text" value={editTitle} onChange={(e) => setEditTitle(e.target.value)}
                        className="text-2xl font-bold w-full bg-transparent border border-white/10 rounded px-3 py-2" />
                      <Textarea value={editContent} onChange={(e) => setEditContent(e.target.value)} className="min-h-[200px]" />
                      <div className="flex gap-2">
                        <Button onClick={() => updatePostMutation.mutate({ title: editTitle, content: editContent })} disabled={updatePostMutation.isPending}>Save</Button>
                        <Button variant="outline" onClick={() => setIsEditingPost(false)}>Cancel</Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <h1 className="text-2xl font-bold text-foreground">{post.title}</h1>
                      <div className="prose dark:prose-invert prose-sm max-w-none">
                        <Markdown>{post.content}</Markdown>
                      </div>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-1 ml-4 shrink-0">
                  {canEditPost && !isEditingPost && (
                    <Button size="sm" variant="ghost" onClick={() => { setIsEditingPost(true); setEditTitle(post.title); setEditContent(post.content); }}>
                      <Edit className="h-4 w-4" />
                    </Button>
                  )}
                  {(post.userId === currentUserId || isAdmin) && (
                    <Button size="sm" variant="ghost" onClick={() => { if (confirm('Delete this post?')) deletePostMutation.mutate(); }}>
                      <Trash className="h-4 w-4" />
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => openFlagDialog('post', post.id)}>
                    <Flag className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {post.imageUrls?.length > 0 && (
                <div className="flex gap-2 flex-wrap">
                  {post.imageUrls.map((url, i) => (
                    <img key={i} src={url} alt={`Image ${i + 1}`} className="max-h-64 rounded-lg" />
                  ))}
                </div>
              )}

              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <div className="flex items-center gap-1.5">
                  <Avatar className="h-5 w-5">
                    <AvatarImage src={post.author?.profileImageUrl || undefined} />
                    <AvatarFallback className="bg-primary/20 text-primary text-[8px]">{getInitials(post.author?.name || 'A')}</AvatarFallback>
                  </Avatar>
                  <Link href={`/cc/community/members/${post.userId}`}>
                    <span className="hover:text-primary cursor-pointer">{post.author?.name || 'Anonymous'}</span>
                  </Link>
                </div>
                <span>·</span>
                <span>{formatRelativeDate(post.createdAt)}</span>
                {post.editedAt && <><span>·</span><span className="text-xs">(edited)</span></>}
                {post.userId === currentUserId && !isAdmin && (Date.now() - new Date(post.createdAt).getTime() < FIFTEEN_MINUTES) && (
                  <span className="text-xs text-primary">Edit window open</span>
                )}
              </div>
            </div>
          </div>
        </Card>

        {!post.isLocked ? (
          <Card className="keplo-card p-4">
            <MiniMarkdownToolbar textareaRef={commentRef} value={newComment} onChange={setNewComment} />
            <Textarea ref={commentRef} placeholder="Write a comment... (supports markdown)" className="min-h-[100px]" value={newComment} onChange={(e) => setNewComment(e.target.value)} />
            <div className="flex justify-end mt-3">
              <Button onClick={() => createCommentMutation.mutate({ content: newComment })} disabled={!newComment.trim() || createCommentMutation.isPending}>
                <Send className="mr-2 h-4 w-4" />{createCommentMutation.isPending ? 'Posting...' : 'Comment'}
              </Button>
            </div>
          </Card>
        ) : (
          <Card className="keplo-card p-4 text-center text-muted-foreground">
            <Lock className="h-5 w-5 mx-auto mb-2" />
            <p className="text-sm">This thread is locked.</p>
          </Card>
        )}

        <div className="space-y-4">
          <h3 className="text-xl font-semibold text-foreground">{post.comments?.length || 0} Comment{(post.comments?.length || 0) !== 1 ? 's' : ''}</h3>
          {post.comments && renderComments(post.comments)}
        </div>

        <Dialog open={flagDialogOpen} onOpenChange={setFlagDialogOpen}>
          <DialogContent>
            <DialogHeader><DialogTitle>Report Content</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <Textarea placeholder="Why are you reporting this content?" value={flagReason} onChange={(e) => setFlagReason(e.target.value)} className="min-h-[100px]" />
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setFlagDialogOpen(false)}>Cancel</Button>
                <Button variant="destructive" disabled={!flagReason.trim() || flagMutation.isPending}
                  onClick={() => { if (flagTarget) flagMutation.mutate({ contentType: flagTarget.type, contentId: flagTarget.id, reason: flagReason }); }}>
                  {flagMutation.isPending ? 'Submitting...' : 'Submit Report'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </CcLayout>
  );
}
