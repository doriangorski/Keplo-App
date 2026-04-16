import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Share2, Copy, Check, ExternalLink, RefreshCw } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

interface ShareButtonProps {
  analysisId: number;
  analysisTitle?: string;
}

export function ShareButton({ analysisId, analysisTitle }: ShareButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [shareUrl, setShareUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const [isRegenerating, setIsRegenerating] = useState(false);

  const generateShareMutation = useMutation({
    mutationFn: async (forceRegenerate: boolean = false) => {
      const response = await fetch(`/api/analyses/${analysisId}/share`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ forceRegenerate }),
      });
      
      if (!response.ok) {
        throw new Error("Failed to generate share URL");
      }
      
      return response.json();
    },
    onSuccess: (data: any) => {
      setShareUrl(data.shareUrl);
      if (isRegenerating) {
        toast({
          title: "Link Regenerated",
          description: "A new share link has been created. Previous links will no longer work.",
        });
      }
      setIsRegenerating(false);
    },
    onError: (error) => {
      console.error("Error generating share URL:", error);
      setIsRegenerating(false);
      toast({
        title: "Error",
        description: "Failed to generate share URL",
        variant: "destructive",
      });
    },
  });

  const handleShare = () => {
    setIsRegenerating(false);
    generateShareMutation.mutate(false);
  };

  const handleRegenerate = () => {
    setIsRegenerating(true);
    generateShareMutation.mutate(true);
  };

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast({
        title: "Copied!",
        description: "Share URL copied to clipboard",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error("Failed to copy:", error);
      toast({
        title: "Error",
        description: "Failed to copy URL",
        variant: "destructive",
      });
    }
  };

  const openInNewTab = () => {
    window.open(shareUrl, '_blank');
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="accent" size="sm" className="gap-2 h-8 px-3 text-xs min-h-0">
          <Share2 className="h-3 w-3" />
          <span className="hidden sm:inline">Share</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Share2 className="h-5 w-5" />
            Share Analysis
          </DialogTitle>
          <DialogDescription>
            Create a public link to share this analysis report with others
          </DialogDescription>
        </DialogHeader>
        
        {!shareUrl ? (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Generate a public link to share this analysis with others. Anyone with the link will be able to view the complete analysis report.
            </p>
            
            {analysisTitle && (
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-sm font-medium">{analysisTitle}</p>
              </div>
            )}

            <Button 
              onClick={handleShare} 
              disabled={generateShareMutation.isPending}
              className="w-full"
            >
              {generateShareMutation.isPending ? (
                <>
                  <div className="animate-spin w-4 h-4 border-2 border-primary border-t-transparent rounded-full mr-2" />
                  Generating...
                </>
              ) : (
                <>
                  <Share2 className="h-4 w-4 mr-2" />
                  Generate Share URL
                </>
              )}
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Your analysis is publicly accessible via this link:
            </p>
            
            <div className="space-y-2">
              <Label htmlFor="share-url">Share URL</Label>
              <div className="flex gap-2">
                <Input
                  id="share-url"
                  value={shareUrl}
                  readOnly
                  className="font-mono text-sm"
                />
                <Button
                  onClick={copyToClipboard}
                  variant="outline"
                  size="sm"
                  className="shrink-0"
                >
                  {copied ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>

            <div className="flex gap-2">
              <Button
                onClick={openInNewTab}
                variant="outline"
                className="flex-1 gap-2"
              >
                <ExternalLink className="h-4 w-4" />
                Preview
              </Button>
              <Button
                onClick={copyToClipboard}
                className="flex-1 gap-2"
              >
                <Copy className="h-4 w-4" />
                Copy Link
              </Button>
            </div>

            <div className="pt-2 border-t border-border">
              <Button
                onClick={handleRegenerate}
                variant="ghost"
                size="sm"
                disabled={generateShareMutation.isPending}
                className="w-full text-muted-foreground hover:text-foreground gap-2"
              >
                {generateShareMutation.isPending ? (
                  <>
                    <div className="animate-spin w-3 h-3 border-2 border-muted-foreground border-t-transparent rounded-full" />
                    Regenerating...
                  </>
                ) : (
                  <>
                    <RefreshCw className="h-3 w-3" />
                    Regenerate Link
                  </>
                )}
              </Button>
              <p className="text-xs text-muted-foreground text-center mt-1">
                Creates a new link and invalidates the previous one
              </p>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
