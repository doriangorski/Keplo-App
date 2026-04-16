import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Star, BarChart3 } from "lucide-react";
import { ReviewMetrics, ProcessedData } from "@/hooks/useReviewData";

interface DashboardOverviewProps {
  metrics: ReviewMetrics;
  processedData: ProcessedData;
}

export function DashboardOverview({ metrics, processedData }: DashboardOverviewProps) {
  if (!metrics || !processedData) return null;

  const renderStars = (rating: number) => {
    const safeRating = rating || 0;
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`w-4 h-4 ${
              star <= Math.floor(safeRating) ? 'text-orange-400 fill-current' : 'text-on-surface'
            }`}
          />
        ))}
        <span className="ml-2 text-sm font-medium">{safeRating.toFixed(1)}</span>
      </div>
    );
  };

  return (
    <div className="hidden">
      {/* Review Overview - Hidden per user request */}
    </div>
  );
}