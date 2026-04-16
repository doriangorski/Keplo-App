import React from "react";
import { RawReviewsDashboard } from "./raw-reviews-dashboard";

export interface RawReviewsSectionProps {
  data: any;
}

export function RawReviewsSection({ data }: RawReviewsSectionProps) {
  return <RawReviewsDashboard data={data} />;
}