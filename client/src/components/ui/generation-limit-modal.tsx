import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Coins, ShoppingCart } from "lucide-react";
import { useState } from "react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";

interface GenerationLimitModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  briefId: number;
  currentCount: number;
  imageLimit: number;
  purchaseCost?: number;
  onPurchaseSuccess?: () => void;
}

const BATCH_COST = 10;
const IMAGES_PER_BATCH = 60;

export function GenerationLimitModal({
  open,
  onOpenChange,
  briefId,
  currentCount,
  imageLimit,
  onPurchaseSuccess
}: GenerationLimitModalProps) {
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [showInsufficientCredits, setShowInsufficientCredits] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();

  const { data: userData } = useQuery<any>({
    queryKey: ["/api/auth/user"],
  });

  const userTokens = userData?.tokens || 0;
  const hasEnoughCredits = userTokens >= BATCH_COST;

  const handlePurchase = async () => {
    if (!hasEnoughCredits) {
      setShowInsufficientCredits(true);
      return;
    }

    setIsPurchasing(true);
    try {
      const response = await apiRequest("POST", `/api/design-briefs/${briefId}/purchase-images`);
      
      if (response.ok) {
        const data = await response.json();
        toast({
          title: "Images Purchased",
          description: `${IMAGES_PER_BATCH} additional image generations added. New limit: ${data.newLimit} images.`
        });
        queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
        queryClient.invalidateQueries({ queryKey: ["/api/design-briefs"] });
        setShowInsufficientCredits(false);
        onOpenChange(false);
        onPurchaseSuccess?.();
      } else {
        const error = await response.json();
        if (error.error === "INSUFFICIENT_TOKENS") {
          setShowInsufficientCredits(true);
        } else {
          throw new Error(error.message || "Purchase failed");
        }
      }
    } catch (error) {
      toast({
        title: "Purchase Failed",
        description: "Could not purchase additional images. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsPurchasing(false);
    }
  };

  const handleBuyCredits = () => {
    onOpenChange(false);
    setShowInsufficientCredits(false);
    setLocation("/");
    setTimeout(() => {
      const pricingSection = document.getElementById("pricing");
      if (pricingSection) {
        pricingSection.scrollIntoView({ behavior: "smooth" });
      }
    }, 500);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) setShowInsufficientCredits(false); }}>
      <DialogContent className="sm:max-w-md bg-card border-border">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-foreground">
            <AlertTriangle className="h-5 w-5 text-keplo-accent" />
            Image Generation Limit Reached
          </DialogTitle>
          <DialogDescription className="text-on-surface-variant">
            You've used {currentCount} of {imageLimit} image generations for this creative brief.
          </DialogDescription>
        </DialogHeader>
        
        <div className="py-4">
          {showInsufficientCredits ? (
            <div className="bg-red-900/20 rounded-lg p-4 border border-red-700/50">
              <p className="text-foreground font-medium mb-1">Not enough credits</p>
              <p className="text-sm text-on-surface-variant mb-3">
                You need {BATCH_COST} credits but only have {userTokens}. Purchase more credits to continue generating images.
              </p>
              <Button
                onClick={handleBuyCredits}
                className="w-full bg-[var(--keplo-accent)] text-black hover:bg-[#d4a501] font-semibold"
              >
                <ShoppingCart className="h-4 w-4 mr-2" />
                Buy Credits
              </Button>
            </div>
          ) : (
            <div className="bg-surface-high/50 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-foreground font-medium">Purchase More Images</p>
                  <p className="text-sm text-on-surface-variant">Get {IMAGES_PER_BATCH} additional image generations</p>
                </div>
                <div className="flex items-center gap-1 text-[var(--keplo-accent)] font-bold">
                  <Coins className="h-4 w-4" />
                  {BATCH_COST} credits
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Your balance: {userTokens} credits
              </p>
            </div>
          )}
        </div>

        <DialogFooter className="flex gap-2 sm:gap-0">
          <Button 
            variant="outline" 
            onClick={() => { onOpenChange(false); setShowInsufficientCredits(false); }}
            className="border-surface-bright text-on-surface hover:bg-surface-low"
          >
            Cancel
          </Button>
          {!showInsufficientCredits && (
            <Button 
              onClick={handlePurchase}
              disabled={isPurchasing}
              className="bg-[var(--keplo-accent)] text-black hover:bg-[#d4a501]"
            >
              {isPurchasing ? "Purchasing..." : `Buy ${IMAGES_PER_BATCH} Images for ${BATCH_COST} Credits`}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
