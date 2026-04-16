import { useState, useEffect } from 'react';
import { useParams, useLocation } from 'wouter';
import { DesignBriefDashboard } from '@/components/brief/design-brief-dashboard-v2';
import { Navigation } from '@/components/layout/navigation';
import { useAuth } from '@/hooks/useAuth';
import { Loader2, Lock, ExternalLink } from 'lucide-react';

function BriefShareRedirect({ briefId }: { briefId: number }) {
  const [status, setStatus] = useState<'checking' | 'no-share' | 'not-found' | 'error'>('checking');
  const [, setLocation] = useLocation();

  useEffect(() => {
    async function checkShare() {
      try {
        const res = await fetch(`/api/brief/${briefId}/check-share`);
        if (!res.ok) {
          setStatus(res.status === 404 ? 'not-found' : 'error');
          return;
        }
        const data = await res.json();
        if (data.hasShare && data.shareId) {
          setLocation(`/shared-brief/${data.shareId}`, { replace: true });
        } else {
          setStatus('no-share');
        }
      } catch {
        setStatus('error');
      }
    }
    checkShare();
  }, [briefId, setLocation]);

  if (status === 'checking') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="w-8 h-8 animate-spin text-[var(--keplo-accent)] mx-auto" />
          <p className="text-on-surface-variant">Loading brief...</p>
        </div>
      </div>
    );
  }

  if (status === 'not-found') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4 max-w-md mx-auto px-4">
          <div className="w-16 h-16 rounded-full bg-surface-low flex items-center justify-center mx-auto">
            <Lock className="w-8 h-8 text-on-surface-variant" />
          </div>
          <h1 className="text-2xl font-bold text-white">Brief Not Found</h1>
          <p className="text-on-surface-variant">
            This design brief doesn't exist or may have been removed.
          </p>
          <a href="/" className="inline-flex items-center gap-2 text-[var(--keplo-accent)] hover:underline mt-4">
            Go to Keplo <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="text-center space-y-4 max-w-md mx-auto px-4">
        <div className="w-16 h-16 rounded-full bg-surface-low flex items-center justify-center mx-auto">
          <Lock className="w-8 h-8 text-on-surface-variant" />
        </div>
        <h1 className="text-2xl font-bold text-white">This Brief is Private</h1>
        <p className="text-on-surface-variant">
          {status === 'error'
            ? 'Something went wrong while loading this brief. Please try again later.'
            : 'The owner of this brief hasn\'t shared it publicly yet. Ask them to send you a shared link from within their brief.'}
        </p>
        <a href="/" className="inline-flex items-center gap-2 text-[var(--keplo-accent)] hover:underline mt-4">
          Go to Keplo <ExternalLink className="w-4 h-4" />
        </a>
      </div>
    </div>
  );
}

export function DesignBriefPage() {
  const params = useParams();
  const { isAuthenticated, isLoading } = useAuth();
  const briefId = parseInt(params.id as string);

  if (!briefId || isNaN(briefId)) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-white mb-4">Design Brief Not Found</h1>
            <p className="text-on-surface-variant">The design brief you're looking for doesn't exist.</p>
          </div>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[var(--keplo-accent)]" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <BriefShareRedirect briefId={briefId} />;
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <div className="container mx-auto px-4 py-8">
        <DesignBriefDashboard briefId={briefId} />
      </div>
    </div>
  );
}
