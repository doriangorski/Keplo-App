import React from "react";
import { ReviewAnalysisDashboard } from "./review-analysis-dashboard";

export interface ReviewAnalysisSectionProps {
  data: any;
  rawReviews?: any[];
}

export function ReviewAnalysisSection({ data, rawReviews = [] }: ReviewAnalysisSectionProps) {
  return <ReviewAnalysisDashboard data={data} rawReviews={rawReviews} />;
}