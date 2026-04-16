import React, { useState, useEffect, useMemo, useCallback, ErrorBoundary } from 'react';
import { useQuery } from "@tanstack/react-query";
import { useRoute } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  TrendingUp,
  BarChart3,
  Users,
  Star,
  Package,
  DollarSign,
  AlertTriangle,
  Heart,
  MessageSquare,
  Lightbulb,
  ExternalLink,
  ChevronDown,
  ChevronRight,
  Target,
  Award,
  ShoppingCart,
  TrendingDown,
  Eye,
  Calendar,
  CheckCircle,
  XCircle,
  ArrowLeft
} from "lucide-react";
import { Link } from "wouter";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

// Enhanced Product Analysis Interface
interface EnhancedProductData {
  asin: string;
  title: string;
  mainImageUrl: string;
  price: string;
  rating: string;
  description: string;
  keyPoints: string[];
  isOriginalProduct: boolean;
  bsr: Array<{
    node_id: string;
    name: string;
    rank: number;
    level: number;
  }>;
  revenue: {
    low: number;
    high: number;
  };
  reviewAnalysis: {
    totalReviewsAnalyzed: number;
    averageRating: string;
    commonComplaints: Array<{
      complaint: string;
      mention_count: number;
      severity: "Critical" | "Major" | "Minor";
      review_ids: string[];
      example_quote: string;
    }>;
    usagePatterns: Array<{
      usage_type: string;
      mention_count: number;
      user_segment: string;
      review_ids: string[];
      example_quote: string;
    }>;
    purchaseReasons: Array<{
      reason: string;
      mention_count: number;
      review_ids: string[];
      customer_type: string;
      example_quote: string;
    }>;
    desiredFeatures: Array<{
      feature: string;
      mention_count: number;
      priority: "High" | "Medium" | "Low";
      review_ids: string[];
      benefit: string;
    }>;
    summary: {
      top_complaint: string;
      main_usage: string;
      key_purchase_driver: string;
      critical_improvement: string;
    };
  };
  referencedReviews: {
    count: number;
    reviewIds: string[];
    reviews: Array<{
      review_id: string;
      author: string;
      rating: number;
      title: string;
      description: string;
      review_date: string;
      is_verified: boolean;
      helpful_count: number;
      variation_details?: string;
    }>;
  };
}

