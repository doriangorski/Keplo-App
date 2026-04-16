import { useState, useMemo } from 'react';

export interface AnalysisFilters {
  sentiment: 'all' | 'positive' | 'negative';
  impactLevel: 'all' | 'critical' | 'high' | 'medium' | 'low';
  mentionCount: 'all' | 'high' | 'medium' | 'low';
  searchQuery: string;
  hasReviews: 'all' | 'yes' | 'no';
}

type AnalysisType = 'positive' | 'negative' | 'usage' | 'buyer_intent';

export function useAnalysisFilter(analysis: any) {
  const [activeAnalysis, setActiveAnalysis] = useState<AnalysisType>('positive');
  const [filters, setFilters] = useState<AnalysisFilters>({
    sentiment: 'all',
    impactLevel: 'all',
    mentionCount: 'all',
    searchQuery: '',
    hasReviews: 'all'
  });

  const updateFilter = <K extends keyof AnalysisFilters>(
    key: K,
    value: AnalysisFilters[K]
  ) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const filteredData = useMemo(() => {
    if (!analysis) return null;

    const analysisData = analysis?.comprehensiveAnalysis?.analysis_results || analysis?.analysis_results || {};
    const positiveAnalysis = analysisData.positive_analysis || {};
    const negativeAnalysis = analysisData.negative_analysis || {};
    const usageAnalysis = analysisData.usage_analysis || {};
    const buyerIntentAnalysis = analysisData.buyer_intent_analysis || {};

    const applyFilters = (items: any[], type: string) => {
      if (!items) return [];

      return items.filter(item => {
        // Search query filter
        if (filters.searchQuery) {
          const searchText = filters.searchQuery.toLowerCase();
          const itemText = [
            item.reason, item.feature, item.expectation, item.use_case, 
            item.motivation, item.description, item.explanation
          ].filter(Boolean).join(' ').toLowerCase();
          
          if (!itemText.includes(searchText)) return false;
        }

        // Impact level filter
        if (filters.impactLevel !== 'all') {
          const itemImpact = (item.impact_level || '').toLowerCase();
          if (itemImpact !== filters.impactLevel) return false;
        }

        // Mention count filter
        if (filters.mentionCount !== 'all') {
          const mentionCount = item.mention_count || item.frequency_mentioned || item.frequency || 0;
          const threshold = filters.mentionCount === 'high' ? 15 : 
                          filters.mentionCount === 'medium' ? 5 : 0;
          
          if (filters.mentionCount === 'high' && mentionCount < 15) return false;
          if (filters.mentionCount === 'medium' && (mentionCount < 5 || mentionCount >= 15)) return false;
          if (filters.mentionCount === 'low' && mentionCount >= 5) return false;
        }

        // Has reviews filter
        if (filters.hasReviews !== 'all') {
          const hasReviews = item.referenced_reviews && item.referenced_reviews.length > 0;
          if (filters.hasReviews === 'yes' && !hasReviews) return false;
          if (filters.hasReviews === 'no' && hasReviews) return false;
        }

        // Sentiment filter (for mixed data)
        if (filters.sentiment !== 'all') {
          if (filters.sentiment === 'positive' && type.includes('negative')) return false;
          if (filters.sentiment === 'negative' && type.includes('positive')) return false;
        }

        return true;
      });
    };

    return {
      purchase_drivers: applyFilters(positiveAnalysis.purchase_drivers || [], 'positive'),
      product_strengths: applyFilters(positiveAnalysis.product_strengths || [], 'positive'),
      value_perceptions: applyFilters(positiveAnalysis.value_perceptions || [], 'positive'),
      unmet_expectations: applyFilters(negativeAnalysis.unmet_expectations || [], 'negative'),
      product_defects: applyFilters(negativeAnalysis.product_defects || [], 'negative'),
      service_issues: applyFilters(negativeAnalysis.service_issues || [], 'negative'),
      primary_use_cases: applyFilters(usageAnalysis.primary_use_cases || [], 'usage'),
      usage_contexts: applyFilters(usageAnalysis.usage_contexts || [], 'usage'),
      customer_segments: applyFilters(usageAnalysis.customer_segments || [], 'usage'),
      purchase_motivations: applyFilters(buyerIntentAnalysis.purchase_motivations || [], 'intent'),
      intent_signals: applyFilters(buyerIntentAnalysis.intent_signals || [], 'intent')
    };
  }, [analysis, filters, activeAnalysis]);

  return {
    activeAnalysis,
    setActiveAnalysis,
    filters,
    updateFilter,
    setFilters,
    filteredData
  };
}