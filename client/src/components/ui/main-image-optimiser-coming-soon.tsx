import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ImageIcon, Sparkles, Search, BarChart3, Zap, TrendingUp } from "lucide-react";

interface MainImageOptimiserComingSoonModalProps {
  open: boolean;
  onClose: () => void;
}

export function MainImageOptimiserComingSoonModal({ open, onClose }: MainImageOptimiserComingSoonModalProps) {
  return (
    <Dialog open={open} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg bg-card/95 border-purple-500/30 backdrop-blur-sm">
        <DialogHeader className="space-y-3">
          <div className="flex items-center justify-center">
            <div className="w-16 h-16 bg-purple-600/20 rounded-full flex items-center justify-center">
              <ImageIcon className="w-8 h-8 text-purple-400" />
            </div>
          </div>
          
          <DialogTitle className="text-2xl font-bold text-center bg-gradient-to-r from-purple-400 to-purple-600 bg-clip-text text-transparent">
            Main Image Optimiser
          </DialogTitle>
          
          <DialogDescription className="text-center text-on-surface-variant text-base">
            Coming Soon - The Ultimate Amazon Main Image Analysis Tool
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="bg-purple-900/20 rounded-lg p-4 border border-purple-500/20">
            <p className="text-sm text-on-surface text-center">
              Transform your product's first impression with AI-powered competitive analysis
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-purple-400 uppercase tracking-wider">What's Coming</h3>
            
            <div className="space-y-2">
              <div className="flex items-start space-x-3">
                <Search className="w-5 h-5 text-purple-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-on-surface">Competitor Analysis</p>
                  <p className="text-xs text-on-surface-variant">Analyze your main image against 7 top competitors</p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <BarChart3 className="w-5 h-5 text-purple-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-on-surface">Conversion Insights</p>
                  <p className="text-xs text-on-surface-variant">Discover what makes competitor images convert better</p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <Sparkles className="w-5 h-5 text-purple-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-on-surface">AI Image Generation</p>
                  <p className="text-xs text-on-surface-variant">Generate optimized main image concepts instantly</p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <TrendingUp className="w-5 h-5 text-purple-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-on-surface">Side-by-Side Comparison</p>
                  <p className="text-xs text-on-surface-variant">Compare your current vs. optimized images</p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <Zap className="w-5 h-5 text-purple-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-on-surface">Amazon Search Simulation</p>
                  <p className="text-xs text-on-surface-variant">See how your image performs in search results</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-surface-high/50 rounded-lg p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-on-surface-variant">Cost per analysis:</span>
              <span className="text-sm font-bold text-purple-400">5 Tokens</span>
            </div>
          </div>

          <div className="text-center pt-2">
            <p className="text-xs text-muted-foreground">
              This feature is currently in beta testing with select users
            </p>
          </div>
        </div>

        <div className="flex justify-center">
          <Button
            onClick={onClose}
            className="bg-purple-600 hover:bg-purple-700 text-white px-6"
          >
            Got It
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}