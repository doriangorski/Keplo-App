import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import type { KeploPoll, KeploPollVote, KeploPollSerpProduct } from "@shared/schema";
import { 
  Star, 
  Users, 
  MessageSquare, 
  Share2, 
  Lock,
  Copy,
  CheckCircle,
  TrendingUp,
  BarChart3,
  XCircle,
  Loader2,
  Grid3x3,
  Crown,
  Trash2,
  Shield
} from "lucide-react";

// Extended poll type for API response
interface PollWithDetails extends KeploPoll {
  imageUrl?: string; // Frontend field mapped from serpImageUrl
  votes?: KeploPollVote[];
  voteCount?: number;
  products?: (KeploPollSerpProduct & { voteCount?: number })[];
  serpSearchQuery?: string; // Field from API for SERP polls
}

interface PollResultsViewProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pollId: number;
  isOwner: boolean;
}

export function PollResultsView({ open, onOpenChange, pollId, isOwner }: PollResultsViewProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [deleteVoteDialogOpen, setDeleteVoteDialogOpen] = useState(false);
  const [voteToDelete, setVoteToDelete] = useState<KeploPollVote | null>(null);
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch poll details with results
  const { data: poll, isLoading } = useQuery<{ success: boolean; poll: PollWithDetails }>({
    queryKey: [`/api/polls/${pollId}`],
    enabled: open,
  });

  // Complete poll mutation
  const completePollMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", `/api/polls/${pollId}/complete`);
    },
    onSuccess: () => {
      toast({
        title: "Poll Completed",
        description: "Your poll has been closed successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/polls/active"] });
      queryClient.invalidateQueries({ queryKey: ["/api/polls/my-polls"] });
      queryClient.invalidateQueries({ queryKey: [`/api/polls/${pollId}`] });
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        title: "Failed to complete poll",
        description: error.message || "An error occurred.",
        variant: "destructive",
      });
    },
  });

  // Delete vote mutation
  const deleteVoteMutation = useMutation({
    mutationFn: async (voteId: number) => {
      const response = await apiRequest("DELETE", `/api/admin/polls/votes/${voteId}`);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Vote Deleted",
        description: "The vote has been deleted successfully.",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/polls/${pollId}`] });
      setDeleteVoteDialogOpen(false);
      setVoteToDelete(null);
    },
    onError: (error: any) => {
      toast({
        title: "Failed to delete vote",
        description: error.message || "An error occurred while deleting the vote.",
        variant: "destructive",
      });
    },
  });

  // Extract the actual poll from the API response
  const pollData = poll?.poll;

  const handleCopyLink = () => {
    if (pollData?.inviteToken) {
      const shareLink = `${window.location.origin}/polls/invite/${pollData.inviteToken}`;
      navigator.clipboard.writeText(shareLink);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
      
      toast({
        title: "Link Copied!",
        description: "Share this link to invite others to vote.",
      });
    }
  };

  // Calculate rating distribution
  const ratingDistribution = pollData?.votes ? 
    Array.from({ length: 11 }, (_, i) => ({
      rating: i,
      count: pollData.votes!.filter((v) => v.rating === i).length
    })) : [];

  const maxCount = Math.max(...ratingDistribution.map(d => d.count), 1);

  if (isLoading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[800px] bg-card border-border">
          <DialogHeader>
            <DialogTitle>Loading Results...</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (!pollData) {
    return null;
  }

  const averageRating = typeof pollData.averageRating === 'string' 
    ? parseFloat(pollData.averageRating) 
    : (pollData.averageRating || 0);
  const voteCount = pollData.voteCount || 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[900px] bg-card border-border max-h-[90vh]">
        <DialogHeader>
          <div className="flex items-start justify-between">
            <div>
              <DialogTitle className="text-xl font-bold mb-2">{pollData.title}</DialogTitle>
              <div className="flex items-center gap-4">
                <Badge 
                  variant={pollData.status === 'active' ? 'default' : 'secondary'}
                  className={pollData.status === 'active' ? 'bg-green-600/20 text-green-300 border-green-600/50' : ''}
                >
                  {pollData.status === 'active' ? 'Active' : 'Completed'}
                </Badge>
                <div className="flex items-center gap-2 text-sm text-on-surface-variant">
                  <Users className="h-3 w-3" />
                  <span>{voteCount} {voteCount === 1 ? 'vote' : 'votes'}</span>
                </div>
                {averageRating > 0 && (
                  <div className="flex items-center gap-1">
                    <Star className="h-4 w-4 text-keplo-accent fill-keplo-accent" />
                    <span className="font-bold">{averageRating.toFixed(1)}/10</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </DialogHeader>

        <ScrollArea className="max-h-[calc(90vh-200px)]">
          <div className="space-y-6 pr-4">
            {/* Image Preview or SERP Products Grid */}
            {pollData.pollType === 'serp' && pollData.products ? (
              <div className="space-y-4">
                {/* Amazon-style SERP Results */}
                <div className="bg-surface-low rounded-lg overflow-hidden">
                  {/* Amazon Header with blurred text */}
                  <div className="bg-[#131921] p-3">
                    <div className="flex items-center gap-3">
                      <div className="text-white font-bold text-xl">
                        <span className="blur-sm">amazon</span>
                      </div>
                      <div className="flex-1 bg-surface-low rounded px-3 py-1.5">
                        <input
                          type="text"
                          value={(() => {
                            // Extract first 3 words from first product title
                            if (pollData.products && pollData.products.length > 0) {
                              const firstProductTitle = pollData.products[0].title;
                              const words = firstProductTitle.split(' ').slice(0, 3).join(' ').toLowerCase();
                              return words || 'product search';
                            }
                            return pollData.searchQuery || 'product search';
                          })()}
                          readOnly
                          className="w-full outline-none text-sm text-on-surface-variant"
                          placeholder="Search"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Results count header */}
                  <div className="border-b bg-surface-lowest px-4 py-2">
                    <p className="text-xs text-on-surface-variant">
                      1-{pollData.products.length} of over 1,000 results for{' '}
                      <span className="text-orange-600 font-medium blur-sm">"{(() => {
                        // Extract first 3 words from first product title for consistency
                        if (pollData.products && pollData.products.length > 0) {
                          const firstProductTitle = pollData.products[0].title;
                          const words = firstProductTitle.split(' ').slice(0, 3).join(' ').toLowerCase();
                          return words || 'product';
                        }
                        return pollData.searchQuery || 'product';
                      })()}"</span>
                    </p>
                  </div>

                  {/* Product Grid with Amazon styling */}
                  {(() => {
                    const winningProduct = pollData.products.reduce((prev, current) => 
                      (current.voteCount! > prev.voteCount!) ? current : prev
                    , pollData.products[0]);
                    
                    return (
                      <div className="bg-surface-lowest p-4">
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                          {pollData.products.sort((a, b) => (b.voteCount || 0) - (a.voteCount || 0)).map((product) => (
                            <div 
                              key={product.asin}
                              className={`relative bg-surface-low rounded border ${
                                product.voteCount === winningProduct.voteCount && product.voteCount > 0
                                  ? 'border-orange-500 ring-2 ring-orange-300' 
                                  : 'border-surface-high'
                              } overflow-hidden hover:shadow-lg transition-shadow`}
                              data-testid={`serp-result-${product.asin}`}
                            >
                              {/* Winner badge */}
                              {product.voteCount === winningProduct.voteCount && product.voteCount > 0 && (
                                <div className="absolute top-2 right-2 z-10">
                                  <div className="bg-orange-500 text-white rounded-full p-1.5">
                                    <Crown className="h-4 w-4" />
                                  </div>
                                </div>
                              )}
                              
                              {/* Product Image - Amazon-style rectangular aspect ratio */}
                              <div className="bg-surface-low p-2">
                                <div className="relative w-full h-[150px] bg-surface-low">
                                  <img 
                                    src={product.imageUrl}
                                    alt={product.title}
                                    className="w-full h-full object-contain"
                                  />
                                </div>
                              </div>
                              
                              {/* Product Details - compact like Amazon */}
                              <div className="p-2 space-y-1 bg-surface-low">
                                {/* Title with blur - smaller */}
                                <p className="text-xs text-on-surface line-clamp-2 blur-sm hover:text-orange-600 transition-colors" style={{ minHeight: '32px' }}>
                                  {product.title}
                                </p>
                                
                                {/* Price with blur - smaller */}
                                <div className="text-base font-bold text-on-surface blur-sm">
                                  {product.price}
                                </div>
                                
                                {/* Vote Statistics Section - compact */}
                                <div className="pt-1 border-t border-surface-high space-y-0.5">
                                  <div className="flex justify-between items-center">
                                    <span className="text-[10px] text-muted-foreground">Test Results:</span>
                                    <span className="text-xs font-bold text-orange-600">{product.voteCount || 0} votes</span>
                                  </div>
                                  {voteCount > 0 && (
                                    <>
                                      <div className="bg-surface-high rounded-full h-1.5 overflow-hidden">
                                        <div 
                                          className="h-full bg-orange-500 transition-all duration-300"
                                          style={{ 
                                            width: `${((product.voteCount || 0) / voteCount) * 100}%` 
                                          }}
                                        />
                                      </div>
                                      <p className="text-[10px] text-center text-muted-foreground font-medium">
                                        {((product.voteCount || 0) / voteCount * 100).toFixed(0)}% CTR
                                      </p>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            ) : (
              <div className="bg-surface-high/50 dark:bg-black/30 rounded-lg border border-surface-bright p-2">
                <img 
                  src={pollData.imageUrl} 
                  alt={pollData.title}
                  className="w-full h-auto max-h-[300px] object-contain rounded-lg"
                />
              </div>
            )}

            {/* Rating Distribution Chart */}
            {voteCount > 0 && (
              <Card className="bg-surface-high/50 dark:bg-black/30 border-surface-bright">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-2 mb-4">
                    <BarChart3 className="h-4 w-4 text-purple-400" />
                    <h3 className="font-semibold">Rating Distribution</h3>
                  </div>
                  <div className="space-y-2">
                    {ratingDistribution.map((item) => (
                      <div key={item.rating} className="flex items-center gap-3">
                        <span className="text-xs w-4 text-right">{item.rating}</span>
                        <div className="flex-1 bg-surface-low rounded-full h-6 relative overflow-hidden">
                          <div 
                            className="absolute inset-y-0 left-0 bg-gradient-to-r from-purple-600 to-blue-600 rounded-full flex items-center justify-end pr-2"
                            style={{ width: `${(item.count / maxCount) * 100}%` }}
                          >
                            {item.count > 0 && (
                              <span className="text-xs text-on-surface font-medium">
                                {item.count}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Votes List */}
            {isOwner && pollData.votes && pollData.votes.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-purple-400" />
                  <h3 className="font-semibold">Feedback from Voters</h3>
                  {(user as any)?.isAdmin && (
                    <Badge className="bg-amber-600/20 text-amber-300 border-amber-600/50 flex items-center gap-1 ml-auto">
                      <Shield className="h-3 w-3" />
                      Admin View
                    </Badge>
                  )}
                </div>
                {pollData.votes.map((vote, index) => (
                  <Card key={index} className="bg-surface-high/50 dark:bg-black/30 border-surface-bright">
                    <CardContent className="pt-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Star className="h-4 w-4 text-keplo-accent fill-keplo-accent" />
                          <span className="font-bold">{vote.rating}/10</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">
                            {vote.createdAt ? new Date(vote.createdAt).toLocaleDateString() : 'Unknown'}
                          </span>
                          {(user as any)?.isAdmin && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 hover:bg-red-600/20"
                              onClick={() => {
                                setVoteToDelete(vote);
                                setDeleteVoteDialogOpen(true);
                              }}
                              data-testid={`button-admin-delete-vote-${vote.id}`}
                            >
                              <Trash2 className="h-3 w-3 text-red-400" />
                            </Button>
                          )}
                        </div>
                      </div>
                      <p className="text-sm text-on-surface">{vote.comment}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {/* No votes message */}
            {voteCount === 0 && (
              <Alert className="bg-blue-900/20 border-blue-700/50">
                <TrendingUp className="h-4 w-4 text-blue-400" />
                <AlertDescription className="text-on-surface">
                  No votes yet. Share this poll to start collecting valuable feedback!
                </AlertDescription>
              </Alert>
            )}

            {/* Share Link Section (for owners) */}
            {isOwner && pollData.status === 'active' && (
              <Card className="bg-purple-900/20 border-purple-700/50">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-2 mb-3">
                    <Share2 className="h-4 w-4 text-purple-400" />
                    <h3 className="font-semibold">Share Poll</h3>
                  </div>
                  <div className="flex gap-2">
                    <input 
                      type="text"
                      value={`${window.location.origin}/polls/invite/${pollData.inviteToken}`}
                      readOnly
                      className="flex-1 bg-surface-high dark:bg-black/50 border border-surface-bright rounded px-3 py-2 text-sm text-on-surface"
                      data-testid="input-share-link"
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleCopyLink}
                      data-testid="button-copy-link"
                    >
                      {copiedLink ? (
                        <>
                          <CheckCircle className="h-4 w-4 mr-2 text-green-400" />
                          Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4 mr-2" />
                          Copy
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </ScrollArea>

        <DialogFooter>
          {isOwner && pollData.status === 'active' && (
            <Button
              variant="destructive"
              onClick={() => completePollMutation.mutate()}
              disabled={completePollMutation.isPending}
              data-testid="button-complete-poll"
            >
              {completePollMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Completing...
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4 mr-2" />
                  Complete Poll
                </>
              )}
            </Button>
          )}
          <Button 
            variant="outline" 
            onClick={() => onOpenChange(false)}
            data-testid="button-close-results"
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>

      {/* Delete Vote Confirmation Dialog */}
      <ConfirmDialog
        open={deleteVoteDialogOpen}
        onOpenChange={setDeleteVoteDialogOpen}
        title="Delete Vote"
        description="Are you sure you want to delete this vote? This action cannot be undone."
        onConfirm={() => {
          if (voteToDelete) {
            deleteVoteMutation.mutate(voteToDelete.id);
          }
        }}
        confirmLabel="Delete Vote"
        cancelLabel="Cancel"
        variant="destructive"
        loading={deleteVoteMutation.isPending}
      />
    </Dialog>
  );
}