import { useState } from 'react';

export interface ReviewModalContext {
  title: string;
  analysisType: string;
  metric: string;
  itemType: 'purchase_driver' | 'unmet_expectation' | 'usage_pattern' | 'intent_signal';
}

export function useReviewModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedReviews, setSelectedReviews] = useState<any[]>([]);
  const [context, setContext] = useState<ReviewModalContext | null>(null);

  const openModal = (reviews: any[], modalContext: ReviewModalContext) => {
    setSelectedReviews(reviews || []);
    setContext(modalContext);
    setIsOpen(true);
  };

  const closeModal = () => {
    setIsOpen(false);
    setSelectedReviews([]);
    setContext(null);
  };

  return {
    isOpen,
    selectedReviews,
    context,
    openModal,
    closeModal
  };
}