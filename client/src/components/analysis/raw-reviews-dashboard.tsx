import { useEffect, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronDown, ChevronUp, Star, ExternalLink, Shield, Calendar, MapPin, User, Search, Filter } from "lucide-react";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

interface RawReviewsData {
  totalReviewsCollected: number;
  reviewsUsedForAnalysis: number;
  ratings: {
    "1": number;
    "2": number;
    "3": number;
    "4": number;
    "5": number;
  };
  averageRating: string;
  verifiedPurchases: number;
  reviews: Array<{
    review_id: string;
    review_link: string;
    product_id: string;
    author: string;
    user_id: string;
    rating: number;
    description: string;
    title: string;
    place: string;
    is_verified: boolean;
    review_date: string;
    helpful_count: number;
    image_urls?: string[] | null;
    video_urls?: string[] | null;
    author_profile: string;
    is_global_review: boolean;
    variation_details?: string;
    variant_asin: string;
  }>;
}

interface RawReviewsDashboardProps {
  data: RawReviewsData;
}

export function RawReviewsDashboard({ data }: RawReviewsDashboardProps) {
  const [showAllReviews, setShowAllReviews] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);
  const [scrollPosition, setScrollPosition] = useState(0);
  const [dateFilter, setDateFilter] = useState("all");
  const [ratingFilter, setRatingFilter] = useState("all");
  const [keywordFilter, setKeywordFilter] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  const REVIEWS_PER_PAGE = 10;

  useEffect(() => {
    if (listRef.current) {
      if (showAllReviews) {
        listRef.current.scrollTop = scrollPosition;
      } else {
        setScrollPosition(listRef.current.scrollTop);
        listRef.current.scrollTop = 0;
        setCurrentPage(0);
      }
    }
  }, [showAllReviews]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = 0;
    }
  }, [currentPage]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(0);
    setShowAllReviews(false);
  }, [dateFilter, ratingFilter, keywordFilter]);

  const renderStars = (rating: number) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;
    
    for (let i = 0; i < fullStars; i++) {
      stars.push(<Star key={i} className="w-4 h-4 fill-keplo-accent text-keplo-accent" />);
    }
    
    if (hasHalfStar) {
      stars.push(<Star key="half" className="w-4 h-4 fill-keplo-accent/50 text-keplo-accent" />);
    }
    
    const remainingStars = 5 - Math.ceil(rating);
    for (let i = 0; i < remainingStars; i++) {
      stars.push(<Star key={`empty-${i}`} className="w-4 h-4 text-on-surface" />);
    }
    
    return stars;
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch {
      return dateStr;
    }
  };

  // Apply filters to reviews
  const filteredReviews = data.reviews.filter(review => {
    // Date filter
    if (dateFilter !== "all") {
      const reviewDate = new Date(review.review_date);
      const today = new Date();
      const daysDiff = Math.floor((today.getTime() - reviewDate.getTime()) / (1000 * 60 * 60 * 24));
      
      if (dateFilter === "30days" && daysDiff > 30) return false;
      if (dateFilter === "90days" && daysDiff > 90) return false;
      if (dateFilter === "6months" && daysDiff > 180) return false;
      if (dateFilter === "1year" && daysDiff > 365) return false;
    }
    
    // Rating filter
    if (ratingFilter !== "all" && review.rating !== parseInt(ratingFilter)) {
      return false;
    }
    
    // Keyword filter
    if (keywordFilter) {
      const keyword = keywordFilter.toLowerCase();
      const matchesTitle = review.title?.toLowerCase().includes(keyword);
      const matchesDescription = review.description?.toLowerCase().includes(keyword);
      const matchesAuthor = review.author?.toLowerCase().includes(keyword);
      
      if (!matchesTitle && !matchesDescription && !matchesAuthor) {
        return false;
      }
    }
    
    return true;
  });

  const totalPages = Math.ceil(filteredReviews.length / REVIEWS_PER_PAGE);
  const start = currentPage * REVIEWS_PER_PAGE;
  const displayedReviews = showAllReviews
    ? filteredReviews.slice(start, start + REVIEWS_PER_PAGE)
    : filteredReviews.slice(0, REVIEWS_PER_PAGE);

  return (
    <div className="space-y-6">
      {/* Filter Controls */}
      <Card className="bg-surface-high/50">
        <CardHeader>
          <div className="flex items-center gap-2 mb-4">
            <Filter className="w-5 h-5 text-on-surface" />
            <CardTitle className="text-white">Filter Reviews</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Date Filter */}
            <div>
              <label className="text-sm text-on-surface mb-2 block">Date Range</label>
              <Select value={dateFilter} onValueChange={setDateFilter}>
                <SelectTrigger className="bg-surface-base/50 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-surface-low">
                  <SelectItem value="all" className="text-white">All Time</SelectItem>
                  <SelectItem value="30days" className="text-white">Last 30 Days</SelectItem>
                  <SelectItem value="90days" className="text-white">Last 90 Days</SelectItem>
                  <SelectItem value="6months" className="text-white">Last 6 Months</SelectItem>
                  <SelectItem value="1year" className="text-white">Last Year</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            {/* Rating Filter */}
            <div>
              <label className="text-sm text-on-surface mb-2 block">Rating</label>
              <Select value={ratingFilter} onValueChange={setRatingFilter}>
                <SelectTrigger className="bg-surface-base/50 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-surface-low">
                  <SelectItem value="all" className="text-white">All Ratings</SelectItem>
                  <SelectItem value="5" className="text-white">
                    <div className="flex items-center gap-1">
                      5 <Star className="w-3 h-3 fill-keplo-accent text-keplo-accent" />
                    </div>
                  </SelectItem>
                  <SelectItem value="4" className="text-white">
                    <div className="flex items-center gap-1">
                      4 <Star className="w-3 h-3 fill-keplo-accent text-keplo-accent" />
                    </div>
                  </SelectItem>
                  <SelectItem value="3" className="text-white">
                    <div className="flex items-center gap-1">
                      3 <Star className="w-3 h-3 fill-keplo-accent text-keplo-accent" />
                    </div>
                  </SelectItem>
                  <SelectItem value="2" className="text-white">
                    <div className="flex items-center gap-1">
                      2 <Star className="w-3 h-3 fill-keplo-accent text-keplo-accent" />
                    </div>
                  </SelectItem>
                  <SelectItem value="1" className="text-white">
                    <div className="flex items-center gap-1">
                      1 <Star className="w-3 h-3 fill-keplo-accent text-keplo-accent" />
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            {/* Keyword Filter */}
            <div>
              <label className="text-sm text-on-surface mb-2 block">Search Keywords</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-on-surface-variant" />
                <Input
                  type="text"
                  placeholder="Search in reviews..."
                  value={keywordFilter}
                  onChange={(e) => setKeywordFilter(e.target.value)}
                  className="pl-10 bg-surface-base/50 text-white placeholder:text-on-surface-variant"
                />
              </div>
            </div>
          </div>
          
          {/* Active Filters Summary */}
          {(dateFilter !== "all" || ratingFilter !== "all" || keywordFilter) && (
            <div className="mt-4 flex items-center gap-2 flex-wrap">
              <span className="text-sm text-on-surface">Active filters:</span>
              {dateFilter !== "all" && (
                <Badge variant="outline" className="bg-blue-900/30 text-blue-300 border-blue-700">
                  {dateFilter === "30days" && "Last 30 Days"}
                  {dateFilter === "90days" && "Last 90 Days"}
                  {dateFilter === "6months" && "Last 6 Months"}
                  {dateFilter === "1year" && "Last Year"}
                </Badge>
              )}
              {ratingFilter !== "all" && (
                <Badge variant="outline" className="bg-blue-900/30 text-blue-300 border-blue-700">
                  {ratingFilter} Star
                </Badge>
              )}
              {keywordFilter && (
                <Badge variant="outline" className="bg-blue-900/30 text-blue-300 border-blue-700">
                  "{keywordFilter}"
                </Badge>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setDateFilter("all");
                  setRatingFilter("all");
                  setKeywordFilter("");
                }}
                className="text-blue-400 hover:text-blue-300"
              >
                Clear all
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Reviews List */}
      <Card className="bg-surface-high/50">
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="text-white">
              Customer Reviews
              <span className="text-on-surface font-normal ml-2">
                ({filteredReviews.length} {filteredReviews.length !== data.reviews.length ? 'filtered' : 'total'})
              </span>
            </CardTitle>
            {filteredReviews.length > 10 && (
              <Button
                variant="outline"
                onClick={() => setShowAllReviews(!showAllReviews)}
              >
                {showAllReviews ? (
                  <>
                    <ChevronUp className="w-4 h-4 mr-2" />
                    Show Less
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-4 h-4 mr-2" />
                    Show All {filteredReviews.length}
                  </>
                )}
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {filteredReviews.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-on-surface-variant mb-2">No reviews match your filters</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setDateFilter("all");
                  setRatingFilter("all");
                  setKeywordFilter("");
                }}
                className="text-blue-400 hover:text-blue-300"
              >
                Clear filters
              </Button>
            </div>
          ) : (
          <div
            className="space-y-4 max-h-[600px] overflow-auto"
            ref={listRef}
            onScroll={() => setScrollPosition(listRef.current?.scrollTop || 0)}
          >
            {displayedReviews.map((review) => (
              <div key={review.review_id} className="border bg-surface-base/30 rounded-lg p-4 hover:bg-surface-base/50">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center gap-2">
                    <div className="flex">
                      {renderStars(review.rating)}
                    </div>
                    <span className="font-semibold text-lg text-white">{review.title}</span>
                    {review.is_verified && (
                      <Badge variant="outline" className="bg-green-900/30 text-green-300 border-green-700">
                        <Shield className="w-3 h-3 mr-1" />
                        Verified
                      </Badge>
                    )}
                  </div>
                  <a
                    href={review.review_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-400 hover:text-blue-300"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>

                <div className="flex items-center gap-4 text-sm text-on-surface mb-3">
                  <div className="flex items-center gap-1">
                    <User className="w-3 h-3" />
                    <a
                      href={review.author_profile}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-blue-400 hover:underline text-on-surface"
                    >
                      {review.author}
                    </a>
                  </div>
                  <div className="flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    {review.place}
                  </div>
                  <div className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {formatDate(review.review_date)}
                  </div>
                  {review.helpful_count > 0 && (
                    <span>{review.helpful_count} helpful</span>
                  )}
                </div>

                <p className="text-sm leading-relaxed mb-3 text-on-surface">{review.description}</p>

                <div className="flex flex-wrap gap-2 text-xs">
                  {review.variation_details && (
                    <Badge variant="outline" className="text-blue-400 border-blue-700">
                      {review.variation_details}
                    </Badge>
                  )}
                  <Badge variant="outline" className="text-on-surface">
                    ID: {review.review_id}
                  </Badge>
                  {review.is_global_review && (
                    <Badge variant="outline" className="text-purple-400 border-purple-700">
                      Global Review
                    </Badge>
                  )}
                  {review.image_urls && review.image_urls.length > 0 && (
                    <Badge variant="outline" className="text-green-400 border-green-700">
                      Has Images
                    </Badge>
                  )}
                  {review.video_urls && review.video_urls.length > 0 && (
                    <Badge variant="outline" className="text-orange-600">
                      Has Videos
                    </Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
          )}
          
          {showAllReviews && totalPages > 1 && filteredReviews.length > 0 && (
            <Pagination className="mt-4">
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      setCurrentPage((p) => Math.max(0, p - 1));
                    }}
                    className={currentPage === 0 ? "pointer-events-none opacity-50" : ""}
                  />
                </PaginationItem>
                
                {(() => {
                  const pages = [];
                  const maxVisible = 7;
                  const halfVisible = Math.floor(maxVisible / 2);
                  
                  let startPage = Math.max(0, currentPage - halfVisible);
                  let endPage = Math.min(totalPages - 1, currentPage + halfVisible);
                  
                  if (currentPage <= halfVisible) {
                    endPage = Math.min(totalPages - 1, maxVisible - 1);
                  }
                  if (currentPage >= totalPages - halfVisible - 1) {
                    startPage = Math.max(0, totalPages - maxVisible);
                  }
                  
                  if (startPage > 0) {
                    pages.push(
                      <PaginationItem key={0}>
                        <PaginationLink
                          href="#"
                          isActive={currentPage === 0}
                          onClick={(e) => {
                            e.preventDefault();
                            setCurrentPage(0);
                          }}
                        >
                          1
                        </PaginationLink>
                      </PaginationItem>
                    );
                    if (startPage > 1) {
                      pages.push(
                        <PaginationItem key="ellipsis-start">
                          <span className="px-3 py-2">...</span>
                        </PaginationItem>
                      );
                    }
                  }
                  
                  for (let i = startPage; i <= endPage; i++) {
                    pages.push(
                      <PaginationItem key={i}>
                        <PaginationLink
                          href="#"
                          isActive={i === currentPage}
                          onClick={(e) => {
                            e.preventDefault();
                            setCurrentPage(i);
                          }}
                        >
                          {i + 1}
                        </PaginationLink>
                      </PaginationItem>
                    );
                  }
                  
                  if (endPage < totalPages - 1) {
                    if (endPage < totalPages - 2) {
                      pages.push(
                        <PaginationItem key="ellipsis-end">
                          <span className="px-3 py-2">...</span>
                        </PaginationItem>
                      );
                    }
                    pages.push(
                      <PaginationItem key={totalPages - 1}>
                        <PaginationLink
                          href="#"
                          isActive={currentPage === totalPages - 1}
                          onClick={(e) => {
                            e.preventDefault();
                            setCurrentPage(totalPages - 1);
                          }}
                        >
                          {totalPages}
                        </PaginationLink>
                      </PaginationItem>
                    );
                  }
                  
                  return pages;
                })()}
                
                <PaginationItem>
                  <PaginationNext
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      setCurrentPage((p) => Math.min(totalPages - 1, p + 1));
                    }}
                    className={currentPage === totalPages - 1 ? "pointer-events-none opacity-50" : ""}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          )}

          {!showAllReviews && filteredReviews.length > REVIEWS_PER_PAGE && (
            <div className="mt-4 text-center">
              <Button variant="outline" onClick={() => setShowAllReviews(true)}>
                Show {filteredReviews.length - REVIEWS_PER_PAGE} more {filteredReviews.length !== data.reviews.length ? 'filtered' : ''} reviews
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}