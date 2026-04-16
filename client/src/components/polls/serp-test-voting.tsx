import { useState } from 'react';
import { Star } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

interface SerpProduct {
  id: number;
  pollId: number;
  asin: string;
  title: string;
  price: string;
  rating: string;
  reviewCount: number;
  imageUrl: string;
  isPrime: boolean;
  isSponsoredAd: boolean;
  position: number;
  voteCount?: number;
}

interface SerpTestVotingProps {
  poll: {
    id: number;
    title: string;
    description?: string;
    serpSearchQuery?: string;
    products?: SerpProduct[];
  };
  onVoteComplete?: () => void;
}

export function SerpTestVoting({ poll, onVoteComplete }: SerpTestVotingProps) {
  const [selectedAsin, setSelectedAsin] = useState<string>('');
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useToast();

  const handleSubmitVote = async () => {
    if (!selectedAsin) {
      toast({
        title: "Selection Required",
        description: "Please select which product you would click on",
        variant: "destructive"
      });
      return;
    }

    if (comment.length > 100) {
      toast({
        title: "Comment Too Long",
        description: "Please keep your comment under 100 characters",
        variant: "destructive"
      });
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest('POST', `/api/polls/${poll.id}/vote`, {
        rating,
        comment,
        selectedProductAsin: selectedAsin
      });

      queryClient.invalidateQueries({ queryKey: ['/api/polls/active'] });
      queryClient.invalidateQueries({ queryKey: ['/api/polls/stats'] });

      toast({
        title: "Vote Submitted!",
        description: "Thank you for voting! You've earned 1 credit.",
        className: "bg-keplo-yellow text-keplo-black"
      });

      if (onVoteComplete) {
        onVoteComplete();
      }
    } catch (error: any) {
      toast({
        title: "Vote Failed",
        description: error.message || "Failed to submit your vote",
        variant: "destructive"
      });
    } finally {
      setSubmitting(false);
    }
  };

  const renderStars = (ratingStr: string) => {
    const rating = parseFloat(ratingStr) || 0;
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;
    const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);

    return (
      <div className="flex items-center gap-0.5">
        {[...Array(fullStars)].map((_, i) => (
          <Star key={`full-${i}`} className="w-3 h-3 fill-keplo-yellow text-keplo-yellow" />
        ))}
        {hasHalfStar && (
          <Star className="w-3 h-3 fill-keplo-yellow/50 text-keplo-yellow" />
        )}
        {[...Array(emptyStars)].map((_, i) => (
          <Star key={`empty-${i}`} className="w-3 h-3 text-on-surface" />
        ))}
      </div>
    );
  };

  if (!poll.products || poll.products.length === 0) {
    return <div>No products available for this test</div>;
  }

  // Extract first 3 words from first product title for search query
  const searchQuery = (() => {
    if (poll.products && poll.products.length > 0) {
      const firstProductTitle = poll.products[0].title;
      const words = firstProductTitle.split(' ').slice(0, 3).join(' ').toLowerCase();
      return words || 'product search';
    }
    return poll.serpSearchQuery || 'product search';
  })();

  return (
    <div className="space-y-6">
      <div className="bg-keplo-yellow/10 p-4 rounded-lg border border-keplo-yellow/20">
        <h3 className="font-bold text-lg mb-2">{poll.title}</h3>
        {poll.description && (
          <p className="text-sm text-muted-foreground mb-2">{poll.description}</p>
        )}
      </div>

      {/* Amazon-style search bar */}
      <div className="bg-surface-low rounded-lg overflow-hidden border border-surface-high shadow-sm">
        <div className="bg-[#131921] p-3">
          <div className="flex items-center gap-3">
            <div className="text-white font-bold text-xl">
              <span className="blur-sm">amazon</span>
            </div>
            <div className="flex-1 bg-surface-low rounded px-3 py-1.5">
              <input
                type="text"
                value={searchQuery}
                readOnly
                className="w-full outline-none text-sm text-on-surface-variant"
                placeholder="Search"
                data-testid="amazon-search-input"
              />
            </div>
          </div>
        </div>
        
        {/* Results count header */}
        <div className="border-b bg-surface-lowest px-4 py-2">
          <p className="text-xs text-on-surface-variant">
            1-{poll.products.length} of over 1,000 results for{' '}
            <span className="text-orange-600 font-medium blur-sm">"{searchQuery}"</span>
          </p>
        </div>
      </div>

      <div>
        <Label className="text-base font-semibold mb-3 block">
          Which product would you click on if you saw these results? *
        </Label>
        
        <RadioGroup value={selectedAsin} onValueChange={setSelectedAsin}>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {poll.products.sort((a, b) => a.position - b.position).map((product) => (
              <div key={product.asin} className="relative">
                <Label
                  htmlFor={product.asin}
                  className="cursor-pointer block"
                  data-testid={`serp-product-${product.asin}`}
                >
                  <Card className={`p-3 h-full hover:shadow-lg transition-all ${
                    selectedAsin === product.asin 
                      ? 'ring-2 ring-keplo-yellow bg-keplo-yellow/5' 
                      : 'hover:border-keplo-yellow/50'
                  }`}>
                    <div className="flex flex-col h-full">
                      <div className="absolute top-2 left-2 z-10">
                        <RadioGroupItem
                          value={product.asin}
                          id={product.asin}
                          className="border-keplo-yellow data-[state=checked]:bg-keplo-yellow data-[state=checked]:text-keplo-black"
                        />
                      </div>
                      
                      {product.isSponsoredAd && (
                        <span className="absolute top-2 right-2 bg-surface-high text-on-surface text-xs px-2 py-0.5 rounded z-10">
                          Sponsored
                        </span>
                      )}

                      <div className="relative aspect-square mb-3 bg-surface-low rounded overflow-hidden">
                        <img 
                          src={product.imageUrl}
                          alt={product.title}
                          className="w-full h-full object-contain"
                        />
                      </div>

                      <div className="flex-grow space-y-1">
                        <h4 className="text-sm font-medium line-clamp-2 min-h-[40px]">
                          {product.title}
                        </h4>

                        <div className="flex items-center gap-2">
                          {renderStars(product.rating)}
                          <span className="text-xs text-muted-foreground">
                            ({product.reviewCount.toLocaleString()})
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-lg font-bold text-keplo-yellow">
                            {product.price}
                          </span>
                          {product.isPrime && (
                            <span className="text-xs bg-blue-600 text-white px-2 py-0.5 rounded">
                              Prime
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </Card>
                </Label>
              </div>
            ))}
          </div>
        </RadioGroup>
      </div>

      <div>
        <Label className="text-base font-semibold mb-2 block">
          Overall Rating (0-10) *
        </Label>
        <div className="flex items-center gap-4">
          <input
            type="range"
            min="0"
            max="10"
            value={rating}
            onChange={(e) => setRating(parseInt(e.target.value))}
            className="flex-1"
            data-testid="rating-slider"
          />
          <span className="text-xl font-bold text-keplo-yellow w-10 text-center">
            {rating}
          </span>
        </div>
      </div>

      <div>
        <Label htmlFor="comment" className="text-base font-semibold mb-2 block">
          Brief Comment (max 100 characters)
        </Label>
        <Textarea
          id="comment"
          value={comment}
          onChange={(e) => setComment(e.target.value.slice(0, 100))}
          placeholder="What influenced your decision?"
          className="resize-none"
          rows={3}
          data-testid="comment-input"
        />
        <p className="text-sm text-muted-foreground mt-1">
          {comment.length}/100 characters
        </p>
      </div>

      <Button 
        onClick={handleSubmitVote}
        disabled={submitting || !selectedAsin}
        className="w-full bg-keplo-yellow hover:bg-keplo-yellow/90 text-keplo-black font-bold"
        data-testid="submit-vote-btn"
      >
        {submitting ? "Submitting..." : "Submit Vote & Earn 1 Credit"}
      </Button>
    </div>
  );
}