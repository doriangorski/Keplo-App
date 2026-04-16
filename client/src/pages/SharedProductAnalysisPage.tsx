import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'wouter';
import { Button } from '@/components/ui/button';
import { ArrowRight, Sparkles, Package } from 'lucide-react';
import ProductAnalysisPage from './ProductAnalysisPage';

export function SharedProductAnalysisPage() {
  const params = useParams();
  const shareId = params.shareId as string;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [asin, setAsin] = useState<string | null>(null);

  useEffect(() => {
    const validateShareId = async () => {
      if (!shareId) {
        setError('No share ID provided');
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`/api/shared-product-analysis/${shareId}`);
        
        if (!response.ok) {
          if (response.status === 404) {
            setError('Shared analysis not found');
          } else {
            setError('Failed to load shared analysis');
          }
          setLoading(false);
          return;
        }

        const data = await response.json();
        setAsin(data.asin);
        setLoading(false);
      } catch (error) {
        console.error('Error validating shared product analysis:', error);
        setError('Failed to load shared analysis');
        setLoading(false);
      }
    };

    validateShareId();
  }, [shareId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-purple-950 to-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-12 h-12 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-white/80 text-lg">Loading shared product analysis...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-purple-950 to-background flex items-center justify-center">
        <div className="text-center max-w-lg mx-auto px-4">
          <h1 className="text-3xl font-bold text-white mb-4">Shared Analysis Not Found</h1>
          <p className="text-white/60 mb-8">{error}</p>
          
          <div className="bg-purple-900/30 backdrop-blur border border-purple-700/50 rounded-2xl p-8">
            <Package className="w-12 h-12 text-purple-400 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-white mb-3">Want to analyze your own products?</h2>
            <p className="text-white/70 mb-6">Try Keplo to create professional product analysis and development briefs</p>
            <Link href="/">
              <Button className="bg-purple-600 hover:bg-purple-700 text-white font-semibold px-6 py-3">
                Get Started with Keplo <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-purple-950 to-background">
      {/* Header with CTA */}
      <div className="bg-background/90 backdrop-blur border-b border-purple-700/30 sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Sparkles className="w-6 h-6 text-purple-400" />
              <span className="text-white font-semibold text-lg">Keplo - Product Development Platform</span>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-white/60 text-sm hidden md:block">
                Want to analyze your own products?
              </span>
              <Link href="/">
                <Button className="bg-purple-600 hover:bg-purple-700 text-white font-semibold px-6 py-2">
                  Try Keplo <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content - Pass isSharedView prop to disable certain features */}
      <div className="pb-16">
        <SharedProductAnalysisView asin={asin!} />
      </div>

      {/* Footer CTA */}
      <div className="border-t border-purple-700/30 bg-background/90 backdrop-blur">
        <div className="container mx-auto px-4 py-12">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-white mb-3">Ready to create your own product analysis?</h2>
            <p className="text-white/70 mb-6 max-w-2xl mx-auto">
              Join thousands of Amazon sellers using Keplo to optimize their product listings with AI-powered insights
            </p>
            <div className="flex justify-center">
              <Link href="/">
                <Button className="bg-purple-600 hover:bg-purple-700 text-white font-semibold px-8 py-4 text-lg">
                  Get Started with Keplo <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Special component for shared view that disables certain features
function SharedProductAnalysisView({ asin }: { asin: string }) {
  // Override certain global states to disable features
  React.useEffect(() => {
    // Set a global flag that components can check
    (window as any).__isSharedView = true;
    
    return () => {
      delete (window as any).__isSharedView;
    };
  }, []);

  // Render the ProductAnalysisPage with the ASIN
  // The page will check for __isSharedView flag to disable features
  return <ProductAnalysisPageWrapper asin={asin} />;
}

// Wrapper to handle the asin prop
function ProductAnalysisPageWrapper({ asin }: { asin: string }) {
  // Set the ASIN in the URL params so ProductAnalysisPage can read it
  const [, setLocation] = useState('');
  
  React.useEffect(() => {
    // ProductAnalysisPage reads the ASIN from the URL params
    // We need to simulate having the ASIN in the params
    (window as any).__sharedViewAsin = asin;
  }, [asin]);

  return <ProductAnalysisPage />;
}