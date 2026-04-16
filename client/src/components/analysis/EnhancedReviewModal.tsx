import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Star, ExternalLink, Verified } from "lucide-react";
import { ReviewModalContext } from "@/hooks/useReviewModal";

interface EnhancedReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  reviews: any[];
  context: ReviewModalContext | null;
}

export function EnhancedReviewModal({ isOpen, onClose, reviews, context }: EnhancedReviewModalProps) {
  if (!context) return null;

  const renderStars = (rating: number) => {
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`w-4 h-4 ${
              star <= rating ? 'text-orange-400 fill-current' : 'text-on-surface'
            }`}
          />
        ))}
      </div>
    );
  };

  const getContextColor = (itemType: string) => {
    switch (itemType) {
      case 'purchase_driver': return 'bg-green-100 text-green-800';
      case 'unmet_expectation': return 'bg-red-100 text-red-800';
      case 'usage_pattern': return 'bg-blue-100 text-blue-800';
      case 'intent_signal': return 'bg-purple-100 text-purple-800';
      default: return 'bg-surface-low text-on-surface';
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <span className="text-lg font-semibold">{context.title}</span>
            <Badge className={getContextColor(context.itemType)}>
              {context.analysisType}
            </Badge>
            <Badge variant="outline">
              {reviews.length} reviews • {context.metric}
            </Badge>
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="max-h-[60vh] pr-4">
          <div className="space-y-4">
            {reviews.map((review, index) => (
              <div key={index} className="border rounded-lg p-4 bg-surface-lowest">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <span className="font-medium text-on-surface">
                      {review.author || 'Anonymous'}
                    </span>
                    {renderStars(review.rating || 0)}
                    {(review.is_verified || review.verified) && (
                      <Badge variant="outline" className="text-xs text-green-600">
                        <Verified className="w-3 h-3 mr-1" />
                        Verified Purchase
                      </Badge>
                    )}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {(review.review_date || review.date) && new Date(review.review_date || review.date).toLocaleDateString()}
                  </div>
                </div>

                {review.title && (
                  <h4 className="font-medium text-on-surface mb-2">
                    {review.title}
                  </h4>
                )}

                <p className="text-on-surface-variant leading-relaxed mb-3">
                  {review.description || review.content || review.text || 'No content available'}
                </p>

                {review.images && review.images.length > 0 && (
                  <div className="flex gap-2 mb-3">
                    <Badge variant="outline" className="text-xs">
                      {review.images.length} image{review.images.length > 1 ? 's' : ''}
                    </Badge>
                  </div>
                )}

                {(review.helpful_count || review.helpful) && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span>{review.helpful_count || review.helpful} people found this helpful</span>
                  </div>
                )}

                {review.variant && (
                  <div className="mt-2">
                    <Badge variant="secondary" className="text-xs">
                      Variant: {review.variant}
                    </Badge>
                  </div>
                )}
              </div>
            ))}

            {reviews.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                <p>No reviews available for this item.</p>
              </div>
            )}
          </div>
        </ScrollArea>

        <div className="flex justify-between items-center pt-4 border-t">
          <div className="text-sm text-muted-foreground">
            Showing {reviews.length} review{reviews.length !== 1 ? 's' : ''} 
            {context.metric && ` for ${context.metric}`}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm">
              <ExternalLink className="w-4 h-4 mr-2" />
              View on Amazon
            </Button>
            <Button onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}