import { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { MessageCircle, X, Send, Reply } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useWebSocket } from "@/hooks/useWebSocket";
import { cn } from "@/lib/utils";

interface CommentAuthor {
  id: number;
  name: string;
  email: string;
}

interface Comment {
  id: number;
  briefId: number;
  elementId?: number;
  authorId: number;
  content: string;
  status: string;
  parentId?: number;
  createdAt: string;
  updatedAt: string;
  author?: CommentAuthor;
  replies?: Comment[];
}

interface Session {
  isAuthenticated: boolean;
  author?: CommentAuthor;
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

const avatarColors = [
  "#F0C040", "#4ADE80", "#F87171", "#60A5FA", "#A78BFA",
  "#FB923C", "#34D399", "#F472B6", "#38BDF8", "#C084FC",
];

function getAvatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return avatarColors[Math.abs(hash) % avatarColors.length];
}

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (author: CommentAuthor) => void;
}

function CommenterAuthModal({ open, onClose, onSuccess }: AuthModalProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const { toast } = useToast();

  const authMutation = useMutation({
    mutationFn: async (data: { name: string; email: string }) => {
      const response = await apiRequest("POST", "/api/comments/auth", data);
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Welcome!",
        description: "You can now leave comments on this brief",
      });
      onSuccess(data.author);
      onClose();
      setName("");
      setEmail("");
    },
    onError: () => {
      toast({
        title: "Something went wrong",
        description: "Please try again",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim() && email.trim()) {
      authMutation.mutate({ name: name.trim(), email: email.trim() });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent
        className="sm:max-w-sm"
        style={{ background: 'var(--surface-low)', border: '1px solid var(--surface-high)' }}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2.5" style={{ color: 'var(--on-surface)' }}>
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: 'var(--surface-high)' }}
            >
              <MessageCircle className="w-4 h-4" style={{ color: 'var(--keplo-accent)' }} />
            </div>
            Join the conversation
          </DialogTitle>
          <DialogDescription style={{ color: 'var(--keplo-text-muted)' }}>
            Enter your details to leave feedback on this brief.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          <div className="space-y-1.5">
            <Label htmlFor="name" className="text-xs font-medium" style={{ color: 'var(--on-surface-variant)' }}>
              Name
            </Label>
            <Input
              id="name"
              type="text"
              placeholder="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              data-testid="input-commenter-name"
              style={{ background: 'var(--surface-base)', borderColor: 'var(--surface-high)' }}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-xs font-medium" style={{ color: 'var(--on-surface-variant)' }}>
              Email
            </Label>
            <Input
              id="email"
              type="email"
              placeholder="your@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              data-testid="input-commenter-email"
              style={{ background: 'var(--surface-base)', borderColor: 'var(--surface-high)' }}
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClose}
              data-testid="button-cancel-auth"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={authMutation.isPending}
              data-testid="button-submit-auth"
              className="font-medium"
              style={{ background: 'var(--keplo-accent)', color: 'var(--surface-base)' }}
            >
              {authMutation.isPending ? "Signing in…" : "Continue"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface CommentThreadProps {
  comment: Comment;
  briefId: number;
  elementId?: number;
  session: Session | null;
  onReply: (parentId: number) => void;
  depth?: number;
}

function CommentThread({
  comment,
  briefId,
  elementId,
  session,
  onReply,
  depth = 0,
}: CommentThreadProps) {
  const maxDepth = 3;
  const canReply = depth < maxDepth;
  const authorName = comment.author?.name || "Anonymous";
  const initials = getInitials(authorName);
  const avatarColor = getAvatarColor(authorName);

  return (
    <div className={cn(depth > 0 && "ml-8 mt-3")}>
      <div className="flex items-start gap-3">
        <div
          className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs font-semibold"
          style={{ background: `${avatarColor}20`, color: avatarColor }}
        >
          {initials}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2 mb-0.5">
            <span className="text-sm font-medium" style={{ color: 'var(--on-surface)' }}>
              {authorName}
            </span>
            <span className="text-xs" style={{ color: 'var(--keplo-text-muted)' }}>
              {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
            </span>
          </div>
          <p className="text-sm whitespace-pre-wrap leading-relaxed" style={{ color: 'var(--on-surface-variant)' }}>
            {comment.content}
          </p>
          {session?.isAuthenticated && canReply && (
            <button
              onClick={() => onReply(comment.id)}
              className="mt-1.5 flex items-center gap-1 text-xs font-medium transition-colors"
              style={{ color: 'var(--keplo-text-muted)' }}
              onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--keplo-accent)')}
              onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--keplo-text-muted)')}
              data-testid={`button-reply-${comment.id}`}
            >
              <Reply className="w-3 h-3" />
              Reply
            </button>
          )}
        </div>
      </div>

      {Array.isArray(comment.replies) && comment.replies.length > 0 && (
        <div className="mt-1">
          {comment.replies.map((reply) => (
            <CommentThread
              key={reply.id}
              comment={reply}
              briefId={briefId}
              elementId={elementId}
              session={session}
              onReply={onReply}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface CommentFormProps {
  briefId: number;
  elementId?: number;
  parentId?: number;
  onSuccess?: () => void;
  onCancel?: () => void;
  placeholder?: string;
}

function CommentForm({
  briefId,
  elementId,
  parentId,
  onSuccess,
  onCancel,
  placeholder = "Share your thoughts…",
}: CommentFormProps) {
  const [content, setContent] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const addCommentMutation = useMutation({
    mutationFn: async (data: { content: string; elementId?: number; parentId?: number }) => {
      const response = await apiRequest(
        "POST",
        `/api/briefs/${briefId}/comments`,
        data
      );
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Comment posted",
        description: "Your feedback has been added",
      });
      setContent("");
      queryClient.invalidateQueries({ queryKey: [`/api/briefs/${briefId}/comments`] });
      onSuccess?.();
    },
    onError: () => {
      toast({
        title: "Failed to post comment",
        description: "Please try again",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (content.trim()) {
      addCommentMutation.mutate({
        content: content.trim(),
        elementId,
        parentId,
      });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-2.5">
      <Textarea
        placeholder={placeholder}
        value={content}
        onChange={(e) => setContent(e.target.value)}
        className="min-h-[72px] resize-none text-sm"
        style={{
          background: 'var(--surface-base)',
          borderColor: 'var(--surface-high)',
          color: 'var(--on-surface)',
        }}
        data-testid="textarea-comment"
      />
      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onCancel}
            data-testid="button-cancel-comment"
          >
            Cancel
          </Button>
        )}
        <Button
          type="submit"
          size="sm"
          disabled={!content.trim() || addCommentMutation.isPending}
          data-testid="button-submit-comment"
          className="font-medium"
          style={{
            background: !content.trim() ? 'var(--surface-high)' : 'var(--keplo-accent)',
            color: !content.trim() ? 'var(--keplo-text-muted)' : 'var(--surface-base)',
          }}
        >
          <Send className="w-3.5 h-3.5 mr-1.5" />
          {addCommentMutation.isPending ? "Posting…" : "Post"}
        </Button>
      </div>
    </form>
  );
}

interface SharedBriefCommentsProps {
  briefId: number;
  elementId?: number;
  elementTitle?: string;
}

export function SharedBriefComments({
  briefId,
  elementId,
  elementTitle,
}: SharedBriefCommentsProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [replyingTo, setReplyingTo] = useState<number | null>(null);
  const queryClient = useQueryClient();
  const { subscribe } = useWebSocket();
  const { toast } = useToast();

  useEffect(() => {
    const unsubscribeNewComment = subscribe(`shared-comments-new-${briefId}`, (message: any) => {
      if (message.type === 'new_comment' && message.briefId === briefId) {
        queryClient.invalidateQueries({ queryKey: [`/api/briefs/${briefId}/comments`] });
        if (isExpanded && ((!elementId && !message.elementId) || message.elementId === elementId)) {
          toast({
            title: "New comment",
            description: `${message.comment?.author?.name || 'Someone'} added a comment`,
            duration: 3000,
          });
        }
      }
    });

    const unsubscribeStatusUpdate = subscribe(`shared-comments-status-${briefId}`, (message: any) => {
      if (message.type === 'comment_status_updated' && message.briefId === briefId) {
        queryClient.invalidateQueries({ queryKey: [`/api/briefs/${briefId}/comments`] });
      }
    });

    return () => {
      unsubscribeNewComment();
      unsubscribeStatusUpdate();
    };
  }, [briefId, elementId, isExpanded, subscribe, queryClient]);

  const { data: session } = useQuery<Session>({
    queryKey: ["/api/comments/session"],
    retry: false,
  });

  const { data: comments = [], isLoading: commentsLoading } = useQuery<Comment[]>({
    queryKey: [`/api/briefs/${briefId}/comments`],
    enabled: isExpanded,
  });

  const safeComments = Array.isArray(comments) ? comments : [];
  const filteredComments = elementId
    ? safeComments.filter((c) => c.elementId === elementId && !c.parentId)
    : safeComments.filter((c) => !c.elementId && !c.parentId);

  const commentTree = filteredComments.map((comment) => ({
    ...comment,
    replies: buildCommentTree(safeComments, comment.id),
  }));

  function buildCommentTree(allComments: Comment[], parentId: number): Comment[] {
    return (Array.isArray(allComments) ? allComments : [])
      .filter((c) => c.parentId === parentId)
      .map((c) => ({
        ...c,
        replies: buildCommentTree(allComments, c.id),
      }));
  }

  const countAllComments = (comment: Comment): number => {
    return 1 + (comment.replies?.reduce((sum, reply) => sum + countAllComments(reply), 0) || 0);
  };

  const totalComments = commentTree.reduce((sum, comment) => sum + countAllComments(comment), 0);

  const handleAddComment = () => {
    if (!session?.isAuthenticated) {
      setShowAuthModal(true);
    } else {
      setReplyingTo(null);
    }
  };

  const handleAuthSuccess = (_author: CommentAuthor) => {
    queryClient.invalidateQueries({ queryKey: ["/api/comments/session"] });
  };

  const handleReply = (parentId: number) => {
    if (!session?.isAuthenticated) {
      setShowAuthModal(true);
    } else {
      setReplyingTo(parentId);
    }
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className={cn(
          "inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg transition-all duration-200",
          isExpanded
            ? "ring-1"
            : "hover:ring-1"
        )}
        style={{
          background: isExpanded ? 'var(--surface-high)' : 'var(--surface-low)',
          color: isExpanded ? 'var(--on-surface)' : 'var(--on-surface-variant)',
          ringColor: 'var(--surface-bright)',
        }}
        data-testid="button-toggle-comments"
      >
        <MessageCircle className="w-3.5 h-3.5" />
        {totalComments > 0 && (
          <span
            className="text-xs font-semibold min-w-[18px] h-[18px] rounded-full flex items-center justify-center"
            style={{ background: 'var(--keplo-accent)', color: 'var(--surface-base)' }}
          >
            {totalComments}
          </span>
        )}
        <span className="text-xs">
          {totalComments === 0 ? "Comment" : totalComments === 1 ? "Comment" : "Comments"}
        </span>
      </button>

      {isExpanded && (
        <div
          className="mt-4 rounded-xl overflow-hidden"
          style={{ background: 'var(--surface-lowest)', border: '1px solid var(--surface-high)' }}
        >
          <div
            className="flex items-center justify-between px-4 py-3"
            style={{ borderBottom: '1px solid var(--surface-high)' }}
          >
            <h4 className="font-medium text-sm" style={{ color: 'var(--on-surface)' }}>
              {elementTitle ? `Feedback on ${elementTitle}` : "Feedback"}
            </h4>
            <button
              onClick={() => setIsExpanded(false)}
              className="w-6 h-6 rounded-md flex items-center justify-center transition-colors"
              style={{ color: 'var(--keplo-text-muted)' }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'var(--surface-high)';
                e.currentTarget.style.color = 'var(--on-surface)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
                e.currentTarget.style.color = 'var(--keplo-text-muted)';
              }}
              data-testid="button-close-comments"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-4">
            {commentsLoading ? (
              <div className="space-y-3">
                {[1, 2].map((i) => (
                  <div key={i} className="flex items-start gap-3 animate-pulse">
                    <div className="w-7 h-7 rounded-full" style={{ background: 'var(--surface-high)' }} />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 w-24 rounded" style={{ background: 'var(--surface-high)' }} />
                      <div className="h-3 w-full rounded" style={{ background: 'var(--surface-high)' }} />
                    </div>
                  </div>
                ))}
              </div>
            ) : commentTree.length > 0 ? (
              <div className="space-y-4 mb-4">
                {commentTree.map((comment) => (
                  <CommentThread
                    key={comment.id}
                    comment={comment}
                    briefId={briefId}
                    elementId={elementId}
                    session={session || null}
                    onReply={handleReply}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-6 mb-4">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center mx-auto mb-3"
                  style={{ background: 'var(--surface-high)' }}
                >
                  <MessageCircle className="w-5 h-5" style={{ color: 'var(--keplo-text-muted)' }} />
                </div>
                <p className="text-sm font-medium mb-1" style={{ color: 'var(--on-surface-variant)' }}>
                  No feedback yet
                </p>
                <p className="text-xs" style={{ color: 'var(--keplo-text-muted)' }}>
                  Be the first to share your thoughts on this brief.
                </p>
              </div>
            )}

            {session?.isAuthenticated ? (
              replyingTo === null ? (
                <div style={{ borderTop: '1px solid var(--surface-high)', paddingTop: '16px' }}>
                  <CommentForm
                    briefId={briefId}
                    elementId={elementId}
                    placeholder="Share your thoughts…"
                  />
                </div>
              ) : (
                <div
                  className="mt-4 rounded-lg p-3"
                  style={{
                    background: 'var(--surface-low)',
                    border: '1px solid var(--surface-high)',
                    borderLeftWidth: '3px',
                    borderLeftColor: 'var(--keplo-accent)',
                  }}
                >
                  <div className="flex items-center gap-1.5 mb-2">
                    <Reply className="w-3 h-3" style={{ color: 'var(--keplo-accent)' }} />
                    <span className="text-xs font-medium" style={{ color: 'var(--keplo-accent)' }}>
                      Replying
                    </span>
                  </div>
                  <CommentForm
                    briefId={briefId}
                    elementId={elementId}
                    parentId={replyingTo}
                    placeholder="Write your reply…"
                    onSuccess={() => setReplyingTo(null)}
                    onCancel={() => setReplyingTo(null)}
                  />
                </div>
              )
            ) : (
              <button
                onClick={handleAddComment}
                className="w-full py-2.5 px-4 rounded-lg text-sm font-medium transition-all duration-200"
                style={{
                  background: 'var(--keplo-accent)',
                  color: 'var(--surface-base)',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--keplo-accent-hover)')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'var(--keplo-accent)')}
                data-testid="button-add-comment"
              >
                Add Feedback
              </button>
            )}

          </div>
        </div>
      )}

      <CommenterAuthModal
        open={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onSuccess={handleAuthSuccess}
      />
    </div>
  );
}