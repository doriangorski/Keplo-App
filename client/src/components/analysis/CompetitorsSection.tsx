import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Star, TrendingUp, Package, ExternalLink } from "lucide-react";

interface Competitor {
  asin: string;
  title: string;
  imageUrl: string;
  price: string;
  rating: number;
  reviewCount: number;
  bestSellerRank?: string;
  isPrimeEligible?: boolean;
}

interface CompetitorsSectionProps {
  competitors?: Competitor[];
  marketplace?: string;
}

// Helper function to get Amazon URL based on marketplace
function getAmazonUrl(asin: string, marketplace: string = 'US'): string {
  const marketplaceDomains: Record<string, string> = {
    'US': 'amazon.com',
    'UK': 'amazon.co.uk',
    'DE': 'amazon.de',
    'FR': 'amazon.fr',
    'IT': 'amazon.it',
    'ES': 'amazon.es',
    'CA': 'amazon.ca',
    'JP': 'amazon.co.jp',
    'IN': 'amazon.in',
    'AU': 'amazon.com.au',
    'MX': 'amazon.com.mx'
  };
  
  const domain = marketplaceDomains[marketplace] || 'amazon.com';
  return `https://www.${domain}/dp/${asin}`;
}

export function CompetitorsSection({ competitors, marketplace = 'US' }: CompetitorsSectionProps) {
  if (!competitors || competitors.length === 0) {
    return (
      <Card className="bg-surface-low border border-surface-high">
        <CardHeader className="bg-surface-low">
          <CardTitle className="text-xl font-semibold text-on-surface">
            Competitive Landscape
          </CardTitle>
        </CardHeader>
        <CardContent className="bg-surface-low">
          <div className="text-center py-8">
            <Package className="w-12 h-12 text-on-surface-variant mx-auto mb-4" />
            <p className="text-muted-foreground">No competitor data available</p>
            <p className="text-sm text-muted-foreground mt-2">
              Competitor analysis will appear here when available
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card className="bg-surface-low border border-surface-high">
        <CardHeader className="bg-surface-low">
          <CardTitle className="text-xl font-semibold text-on-surface">
            Competitive Landscape
          </CardTitle>
          <p className="text-muted-foreground text-sm mt-2">
            Analyzing {competitors.length} competitor products in your category
          </p>
        </CardHeader>
        <CardContent className="bg-surface-low">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {competitors.map((competitor, index) => (
              <a
                key={competitor.asin || index}
                href={getAmazonUrl(competitor.asin, marketplace)}
                target="_blank"
                rel="noopener noreferrer"
                className="block group"
              >
                <Card className="bg-surface-low border border-surface-high hover:shadow-xl hover:border-[var(--keplo-accent)] transition-all duration-200 cursor-pointer h-full">
                  <CardContent className="p-4">
                    <div className="flex flex-col items-center">
                      <div className="mb-4">
                        {competitor.imageUrl ? (
                          <div className="w-32 h-32 rounded-md p-2 flex items-center justify-center" style={{ backgroundColor: 'white' }}>
                            <img
                              src={competitor.imageUrl}
                              alt={competitor.title}
                              className="max-w-full max-h-full object-contain"
                              loading="lazy"
                              onError={(e) => {
                                // Replace with a package icon on error
                                const target = e.currentTarget;
                                target.style.display = 'none';
                                const parent = target.parentElement;
                                if (parent) {
                                  parent.style.backgroundColor = '#f3f4f6';
                                  const icon = document.createElement('div');
                                  icon.innerHTML = `<svg class="w-12 h-12 text-on-surface-variant" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"></path></svg>`;
                                  parent.appendChild(icon.firstChild as Node);
                                }
                              }}
                            />
                          </div>
                        ) : (
                          <div className="w-32 h-32 bg-surface-low rounded-md flex items-center justify-center">
                            <Package className="w-12 h-12 text-on-surface-variant" />
                          </div>
                        )}
                      </div>
                      
                      <div className="w-full text-center">
                        <h3 className="font-semibold text-on-surface text-sm line-clamp-2 mb-2 group-hover:text-[var(--keplo-accent)] transition-colors duration-200">
                          {competitor.title}
                        </h3>
                        
                        <div className="space-y-2">
                          <div className="text-xl font-bold text-[var(--keplo-accent)]">
                            {competitor.price}
                          </div>
                          
                          <div className="flex items-center justify-center gap-1">
                            <Star className="w-4 h-4 fill-[var(--keplo-accent)] text-[var(--keplo-accent)]" />
                            <span className="text-on-surface-variant text-sm">
                              {(typeof competitor.rating === 'number' ? competitor.rating : parseFloat(competitor.rating) || 0).toFixed(1)}
                            </span>
                          </div>
                          
                          {competitor.bestSellerRank && (
                            <div className="flex items-center justify-center gap-1">
                              <TrendingUp className="w-3 h-3 text-on-surface-variant" />
                              <span className="text-xs text-muted-foreground">
                                Rank: {competitor.bestSellerRank}
                              </span>
                            </div>
                          )}
                          
                          <div className="text-xs text-on-surface-variant pt-1">
                            {competitor.asin}
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </a>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="bg-surface-low border border-surface-high">
        <CardHeader className="bg-surface-low">
          <CardTitle className="text-lg font-semibold text-on-surface">
            Key Insights
          </CardTitle>
        </CardHeader>
        <CardContent className="bg-surface-low">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-surface-lowest border border-surface-high rounded-lg">
              <h4 className="text-[var(--keplo-accent)] font-medium mb-2">Average Price</h4>
              <p className="text-2xl font-bold text-on-surface">
                ${calculateAveragePrice(competitors).toFixed(2)}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Across all competitors
              </p>
            </div>
            
            <div className="p-4 bg-surface-lowest border border-surface-high rounded-lg">
              <h4 className="text-[var(--keplo-accent)] font-medium mb-2">Average Rating</h4>
              <p className="text-2xl font-bold text-on-surface">
                {calculateAverageRating(competitors).toFixed(2)}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Customer satisfaction level
              </p>
            </div>
            
            <div className="p-4 bg-surface-lowest border border-surface-high rounded-lg">
              <h4 className="text-[var(--keplo-accent)] font-medium mb-2">Total Reviews</h4>
              <p className="text-2xl font-bold text-on-surface">
                {calculateTotalReviews(competitors).toLocaleString()}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Market engagement
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function calculateAveragePrice(competitors: Competitor[]): number {
  const prices = competitors.map(c => {
    const priceString = typeof c.price === 'string' ? c.price : String(c.price);
    const price = priceString.replace(/[^0-9.]/g, '');
    return parseFloat(price) || 0;
  });
  return prices.reduce((sum, price) => sum + price, 0) / prices.length || 0;
}

function calculateAverageRating(competitors: Competitor[]): number {
  const ratings = competitors.map(c => {
    const rating = typeof c.rating === 'number' ? c.rating : parseFloat(c.rating) || 0;
    return rating;
  });
  return ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length || 0;
}

function calculateTotalReviews(competitors: Competitor[]): number {
  return competitors.reduce((sum, c) => {
    const reviewCount = typeof c.reviewCount === 'number' ? c.reviewCount : parseInt(c.reviewCount) || 0;
    return sum + reviewCount;
  }, 0);
}