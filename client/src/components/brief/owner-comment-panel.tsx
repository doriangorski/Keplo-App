import React, { useState, useEffect, useMemo } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { useWebSocket } from '@/hooks/useWebSocket';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import {
  MessageSquare,
  Check,
  EyeOff,
  Reply,
  Filter,
  FileDown,
  ChevronRight,
  User,
  Mail,
  Clock,
  MessageCircle
} from 'lucide-react';

// ===== Types =====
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
  status: 'active' | 'resolved' | 'hidden';
  parentId?: number;
  createdAt: string;
  updatedAt: string;
  author?: CommentAuthor;
  replies?: Comment[];
  elementTitle?: string;
}

interface CommentCount {
  elementId: number | null;
  count: number;
  activeCount?: number;
  resolvedCount?: number;
}

// ===== A. CommentIndicator Component =====
interface CommentIndicatorProps {
  briefId: number;
  elementId: number;
  onOpenPanel: (elementId: number) => void;
  className?: string;
}

export function CommentIndicator({ briefId, elementId, onOpenPanel, className }: CommentIndicatorProps) {
  // Fetch comment counts for this element
  const { data: counts = [] } = useQuery({
    queryKey: ['/api/briefs', briefId, 'comment-counts'],
    queryFn: async () => {
      const response = await fetch(`/api/briefs/${briefId}/comment-counts`);
      if (!response.ok) throw new Error('Failed to fetch comment counts');
      const data = await response.json();
      return data.counts || [];
    },
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Filter counts for this specific element
  const elementCount = counts.find((c: CommentCount) => c.elementId === elementId);
  
  if (!elementCount || elementCount.count === 0) {
    return null; // Don't show indicator if no comments
  }

  const hasActive = (elementCount.activeCount || 0) > 0;
  const allResolved = elementCount.count > 0 && (elementCount.activeCount || 0) === 0;

  return (
    <button
      onClick={() => onOpenPanel(elementId)}
      className={cn(
        "inline-flex items-center gap-1.5 px-2 py-1 rounded-full transition-all",
        "hover:scale-105 active:scale-95",
        hasActive && "bg-blue-500/20 text-blue-400 hover:bg-blue-500/30",
        allResolved && "bg-green-500/20 text-green-400 hover:bg-green-500/30",
        className
      )}
      data-testid={`comment-indicator-${elementId}`}
    >
      <MessageSquare className="w-3.5 h-3.5" />
      <span className="text-xs font-medium">
        {elementCount.count}
      </span>
    </button>
  );
}

// ===== B. CommentNotification Component =====
interface CommentNotificationProps {
  briefId: number;
  onOpenPanel: () => void;
}

export function CommentNotification({ briefId, onOpenPanel }: CommentNotificationProps) {
  const { data: counts = [] } = useQuery({
    queryKey: ['/api/briefs', briefId, 'comment-counts'],
    queryFn: async () => {
      const response = await fetch(`/api/briefs/${briefId}/comment-counts`);
      if (!response.ok) throw new Error('Failed to fetch comment counts');
      const data = await response.json();
      return data.counts || [];
    },
    refetchInterval: 30000,
  });

  const totalActive = Array.isArray(counts) 
    ? counts.reduce((sum: number, c: CommentCount) => sum + (c.activeCount || 0), 0)
    : 0;

  if (totalActive === 0) {
    return null;
  }

  return (
    <button
      onClick={onOpenPanel}
      className="relative inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 transition-all hover:scale-105"
      data-testid="comment-notification-badge"
    >
      <MessageCircle className="w-4 h-4" />
      <span className="text-sm font-medium">
        {totalActive} new comment{totalActive !== 1 ? 's' : ''}
      </span>
      {totalActive > 0 && (
        <span className="absolute -top-1 -right-1 w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
      )}
    </button>
  );
}

// ===== C. CommentManagementPanel Component =====
interface CommentManagementPanelProps {
  briefId: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedElementId?: number;
}

export function CommentManagementPanel({ 
  briefId, 
  open, 
  onOpenChange,
  selectedElementId 
}: CommentManagementPanelProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'resolved' | 'hidden'>('all');
  const [replyingTo, setReplyingTo] = useState<number | null>(null);
  const [replyContent, setReplyContent] = useState('');
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { subscribe } = useWebSocket();

  // Subscribe to WebSocket events for real-time updates
  useEffect(() => {
    const unsubscribeNewComment = subscribe(`comment-panel-new-${briefId}`, (message: any) => {
      if (message.type === 'new_comment' && message.briefId === briefId) {
        // Invalidate comments query to refetch
        queryClient.invalidateQueries({ queryKey: ['/api/briefs', briefId, 'comments'] });
        queryClient.invalidateQueries({ queryKey: ['/api/briefs', briefId, 'comment-counts'] });
        
        // Show notification for new comment
        toast({
          title: "New comment received",
          description: `${message.comment?.author?.name || 'Someone'} added a comment${message.comment?.elementTitle ? ` on ${message.comment.elementTitle}` : ''}`,
          duration: 5000,
        });
      }
    });

    const unsubscribeStatusUpdate = subscribe(`comment-panel-status-${briefId}`, (message: any) => {
      if (message.type === 'comment_status_updated' && message.briefId === briefId) {
        // Invalidate comments query to refetch
        queryClient.invalidateQueries({ queryKey: ['/api/briefs', briefId, 'comments'] });
        queryClient.invalidateQueries({ queryKey: ['/api/briefs', briefId, 'comment-counts'] });
      }
    });

    return () => {
      unsubscribeNewComment();
      unsubscribeStatusUpdate();
    };
  }, [briefId, subscribe, queryClient]);

  // Fetch all comments for the brief
  const { data: comments = [], isLoading } = useQuery({
    queryKey: ['/api/briefs', briefId, 'comments'],
    queryFn: async () => {
      const response = await fetch(`/api/briefs/${briefId}/comments`);
      if (!response.ok) throw new Error('Failed to fetch comments');
      const data = await response.json();
      return data.comments || [];
    },
    enabled: open, // Only fetch when panel is open
  });

  // Update comment status mutation
  const updateStatusMutation = useMutation({
    mutationFn: async ({ commentId, status }: { commentId: number; status: string }) => {
      const response = await apiRequest('PATCH', `/api/comments/${commentId}/status`, { status });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/briefs', briefId] });
      toast({
        title: "Comment status updated",
        description: "The comment status has been successfully updated.",
      });
    },
    onError: () => {
      toast({
        title: "Update failed",
        description: "Failed to update comment status. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Add reply mutation
  const addReplyMutation = useMutation({
    mutationFn: async ({ parentId, content }: { parentId: number; content: string }) => {
      const response = await apiRequest('POST', `/api/briefs/${briefId}/comments`, {
        content,
        parentId,
        elementId: null, // Replies don't need element ID
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/briefs', briefId, 'comments'] });
      setReplyingTo(null);
      setReplyContent('');
      toast({
        title: "Reply added",
        description: "Your reply has been posted successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Reply failed",
        description: "Failed to add reply. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Filter comments based on status
  const filteredComments = useMemo(() => {
    // Ensure comments is always an array
    if (!Array.isArray(comments)) {
      return {};
    }
    
    let filtered = comments;
    
    if (statusFilter !== 'all') {
      filtered = filtered.filter((c: Comment) => c.status === statusFilter);
    }
    
    if (selectedElementId) {
      filtered = filtered.filter((c: Comment) => c.elementId === selectedElementId);
    }
    
    // Group by element
    const grouped = filtered.reduce((acc: any, comment: Comment) => {
      const key = comment.elementTitle || 'General Comments';
      if (!acc[key]) acc[key] = [];
      acc[key].push(comment);
      return acc;
    }, {});
    
    return grouped;
  }, [comments, statusFilter, selectedElementId]);

  const handleReply = (parentId: number) => {
    if (replyContent.trim()) {
      addReplyMutation.mutate({ parentId, content: replyContent.trim() });
    }
  };

  const handleExportComments = () => {
    // Placeholder for future export functionality
    toast({
      title: "Export coming soon",
      description: "Comment export functionality will be available in a future update.",
    });
  };

  const renderComment = (comment: Comment, isReply: boolean = false) => (
    <div
      key={comment.id}
      className={cn(
        "border rounded-lg p-4 space-y-3",
        isReply && "ml-8 mt-2",
        comment.status === 'resolved' && "bg-green-500/5 border-green-500/30",
        comment.status === 'hidden' && "bg-surface-high/5 border-surface-bright/30 opacity-60",
        comment.status === 'active' && "bg-blue-500/5 border-blue-500/30"
      )}
      data-testid={`comment-${comment.id}`}
    >
      {/* Comment Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1">
              <User className="w-3 h-3 text-on-surface-variant" />
              <span className="text-sm font-medium text-white">
                {comment.author?.name || 'Anonymous'}
              </span>
            </div>
            <div className="flex items-center gap-1 text-xs text-on-surface-variant">
              <Mail className="w-3 h-3" />
              <span>{comment.author?.email || 'No email'}</span>
            </div>
          </div>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Clock className="w-3 h-3" />
            <span>{format(new Date(comment.createdAt), 'MMM d, yyyy h:mm a')}</span>
          </div>
        </div>
        <Badge 
          variant="outline" 
          className={cn(
            "text-xs",
            comment.status === 'active' && "bg-blue-500/20 text-blue-400 border-blue-500/30",
            comment.status === 'resolved' && "bg-green-500/20 text-green-400 border-green-500/30",
            comment.status === 'hidden' && "bg-surface-high/20 text-on-surface-variant border-surface-bright/30"
          )}
        >
          {comment.status}
        </Badge>
      </div>

      {/* Comment Content */}
      <div className="text-sm text-on-surface whitespace-pre-wrap">
        {comment.content}
      </div>

      {/* Comment Actions */}
      <div className="flex items-center gap-2">
        {comment.status !== 'resolved' && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => updateStatusMutation.mutate({ 
              commentId: comment.id, 
              status: 'resolved' 
            })}
            className="h-7 text-xs bg-green-500/20 text-green-400 border-green-500/30 hover:bg-green-500/30"
            data-testid={`button-resolve-${comment.id}`}
          >
            <Check className="w-3 h-3 mr-1" />
            Resolve
          </Button>
        )}
        
        {comment.status === 'resolved' && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => updateStatusMutation.mutate({ 
              commentId: comment.id, 
              status: 'active' 
            })}
            className="h-7 text-xs bg-blue-500/20 text-blue-400 border-blue-500/30 hover:bg-blue-500/30"
            data-testid={`button-reopen-${comment.id}`}
          >
            Reopen
          </Button>
        )}
        
        {comment.status !== 'hidden' && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => updateStatusMutation.mutate({ 
              commentId: comment.id, 
              status: 'hidden' 
            })}
            className="h-7 text-xs bg-surface-high/20 text-on-surface-variant border-surface-bright/30 hover:bg-surface-high/30"
            data-testid={`button-hide-${comment.id}`}
          >
            <EyeOff className="w-3 h-3 mr-1" />
            Hide
          </Button>
        )}
        
        {!isReply && replyingTo !== comment.id && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => setReplyingTo(comment.id)}
            className="h-7 text-xs"
            data-testid={`button-reply-${comment.id}`}
          >
            <Reply className="w-3 h-3 mr-1" />
            Reply
          </Button>
        )}
      </div>

      {/* Reply Input */}
      {replyingTo === comment.id && (
        <div className="mt-3 ml-4 space-y-2">
          <Textarea
            value={replyContent}
            onChange={(e) => setReplyContent(e.target.value)}
            placeholder="Type your reply..."
            className="min-h-[60px] text-sm bg-black/30 border-surface-bright text-white"
            data-testid={`textarea-reply-${comment.id}`}
          />
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={() => handleReply(comment.id)}
              disabled={!replyContent.trim() || addReplyMutation.isPending}
              className="h-7 text-xs bg-blue-600 hover:bg-blue-700 text-white"
              data-testid={`button-send-reply-${comment.id}`}
            >
              {addReplyMutation.isPending ? 'Sending...' : 'Send Reply'}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setReplyingTo(null);
                setReplyContent('');
              }}
              className="h-7 text-xs"
              data-testid={`button-cancel-reply-${comment.id}`}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Render Replies */}
      {Array.isArray(comment.replies) && comment.replies.length > 0 && (
        <div className="mt-3 space-y-2">
          {(Array.isArray(comment.replies) ? comment.replies : []).map(reply => renderComment(reply, true))}
        </div>
      )}
    </div>
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:w-[540px] bg-keplo-body border-surface-bright max-h-screen overflow-y-auto">
        <SheetHeader className="border-b border-surface-bright pb-4 mb-4">
          <SheetTitle className="text-white flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-keplo-accent" />
            Comment Management
          </SheetTitle>
        </SheetHeader>

        {/* Toolbar */}
        <div className="flex items-center justify-between mb-4">
          <Tabs value={statusFilter} onValueChange={(v: any) => setStatusFilter(v)}>
            <TabsList className="bg-black/30">
              <TabsTrigger value="all" className="text-xs">
                All
              </TabsTrigger>
              <TabsTrigger value="active" className="text-xs">
                Active
              </TabsTrigger>
              <TabsTrigger value="resolved" className="text-xs">
                Resolved
              </TabsTrigger>
              <TabsTrigger value="hidden" className="text-xs">
                Hidden
              </TabsTrigger>
            </TabsList>
          </Tabs>
          
          <Button
            size="sm"
            variant="outline"
            onClick={handleExportComments}
            className="h-8 text-xs"
            data-testid="button-export-comments"
          >
            <FileDown className="w-3 h-3 mr-1" />
            Export
          </Button>
        </div>

        {/* Comments List */}
        <ScrollArea className="h-[calc(100vh-200px)]">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin w-6 h-6 border-2 border-keplo-accent border-t-transparent rounded-full" />
            </div>
          ) : Object.keys(filteredComments).length === 0 ? (
            <div className="text-center py-8">
              <MessageSquare className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-on-surface-variant">No comments to display</p>
            </div>
          ) : (
            <div className="space-y-6">
              {Object.entries(filteredComments || {}).map(([elementTitle, elementComments]) => (
                <div key={elementTitle} className="space-y-3">
                  <div className="flex items-center gap-2 text-sm font-medium text-keplo-accent">
                    <ChevronRight className="w-4 h-4" />
                    {elementTitle}
                  </div>
                  <div className="space-y-3">
                    {(Array.isArray(elementComments) ? elementComments as Comment[] : []).map(comment => renderComment(comment))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}

// ===== Main Export - Composite Component =====
interface OwnerCommentPanelProps {
  briefId: number;
  elements: Array<{ id: number; title: string; elementType: string }>;
}

export default function OwnerCommentPanel({ briefId, elements }: OwnerCommentPanelProps) {
  const [panelOpen, setPanelOpen] = useState(false);
  const [selectedElementId, setSelectedElementId] = useState<number | undefined>();

  const handleOpenPanel = (elementId?: number) => {
    setSelectedElementId(elementId);
    setPanelOpen(true);
  };

  return (
    <>
      {/* Comment Notification in Header */}
      <div className="fixed top-4 right-4 z-50">
        <CommentNotification briefId={briefId} onOpenPanel={() => handleOpenPanel()} />
      </div>

      {/* Comment Indicators on Elements */}
      {(Array.isArray(elements) ? elements : []).map(element => (
        <CommentIndicator
          key={element.id}
          briefId={briefId}
          elementId={element.id}
          onOpenPanel={handleOpenPanel}
        />
      ))}

      {/* Comment Management Panel */}
      <CommentManagementPanel
        briefId={briefId}
        open={panelOpen}
        onOpenChange={setPanelOpen}
        selectedElementId={selectedElementId}
      />
    </>
  );
}