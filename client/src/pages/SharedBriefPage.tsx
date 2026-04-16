import { useState, useEffect } from 'react';
import { useParams, Link } from 'wouter';
import { DesignBriefDashboard } from '@/components/brief/design-brief-dashboard-v2';
import { Button } from '@/components/ui/button';
import { ArrowRight, FileX2 } from 'lucide-react';

export function SharedBriefPage() {
  const params = useParams();
  const shareId = params.shareId as string;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const validateShareId = async () => {
      if (!shareId) {
        setError('No share ID provided');
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`/api/shared-brief/${shareId}`);
        
        if (!response.ok) {
          if (response.status === 404) {
            setError('Shared brief not found');
          } else {
            setError('Failed to load shared brief');
          }
          setLoading(false);
          return;
        }

        setLoading(false);
      } catch (error) {
        console.error('Error validating shared brief:', error);
        setError('Failed to load shared brief');
        setLoading(false);
      }
    };

    validateShareId();
  }, [shareId]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--surface-base)' }}>
        <div className="text-center">
          <div className="relative w-16 h-16 mx-auto mb-6">
            <div
              className="absolute inset-0 rounded-full animate-spin"
              style={{
                border: '3px solid var(--surface-high)',
                borderTopColor: 'var(--keplo-accent)',
              }}
            />
            <div
              className="absolute inset-2 rounded-full animate-spin"
              style={{
                border: '2px solid transparent',
                borderBottomColor: 'var(--keplo-accent-hover)',
                animationDirection: 'reverse',
                animationDuration: '1.5s',
              }}
            />
          </div>
          <p className="text-sm font-medium" style={{ color: 'var(--on-surface-variant)' }}>
            Loading design brief…
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4" style={{ background: 'var(--surface-base)' }}>
        <div className="text-center max-w-md mx-auto">
          <div
            className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6"
            style={{ background: 'var(--surface-low)', border: '1px solid var(--surface-high)' }}
          >
            <FileX2 className="w-10 h-10" style={{ color: 'var(--on-surface-variant)' }} />
          </div>
          <h1 className="text-2xl font-semibold mb-2" style={{ color: 'var(--on-surface)' }}>
            Brief Not Found
          </h1>
          <p className="text-sm mb-8" style={{ color: 'var(--keplo-text-muted)' }}>
            {error === 'Shared brief not found'
              ? 'This link may have expired or the brief may no longer be available.'
              : error}
          </p>

          <div
            className="rounded-xl p-6"
            style={{ background: 'var(--surface-low)', border: '1px solid var(--surface-high)' }}
          >
            <p className="text-sm mb-4" style={{ color: 'var(--on-surface-variant)' }}>
              Create professional product analysis and content plans with Keplo.
            </p>
            <Link href="/">
              <Button
                className="font-medium px-6"
                style={{
                  background: 'var(--keplo-accent)',
                  color: 'var(--surface-base)',
                }}
              >
                Get Started <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: 'var(--surface-base)' }}>
      <div
        className="sticky top-0 z-50"
        style={{
          background: 'rgba(19, 19, 19, 0.85)',
          backdropFilter: 'blur(16px) saturate(180%)',
          WebkitBackdropFilter: 'blur(16px) saturate(180%)',
          borderBottom: '1px solid var(--surface-high)',
        }}
      >
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div
                className="w-7 h-7 rounded-lg flex items-center justify-center font-bold text-sm"
                style={{ background: 'var(--keplo-accent)', color: 'var(--surface-base)' }}
              >
                K
              </div>
              <span
                className="font-semibold text-base hidden sm:inline"
                style={{ color: 'var(--on-surface)' }}
              >
                Keplo
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span
                className="text-xs hidden md:block"
                style={{ color: 'var(--keplo-text-muted)' }}
              >
                Powered by Keplo
              </span>
              <Link href="/">
                <Button
                  size="sm"
                  className="font-medium text-sm"
                  style={{
                    background: 'var(--keplo-accent)',
                    color: 'var(--surface-base)',
                  }}
                >
                  Try Keplo
                  <ArrowRight className="ml-1.5 w-3.5 h-3.5" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <DesignBriefDashboard briefId={shareId} isSharedView={true} />
      </div>

      <div
        className="mt-16"
        style={{
          borderTop: '1px solid var(--surface-high)',
          background: 'var(--surface-lowest)',
        }}
      >
        <div className="container mx-auto px-4 py-14">
          <div className="text-center max-w-xl mx-auto">
            <p
              className="text-xs font-medium uppercase tracking-widest mb-3"
              style={{ color: 'var(--keplo-accent)' }}
            >
              Keplo
            </p>
            <h2
              className="text-xl font-semibold mb-3"
              style={{ color: 'var(--on-surface)' }}
            >
              Create your own product analysis
            </h2>
            <p
              className="text-sm mb-6"
              style={{ color: 'var(--keplo-text-muted)' }}
            >
              AI-powered insights for Amazon sellers — optimize your listings with professional content plans.
            </p>
            <Link href="/">
              <Button
                className="font-medium px-8 py-3 text-sm"
                style={{
                  background: 'var(--keplo-accent)',
                  color: 'var(--surface-base)',
                }}
              >
                Get Started Free
                <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Shared Brief Footer */}
      <div className="border-t border-purple-700/30 bg-background/95 py-4">
        <div className="container mx-auto px-4 text-center">
          <p className="text-white/50 text-sm">
            Powered by <span className="font-medium text-white/70">Keploscraper</span>
            <span className="mx-2">·</span>
            <a href="/terms" className="hover:text-white/80 transition-colors">Terms</a>
            <span className="mx-2">·</span>
            <a href="/privacy" className="hover:text-white/80 transition-colors">Privacy</a>
          </p>
        </div>
      </div>
    </div>
  );
}