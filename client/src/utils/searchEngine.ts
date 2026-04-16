export interface SearchIndex {
  byContent: Record<string, string[]>;
  byAuthor: Record<string, string[]>;
  byRating: Record<number, string[]>;
  byDate: Record<string, string[]>;
  byVerified: Record<string, string[]>;
}

export function createSearchIndex(reviews: any[]): SearchIndex {
  const index: SearchIndex = {
    byContent: {},
    byAuthor: {},
    byRating: {},
    byDate: {},
    byVerified: {}
  };
  
  if (!reviews || !Array.isArray(reviews)) return index;
  
  reviews.forEach(review => {
    const reviewId = review.id || review.review_id;
    if (!reviewId) return;
    
    // Index by content words
    const content = `${review.title || ''} ${review.content || ''}`.toLowerCase();
    const words = extractKeywords(content);
    words.forEach(word => {
      if (!index.byContent[word]) index.byContent[word] = [];
      index.byContent[word].push(reviewId);
    });
    
    // Index by author
    if (review.author) {
      const author = review.author.toLowerCase();
      if (!index.byAuthor[author]) index.byAuthor[author] = [];
      index.byAuthor[author].push(reviewId);
    }
    
    // Index by rating
    if (review.rating) {
      if (!index.byRating[review.rating]) index.byRating[review.rating] = [];
      index.byRating[review.rating].push(reviewId);
    }
    
    // Index by date (month)
    if (review.date) {
      const month = review.date.substring(0, 7); // YYYY-MM
      if (!index.byDate[month]) index.byDate[month] = [];
      index.byDate[month].push(reviewId);
    }
    
    // Index by verified status
    const verified = review.verified ? 'verified' : 'unverified';
    if (!index.byVerified[verified]) index.byVerified[verified] = [];
    index.byVerified[verified].push(reviewId);
  });
  
  return index;
}

export function extractKeywords(text: string): string[] {
  if (!text) return [];
  
  // Remove punctuation and split into words
  const words = text
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(word => word.length > 2) // Filter out very short words
    .filter(word => !STOP_WORDS.has(word)); // Filter out stop words
  
  return [...new Set(words)]; // Remove duplicates
}

export function searchReviews(
  query: string, 
  searchIndex: SearchIndex, 
  reviewIndex: Record<string, any>
): any[] {
  if (!query.trim()) return [];
  
  const results = new Set<string>();
  const keywords = extractKeywords(query);
  
  // Search across content
  keywords.forEach(keyword => {
    if (searchIndex.byContent[keyword]) {
      searchIndex.byContent[keyword].forEach(id => results.add(id));
    }
  });
  
  // Search by author (exact match)
  const authorQuery = query.toLowerCase().trim();
  if (searchIndex.byAuthor[authorQuery]) {
    searchIndex.byAuthor[authorQuery].forEach(id => results.add(id));
  }
  
  // Search by rating if query is a number
  const ratingQuery = parseInt(query.trim());
  if (!isNaN(ratingQuery) && ratingQuery >= 1 && ratingQuery <= 5) {
    if (searchIndex.byRating[ratingQuery]) {
      searchIndex.byRating[ratingQuery].forEach(id => results.add(id));
    }
  }
  
  return Array.from(results)
    .map(id => reviewIndex[id])
    .filter(Boolean)
    .sort((a, b) => calculateRelevanceScore(b, keywords) - calculateRelevanceScore(a, keywords));
}

function calculateRelevanceScore(review: any, keywords: string[]): number {
  if (!review) return 0;
  
  let score = 0;
  const content = `${review.title || ''} ${review.content || ''}`.toLowerCase();
  
  keywords.forEach(keyword => {
    const occurrences = (content.match(new RegExp(keyword, 'g')) || []).length;
    score += occurrences;
    
    // Boost score if keyword appears in title
    if (review.title?.toLowerCase().includes(keyword)) {
      score += 5;
    }
  });
  
  // Boost recent reviews
  if (review.date) {
    const reviewDate = new Date(review.date);
    const now = new Date();
    const daysDiff = Math.abs(now.getTime() - reviewDate.getTime()) / (1000 * 60 * 60 * 24);
    if (daysDiff < 30) score += 2; // Boost recent reviews
  }
  
  // Boost verified reviews
  if (review.verified) {
    score += 1;
  }
  
  return score;
}

export function filterReviews(
  reviews: any[],
  filters: {
    rating?: number[];
    verified?: boolean;
    dateRange?: { start: string; end: string };
    author?: string;
  }
): any[] {
  if (!reviews || !Array.isArray(reviews)) return [];
  
  return reviews.filter(review => {
    // Rating filter
    if (filters.rating && filters.rating.length > 0) {
      if (!filters.rating.includes(review.rating)) return false;
    }
    
    // Verified filter
    if (filters.verified !== undefined) {
      if (review.verified !== filters.verified) return false;
    }
    
    // Date range filter
    if (filters.dateRange) {
      if (!review.date) return false;
      const reviewDate = review.date;
      if (reviewDate < filters.dateRange.start || reviewDate > filters.dateRange.end) {
        return false;
      }
    }
    
    // Author filter
    if (filters.author) {
      if (!review.author?.toLowerCase().includes(filters.author.toLowerCase())) {
        return false;
      }
    }
    
    return true;
  });
}

export function highlightSearchTerms(text: string, searchTerms: string[]): string {
  if (!text || !searchTerms.length) return text;
  
  let highlightedText = text;
  searchTerms.forEach(term => {
    const regex = new RegExp(`(${term})`, 'gi');
    highlightedText = highlightedText.replace(regex, '<mark class="bg-keplo-accent dark:bg-keplo-accent">$1</mark>');
  });
  
  return highlightedText;
}

// Common English stop words to exclude from search
const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'has', 'he', 
  'in', 'is', 'it', 'its', 'of', 'on', 'that', 'the', 'to', 'was', 'were', 
  'will', 'with', 'the', 'this', 'but', 'they', 'have', 'had', 'what', 'said', 
  'each', 'which', 'their', 'time', 'if', 'up', 'out', 'many', 'then', 'them', 
  'these', 'so', 'some', 'her', 'would', 'make', 'like', 'into', 'him', 'two', 
  'more', 'very', 'after', 'first', 'been', 'than', 'his', 'could', 'way'
]);