// Enhanced Product Header Component
function EnhancedProductHeader({ product }: { product: EnhancedProductData }) {
  return (
    <Card className="border-purple-400/30 bg-surface-low dark:bg-black/50 mb-6">
      <CardContent className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {/* Product Image */}
          <div className="md:col-span-1">
            <div className="aspect-square bg-black rounded-lg overflow-hidden border border-surface-bright/50">
              <img
                src={product.mainImageUrl}
                alt={product.title}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  const fallback = e.currentTarget.nextElementSibling as HTMLElement;
                  if (fallback) {
                    fallback.style.display = 'flex';
                  }
                }}
              />
              <div className="w-full h-full hidden items-center justify-center">
                <Package className="w-12 h-12 text-purple-400" />
              </div>
            </div>
          </div>

          {/* Product Info */}
          <div className="md:col-span-3">
            <div className="flex items-start justify-between mb-2">
              <h1 className="text-2xl font-bold text-on-surface flex-1">{product.title}</h1>
              <a
                href={`https://amazon.com/dp/${product.asin}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-white flex items-center space-x-2 px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200 hover:scale-105 ml-4 flex-shrink-0"
                style={{ background: 'var(--keplo-btn-purple)' }}
              >
                <ExternalLink className="w-4 h-4" />
                <span>See on Amazon</span>
              </a>
            </div>

            <div className="flex items-center gap-4 mb-4">
              <span className="text-3xl font-bold text-purple-400">{product.price}</span>
              <div className="flex items-center">
                <Star className="w-5 h-5 text-keplo-accent fill-keplo-accent" />
                <span className="ml-1 text-white">{product.rating}</span>
              </div>
              <Badge className={`${product.isOriginalProduct ? 'bg-green-950/30 text-green-300 border-green-400/50' : 'bg-blue-950/30 text-blue-300 border-blue-400/50'}`}>
                {product.isOriginalProduct ? 'Original Product' : 'Variant/Related'}
              </Badge>
            </div>

            <p className="text-purple-200 text-sm mb-4 leading-relaxed">
              {product.description}
            </p>

            {/* Key Points */}
            <div className="space-y-2">
              {product.keyPoints.slice(0, 3).map((point, index) => (
                <div key={index} className="flex items-start space-x-2">
                  <CheckCircle className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-purple-200">{point}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// BSR and Revenue Component
function BusinessMetrics({ product }: { product: EnhancedProductData }) {
  return (
    <Card className="border-purple-400/30 bg-surface-low dark:bg-black/50 mb-6">
      <CardHeader>
        <CardTitle className="text-purple-400 flex items-center">
          <BarChart3 className="w-5 h-5 mr-2" />
          Business Performance
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* BSR Rankings */}
          <div>
            <h3 className="text-white font-semibold mb-3 flex items-center">
              <Award className="w-4 h-4 mr-2 text-keplo-accent" />
              Best Seller Rank
            </h3>
            <div className="space-y-3">
              {product.bsr.map((rank, index) => (
                <div key={index} className="bg-purple-950/20 border border-purple-400/20 rounded-lg p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-purple-200 text-sm">{rank.name}</span>
                    <Badge className="bg-purple-950/30 text-purple-300 border-purple-400/50">
                      #{rank.rank.toLocaleString()}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Revenue Estimate */}
          <div>
            <h3 className="text-white font-semibold mb-3 flex items-center">
              <DollarSign className="w-4 h-4 mr-2 text-green-400" />
              Revenue Estimate
            </h3>
            <div className="bg-green-950/20 border border-green-400/20 rounded-lg p-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-green-400 mb-2">
                  ${product.revenue.low.toLocaleString()} - ${product.revenue.high.toLocaleString()}
                </div>
                <p className="text-green-200 text-sm">Monthly revenue estimate</p>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Analysis Summary Component
function AnalysisSummary({ reviewAnalysis }: { reviewAnalysis: EnhancedProductData['reviewAnalysis'] }) {
  return (
    <Card className="border-purple-400/30 bg-surface-low dark:bg-black/50 mb-6">
      <CardHeader>
        <CardTitle className="text-purple-400 flex items-center">
          <Eye className="w-5 h-5 mr-2" />
          Analysis Overview
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-purple-950/20 border border-purple-400/20 rounded-lg p-4 text-center">
            <div className="text-2xl font-bold text-purple-400 mb-1">
              {reviewAnalysis.totalReviewsAnalyzed}
            </div>
            <p className="text-purple-200 text-sm">Reviews Analyzed</p>
          </div>
          <div className="bg-keplo-accent/20 border border-keplo-accent/20 rounded-lg p-4 text-center">
            <div className="text-2xl font-bold text-keplo-accent mb-1">
              {reviewAnalysis.averageRating}
            </div>
            <p className="text-keplo-accent text-sm">Average Rating</p>
          </div>
          <div className="bg-red-950/20 border border-red-400/20 rounded-lg p-4 text-center">
            <div className="text-2xl font-bold text-red-400 mb-1">
              {reviewAnalysis.commonComplaints.length}
            </div>
            <p className="text-red-200 text-sm">Key Issues</p>
          </div>
          <div className="bg-green-950/20 border border-green-400/20 rounded-lg p-4 text-center">
            <div className="text-2xl font-bold text-green-400 mb-1">
              {reviewAnalysis.purchaseReasons.length}
            </div>
            <p className="text-green-200 text-sm">Purchase Drivers</p>
          </div>
        </div>

        {/* Key Insights */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-purple-950/20 border border-purple-400/20 rounded-lg p-4">
            <h4 className="text-purple-400 font-semibold mb-2 flex items-center">
              <AlertTriangle className="w-4 h-4 mr-2" />
              Top Complaint
            </h4>
            <p className="text-white text-sm">{reviewAnalysis.summary.top_complaint}</p>
          </div>
          <div className="bg-blue-950/20 border border-blue-400/20 rounded-lg p-4">
            <h4 className="text-blue-400 font-semibold mb-2 flex items-center">
              <Users className="w-4 h-4 mr-2" />
              Main Usage
            </h4>
            <p className="text-white text-sm">{reviewAnalysis.summary.main_usage}</p>
          </div>
          <div className="bg-green-950/20 border border-green-400/20 rounded-lg p-4">
            <h4 className="text-green-400 font-semibold mb-2 flex items-center">
              <Heart className="w-4 h-4 mr-2" />
              Purchase Driver
            </h4>
            <p className="text-white text-sm">{reviewAnalysis.summary.key_purchase_driver}</p>
          </div>
          <div className="bg-keplo-accent/20 border border-keplo-accent/20 rounded-lg p-4">
            <h4 className="text-keplo-accent font-semibold mb-2 flex items-center">
              <Lightbulb className="w-4 h-4 mr-2" />
              Critical Improvement
            </h4>
            <p className="text-white text-sm">{reviewAnalysis.summary.critical_improvement}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Enhanced Complaints Component
function EnhancedComplaintsGrid({ complaints }: { complaints: EnhancedProductData['reviewAnalysis']['commonComplaints'] }) {
  if (!complaints || complaints.length === 0) {
    return (
      <div className="text-center py-8">
        <AlertTriangle className="w-12 h-12 mx-auto mb-4 text-purple-400" />
        <p className="text-purple-300">No complaints data available</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      {complaints.map((complaint, index) => (
        <div key={index} className="bg-purple-950/20 border border-purple-400/20 rounded-lg p-5">
          <div className="flex items-start justify-between mb-4">
            <h3 className="text-white font-bold text-lg flex-1 mr-4">{complaint.complaint}</h3>
            <Badge
              className={`flex-shrink-0 text-sm px-3 py-1 ${
                complaint.severity === 'Critical'
                  ? 'border-red-400/50 text-red-300 bg-red-950/30'
                  : complaint.severity === 'Major'
                  ? 'border-orange-400/50 text-orange-300 bg-orange-950/30'
                  : 'border-keplo-accent/50 text-keplo-accent bg-keplo-accent/30'
              }`}
            >
              {complaint.severity}
            </Badge>
          </div>

          <div className="flex items-center space-x-2 mb-4">
            <MessageSquare className="w-4 h-4 text-purple-400" />
            <span className="text-purple-300 text-sm font-medium">
              {complaint.mention_count} mentions
            </span>
          </div>

          <blockquote className="text-sm italic text-purple-200 border-l-2 border-purple-400/30 pl-4 mb-4">
            "{complaint.example_quote}"
          </blockquote>

          <CollapsibleReviewIds reviewIds={complaint.review_ids} />
        </div>
      ))}
    </div>
  );
}

// Enhanced Usage Patterns Component
function EnhancedUsagePatternsGrid({ patterns }: { patterns: EnhancedProductData['reviewAnalysis']['usagePatterns'] }) {
  if (!patterns || patterns.length === 0) {
    return (
      <div className="text-center py-8">
        <Users className="w-12 h-12 mx-auto mb-4 text-blue-400" />
        <p className="text-purple-300">No usage patterns data available</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {patterns.map((pattern, index) => (
        <div key={index} className="bg-blue-950/20 border border-blue-400/20 rounded-lg p-5 hover:bg-blue-950/30 transition-colors">
          <div className="flex items-start mb-3">
            <Users className="w-5 h-5 mr-3 mt-1 text-blue-400 flex-shrink-0" />
            <div className="flex-1">
              <h3 className="text-on-surface text-lg font-bold leading-tight mb-2">
                {pattern.usage_type}
              </h3>
              <div className="flex items-center space-x-4 mb-2">
                <div className="flex items-center space-x-2">
                  <MessageSquare className="w-4 h-4 text-blue-400" />
                  <span className="text-blue-300 text-sm font-medium">
                    {pattern.mention_count} mentions
                  </span>
                </div>
                <Badge className="bg-blue-950/30 text-blue-300 border-blue-400/50 text-xs px-2 py-1">
                  {pattern.user_segment}
                </Badge>
              </div>
              <blockquote className="text-sm italic text-blue-200 border-l-2 border-blue-400/30 pl-3 mt-3">
                "{pattern.example_quote}"
              </blockquote>
              <CollapsibleReviewIds reviewIds={pattern.review_ids} variant="blue" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// Enhanced Purchase Reasons Component
function EnhancedPurchaseReasonsGrid({ reasons }: { reasons: EnhancedProductData['reviewAnalysis']['purchaseReasons'] }) {
  if (!reasons || reasons.length === 0) {
    return (
      <div className="text-center py-8">
        <Heart className="w-12 h-12 mx-auto mb-4 text-green-400" />
        <p className="text-purple-300">No purchase reasons data available</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {reasons.map((reason, index) => (
        <div key={index} className="bg-green-950/20 border border-green-400/20 rounded-lg p-5 hover:bg-green-950/30 transition-colors">
          <div className="flex items-start mb-3">
            <Heart className="w-5 h-5 mr-3 mt-1 text-green-400 flex-shrink-0" />
            <div className="flex-1">
              <h3 className="text-on-surface text-lg font-bold leading-tight mb-2">
                {reason.reason}
              </h3>
              <div className="flex items-center space-x-4 mb-2">
                <div className="flex items-center space-x-2">
                  <MessageSquare className="w-4 h-4 text-green-400" />
                  <span className="text-green-300 text-sm font-medium">
                    {reason.mention_count} mentions
                  </span>
                </div>
                <Badge className="bg-green-950/30 text-green-300 border-green-400/50 text-xs px-2 py-1">
                  {reason.customer_type}
                </Badge>
              </div>
              <blockquote className="text-sm italic text-green-200 border-l-2 border-green-400/30 pl-3 mt-3">
                "{reason.example_quote}"
              </blockquote>
              <CollapsibleReviewIds reviewIds={reason.review_ids} variant="green" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// Enhanced Desired Features Component
function EnhancedDesiredFeaturesGrid({ features }: { features: EnhancedProductData['reviewAnalysis']['desiredFeatures'] }) {
  if (!features || features.length === 0) {
    return (
      <div className="text-center py-8">
        <Lightbulb className="w-12 h-12 mx-auto mb-4 text-keplo-accent" />
        <p className="text-purple-300">No desired features data available</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {features.map((feature, index) => (
        <div key={index} className="bg-keplo-accent/20 border border-keplo-accent/20 rounded-lg p-5 hover:bg-keplo-accent/30 transition-colors">
          <div className="flex items-start mb-3">
            <Lightbulb className="w-5 h-5 mr-3 mt-1 text-keplo-accent flex-shrink-0" />
            <div className="flex-1">
              <h3 className="text-on-surface text-lg font-bold leading-tight mb-2">
                {feature.feature}
              </h3>
              <div className="flex items-center space-x-4 mb-2">
                <div className="flex items-center space-x-2">
                  <MessageSquare className="w-4 h-4 text-keplo-accent" />
                  <span className="text-keplo-accent text-sm font-medium">
                    {feature.mention_count} mentions
                  </span>
                </div>
                <Badge className="bg-keplo-accent/30 text-keplo-accent border-keplo-accent/50 text-xs px-2 py-1">
                  {feature.priority}
                </Badge>
              </div>
              <p className="text-keplo-accent text-sm mb-3">
                <span className="font-medium">Benefit:</span> {feature.benefit}
              </p>
              <CollapsibleReviewIds reviewIds={feature.review_ids} variant="purple" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// Collapsible Review IDs Component
function CollapsibleReviewIds({
  reviewIds,
  variant = "purple"
}: {
  reviewIds: string[];
  variant?: "purple" | "blue" | "green";
}) {
  const [isOpen, setIsOpen] = useState(false);

  const variantStyles = {
    purple: "text-purple-400 border-purple-400/20",
    blue: "text-blue-400 border-blue-400/20",
    green: "text-green-400 border-green-400/20"
  };

  if (!reviewIds || reviewIds.length === 0) return null;

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen} className="mt-3">
      <CollapsibleTrigger asChild>
        <Button
          variant="ghost"
          className={`h-8 p-2 text-xs ${variantStyles[variant]} hover:bg-${variant}-950/20`}
        >
          {isOpen ? <ChevronDown className="w-3 h-3 mr-1" /> : <ChevronRight className="w-3 h-3 mr-1" />}
          {reviewIds.length} Review IDs
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="mt-2">
        <div className="grid grid-cols-3 gap-1 text-xs">
          {reviewIds.map((id, index) => (
            <span key={index} className={`${variantStyles[variant]} truncate`}>
              {id}
            </span>
          ))}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}

// Customer Feedback Tabs Component
function EnhancedCustomerFeedbackTabs({ reviewAnalysis }: { reviewAnalysis: EnhancedProductData['reviewAnalysis'] }) {
  return (
    <Card className="border-purple-400/30 bg-surface-low dark:bg-black/50 mb-6">
      <CardHeader>
        <CardTitle className="text-purple-400 flex items-center">
          <MessageSquare className="w-5 h-5 mr-2" />
          Customer Feedback Analysis
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="complaints" className="w-full">
          <TabsList className="grid w-full grid-cols-4 bg-purple-950/20">
            <TabsTrigger value="complaints" className="flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4" />
              <span>Complaints ({reviewAnalysis.commonComplaints.length})</span>
            </TabsTrigger>
            <TabsTrigger value="usage" className="flex items-center space-x-2">
              <Users className="w-4 h-4" />
              <span>Usage ({reviewAnalysis.usagePatterns.length})</span>
            </TabsTrigger>
            <TabsTrigger value="purchase" className="flex items-center space-x-2">
              <Heart className="w-4 h-4" />
              <span>Purchase ({reviewAnalysis.purchaseReasons.length})</span>
            </TabsTrigger>
            <TabsTrigger value="features" className="flex items-center space-x-2">
              <Lightbulb className="w-4 h-4" />
              <span>Features ({reviewAnalysis.desiredFeatures.length})</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="complaints" className="mt-6">
            <EnhancedComplaintsGrid complaints={reviewAnalysis.commonComplaints} />
          </TabsContent>

          <TabsContent value="usage" className="mt-6">
            <EnhancedUsagePatternsGrid patterns={reviewAnalysis.usagePatterns} />
          </TabsContent>

          <TabsContent value="purchase" className="mt-6">
            <EnhancedPurchaseReasonsGrid reasons={reviewAnalysis.purchaseReasons} />
          </TabsContent>

          <TabsContent value="features" className="mt-6">
            <EnhancedDesiredFeaturesGrid features={reviewAnalysis.desiredFeatures} />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

// Main Enhanced Product Analysis Page
export function EnhancedProductAnalysisPage() {
  const [match, params] = useRoute("/enhanced-analysis/:asin");
  const asinFromUrl = params?.asin;

  // Mock data using the provided JSON structure
  const mockProductData: EnhancedProductData = {
    "asin": "B0062CW1BG",
    "title": "Nordic Naturals Prenatal DHA, Unflavored - 180 Soft Gels - 830 mg Omega-3 + 400 IU Vitamin D3 - Supports Brain Development in Babies During Pregnancy & Lactation - Non-GMO - 90 Servings",
    "mainImageUrl": "https://m.media-amazon.com/images/I/41VGtOx3AoL.jpg",
    "price": "$7.99",
    "rating": "4.5",
    "description": "As the official omega-3 of the American Pregnancy Association, Prenatal DHA is the ideal supplement before and during pregnancy. With 480 mg DHA per serving, Prenatal DHA generously fulfills the international expert- recommended daily intake for DHA, providing safe and effective omega-3 nutrition to moms and babies alike.",
    "keyPoints": [
      "AWARD-WINNING PRENATAL DHA - Nordic Naturals Prenatal DHA won the Top-Notch Award from Taste for Life, and is the Official Omega-3 of the American Pregnancy Association.",
      "WHY OMEGA-3s - Research shows that healthy DHA levels in mothers during pregnancy & lactation support optimal brain & visual development in babies.",
      "BETTER ABSORPTION, BETTER TASTE, NO FISHY BURPS - All of our omega-3 fish oil concentrates are in the triglyceride molecular form for optimal absorption."
    ],
    "isOriginalProduct": false,
    "bsr": [
      {
        "node_id": "3773481",
        "name": "DHA Nutritional Supplements",
        "rank": 4,
        "level": -1
      },
      {
        "node_id": "120225718011",
        "name": "Sales & Deals",
        "rank": 1004,
        "level": -1
      },
      {
        "node_id": "-1",
        "name": "Health & Household",
        "rank": 3347,
        "level": 1
      }
    ],
    "revenue": {
      "low": 4370,
      "high": 4830
    },
    "reviewAnalysis": {
      "totalReviewsAnalyzed": 90,
      "averageRating": "3.48",
      "commonComplaints": [
        {
          "complaint": "Pills melted/stuck together in bottle",
          "mention_count": 24,
          "severity": "Critical",
          "review_ids": [
            "R13X4DY4TGG4LT", "R2VAA6CR6LFNO6", "RXGRL8H1OHTVI", "R2UQRV8KLIIEOC"
          ],
          "example_quote": "completely stuck together...for $30, I shouldn't"
        },
        {
          "complaint": "Strong fishy/rancid smell",
          "mention_count": 8,
          "severity": "Major",
          "review_ids": [
            "R3419L2TB72JYE", "R1RP5PHH8YDZGT", "RNMCNKD2VQ77C", "R2WUO2Y84ZAR3"
          ],
          "example_quote": "absolutely rancid...fingers smell awful"
        },
        {
          "complaint": "Cannot return/replace product",
          "mention_count": 6,
          "severity": "Major",
          "review_ids": [
            "R32RANTIQ61FY3", "RSG28HZ46C33W", "R1TBU6ZTI1SI14", "RTDD1KYNBIW0P"
          ],
          "example_quote": "no return allowed"
        }
      ],
      "usagePatterns": [
        {
          "usage_type": "Daily prenatal supplement during pregnancy",
          "mention_count": 28,
          "user_segment": "Pregnant women",
          "review_ids": [
            "R2G3H681PIWSDF", "R1XLAJ3FLP3N7C", "RXFRU71BT0MID", "R10TXJX1X2QGQR"
          ],
          "example_quote": "Perfect and no aftertaste!"
        },
        {
          "usage_type": "Continued use postpartum while breastfeeding",
          "mention_count": 7,
          "user_segment": "Breastfeeding mothers",
          "review_ids": [
            "R1EBN59UVMX8IT", "R9EENR5XI19M", "R3Q98J1L44QQP5", "R1PBPQY5F21KPN"
          ],
          "example_quote": "used during multiple pregnancies and while breastfeeding"
        }
      ],
      "purchaseReasons": [
        {
          "reason": "No fishy taste or aftertaste",
          "mention_count": 23,
          "review_ids": [
            "R2HSQTJT0HKERI", "R3UHIC5BQM0LX", "RXGRL8H1OHTVI", "R3TT7MOI6P7LN0"
          ],
          "customer_type": "repeat",
          "example_quote": "No fishy taste or aftertaste"
        },
        {
          "reason": "High quality and third-party tested",
          "mention_count": 10,
          "review_ids": [
            "R2HSQTJT0HKERI", "RXFRU71BT0MID", "R3UHIC5BQM0LX", "R3TT7MOI6P7LN0"
          ],
          "customer_type": "new",
          "example_quote": "Third-party tested for harmfulness"
        }
      ],
      "desiredFeatures": [
        {
          "feature": "Pills that don't stick together",
          "mention_count": 23,
          "priority": "High",
          "review_ids": [
            "R13X4DY4TGG4LT", "R2VAA6CR6LFNO6", "R3UHIC5BQM0LX", "RXGRL8H1OHTVI"
          ],
          "benefit": "Allows easy access to individual pills without breaking them or getting oil on hands"
        },
        {
          "feature": "No fishy taste or aftertaste",
          "mention_count": 18,
          "priority": "High",
          "review_ids": [
            "R2HSQTJT0HKERI", "R2G3H681PIWSDF", "R3NB5CG8EBJVIK", "R3Q98J1L44QQP5"
          ],
          "benefit": "Makes taking supplements easier during pregnancy when nausea is common"
        }
      ],
      "summary": {
        "top_complaint": "Pills melted/stuck together in bottle",
        "main_usage": "Daily prenatal supplement during pregnancy",
        "key_purchase_driver": "No fishy taste or aftertaste",
        "critical_improvement": "Pills that don't stick together"
      }
    },
    "referencedReviews": {
      "count": 76,
      "reviewIds": [],
      "reviews": []
    }
  };

  // Fetch analysis data - replace with actual API endpoint
  const { data: analysisData, isLoading } = useQuery({
    queryKey: ["/api/enhanced-product-analysis", asinFromUrl],
    enabled: !!asinFromUrl,
    refetchInterval: false
  });

  const productData = (analysisData as EnhancedProductData) || mockProductData;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-black p-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-12">
            <div className="animate-spin w-8 h-8 border-2 border-purple-400 border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-purple-300">Loading enhanced analysis...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary
      fallback={
        <div className="min-h-screen bg-surface-base via-purple-900 to-black flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-xl font-semibold text-on-surface mb-2">Something went wrong</h2>
            <p className="text-purple-300 mb-4">There was an error loading the analysis. Please try refreshing the page.</p>
            <button
              onClick={() => window.location.reload()}
              className="bg-purple-600 text-white px-4 py-2 rounded hover:bg-purple-700"
            >
              Refresh Page
            </button>
          </div>
        </div>
      }
    >
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-black p-6">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <Link href="/">
              <Button variant="ghost" size="sm" className="text-on-surface-variant hover:text-on-surface mb-4">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Dashboard
              </Button>
            </Link>
            <h1 className="text-3xl font-bold text-on-surface mb-2">Enhanced Product Analysis</h1>
            <p className="text-purple-300">Comprehensive review analysis with business insights</p>
          </div>

          {/* Product Analysis Content */}
          <div className="space-y-6">
            <EnhancedProductHeader product={productData} />
            <BusinessMetrics product={productData} />
            <AnalysisSummary reviewAnalysis={productData.reviewAnalysis} />
            <EnhancedCustomerFeedbackTabs reviewAnalysis={productData.reviewAnalysis} />
          </div>
        </div>
      </div>
    </ErrorBoundary>
  );
}