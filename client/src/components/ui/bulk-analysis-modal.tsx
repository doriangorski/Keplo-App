import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

interface BulkAnalysisModalProps {
  isOpen: boolean;
  onClose: () => void;
  userCredits: number;
}

export function BulkAnalysisModal({ isOpen, onClose, userCredits }: BulkAnalysisModalProps) {
  const { toast } = useToast();
  const [asinText, setAsinText] = useState("");
  const [marketplace, setMarketplace] = useState("us");
  const [submitting, setSubmitting] = useState(false);

  // Parse Amazon URL to extract ASIN and marketplace
  const parseAmazonUrl = (url: string) => {
    try {
      const urlObj = new URL(url);
      const hostname = urlObj.hostname.toLowerCase();
      
      // Extract marketplace from domain - comprehensive mapping for all 11 marketplaces
      let marketplace = "us";
      if (hostname.includes("amazon.co.uk")) marketplace = "uk";
      else if (hostname.includes("amazon.de")) marketplace = "de";
      else if (hostname.includes("amazon.fr")) marketplace = "fr";
      else if (hostname.includes("amazon.it")) marketplace = "it";
      else if (hostname.includes("amazon.es")) marketplace = "es";
      else if (hostname.includes("amazon.ca")) marketplace = "ca";
      else if (hostname.includes("amazon.co.jp")) marketplace = "jp";
      else if (hostname.includes("amazon.com.mx")) marketplace = "mx";
      else if (hostname.includes("amazon.in")) marketplace = "in";
      
      // Extract ASIN from URL path
      const asinMatch = urlObj.pathname.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i);
      if (asinMatch) {
        return { asin: asinMatch[1], marketplace };
      }
      
      // Try alternative ASIN patterns
      const altAsinMatch = urlObj.pathname.match(/\/([A-Z0-9]{10})(?:\/|$)/i);
      if (altAsinMatch && altAsinMatch[1].startsWith('B')) {
        return { asin: altAsinMatch[1], marketplace };
      }
      
      return null;
    } catch {
      return null;
    }
  };

  const parseAsins = () => {
    const lines = asinText.split(/[\n]+/).filter(line => line.trim());
    const asins = [];
    
    for (const line of lines) {
      const trimmedLine = line.trim();
      
      // Check if it's a URL
      if (trimmedLine.includes('amazon')) {
        const parsed = parseAmazonUrl(trimmedLine);
        if (parsed) {
          asins.push(parsed.asin);
          // Auto-set marketplace from first URL if not manually changed
          if (marketplace === "us" && parsed.marketplace !== "us") {
            setMarketplace(parsed.marketplace);
          }
        }
      } else {
        // Split by comma and spaces for ASIN-only input
        const lineAsins = trimmedLine
          .split(/[,\s]+/)
          .map((a) => a.trim().toUpperCase())
          .filter((a) => a.length > 0);
        asins.push(...lineAsins);
      }
    }
    
    return asins;
  };

  const creditCount = parseAsins().length;

  const submitBulk = async () => {
    const asins = parseAsins();
    if (asins.length === 0) {
      toast({ title: "No ASINs", description: "Please enter at least one ASIN", variant: "destructive" });
      return;
    }
    if (!asins.every((a) => /^B[A-Z0-9]{9}$/.test(a))) {
      toast({ title: "Invalid ASIN", description: "All ASINs must be valid", variant: "destructive" });
      return;
    }
    if (userCredits < asins.length) {
      toast({ 
        title: "Not Enough Credits", 
        description: `You need ${asins.length} credits but only have ${userCredits}. Purchase more credits to continue.`, 
        variant: "destructive" 
      });
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/analyses/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ asins, marketplace }),
      });
      if (res.ok) {
        toast({ title: "Analyses Started", description: `${asins.length} analyses are processing` });
        setAsinText("");
        onClose();
      } else {
        const error = await res.json();
        toast({ title: "Failed", description: error.message || "Could not start analyses", variant: "destructive" });
      }
    } catch (err) {
      toast({ title: "Error", description: "Failed to start analyses", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg bg-card border border-keplo-accent/30 text-foreground">
        <DialogHeader>
          <DialogTitle className="text-keplo-heading-md text-foreground">Bulk Start Analyses</DialogTitle>
        </DialogHeader>
        <div className="space-y-6">
          <div>
            <label className="text-keplo-body-sm text-foreground mb-2 block">ASINs or Amazon URLs (one per line or comma separated)</label>
            <Textarea 
              rows={4} 
              value={asinText} 
              onChange={(e) => setAsinText(e.target.value)}
              className="bg-surface-base border border-keplo-accent/30 text-foreground placeholder:text-on-surface-variant focus:border-keplo-accent resize-none"
              placeholder="B01234567890, B09876543210
https://www.amazon.com/dp/B01234567890
https://www.amazon.co.uk/dp/B09876543210"
            />
          </div>
          <div>
            <label className="text-keplo-body-sm text-foreground mb-2 block">Marketplace</label>
            <Select value={marketplace} onValueChange={setMarketplace}>
              <SelectTrigger className="bg-surface-base border border-keplo-accent/30 text-foreground">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-card border border-keplo-accent/30">
                <SelectItem value="us" className="text-foreground hover:bg-keplo-accent/10">United States</SelectItem>
                <SelectItem value="uk" className="text-foreground hover:bg-keplo-accent/10">United Kingdom</SelectItem>
                <SelectItem value="de" className="text-foreground hover:bg-keplo-accent/10">Germany</SelectItem>
                <SelectItem value="fr" className="text-foreground hover:bg-keplo-accent/10">France</SelectItem>
                <SelectItem value="it" className="text-foreground hover:bg-keplo-accent/10">Italy</SelectItem>
                <SelectItem value="es" className="text-foreground hover:bg-keplo-accent/10">Spain</SelectItem>
                <SelectItem value="ca" className="text-foreground hover:bg-keplo-accent/10">Canada</SelectItem>
                <SelectItem value="jp" className="text-foreground hover:bg-keplo-accent/10">Japan</SelectItem>
                <SelectItem value="mx" className="text-foreground hover:bg-keplo-accent/10">Mexico</SelectItem>
                <SelectItem value="in" className="text-foreground hover:bg-keplo-accent/10">India</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="bg-blue-950/50 border border-blue-400/30 p-4 rounded-lg">
            <p className="text-keplo-body-sm text-blue-300">
              This will use {creditCount} credit{creditCount !== 1 ? "s" : ""}. You have {userCredits}.
            </p>
          </div>
          <div className="flex space-x-3 button-hierarchy-container">
            <Button 
              onClick={onClose} 
              variant="outline"
              className="flex-1"
            >
              Cancel
            </Button>
            <Button 
              onClick={submitBulk} 
              disabled={submitting || creditCount === 0} 
              variant="blue"
              className="flex-1"
            >
              {submitting ? (
                <div className="animate-spin w-4 h-4 border-2 border-black border-t-transparent rounded-full" />
              ) : (
                "Start"
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
