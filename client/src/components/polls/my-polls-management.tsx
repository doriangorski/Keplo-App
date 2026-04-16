import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PollResultsView } from "./poll-results-view";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { 
  Star,
  Users,
  Eye,
  Share2,
  Lock,
  CheckCircle,
  Clock,
  Copy,
  Loader2,
  Package,
  TrendingUp,
  Trash2,
  Shield
} from "lucide-react";

interface MyPollsManagementProps {
  userId: string;
}

export function MyPollsManagement({ userId }: MyPollsManagementProps) {
  const [selectedPoll, setSelectedPoll] = useState<any>(null);
  const [resultsOpen, setResultsOpen] = useState(false);
  const [copiedLinks, setCopiedLinks] = useState<Record<number, boolean>>({});
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [pollToDelete, setPollToDelete] = useState<any>(null);
  
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: pollsData, isLoading } = useQuery({
    queryKey: ["/api/polls/my-polls"],
    refetchInterval: 30000,
  });

  const polls = pollsData?.polls || [];

  const completePollMutation = useMutation({
    mutationFn: async (pollId: number) => {
      const response = await apiRequest("POST", `/api/polls/${pollId}/complete`);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Poll Completed",
        description: "Your poll has been closed successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/polls/my-polls"] });
      queryClient.invalidateQueries({ queryKey: ["/api/polls/active"] });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to complete poll",
        description: error.message || "An error occurred.",
        variant: "destructive",
      });
    },
  });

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
      queryClient.invalidateQueries({ queryKey: ["/api/polls/my-polls"] });
      queryClient.invalidateQueries({ queryKey: ["/api/polls/active"] });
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

  const handleCopyLink = (poll: any) => {
    const shareLink = `${window.location.origin}/polls/invite/${poll.inviteToken}`;
    navigator.clipboard.writeText(shareLink);
    
    setCopiedLinks({ ...copiedLinks, [poll.id]: true });
    setTimeout(() => {
      setCopiedLinks(prev => ({ ...prev, [poll.id]: false }));
    }, 2000);
    
    toast({
      title: "Link Copied!",
      description: "Share this link to invite others to vote.",
    });
  };

  const handleViewResults = (poll: any) => {
    setSelectedPoll(poll);
    setResultsOpen(true);
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2].map((i) => (
          <Card key={i} className="bg-surface-base/50 border-surface-high">
            <CardHeader>
              <Skeleton className="h-6 w-3/4" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-20 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const activePolls = polls.filter((p: any) => p.status === 'active');
  const completedPolls = polls.filter((p: any) => p.status === 'completed');

  if (polls.length === 0) {
    return (
      <Card className="bg-surface-base/50 border-surface-high">
        <CardContent className="py-12 text-center">
          <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-semibold mb-2">No Polls Yet</h3>
          <p className="text-on-surface-variant max-w-md mx-auto">
            Create your first poll to start collecting valuable feedback on your SERP images.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Tabs defaultValue="active" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2 bg-surface-base/50">
          <TabsTrigger value="active" className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            Active ({activePolls.length})
          </TabsTrigger>
          <TabsTrigger value="completed" className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4" />
            Completed ({completedPolls.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="space-y-4">
          {activePolls.length === 0 ? (
            <Card className="bg-surface-base/50 border-surface-high">
              <CardContent className="py-8 text-center">
                <Clock className="h-8 w-8 mx-auto mb-3 text-muted-foreground" />
                <p className="text-on-surface-variant">No active polls</p>
              </CardContent>
            </Card>
          ) : (
            activePolls.map((poll: any) => (
              <Card key={poll.id} className="bg-surface-base/50 border-surface-high">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg">{poll.title}</CardTitle>
                      {poll.description && (
                        <p className="text-sm text-on-surface-variant mt-1">{poll.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className="bg-green-600/20 text-green-300 border-green-600/50">
                        Active
                      </Badge>
                      {(user as any)?.isAdmin && (
                        <Badge className="bg-amber-600/20 text-amber-300 border-amber-600/50 flex items-center gap-1">
                          <Shield className="h-3 w-3" />
                          Admin
                        </Badge>
                      )}
                    </div>
                  </div>
                </CardHeader>
                
                <CardContent className="space-y-4">
                  {/* Stats */}
                  <div className="flex items-center gap-6 text-sm">
                    <div className="flex items-center gap-2 text-on-surface-variant">
                      <Users className="h-4 w-4" />
                      <span>{poll.voteCount || 0} votes</span>
                    </div>
                    {poll.voteCount > 0 && (
                      <div className="flex items-center gap-2 text-on-surface-variant">
                        <Star className="h-4 w-4 text-keplo-accent" />
                        <span>{poll.averageRating?.toFixed(1) || 0} rating</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2 text-on-surface-variant">
                      <Clock className="h-4 w-4" />
                      <span>Created {new Date(poll.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                  
                  {/* Share Link */}
                  <div className="flex gap-2">
                    <input 
                      type="text"
                      value={`${window.location.origin}/polls/invite/${poll.inviteToken}`}
                      readOnly
                      className="flex-1 bg-surface-high dark:bg-black/50 border border-surface-bright rounded px-3 py-2 text-sm text-on-surface"
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleCopyLink(poll)}
                      data-testid={`button-copy-${poll.id}`}
                    >
                      {copiedLinks[poll.id] ? (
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
                  
                  {/* Actions */}
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      className="flex-1"
                      onClick={() => handleViewResults(poll)}
                      data-testid={`button-view-${poll.id}`}
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      View Results
                    </Button>
                    <Button 
                      variant="destructive"
                      onClick={() => completePollMutation.mutate(poll.id)}
                      disabled={completePollMutation.isPending}
                      data-testid={`button-complete-${poll.id}`}
                    >
                      {completePollMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <Lock className="h-4 w-4 mr-2" />
                          Complete
                        </>
                      )}
                    </Button>
                    
                    {/* Admin Delete Button */}
                    {(user as any)?.isAdmin && (
                      <Button
                        variant="destructive"
                        size="icon"
                        onClick={() => {
                          setPollToDelete(poll);
                          setDeleteDialogOpen(true);
                        }}
                        data-testid={`button-admin-delete-${poll.id}`}
                        className="bg-red-600/20 hover:bg-red-600/30 border-red-600/50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="completed" className="space-y-4">
          {completedPolls.length === 0 ? (
            <Card className="bg-surface-base/50 border-surface-high">
              <CardContent className="py-8 text-center">
                <CheckCircle className="h-8 w-8 mx-auto mb-3 text-muted-foreground" />
                <p className="text-on-surface-variant">No completed polls</p>
              </CardContent>
            </Card>
          ) : (
            completedPolls.map((poll: any) => (
              <Card key={poll.id} className="bg-surface-base/50 border-surface-high">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg">{poll.title}</CardTitle>
                      {poll.description && (
                        <p className="text-sm text-on-surface-variant mt-1">{poll.description}</p>
                      )}
                    </div>
                    <Badge variant="secondary">
                      Completed
                    </Badge>
                  </div>
                </CardHeader>
                
                <CardContent className="space-y-4">
                  {/* Final Stats */}
                  <div className="grid grid-cols-3 gap-4">
                    <div className="text-center">
                      <div className="flex items-center justify-center gap-1 mb-1">
                        <Star className="h-4 w-4 text-keplo-accent fill-keplo-accent" />
                        <span className="text-xl font-bold">{poll.averageRating?.toFixed(1) || 0}</span>
                      </div>
                      <p className="text-xs text-on-surface-variant">Average Rating</p>
                    </div>
                    <div className="text-center">
                      <div className="flex items-center justify-center gap-1 mb-1">
                        <Users className="h-4 w-4 text-blue-400" />
                        <span className="text-xl font-bold">{poll.voteCount || 0}</span>
                      </div>
                      <p className="text-xs text-on-surface-variant">Total Votes</p>
                    </div>
                    <div className="text-center">
                      <div className="flex items-center justify-center gap-1 mb-1">
                        <CheckCircle className="h-4 w-4 text-green-400" />
                        <span className="text-xl font-bold">{poll.voteCount || 0}</span>
                      </div>
                      <p className="text-xs text-on-surface-variant">Credits Earned</p>
                    </div>
                  </div>
                  
                  {/* View Results Button */}
                  <Button 
                    variant="outline" 
                    className="w-full"
                    onClick={() => handleViewResults(poll)}
                    data-testid={`button-view-completed-${poll.id}`}
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    View Final Results
                  </Button>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>

      {/* Results Dialog */}
      {selectedPoll && (
        <PollResultsView
          open={resultsOpen}
          onOpenChange={setResultsOpen}
          pollId={selectedPoll.id}
          isOwner={true}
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