import { BarChart3 } from "lucide-react";
import ComprehensiveReviewAnalysisEnhanced from "./comprehensive-review-analysis-enhanced";

interface N8NReviewAnalysisSectionProps {
  data: any;
}

export function N8NReviewAnalysisSection({ data }: N8NReviewAnalysisSectionProps) {
  // Handle both array format (legacy) and object format (comprehensive analysis)
  let analysis;
  if (Array.isArray(data) && data.length > 0) {
    analysis = data[0]; // Legacy array format
  } else if (data && typeof data === 'object') {
    analysis = data; // New comprehensive analysis object format
  } else {
    return (
      <div className="keplo-card">
        <div className="p-6 text-center">
          <BarChart3 className="w-8 h-8 text-on-surface-variant mx-auto mb-3" />
          <h3 className="text-keplo-heading-md mb-2">No Review Analysis Data</h3>
          <p className="text-keplo-body">Review analysis data is not available for this product.</p>
        </div>
      </div>
    );
  }

  // Use the enhanced comprehensive component to display the analysis
  return <ComprehensiveReviewAnalysisEnhanced analysis={analysis} />;
}