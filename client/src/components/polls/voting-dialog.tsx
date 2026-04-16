import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Star, Loader2, CheckCircle, MessageSquare, Trophy } from "lucide-react";
import { SerpTestVoting } from "./serp-test-voting";

interface VotingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  poll: any;
  userId: string;
}

export function VotingDialog({ open, onOpenChange, poll, userId }: VotingDialogProps) {
  const [rating, setRating] = useState([5]);
  const [comment, setComment] = useState("");
  const [showSuccess, setShowSuccess] = useState(false);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const voteMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/polls/${poll.id}/vote`, {
        rating: rating[0],
        comment
      });
      return response.json();
    },
    onSuccess: () => {
      setShowSuccess(true);
      
      // Refresh polls data
      queryClient.invalidateQueries({ queryKey: ["/api/polls/active"] });
      queryClient.invalidateQueries({ queryKey: [`/api/polls/${poll.id}`] });
      
      // Show success for 2 seconds then close
      setTimeout(() => {
        setShowSuccess(false);
        setRating([5]);
        setComment("");
        onOpenChange(false);
        
        toast({
          title: "Credit Earned! 💰",
          description: "You've earned 1 credit for providing valuable feedback.",
          className: "bg-green-900/20 border-green-700/50",
        });
      }, 2000);
    },
    onError: (error: any) => {
      toast({
        title: "Failed to submit vote",
        description: error.message || "An error occurred while submitting your vote.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (comment.length < 100) {
      toast({
        title: "Comment too short",
        description: "Please provide at least 100 characters of feedback.",
        variant: "destructive",
      });
      return;
    }
    
    voteMutation.mutate();
  };

  const getRatingLabel = (value: number) => {
    if (value <= 2) return { text: "Poor", color: "text-red-400" };
    if (value <= 4) return { text: "Below Average", color: "text-orange-400" };
    if (value <= 6) return { text: "Average", color: "text-keplo-accent" };
    if (value <= 8) return { text: "Good", color: "text-green-400" };
    return { text: "Excellent", color: "text-emerald-400" };
  };

  const ratingLabel = getRatingLabel(rating[0]);

  if (showSuccess) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[500px] bg-card border-border">
          <div className="py-12 text-center">
            <div className="flex justify-center mb-4">
              <div className="p-3 bg-green-600/20 rounded-full">
                <Trophy className="h-12 w-12 text-green-400" />
              </div>
            </div>
            <h3 className="text-2xl font-bold mb-2">Thank You!</h3>
            <p className="text-on-surface mb-6">Your vote has been submitted successfully.</p>
            <Badge className="bg-green-600/20 text-green-300 border-green-600/50 px-4 py-2">
              <CheckCircle className="h-4 w-4 mr-2" />
              +1 Credit Earned
            </Badge>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // For SERP tests, use the dedicated SERP voting component
  if (poll.pollType === 'serp') {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[900px] bg-card border-border max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Vote on SERP Test</DialogTitle>
          </DialogHeader>
          
          <SerpTestVoting
            poll={poll}
            onVoteComplete={() => {
              onOpenChange(false);
              queryClient.invalidateQueries({ queryKey: ["/api/polls/active"] });
              queryClient.invalidateQueries({ queryKey: [`/api/polls/${poll.id}`] });
              toast({
                title: "Credit Earned! 💰",
                description: "You've earned 1 credit for providing valuable feedback.",
                className: "bg-green-900/20 border-green-700/50",
              });
            }}
          />
        </DialogContent>
      </Dialog>
    );
  }

  // Regular image poll voting interface
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] bg-card border-border max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">Vote on SERP Image Test</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Poll Info */}
          <div className="bg-surface-high/50 dark:bg-black/30 rounded-lg p-4 border border-surface-high">
            <h3 className="font-semibold mb-2">{poll.title}</h3>
            {poll.description && (
              <p className="text-sm text-on-surface-variant">{poll.description}</p>
            )}
          </div>
          
          {/* Image Display */}
          <div className="space-y-2">
            <Label>SERP Image</Label>
            <div className="relative bg-surface-high/50 dark:bg-black/30 rounded-lg border border-surface-bright p-2">
              <img 
                src={poll.imageUrl} 
                alt={poll.title}
                className="w-full h-auto max-h-[400px] object-contain rounded-lg"
                data-testid="img-poll-voting"
              />
            </div>
          </div>
          
          {/* Rating Slider */}
          <div className="space-y-2">
            <Label>Rating</Label>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-3xl font-bold">{rating[0]}/10</span>
                <Badge className={`${ratingLabel.color} bg-surface-high/50 dark:bg-black/30 border-surface-bright`}>
                  {ratingLabel.text}
                </Badge>
              </div>
              <Slider
                value={rating}
                onValueChange={setRating}
                min={0}
                max={10}
                step={1}
                className="w-full"
                data-testid="slider-rating"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>0 (Poor)</span>
                <span>5 (Average)</span>
                <span>10 (Excellent)</span>
              </div>
            </div>
          </div>
          
          {/* Comment Textarea */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="comment">Your Feedback</Label>
              <span className={`text-xs ${comment.length >= 100 ? 'text-green-400' : 'text-on-surface-variant'}`}>
                {comment.length}/100 minimum
              </span>
            </div>
            <Textarea
              id="comment"
              placeholder="Share your thoughts on this SERP image. What works well? What could be improved? How would it perform in search results? (minimum 100 characters)"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="bg-surface-high dark:bg-black/50 border-surface-bright min-h-[120px]"
              maxLength={1000}
              data-testid="textarea-voting-comment"
            />
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1 text-on-surface-variant">
                <MessageSquare className="h-3 w-3" />
                <span>Provide constructive feedback to help improve the image</span>
              </div>
              <span className="text-on-surface-variant">{comment.length}/1000</span>
            </div>
          </div>
          
          <Alert className="bg-green-900/20 border-green-700/50">
            <Trophy className="h-4 w-4 text-green-400" />
            <AlertDescription className="text-on-surface">
              Submit your vote to earn <span className="font-bold text-green-400">1 credit</span> as a reward for your valuable feedback.
            </AlertDescription>
          </Alert>
          
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={voteMutation.isPending}
              data-testid="button-cancel-vote"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={voteMutation.isPending || comment.length < 100}
              className="bg-purple-600 hover:bg-purple-700"
              data-testid="button-submit-vote"
            >
              {voteMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Star className="h-4 w-4 mr-2" />
                  Submit Vote & Earn Credit
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}