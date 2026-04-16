import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Crown, Star, Sparkles, BarChart, Image, TrendingUp, Users } from 'lucide-react';

interface ConversionClubOnlyModalProps {
  isOpen: boolean;
}

export function ConversionClubOnlyModal({ isOpen }: ConversionClubOnlyModalProps) {
  return (
    <Dialog open={isOpen} modal={true}>
      <DialogContent 
        className="max-w-lg border-0 bg-card"
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogHeader className="text-center">
          <div className="mx-auto mb-4 flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-keplo-accent to-orange-500">
            <Crown className="h-12 w-12 text-white" />
          </div>
          <DialogTitle className="text-2xl font-bold text-foreground">
            Welcome to Keplo!
          </DialogTitle>
          <DialogDescription className="text-base text-on-surface mt-2">
            This platform is exclusively for Conversion Club members.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <div className="rounded-xl p-5" style={{ background: 'linear-gradient(135deg, rgba(245, 190, 1, 0.15) 0%, rgba(245, 190, 1, 0.05) 100%)', border: '1px solid rgba(245, 190, 1, 0.2)' }}>
            <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
              <Star className="h-5 w-5" style={{ color: 'var(--keplo-accent)' }} />
              Conversion Club Benefits:
            </h3>
            <ul className="space-y-3">
              <li className="flex items-center gap-3 text-on-surface">
                <div className="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'rgba(245, 190, 1, 0.1)' }}>
                  <BarChart className="h-4 w-4" style={{ color: 'var(--keplo-accent)' }} />
                </div>
                <span>Unlimited product analyses</span>
              </li>
              <li className="flex items-center gap-3 text-on-surface">
                <div className="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'rgba(245, 190, 1, 0.1)' }}>
                  <Image className="h-4 w-4" style={{ color: 'var(--keplo-accent)' }} />
                </div>
                <span>AI-powered image generation</span>
              </li>
              <li className="flex items-center gap-3 text-on-surface">
                <div className="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'rgba(245, 190, 1, 0.1)' }}>
                  <TrendingUp className="h-4 w-4" style={{ color: 'var(--keplo-accent)' }} />
                </div>
                <span>CTR & conversion optimization tools</span>
              </li>
              <li className="flex items-center gap-3 text-on-surface">
                <div className="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'rgba(245, 190, 1, 0.1)' }}>
                  <Users className="h-4 w-4" style={{ color: 'var(--keplo-accent)' }} />
                </div>
                <span>Expert community access</span>
              </li>
            </ul>
          </div>

          <div className="space-y-4">
            <Button 
              size="lg"
              className="w-full text-lg py-6 font-semibold"
              style={{ 
                background: 'linear-gradient(135deg, var(--keplo-accent) 0%, #E5A800 100%)',
                color: '#0F1419'
              }}
              onClick={() => window.open('https://keplo.com', '_blank')}
              data-testid="button-join-conversion-club-modal"
            >
              Join the Conversion Club
            </Button>
            
            <p className="text-center text-on-surface-variant text-sm">
              Already a member?{' '}
              <a 
                href="mailto:support@keplo.com" 
                className="underline hover:text-on-surface transition-colors"
                style={{ color: 'var(--keplo-accent)' }}
              >
                Contact support if you need access.
              </a>
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
