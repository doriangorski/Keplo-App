import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Star, TrendingUp, AlertTriangle, CheckCircle, Users, BarChart3 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

interface ReviewAnalysisData {
  summary: {
    total_reviews: number;
    avg_rating: number;
    date_range: string;
  };
  rating_distribution?: { [key: string]: number };
  ratingDistribution?: { [key: string]: number };
  top_buy_reasons: Array<{
    reason: string;
    count: number;
    examples?: string[];
    example?: string;
  }>;
  top_positives: Array<{
    feature: string;
    count: number;
    impact: string;
  }>;
  top_issues: Array<{
    problem: string;
    count: number;
    severity: string;
    example: string;
  }>;
  usage_insights: Array<{
    use_case: string;
    frequency: string;
  }>;
  action_items: {
    must_fix: string;
    quick_wins: string[];
    highlight_in_listing: string;
  };
}

interface ReviewAnalysisDashboardProps {
  data: ReviewAnalysisData;
  rawReviews?: any[];
}

export function ReviewAnalysisDashboard({ data, rawReviews = [] }: ReviewAnalysisDashboardProps) {
  const renderStars = (rating: number) => {
    const safeRating = rating || 0;
    return (
      <div className="flex items-center space-x-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`w-4 h-4 ${
              star <= Math.floor(safeRating) 
                ? 'fill-keplo-accent text-keplo-accent' 
                : star === Math.ceil(safeRating) && safeRating % 1 !== 0
                ? 'fill-keplo-accent text-keplo-accent'
                : 'text-on-surface'
            }`}
          />
        ))}
        <span className="ml-2 text-sm font-medium">{safeRating.toFixed(2)}</span>
      </div>
    );
  };

  const getSeverityColor = (severity: string) => {
    switch (severity.toLowerCase()) {
      case 'major': return 'bg-red-900/20 text-red-400 border-red-800/30';
      case 'minor': return 'bg-keplo-accent/20 text-keplo-accent border-keplo-accent/30';
      default: return 'bg-surface-high/50 text-on-surface';
    }
  };

  const getImpactColor = (impact: string) => {
    switch (impact.toLowerCase()) {
      case 'high': return 'bg-green-900/20 text-green-400 border-green-800/30';
      case 'medium': return 'bg-blue-900/20 text-blue-400 border-blue-800/30';
      case 'low': return 'bg-surface-high/50 text-on-surface';
      default: return 'bg-surface-high/50 text-on-surface';
    }
  };

  const maxBuyReasonCount = data.top_buy_reasons?.length ? Math.max(...data.top_buy_reasons.map(r => r.count)) : 1;
  const maxPositiveCount = data.top_positives?.length ? Math.max(...data.top_positives.map(p => p.count)) : 1;
  const maxIssueCount = data.top_issues?.length ? Math.max(...data.top_issues.map(i => i.count)) : 1;

  // Rating distribution data - calculate from raw reviews if not provided
  let ratingDistribution = data.rating_distribution || data.ratingDistribution || {};
  
  // If rating distribution is empty but we have raw reviews, calculate it
  if (Object.keys(ratingDistribution).length === 0 && rawReviews.length > 0) {
    ratingDistribution = {};
    rawReviews.forEach((review: any) => {
      const rating = review.rating;
      ratingDistribution[rating] = (ratingDistribution[rating] || 0) + 1;
    });
  }
  
  const ratingDistributionData = Object.entries(ratingDistribution)
    .map(([rating, count]) => ({ rating: Number(rating), count: Number(count) }))
    .sort((a, b) => a.rating - b.rating);

  return (
    <div className="space-y-6">
      {/* Summary Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-surface-high/50">
          <CardContent className="p-6">
            <div className="flex items-center space-x-3">
              <Users className="w-8 h-8 text-keplo-accent" />
              <div>
                <div className="text-2xl font-bold text-white">{data.summary.total_reviews}</div>
                <div className="text-sm text-on-surface">Total Reviews</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-surface-high/50">
          <CardContent className="p-6">
            <div className="flex items-center space-x-3">
              <Star className="w-8 h-8 text-keplo-accent fill-keplo-accent" />
              <div>
                <div className="text-2xl font-bold text-white">{data.summary.avg_rating}</div>
                <div className="text-sm text-on-surface">Average Rating</div>
                {renderStars(data.summary.avg_rating)}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-surface-high/50">
          <CardContent className="p-6">
            <div className="flex items-center space-x-3">
              <TrendingUp className="w-8 h-8 text-keplo-accent" />
              <div>
                <div className="text-2xl font-bold text-white">{data.summary.date_range}</div>
                <div className="text-sm text-on-surface">Review Period</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Rating Distribution Chart */}
        {ratingDistributionData.length > 0 && (
          <Card className="bg-surface-high/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-white">
                <BarChart3 className="w-5 h-5 text-keplo-accent" />
                Rating Distribution
              </CardTitle>
            </CardHeader>
            <CardContent className="h-16 py-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ratingDistributionData} margin={{ left: 0, right: 0, top: 2, bottom: 2 }}>
                  <XAxis dataKey="rating" tickLine={false} axisLine={false} fontSize={9} tick={{ dy: 2 }} />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={8} width={20} />
                  <Tooltip cursor={{ fill: 'var(--muted)' }} />
                  <Bar dataKey="count" fill="#facc15" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Top Buy Reasons */}
      {data.top_buy_reasons && data.top_buy_reasons.length > 0 && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-white">
              <CheckCircle className="w-5 h-5 text-keplo-accent" />
              <span>Top Buy Reasons</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.top_buy_reasons.map((reason, index) => (
                <div key={index} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-white">{reason.reason}</span>
                    <Badge className="bg-keplo-accent text-surface-base hover:bg-keplo-accent">{reason.count} mentions</Badge>
                  </div>
                  <Progress 
                    value={(reason.count / maxBuyReasonCount) * 100} 
                    className="h-2"
                  />
                  {(reason.example || (reason.examples && reason.examples.length > 0)) && (
                    <div className="text-sm text-on-surface italic">
                      "{reason.example || reason.examples?.[0]}"
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Top Positives and Issues Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Positives */}
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-white">
              <TrendingUp className="w-5 h-5 text-green-400" />
              <span>Top Positives</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.top_positives.map((positive, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-green-900/20 border border-green-800/30 rounded-lg">
                  <div className="flex-1">
                    <div className="font-medium text-white">{positive.feature}</div>
                    <div className="text-sm text-on-surface">{positive.count} mentions</div>
                  </div>
                  <Badge className={getImpactColor(positive.impact)}>
                    {positive.impact} Impact
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Top Issues */}
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-white">
              <AlertTriangle className="w-5 h-5 text-red-400" />
              <span>Top Issues</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.top_issues.map((issue, index) => (
                <div key={index} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-white">{issue.problem}</span>
                    <div className="flex items-center space-x-2">
                      <Badge className="bg-surface-bright text-on-surface hover:bg-surface-high">{issue.count}</Badge>
                      <Badge className={getSeverityColor(issue.severity)}>
                        {issue.severity}
                      </Badge>
                    </div>
                  </div>
                  <Progress 
                    value={(issue.count / maxIssueCount) * 100} 
                    className="h-2"
                  />
                  <div className="text-sm text-on-surface italic">
                    "{issue.example}"
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Usage Insights */}
      {data.usage_insights && data.usage_insights.length > 0 && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-white">Usage Insights</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {data.usage_insights.map((insight, index) => (
                <div key={index} className="p-4 bg-blue-900/20 border border-blue-800/30 rounded-lg">
                  <div className="font-medium text-white">{insight.use_case}</div>
                  <div className="text-sm text-blue-300">{insight.frequency}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Action Items */}
      {data.action_items && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-keplo-accent">Priority Action Items</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {/* Must Fix */}
              {data.action_items.must_fix && (
                <div className="p-4 bg-red-900/20 border border-red-800/30 rounded-lg">
                  <div className="font-semibold text-red-400 mb-2">Must Fix (Critical)</div>
                  <div className="text-red-300">{data.action_items.must_fix}</div>
                </div>
              )}

              {/* Quick Wins */}
              {data.action_items.quick_wins && data.action_items.quick_wins.length > 0 && (
                <div className="p-4 bg-keplo-accent/20 border border-keplo-accent/30 rounded-lg">
                  <div className="font-semibold text-keplo-accent mb-3">Quick Wins</div>
                  <ul className="space-y-2">
                    {data.action_items.quick_wins.map((win, index) => (
                      <li key={index} className="flex items-start space-x-2">
                        <CheckCircle className="w-4 h-4 text-keplo-accent mt-0.5 flex-shrink-0" />
                        <span className="text-keplo-accent">{win}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Highlight in Listing */}
              {data.action_items.highlight_in_listing && (
                <div className="p-4 bg-green-900/20 border border-green-800/30 rounded-lg">
                  <div className="font-semibold text-green-400 mb-2">Highlight in Listing</div>
                  <div className="text-green-300">{data.action_items.highlight_in_listing}</div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}