import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { VotingDialog } from "./voting-dialog";
import { PollResultsView } from "./poll-results-view";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { 
  Star,
  Users,
  MessageSquare,
  Eye,
  TrendingUp,
  Clock,
  Grid3x3,
  Trash2,
  Shield
} from "lucide-react";

interface ActivePollsGridProps {
  userId: string;
}

export function ActivePollsGrid({ userId }: ActivePollsGridProps) {
  const [selectedPoll, setSelectedPoll] = useState<any>(null);
  const [votingOpen, setVotingOpen] = useState(false);
  const [resultsOpen, setResultsOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [pollToDelete, setPollToDelete] = useState<any>(null);
  
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: pollsData, isLoading } = useQuery<{
    success: boolean;
    polls: any[];
  }>({
    queryKey: ["/api/polls/active"],
    refetchInterval: 30000,
  });

  const polls = pollsData?.polls || [];

  const deletePollMutation = useMutation({
    mutationFn: async (pollId: number) => {
      const response = await apiRequest("DELETE", `/api/admin/polls/${pollId}`);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Poll Deleted",
        description: "The poll and all associated votes have been deleted successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/polls/active"] });
      queryClient.invalidateQueries({ queryKey: ["/api/polls/my-polls"] });
      setDeleteDialogOpen(false);
      setPollToDelete(null);
    },
    onError: (error: any) => {
      toast({
        title: "Failed to delete poll",
        description: error.message || "An error occurred while deleting the poll.",
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="bg-surface-base/50 border-surface-high">
            <CardHeader>
              <Skeleton className="h-6 w-3/4" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-40 w-full mb-4" />
              <Skeleton className="h-4 w-1/2" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (polls.length === 0) {
    return (
      <Card className="bg-surface-base/50 border-surface-high">
        <CardContent className="py-12 text-center">
          <TrendingUp className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-semibold mb-2">No Active Polls</h3>
          <p className="text-on-surface-variant max-w-md mx-auto">
            Be the first to create a poll and start getting valuable feedback on your SERP images!
          </p>
        </CardContent>
      </Card>
    );
  }

  const handleVote = (poll: any) => {
    setSelectedPoll(poll);
    setVotingOpen(true);
  };

  const handleViewResults = (poll: any) => {
    setSelectedPoll(poll);
    setResultsOpen(true);
  };

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {polls.map((poll: any) => {
          const hasVoted = poll.hasVoted;
          const isOwner = poll.userId === userId;
          const averageRating = poll.averageRating || 0;
          const voteCount = poll.voteCount || 0;

          return (
            <Card 
              key={poll.id} 
              className="bg-surface-base/50 border-surface-high hover:border-purple-700/50 transition-all group"
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <CardTitle className="text-base line-clamp-2 flex-1">{poll.title}</CardTitle>
                  <div className="flex items-center gap-2 ml-2">
                    {isOwner && (
                      <Badge className="bg-purple-600/20 text-purple-300 border-purple-600/50">
                        Your Poll
                      </Badge>
                    )}
                    {(user as any)?.isAdmin && (
                      <Badge className="bg-amber-600/20 text-amber-300 border-amber-600/50 flex items-center gap-1">
                        <Shield className="h-3 w-3" />
                        Admin
                      </Badge>
                    )}
                  </div>
                </div>
                {poll.description && (
                  <p className="text-sm text-on-surface-variant line-clamp-2 mt-2">
                    {poll.description}
                  </p>
                )}
              </CardHeader>
              
              <CardContent className="space-y-4">
                {/* Image Preview or SERP Grid */}
                {poll.pollType === 'serp' && poll.products ? (
                  <div className="bg-surface-high/50 dark:bg-black/30 rounded-lg p-3 border border-surface-bright">
                    <div className="grid grid-cols-3 gap-2">
                      {poll.products.slice(0, 6).map((product: any, idx: number) => (
                        <div key={product.id || idx} className="relative">
                          <div className="aspect-square bg-surface-low rounded overflow-hidden">
                            <img 
                              src={product.imageUrl}
                              alt={product.title}
                              className="w-full h-full object-contain p-1"
                              onError={(e) => {
                                e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0iI2YzZjRmNiIvPjwvc3ZnPg==';
                              }}
                            />
                          </div>
                          {product.isSponsoredAd && (
                            <span className="absolute top-1 right-1 bg-surface-bright text-white text-xs px-1 rounded">
                              Ad
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="mt-2 flex items-center justify-center gap-1">
                      <Grid3x3 className="h-3 w-3 text-purple-400" />
                      <span className="text-xs text-purple-300">
                        SERP Test • {poll.products.length} products
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="relative aspect-video bg-surface-high/50 dark:bg-black/30 rounded-lg overflow-hidden border border-surface-bright">
                    <img 
                      src={poll.imageUrl} 
                      alt={poll.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={(e) => {
                        e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iIzFmMjkzNyIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmaWxsPSIjOWNhM2FmIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSIyMCIgdGV4dC1hbmNob3I9Im1pZGRsZSI+SW1hZ2UgTm90IEF2YWlsYWJsZTwvdGV4dD48L3N2Zz4=';
                      }}
                    />
                    {voteCount > 0 && (
                      <div className="absolute top-2 right-2 bg-black/70 backdrop-blur-sm rounded-lg px-2 py-1">
                        <div className="flex items-center gap-1">
                          <Star className="h-3 w-3 text-keplo-accent fill-keplo-accent" />
                          <span className="text-sm font-bold text-on-surface">
                            {averageRating.toFixed(1)}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}
                
                {/* Stats */}
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1 text-on-surface-variant">
                      <Users className="h-3 w-3" />
                      <span>{voteCount} {voteCount === 1 ? 'vote' : 'votes'}</span>
                    </div>
                    {poll.endDate && (
                      <div className="flex items-center gap-1 text-on-surface-variant">
                        <Clock className="h-3 w-3" />
                        <span>
                          {new Date(poll.endDate) > new Date() 
                            ? `${Math.ceil((new Date(poll.endDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))}d left`
                            : 'Ended'
                          }
                        </span>
                      </div>
                    )}
                  </div>
                </div>
                
                {/* Action Buttons */}
                <div className="flex gap-2">
                  {!hasVoted && !isOwner && poll.status === 'active' ? (
                    <Button 
                      className="flex-1 bg-purple-600 hover:bg-purple-700"
                      onClick={() => handleVote(poll)}
                      data-testid={`button-vote-${poll.id}`}
                    >
                      <MessageSquare className="h-4 w-4 mr-2" />
                      Vote & Earn 1 Credit
                    </Button>
                  ) : (
                    <Button 
                      variant="outline"
                      className="flex-1"
                      onClick={() => handleViewResults(poll)}
                      data-testid={`button-results-${poll.id}`}
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      View Results
                    </Button>
                  )}
                  
                  {/* Admin Delete Button */}
                  {(user as any)?.isAdmin && (
                    <Button
                      variant="destructive"
                      size="icon"
                      onClick={() => {
                        setPollToDelete(poll);
                        setDeleteDialogOpen(true);
                      }}
                      data-testid={`button-delete-${poll.id}`}
                      className="bg-red-600/20 hover:bg-red-600/30 border-red-600/50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
                
                {hasVoted && !isOwner && (
                  <Badge variant="secondary" className="w-full justify-center bg-green-900/20 text-green-400 border-green-600/50">
                    ✓ You voted on this poll
                  </Badge>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Voting Dialog */}
      {selectedPoll && (
        <VotingDialog
          open={votingOpen}
          onOpenChange={setVotingOpen}
          poll={selectedPoll}
          userId={userId}
        />
      )}

      {/* Results Dialog */}
      {selectedPoll && (
        <PollResultsView
          open={resultsOpen}
          onOpenChange={setResultsOpen}
          pollId={selectedPoll.id}
          isOwner={selectedPoll.userId === userId}
        />
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Delete Poll"
        description="Are you sure you want to delete this poll? This will also delete all votes and cannot be undone."
        onConfirm={() => pollToDelete && deletePollMutation.mutate(pollToDelete.id)}
        confirmLabel="Delete Poll"
        cancelLabel="Cancel"
        variant="destructive"
        loading={deletePollMutation.isPending}
      />
    </>
  );
}