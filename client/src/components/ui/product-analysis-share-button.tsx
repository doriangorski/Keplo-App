import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Share2, Check, Copy } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface ProductAnalysisShareButtonProps {
  asin: string;
  className?: string;
}

export function ProductAnalysisShareButton({ asin, className = "" }: ProductAnalysisShareButtonProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    setLoading(true);
    
    try {
      const response = await fetch(`/api/product-analysis/${asin}/share`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to create share link');
      }

      const data = await response.json();
      setShareUrl(data.shareUrl);
      setShowModal(true);
      
    } catch (error) {
      console.error('Error creating share link:', error);
      toast({
        title: "Error",
        description: "Failed to create share link. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!shareUrl) return;
    
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast({
        title: "Link copied!",
        description: "Share link has been copied to your clipboard."
      });
      
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast({
        title: "Copy failed",
        description: "Please select and copy the link manually.",
        variant: "destructive"
      });
    }
  };

  return (
    <>
      <Button
        onClick={handleShare}
        disabled={loading}
        className={`bg-purple-600 hover:bg-purple-700 text-white font-medium px-4 py-2 ${className}`}
      >
        <Share2 className="w-4 h-4 mr-2" />
        {loading ? 'Creating link...' : 'Share Analysis'}
      </Button>

      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="bg-card border border-purple-700/50 max-w-md">
          <DialogHeader>
            <DialogTitle className="text-white text-xl">Share Product Analysis</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <p className="text-on-surface-variant">
              Anyone with this link can view the product analysis. Some features like AI Assistant and image generation will be disabled in the shared view.
            </p>
            
            {shareUrl && (
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={shareUrl}
                    readOnly
                    className="flex-1 bg-surface-base border border-purple-700/50 text-white px-3 py-2 rounded-lg text-sm"
                    onClick={(e) => e.currentTarget.select()}
                  />
                  <Button
                    onClick={handleCopy}
                    className="bg-purple-600 hover:bg-purple-700 text-white"
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4 mr-2" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 mr-2" />
                        Copy
                      </>
                    )}
                  </Button>
                </div>
                
                <p className="text-xs text-muted-foreground">
                  This link will remain active and can be accessed anytime.
                </p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}