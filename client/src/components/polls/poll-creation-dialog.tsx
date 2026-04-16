import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { ImageIcon, Loader2, AlertCircle } from "lucide-react";

interface PollCreationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
}

export function PollCreationDialog({ open, onOpenChange, userId }: PollCreationDialogProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imagePreviewError, setImagePreviewError] = useState(false);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const createPollMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/polls", {
        title,
        description: description || undefined,
        serpImageUrl: imageUrl
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Poll Created! 🎉",
        description: "Your SERP image test has been created successfully.",
      });
      
      // Reset form
      setTitle("");
      setDescription("");
      setImageUrl("");
      setImagePreviewError(false);
      
      // Refresh polls data
      queryClient.invalidateQueries({ queryKey: ["/api/polls/active"] });
      queryClient.invalidateQueries({ queryKey: ["/api/polls/my-polls"] });
      
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        title: "Failed to create poll",
        description: error.message || "An error occurred while creating the poll.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    if (!title.trim()) {
      toast({
        title: "Missing title",
        description: "Please provide a title for your poll.",
        variant: "destructive",
      });
      return;
    }
    
    if (!imageUrl.trim()) {
      toast({
        title: "Missing image URL",
        description: "Please provide a SERP image URL for testing.",
        variant: "destructive",
      });
      return;
    }
    
    // Basic URL validation
    try {
      new URL(imageUrl);
    } catch {
      toast({
        title: "Invalid URL",
        description: "Please provide a valid image URL.",
        variant: "destructive",
      });
      return;
    }
    
    createPollMutation.mutate();
  };

  const handleImageUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const url = e.target.value;
    setImageUrl(url);
    setImagePreviewError(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] bg-card border-border">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold flex items-center gap-2">
            <ImageIcon className="h-5 w-5 text-purple-400" />
            Create SERP Image Test
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="title">Poll Title *</Label>
            <Input
              id="title"
              placeholder="e.g., Which hero image converts better?"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="bg-surface-high dark:bg-black/50 border-surface-bright"
              maxLength={100}
              data-testid="input-poll-title"
            />
            <p className="text-xs text-on-surface-variant">{title.length}/100 characters</p>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="description">Description (optional)</Label>
            <Textarea
              id="description"
              placeholder="Provide context about your SERP image test..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="bg-surface-high dark:bg-black/50 border-surface-bright min-h-[80px]"
              maxLength={500}
              data-testid="textarea-poll-description"
            />
            <p className="text-xs text-on-surface-variant">{description.length}/500 characters</p>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="imageUrl">SERP Image URL *</Label>
            <Input
              id="imageUrl"
              type="url"
              placeholder="https://example.com/your-serp-image.jpg"
              value={imageUrl}
              onChange={handleImageUrlChange}
              className="bg-surface-high dark:bg-black/50 border-surface-bright"
              data-testid="input-image-url"
            />
            <p className="text-xs text-on-surface-variant">Enter the URL of your SERP main image</p>
          </div>
          
          {/* Image Preview */}
          {imageUrl && (
            <div className="space-y-2">
              <Label>Image Preview</Label>
              <div className="relative bg-surface-high/50 dark:bg-black/30 rounded-lg border border-surface-bright p-4">
                {!imagePreviewError ? (
                  <img 
                    src={imageUrl} 
                    alt="SERP preview"
                    className="w-full h-auto max-h-[300px] object-contain rounded-lg"
                    onError={() => setImagePreviewError(true)}
                    data-testid="img-preview"
                  />
                ) : (
                  <div className="flex items-center justify-center h-[200px] text-muted-foreground">
                    <div className="text-center">
                      <AlertCircle className="h-8 w-8 mx-auto mb-2 text-red-400" />
                      <p className="text-sm">Failed to load image preview</p>
                      <p className="text-xs mt-1">Please check your URL</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
          
          <Alert className="bg-purple-900/20 border-purple-700/50">
            <AlertCircle className="h-4 w-4 text-purple-400" />
            <AlertDescription className="text-on-surface">
              Your poll will be visible to all Keplo users. Participants earn 1 credit for providing quality feedback.
            </AlertDescription>
          </Alert>
          
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={createPollMutation.isPending}
              data-testid="button-cancel"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createPollMutation.isPending || !title.trim() || !imageUrl.trim()}
              className="bg-purple-600 hover:bg-purple-700"
              data-testid="button-create-poll"
            >
              {createPollMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                "Create Poll"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}