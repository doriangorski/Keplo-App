import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Coins, Crown, ShoppingCart, Star } from 'lucide-react';
import { useLocation } from 'wouter';

interface OutOfCreditsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function OutOfCreditsModal({ isOpen, onClose }: OutOfCreditsModalProps) {
  const [, setLocation] = useLocation();

  const handleBuyCredits = () => {
    onClose();
    setLocation('/buy-tokens');
  };

  const handleJoinClub = () => {
    window.open('https://keplo.com', '_blank');
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent 
        className="max-w-lg border-0 bg-card"
      >
        <DialogHeader className="text-center">
          <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full" style={{ background: 'linear-gradient(135deg, rgba(245, 190, 1, 0.2) 0%, rgba(245, 190, 1, 0.1) 100%)' }}>
            <Coins className="h-10 w-10" style={{ color: 'var(--keplo-accent)' }} />
          </div>
          <DialogTitle className="text-2xl font-bold text-white">
            You're Out of Credits
          </DialogTitle>
          <DialogDescription className="text-base text-on-surface mt-2">
            Top up your credits to continue using Keplo's powerful analysis tools.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-4">
          <Button 
            size="lg"
            className="w-full text-lg py-6 font-semibold"
            style={{ 
              background: 'linear-gradient(135deg, var(--keplo-accent) 0%, #E5A800 100%)',
              color: '#0F1419'
            }}
            onClick={handleBuyCredits}
          >
            <ShoppingCart className="mr-2 h-5 w-5" />
            Buy Credits
          </Button>
          
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-card px-2 text-muted-foreground">or</span>
            </div>
          </div>

          <Button 
            size="lg"
            variant="outline"
            className="w-full text-lg py-6 font-semibold border-2"
            style={{ 
              borderColor: 'var(--keplo-accent)',
              color: 'var(--keplo-accent)',
              background: 'transparent'
            }}
            onClick={handleJoinClub}
          >
            <Crown className="mr-2 h-5 w-5" />
            Join the Conversion Club
          </Button>
          
          <p className="text-center text-on-surface-variant text-sm mt-2">
            Conversion Club members get 100 credits every month!
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
