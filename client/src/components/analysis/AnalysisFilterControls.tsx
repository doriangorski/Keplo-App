import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Search, Filter, X } from "lucide-react";
import { AnalysisFilters } from "@/hooks/useAnalysisFilter";

interface AnalysisFilterControlsProps {
  filters: AnalysisFilters;
  onFiltersChange: (filters: AnalysisFilters) => void;
  activeAnalysis: string;
  onAnalysisChange: (analysis: string) => void;
  totalItems: number;
  filteredCount: number;
}

export function AnalysisFilterControls({
  filters,
  onFiltersChange,
  activeAnalysis,
  onAnalysisChange,
  totalItems,
  filteredCount
}: AnalysisFilterControlsProps) {
  
  const updateFilter = <K extends keyof AnalysisFilters>(key: K, value: AnalysisFilters[K]) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  const clearFilters = () => {
    onFiltersChange({
      sentiment: 'all',
      impactLevel: 'all',
      mentionCount: 'all',
      searchQuery: '',
      hasReviews: 'all'
    });
  };

  const hasActiveFilters = filters.searchQuery || 
    filters.sentiment !== 'all' || 
    filters.impactLevel !== 'all' || 
    filters.mentionCount !== 'all' || 
    filters.hasReviews !== 'all';

  return (
    <Card className="mb-6">
      <CardContent className="p-4">
        <div className="flex flex-wrap items-center gap-4">
          {/* Search */}
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-on-surface-variant w-4 h-4" />
              <Input
                placeholder="Search insights..."
                value={filters.searchQuery}
                onChange={(e) => updateFilter('searchQuery', e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {/* Impact Level Filter */}
          <div className="min-w-[140px]">
            <Select value={filters.impactLevel} onValueChange={(value: any) => updateFilter('impactLevel', value)}>
              <SelectTrigger>
                <SelectValue placeholder="Impact Level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Impact</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="low">Low</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Mention Count Filter */}
          <div className="min-w-[140px]">
            <Select value={filters.mentionCount} onValueChange={(value: any) => updateFilter('mentionCount', value)}>
              <SelectTrigger>
                <SelectValue placeholder="Mentions" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Mentions</SelectItem>
                <SelectItem value="high">High (15+)</SelectItem>
                <SelectItem value="medium">Medium (5-14)</SelectItem>
                <SelectItem value="low">Low (1-4)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Has Reviews Filter */}
          <div className="min-w-[140px]">
            <Select value={filters.hasReviews} onValueChange={(value: any) => updateFilter('hasReviews', value)}>
              <SelectTrigger>
                <SelectValue placeholder="Reviews" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Items</SelectItem>
                <SelectItem value="yes">With Reviews</SelectItem>
                <SelectItem value="no">No Reviews</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Clear Filters */}
          {hasActiveFilters && (
            <Button variant="outline" size="sm" onClick={clearFilters}>
              <X className="w-4 h-4 mr-1" />
              Clear
            </Button>
          )}

          {/* Results Counter */}
          <div className="flex items-center gap-2 ml-auto">
            <Badge variant="outline" className="text-sm">
              <Filter className="w-3 h-3 mr-1" />
              {filteredCount} of {totalItems}
            </Badge>
          </div>
        </div>

        {/* Active Filters Display */}
        {hasActiveFilters && (
          <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t">
            <span className="text-sm text-muted-foreground mr-2">Active filters:</span>
            
            {filters.searchQuery && (
              <Badge variant="secondary" className="text-xs">
                Search: "{filters.searchQuery}"
                <Button
                  variant="ghost"
                  size="sm"
                  className="ml-1 h-4 w-4 p-0"
                  onClick={() => updateFilter('searchQuery', '')}
                >
                  <X className="w-3 h-3" />
                </Button>
              </Badge>
            )}

            {filters.impactLevel !== 'all' && (
              <Badge variant="secondary" className="text-xs">
                Impact: {filters.impactLevel}
                <Button
                  variant="ghost"
                  size="sm"
                  className="ml-1 h-4 w-4 p-0"
                  onClick={() => updateFilter('impactLevel', 'all')}
                >
                  <X className="w-3 h-3" />
                </Button>
              </Badge>
            )}

            {filters.mentionCount !== 'all' && (
              <Badge variant="secondary" className="text-xs">
                Mentions: {filters.mentionCount}
                <Button
                  variant="ghost"
                  size="sm"
                  className="ml-1 h-4 w-4 p-0"
                  onClick={() => updateFilter('mentionCount', 'all')}
                >
                  <X className="w-3 h-3" />
                </Button>
              </Badge>
            )}

            {filters.hasReviews !== 'all' && (
              <Badge variant="secondary" className="text-xs">
                Reviews: {filters.hasReviews === 'yes' ? 'With Reviews' : 'No Reviews'}
                <Button
                  variant="ghost"
                  size="sm"
                  className="ml-1 h-4 w-4 p-0"
                  onClick={() => updateFilter('hasReviews', 'all')}
                >
                  <X className="w-3 h-3" />
                </Button>
              </Badge>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}