import React from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Crown, Star, Sparkles } from 'lucide-react';

interface AiClubRestrictionModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  featureName?: string;
}

export function AiClubRestrictionModal({ 
  isOpen, 
  onOpenChange, 
  featureName = "Project Knowledge" 
}: AiClubRestrictionModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader className="text-center">
          <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-keplo-accent to-orange-500">
            <Crown className="h-10 w-10 text-white" />
          </div>
          <DialogTitle className="text-xl font-bold">
            {featureName} Access Required
          </DialogTitle>
          <DialogDescription className="text-base">
            You need to be a verified Conversion Club member to access this premium feature.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-lg bg-gradient-to-r from-keplo-accent/10 to-orange-50 dark:from-keplo-accent/20 dark:to-orange-900/20 p-4">
            <h3 className="font-semibold text-sm mb-2 flex items-center gap-2">
              <Star className="h-4 w-4 text-keplo-accent" />
              Conversion Club Benefits Include:
            </h3>
            <ul className="space-y-1 text-sm text-muted-foreground dark:text-on-surface">
              <li className="flex items-center gap-2">
                <Sparkles className="h-3 w-3 text-keplo-accent" />
                Advanced Project Knowledge features
              </li>
              <li className="flex items-center gap-2">
                <Sparkles className="h-3 w-3 text-keplo-accent" />
                100 monthly analysis credits
              </li>
              <li className="flex items-center gap-2">
                <Sparkles className="h-3 w-3 text-keplo-accent" />
                Exclusive AI chatbot access
              </li>
              <li className="flex items-center gap-2">
                <Sparkles className="h-3 w-3 text-keplo-accent" />
                Premium design brief creation
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <Button 
              size="lg"
              className="w-full bg-gradient-to-r from-keplo-accent to-orange-500 hover:from-keplo-accent hover:to-orange-600 text-white font-semibold"
              onClick={() => window.open('https://stan.store/keplo/p/amazon-ai-club', '_blank')}
            >
              Join Conversion Club Now
            </Button>
            <Button 
              variant="outline" 
              size="lg"
              className="w-full"
              onClick={() => onOpenChange(false)}
            >
              Maybe Later
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}