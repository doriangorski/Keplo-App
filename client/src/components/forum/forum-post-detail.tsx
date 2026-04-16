import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useParams, Link } from 'wouter';
import { ChevronUp, ChevronDown, MessageSquare, ArrowLeft, Edit, Trash, Reply, Send, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { queryClient, apiRequest } from '@/lib/queryClient';

interface Author {
  id: string;
  name: string;
  email: string;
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
  updatedAt: string;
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
  updatedAt: string;
  editedAt?: string;
}

export function ForumPostDetail() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const [newComment, setNewComment] = useState('');
  const [replyingTo, setReplyingTo] = useState<number | null>(null);
  const [editingCommentId, setEditingCommentId] = useState<number | null>(null);
  const [editingContent, setEditingContent] = useState('');
  const [isEditingPost, setIsEditingPost] = useState(false);
  const [editingPostTitle, setEditingPostTitle] = useState('');
  const [editingPostContent, setEditingPostContent] = useState('');

  const { data: post, isLoading } = useQuery<ForumPost>({
    queryKey: [`/api/forum/posts/${id}`],
    queryFn: async () => {
      const response = await fetch(`/api/forum/posts/${id}`, {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Failed to fetch post');
      return response.json();
    },
    enabled: !!id
  });

  const voteMutation = useMutation({
    mutationFn: async ({ voteType }: { voteType: 'up' | 'down' | null }) => {
      const response = await apiRequest('POST', `/api/forum/posts/${id}/vote`, { voteType });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/forum/posts/${id}`] });
    }
  });

  const commentVoteMutation = useMutation({
    mutationFn: async ({ commentId, voteType }: { commentId: number; voteType: 'up' | 'down' | null }) => {
      const response = await apiRequest('POST', `/api/forum/comments/${commentId}/vote`, { voteType });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/forum/posts/${id}`] });
    }
  });

  const createCommentMutation = useMutation({
    mutationFn: async ({ content, parentId }: { content: string; parentId?: number }) => {
      const response = await apiRequest('POST', `/api/forum/posts/${id}/comments`, { content, parentId });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/forum/posts/${id}`] });
      setNewComment('');
      setReplyingTo(null);
      toast({
        title: "Comment posted",
        description: "Your comment has been added successfully."
      });
    }
  });

  const updateCommentMutation = useMutation({
    mutationFn: async ({ commentId, content }: { commentId: number; content: string }) => {
      const response = await apiRequest('PUT', `/api/forum/comments/${commentId}`, { content });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/forum/posts/${id}`] });
      setEditingCommentId(null);
      toast({
        title: "Comment updated",
        description: "Your comment has been updated successfully."
      });
    }
  });

  const deleteCommentMutation = useMutation({
    mutationFn: async (commentId: number) => {
      const response = await apiRequest('DELETE', `/api/forum/comments/${commentId}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/forum/posts/${id}`] });
      toast({
        title: "Comment deleted",
        description: "Your comment has been deleted successfully."
      });
    }
  });

  const updatePostMutation = useMutation({
    mutationFn: async ({ title, content }: { title: string; content: string }) => {
      const response = await apiRequest('PUT', `/api/forum/posts/${id}`, { 
        title, 
        content, 
        category: post?.category, 
        imageUrls: post?.imageUrls, 
        links: post?.links 
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/forum/posts/${id}`] });
      setIsEditingPost(false);
      toast({
        title: "Post updated",
        description: "Your post has been updated successfully."
      });
    }
  });

  const deletePostMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('DELETE', `/api/forum/posts/${id}`);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Post deleted",
        description: "Your post has been deleted successfully."
      });
      window.location.href = '/polls#forum';
    }
  });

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

  const handleVote = (voteType: 'up' | 'down') => {
    const newVoteType = post?.userVoteType === voteType ? null : voteType;
    voteMutation.mutate({ voteType: newVoteType });
  };

  const handleCommentVote = (commentId: number, voteType: 'up' | 'down', currentVote: 'up' | 'down' | null) => {
    const newVoteType = currentVote === voteType ? null : voteType;
    commentVoteMutation.mutate({ commentId, voteType: newVoteType });
  };

  const handleSubmitComment = () => {
    if (!newComment.trim()) return;
    createCommentMutation.mutate({ content: newComment });
  };

  const handleReply = (commentId: number, content: string) => {
    if (!content.trim()) return;
    createCommentMutation.mutate({ content, parentId: commentId });
  };

  const startEditingComment = (comment: ForumComment) => {
    setEditingCommentId(comment.id);
    setEditingContent(comment.content);
  };

  const startEditingPost = () => {
    if (post) {
      setIsEditingPost(true);
      setEditingPostTitle(post.title);
      setEditingPostContent(post.content);
    }
  };

  const renderComments = (comments: ForumComment[], parentId: number | null = null) => {
    return comments
      .filter(c => c.parentId === parentId)
      .map(comment => (
        <div key={comment.id} className={cn("space-y-3", parentId && "ml-4 sm:ml-12")} data-testid={`comment-${comment.id}`}>
          <Card className="keplo-card p-4">
            <div className="flex gap-3">
              {/* Vote buttons */}
              <div className="flex flex-col items-center gap-1">
                <button
                  onClick={() => handleCommentVote(comment.id, 'up', comment.userVoteType)}
                  className={cn(
                    "p-1 rounded hover:bg-surface-low/5",
                    comment.userVoteType === 'up' && "text-[var(--keplo-accent)]"
                  )}
                  data-testid={`button-comment-upvote-${comment.id}`}
                >
                  <ChevronUp className="h-4 w-4" />
                </button>
                <span className="text-xs font-medium" data-testid={`text-comment-score-${comment.id}`}>
                  {comment.upvotes - comment.downvotes}
                </span>
                <button
                  onClick={() => handleCommentVote(comment.id, 'down', comment.userVoteType)}
                  className={cn(
                    "p-1 rounded hover:bg-surface-low/5",
                    comment.userVoteType === 'down' && "text-red-500"
                  )}
                  data-testid={`button-comment-downvote-${comment.id}`}
                >
                  <ChevronDown className="h-4 w-4" />
                </button>
              </div>

              {/* Comment content */}
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-medium" data-testid={`text-comment-author-${comment.id}`}>
                      {comment.author?.name || 'Anonymous'}
                    </span>
                    <span className="text-muted-foreground">•</span>
                    <span className="text-muted-foreground" data-testid={`text-comment-time-${comment.id}`}>
                      {formatDate(comment.createdAt)}
                    </span>
                    {comment.editedAt && (
                      <>
                        <span className="text-muted-foreground">•</span>
                        <span className="text-muted-foreground text-xs">edited</span>
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {comment.author?.id === post?.author?.id && (
                      <>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => startEditingComment(comment)}
                          data-testid={`button-edit-comment-${comment.id}`}
                        >
                          <Edit className="h-3 w-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => deleteCommentMutation.mutate(comment.id)}
                          data-testid={`button-delete-comment-${comment.id}`}
                        >
                          <Trash className="h-3 w-3" />
                        </Button>
                      </>
                    )}
                    {!comment.parentId && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setReplyingTo(comment.id)}
                        data-testid={`button-reply-comment-${comment.id}`}
                      >
                        <Reply className="h-3 w-3 mr-1" />
                        Reply
                      </Button>
                    )}
                  </div>
                </div>

                {editingCommentId === comment.id ? (
                  <div className="space-y-2">
                    <Textarea
                      value={editingContent}
                      onChange={(e) => setEditingContent(e.target.value)}
                      className="keplo-input min-h-[80px]"
                      data-testid={`textarea-edit-comment-${comment.id}`}
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => updateCommentMutation.mutate({ commentId: comment.id, content: editingContent })}
                        variant="accent"
                        data-testid={`button-save-comment-${comment.id}`}
                      >
                        Save
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setEditingCommentId(null)}
                        data-testid={`button-cancel-edit-${comment.id}`}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm" data-testid={`text-comment-content-${comment.id}`}>
                    {comment.content}
                  </p>
                )}

                {replyingTo === comment.id && (
                  <div className="mt-3 space-y-2">
                    <Textarea
                      placeholder="Write your reply..."
                      className="keplo-input min-h-[80px]"
                      onChange={(e) => setNewComment(e.target.value)}
                      data-testid={`textarea-reply-${comment.id}`}
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => handleReply(comment.id, newComment)}
                        variant="accent"
                        disabled={!newComment.trim()}
                        data-testid={`button-send-reply-${comment.id}`}
                      >
                        <Send className="mr-1 h-3 w-3" />
                        Reply
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setReplyingTo(null);
                          setNewComment('');
                        }}
                        data-testid={`button-cancel-reply-${comment.id}`}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </Card>

          {/* Render nested replies */}
          {renderComments(comments, comment.id)}
        </div>
      ));
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Card className="keplo-card p-6">
          <Skeleton className="h-8 w-3/4 mb-4" />
          <Skeleton className="h-4 w-full mb-2" />
          <Skeleton className="h-4 w-5/6" />
        </Card>
        {Array.from({ length: 3 }).map((_, i) => (
          <Card key={i} className="keplo-card p-4 ml-4 sm:ml-12">
            <Skeleton className="h-4 w-full mb-2" />
            <Skeleton className="h-4 w-4/5" />
          </Card>
        ))}
      </div>
    );
  }

  if (!post) {
    return (
      <Card className="keplo-card p-12 text-center">
        <p className="text-muted-foreground">Post not found</p>
        <Link href="/polls#forum">
          <Button className="mt-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Forum
          </Button>
        </Link>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back button */}
      <Link href="/polls#forum">
        <Button variant="ghost" className="mb-4" data-testid="button-back">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Forum
        </Button>
      </Link>

      {/* Post */}
      <Card className="keplo-card p-6">
        <div className="flex gap-4">
          {/* Vote section */}
          <div className="flex flex-col items-center gap-1">
            <button
              onClick={() => handleVote('up')}
              className={cn(
                "p-1 rounded hover:bg-surface-low/5",
                post.userVoteType === 'up' && "text-[var(--keplo-accent)]"
              )}
              data-testid="button-post-upvote"
            >
              <ChevronUp className="h-6 w-6" />
            </button>
            <span className="text-lg font-bold" data-testid="text-post-score">
              {post.upvotes - post.downvotes}
            </span>
            <button
              onClick={() => handleVote('down')}
              className={cn(
                "p-1 rounded hover:bg-surface-low/5",
                post.userVoteType === 'down' && "text-red-500"
              )}
              data-testid="button-post-downvote"
            >
              <ChevronDown className="h-6 w-6" />
            </button>
          </div>

          {/* Post content */}
          <div className="flex-1 space-y-4">
            <div className="flex items-start justify-between">
              <div className="space-y-2">
                <div className="flex items-center gap-2 flex-wrap">
                  {post.isPinned && (
                    <Badge className="bg-[var(--keplo-accent)] text-black">
                      Pinned
                    </Badge>
                  )}
                  {post.isLocked && (
                    <Badge variant="secondary">
                      Locked
                    </Badge>
                  )}
                  <Badge className={cn("text-xs", getCategoryColor(post.category))}>
                    {post.category}
                  </Badge>
                </div>

                {isEditingPost ? (
                  <div className="space-y-3">
                    <input
                      type="text"
                      value={editingPostTitle}
                      onChange={(e) => setEditingPostTitle(e.target.value)}
                      className="keplo-input text-2xl font-bold"
                      data-testid="input-edit-title"
                    />
                    <Textarea
                      value={editingPostContent}
                      onChange={(e) => setEditingPostContent(e.target.value)}
                      className="keplo-input min-h-[150px]"
                      data-testid="textarea-edit-content"
                    />
                    <div className="flex gap-2">
                      <Button
                        onClick={() => updatePostMutation.mutate({ title: editingPostTitle, content: editingPostContent })}
                        variant="accent"
                        data-testid="button-save-post"
                      >
                        Save Changes
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => setIsEditingPost(false)}
                        data-testid="button-cancel-edit-post"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <h1 className="text-2xl font-bold" data-testid="text-post-title">
                      {post.title}
                    </h1>
                    <div className="prose dark:prose-invert max-w-none">
                      <p className="whitespace-pre-wrap" data-testid="text-post-content">
                        {post.content}
                      </p>
                    </div>
                  </>
                )}
              </div>

              {!isEditingPost && post.author?.id === post.userId && (
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={startEditingPost}
                    data-testid="button-edit-post"
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      if (confirm('Are you sure you want to delete this post?')) {
                        deletePostMutation.mutate();
                      }
                    }}
                    data-testid="button-delete-post"
                  >
                    <Trash className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>

            {/* Images */}
            {post.imageUrls && post.imageUrls.length > 0 && (
              <div className="grid grid-cols-2 gap-4">
                {post.imageUrls.map((url, i) => (
                  <img
                    key={i}
                    src={url}
                    alt={`Post image ${i + 1}`}
                    className="rounded-lg max-w-full"
                    data-testid={`img-post-${i}`}
                  />
                ))}
              </div>
            )}

            {/* Links */}
            {post.links && post.links.length > 0 && (
              <div className="space-y-2">
                {post.links.map((link, i) => (
                  <a
                    key={i}
                    href={link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--keplo-accent)] hover:underline block"
                    data-testid={`link-post-${i}`}
                  >
                    {link}
                  </a>
                ))}
              </div>
            )}

            {/* Meta info */}
            <div className="flex items-center gap-4 text-sm text-muted-foreground pt-2 border-t border-white/10">
              <span data-testid="text-post-author">
                by {post.author?.name || 'Anonymous'}
              </span>
              <span>•</span>
              <span data-testid="text-post-time">
                {formatDate(post.createdAt)}
              </span>
              {post.editedAt && (
                <>
                  <span>•</span>
                  <span className="text-xs">edited {formatDate(post.editedAt)}</span>
                </>
              )}
              <span>•</span>
              <span className="flex items-center gap-1" data-testid="text-post-views">
                {post.viewCount} views
              </span>
              <span>•</span>
              <span className="flex items-center gap-1" data-testid="text-post-comments">
                <MessageSquare className="h-3 w-3" />
                {post.comments.length} comments
              </span>
            </div>
          </div>
        </div>
      </Card>

      {/* New comment form */}
      {!post.isLocked && (
        <Card className="keplo-card p-4">
          <div className="space-y-3">
            <h3 className="font-medium flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              Add a comment
            </h3>
            <Textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Share your thoughts..."
              className="keplo-input min-h-[100px]"
              data-testid="textarea-new-comment"
            />
            <Button
              onClick={handleSubmitComment}
              variant="accent"
              disabled={!newComment.trim() || createCommentMutation.isPending}
              data-testid="button-submit-comment"
            >
              <Send className="mr-2 h-4 w-4" />
              Post Comment
            </Button>
          </div>
        </Card>
      )}

      {/* Comments */}
      <div className="space-y-3">
        <h3 className="text-lg font-medium mb-4">
          Comments ({post.comments.length})
        </h3>
        {post.comments.length === 0 ? (
          <Card className="keplo-card p-8 text-center">
            <MessageSquare className="h-8 w-8 mx-auto mb-3 opacity-50" />
            <p className="text-muted-foreground">No comments yet. Be the first to share your thoughts!</p>
          </Card>
        ) : (
          renderComments(post.comments)
        )}
      </div>
    </div>
  );
}