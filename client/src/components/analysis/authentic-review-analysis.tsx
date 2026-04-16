import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { 
  Star, 
  TrendingUp, 
  TrendingDown, 
  CheckCircle, 
  AlertTriangle,
  Lightbulb,
  Copy,
  Users,
  Calendar,
  BarChart3
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ReviewAnalysisData {
  summary: {
    total_reviews: number;
    avg_rating: number;
    date_range: string;
  };
  rating_distribution: {
    [key: string]: number;
  };
  top_buy_reasons: Array<{
    reason: string;
    count: number;
    examples: string[];
  }>;
  top_positives: string[];
  top_issues: string[];
  must_fix: Array<{
    issue: string;
    description: string;
    impact: string;
    solution: string;
  }>;
  quick_wins: Array<{
    action: string;
    reasoning: string;
    effort: string;
  }>;
  highlights: string[];
}

interface AuthenticReviewAnalysisProps {
  data: ReviewAnalysisData;
  productTitle?: string;
}

export function AuthenticReviewAnalysis({ data, productTitle }: AuthenticReviewAnalysisProps) {
  const { toast } = useToast();

  const copyToClipboard = async (text: string, type: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({
        title: "Copied",
        description: `${type} copied to clipboard`,
      });
    } catch (error) {
      toast({
        title: "Copy Failed",
        description: "Could not copy to clipboard",
        variant: "destructive"
      });
    }
  };

  // Calculate rating percentages
  const totalRatings = Object.values(data.rating_distribution).reduce((sum, count) => sum + count, 0);
  const ratingPercentages = Object.entries(data.rating_distribution).map(([rating, count]) => ({
    rating: parseInt(rating),
    count,
    percentage: (count / totalRatings) * 100
  })).sort((a, b) => b.rating - a.rating);

  // Render star rating
  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`w-4 h-4 ${
          i < Math.floor(rating) 
            ? 'fill-keplo-accent text-keplo-accent' 
            : i < rating 
            ? 'fill-keplo-accent text-keplo-accent' 
            : 'text-on-surface'
        }`}
      />
    ));
  };

  return (
    <div className="space-y-6">
      {/* Summary Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-on-surface">{data.summary.total_reviews}</p>
                <p className="text-sm text-muted-foreground">Total Reviews</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-keplo-accent rounded-lg">
                <Star className="w-6 h-6 text-keplo-accent" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <p className="text-2xl font-bold text-on-surface">{data.summary.avg_rating}</p>
                  <div className="flex">{renderStars(data.summary.avg_rating)}</div>
                </div>
                <p className="text-sm text-muted-foreground">Average Rating</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <Calendar className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-lg font-semibold text-on-surface">{data.summary.date_range}</p>
                <p className="text-sm text-muted-foreground">Date Range</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Rating Distribution */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <BarChart3 className="w-5 h-5" />
            <span>Rating Distribution</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {ratingPercentages.map(({ rating, count, percentage }) => (
              <div key={rating} className="flex items-center space-x-4">
                <div className="flex items-center space-x-1 w-16">
                  <span className="text-sm font-medium">{rating}</span>
                  <Star className="w-3 h-3 fill-keplo-accent text-keplo-accent" />
                </div>
                <div className="flex-1">
                  <Progress value={percentage} className="h-2" />
                </div>
                <div className="flex items-center space-x-2 w-20 text-right">
                  <span className="text-sm text-muted-foreground">{count}</span>
                  <span className="text-xs text-muted-foreground">({(percentage || 0).toFixed(1)}%)</span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Top Buy Reasons */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <TrendingUp className="w-5 h-5 text-green-600" />
            <span>Top Buy Reasons</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {data.top_buy_reasons.map((reason, index) => (
              <div key={index} className="border border-surface-high rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium text-on-surface">{reason.reason}</h4>
                  <Badge variant="secondary">{reason.count} mentions</Badge>
                </div>
                <div className="space-y-1">
                  {reason.examples.map((example, idx) => (
                    <div key={idx} className="flex items-start space-x-2">
                      <div className="w-1 h-1 bg-surface-bright rounded-full mt-2 flex-shrink-0"></div>
                      <p className="text-sm text-muted-foreground italic">"{example}"</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Top Positives & Issues */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <CheckCircle className="w-5 h-5 text-green-600" />
              <span>Top Positives</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {data.top_positives.map((positive, index) => (
                <div key={index} className="flex items-center space-x-2">
                  <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
                  <span className="text-sm text-on-surface-variant">{positive}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <TrendingDown className="w-5 h-5 text-red-600" />
              <span>Top Issues</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {data.top_issues.map((issue, index) => (
                <div key={index} className="flex items-center space-x-2">
                  <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0" />
                  <span className="text-sm text-on-surface-variant">{issue}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Must Fix Issues */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <AlertTriangle className="w-5 h-5 text-red-600" />
            <span>Critical Issues to Fix</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {data.must_fix.map((issue, index) => (
              <div key={index} className="border border-red-200 rounded-lg p-4 bg-red-50">
                <div className="flex items-start justify-between mb-3">
                  <h4 className="font-semibold text-red-800">{issue.issue}</h4>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copyToClipboard(issue.solution, "Solution")}
                    className="ml-2"
                  >
                    <Copy className="w-3 h-3" />
                  </Button>
                </div>
                <p className="text-sm text-red-700 mb-2">{issue.description}</p>
                <div className="bg-red-100 p-3 rounded border-l-4 border-red-400 mb-3">
                  <p className="text-sm font-medium text-red-800">Impact:</p>
                  <p className="text-sm text-red-700">{issue.impact}</p>
                </div>
                <div className="bg-green-50 p-3 rounded border-l-4 border-green-400">
                  <p className="text-sm font-medium text-green-800">Recommended Solution:</p>
                  <p className="text-sm text-green-700">{issue.solution}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Quick Wins */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Lightbulb className="w-5 h-5 text-keplo-accent" />
            <span>Quick Wins</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {data.quick_wins.map((win, index) => (
              <div key={index} className="border border-keplo-accent rounded-lg p-4 bg-keplo-accent">
                <div className="flex items-start justify-between mb-2">
                  <h4 className="font-medium text-surface-base">{win.action}</h4>
                  <div className="flex items-center space-x-2">
                    <Badge variant="outline" className="text-keplo-accent border-keplo-accent">
                      {win.effort}
                    </Badge>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => copyToClipboard(win.action, "Quick Win")}
                    >
                      <Copy className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
                <p className="text-sm text-keplo-accent">{win.reasoning}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Key Highlights */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Star className="w-5 h-5 text-blue-600" />
            <span>Key Highlights</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {data.highlights.map((highlight, index) => (
              <div key={index} className="flex items-start space-x-2">
                <Star className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
                <span className="text-sm text-on-surface-variant">{highlight}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}