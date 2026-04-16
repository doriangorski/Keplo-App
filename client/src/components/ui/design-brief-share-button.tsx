import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Share2, Copy, Check, ExternalLink, Link2 } from "lucide-react";

interface DesignBriefShareButtonProps {
  briefId: number;
  briefTitle?: string;
}

export function DesignBriefShareButton({ briefId, briefTitle }: DesignBriefShareButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [shareUrl, setShareUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const generateShareMutation = useMutation({
    mutationFn: async () => {
      console.log(`🔗 Generating share URL for brief ${briefId}`);
      
      const response = await fetch(`/api/share-brief/${briefId}`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
      });
      
      console.log(`📡 Share response status: ${response.status}`);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
        console.error("❌ Share request failed:", response.status, errorData);
        throw new Error(errorData.message || `HTTP ${response.status}: Failed to generate share URL`);
      }
      
      const data = await response.json();
      console.log("✅ Share URL generated:", data.shareUrl);
      return data;
    },
    onSuccess: (data: any) => {
      setShareUrl(data.shareUrl);
      toast({
        title: "Share link created",
        description: "Your design brief is now publicly shareable",
      });
    },
    onError: (error: any) => {
      console.error("❌ Error generating share URL:", error);
      toast({
        title: "Sharing Failed", 
        description: error.message || "Failed to generate share URL",
        variant: "destructive",
      });
    },
  });

  const handleShare = () => {
    generateShareMutation.mutate();
  };

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast({
        title: "Link copied",
        description: "Share URL copied to clipboard",
      });
      setTimeout(() => setCopied(false), 2500);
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
    <Dialog open={isOpen} onOpenChange={(open) => {
      setIsOpen(open);
      if (!open) {
        setCopied(false);
      }
    }}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Share2 className="h-4 w-4" />
          Share Brief
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md" style={{ background: 'var(--surface-low)', border: '1px solid var(--surface-high)' }}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2.5" style={{ color: 'var(--on-surface)' }}>
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: 'var(--surface-high)' }}
            >
              <Share2 className="h-4 w-4" style={{ color: 'var(--keplo-accent)' }} />
            </div>
            Share Design Brief
          </DialogTitle>
          <DialogDescription style={{ color: 'var(--keplo-text-muted)' }}>
            {!shareUrl
              ? "Generate a public link for your team or collaborators."
              : "Your brief is live. Share the link below."}
          </DialogDescription>
        </DialogHeader>
        
        {!shareUrl ? (
          <div className="space-y-5 pt-2">
            {briefTitle && (
              <div
                className="rounded-lg p-4 flex items-start gap-3"
                style={{ background: 'var(--surface-base)', border: '1px solid var(--surface-high)' }}
              >
                <div
                  className="w-8 h-8 rounded-md flex items-center justify-center shrink-0 mt-0.5"
                  style={{ background: 'var(--surface-high)' }}
                >
                  <Link2 className="w-3.5 h-3.5" style={{ color: 'var(--on-surface-variant)' }} />
                </div>
                <div>
                  <p className="text-sm font-medium" style={{ color: 'var(--on-surface)' }}>{briefTitle}</p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--keplo-text-muted)' }}>
                    Anyone with the link can view this brief
                  </p>
                </div>
              </div>
            )}

            {!briefTitle && (
              <p className="text-sm" style={{ color: 'var(--on-surface-variant)' }}>
                Anyone with the link will be able to view the complete brief and creative direction.
              </p>
            )}

            <Button 
              onClick={handleShare} 
              disabled={generateShareMutation.isPending}
              className="w-full font-medium"
              style={{
                background: generateShareMutation.isPending ? 'var(--surface-high)' : 'var(--keplo-accent)',
                color: generateShareMutation.isPending ? 'var(--on-surface-variant)' : 'var(--surface-base)',
              }}
            >
              {generateShareMutation.isPending ? (
                <>
                  <div
                    className="animate-spin w-4 h-4 rounded-full mr-2"
                    style={{ border: '2px solid var(--surface-bright)', borderTopColor: 'var(--on-surface)' }}
                  />
                  Generating link…
                </>
              ) : (
                <>
                  <Link2 className="h-4 w-4 mr-2" />
                  Create Share Link
                </>
              )}
            </Button>
          </div>
        ) : (
          <div className="space-y-5 pt-2">
            <div
              className="rounded-lg p-4"
              style={{ background: 'var(--surface-base)', border: '1px solid var(--surface-high)' }}
            >
              <div className="flex items-center gap-2 mb-2">
                <div
                  className="w-2 h-2 rounded-full"
                  style={{ background: 'var(--keplo-success)' }}
                />
                <span className="text-xs font-medium" style={{ color: 'var(--keplo-success)' }}>
                  Link active
                </span>
              </div>
              <div
                className="rounded-md px-3 py-2.5 font-mono text-xs break-all select-all cursor-text"
                style={{
                  background: 'var(--surface-lowest)',
                  color: 'var(--on-surface-variant)',
                  border: '1px solid var(--surface-high)',
                }}
              >
                {shareUrl}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <Button
                onClick={copyToClipboard}
                className="font-medium transition-all duration-200"
                style={{
                  background: copied ? 'var(--keplo-success)' : 'var(--keplo-accent)',
                  color: copied ? '#fff' : 'var(--surface-base)',
                }}
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 mr-1.5" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 mr-1.5" />
                    Copy Link
                  </>
                )}
              </Button>
              <Button
                onClick={openInNewTab}
                variant="outline"
                className="font-medium"
              >
                <ExternalLink className="h-4 w-4 mr-1.5" />
                Preview
              </Button>
            </div>

            <div
              className="rounded-lg px-4 py-3 flex items-start gap-2.5"
              style={{ background: 'var(--surface-base)', border: '1px solid var(--surface-high)' }}
            >
              <div
                className="w-1 h-1 rounded-full mt-1.5 shrink-0"
                style={{ background: 'var(--keplo-text-muted)' }}
              />
              <p className="text-xs leading-relaxed" style={{ color: 'var(--keplo-text-muted)' }}>
                This link will remain active. Anyone with it can view your design brief and provide feedback.
              </p>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}