import React, { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { apiRequest } from "@/lib/queryClient";
import { 
  parseProductAnalysis, 
  formatComplaintsData, 
  type ComplaintItem, 
  type ParsedProductAnalysis 
} from "@/utils/productAnalysisParser";
import { 
  TrendingUp, 
  TrendingDown, 
  BarChart3, 
  PieChart, 
  Users, 
  Star, 
  Package, 
  DollarSign,
  Eye,
  Search,
  Filter,
  Download,
  Plus,
  ArrowLeft,
  Target,
  Zap,
  ThumbsUp,
  ThumbsDown,
  AlertTriangle,
  Heart,
  MessageSquare,
  Lightbulb,
  TrendingUpIcon,
  FileText,
  Grid3x3,
  Grid3X3,
  ExternalLink,
  Award,
  Check,
  CheckCircle,
  X,
  Bot,
  Send,
  Image,
  Share2
} from "lucide-react";
import { Link } from "wouter";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

// Import the demographic images
import customerProfileImage from '@assets/1_1754648264474.png';
import usageScenarioImage from '@assets/OpenAI Playground 2025-08-08 at 12.26.07 (0)_1754649012841.png';
import seasonalContextImage from '@assets/3_1754648264474.png';
import mealPrepGarlicImage from '@assets/OpenAI Playground 2025-08-08 at 12.26.07 (0)_1754648851791.png';

// Import Apple-style product renders for AI Chat mockup
import steelCoreImage from '@assets/OpenAI Playground 2025-08-06 at 12.51.49 (2)_1754649614837.png';
import sixClovesImage from '@assets/OpenAI Playground 2025-08-06 at 12.52.23 (3)_1754649614838.png';
import quarterTurnImage from '@assets/OpenAI Playground 2025-08-06 at 12.52.04 (1)_1754649614838.png';
import packagingImage from '@assets/OpenAI Playground 2025-08-06 at 12.39.35 (4)_1754649614838.png';
import whiteHeroImage from '@assets/OpenAI Playground 2025-08-06 at 12.29.00 (4)_1754649614838.png';
import blackHeroImage from '@assets/OpenAI Playground 2025-08-06 at 12.33.04 (1)_1754649614838.png';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ChevronDown, ChevronRight, ChevronLeft } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast, errorToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import FeatureMatrixSection from "@/components/analysis/FeatureMatrixSection";
import { Navigation } from "@/components/layout/navigation";
import { PDBriefSection } from "@/components/analysis/pd-brief";
import { ProductAnalysisShareButton } from "@/components/ui/product-analysis-share-button";

// Removed mock data - now using real data from API

// Review ID button component for interactive review lookup
function ReviewIdButton({ reviewId, review, variant = "default" }: { reviewId: string; review?: any; variant?: string }) {
  const [showReview, setShowReview] = useState(false);
  
  const variantStyles = {
    default: "bg-purple-950/30 text-purple-300 border-purple-400/50 hover:bg-purple-900/40",
    blue: "bg-purple-950/30 text-purple-300 border-purple-400/50 hover:bg-purple-900/40",
    green: "bg-purple-950/30 text-purple-300 border-purple-400/50 hover:bg-purple-900/40",
    yellow: "bg-purple-950/30 text-purple-300 border-purple-400/50 hover:bg-purple-900/40"
  };
  
  return (
    <Dialog open={showReview} onOpenChange={setShowReview}>
      <DialogTrigger asChild>
        <button 
          className={`inline-flex items-center text-xs px-2 py-1 rounded border transition-colors ${variantStyles[variant]} cursor-pointer`}
        >
          <Eye className="w-3 h-3 mr-1" />
          {reviewId}
        </button>
      </DialogTrigger>
      <DialogContent className="bg-card border-border max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-purple-100">Review Details</DialogTitle>
        </DialogHeader>
        {review ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-purple-200">
                <span className="font-medium">Author:</span> {review.author}
              </p>
              <div className="flex items-center">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`w-4 h-4 ${
                      i < review.rating ? 'text-keplo-accent fill-current' : 'text-purple-600'
                    }`}
                  />
                ))}
                <span className="ml-2 text-purple-200">{review.rating}/5</span>
              </div>
            </div>
            <div>
              <h4 className="text-purple-100 font-medium mb-2">{review.title}</h4>
              <p className="text-purple-200 leading-relaxed">{review.description}</p>
            </div>
            <p className="text-purple-300 text-sm">
              <span className="font-medium">Date:</span> {review.review_date}
            </p>
          </div>
        ) : (
          <p className="text-purple-300">Review data not available for {reviewId}</p>
        )}
      </DialogContent>
    </Dialog>
  );
}

// Demographics Image Generator Component - Simplified Mockup
function DemographicsImageGenerator({ 
  type, 
  title, 
  description, 
  prompt 
}: { 
  type: string; 
  title: string; 
  description: string; 
  prompt: string; 
}) {
  // Check if we're in a shared view
  const isSharedView = (window as any).__isSharedView || false;

  // Static images for all views - using the imported cooking-themed images
  const staticImages = {
    'customer-profile': customerProfileImage,  // Couple cooking with garlic press
    'usage-scenario': usageScenarioImage,     // Couple preparing salad  
    'seasonal-context': seasonalContextImage    // Family holiday cooking
  };

  // Always use static image
  const displayImage = staticImages[type as keyof typeof staticImages] || staticImages['customer-profile'];

  return (
    <div className="bg-surface-high dark:bg-black/20 rounded-lg p-4 border border-purple-400/30 hover:border-purple-400/50 transition-colors">
      <h4 className="text-on-surface font-medium mb-2">{title}</h4>
      <p className="text-purple-200 text-sm mb-4">{description}</p>
      
      {/* Always show the static image */}
      <div className="mb-4">
        <div className="w-full aspect-square bg-purple-950/30 rounded-lg border border-purple-400/20 overflow-hidden">
          <img 
            src={displayImage} 
            alt={`${title} - Garlic Press Usage`}
            className="w-full h-full object-cover"
          />
        </div>
      </div>
      
      <div className="flex gap-2">
        {!isSharedView ? (
          <Button
            disabled={true}
            className="flex-1 bg-purple-600/50 cursor-not-allowed opacity-50 text-white"
            size="sm"
            title="Image generation is disabled in demo mode"
          >
            <div className="flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Generate Image (Demo)
            </div>
          </Button>
        ) : (
          <div className="text-center text-purple-400 text-sm w-full">
            Customer demographic visualization
          </div>
        )}
      </div>
    </div>
  );
}

// Complaints grid component
function ComplaintsGrid({ complaints }: { complaints: any[] }) {
  if (!complaints || complaints.length === 0) {
    return (
      <div className="text-center py-8">
        <AlertTriangle className="w-12 h-12 mx-auto mb-4 text-red-400" />
        <p className="text-purple-300">No complaints data available</p>
      </div>
    );
  }

  const getSeverityColor = (severity: string) => {
    switch (severity?.toLowerCase()) {
      case 'critical': return 'text-red-400 border-red-400/50 bg-red-950/30';
      case 'major': return 'text-orange-400 border-orange-400/50 bg-orange-950/30';
      case 'minor': return 'text-keplo-accent border-keplo-accent/50 bg-keplo-accent/30';
      default: return 'text-on-surface-variant/50 bg-surface-lowest/30';
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {complaints.map((complaint, index) => (
        <div key={index} className="bg-red-950/20 border border-red-400/20 rounded-lg p-5 hover:bg-red-950/30 transition-colors">
          <div className="flex items-start mb-3">
            <AlertTriangle className="w-5 h-5 mr-3 mt-1 text-red-400 flex-shrink-0" />
            <div className="flex-1">
              <h3 className="text-on-surface text-lg font-bold leading-tight mb-2">
                {complaint.complaint || complaint}
              </h3>
              <div className="flex items-center space-x-4 mb-2">
                {(complaint.mention_count || complaint.review_ids) && (
                  <div className="flex items-center space-x-2">
                    <MessageSquare className="w-4 h-4 text-red-400" />
                    <span className="text-red-300 text-sm font-medium">
                      {complaint.review_ids ? [...new Set(complaint.review_ids)].length : complaint.mention_count} mentions
                    </span>
                  </div>
                )}
                {complaint.severity && (
                  <Badge className={`${getSeverityColor(complaint.severity)} text-xs px-2 py-1`}>
                    {complaint.severity}
                  </Badge>
                )}
              </div>
              {complaint.example_quote && (
                <blockquote className="text-sm italic text-red-200 border-l-2 border-red-400/30 pl-3 mt-3">
                  "{complaint.example_quote}"
                </blockquote>
              )}
              {complaint.review_ids && (
                <ReviewCarousel 
                  reviewIds={complaint.review_ids} 
                  variant="red"
                  analysisData={analysis}
                />
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// Component for Usage Patterns
function UsagePatternsGrid({ patterns }: { patterns: any[] }) {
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
                {pattern.usage_type || pattern}
              </h3>
              {(pattern.mention_count || pattern.review_ids) && (
                <div className="flex items-center space-x-2 mb-2">
                  <MessageSquare className="w-4 h-4 text-blue-400" />
                  <span className="text-blue-300 text-sm font-medium">
                    {pattern.review_ids ? [...new Set(pattern.review_ids)].length : pattern.mention_count} mentions
                  </span>
                </div>
              )}
              {pattern.user_segment && (
                <p className="text-blue-200 text-sm mb-2">
                  <span className="font-medium">Segment:</span> {pattern.user_segment}
                </p>
              )}
              {pattern.example_quote && (
                <blockquote className="text-sm italic text-blue-200 border-l-2 border-blue-400/30 pl-3 mt-3">
                  "{pattern.example_quote}"
                </blockquote>
              )}
              {pattern.review_ids && (
                <ReviewCarousel 
                  reviewIds={pattern.review_ids} 
                  variant="blue"
                  analysisData={analysis}
                />
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// Component for Purchase Reasons
function PurchaseReasonsGrid({ reasons }: { reasons: any[] }) {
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
                {reason.reason || reason}
              </h3>
              <div className="flex items-center space-x-4 mb-2">
                {(reason.mention_count || reason.review_ids) && (
                  <div className="flex items-center space-x-2">
                    <MessageSquare className="w-4 h-4 text-green-400" />
                    <span className="text-green-300 text-sm font-medium">
                      {reason.review_ids ? [...new Set(reason.review_ids)].length : reason.mention_count} mentions
                    </span>
                  </div>
                )}
                {reason.customer_type && (
                  <Badge className="bg-green-950/30 text-green-300 border-green-400/50 text-xs px-2 py-1">
                    {reason.customer_type}
                  </Badge>
                )}
              </div>
              {reason.example_quote && (
                <blockquote className="text-sm italic text-green-200 border-l-2 border-green-400/30 pl-3 mt-3">
                  "{reason.example_quote}"
                </blockquote>
              )}
              {reason.review_ids && (
                <ReviewCarousel 
                  reviewIds={reason.review_ids} 
                  variant="green"
                  analysisData={analysis}
                />
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// Component for Desired Features
function DesiredFeaturesGrid({ features }: { features: any[] }) {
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
                {feature.feature || feature}
              </h3>
              <div className="flex items-center space-x-4 mb-2">
                {(feature.mention_count || feature.review_ids) && (
                  <div className="flex items-center space-x-2">
                    <MessageSquare className="w-4 h-4 text-keplo-accent" />
                    <span className="text-keplo-accent text-sm font-medium">
                      {feature.review_ids ? [...new Set(feature.review_ids)].length : feature.mention_count} mentions
                    </span>
                  </div>
                )}
                {feature.priority && (
                  <Badge className="bg-keplo-accent/30 text-keplo-accent border-keplo-accent/50 text-xs px-2 py-1">
                    {feature.priority}
                  </Badge>
                )}
              </div>
              {feature.benefit && (
                <p className="text-keplo-accent text-sm mb-3">
                  <span className="font-medium">Benefit:</span> {feature.benefit}
                </p>
              )}
              {feature.review_ids && (
                <ReviewCarousel 
                  reviewIds={feature.review_ids} 
                  variant="yellow"
                  analysisData={analysis}
                />
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// Sample analysis data for the garlic press

function ProductAnalysisPage() {
  const [match, params] = useRoute("/product-analysis/:asin");
  // Check if this is a shared view (via global flag or shared ASIN)
  const isSharedView = !!(window as any).__isSharedView;
  const sharedAsin = (window as any).__sharedViewAsin;
  const [activeASIN, setActiveASIN] = useState<string>(sharedAsin || params?.asin || "B0DG3SL8ZN");
  const [activeTab, setActiveTab] = useState("overview");
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("rating");
  const [filterBySeverity, setFilterBySeverity] = useState("all");
  const [activeMainTab, setActiveMainTab] = useState("competitive-analysis");
  const [showFeatureRequestModal, setShowFeatureRequestModal] = useState(false);

  // Fetch analysis data - replace with actual API endpoint
  const { data: analysisData, isLoading } = useQuery({
    queryKey: ["/api/product-analysis", activeASIN],
    enabled: !!activeASIN,
    refetchInterval: false
  });

  // Fetch real analyses data
  const { data: analysesResponse } = useQuery({
    queryKey: ["/api/analyses"],
    refetchInterval: false
  });
  
  // Extract analyses array from paginated response (backwards compatible with old format)
  const analyses = Array.isArray(analysesResponse) ? analysesResponse : (analysesResponse as any)?.analyses || [];

  // Find current analysis by ASIN
  const currentAnalysis = analyses?.find((analysis: any) => analysis.asin === activeASIN);

  // Hardcoded garlic press product data - Product 1
  const garlicPressData1 = {
    id: 'B07N7KFHVH-garlic-press',
    asin: 'B07N7KFHVH',
    title: 'Zulay Kitchen Premium Garlic Press Set - Rust Proof & Dishwasher Safe Professional Garlic Mincer Tool',
    mainImageUrl: 'https://m.media-amazon.com/images/I/41HDgv9KNTL.jpg',
    price: '$8.99',
    rating: 4.5,
    totalReviews: 100,
    bsr: '#1 in Garlic Presses',
    revenue: '$2,016 - $2,240',
    reviewsAnalyzed: 100,
    marketPosition: '#1 Best Seller',
    keyStrength: 'High quality, sturdy construction that feels solid and well-made',
    mainWeakness: 'Product breaks/deforms after few months of use',
    reviewAnalysis: {
      totalReviewsAnalyzed: 100,
      averageRating: "3.67",
      commonComplaints: [
        {
          complaint: "Product breaks/deforms after few months of use",
          mention_count: 18,
          severity: "Critical",
          review_ids: [
            "R3AA8O5GDC6DRH", "R2N3F6BLLU55B4", "R3MILQJP3VB8BH", "RYS0Z60GUTAEW",
            "R3R9ICTUBLJX3V", "R3EHI177J9HAXH", "R2YQQJSOGSNA38", "R3T3XB99S40GMV",
            "R2JHENN83Y3RRZ", "R1CI0U75CHJZQO", "R1CQWD8SNUC3FC", "RIWI8FN81ME13",
            "R2TUMVS1HSB39G", "R252YO6A0PI7Q3", "R2NCG0WQPP31UV", "R29S9ZN3BB8A3B",
            "R3H7HFAYJXLKTE", "R13HPEV8D43NO1"
          ],
          example_quote: "It did not last very long"
        },
        {
          complaint: "Handle parts/inserts fall off",
          mention_count: 8,
          severity: "Major",
          review_ids: [
            "R3AA8O5GDC6DRH", "R22UWVBYRNM82N", "R3EHI177J9HAXH", "R3QRMOF6GH3Y3S",
            "RV77SBMDF3PHP", "R2L4B4J1Z2UW", "RSAGE6JIE25EU", "R3AX4JMJ2NCN4T"
          ],
          example_quote: "The plastic from the handles fell off too"
        },
        {
          complaint: "Hard to clean",
          mention_count: 7,
          severity: "Minor",
          review_ids: [
            "R3AA8O5GDC6DRH", "R1TPTJPG4VVJZK", "R20A2FOS1N7TGS", "R1KB6RLAJSMPD1",
            "R9BDDYGC08TE2", "R24DTNDUAA384B", "R15A537UGJ6RAI"
          ],
          example_quote: "Also it's very hard to clean and not convenient"
        },
        {
          complaint: "Bowl/cup deforms into oval shape",
          mention_count: 6,
          severity: "Critical",
          review_ids: [
            "R2YQQJSOGSNA38", "R1CI0U75CHJZQO", "R2DR6IGDVAZ2N7",
            "RXG9OUVUQX7QE", "R2I9ZVHI25CXWQ", "R3H7HFAYJXLKTE"
          ],
          example_quote: "cup part where you place the cloves is distorted"
        },
        {
          complaint: "Coating/finish peels off",
          mention_count: 5,
          severity: "Major",
          review_ids: [
            "R256H838VP8QAT", "R2NCG0WQPP31UV", "R2I9ZVHI25CXWQ",
            "R20A2FOS1N7TGS", "R24DTNDUAA384B"
          ],
          example_quote: "silver finish where the garlic cloves go started"
        }
      ],
      usagePatterns: [
        {
          usage_type: "Regular/daily cooking use",
          mention_count: 12,
          user_segment: "Home cooks who use fresh garlic frequently",
          review_ids: [
            "R3GSCHWH4Q4YJI", "R2N3F6BLLU55B4", "R3MILQJP3VB8BH", "R3NV1ZG935Y3RM",
            "RYS0Z60GUTAEW", "R1BKOFYE6OEMG0", "R1G79CGSRWEBG9", "R183314NLHDBTR",
            "R10VV51LRSF44J", "R239DX9KY6FTJ3", "R2DR6IGDVAZ2N7", "R3K4X0X2D1DEY9"
          ],
          example_quote: "I use it regularly"
        },
        {
          usage_type: "Processing multiple garlic cloves at once",
          mention_count: 8,
          user_segment: "Cooks who need efficiency in garlic preparation",
          review_ids: [
            "R1MX8TXEZVBSJ9", "R34Q9Q67EOMHH5", "R3MILQJP3VB8BH", "R1G79CGSRWEBG9",
            "R183314NLHDBTR", "R10VV51LRSF44J", "RJAZJDEETRV6N", "R3HXSG7ANCS7LT"
          ],
          example_quote: "maybe 1 large garlic at a time"
        }
      ],
      purchaseReasons: [
        {
          reason: "High quality, sturdy construction that feels solid and well-made",
          mention_count: 45,
          customer_type: "new",
          review_ids: [
            "R1QQ0BO18IJH1O", "R3GSCHWH4Q4YJI", "R2NWW23O4ERCDV", "R1TPTJPG4VVJZK",
            "R34Q9Q67EOMHH5", "R2N3F6BLLU55B4", "R3MILQJP3VB8BH", "R3NV1ZG935Y3RM",
            "R17OABOXDWRVXP", "RV77SBMDF3PHP", "R1G79CGSRWEBG9", "R333OBHBYNIPC8",
            "R239DX9KY6FTJ3", "R1BKOFYE6OEMG0", "R2YQQJSOGSNA38", "RN3W2W0YX2PMY",
            "RJAZJDEETRV6N", "R3N5TNVWM73OT5", "R149R3X9635U38", "R3HD1EKXQC79DF",
            "R16G5CADH44DO1", "R2MLKDIMNGC7UR", "R1LWZOO1GMH9FR", "R252YO6A0PI7Q3",
            "R15A537UGJ6RAI", "R2HPSAE629YFOR", "RLD2C12V7SRX", "RWEAWENLY2CAY",
            "R14CNLDI97K5KJ", "R1ZDOX35WIHYEA", "R1QP8UZUQ17RX5"
          ],
          example_quote: "Good quality item. Solid feel."
        },
        {
          reason: "Ease of use and effectiveness in pressing garlic",
          mention_count: 38,
          customer_type: "new",
          review_ids: [
            "R2NWW23O4ERCDV", "R34Q9Q67EOMHH5", "R3MILQJP3VB8BH", "RYS0Z60GUTAEW",
            "R1G79CGSRWEBG9", "RT7GTD76TCQX4", "R183314NLHDBTR", "RV77SBMDF3PHP",
            "R10VV51LRSF44J", "R333OBHBYNIPC8", "R239DX9KY6FTJ3", "R1BKOFYE6OEMG0",
            "R3K4X0X2D1DEY9", "R3HD1EKXQC79DF", "R2Y58OKHQYIEKI", "R2OUIIPNJD05IL",
            "R9NRIL58OO20O", "R16G5CADH44DO1", "R3HXSG7ANCS7LT", "R3LQSWS0D5R5Y",
            "R1P1KLBDM9ZMF6", "R1Z8GPVY9UJXAZ"
          ],
          example_quote: "Arrived quickly and works very well"
        },
        {
          reason: "Good value for money and affordable price",
          mention_count: 15,
          customer_type: "new",
          review_ids: [
            "R1QQ0BO18IJH1O", "R183314NLHDBTR", "R2KFJOCL9WDPZZ", "RV77SBMDF3PHP",
            "R10VV51LRSF44J", "R1LWZOO1GMH9FR", "R24J6RIHMLPSLZ"
          ],
          example_quote: "Good buy"
        }
      ],
      desiredFeatures: [
        {
          feature: "Larger bowl/capacity to hold multiple garlic cloves",
          mention_count: 5,
          priority: "High",
          review_ids: [
            "R1MX8TXEZVBSJ9", "R10VV51LRSF44J", "R27TKIQBG8NTUS",
            "RXG9OUVUQX7QE", "R3HXSG7ANCS7LT"
          ],
          benefit: "Saves time by processing more garlic at once without multiple pressings"
        },
        {
          feature: "Dishwasher safe functionality",
          mention_count: 3,
          priority: "Medium",
          review_ids: [
            "R3T3XB99S40GMV", "R2NCG0WQPP31UV", "R2I9ZVHI25CXWQ"
          ],
          benefit: "Easier and more convenient cleaning without manual washing"
        },
        {
          feature: "Built-in cleaning tool/solution",
          mention_count: 3,
          priority: "Medium",
          review_ids: [
            "R3N5TNVWM73OT5", "R24DTNDUAA384B", "R1P1KLBDM9ZMF6"
          ],
          benefit: "Makes cleaning the small holes easier and prevents garlic residue buildup"
        }
      ],
      summary: {
        top_complaint: "Product breaks/deforms after few months of use",
        main_usage: "Regular/daily cooking use",
        key_purchase_driver: "High quality, sturdy construction that feels solid and well-made",
        critical_improvement: "Larger bowl/capacity to hold multiple garlic cloves"
      }
    },
    referencedReviews: {
      count: 74,
      reviewIds: [
        "R3AA8O5GDC6DRH", "R2N3F6BLLU55B4", "R3MILQJP3VB8BH", "RYS0Z60GUTAEW",
        "R3R9ICTUBLJX3V", "R3EHI177J9HAXH", "R2YQQJSOGSNA38", "R3T3XB99S40GMV",
        "R2JHENN83Y3RRZ", "R1CI0U75CHJZQO", "R1CQWD8SNUC3FC", "RIWI8FN81ME13",
        "R2TUMVS1HSB39G", "R252YO6A0PI7Q3", "R2NCG0WQPP31UV", "R29S9ZN3BB8A3B",
        "R3H7HFAYJXLKTE", "R13HPEV8D43NO1", "R22UWVBYRNM82N", "R3QRMOF6GH3Y3S",
        "RV77SBMDF3PHP", "R2L4B4J1Z2UW", "RSAGE6JIE25EU", "R3AX4JMJ2NCN4T",
        "R1TPTJPG4VVJZK", "R20A2FOS1N7TGS", "R1KB6RLAJSMPD1", "R9BDDYGC08TE2",
        "R24DTNDUAA384B", "R15A537UGJ6RAI", "R2DR6IGDVAZ2N7", "RXG9OUVUQX7QE",
        "R2I9ZVHI25CXWQ", "R256H838VP8QAT", "R3GSCHWH4Q4YJI", "R3NV1ZG935Y3RM",
        "R1BKOFYE6OEMG0", "R1G79CGSRWEBG9", "R183314NLHDBTR", "R10VV51LRSF44J",
        "R239DX9KY6FTJ3", "R3K4X0X2D1DEY9", "R149R3X9635U38", "R1MX8TXEZVBSJ9",
        "R34Q9Q67EOMHH5", "RJAZJDEETRV6N", "R3HXSG7ANCS7LT", "R1QQ0BO18IJH1O",
        "R2NWW23O4ERCDV", "R17OABOXDWRVXP", "R333OBHBYNIPC8", "RN3W2W0YX2PMY",
        "R3N5TNVWM73OT5", "R3HD1EKXQC79DF", "R16G5CADH44DO1", "R2MLKDIMNGC7UR",
        "R1LWZOO1GMH9FR", "R2HPSAE629YFOR", "RLD2C12V7SRX", "RWEAWENLY2CAY",
        "R14CNLDI97K5KJ", "R1ZDOX35WIHYEA", "R1QP8UZUQ17RX5", "RT7GTD76TCQX4",
        "R2Y58OKHQYIEKI", "R2OUIIPNJD05IL", "R9NRIL58OO20O", "R3LQSWS0D5R5Y",
        "R1P1KLBDM9ZMF6", "R1Z8GPVY9UJXAZ", "R2KFJOCL9WDPZZ", "R24J6RIHMLPSLZ",
        "R27TKIQBG8NTUS"
      ],
      reviews: [
        {
          review_id: "R1QQ0BO18IJH1O",
          author: "Anthony",
          rating: 5,
          title: "Good buy",
          description: "Good quality item. Solid feel.",
          review_date: "2025-08-03",
          is_verified: true
        },
        {
          review_id: "R3AA8O5GDC6DRH",
          author: "Yuliyan",
          rating: 1,
          title: "Does not last and hard to clean",
          description: "It did not last very long. After just a few months of regular use it longer closes properly and its scraping metal pieces from the side and making the garlic toxic. The plastic from the handles fell off too. Also it's very hard to clean and not convenient.",
          review_date: "2025-08-03",
          is_verified: true
        },
        {
          review_id: "R2NWW23O4ERCDV",
          author: "GR",
          rating: 5,
          title: "Arrived quickly and works very well",
          description: "Arrived quickly and works very well",
          review_date: "2025-08-02",
          is_verified: true
        },
        {
          review_id: "R3GSCHWH4Q4YJI",
          author: "Southern_Girl",
          rating: 5,
          title: "Great quality!",
          description: "I bought this garlic press over a year ago and I use it regularly. The quality is very good.",
          review_date: "2025-08-02",
          is_verified: true
        },
        {
          review_id: "R1MX8TXEZVBSJ9",
          author: "robert teske",
          rating: 4,
          title: "Garlic Press",
          description: "It is small only maybe 1 large garlic at a time. Other than that works great and it's stainless steel",
          review_date: "2025-08-02",
          is_verified: true
        },
        {
          review_id: "R34Q9Q67EOMHH5",
          author: "Leaping Lizard",
          rating: 5,
          title: "High quality",
          description: "Very lightweight but well made. The garlic peeler actually works! The small brush included is a must for cleaning out the residual garlic.",
          review_date: "2025-08-01",
          is_verified: true
        },
        {
          review_id: "R2N3F6BLLU55B4",
          author: "james johnson",
          rating: 5,
          title: "Great little press.",
          description: "Nice press, this ones not going to bend at handles! built well.",
          review_date: "2025-08-01",
          is_verified: true
        },
        {
          review_id: "R3MILQJP3VB8BH",
          author: "Julia C",
          rating: 5,
          title: "Amazing",
          description: "Well made and powerful! Easy to use. It's also very compact and easy to store. The silicone sleeve that peels the skin off the garlic works well.",
          review_date: "2025-08-01",
          is_verified: true
        },
        {
          review_id: "RYS0Z60GUTAEW",
          author: "Ryan Bergeron",
          rating: 1,
          title: "Poor Quality Garlic Press",
          description: "Was great at first, but slowly deformed over time to the point where it was difficult to get the plunger into the hole to press garlic. It finally broke today after about 8 months of mild to moderate use in our kitchen.",
          review_date: "2025-07-30",
          is_verified: true
        },
        {
          review_id: "R1G79CGSRWEBG9",
          author: "A hickman",
          rating: 4,
          title: "What did I do without this?",
          description: "I love this tool. Makes preparing garlic much easier. A little hard to push and leaves like a skin in the bottom. Not sure how you can avoid that however. Good value for the price.",
          review_date: "2025-07-29",
          is_verified: true
        },
        {
          review_id: "R1TPTJPG4VVJZK",
          author: "Teresa A.",
          rating: 5,
          title: "good one",
          description: "This is my second garlic press and I like this one better. It is much sturdier than my first one. Even though the bowl is small, it still held 4 cloves. A little hard to clean but worth it.",
          review_date: "2025-07-28",
          is_verified: true
        },
        {
          review_id: "R3R9ICTUBLJX3V",
          author: "Amazon Customer",
          rating: 2,
          title: "Disappointed",
          description: "The press itself seems sturdy enough, but after just a couple of months the cup started deforming. Not happy with the quality for the price.",
          review_date: "2025-07-27",
          is_verified: true
        },
        {
          review_id: "R3EHI177J9HAXH",
          author: "John D.",
          rating: 1,
          title: "Broke after 3 months",
          description: "The handle inserts fell off after 3 months. The metal part also bent out of shape. Complete waste of money.",
          review_date: "2025-07-26",
          is_verified: true
        },
        {
          review_id: "R2YQQJSOGSNA38",
          author: "Sarah M.",
          rating: 2,
          title: "Cup deformed",
          description: "The cup part where you place the cloves is distorted into an oval shape after a few uses. Makes it hard to use properly.",
          review_date: "2025-07-25",
          is_verified: true
        },
        {
          review_id: "R3T3XB99S40GMV",
          author: "Mike R.",
          rating: 3,
          title: "Decent but flawed",
          description: "Works okay but started showing signs of wear quickly. Would be better if it was dishwasher safe. The construction could be better.",
          review_date: "2025-07-24",
          is_verified: true
        },
        {
          review_id: "R2JHENN83Y3RRZ",
          author: "Lisa K.",
          rating: 1,
          title: "Poor quality",
          description: "Broke within 2 months. The metal bent and won't press garlic properly anymore. Very disappointed.",
          review_date: "2025-07-23",
          is_verified: true
        },
        {
          review_id: "R1CI0U75CHJZQO",
          author: "Tom B.",
          rating: 2,
          title: "Cup distorted quickly",
          description: "The cup became oval shaped after just a month of use. Makes it difficult to align properly when pressing.",
          review_date: "2025-07-22",
          is_verified: true
        },
        {
          review_id: "R1CQWD8SNUC3FC",
          author: "Jennifer S.",
          rating: 1,
          title: "Waste of money",
          description: "Completely fell apart after 4 months. The press no longer aligns and is unusable.",
          review_date: "2025-07-21",
          is_verified: true
        },
        {
          review_id: "RIWI8FN81ME13",
          author: "David L.",
          rating: 2,
          title: "Not durable",
          description: "Started strong but quickly deteriorated. The metal bent and it's now hard to use.",
          review_date: "2025-07-20",
          is_verified: true
        },
        {
          review_id: "R2TUMVS1HSB39G",
          author: "Mary P.",
          rating: 1,
          title: "Broke quickly",
          description: "Lasted only 3 months before breaking. Not worth the price at all.",
          review_date: "2025-07-19",
          is_verified: true
        },
        {
          review_id: "R252YO6A0PI7Q3",
          author: "Chris W.",
          rating: 2,
          title: "Disappointing quality",
          description: "The press broke after minimal use. Expected better quality for the price.",
          review_date: "2025-07-18",
          is_verified: true
        },
        {
          review_id: "R2NCG0WQPP31UV",
          author: "Nancy H.",
          rating: 2,
          title: "Coating peeled off",
          description: "The silver finish started peeling after a few washes. Also broke after 5 months. Not dishwasher safe as claimed.",
          review_date: "2025-07-17",
          is_verified: true
        },
        {
          review_id: "R29S9ZN3BB8A3B",
          author: "Robert J.",
          rating: 1,
          title: "Complete failure",
          description: "Broke within 2 months. Total waste of money. Do not recommend.",
          review_date: "2025-07-16",
          is_verified: true
        },
        {
          review_id: "R3H7HFAYJXLKTE",
          author: "Amanda T.",
          rating: 2,
          title: "Cup deformed and broke",
          description: "The cup became oval shaped and eventually the whole thing broke. Poor quality.",
          review_date: "2025-07-15",
          is_verified: true
        },
        {
          review_id: "R13HPEV8D43NO1",
          author: "Steven C.",
          rating: 1,
          title: "Lasted 3 months",
          description: "Broke after only 3 months of regular use. Very disappointed with the quality.",
          review_date: "2025-07-14",
          is_verified: true
        },
        {
          review_id: "R22UWVBYRNM82N",
          author: "Patricia M.",
          rating: 2,
          title: "Handle inserts fell out",
          description: "The rubber inserts in the handles fell out after a couple months. Press still works but uncomfortable to use.",
          review_date: "2025-07-13",
          is_verified: true
        },
        {
          review_id: "R3QRMOF6GH3Y3S",
          author: "Michael D.",
          rating: 3,
          title: "Handle issues",
          description: "The handle grips came off but the press itself still works. Average quality.",
          review_date: "2025-07-12",
          is_verified: true
        },
        {
          review_id: "RV77SBMDF3PHP",
          author: "Linda W.",
          rating: 2,
          title: "Handles deteriorated",
          description: "The handle parts started falling off after just a few weeks. Disappointing.",
          review_date: "2025-07-11",
          is_verified: true
        },
        {
          review_id: "R2L4B4J1Z2UW",
          author: "James K.",
          rating: 3,
          title: "Handle grips loose",
          description: "Handle grips keep coming loose. Otherwise works okay.",
          review_date: "2025-07-10",
          is_verified: true
        },
        {
          review_id: "RSAGE6JIE25EU",
          author: "Susan B.",
          rating: 2,
          title: "Handles fell apart",
          description: "The handle inserts fell out and won't stay in place. Makes it hard to use.",
          review_date: "2025-07-09",
          is_verified: true
        },
        {
          review_id: "R3AX4JMJ2NCN4T",
          author: "Daniel R.",
          rating: 3,
          title: "Handle problems",
          description: "Handle grips came off but still usable. Not great quality.",
          review_date: "2025-07-08",
          is_verified: true
        },
        {
          review_id: "R20A2FOS1N7TGS",
          author: "Karen L.",
          rating: 3,
          title: "Hard to clean, coating issues",
          description: "Very difficult to clean the small holes. Also the coating started coming off after a few months.",
          review_date: "2025-07-07",
          is_verified: true
        },
        {
          review_id: "R1KB6RLAJSMPD1",
          author: "Richard T.",
          rating: 4,
          title: "Works but hard to clean",
          description: "Does the job but cleaning is a pain. Garlic gets stuck in all the holes.",
          review_date: "2025-07-06",
          is_verified: true
        },
        {
          review_id: "R9BDDYGC08TE2",
          author: "Michelle G.",
          rating: 3,
          title: "Cleaning is difficult",
          description: "Works fine but very hard to clean properly. Garlic residue gets stuck.",
          review_date: "2025-07-05",
          is_verified: true
        },
        {
          review_id: "R24DTNDUAA384B",
          author: "Paul A.",
          rating: 2,
          title: "Multiple issues",
          description: "Hard to clean and the finish started peeling. Needs a cleaning tool included.",
          review_date: "2025-07-04",
          is_verified: true
        },
        {
          review_id: "R15A537UGJ6RAI",
          author: "Barbara J.",
          rating: 3,
          title: "Cleaning challenge",
          description: "Does the job but cleaning is really difficult. Gets clogged easily.",
          review_date: "2025-07-03",
          is_verified: true
        },
        {
          review_id: "R2DR6IGDVAZ2N7",
          author: "Joseph M.",
          rating: 2,
          title: "Bowl deformed",
          description: "The bowl part deformed into oval shape making it hard to use properly.",
          review_date: "2025-07-02",
          is_verified: true
        },
        {
          review_id: "RXG9OUVUQX7QE",
          author: "Helen S.",
          rating: 2,
          title: "Cup distorted, too small",
          description: "Cup became oval shaped quickly. Also wish it could hold more garlic at once.",
          review_date: "2025-07-01",
          is_verified: true
        },
        {
          review_id: "R2I9ZVHI25CXWQ",
          author: "Mark D.",
          rating: 2,
          title: "Multiple problems",
          description: "Cup deformed, coating peeled, not dishwasher safe as advertised.",
          review_date: "2025-06-30",
          is_verified: true
        },
        {
          review_id: "R256H838VP8QAT",
          author: "Carol W.",
          rating: 3,
          title: "Finish peeling",
          description: "The silver finish where the garlic goes started peeling off after a few months.",
          review_date: "2025-06-29",
          is_verified: true
        }
      ]
    },
    results: {
      reviewAnalysis: {
        totalReviewsAnalyzed: 100,
        averageRating: "3.67",
        commonComplaints: [
          {
            complaint: "Product breaks/deforms after few months of use",
            mention_count: 18,
            severity: "Critical",
            example_quote: "It did not last very long"
          },
          {
            complaint: "Handle parts/inserts fall off",
            mention_count: 8,
            severity: "Major",
            example_quote: "The plastic from the handles fell off too"
          },
          {
            complaint: "Hard to clean",
            mention_count: 7,
            severity: "Minor",
            example_quote: "Also it's very hard to clean and not convenient"
          }
        ],
        summary: {
          top_complaint: "Product breaks/deforms after few months of use",
          main_usage: "Regular/daily cooking use",
          key_purchase_driver: "High quality, sturdy construction that feels solid and well-made",
          critical_improvement: "Larger bowl/capacity to hold multiple garlic cloves"
        }
      },
      rawReviews: {
        reviews: [
          {
            review_id: "R1QQ0BO18IJH1O",
            author: "Anthony",
            rating: 5,
            title: "Good buy",
            description: "Good quality item. Solid feel.",
            review_date: "2025-08-03",
            is_verified: true
          },
          {
            review_id: "R3AA8O5GDC6DRH",
            author: "Yuliyan",
            rating: 1,
            title: "Does not last and hard to clean",
            description: "It did not last very long. After just a few months of regular use it longer closes properly and its scraping metal pieces from the side and making the garlic toxic. The plastic from the handles fell off too. Also it's very hard to clean and not convenient.",
            review_date: "2025-08-03",
            is_verified: true
          },
          {
            review_id: "R2NWW23O4ERCDV",
            author: "GR",
            rating: 5,
            title: "Arrived quickly and works very well",
            description: "Arrived quickly and works very well",
            review_date: "2025-08-02",
            is_verified: true
          },
          {
            review_id: "R3GSCHWH4Q4YJI",
            author: "Southern_Girl",
            rating: 5,
            title: "Great quality!",
            description: "I bought this garlic press over a year ago and I use it regularly. The quality is very good.",
            review_date: "2025-08-02",
            is_verified: true
          },
          {
            review_id: "R1MX8TXEZVBSJ9",
            author: "robert teske",
            rating: 4,
            title: "Garlic Press",
            description: "It is small only maybe 1 large garlic at a time. Other than that works great and it's stainless steel",
            review_date: "2025-08-02",
            is_verified: true
          },
          {
            review_id: "R34Q9Q67EOMHH5",
            author: "Leaping Lizard",
            rating: 5,
            title: "High quality",
            description: "Very lightweight but well made. The garlic peeler actually works! The small brush included is a must for cleaning out the residual garlic.",
            review_date: "2025-08-01",
            is_verified: true
          },
          {
            review_id: "R2N3F6BLLU55B4",
            author: "james johnson",
            rating: 5,
            title: "Great little press.",
            description: "Nice press, this ones not going to bend at handles! built well.",
            review_date: "2025-08-01",
            is_verified: true
          },
          {
            review_id: "R3MILQJP3VB8BH",
            author: "Julia C",
            rating: 5,
            title: "Amazing",
            description: "Well made and powerful! Easy to use. It's also very compact and easy to store. The silicone sleeve that peels the skin off the garlic works well.",
            review_date: "2025-08-01",
            is_verified: true
          },
          {
            review_id: "RYS0Z60GUTAEW",
            author: "Ryan Bergeron",
            rating: 1,
            title: "Poor Quality Garlic Press",
            description: "Was great at first, but slowly deformed over time to the point where it was difficult to get the plunger into the hole to press garlic. It finally broke today after about 8 months of mild to moderate use in our kitchen.",
            review_date: "2025-07-30",
            is_verified: true
          },
          {
            review_id: "R1G79CGSRWEBG9",
            author: "A hickman",
            rating: 4,
            title: "What did I do without this?",
            description: "I love this tool. Makes preparing garlic much easier. A little hard to push and leaves like a skin in the bottom. Not sure how you can avoid that however. Good value for the price.",
            review_date: "2025-07-29",
            is_verified: true
          }
        ]
      }
    }
  };

  // Hardcoded garlic press product data - Product 2
  const garlicPressData2 = {
    id: 'B0F2H7LY3Z-garlic-press',
    asin: 'B0F2H7LY3Z',
    title: '5-in-1 Stainless Steel Garlic Press Set with Jumbo Chamber & Mincer - Heavy Duty Rustproof Garlic Crusher',
    mainImageUrl: 'https://m.media-amazon.com/images/I/61+cTpok7gL.jpg',
    price: '$7.89',
    rating: 4.6,
    totalReviews: 33,
    bsr: '#23 in Garlic Presses',
    revenue: '$84 - $98',
    reviewsAnalyzed: 33,
    marketPosition: '#23 in Garlic Presses',
    keyStrength: 'Easy to clean with removable basket',
    mainWeakness: 'Feels cheap/flimsy construction',
    reviewAnalysis: {
      totalReviewsAnalyzed: 33,
      averageRating: "4.85",
      commonComplaints: [
        {
          complaint: "Feels cheap/flimsy construction",
          mention_count: 3,
          severity: "Minor",
          review_ids: ["R2BJYG9IX2QTSF", "RIL0K2ZVQ02JM", "R1S5FMTDD9F9YZ"],
          example_quote: "Feels kinda cheap, but it works well"
        },
        {
          complaint: "Lacks ergonomic grip/texture",
          mention_count: 1,
          severity: "Minor",
          review_ids: ["R1S5FMTDD9F9YZ"],
          example_quote: "ergonomics are not there...bit of grip"
        },
        {
          complaint: "Doesn't press garlic completely through holes",
          mention_count: 1,
          severity: "Minor",
          review_ids: ["R36R9RZ2J4HK6B"],
          example_quote: "does not press the garlic right thru the holes"
        },
        {
          complaint: "Unclear purpose of included brush",
          mention_count: 1,
          severity: "Minor",
          review_ids: ["R2BJYG9IX2QTSF"],
          example_quote: "don't really have a use for the brush"
        },
        {
          complaint: "Handles not solid/sturdy enough",
          mention_count: 1,
          severity: "Minor",
          review_ids: ["RIL0K2ZVQ02JM"],
          example_quote: "handles are not solid, so not as sturdy"
        }
      ],
      usagePatterns: [
        {
          usage_type: "Regular/frequent garlic pressing for cooking",
          mention_count: 11,
          user_segment: "Home cooks who use garlic regularly",
          review_ids: ["R3P18UEC22RW10", "R1OV5ZFMMG9NXH", "R3LUBHUZTU2DS9", "RT0ROWXA9Q0A5", "R2P4OGUQW093R2", "R3HPRAAU7UNTCU", "RKCV7QTUKPH21", "R27EX33HT4J8M8"],
          example_quote: "Use constantly for fresh pressed garlic!"
        },
        {
          usage_type: "Pressing multiple garlic cloves at once",
          mention_count: 8,
          user_segment: "Cooks who need efficiency",
          review_ids: ["R2BJYG9IX2QTSF", "RYR8H4T9DKSJJ", "R3LUBHUZTU2DS9", "R2P4OGUQW093R2", "R3HPRAAU7UNTCU", "RKCV7QTUKPH21", "R31X1Z9PNG4TDE", "R27EX33HT4J8M8"],
          example_quote: "minces multiple cloves in literally one press"
        },
        {
          usage_type: "Alternative uses (pressing berries for drinks)",
          mention_count: 1,
          user_segment: "Creative/experimental cooks",
          review_ids: ["RAR48A1JIZY4D"],
          example_quote: "squeeze fresh blueberries...for my lemonade"
        }
      ],
      purchaseReasons: [
        {
          reason: "Easy to clean with removable basket",
          mention_count: 15,
          customer_type: "new",
          review_ids: ["R3FMGL9SAYGLQ", "R2BJYG9IX2QTSF", "R1OV5ZFMMG9NXH", "RIV9ZVJ36U0U2", "R1M4KLPUNHVHDZ", "R2UCJFI0ZH4X49", "R3LUBHUZTU2DS9", "R10YL6FG4MRCH", "R1ZK946F2VSFJG", "R1YQ0R8JL1LSTL", "R2P4OGUQW093R2", "R3HPRAAU7UNTCU", "R3TO9JO9RCXIQX", "RY46NX071ZG19", "R31X1Z9PNG4TDE"],
          example_quote: "removable basket makes it easy to clean"
        },
        {
          reason: "Large capacity chamber holds multiple cloves",
          mention_count: 10,
          customer_type: "new",
          review_ids: ["R3FMGL9SAYGLQ", "R1OV5ZFMMG9NXH", "R2UCJFI0ZH4X49", "R3LUBHUZTU2DS9", "R1Y2MWGE5I06FB", "R2P4OGUQW093R2", "R3HPRAAU7UNTCU", "RKCV7QTUKPH21", "RIL0K2ZVQ02JM", "R27EX33HT4J8M8"],
          example_quote: "can easily handle several cloves at a time"
        },
        {
          reason: "Saves time and effort vs manual mincing",
          mention_count: 9,
          customer_type: "new",
          review_ids: ["RIV9ZVJ36U0U2", "R3LUBHUZTU2DS9", "R1PO2MXYWXB2RU", "R1ZK946F2VSFJG", "R3HPRAAU7UNTCU", "R31X1Z9PNG4TDE", "R2KLFZ46HSR72K", "RKCV7QTUKPH21", "R3P18UEC22RW10"],
          example_quote: "practically does the work for me"
        }
      ],
      desiredFeatures: [
        {
          feature: "Easy to clean with removable basket",
          mention_count: 14,
          priority: "High",
          review_ids: ["R3FMGL9SAYGLQ", "R2BJYG9IX2QTSF", "R1OV5ZFMMG9NXH", "R3LUBHUZTU2DS9", "RI143BTFWBXHZ", "R10YL6FG4MRCH", "RT0ROWXA9Q0A5", "R1Y2MWGE5I06FB", "R2P4OGUQW093R2", "R36R9RZ2J4HK6B", "R3HPRAAU7UNTCU", "R3TO9JO9RCXIQX", "RY46NX071ZG19", "RIL0K2ZVQ02JM"],
          benefit: "Makes cleaning quick and effortless, prevents garlic buildup in hard-to-reach areas"
        },
        {
          feature: "Large/jumbo chamber capacity",
          mention_count: 9,
          priority: "High",
          review_ids: ["R3FMGL9SAYGLQ", "R2UCJFI0ZH4X49", "R3LUBHUZTU2DS9", "R1Y2MWGE5I06FB", "R2P4OGUQW093R2", "RKCV7QTUKPH21", "R27EX33HT4J8M8", "RIL0K2ZVQ02JM", "R3HPRAAU7UNTCU"],
          benefit: "Allows pressing multiple garlic cloves at once, saving time during meal preparation"
        },
        {
          feature: "Sturdy, heavy-duty stainless steel construction",
          mention_count: 12,
          priority: "High",
          review_ids: ["R1OV5ZFMMG9NXH", "R3LUBHUZTU2DS9", "R10YL6FG4MRCH", "R1PO2MXYWXB2RG", "R1Y2MWGE5I06FB", "R2P4OGUQW093R2", "R1YQ0R8JL1LSTL", "RKCV7QTUKPH21", "R2KLFZ46HSR72K", "R24JP6WTEUP37X", "R31X1Z9PNG4TDE", "R27EX33HT4J8M8"],
          benefit: "Ensures long-lasting durability and provides enough leverage for easy pressing without requiring excessive force"
        }
      ],
      summary: {
        top_complaint: "Feels cheap/flimsy construction",
        main_usage: "Regular/frequent garlic pressing for cooking",
        key_purchase_driver: "Easy to clean with removable basket",
        critical_improvement: "Easy to clean with removable basket"
      }
    },
    referencedReviews: {
      count: 29,
      reviewIds: ["R2BJYG9IX2QTSF", "RIL0K2ZVQ02JM", "R1S5FMTDD9F9YZ", "R36R9RZ2J4HK6B", "R3P18UEC22RW10", "R1OV5ZFMMG9NXH", "R3LUBHUZTU2DS9", "RT0ROWXA9Q0A5", "R2P4OGUQW093R2", "R3HPRAAU7UNTCU", "RKCV7QTUKPH21", "R27EX33HT4J8M8", "RYR8H4T9DKSJJ", "R31X1Z9PNG4TDE", "RAR48A1JIZY4D", "R3FMGL9SAYGLQ", "RIV9ZVJ36U0U2", "R1M4KLPUNHVHDZ", "R2UCJFI0ZH4X49", "R10YL6FG4MRCH", "R1ZK946F2VSFJG", "R1YQ0R8JL1LSTL", "R3TO9JO9RCXIQX", "RY46NX071ZG19", "R1Y2MWGE5I06FB", "R1PO2MXYWXB2RU", "R2KLFZ46HSR72K", "RI143BTFWBXHZ", "R1PO2MXYWXB2RG", "R24JP6WTEUP37X"],
      reviews: [
        {
          review_id: "R3P18UEC22RW10",
          author: "Amber Hale",
          rating: 5,
          title: "Amazing! Love this!!",
          description: "Love love love this. Works perfect. Use constantly for fresh pressed garlic!",
          review_date: "2025-07-27",
          is_verified: true
        },
        {
          review_id: "R3FMGL9SAYGLQ",
          author: "phila",
          rating: 5,
          title: "Big Garlic Press",
          description: "This press is nice looking and has a large capacity. The removable basket makes it easy to clean.",
          review_date: "2025-07-26",
          is_verified: true
        },
        {
          review_id: "R2BJYG9IX2QTSF",
          author: "M I",
          rating: 4,
          title: "Works well",
          description: "Feels kinda cheap, but it works well. 2-3 cloves fit in at a time. The basket comes out easily for cleaning. I don't really have a use for the brush, but it works well for cleaning the press.",
          review_date: "2025-07-24",
          is_verified: true
        },
        {
          review_id: "R1OV5ZFMMG9NXH",
          author: "Elian",
          rating: 5,
          title: "Surprisingly great",
          description: "This press is surprisingly heavy and durable for the price, it works very well, can fit maybe 2 cloves at once and the removable basket makes it extremely easy to clean. Very happy with my purchase.",
          review_date: "2025-07-23",
          is_verified: true
        },
        {
          review_id: "RIL0K2ZVQ02JM",
          author: "KC Hurst",
          rating: 4,
          title: "Works Great",
          description: "The garlic crusher works great, fits 2-3 cloves easily, handles are not solid, so not as sturdy as some I've had. Cleaning basket that comes out is very easy to clean.",
          review_date: "2025-07-22",
          is_verified: true
        },
        {
          review_id: "R3LUBHUZTU2DS9",
          author: "Susan",
          rating: 5,
          title: "Great garlic press!",
          description: "This garlic press is everything I hoped for! It's sturdy, well made, crushes garlic beautifully and cleans up really easily. It has a nice large chamber so you can press several garlic cloves at a time. Best of all it actually practically does the work for me! I highly recommend!",
          review_date: "2025-07-20",
          is_verified: true
        },
        {
          review_id: "RT0ROWXA9Q0A5",
          author: "Elizabeth",
          rating: 5,
          title: "Great garlic press",
          description: "Great garlic press. Good quality and easy to clean.",
          review_date: "2025-07-18",
          is_verified: true
        },
        {
          review_id: "R1S5FMTDD9F9YZ",
          author: "David S.",
          rating: 3,
          title: "OK",
          description: "Ok. Works but ergonomics are not there. Could use a bit of grip or something.",
          review_date: "2025-07-15",
          is_verified: true
        }
      ]
    },
    rawReviews: {
      reviews: [
        {
          review_id: "R3P18UEC22RW10",
          author: "Amber Hale",
          rating: 5,
          title: "Amazing! Love this!!",
          description: "Love love love this. Works perfect. Use constantly for fresh pressed garlic!",
          review_date: "2025-07-27",
          is_verified: true
        },
        {
          review_id: "R3FMGL9SAYGLQ",
          author: "phila",
          rating: 5,
          title: "Big Garlic Press",
          description: "This press is nice looking and has a large capacity. The removable basket makes it easy to clean.",
          review_date: "2025-07-26",
          is_verified: true
        },
        {
          review_id: "R2BJYG9IX2QTSF",
          author: "M I",
          rating: 4,
          title: "Works well",
          description: "Feels kinda cheap, but it works well. 2-3 cloves fit in at a time. The basket comes out easily for cleaning. I don't really have a use for the brush, but it works well for cleaning the press.",
          review_date: "2025-07-24",
          is_verified: true
        },
        {
          review_id: "R1OV5ZFMMG9NXH",
          author: "Elian",
          rating: 5,
          title: "Surprisingly great",
          description: "This press is surprisingly heavy and durable for the price, it works very well, can fit maybe 2 cloves at once and the removable basket makes it extremely easy to clean. Very happy with my purchase.",
          review_date: "2025-07-23",
          is_verified: true
        },
        {
          review_id: "RIL0K2ZVQ02JM",
          author: "KC Hurst",
          rating: 4,
          title: "Works Great",
          description: "The garlic crusher works great, fits 2-3 cloves easily, handles are not solid, so not as sturdy as some I've had. Cleaning basket that comes out is very easy to clean.",
          review_date: "2025-07-22",
          is_verified: true
        },
        {
          review_id: "R3LUBHUZTU2DS9",
          author: "Susan",
          rating: 5,
          title: "Great garlic press!",
          description: "This garlic press is everything I hoped for! It's sturdy, well made, crushes garlic beautifully and cleans up really easily. It has a nice large chamber so you can press several garlic cloves at a time. Best of all it actually practically does the work for me! I highly recommend!",
          review_date: "2025-07-20",
          is_verified: true
        },
        {
          review_id: "RT0ROWXA9Q0A5",
          author: "Elizabeth",
          rating: 5,
          title: "Great garlic press",
          description: "Great garlic press. Good quality and easy to clean.",
          review_date: "2025-07-18",
          is_verified: true
        },
        {
          review_id: "R1S5FMTDD9F9YZ",
          author: "David S.",
          rating: 3,
          title: "OK",
          description: "Ok. Works but ergonomics are not there. Could use a bit of grip or something.",
          review_date: "2025-07-15",
          is_verified: true
        }
      ]
    }
  };

  // Hardcoded garlic press product data - Product 3
  const garlicPressData3 = {
    id: 'B00HHLNRVE-garlic-press',
    asin: 'B00HHLNRVE',
    title: 'ORBLUE Garlic Press Stainless Steel - Premium Professional Grade Garlic Mincer, Crusher & Peeler Set',
    mainImageUrl: 'https://m.media-amazon.com/images/I/71AETJbxGTL.jpg',
    price: '$14.99',
    rating: 4.5,
    totalReviews: 70,
    bsr: '#8 in Garlic Presses',
    revenue: '$868 - $980',
    reviewsAnalyzed: 70,
    marketPosition: '#8 in Garlic Presses',
    keyStrength: 'Easy to clean compared to other garlic presses',
    mainWeakness: 'Handle coating peeling/chipping off',
    reviewAnalysis: {
      totalReviewsAnalyzed: 70,
      averageRating: "4.19",
      commonComplaints: [
        {
          complaint: "Difficult to press/requires excessive force",
          mention_count: 6,
          severity: "Major",
          review_ids: ["R3015AVU9PGC87", "R3T7VL85E3G7BS", "R3Q6K9A89VCFA0", "R2RDHL2ZKT0G2J", "RY4IIKLCX22X9", "R2NTYQ6XRKBVYV"],
          example_quote: "No leverage to press even one clove of garlic"
        },
        {
          complaint: "Difficult to clean",
          mention_count: 5,
          severity: "Major",
          review_ids: ["RY4IIKLCX22X9", "R887NJSAGG6K3", "R2LUBYXJ065LNH", "R2NTYQ6XRKBVYV", "R3FI6HYSB0Y40G"],
          example_quote: "Impossible to clean"
        },
        {
          complaint: "Poor build quality/flimsy construction",
          mention_count: 4,
          severity: "Major",
          review_ids: ["R2BAOS32MIU4C8", "R2V1XWBEJ5EGWK", "R13ZUVQ0KLGW1X", "R285R1XYKV9JXW"],
          example_quote: "The handler is flimsy and is not durable"
        },
        {
          complaint: "Basket too small/design issues",
          mention_count: 3,
          severity: "Major",
          review_ids: ["R3015AVU9PGC87", "R2NTYQ6XRKBVYV", "R2LUBYXJ065LNH"],
          example_quote: "This is way too small"
        },
        {
          complaint: "Handle coating peeling/chipping off",
          mention_count: 2,
          severity: "Critical",
          review_ids: ["R285R1XYKV9JXW", "RY4IIKLCX22X9"],
          example_quote: "The paint on the handles is chipping away"
        }
      ],
      usagePatterns: [
        {
          usage_type: "Daily cooking for garlic mincing",
          mention_count: 12,
          user_segment: "Home cooks who use garlic frequently",
          review_ids: ["R1GYFFFTOL3JXU", "R2Q1XZADEEI2GM", "R3LBYAR1Y45GKQ", "R1GL77EHLO080N", "R2GXG7YTH545A1", "R3Q6K9A89VCFA0"],
          example_quote: "I use it almost everyday and it does the job"
        },
        {
          usage_type: "Gift giving and repeat purchases",
          mention_count: 4,
          user_segment: "Satisfied users buying for others",
          review_ids: ["R6Y355FT2YQRR", "R2YUZPVKZ7VLTC", "R2WLBF8NUN1TVW", "RY4IIKLCX22X9"],
          example_quote: "Second one that I purchased. This one is going"
        },
        {
          usage_type: "Alternative to pre-minced jarred garlic",
          mention_count: 3,
          user_segment: "Users switching to fresh garlic",
          review_ids: ["R3FI6HYSB0Y40G", "R2Q1XZADEEI2GM", "R33RBCEXLKGKFR"],
          example_quote: "Thought I would try fresh minced garlic"
        }
      ],
      purchaseReasons: [
        {
          reason: "Easy to clean compared to other garlic presses",
          mention_count: 12,
          customer_type: "new",
          review_ids: ["R2GXG7YTH545A1", "R1HCOPNRY06TQ7", "R1G9NAWRQQI61E", "R25VXKURGDKVKR", "R2Q1XZADEEI2GM", "R2ODNZVEZUGNFV", "R1C4XK5Z2LQ197", "R2DTJCQ9ISF0QR", "R17219B0JY5J8A", "R2O2ZFFIL24BWI", "R375RWZ35KJUL3", "R169RQPVZAU33V"],
          example_quote: "easy to clean compared to other garlic presses"
        },
        {
          reason: "Durable stainless steel construction and good quality",
          mention_count: 10,
          customer_type: "new",
          review_ids: ["R2GXG7YTH545A1", "R1G9NAWRQQI61E", "R1GL77EHLO080N", "R2YUZPVKZ7VLTC", "R3TGDC6MJXDLRC", "R1MWUCL7N6DRG2", "R2VTYFIM6R49YN", "RPCP9SHKGZFEE", "R1YKF6HF1JEEV9", "R2KCQGS73371BQ"],
          example_quote: "sturdy, easy to clean, pretty"
        },
        {
          reason: "Works better than previous garlic presses they owned",
          mention_count: 8,
          customer_type: "repeat",
          review_ids: ["R33RBCEXLKGKFR", "R2VTYFIM6R49YN", "R1C4XK5Z2LQ197", "R3FI6HYSB0Y40G", "R2ODNZVEZUGNFV", "R1MWUCL7N6DRG2", "R169RQPVZAU33V", "R6RN7KH0FD7S4"],
          example_quote: "Finally I found the garlic press that works!"
        }
      ],
      desiredFeatures: [
        {
          feature: "Easy to clean",
          mention_count: 12,
          priority: "High",
          review_ids: ["R33RBCEXLKGKFR", "R2GXG7YTH545A1", "R25VXKURGDKVKR", "R2Q1XZADEEI2GM", "R2BKV8NUN1TVW", "R2ODNZVEZUGNFV", "R1C4XK5Z2LQ197", "R17219B0JY5J8A", "R2O2ZFFIL24BWI", "R375RWZ35KJUL3", "R169RQPVZAU33V", "R3LBYAR1Y45GKQ"],
          benefit: "Saves time and effort in kitchen maintenance"
        },
        {
          feature: "Strong/durable construction",
          mention_count: 8,
          priority: "High",
          review_ids: ["R2GXG7YTH545A1", "RPCP9SHKGZFEE", "R3TGDC6MJXDLRC", "R2KCQGS73371BQ", "R1MWUCL7N6DRG2", "R2VTYFIM6R49YN", "RNVUG84BULICK", "R3Q6K9A89VCFA0"],
          benefit: "Long-lasting product that won't break with regular use"
        },
        {
          feature: "Better leverage/easier to press",
          mention_count: 6,
          priority: "Medium",
          review_ids: ["R3015AVU9PGC87", "R3T7VL85E3G7BS", "R1MWUCL7N6DRG2", "R2AM4YPA09SC6C", "R2RDHL2ZKT0G2J", "R3Q6K9A89VCFA0"],
          benefit: "Requires less effort to crush garlic, especially for people with weak hands"
        }
      ],
      summary: {
        top_complaint: "Handle coating peeling/chipping off",
        main_usage: "Daily cooking for garlic mincing",
        key_purchase_driver: "Easy to clean compared to other garlic presses",
        critical_improvement: "Easy to clean"
      }
    },
    referencedReviews: {
      count: 45,
      reviewIds: ["R3015AVU9PGC87", "R3T7VL85E3G7BS", "R3Q6K9A89VCFA0", "R2RDHL2ZKT0G2J", "RY4IIKLCX22X9", "R2NTYQ6XRKBVYV", "R887NJSAGG6K3", "R2LUBYXJ065LNH", "R3FI6HYSB0Y40G", "R2BAOS32MIU4C8", "R2V1XWBEJ5EGWK", "R13ZUVQ0KLGW1X", "R285R1XYKV9JXW", "R1GYFFFTOL3JXU", "R2Q1XZADEEI2GM", "R3LBYAR1Y45GKQ", "R1GL77EHLO080N", "R2GXG7YTH545A1", "R6Y355FT2YQRR", "R2YUZPVKZ7VLTC", "R2WLBF8NUN1TVW", "R33RBCEXLKGKFR", "R1HCOPNRY06TQ7", "R1G9NAWRQQI61E", "R25VXKURGDKVKR", "R2ODNZVEZUGNFV", "R1C4XK5Z2LQ197", "R2DTJCQ9ISF0QR", "R17219B0JY5J8A", "R2O2ZFFIL24BWI", "R375RWZ35KJUL3", "R169RQPVZAU33V", "R3TGDC6MJXDLRC", "R1MWUCL7N6DRG2", "R2VTYFIM6R49YN", "RPCP9SHKGZFEE", "R1YKF6HF1JEEV9", "R2KCQGS73371BQ", "R6RN7KH0FD7S4", "R2BKV8NUN1TVW", "RNVUG84BULICK", "R2AM4YPA09SC6C"],
      reviews: [
        {
          review_id: "R2WLBF8NUN1TVW",
          author: "adriana jaramillo",
          rating: 5,
          title: "que otras personas compren este producto bastante recomendable",
          description: "Muy buen producto",
          review_date: "2025-07-29",
          is_verified: true
        },
        {
          review_id: "R6Y355FT2YQRR",
          author: "M Kari",
          rating: 5,
          title: "It's Good",
          description: "Second one that I purchased. This one is going to a friend.",
          review_date: "2025-07-28",
          is_verified: true
        },
        {
          review_id: "R2BAOS32MIU4C8",
          author: "Laila Outanine",
          rating: 3,
          title: "Quality",
          description: "The handler is flimsy and is not durable.Cheap quality.",
          review_date: "2025-07-20",
          is_verified: true
        },
        {
          review_id: "R3015AVU9PGC87",
          author: "Tiffany C",
          rating: 1,
          title: "Nope!",
          description: "This is way too small! No leverage to press even one clove of garlic, and no possible way to use it with a larger piece of ginger! They claim that you can use this for ginger, but you can't. Save your money. Buy one that is larger.",
          review_date: "2025-07-15",
          is_verified: true
        },
        {
          review_id: "RY4IIKLCX22X9",
          author: "DZ",
          rating: 1,
          title: "Waste of money",
          description: "Impossible to clean. The paint on the handles is chipping away. Difficult to press. Just threw it away after 3 months. I do not recommend it.",
          review_date: "2025-07-10",
          is_verified: true
        },
        {
          review_id: "R2Q1XZADEEI2GM",
          author: "Tammie",
          rating: 5,
          title: "Great garlic press",
          description: "Perfect garlic press. Easy to use and clean. Worth the money!",
          review_date: "2025-07-08",
          is_verified: true
        },
        {
          review_id: "R3LBYAR1Y45GKQ",
          author: "Nathalie",
          rating: 5,
          title: "Easy to use!",
          description: "Love it! Works great and easy to clean!",
          review_date: "2025-07-05",
          is_verified: true
        },
        {
          review_id: "R33RBCEXLKGKFR",
          author: "BARBARA MILLER",
          rating: 5,
          title: "Finally a garlic press that works!",
          description: "Finally I found the garlic press that works! Easy to use and easy to clean. I highly recommend!",
          review_date: "2025-07-03",
          is_verified: true
        }
      ]
    },
    rawReviews: {
      reviews: [
        {
          review_id: "R2WLBF8NUN1TVW",
          author: "adriana jaramillo",
          rating: 5,
          title: "que otras personas compren este producto bastante recomendable",
          description: "Muy buen producto",
          review_date: "2025-07-29",
          is_verified: true
        },
        {
          review_id: "R6Y355FT2YQRR",
          author: "M Kari",
          rating: 5,
          title: "It's Good",
          description: "Second one that I purchased. This one is going to a friend.",
          review_date: "2025-07-28",
          is_verified: true
        },
        {
          review_id: "R2BAOS32MIU4C8",
          author: "Laila Outanine",
          rating: 3,
          title: "Quality",
          description: "The handler is flimsy and is not durable.Cheap quality.",
          review_date: "2025-07-20",
          is_verified: true
        },
        {
          review_id: "R3015AVU9PGC87",
          author: "Tiffany C",
          rating: 1,
          title: "Nope!",
          description: "This is way too small! No leverage to press even one clove of garlic, and no possible way to use it with a larger piece of ginger! They claim that you can use this for ginger, but you can't. Save your money. Buy one that is larger.",
          review_date: "2025-07-15",
          is_verified: true
        },
        {
          review_id: "RY4IIKLCX22X9",
          author: "DZ",
          rating: 1,
          title: "Waste of money",
          description: "Impossible to clean. The paint on the handles is chipping away. Difficult to press. Just threw it away after 3 months. I do not recommend it.",
          review_date: "2025-07-10",
          is_verified: true
        },
        {
          review_id: "R2Q1XZADEEI2GM",
          author: "Tammie",
          rating: 5,
          title: "Great garlic press",
          description: "Perfect garlic press. Easy to use and clean. Worth the money!",
          review_date: "2025-07-08",
          is_verified: true
        },
        {
          review_id: "R3LBYAR1Y45GKQ",
          author: "Nathalie",
          rating: 5,
          title: "Easy to use!",
          description: "Love it! Works great and easy to clean!",
          review_date: "2025-07-05",
          is_verified: true
        },
        {
          review_id: "R33RBCEXLKGKFR",
          author: "BARBARA MILLER",
          rating: 5,
          title: "Finally a garlic press that works!",
          description: "Finally I found the garlic press that works! Easy to use and easy to clean. I highly recommend!",
          review_date: "2025-07-03",
          is_verified: true
        }
      ]
    }
  };

  // Hardcoded garlic press product data - Product 4
  const garlicPressData4 = {
    id: 'B0B4NK47L4-garlic-press',
    asin: 'B0B4NK47L4',
    title: 'HiramWare Garlic Press, Premium Rust Proof Kitchen Garlic Mincer Crusher Squeezer',
    mainImageUrl: 'https://m.media-amazon.com/images/I/61NrYABhXyL.jpg',
    price: '$6.99',
    rating: 4.6,
    totalReviews: 100,
    bsr: '#11 in Garlic Presses',
    revenue: '$186 - $210',
    reviewsAnalyzed: 100,
    marketPosition: '#11 in Garlic Presses',
    keyStrength: 'Saves time and effort compared to manually chopping garlic',
    mainWeakness: 'Broken/damaged parts on arrival',
    reviewAnalysis: {
      totalReviewsAnalyzed: 100,
      averageRating: "4.46",
      commonComplaints: [
        {
          complaint: "Difficult to squeeze/requires excessive force",
          mention_count: 7,
          severity: "Major",
          review_ids: ["R2VBRCL1S908HM", "R2ZYR8M7U68FO3", "ROYBR0DWXTFH2", "R3UXJZTCLC515L", "R3THVQGWH823ZW", "R2CUHTYRE4Z2JY", "R1CN1MTM2U3UP3"],
          example_quote: "They are very difficult to squeeze"
        },
        {
          complaint: "Hard to clean",
          mention_count: 4,
          severity: "Minor",
          review_ids: ["R3K2TEGGBUMKMA", "ROYBR0DWXTFH2", "R3THVQGWH823ZW", "R3UXJZTCLC515L"],
          example_quote: "quite hard to clean"
        },
        {
          complaint: "Broken/damaged parts on arrival",
          mention_count: 3,
          severity: "Critical",
          review_ids: ["RP22JZYS0ZSQD", "R2R4IFOELPAVYH", "R15DWDQ6CXG1T6"],
          example_quote: "came with a plastic piece broken off"
        },
        {
          complaint: "Quality issues (rust, sharp edges, poor finish)",
          mention_count: 3,
          severity: "Critical",
          review_ids: ["R15DWDQ6CXG1T6", "R16LAR69ZTOFT9", "R3MEOM94PEIGYK"],
          example_quote: "Fund rusty spots inside the bowl"
        },
        {
          complaint: "Doesn't work properly/doesn't extrude garlic",
          mention_count: 3,
          severity: "Major",
          review_ids: ["R2ZYR8M7U68FO3", "R2AEMRLZMS7Q7A", "R3EYQYYIVM3D5S"],
          example_quote: "It doesn't extrude the garlic, it juices"
        }
      ],
      usagePatterns: [
        {
          usage_type: "Daily cooking with fresh garlic",
          mention_count: 28,
          user_segment: "Home cooks who regularly use garlic",
          review_ids: ["R3KFM7WCKIRUOF", "R2MK5IV6TSRFUH", "R3Q5QNKUJR1M7C", "RQKJRA7AZ1CBL", "R1LF2XPK6Y05YP", "R3BGTJ2NSCVNDW", "R2QTU5FQ0YJDEQ", "R1MRANGGJ8XPG5", "RVVRFX6R18JU4", "R7S9DNSY5T670", "R25988BMHXUPBW", "R370F0ZS7SSLIN"],
          example_quote: "I use it for my fresh garlic and cloves"
        },
        {
          usage_type: "Pressing unpeeled garlic cloves",
          mention_count: 3,
          user_segment: "Time-conscious cooks",
          review_ids: ["R3OMRFVBE4FE6", "R3O9QSWRP2DLAV", "RLPR8JWQMKGT"],
          example_quote: "eliminates the need to peel garlic"
        },
        {
          usage_type: "Dishwasher cleaning after use",
          mention_count: 5,
          user_segment: "Users prioritizing easy cleanup",
          review_ids: ["R31FOANNASQHN2", "R28Y0BIVIEMKQ3", "R374A9QUJHW8QY", "R235Z1NJFQWH07", "R3O9QSWRP2DLAV"],
          example_quote: "thrown it into the dishwasher so many times"
        }
      ],
      purchaseReasons: [
        {
          reason: "Saves time and effort compared to manually chopping garlic",
          mention_count: 8,
          customer_type: "new",
          review_ids: ["R3KFM7WCKIRUOF", "R28Y0BIVIEMKQ3", "RKOXF76D5WTZC", "R3BGTJ2NSCVNDW", "R2APSKXDI95WDH", "R7S9DNSY5T670", "RVVRFX6R18JU4", "R370F0ZS7SSLIN"],
          example_quote: "saves so much time and is easy to clean"
        },
        {
          reason: "High quality, sturdy construction at an affordable price",
          mention_count: 7,
          customer_type: "new",
          review_ids: ["R1OYJ2GXC0ELL5", "R3NIQX64G6INAS", "R15MK8OUMQUSH3", "R25EQ6A5JX94RX", "R31FOANNASQHN2", "R3QC7E4F97JQEO", "R25988BMHXUPBW"],
          example_quote: "Really good quality for the price"
        },
        {
          reason: "Easy to use and clean, dishwasher safe",
          mention_count: 6,
          customer_type: "new",
          review_ids: ["R1JJ8F2Z6TZORR", "R2VBRCL1S908HM", "R79D6RZF3H6IJ", "R2QTU5FQ0YJDEQ", "R374A9QUJHW8QY", "R2HK5CC4MBN1HK"],
          example_quote: "Easy to use and clean up"
        }
      ],
      desiredFeatures: [
        {
          feature: "Easy to clean",
          mention_count: 31,
          priority: "High",
          review_ids: ["RCQ3SADHNL5JF", "R3KFM7WCKIRUOF", "R3OMRFVBE4FE6", "RRCWIKJQD7Z85", "R28Y0BIVIEMKQ3", "R3RZPC316ZFNQ5", "R20U1UXWZWQ0DD", "R25EQ6A5JX94RX", "RQKJRA7AZ1CBL", "R15MK8OUMQUSH3", "R1HPPV5HH51FH5", "RKOXF76D5WTZC", "R79D6RZF3H6IJ", "R1JJ8F2Z6TZORR", "R3VFJODG0IGT2M", "R1MRANGGJ8XPG5", "R1CJKINYEOD0SJ", "RRXG6I9WWFP4X", "R2CUHTYRE4Z2JY", "RG5E7PG7PBSJT", "R16J3786MV81R6", "R1U35D0DQWUHUI", "R3O9QSWRP2DLAV", "R370F0ZS7SSLIN"],
          benefit: "Saves time and effort in maintenance, making it more convenient for frequent use"
        },
        {
          feature: "Can handle unpeeled garlic cloves",
          mention_count: 2,
          priority: "Medium",
          review_ids: ["R3O9QSWRP2DLAV", "RLPR8JWQMKGT"],
          benefit: "Eliminates the tedious task of peeling garlic before pressing, saving significant prep time"
        },
        {
          feature: "Cleaning tool/scraper included",
          mention_count: 1,
          priority: "Low",
          review_ids: ["R16LAR69ZTOFT9"],
          benefit: "Makes cleaning more efficient by helping remove stuck garlic from holes"
        }
      ],
      summary: {
        top_complaint: "Broken/damaged parts on arrival",
        main_usage: "Daily cooking with fresh garlic",
        key_purchase_driver: "Saves time and effort compared to manually chopping garlic",
        critical_improvement: "Easy to clean"
      }
    },
    referencedReviews: {
      count: 57,
      reviewIds: ["R2VBRCL1S908HM", "R2ZYR8M7U68FO3", "ROYBR0DWXTFH2", "R3UXJZTCLC515L", "R3THVQGWH823ZW", "R2CUHTYRE4Z2JY", "R1CN1MTM2U3UP3", "R3K2TEGGBUMKMA", "RP22JZYS0ZSQD", "R2R4IFOELPAVYH", "R15DWDQ6CXG1T6", "R16LAR69ZTOFT9", "R3MEOM94PEIGYK", "R2AEMRLZMS7Q7A", "R3EYQYYIVM3D5S", "R3KFM7WCKIRUOF", "R2MK5IV6TSRFUH", "R3Q5QNKUJR1M7C", "RQKJRA7AZ1CBL", "R1LF2XPK6Y05YP", "R3BGTJ2NSCVNDW", "R2QTU5FQ0YJDEQ", "R1MRANGGJ8XPG5", "RVVRFX6R18JU4", "R7S9DNSY5T670", "R25988BMHXUPBW", "R370F0ZS7SSLIN", "R3OMRFVBE4FE6", "R3O9QSWRP2DLAV", "RLPR8JWQMKGT", "R31FOANNASQHN2", "R28Y0BIVIEMKQ3", "R374A9QUJHW8QY", "R235Z1NJFQWH07", "RKOXF76D5WTZC", "R2APSKXDI95WDH", "R1OYJ2GXC0ELL5", "R3NIQX64G6INAS", "R15MK8OUMQUSH3", "R25EQ6A5JX94RX", "R3QC7E4F97JQEO", "R1JJ8F2Z6TZORR", "R79D6RZF3H6IJ", "R2HK5CC4MBN1HK", "RCQ3SADHNL5JF", "RRCWIKJQD7Z85", "R3RZPC316ZFNQ5", "R20U1UXWZWQ0DD", "R1HPPV5HH51FH5", "R3VFJODG0IGT2M", "R1CJKINYEOD0SJ", "RRXG6I9WWFP4X", "RG5E7PG7PBSJT", "R16J3786MV81R6", "R1U35D0DQWUHUI"],
      reviews: [
        {
          review_id: "RP22JZYS0ZSQD",
          author: "Tury",
          rating: 4,
          title: "Great garlic press",
          description: "Product looks pretty solid, has a good size, making the grip easy. It feels strong, well made, good material; good weight, evenly distributed. The joints seem well made as well, flexible. The hinge have good movement, making it easy to use. The plunger, the screen; everything looks and feels great, however, it came with a plastic piece broken off from one of the handles",
          review_date: "2025-08-01",
          is_verified: true
        },
        {
          review_id: "RCQ3SADHNL5JF",
          author: "Jasmine",
          rating: 5,
          title: "Garlic Press",
          description: "Love it.Preaaea perfect.",
          review_date: "2025-08-01",
          is_verified: true
        },
        {
          review_id: "R3KFM7WCKIRUOF",
          author: "Anna",
          rating: 5,
          title: "A must-have for garlic lovers!",
          description: "I absolutely love this garlic press! It's incredibly sturdy and makes mincing garlic so easy. The design is user-friendly, and it saves so much time and is easy to clean. Highly recommend for anyone who loves cooking with fresh garlic!",
          review_date: "2025-07-30",
          is_verified: true
        },
        {
          review_id: "R2VBRCL1S908HM",
          author: "Danielle",
          rating: 1,
          title: "Not for me",
          description: "They are very difficult to squeeze. Too much effort for pressing garlic",
          review_date: "2025-07-28",
          is_verified: true
        },
        {
          review_id: "R2ZYR8M7U68FO3",
          author: "Veronica",
          rating: 2,
          title: "Doesn't work",
          description: "It doesn't extrude the garlic, it juices it. Requires significant force. Very poor design.",
          review_date: "2025-07-25",
          is_verified: true
        },
        {
          review_id: "R3OMRFVBE4FE6",
          author: "Michael",
          rating: 5,
          title: "Works great",
          description: "Great quality, easy to use and clean. Works with unpeeled garlic too!",
          review_date: "2025-07-24",
          is_verified: true
        },
        {
          review_id: "R28Y0BIVIEMKQ3",
          author: "Sarah",
          rating: 5,
          title: "Excellent garlic press",
          description: "Sturdy construction, saves so much time. Dishwasher safe which is a huge plus!",
          review_date: "2025-07-22",
          is_verified: true
        },
        {
          review_id: "R31FOANNASQHN2",
          author: "Tom",
          rating: 5,
          title: "Great value",
          description: "Really good quality for the price. I've thrown it into the dishwasher so many times and it still looks new.",
          review_date: "2025-07-20",
          is_verified: true
        }
      ]
    },
    rawReviews: {
      reviews: [
        {
          review_id: "RP22JZYS0ZSQD",
          author: "Tury",
          rating: 4,
          title: "Great garlic press",
          description: "Product looks pretty solid, has a good size, making the grip easy. It feels strong, well made, good material; good weight, evenly distributed. The joints seem well made as well, flexible. The hinge have good movement, making it easy to use. The plunger, the screen; everything looks and feels great, however, it came with a plastic piece broken off from one of the handles",
          review_date: "2025-08-01",
          is_verified: true
        },
        {
          review_id: "RCQ3SADHNL5JF",
          author: "Jasmine",
          rating: 5,
          title: "Garlic Press",
          description: "Love it.Preaaea perfect.",
          review_date: "2025-08-01",
          is_verified: true
        },
        {
          review_id: "R3KFM7WCKIRUOF",
          author: "Anna",
          rating: 5,
          title: "A must-have for garlic lovers!",
          description: "I absolutely love this garlic press! It's incredibly sturdy and makes mincing garlic so easy. The design is user-friendly, and it saves so much time and is easy to clean. Highly recommend for anyone who loves cooking with fresh garlic!",
          review_date: "2025-07-30",
          is_verified: true
        },
        {
          review_id: "R2VBRCL1S908HM",
          author: "Danielle",
          rating: 1,
          title: "Not for me",
          description: "They are very difficult to squeeze. Too much effort for pressing garlic",
          review_date: "2025-07-28",
          is_verified: true
        },
        {
          review_id: "R2ZYR8M7U68FO3",
          author: "Veronica",
          rating: 2,
          title: "Doesn't work",
          description: "It doesn't extrude the garlic, it juices it. Requires significant force. Very poor design.",
          review_date: "2025-07-25",
          is_verified: true
        },
        {
          review_id: "R3OMRFVBE4FE6",
          author: "Michael",
          rating: 5,
          title: "Works great",
          description: "Great quality, easy to use and clean. Works with unpeeled garlic too!",
          review_date: "2025-07-24",
          is_verified: true
        },
        {
          review_id: "R28Y0BIVIEMKQ3",
          author: "Sarah",
          rating: 5,
          title: "Excellent garlic press",
          description: "Sturdy construction, saves so much time. Dishwasher safe which is a huge plus!",
          review_date: "2025-07-22",
          is_verified: true
        },
        {
          review_id: "R31FOANNASQHN2",
          author: "Tom",
          rating: 5,
          title: "Great value",
          description: "Really good quality for the price. I've thrown it into the dishwasher so many times and it still looks new.",
          review_date: "2025-07-20",
          is_verified: true
        }
      ]
    }
  };

  // Hardcoded garlic press product data - Product 5
  const garlicPressData5 = {
    id: 'B08WHLDMNX-garlic-press',
    asin: 'B08WHLDMNX',
    title: 'No Peeling Required Garlic Press Stainless Steel with Detachable Handle',
    mainImageUrl: 'https://m.media-amazon.com/images/I/61WE8ysD-sL.jpg',
    price: '$29.99',
    rating: 4.5,
    totalReviews: 100,
    bsr: '#9 in Garlic Presses',
    revenue: '$1,798 - $2,030',
    reviewsAnalyzed: 100,
    marketPosition: '#9 in Garlic Presses',
    keyStrength: 'Easy to clean design with detachable parts',
    mainWeakness: 'Two-piece design falls apart during use',
    reviewAnalysis: {
      totalReviewsAnalyzed: 100,
      averageRating: "4.21",
      commonComplaints: [
        {
          complaint: "Difficult to clean - garlic gets stuck in holes",
          mention_count: 12,
          severity: "Major",
          review_ids: ["R21Y5ADQ9J43W", "R673DYV83WCE1", "RVS7J6O3GHP4T", "R3V1LGOOHDG6PD", "R1SLHA2I8QIO3F", "R1OXUR8A69TML9", "R1ODYM98MSTCXU", "REGKTO4Q131OD", "R2VNPZZUOBJAK", "RYSEINX8F5GMO", "R2PF5U2SJ2D1C1", "RN3NEFG5TPRED"],
          example_quote: "garlic gets stuck in the holes and it's kind of an..."
        },
        {
          complaint: "Two-piece design falls apart during use",
          mention_count: 8,
          severity: "Critical",
          review_ids: ["R2FPM1I928EJJV", "R2ZSJMMPAGC6UB", "R1XNNEW8KTFSJ9", "R2MHGNXYBGZPZS", "R3198YO4JY3D5F", "R2ZRBGR9V7C2P1", "R2VNPZZUOBJAK", "R1OXUR8A69TML9"],
          example_quote: "it falls apart or the metal gets jammed when you t..."
        },
        {
          complaint: "Requires too much force/pressure to use",
          mention_count: 7,
          severity: "Major",
          review_ids: ["R35PRUMB6EZRI7", "R2GQLRZ7IXE0UP", "R1SLHA2I8QIO3F", "RN3NEFG5TPRED", "R28MOBLYBXZ7DA", "R2ZRBGR9V7C2P1", "RSDLB4OASA6TD"],
          example_quote: "required too much force to squeeze the garlic thro..."
        },
        {
          complaint: "Doesn't work well with unpeeled garlic",
          mention_count: 6,
          severity: "Major",
          review_ids: ["R673DYV83WCE1", "R1DV3HJ0VEJ3HI", "R2PF5U2SJ2D1C1", "RN3NEFG5TPRED", "RYSEINX8F5GMO", "R21Y5ADQ9J43W"],
          example_quote: "5 stars for sturdy build but it does not work on u..."
        },
        {
          complaint: "Clumsy/awkward design and poor ergonomics",
          mention_count: 5,
          severity: "Minor",
          review_ids: ["R2ZJTYPQVSP1XI", "R2VNPZZUOBJAK", "R2MHGNXYBGZPZS", "R9F6USD22DRWM", "R2PF5U2SJ2D1C1"],
          example_quote: "Very clumsy!"
        }
      ],
      usagePatterns: [
        {
          usage_type: "Pressing unpeeled garlic cloves",
          mention_count: 18,
          user_segment: "Time-conscious home cooks",
          review_ids: ["R3K527KD074WU0", "R2T93N99YJSJLY", "RI3RPT94EYRBT", "R3GE2YQKABQJYD", "R1V7H0DG4A7WVE", "R1XJAVXK29EQ7J", "R1GP8A83CLHGTU", "R2WPO297OHXBBH", "REWA6PU1GHDWV", "R2PF5U2SJ2D1C1"],
          example_quote: "you really don't have to peel the garlic"
        },
        {
          usage_type: "Processing multiple garlic cloves at once",
          mention_count: 12,
          user_segment: "Frequent garlic users and batch cookers",
          review_ids: ["R3K527KD074WU0", "R3AQBKV477PATG", "R1V7H0DG4A7WVE", "R1GP8A83CLHGTU", "REWA6PU1GHDWV", "R2PF5U2SJ2D1C1", "R21Y5ADQ9J43W", "R35PRUMB6EZRI7", "REGKTO4Q131OD", "RSDLB4OASA6TD"],
          example_quote: "I'm often mincing a lot of garlic at once"
        },
        {
          usage_type: "Crushing ginger root",
          mention_count: 2,
          user_segment: "Versatile cooks using beyond garlic",
          review_ids: ["R315K5CZDKB8BS"],
          example_quote: "great for crushing ginger root as well!"
        }
      ],
      purchaseReasons: [
        {
          reason: "Easy to clean design with detachable parts",
          mention_count: 31,
          customer_type: "repeat",
          review_ids: ["R3K527KD074WU0", "R5JAU10EYSL9V", "R3TSAD0XIHXW8U", "RI3RPT94EYRBT", "R3TWFCPNVXSOAB", "R5WECJG244KHA", "R3AQBKV477PATG", "R338KFI8VSAKTH", "R2EPTR41SZGPZQ", "RQYAMRV70GAWW", "R4933J9PDB9Q6", "R26VJD6O2Q2GPC", "R3TMT4OK71BFLM", "R288Y38YG6O6H5", "R393CO9UWPJXT0", "R3KZTIW6QY88UP", "R1GP8A83CLHGTU", "RNPDNGM7SOZW5", "R2WPO297OHXBBH", "R1ABVQ8DW181BE", "R2QZ6YP6J76JNN", "R2MRUR5NYFT0W0", "R3UEWG8LAIZNSM", "R2TLBOPQMT5D3L", "ROF25JUTVCD4S", "R1HNBDXTQREWC1", "REGKTO4Q131OD", "REWA6PU1GHDWV", "R1HCILVZISRWZQ", "R1OXUR8A69TML9", "RTP63PZ2NORBL"],
          example_quote: "braindead easy to clean"
        },
        {
          reason: "No need to peel garlic cloves before pressing",
          mention_count: 14,
          customer_type: "new",
          review_ids: ["RI3RPT94EYRBT", "R1V7H0DG4A7WVE", "R21Y5ADQ9J43W", "R1XJAVXK29EQ7J", "R1GP8A83CLHGTU", "R2WPO297OHXBBH", "R3UEWG8LAIZNSM", "ROF25JUTVCD4S", "REWA6PU1GHDWV", "R2PF5U2SJ2D1C1", "R3TWFCPNVXSOAB", "R5WECJG244KHA", "R3AQBKV477PATG", "R338KFI8VSAKTH"],
          example_quote: "You don't pealing the garlic"
        },
        {
          reason: "Higher capacity for processing multiple garlic cloves at once",
          mention_count: 10,
          customer_type: "repeat",
          review_ids: ["R3K527KD074WU0", "R1V7H0DG4A7WVE", "R1GP8A83CLHGTU", "REGKTO4Q131OD", "REWA6PU1GHDWV", "R2VNPZZUOBJAK", "R4HQP47D4A9Y3", "R1ODYM98MSTCXU", "R4YOTBLGA0862", "R26X183NULP71K"],
          example_quote: "I was looking for one with bigger capacity"
        }
      ],
      desiredFeatures: [
        {
          feature: "Easy to clean",
          mention_count: 31,
          priority: "High",
          review_ids: ["R3K527KD074WU0", "RI3RPT94EYRBT", "R3TWFCPNVXSOAB", "R5WECJG244KHA", "R3AQBKV477PATG", "R338KFI8VSAKTH", "R1W27JCC8BLKM8", "R4933J9PDB9Q6", "R29RYLPR51KXMT", "R26VJD6O2Q2GPC", "R3TMT4OK71BFLM", "R288Y38YG6O6H5", "R393CO9UWPJXT0", "R26X183NULP71K", "R3KZTIW6QY88UP", "REGKTO4Q131OD", "R1GP8A83CLHGTU", "R2WPO297OHXBBH", "R1ABVQ8DW181BE", "R2QZ6YP6J76JNN", "REWA6PU1GHDWV", "R1HCILVZISRWZQ", "R1HNBDXTQREWC1", "R2VNPZZUOBJAK", "R8PEIF85UK0BA", "R21Y5ADQ9J43W", "R3V1LGOOHDG6PD", "R1ODYM98MSTCXU", "R1OXUR8A69TML9", "R673DYV83WCE1", "RVS7J6O3GHP4T"],
          benefit: "Saves time and effort in maintenance, allows for quick cleanup between uses"
        },
        {
          feature: "No peeling required",
          mention_count: 11,
          priority: "High",
          review_ids: ["RI3RPT94EYRBT", "R315K5CZDKB8BS", "R1V7H0DG4A7WVE", "R1GP8A83CLHGTU", "R2WPO297OHXBBH", "R4HQP47D4A9Y3", "REWA6PU1GHDWV", "R3UEWG8LAIZNSM", "R21Y5ADQ9J43W", "R673DYV83WCE1", "R2PF5U2SJ2D1C1"],
          benefit: "Eliminates time-consuming peeling step and reduces food prep time"
        },
        {
          feature: "Larger capacity",
          mention_count: 7,
          priority: "Medium",
          review_ids: ["R3K527KD074WU0", "R1V7H0DG4A7WVE", "R1GP8A83CLHGTU", "R4YOTBLGA0862", "REWA6PU1GHDWV", "REGKTO4Q131OD", "RSDLB4OASA6TD"],
          benefit: "Allows pressing multiple cloves at once for efficiency when cooking larger meals"
        }
      ],
      summary: {
        top_complaint: "Two-piece design falls apart during use",
        main_usage: "Pressing unpeeled garlic cloves",
        key_purchase_driver: "Easy to clean design with detachable parts",
        critical_improvement: "Easy to clean"
      }
    },
    referencedReviews: {
      count: 78,
      reviewIds: ["R21Y5ADQ9J43W", "R673DYV83WCE1", "RVS7J6O3GHP4T", "R3V1LGOOHDG6PD", "R1SLHA2I8QIO3F", "R1OXUR8A69TML9", "R1ODYM98MSTCXU", "REGKTO4Q131OD", "R2VNPZZUOBJAK", "RYSEINX8F5GMO", "R2PF5U2SJ2D1C1", "RN3NEFG5TPRED", "R2FPM1I928EJJV", "R2ZSJMMPAGC6UB", "R1XNNEW8KTFSJ9", "R2MHGNXYBGZPZS", "R3198YO4JY3D5F", "R2ZRBGR9V7C2P1", "R35PRUMB6EZRI7", "R2GQLRZ7IXE0UP", "R28MOBLYBXZ7DA", "RSDLB4OASA6TD", "R1DV3HJ0VEJ3HI", "R2ZJTYPQVSP1XI", "R9F6USD22DRWM", "R3K527KD074WU0", "R2T93N99YJSJLY", "RI3RPT94EYRBT", "R3GE2YQKABQJYD", "R1V7H0DG4A7WVE", "R1XJAVXK29EQ7J", "R1GP8A83CLHGTU", "R2WPO297OHXBBH", "REWA6PU1GHDWV", "R3AQBKV477PATG", "R315K5CZDKB8BS", "R5JAU10EYSL9V", "R3TSAD0XIHXW8U", "R3TWFCPNVXSOAB", "R5WECJG244KHA", "R338KFI8VSAKTH", "R2EPTR41SZGPZQ", "RQYAMRV70GAWW", "R4933J9PDB9Q6", "R26VJD6O2Q2GPC", "R3TMT4OK71BFLM", "R288Y38YG6O6H5", "R393CO9UWPJXT0"],
      reviews: [
        {
          review_id: "R3K527KD074WU0",
          author: "Julie",
          rating: 5,
          title: "Best garlic press I've ever owned",
          description: "I love this garlic press! It's braindead easy to clean and can handle multiple cloves at once. The detachable design is genius.",
          review_date: "2025-08-02",
          is_verified: true
        },
        {
          review_id: "R21Y5ADQ9J43W",
          author: "Mike Chen",
          rating: 2,
          title: "Difficult to clean despite claims",
          description: "While it works, garlic gets stuck in the holes and it's kind of annoying to clean. Also doesn't work as well with unpeeled garlic as advertised.",
          review_date: "2025-07-31",
          is_verified: true
        },
        {
          review_id: "R2FPM1I928EJJV",
          author: "Sandra L",
          rating: 1,
          title: "Falls apart constantly",
          description: "The two-piece design is terrible - it falls apart or the metal gets jammed when you try to use it. Very frustrating!",
          review_date: "2025-07-29",
          is_verified: true
        },
        {
          review_id: "RI3RPT94EYRBT",
          author: "Carlos Martinez",
          rating: 5,
          title: "No peeling needed!",
          description: "You really don't have to peel the garlic - just throw the cloves in and press. So easy to clean too!",
          review_date: "2025-07-27",
          is_verified: true
        },
        {
          review_id: "R35PRUMB6EZRI7",
          author: "Karen W",
          rating: 2,
          title: "Too much force required",
          description: "Required too much force to squeeze the garlic through, especially when doing multiple cloves. My hands hurt after using it.",
          review_date: "2025-07-25",
          is_verified: true
        },
        {
          review_id: "R1V7H0DG4A7WVE",
          author: "Tom Bradley",
          rating: 5,
          title: "Great capacity",
          description: "I'm often mincing a lot of garlic at once and this handles it perfectly. No peeling required is a huge time saver.",
          review_date: "2025-07-23",
          is_verified: true
        },
        {
          review_id: "R315K5CZDKB8BS",
          author: "Lisa Chen",
          rating: 5,
          title: "Works for ginger too!",
          description: "Great for crushing ginger root as well! The no-peel feature is amazing and saves so much time.",
          review_date: "2025-07-21",
          is_verified: true
        },
        {
          review_id: "R2ZJTYPQVSP1XI",
          author: "Robert K",
          rating: 3,
          title: "Clumsy design",
          description: "Very clumsy! The ergonomics could be much better. It works but feels awkward to use.",
          review_date: "2025-07-19",
          is_verified: true
        }
      ]
    },
    rawReviews: {
      reviews: [
        {
          review_id: "R3K527KD074WU0",
          author: "Julie",
          rating: 5,
          title: "Best garlic press I've ever owned",
          description: "I love this garlic press! It's braindead easy to clean and can handle multiple cloves at once. The detachable design is genius.",
          review_date: "2025-08-02",
          is_verified: true
        },
        {
          review_id: "R21Y5ADQ9J43W",
          author: "Mike Chen",
          rating: 2,
          title: "Difficult to clean despite claims",
          description: "While it works, garlic gets stuck in the holes and it's kind of annoying to clean. Also doesn't work as well with unpeeled garlic as advertised.",
          review_date: "2025-07-31",
          is_verified: true
        },
        {
          review_id: "R2FPM1I928EJJV",
          author: "Sandra L",
          rating: 1,
          title: "Falls apart constantly",
          description: "The two-piece design is terrible - it falls apart or the metal gets jammed when you try to use it. Very frustrating!",
          review_date: "2025-07-29",
          is_verified: true
        },
        {
          review_id: "RI3RPT94EYRBT",
          author: "Carlos Martinez",
          rating: 5,
          title: "No peeling needed!",
          description: "You really don't have to peel the garlic - just throw the cloves in and press. So easy to clean too!",
          review_date: "2025-07-27",
          is_verified: true
        },
        {
          review_id: "R35PRUMB6EZRI7",
          author: "Karen W",
          rating: 2,
          title: "Too much force required",
          description: "Required too much force to squeeze the garlic through, especially when doing multiple cloves. My hands hurt after using it.",
          review_date: "2025-07-25",
          is_verified: true
        },
        {
          review_id: "R1V7H0DG4A7WVE",
          author: "Tom Bradley",
          rating: 5,
          title: "Great capacity",
          description: "I'm often mincing a lot of garlic at once and this handles it perfectly. No peeling required is a huge time saver.",
          review_date: "2025-07-23",
          is_verified: true
        },
        {
          review_id: "R315K5CZDKB8BS",
          author: "Lisa Chen",
          rating: 5,
          title: "Works for ginger too!",
          description: "Great for crushing ginger root as well! The no-peel feature is amazing and saves so much time.",
          review_date: "2025-07-21",
          is_verified: true
        },
        {
          review_id: "R2ZJTYPQVSP1XI",
          author: "Robert K",
          rating: 3,
          title: "Clumsy design",
          description: "Very clumsy! The ergonomics could be much better. It works but feels awkward to use.",
          review_date: "2025-07-19",
          is_verified: true
        }
      ]
    }
  };

  // Import Gorilla Grip product image
  const gorillaGripImage = new URL('@assets/OpenAI Playground 2025-08-06 at 12.44.10 (1)_1754492024658.png', import.meta.url).href;
  
  // Hardcoded garlic press product data - Product 6
  const garlicPressData6 = {
    id: 'B0DG3SL8ZN-garlic-press',
    asin: 'B0DG3SL8ZN',
    title: 'GORILLA GRIP Garlic Press and Peel Set, Heavy Duty Mincer Tool',
    mainImageUrl: gorillaGripImage,
    price: '$12.89',
    rating: 4.7,
    totalReviews: 100,
    bsr: '#6 in Garlic Presses',
    revenue: '$744 - $840',
    reviewsAnalyzed: 100,
    marketPosition: '#6 in Garlic Presses',
    keyStrength: 'Replacement for broken/old garlic press',
    mainWeakness: 'Handle breaks/snaps during use',
    reviewAnalysis: {
      totalReviewsAnalyzed: 100,
      averageRating: "4.75",
      commonComplaints: [
        {
          complaint: "Handle breaks/snaps during use",
          mention_count: 3,
          severity: "Critical",
          review_ids: ["R3KPTEAMJ28YW0", "R38MVJL4ICL8OR", "R2KBIUG9C4AQN"],
          example_quote: "Don't buy. Used very little but handle snapped"
        },
        {
          complaint: "Too much garlic gets stuck/wasted in press",
          mention_count: 2,
          severity: "Major",
          review_ids: ["R1UEM424IY142G", "R1OSRDTZL5P9Q3"],
          example_quote: "leaves a lot of garlic, stuck in the press"
        },
        {
          complaint: "Requires too much grip strength",
          mention_count: 2,
          severity: "Major",
          review_ids: ["R2KBIUG9C4AQN", "R33YIWTPYYITYT"],
          example_quote: "Few women will have the grip strength needed"
        },
        {
          complaint: "Handles are wobbly/unstable",
          mention_count: 1,
          severity: "Minor",
          review_ids: ["R1DE6OHUJUTZD4"],
          example_quote: "The handlers are wobbling"
        },
        {
          complaint: "Cleaning brush inadequate",
          mention_count: 1,
          severity: "Minor",
          review_ids: ["R1VAY3M42AOMSK"],
          example_quote: "little brush gadjet...isn't up to the job"
        }
      ],
      usagePatterns: [
        {
          usage_type: "Daily cooking and meal preparation",
          mention_count: 42,
          user_segment: "Home cooks who use garlic frequently",
          review_ids: ["R1FBYOUSY2B32E", "R1SHFAGIE4U9FB", "R1KULRAYL7W4AQ", "RHQ14WB0G5L8O", "R1T4NM8IRNXZ67", "R25BUS4SD339U1", "RZQXIW4YAXO79", "R1NO3XEWQBZX25", "R2G2BWRCZ61K2B", "R3DPP4ND3U7Z2F", "R28B2F5KZV0CMA", "RMYT0FO4SYM9S"],
          example_quote: "We use this practically every day"
        },
        {
          usage_type: "Multi-clove pressing in single operation",
          mention_count: 28,
          user_segment: "Efficiency-focused cooks",
          review_ids: ["R1SHFAGIE4U9FB", "R38OKKEEVF34YQ", "RZS277UZVX3Y1", "R3V3903JD0O89V", "R1TSZ5Z7D7TLL3", "R3RIHR8NV8ZG1X", "RY1L69WYXEWKZ", "R24C8XZBYS99KW"],
          example_quote: "I can fit 2-3 medium sized cloves"
        },
        {
          usage_type: "Alternative ingredient crushing (ginger, nuts)",
          mention_count: 5,
          user_segment: "Versatile cooks exploring beyond garlic",
          review_ids: ["RPSZTJV4S5UCH", "RLMSNEVKJLW31", "R3RIHR8NV8ZG1X"],
          example_quote: "great for crushing ginger"
        }
      ],
      purchaseReasons: [
        {
          reason: "Replacement for broken/old garlic press",
          mention_count: 11,
          customer_type: "repeat",
          review_ids: ["R1FBYOUSY2B32E", "R2795FHJT31DAY", "ROGCZL3QUOJMW", "RHQ14WB0G5L8O", "R2VVHZQ7QBBIO5", "R1OSRDTZL5P9Q3", "RTBD6OU3NS8K2", "R1UHUPXPXF3CZE", "R1TNYGZZTR8NW7", "R2KBIUG9C4AQN", "R27RYWXYNR6IU7"],
          example_quote: "I was in need of a new garlic press"
        },
        {
          reason: "Ease of use and cleaning",
          mention_count: 9,
          customer_type: "new",
          review_ids: ["R3C9AMMUUT28FW", "R1SHFAGIE4U9FB", "R1KULRAYL7W4AQ", "R25BUS4SD339U1", "R30YY3LAEN1ZPG", "R5XFIVQQC6JGJ", "R20ELUSU7S4KJV", "RMYT0FO4SYM9S", "RZS277UZVX3Y1"],
          example_quote: "Easy to use and clean"
        },
        {
          reason: "Time-saving kitchen tool",
          mention_count: 8,
          customer_type: "new",
          review_ids: ["R25BUS4SD339U1", "RMYT0FO4SYM9S", "R2ZNBHJ5ZQB5TH", "R2K8KL1QUAXVKI", "R1L9XSHCY1Y3AI", "R2XWRHL0AHNM7I", "RY1L69WYXEWKZ", "R27RYWXYNR6IU7"],
          example_quote: "total time saver"
        }
      ],
      desiredFeatures: [
        {
          feature: "Easy to clean",
          mention_count: 31,
          priority: "High",
          review_ids: ["R3C9AMMUUT28FW", "R1FBYOUSY2B32E", "R1SHFAGIE4U9FB", "R1KULRAYL7W4AQ", "R25BUS4SD339U1", "R30YY3LAEN1ZPG", "R2COM0769VHBQ5", "RLMSNEVKJLW31", "R204PTKF64D6BS", "R2MX7ZQL6JQQY7", "RKDFZ3P4R2V1M", "R3IJTERW7J0KKG", "R2K8KL1QUAXVKI", "R16ZQA6F64CAZ8", "R33YIWTPYYITYT", "RQG7PUUM4MRU9", "RHQ14WB0G5L8O", "RTBD6OU3NS8K2", "ROGCZL3QUOJMW", "R5XFIVQQC6JGJ", "R1OSRDTZL5P9Q3", "R3TT79R4B03WA7", "R27SHXEWWFK4BT", "R2KBIUG9C4AQN", "R27RYWXYNR6IU7"],
          benefit: "Saves time and effort in cleanup, making the tool more convenient for frequent use"
        },
        {
          feature: "Longer/bigger handles for better grip and leverage",
          mention_count: 5,
          priority: "High",
          review_ids: ["RPSZTJV4S5UCH", "R1VAY3M42AOMSK", "R3V3903JD0O89V", "R2KBIUG9C4AQN", "R27RYWXYNR6IU7"],
          benefit: "Provides more comfortable use and requires less force, especially beneficial for users with smaller hands or arthritis"
        },
        {
          feature: "Deeper garlic chamber/cup",
          mention_count: 4,
          priority: "Medium",
          review_ids: ["RPSZTJV4S5UCH", "R1SHFAGIE4U9FB", "R225PVUQCGVLYC", "R1O4QGV5P5CNP1"],
          benefit: "Allows for processing more garlic cloves at once, increasing efficiency"
        }
      ],
      summary: {
        top_complaint: "Handle breaks/snaps during use",
        main_usage: "Daily cooking and meal preparation",
        key_purchase_driver: "Replacement for broken/old garlic press",
        critical_improvement: "Easy to clean"
      }
    },
    referencedReviews: {
      count: 61,
      reviewIds: ["R3KPTEAMJ28YW0", "R38MVJL4ICL8OR", "R2KBIUG9C4AQN", "R1UEM424IY142G", "R1OSRDTZL5P9Q3", "R33YIWTPYYITYT", "R1DE6OHUJUTZD4", "R1VAY3M42AOMSK", "R1FBYOUSY2B32E", "R1SHFAGIE4U9FB", "R1KULRAYL7W4AQ", "RHQ14WB0G5L8O", "R1T4NM8IRNXZ67", "R25BUS4SD339U1", "RZQXIW4YAXO79", "R1NO3XEWQBZX25", "R2G2BWRCZ61K2B", "R3DPP4ND3U7Z2F", "R28B2F5KZV0CMA", "RMYT0FO4SYM9S", "R38OKKEEVF34YQ", "RZS277UZVX3Y1", "R3V3903JD0O89V", "R1TSZ5Z7D7TLL3", "R3RIHR8NV8ZG1X", "RY1L69WYXEWKZ", "R24C8XZBYS99KW", "RPSZTJV4S5UCH", "RLMSNEVKJLW31", "R2795FHJT31DAY", "ROGCZL3QUOJMW", "R2VVHZQ7QBBIO5", "RTBD6OU3NS8K2", "R1UHUPXPXF3CZE", "R1TNYGZZTR8NW7", "R27RYWXYNR6IU7", "R3C9AMMUUT28FW", "R30YY3LAEN1ZPG", "R5XFIVQQC6JGJ", "R20ELUSU7S4KJV", "R2ZNBHJ5ZQB5TH", "R2K8KL1QUAXVKI", "R1L9XSHCY1Y3AI", "R2XWRHL0AHNM7I", "R2COM0769VHBQ5", "R204PTKF64D6BS", "R2MX7ZQL6JQQY7", "RKDFZ3P4R2V1M", "R3IJTERW7J0KKG", "R16ZQA6F64CAZ8", "RQG7PUUM4MRU9", "R3TT79R4B03WA7", "R27SHXEWWFK4BT", "R225PVUQCGVLYC", "R1O4QGV5P5CNP1"],
      reviews: [
        {
          review_id: "R3C9AMMUUT28FW",
          author: "C.Barefield",
          rating: 5,
          title: "Very good",
          description: "Easy to use and clean. Love the peeler!",
          review_date: "2025-08-04",
          is_verified: true
        },
        {
          review_id: "R1FBYOUSY2B32E",
          author: "Debra T Jones",
          rating: 5,
          title: "Super Garlic Press",
          description: "I was in need of a new garlic press. This one fit the need perfectly. The handle is comfortable and the garlic peeler is a great bonus.",
          review_date: "2025-08-04",
          is_verified: true
        },
        {
          review_id: "R3KPTEAMJ28YW0",
          author: "Unhappy Customer",
          rating: 1,
          title: "Handle snapped",
          description: "Don't buy. Used very little but handle snapped. Now it's useless and can't return it.",
          review_date: "2025-08-01",
          is_verified: true
        },
        {
          review_id: "R1SHFAGIE4U9FB",
          author: "Kitchen Enthusiast",
          rating: 5,
          title: "Perfect for daily use",
          description: "We use this practically every day. I can fit 2-3 medium sized cloves and it's easy to clean afterward.",
          review_date: "2025-07-30",
          is_verified: true
        },
        {
          review_id: "R1UEM424IY142G",
          author: "Home Cook",
          rating: 3,
          title: "Works but wastes garlic",
          description: "It works okay but leaves a lot of garlic stuck in the press, which is wasteful.",
          review_date: "2025-07-28",
          is_verified: true
        },
        {
          review_id: "R33YIWTPYYITYT",
          author: "Sarah M",
          rating: 2,
          title: "Too hard to squeeze",
          description: "Few women will have the grip strength needed to use this effectively. Very disappointed.",
          review_date: "2025-07-26",
          is_verified: true
        },
        {
          review_id: "RPSZTJV4S5UCH",
          author: "Gourmet Chef",
          rating: 5,
          title: "Great for ginger too!",
          description: "Not just for garlic - great for crushing ginger as well! The longer handles give good leverage.",
          review_date: "2025-07-24",
          is_verified: true
        },
        {
          review_id: "R25BUS4SD339U1",
          author: "Time Saver",
          rating: 5,
          title: "Total time saver",
          description: "Total time saver in the kitchen. Easy to use and clean. Use it for daily meal prep.",
          review_date: "2025-07-22",
          is_verified: true
        }
      ]
    },
    rawReviews: {
      reviews: [
        {
          review_id: "R3C9AMMUUT28FW",
          author: "C.Barefield",
          rating: 5,
          title: "Very good",
          description: "Easy to use and clean. Love the peeler!",
          review_date: "2025-08-04",
          is_verified: true
        },
        {
          review_id: "R1FBYOUSY2B32E",
          author: "Debra T Jones",
          rating: 5,
          title: "Super Garlic Press",
          description: "I was in need of a new garlic press. This one fit the need perfectly. The handle is comfortable and the garlic peeler is a great bonus.",
          review_date: "2025-08-04",
          is_verified: true
        },
        {
          review_id: "R3KPTEAMJ28YW0",
          author: "Unhappy Customer",
          rating: 1,
          title: "Handle snapped",
          description: "Don't buy. Used very little but handle snapped. Now it's useless and can't return it.",
          review_date: "2025-08-01",
          is_verified: true
        },
        {
          review_id: "R1SHFAGIE4U9FB",
          author: "Kitchen Enthusiast",
          rating: 5,
          title: "Perfect for daily use",
          description: "We use this practically every day. I can fit 2-3 medium sized cloves and it's easy to clean afterward.",
          review_date: "2025-07-30",
          is_verified: true
        },
        {
          review_id: "R1UEM424IY142G",
          author: "Home Cook",
          rating: 3,
          title: "Works but wastes garlic",
          description: "It works okay but leaves a lot of garlic stuck in the press, which is wasteful.",
          review_date: "2025-07-28",
          is_verified: true
        },
        {
          review_id: "R33YIWTPYYITYT",
          author: "Sarah M",
          rating: 2,
          title: "Too hard to squeeze",
          description: "Few women will have the grip strength needed to use this effectively. Very disappointed.",
          review_date: "2025-07-26",
          is_verified: true
        },
        {
          review_id: "RPSZTJV4S5UCH",
          author: "Gourmet Chef",
          rating: 5,
          title: "Great for ginger too!",
          description: "Not just for garlic - great for crushing ginger as well! The longer handles give good leverage.",
          review_date: "2025-07-24",
          is_verified: true
        },
        {
          review_id: "R25BUS4SD339U1",
          author: "Time Saver",
          rating: 5,
          title: "Total time saver",
          description: "Total time saver in the kitchen. Easy to use and clean. Use it for daily meal prep.",
          review_date: "2025-07-22",
          is_verified: true
        }
      ]
    }
  };

  // Use all six hardcoded garlic press data products
  const productsFromAnalyses = React.useMemo(() => {
    return [garlicPressData1, garlicPressData2, garlicPressData3, garlicPressData4, garlicPressData5, garlicPressData6];
  }, []);
  
  // State management for tabs and product selection
  const [activeProductTab, setActiveProductTab] = useState(0);
  
  // Product data state - using real data from API
  const productData = productsFromAnalyses;
  const currentProduct = productData[activeProductTab] || productData[0];
  
  // Use actual analysis object for the current product
  const currentProductAnalysis = currentProduct ? {
    asin: currentProduct.asin,
    results: currentProduct.results || {
      rawReviews: {
        reviews: {}
      }
    },
    referencedReviews: currentProduct.referencedReviews
  } : null;
  


  // Analysis Summary Component
  function AnalysisSummary({ reviewAnalysis }: { reviewAnalysis?: any }) {
    if (!reviewAnalysis) {
      return null;
    }

    const summary = reviewAnalysis.summary || {
      top_complaint: reviewAnalysis.complaints?.[0]?.complaint,
      main_usage: reviewAnalysis.usage_patterns?.[0]?.usage_type,
      key_purchase_driver: reviewAnalysis.purchase_reasons?.[0]?.reason,
      critical_improvement: reviewAnalysis.desired_features?.[0]?.feature
    };

    return (
      <Card className="border-keplo-accent/30 bg-gradient-to-r from-keplo-accent/20 to-orange-950/20 mb-6">
        <CardHeader>
          <CardTitle className="text-keplo-accent flex items-center space-x-2">
            <BarChart3 className="w-5 h-5" />
            <span>Analysis Summary</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {summary.top_complaint && (
              <div className="bg-red-950/20 border border-red-400/30 rounded-lg p-4">
                <h4 className="text-red-400 font-semibold mb-2 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" />
                  Top Complaint
                </h4>
                <p className="text-red-200 text-sm">{summary.top_complaint}</p>
              </div>
            )}
            {summary.main_usage && (
              <div className="bg-blue-950/20 border border-blue-400/30 rounded-lg p-4">
                <h4 className="text-blue-400 font-semibold mb-2 flex items-center gap-2">
                  <Activity className="w-4 h-4" />
                  Main Usage
                </h4>
                <p className="text-blue-200 text-sm">{summary.main_usage}</p>
              </div>
            )}
            {summary.key_purchase_driver && (
              <div className="bg-green-950/20 border border-green-400/30 rounded-lg p-4">
                <h4 className="text-green-400 font-semibold mb-2 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" />
                  Key Purchase Driver
                </h4>
                <p className="text-green-200 text-sm">{summary.key_purchase_driver}</p>
              </div>
            )}
            {summary.critical_improvement && (
              <div className="bg-purple-950/20 border border-purple-400/30 rounded-lg p-4">
                <h4 className="text-purple-400 font-semibold mb-2 flex items-center gap-2">
                  <Target className="w-4 h-4" />
                  Critical Improvement
                </h4>
                <p className="text-purple-200 text-sm">{summary.critical_improvement}</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  // Component for Product Header
  function ProductHeader({ product }: { product: any }) {
    return (
      <Card className="border-purple-400/30 bg-surface-low dark:bg-black/50 mb-6">
        <CardContent className="p-4 sm:p-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 sm:gap-6">
            {/* Product Image */}
            <div className="md:col-span-1">
              <div className="w-full aspect-square bg-purple-950/20 rounded-lg border border-purple-400/30 flex items-center justify-center overflow-hidden">
                {product?.mainImageUrl ? (
                  <img 
                    src={product.mainImageUrl} 
                    alt={product.title}
                    className="w-full h-full object-cover rounded-lg"
                  />
                ) : (
                  <Package className="w-16 h-16 text-purple-400" />
                )}
              </div>
            </div>
            
            {/* Product Info */}
            <div className="md:col-span-3">
              <div className="flex items-start justify-between mb-2">
                <h1 className="text-lg sm:text-2xl font-bold text-on-surface flex-1">{product?.title || "Product Analysis"}</h1>
                {product?.asin && (
                  <a
                    href={`https://amazon.com/dp/${product.asin}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white flex items-center space-x-2 px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200 hover:scale-105 ml-4 flex-shrink-0"
                    style={{ background: 'var(--keplo-btn-purple)' }}
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>View on Amazon</span>
                  </a>
                )}
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mt-4">
                <div className="text-center p-2 sm:p-3 bg-purple-950/20 rounded-lg border border-purple-400/30">
                  <div className="text-lg sm:text-2xl font-bold text-purple-400">{product?.rating || "N/A"}</div>
                  <div className="text-sm text-purple-300">Rating</div>
                </div>
                <div className="text-center p-2 sm:p-3 bg-purple-950/20 rounded-lg border border-purple-400/30">
                  <div className="text-lg sm:text-2xl font-bold text-purple-400">{product?.totalReviews || "N/A"}</div>
                  <div className="text-sm text-purple-300">Reviews Analyzed</div>
                </div>
                <div className="text-center p-2 sm:p-3 bg-purple-950/20 rounded-lg border border-purple-400/30">
                  <div className="text-lg sm:text-2xl font-bold text-purple-400">{product?.price || "N/A"}</div>
                  <div className="text-sm text-purple-300">Price</div>
                </div>
                <div className="text-center p-2 sm:p-3 bg-purple-950/20 rounded-lg border border-purple-400/30">
                  <div className="text-lg sm:text-2xl font-bold text-purple-400">{product?.bsr || "N/A"}</div>
                  <div className="text-sm text-purple-300">BSR</div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Analysis Summary Component
  function AnalysisSummary({ reviewAnalysis }: { reviewAnalysis: any }) {
    if (!reviewAnalysis) return null;

    return (
      <Card className="border-purple-400/30 bg-surface-low dark:bg-black/50 mb-6">
        <CardHeader>
          <CardTitle className="text-purple-400 flex items-center space-x-2">
            <BarChart3 className="w-5 h-5" />
            <span>Analysis Summary</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-red-950/20 rounded-lg border border-red-400/30">
              <h4 className="text-red-400 font-medium mb-2">Top Complaint</h4>
              <p className="text-red-300 text-sm">{reviewAnalysis.summary?.top_complaint || 'No data available'}</p>
            </div>
            <div className="p-4 bg-blue-950/20 rounded-lg border border-blue-400/30">
              <h4 className="text-blue-400 font-medium mb-2">Main Usage</h4>
              <p className="text-blue-300 text-sm">{reviewAnalysis.summary?.main_usage || 'No data available'}</p>
            </div>
            <div className="p-4 bg-green-950/20 rounded-lg border border-green-400/30">
              <h4 className="text-green-400 font-medium mb-2">Key Purchase Driver</h4>
              <p className="text-green-300 text-sm">{reviewAnalysis.summary?.key_purchase_driver || 'No data available'}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Product Tabs Component - Redesigned with DIV elements
  function ProductTabs({ products, activeTab, onTabChange }: { 
    products: any[], 
    activeTab: number, 
    onTabChange: (index: number) => void 
  }) {
    if (products.length <= 1) return null;

    const CustomTabDiv = ({ product, index, isActive, onClick }: any) => {
      const [isHovered, setIsHovered] = useState(false);
      
      const divStylesActive = `
        position: relative;
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 16px;
        border-radius: 6px;
        font-weight: 500;
        font-size: 14px;
        white-space: nowrap;
        min-width: fit-content;
        cursor: pointer;
        transition: all 0.2s ease;
        font-family: Inter, sans-serif;
        background: rgb(14, 165, 233);
        color: rgb(255, 255, 255);
        box-shadow: 0 2px 8px rgba(14, 165, 233, 0.3);
      `;
      
      const divStylesInactive = `
        position: relative;
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 16px;
        border-radius: 6px;
        font-weight: 500;
        font-size: 14px;
        white-space: nowrap;
        min-width: fit-content;
        cursor: pointer;
        transition: all 0.2s ease;
        font-family: Inter, sans-serif;
        background: ${isHovered ? 'rgba(14, 165, 233, 0.15)' : 'transparent'};
        color: ${isHovered ? 'rgb(255, 255, 255)' : 'rgb(100, 116, 139)'};
      `;

      return (
        <div
          style={{}}
          onClick={() => onClick(index)}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          <style>{`
            .product-tab-${index}-${isActive ? 'active' : 'inactive'} {
              ${isActive ? divStylesActive : divStylesInactive}
            }
          `}</style>
          <div className={`product-tab-${index}-${isActive ? 'active' : 'inactive'}`}>
            <span>
              {product.title?.split(' ').slice(0, 3).join(' ') || `Product ${index + 1}`}
            </span>
          </div>
        </div>
      );
    };

    return (
      <div style={{ marginBottom: '24px' }}>
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          overflowX: 'auto',
          gap: '8px',
          padding: '8px',
          backgroundColor: 'rgba(30, 41, 59, 0.4)',
          borderRadius: '8px',
          border: '1px solid rgba(148, 163, 184, 0.2)'
        }}>
          {products.map((product, index) => (
            <CustomTabDiv
              key={product.id || product.asin || index}
              product={product}
              index={index}
              isActive={activeTab === index}
              onClick={onTabChange}
            />
          ))}
        </div>
      </div>
    );
  }

  // Customer Feedback Tabs Component - Redesigned with DIV elements
  function CustomerFeedbackTabs({ reviewAnalysis, analysis }: { reviewAnalysis: any, analysis?: any }) {
    const [activeCustomerTab, setActiveCustomerTab] = useState("complaints");
    
    // Create unique identifier for this instance
    const instanceId = analysis?.asin || activeTab || 'default';

    // Reset active tab when analysis changes (product switches)
    useEffect(() => {
      setActiveCustomerTab("complaints");
    }, [analysis?.asin, activeTab]);

    const customerTabs = [
      { id: "complaints", name: "Complaints", icon: AlertTriangle },
      { id: "usage", name: "Usage Patterns", icon: Users },
      { id: "purchase", name: "Purchase Reasons", icon: Heart },
      { id: "features", name: "Desired Features", icon: Lightbulb },
      { id: "reviews", name: "Reviews", icon: FileText }
    ];

    const renderCustomerContent = () => {
      // Force fresh rendering with unique keys
      const contentKey = `${instanceId}-${activeCustomerTab}`;
      

      
      switch (activeCustomerTab) {
        case "complaints":
          return <ComplaintsGrid key={contentKey} complaints={reviewAnalysis?.commonComplaints || reviewAnalysis?.complaints || []} analysis={analysis} />;
        case "usage":
          return <UsagePatternsGrid key={contentKey} patterns={reviewAnalysis?.usagePatterns || reviewAnalysis?.usage_patterns || []} analysis={analysis} />;
        case "purchase":
          return <PurchaseReasonsGrid key={contentKey} reasons={reviewAnalysis?.purchaseReasons || reviewAnalysis?.purchase_reasons || []} analysis={analysis} />;
        case "features":
          return <DesiredFeaturesGrid key={contentKey} features={reviewAnalysis?.desiredFeatures || reviewAnalysis?.desired_features || []} analysis={analysis} />;
        case "reviews":
          return <ReviewsGrid key={contentKey} reviews={analysis?.referencedReviews?.reviews || []} analysis={analysis} />;
        default:
          return <ComplaintsGrid key={contentKey} complaints={reviewAnalysis?.commonComplaints || reviewAnalysis?.complaints || []} analysis={analysis} />;
      }
    };

    const FeedbackTabDiv = ({ tab, isActive, onClick }: any) => {
      const [isHovered, setIsHovered] = useState(false);
      const IconComponent = tab.icon;
      
      const divStylesActive = `
        position: relative;
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 10px 12px;
        border-radius: 6px;
        font-weight: 500;
        font-size: 14px;
        white-space: nowrap;
        min-width: fit-content;
        min-height: 44px;
        cursor: pointer;
        transition: all 0.2s ease;
        font-family: Inter, sans-serif;
        background: rgb(14, 165, 233);
        color: rgb(255, 255, 255);
        box-shadow: 0 2px 8px rgba(14, 165, 233, 0.3);
      `;
      
      const divStylesInactive = `
        position: relative;
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 10px 12px;
        border-radius: 6px;
        font-weight: 500;
        font-size: 14px;
        white-space: nowrap;
        min-width: fit-content;
        min-height: 44px;
        cursor: pointer;
        transition: all 0.2s ease;
        font-family: Inter, sans-serif;
        background: ${isHovered ? 'rgba(14, 165, 233, 0.2)' : 'transparent'};
        color: ${isHovered ? 'rgb(255, 255, 255)' : 'rgb(100, 116, 139)'};
      `;

      return (
        <div
          onClick={() => onClick(tab.id)}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          <style>{`
            .feedback-tab-${instanceId}-${tab.id}-${isActive ? 'active' : 'inactive'} {
              ${isActive ? divStylesActive : divStylesInactive}
            }
          `}</style>
          <div className={`feedback-tab-${instanceId}-${tab.id}-${isActive ? 'active' : 'inactive'}`}>
            <IconComponent style={{ width: '16px', height: '16px' }} />
            <span className="hidden sm:inline">{tab.name}</span>
            <span className="inline sm:hidden">{tab.id === 'complaints' ? 'Complaints' : tab.id === 'usage' ? 'Usage' : tab.id === 'purchase' ? 'Purchase' : tab.id === 'features' ? 'Features' : 'Reviews'}</span>
          </div>
        </div>
      );
    };

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        <div className="flex sm:justify-center overflow-x-auto gap-1.5 sm:gap-2 p-2 scrollbar-hide" style={{
          backgroundColor: 'rgba(55, 48, 163, 0.25)',
          borderRadius: '8px',
          border: '1px solid rgba(129, 140, 248, 0.3)',
          WebkitOverflowScrolling: 'touch'
        }}>
          {customerTabs.map((tab) => (
            <FeedbackTabDiv
              key={tab.id}
              tab={tab}
              isActive={activeCustomerTab === tab.id}
              onClick={setActiveCustomerTab}
            />
          ))}
        </div>
        
        <div>
          {renderCustomerContent()}
        </div>
      </div>
    );
  }

  // Robust Data Transformation and Validation System
  const validateMentionData = (item: any, itemType: string) => {
    const mentionCount = item.mention_count || 0;
    const reviewIds = item.review_ids || [];
    const actualCount = reviewIds.length;
    
    if (mentionCount !== actualCount) {
      console.warn(`❌ Data integrity issue in ${itemType}:`, {
        expected: mentionCount,
        actual: actualCount,
        item: item.complaint || item.usage_type || item.reason || item.feature,
        reviewIds
      });
      return { isValid: false, mentionCount, actualCount, reviewIds };
    }
    
    return { isValid: true, mentionCount, actualCount, reviewIds };
  };

  // Comprehensive Analysis Data Validator
  const validateAnalysisIntegrity = (analysisData: any) => {
    if (!analysisData || !analysisData.reviewAnalysis) {
      return { isValid: false, issues: ['No analysis data provided'] };
    }

    const issues: string[] = [];
    const stats = {
      totalItems: 0,
      validItems: 0,
      totalMentions: 0,
      totalReviewIds: 0,
      uniqueReviewIds: new Set<string>(),
      availableReviews: 0
    };

    const reviewAnalysis = analysisData.reviewAnalysis;
    const availableReviews = analysisData.referencedReviews?.reviews || [];
    stats.availableReviews = Array.isArray(availableReviews) ? availableReviews.length : 0;

    // Validate each section - check both camelCase and snake_case formats
    const sections = [
      { name: 'complaints', data: reviewAnalysis.commonComplaints || reviewAnalysis.complaints },
      { name: 'usage_patterns', data: reviewAnalysis.usagePatterns || reviewAnalysis.usage_patterns },
      { name: 'purchase_reasons', data: reviewAnalysis.purchaseReasons || reviewAnalysis.purchase_reasons },
      { name: 'desired_features', data: reviewAnalysis.desiredFeatures || reviewAnalysis.desired_features }
    ];

    sections.forEach(section => {
      if (Array.isArray(section.data)) {
        section.data.forEach((item: any, index: number) => {
          stats.totalItems++;
          const validation = validateMentionData(item, section.name);
          
          if (validation.isValid) {
            stats.validItems++;
          } else {
            issues.push(`${section.name}[${index}]: Expected ${validation.mentionCount} mentions, got ${validation.actualCount} review IDs`);
          }
          
          stats.totalMentions += validation.mentionCount;
          stats.totalReviewIds += validation.actualCount;
          validation.reviewIds.forEach((id: string) => stats.uniqueReviewIds.add(id));
        });
      }
    });

    return {
      isValid: issues.length === 0,
      issues,
      stats: {
        ...stats,
        uniqueReviewIdsCount: stats.uniqueReviewIds.size
      }
    };
  };

  // Enhanced Review Data Processing System
  const buildReviewLookup = (analysisData: any) => {
    const reviewLookup: { [key: string]: any } = {};
    
    // PRIMARY SOURCE: Fetch reviews from the Reviews tab data source first
    // This ensures consistency across all tabs
    const reviewsSources = [
      analysisData?.referencedReviews?.reviews,   // PRIMARY: Reviews tab data source
      analysisData?.results?.rawReviews?.reviews, // Fallback 1: results.rawReviews.reviews
      analysisData?.rawReviews?.reviews,          // Fallback 2: rawReviews.reviews
      analysisData?.results?.reviews,             // Fallback 3: Alternative structure
      analysisData?.reviews                       // Fallback 4: Direct reviews array
    ];
    
    let reviewsData = null;
    for (const source of reviewsSources) {
      if (source) {
        if (Array.isArray(source)) {
          reviewsData = source;
          break;
        } else if (typeof source === 'object' && Object.keys(source).length > 0) {
          // Convert object of reviews to array
          reviewsData = Object.values(source);
          break;
        }
      }
    }
    
    if (reviewsData && Array.isArray(reviewsData)) {
      reviewsData.forEach((review: any) => {
        if (review && (review.review_id || review.id)) {
          const reviewId = review.review_id || review.id;
          reviewLookup[reviewId] = {
            id: reviewId,
            author: review.author || 'Anonymous',
            rating: review.rating || 5,
            title: review.title || 'Review',
            description: review.description || review.body || 'No description available',
            review_date: review.review_date || new Date().toISOString().split('T')[0],
            place: review.place || 'Unknown',
            is_verified: review.is_verified || review.verified || false,
            helpful_count: review.helpful_count || 0,
            variation_details: review.variation_details || null
          };
        }
      });
    }
    
    console.log(`📊 Fetched ${Object.keys(reviewLookup).length} reviews from Reviews tab data`);
    return reviewLookup;
  };

  // ReviewCarousel Component Definition - Uses robust data transformation
  const ReviewCarousel = ({ reviewIds, variant = "default", analysisData, itemData }: { 
    reviewIds: string[], 
    variant?: string, 
    analysisData?: any,
    itemData?: any 
  }) => {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isExpanded, setIsExpanded] = useState(false);

    if (!reviewIds || reviewIds.length === 0) {
      return null;
    }

    // Validate data integrity
    if (itemData) {
      const validation = validateMentionData(itemData, 'review_carousel');
      if (!validation.isValid) {
        console.warn(`🔍 Mention count mismatch: Expected ${validation.mentionCount}, got ${validation.actualCount} review IDs`);
      }
    }

    // Build comprehensive review lookup from authentic data
    const reviewLookup = buildReviewLookup(analysisData);
    
    // Filter to only valid review IDs that exist in authentic data
    const validReviewIds = reviewIds.filter(id => reviewLookup[id]);
    const missingIds = reviewIds.filter(id => !reviewLookup[id]);
    
    if (missingIds.length > 0) {
      console.warn(`❌ Missing review data for IDs:`, missingIds);
    }
    
    if (validReviewIds.length === 0) {
      return (
        <div className="mt-3 p-3 rounded-lg border border-surface-bright/20 bg-surface-base/20">
          <p className="text-on-surface-variant text-xs">
            No authentic review data available 
            {missingIds.length > 0 && ` (${missingIds.length} reviews missing from dataset)`}
          </p>
        </div>
      );
    }

    const currentReviewId = validReviewIds[currentIndex];
    const review = reviewLookup[currentReviewId];

    const nextReview = () => {
      setCurrentIndex((prev) => (prev + 1) % validReviewIds.length);
    };

    const prevReview = () => {
      setCurrentIndex((prev) => (prev - 1 + validReviewIds.length) % validReviewIds.length);
    };

    const getVariantClasses = () => {
      switch (variant) {
        case "red":
          return {
            container: "bg-red-950/20 border-red-400/30",
            text: "text-red-200",
            accent: "text-red-400",
            button: "text-red-400 hover:text-red-300"
          };
        case "blue":
          return {
            container: "bg-blue-950/20 border-blue-400/30",
            text: "text-blue-200",
            accent: "text-blue-400", 
            button: "text-blue-400 hover:text-blue-300"
          };
        case "green":
          return {
            container: "bg-green-950/20 border-green-400/30",
            text: "text-green-200",
            accent: "text-green-400",
            button: "text-green-400 hover:text-green-300"
          };
        case "yellow":
          return {
            container: "bg-keplo-accent/20 border-keplo-accent/30",
            text: "text-keplo-accent",
            accent: "text-keplo-accent",
            button: "text-keplo-accent hover:text-keplo-accent"
          };
        default:
          return {
            container: "bg-surface-lowest/20",
            text: "text-on-surface",
            accent: "text-on-surface-variant",
            button: "text-on-surface-variant hover:text-on-surface"
          };
      }
    };

    const classes = getVariantClasses();

    return (
      <div className={`mt-3 p-3 rounded-lg border ${classes.container}`}>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-2">
            <MessageSquare className={`w-4 h-4 ${classes.accent}`} />
            <span className={`text-sm font-medium ${classes.accent}`}>
              Review {currentIndex + 1} of {validReviewIds.length}
            </span>
            <span className={`text-xs ${classes.text} opacity-60`}>
              (from Reviews tab)
            </span>
          </div>
          {validReviewIds.length > 1 && (
            <div className="flex items-center space-x-1">
              <button
                onClick={prevReview}
                className={`p-1 rounded ${classes.button} transition-colors`}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={nextReview}
                className={`p-1 rounded ${classes.button} transition-colors`}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
        
        <div className="space-y-2">
          <div className="flex items-center space-x-2">
            <span className={`text-sm font-medium ${classes.text}`}>{review.author}</span>
            <div className="flex items-center space-x-1">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className={`w-3 h-3 ${
                    i < review.rating ? 'text-keplo-accent fill-current' : 'text-on-surface-variant'
                  }`}
                />
              ))}
            </div>
            <span className={`text-xs ${classes.text}`}>{review.review_date}</span>
          </div>
          
          <h4 className={`text-sm font-medium ${classes.text}`}>
            {review.title}
          </h4>
          
          <div className={`text-sm ${classes.text}`}>
            {isExpanded ? (
              <div>
                <p>{review.description}</p>
                <button
                  onClick={() => setIsExpanded(false)}
                  className={`mt-1 text-xs ${classes.button} hover:underline`}
                >
                  Show less
                </button>
              </div>
            ) : (
              <div>
                <p>
                  {review.description.length > 100
                    ? `${review.description.substring(0, 100)}...`
                    : review.description}
                </p>
                {review.description.length > 100 && (
                  <button
                    onClick={() => setIsExpanded(true)}
                    className={`mt-1 text-xs ${classes.button} hover:underline`}
                  >
                    Show more
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Debug: Show Review ID */}
          <div className="pt-2 border-t border-surface-bright/20">
            <span className={`text-xs ${classes.accent} font-mono opacity-75`}>ID: {currentReviewId}</span>
          </div>
        </div>
      </div>
    );
  };

  // Component for Complaints
  function ComplaintsGrid({ complaints, analysis }: { complaints: any[], analysis?: any }) {
    if (!complaints || complaints.length === 0) {
      return (
        <div className="text-center py-8">
          <AlertTriangle className="w-12 h-12 mx-auto mb-4 text-red-400" />
          <p className="text-purple-300">No complaints data available</p>
        </div>
      );
    }

    const getSeverityColor = (severity: string) => {
      switch (severity?.toLowerCase()) {
        case 'critical': return 'text-red-400 border-red-400/50 bg-red-950/30';
        case 'major': return 'text-orange-400 border-orange-400/50 bg-orange-950/30';
        case 'minor': return 'text-keplo-accent border-keplo-accent/50 bg-keplo-accent/30';
        default: return 'text-on-surface-variant/50 bg-surface-lowest/30';
      }
    };

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {complaints.map((complaint, index) => (
          <div key={index} className="bg-red-950/20 border border-red-400/20 rounded-lg p-5 hover:bg-red-950/30 transition-colors">
            <div className="flex items-start mb-3">
              <AlertTriangle className="w-5 h-5 mr-3 mt-1 text-red-400 flex-shrink-0" />
              <div className="flex-1">
                <h3 className="text-on-surface text-lg font-bold leading-tight mb-2">
                  {complaint.complaint || complaint}
                </h3>
                <div className="flex items-center space-x-4 mb-2">
                  {(complaint.mention_count || complaint.review_ids) && (
                    <div className="flex items-center space-x-2">
                      <MessageSquare className="w-4 h-4 text-red-400" />
                      {(() => {
                        const validation = validateMentionData(complaint, 'complaint');
                        const displayCount = validation.actualCount;
                        const isValid = validation.isValid;
                        return (
                          <span className={`text-sm font-medium ${isValid ? 'text-red-300' : 'text-orange-300'}`}>
                            {displayCount} mention{displayCount !== 1 ? 's' : ''}
                            {!isValid && ` (expected ${validation.mentionCount})`}
                          </span>
                        );
                      })()}
                    </div>
                  )}
                  {complaint.severity && (
                    <Badge className={`${getSeverityColor(complaint.severity)} text-xs px-2 py-1`}>
                      {complaint.severity}
                    </Badge>
                  )}
                </div>
                {complaint.example_quote && (
                  <blockquote className="text-sm italic text-red-200 border-l-2 border-red-400/30 pl-3 mt-3">
                    "{complaint.example_quote}"
                  </blockquote>
                )}
                {complaint.review_ids && (
                  <ReviewCarousel 
                    reviewIds={complaint.review_ids} 
                    variant="red"
                    analysisData={analysis}
                    itemData={complaint}
                  />
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  // Component for Usage Patterns
  function UsagePatternsGrid({ patterns, analysis }: { patterns: any[], analysis?: any }) {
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
                  {pattern.usage_type || pattern}
                </h3>
                <div className="flex items-center space-x-4 mb-2">
                  {(pattern.mention_count || pattern.review_ids) && (
                    <div className="flex items-center space-x-2">
                      <MessageSquare className="w-4 h-4 text-blue-400" />
                      {(() => {
                        const validation = validateMentionData(pattern, 'usage_pattern');
                        const displayCount = validation.actualCount;
                        const isValid = validation.isValid;
                        return (
                          <span className={`text-sm font-medium ${isValid ? 'text-blue-300' : 'text-orange-300'}`}>
                            {displayCount} mention{displayCount !== 1 ? 's' : ''}
                            {!isValid && ` (expected ${validation.mentionCount})`}
                          </span>
                        );
                      })()}
                    </div>
                  )}
                  {pattern.user_segment && (
                    <Badge className="bg-blue-950/30 text-blue-300 border-blue-400/50 text-xs px-2 py-1">
                      {pattern.user_segment}
                    </Badge>
                  )}
                </div>
                {pattern.example_quote && (
                  <blockquote className="text-sm italic text-blue-200 border-l-2 border-blue-400/30 pl-3 mt-3">
                    "{pattern.example_quote}"
                  </blockquote>
                )}
                {pattern.review_ids && (
                  <ReviewCarousel 
                    reviewIds={pattern.review_ids} 
                    variant="blue"
                    analysisData={analysis}
                    itemData={pattern}
                  />
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  // Component for Purchase Reasons
  function PurchaseReasonsGrid({ reasons, analysis }: { reasons: any[], analysis?: any }) {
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
                  {reason.reason || reason}
                </h3>
                <div className="flex items-center space-x-4 mb-2">
                  {(reason.mention_count || reason.review_ids) && (
                    <div className="flex items-center space-x-2">
                      <MessageSquare className="w-4 h-4 text-green-400" />
                      {(() => {
                        const validation = validateMentionData(reason, 'purchase_reason');
                        const displayCount = validation.actualCount;
                        const isValid = validation.isValid;
                        return (
                          <span className={`text-sm font-medium ${isValid ? 'text-green-300' : 'text-orange-300'}`}>
                            {displayCount} mention{displayCount !== 1 ? 's' : ''}
                            {!isValid && ` (expected ${validation.mentionCount})`}
                          </span>
                        );
                      })()}
                    </div>
                  )}
                  {reason.customer_type && (
                    <Badge className="bg-green-950/30 text-green-300 border-green-400/50 text-xs px-2 py-1">
                      {reason.customer_type}
                    </Badge>
                  )}
                </div>
                {reason.example_quote && (
                  <blockquote className="text-sm italic text-green-200 border-l-2 border-green-400/30 pl-3 mt-3">
                    "{reason.example_quote}"
                  </blockquote>
                )}
                {reason.review_ids && (
                  <ReviewCarousel 
                    reviewIds={reason.review_ids} 
                    variant="green"
                    analysisData={analysis}
                    itemData={reason}
                  />
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  // Component for Desired Features
  function DesiredFeaturesGrid({ features, analysis }: { features: any[], analysis?: any }) {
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
                  {feature.feature || feature}
                </h3>
                <div className="flex items-center space-x-4 mb-2">
                  {(feature.mention_count || feature.review_ids) && (
                    <div className="flex items-center space-x-2">
                      <MessageSquare className="w-4 h-4 text-keplo-accent" />
                      {(() => {
                        const validation = validateMentionData(feature, 'desired_feature');
                        const displayCount = validation.actualCount;
                        const isValid = validation.isValid;
                        return (
                          <span className={`text-sm font-medium ${isValid ? 'text-keplo-accent' : 'text-orange-300'}`}>
                            {displayCount} mention{displayCount !== 1 ? 's' : ''}
                            {!isValid && ` (expected ${validation.mentionCount})`}
                          </span>
                        );
                      })()}
                    </div>
                  )}
                  {feature.priority && (
                    <Badge className="bg-keplo-accent/30 text-keplo-accent border-keplo-accent/50 text-xs px-2 py-1">
                      {feature.priority}
                    </Badge>
                  )}
                </div>
                {feature.benefit && (
                  <p className="text-keplo-accent text-sm mb-3">
                    <span className="font-medium">Benefit:</span> {feature.benefit}
                  </p>
                )}
                {feature.review_ids && (
                  <ReviewCarousel 
                    reviewIds={feature.review_ids} 
                    variant="yellow"
                    analysisData={analysis}
                    itemData={feature}
                  />
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  // Component for Reviews - Shows all referenced reviews with IDs
  function ReviewsGrid({ reviews, analysis }: { reviews: any[], analysis?: any }) {
    const [currentPage, setCurrentPage] = useState(0);
    const reviewsPerPage = 10;

    if (!reviews || reviews.length === 0) {
      return (
        <div className="text-center py-8">
          <FileText className="w-12 h-12 mx-auto mb-4 text-purple-400" />
          <p className="text-purple-300">No reviews data available</p>
        </div>
      );
    }

    const totalPages = Math.ceil(reviews.length / reviewsPerPage);
    const startIndex = currentPage * reviewsPerPage;
    const endIndex = startIndex + reviewsPerPage;
    const currentReviews = reviews.slice(startIndex, endIndex);

    const nextPage = () => {
      setCurrentPage((prev) => Math.min(prev + 1, totalPages - 1));
    };

    const prevPage = () => {
      setCurrentPage((prev) => Math.max(prev - 1, 0));
    };

    return (
      <div>
        <div className="mb-4 flex items-center justify-between">
          <p className="text-purple-400 text-sm font-medium">
            Showing {startIndex + 1} - {Math.min(endIndex, reviews.length)} of {reviews.length} reviews
          </p>
          {totalPages > 1 && (
            <div className="flex items-center space-x-2">
              <button
                onClick={prevPage}
                disabled={currentPage === 0}
                className="px-3 py-1 text-sm bg-purple-950/30 text-purple-300 rounded hover:bg-purple-900/40 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <span className="text-purple-400 text-sm">
                Page {currentPage + 1} of {totalPages}
              </span>
              <button
                onClick={nextPage}
                disabled={currentPage === totalPages - 1}
                className="px-3 py-1 text-sm bg-purple-950/30 text-purple-300 rounded hover:bg-purple-900/40 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          )}
        </div>
        
        <div className="grid grid-cols-1 gap-4">
          {currentReviews.map((review, index) => (
            <div 
              key={review.review_id || index} 
              className="bg-purple-950/20 border border-purple-400/20 rounded-lg p-5 hover:bg-purple-950/30 transition-colors"
            >
              <div className="flex items-start space-x-3">
                <FileText className="w-5 h-5 text-purple-400 flex-shrink-0 mt-1" />
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-3">
                      <span className="text-sm font-medium text-purple-400">
                        ID: {review.review_id}
                      </span>
                      <div className="flex items-center space-x-1">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3 h-3 ${
                              i < review.rating ? 'text-keplo-accent fill-current' : 'text-muted-foreground'
                            }`}
                          />
                        ))}
                      </div>
                      {review.is_verified && (
                        <Badge className="bg-green-950/30 text-green-300 border-green-400/50 text-xs px-2 py-1">
                          Verified
                        </Badge>
                      )}
                    </div>
                    <span className="text-xs text-purple-300">
                      {review.review_date}
                    </span>
                  </div>
                  
                  <h3 className="text-on-surface text-lg font-bold mb-1">
                    {review.title}
                  </h3>
                  
                  <p className="text-purple-200 text-sm mb-2">
                    By {review.author}
                  </p>
                  
                  <div className="text-purple-100 text-sm leading-relaxed">
                    {review.description}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
        
        {totalPages > 1 && (
          <div className="mt-4 flex items-center justify-center space-x-2">
            <button
              onClick={prevPage}
              disabled={currentPage === 0}
              className="px-3 py-1 text-sm bg-purple-950/30 text-purple-300 rounded hover:bg-purple-900/40 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <span className="text-purple-400 text-sm">
              Page {currentPage + 1} of {totalPages}
            </span>
            <button
              onClick={nextPage}
              disabled={currentPage === totalPages - 1}
              className="px-3 py-1 text-sm bg-purple-950/30 text-purple-300 rounded hover:bg-purple-900/40 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        )}
      </div>
    );
  }

  // Component for Raw Reviews - Shows all reviews from analysis
  function RawReviewsGrid({ reviews }: { reviews: any }) {
    const [currentPage, setCurrentPage] = useState(0);
    const reviewsPerPage = 10;

    // Convert reviews object to array if needed
    const reviewsArray = Array.isArray(reviews) ? reviews : 
      (reviews && typeof reviews === 'object') ? Object.values(reviews) : [];

    if (!reviewsArray || reviewsArray.length === 0) {
      return (
        <div className="text-center py-8">
          <MessageSquare className="w-12 h-12 mx-auto mb-4 text-purple-400" />
          <p className="text-purple-300">No raw reviews data available</p>
        </div>
      );
    }

    const totalPages = Math.ceil(reviewsArray.length / reviewsPerPage);
    const startIndex = currentPage * reviewsPerPage;
    const endIndex = startIndex + reviewsPerPage;
    const currentReviews = reviewsArray.slice(startIndex, endIndex);

    const nextPage = () => {
      setCurrentPage((prev) => Math.min(prev + 1, totalPages - 1));
    };

    const prevPage = () => {
      setCurrentPage((prev) => Math.max(prev - 1, 0));
    };

    return (
      <div>
        <div className="mb-4 flex items-center justify-between">
          <p className="text-on-surface-variant text-sm">
            Showing {startIndex + 1} - {Math.min(endIndex, reviewsArray.length)} of {reviewsArray.length} reviews
          </p>
          {totalPages > 1 && (
            <div className="flex items-center space-x-2">
              <button
                onClick={prevPage}
                disabled={currentPage === 0}
                className="px-3 py-1 text-sm bg-surface-bright text-on-surface rounded hover:bg-surface-high disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <span className="text-on-surface-variant text-sm">
                {currentPage + 1} of {totalPages}
              </span>
              <button
                onClick={nextPage}
                disabled={currentPage === totalPages - 1}
                className="px-3 py-1 text-sm bg-surface-bright text-on-surface rounded hover:bg-surface-high disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          )}
        </div>
        
        <div className="space-y-4">
          {currentReviews.map((review, index) => (
            <div key={review.review_id || index} className="bg-surface-lowest/40 rounded-lg p-5 hover:bg-surface-lowest/60 transition-colors">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center space-x-3">
                  <span className="text-on-surface font-medium">{review.author}</span>
                  <div className="flex items-center space-x-1">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${
                          i < (review.rating || 0) ? 'text-keplo-accent fill-current' : 'text-muted-foreground'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-on-surface-variant text-sm">{review.rating}/5</span>
                </div>
                <div className="text-right">
                  <span className="text-muted-foreground text-xs">{review.review_date}</span>
                  {review.review_id && (
                    <p className="text-muted-foreground text-xs font-mono">ID: {review.review_id}</p>
                  )}
                </div>
              </div>
              
              {review.title && (
                <h4 className="text-on-surface font-medium mb-2">{review.title}</h4>
              )}
              
              <p className="text-on-surface leading-relaxed">{review.description}</p>
              
              {review.verified_purchase && (
                <div className="mt-3">
                  <Badge className="bg-green-950/30 text-green-300 border-green-400/50 text-xs">
                    Verified Purchase
                  </Badge>
                </div>
              )}
            </div>
          ))}
        </div>

        {totalPages > 1 && (
          <div className="mt-6 flex justify-center">
            <div className="flex items-center space-x-2">
              <button
                onClick={prevPage}
                disabled={currentPage === 0}
                className="px-4 py-2 bg-surface-bright text-on-surface rounded hover:bg-surface-high disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <span className="text-on-surface-variant px-4">
                {currentPage + 1} of {totalPages}
              </span>
              <button
                onClick={nextPage}
                disabled={currentPage === totalPages - 1}
                className="px-4 py-2 bg-surface-bright text-on-surface rounded hover:bg-surface-high disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Sample analysis data using ONLY valid GORILLA GRIP review IDs that exist in sampleReviews

  // Main Tabs Component - Redesigned with DIV elements
  const MainTabs = ({ activeTab, onTabChange }: { 
    activeTab: string, 
    onTabChange: (tab: string) => void 
  }) => {
    const tabs = [
      { id: "competitive-analysis", name: "Market Intelligence", icon: TrendingUp, shortName: "Market" },
      { id: "individual-analysis", name: "Individual Analysis", icon: BarChart3, shortName: "Individual" },
      { id: "demographics", name: "Demographics", icon: Users, shortName: "Demographics" },
      { id: "feature-matrix", name: "Feature Matrix", icon: Grid3X3, shortName: "Features" },
      { id: "product-development", name: "PD Ideation", icon: Lightbulb, shortName: "Ideation" },
      { id: "ai-assistant", name: "AI Product Assistant", icon: Bot, shortName: "Assistant" },
      { id: "pd-brief", name: "PD Brief", icon: FileText, shortName: "PD Brief" }
    ];

    const MainTabDiv = ({ tab, isActive, onClick }: { tab: any; isActive: boolean; onClick: (id: string) => void }) => {
      const [isHovered, setIsHovered] = useState(false);
      const IconComponent = tab.icon;
      
      const divStylesActive = `
        position: relative;
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 10px 12px;
        border-radius: 6px;
        font-weight: 500;
        font-size: 14px;
        white-space: nowrap;
        min-width: fit-content;
        min-height: 44px;
        cursor: pointer;
        transition: all 0.2s ease;
        font-family: Inter, sans-serif;
        background: rgb(22, 163, 74);
        color: rgb(255, 255, 255);
        box-shadow: 0 2px 8px rgba(22, 163, 74, 0.3);
        transform: scale(1.02);
      `;
      
      const divStylesInactive = `
        position: relative;
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 10px 12px;
        border-radius: 6px;
        font-weight: 500;
        font-size: 14px;
        white-space: nowrap;
        min-width: fit-content;
        min-height: 44px;
        cursor: pointer;
        transition: all 0.2s ease;
        font-family: Inter, sans-serif;
        background: ${isHovered ? 'rgba(22, 163, 74, 0.15)' : 'transparent'};
        color: ${isHovered ? 'rgb(255, 255, 255)' : 'rgb(100, 116, 139)'};
      `;

      return (
        <div
          onClick={() => onClick(tab.id)}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          <style>{`
            .main-tab-${tab.id}-${isActive ? 'active' : 'inactive'} {
              ${isActive ? divStylesActive : divStylesInactive}
            }
          `}</style>
          <div className={`main-tab-${tab.id}-${isActive ? 'active' : 'inactive'}`}>
            <IconComponent style={{ width: '16px', height: '16px', flexShrink: 0 }} />
            <span className="hidden sm:inline">{tab.name}</span>
            <span className="inline sm:hidden">{tab.shortName}</span>
          </div>
        </div>
      );
    };
    
    return (
      <div style={{ marginBottom: '32px' }}>
        <div className="flex sm:justify-center overflow-x-auto gap-2 sm:gap-3 p-2 scrollbar-hide" style={{
          backgroundColor: 'rgba(6, 78, 59, 0.25)',
          borderRadius: '8px',
          border: '1px solid rgba(52, 211, 153, 0.3)',
          WebkitOverflowScrolling: 'touch'
        }}>
          {tabs.map((tab) => (
            <MainTabDiv
              key={tab.id}
              tab={tab}
              isActive={activeTab === tab.id}
              onClick={onTabChange}
            />
          ))}
        </div>
      </div>
    );
  };

  // Section Components
  const CompetitiveAnalysisSection = () => {
    const competitiveData = {
      marketOverview: {
        totalProducts: 6,
        totalReviews: 2390,
        avgRevenue: 35550,
        avgRating: "4.6",
        avgPrice: "$14.29",
        topComplaint: "Difficult to clean - garlic gets stuck in holes",
        topOpportunity: "Easy to clean"
      },
      revenueLeaders: [
        { name: "Zulay Kitchen Premium", revenue: 95760, rating: 4.5, price: "$12.99", position: 1 },
        { name: "No Peeling Required", revenue: 57420, rating: 4.5, price: "$29.99", position: 2 },
        { name: "ORBLUE Garlic Press", revenue: 27720, rating: 4.5, price: "$14.99", position: 3 },
        { name: "GORILLA GRIP (Original)", revenue: 23760, rating: 4.7, price: "$12.89", position: 4, isOriginal: true },
        { name: "HiramWare Budget", revenue: 5940, rating: 4.6, price: "$6.99", position: 5 },
        { name: "5-in-1 Multi-Function", revenue: 2730, rating: 4.6, price: "$7.89", position: 6 }
      ],
      keyInsights: [
        "83% of market is budget-focused ($6-15 range) indicating high price sensitivity",
        "Top revenue leader (Zulay Kitchen) dominates with 4x higher revenue than original product",
        "Premium pricing strategy ($29.99) shows 2.4x revenue vs mid-range despite higher price point",
        "All products maintain 4.5+ ratings showing quality baseline expectations",
        "Easy cleaning is the #1 desired feature but remains #1 complaint - major opportunity gap"
      ],
      competitiveThreats: [
        { product: "Zulay Kitchen Premium", threat: "Market leader with superior revenue and larger chamber", severity: "High" },
        { product: "No Peeling Required", threat: "Premium positioning with no-peel functionality", severity: "Medium" }, 
        { product: "Budget alternatives", threat: "HiramWare and 5-in-1 offering similar features at lower prices", severity: "Medium" }
      ],
      marketOpportunities: [
        { opportunity: "Solve cleaning problem", impact: "High", rationale: "Universal complaint across all competitors" },
        { opportunity: "Ergonomic design for limited grip strength", impact: "Medium", rationale: "Underserved segment with force complaints" },
        { opportunity: "Durable budget option", impact: "High", rationale: "Budget segment suffers from quality issues" }
      ]
    };

    return (
      <div className="space-y-6">
        {/* Market Overview KPIs */}
        <Card className="keplo-card">
          <CardHeader>
            <div className="flex items-center mb-4">
              <TrendingUp className="w-6 h-6 mr-3 text-purple-400" />
              <CardTitle className="text-on-surface text-xl">Garlic Press Market Intelligence</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mb-6">
              <div className="bg-purple-950/30 border border-purple-400/20 rounded-lg p-3 sm:p-4">
                <div className="text-lg sm:text-2xl font-bold text-on-surface">{competitiveData.marketOverview.totalProducts}</div>
                <div className="text-purple-300 text-sm">Products Analyzed</div>
              </div>
              <div className="bg-purple-950/30 border border-purple-400/20 rounded-lg p-3 sm:p-4">
                <div className="text-lg sm:text-2xl font-bold text-on-surface">{competitiveData.marketOverview.totalReviews}</div>
                <div className="text-purple-300 text-sm">Total Reviews</div>
              </div>
              <div className="bg-purple-950/30 border border-purple-400/20 rounded-lg p-3 sm:p-4">
                <div className="text-lg sm:text-2xl font-bold text-green-400">${competitiveData.marketOverview.avgRevenue}</div>
                <div className="text-purple-300 text-sm">Avg Revenue</div>
              </div>
              <div className="bg-purple-950/30 border border-purple-400/20 rounded-lg p-3 sm:p-4">
                <div className="text-lg sm:text-2xl font-bold text-keplo-accent">{competitiveData.marketOverview.avgRating}★</div>
                <div className="text-purple-300 text-sm">Avg Rating</div>
              </div>
            </div>

            {/* Revenue Ranking */}
            <div className="mb-6">
              <h3 className="text-on-surface text-lg font-bold mb-4 flex items-center">
                <Award className="w-5 h-5 mr-2 text-keplo-accent" />
                Revenue Ranking & Market Position
              </h3>
              <div className="space-y-3">
                {competitiveData.revenueLeaders.map((product, index) => (
                  <div key={index} className={`flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 rounded-lg border gap-2 ${
                    product.isOriginal 
                      ? 'bg-keplo-accent/20 border-keplo-accent/30' 
                      : 'bg-purple-950/20 border-purple-400/20'
                  }`}>
                    <div className="flex items-center">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center mr-3 font-bold flex-shrink-0 ${
                        product.position === 1 ? 'bg-keplo-accent text-black' :
                        product.position === 2 ? 'bg-surface-bright text-on-surface' :
                        product.position === 3 ? 'bg-orange-600 text-white' :
                        'bg-purple-600 text-white'
                      }`}>
                        #{product.position}
                      </div>
                      <div>
                        <div className="text-white font-medium text-sm sm:text-base">{product.name}</div>
                        <div className="text-purple-300 text-sm">{product.price} • {product.rating}★</div>
                      </div>
                    </div>
                    <div className="text-left sm:text-right ml-11 sm:ml-0">
                      <div className="text-green-400 font-bold">${product.revenue.toLocaleString()}</div>
                      <div className="text-purple-300 text-sm">Revenue</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Key Market Insights */}
            <div>
              <h3 className="text-on-surface text-lg font-bold mb-4 flex items-center">
                <Lightbulb className="w-5 h-5 mr-2 text-keplo-accent" />
                Strategic Market Insights
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="text-purple-300 font-medium mb-2">Key Findings</h4>
                  <ul className="space-y-2">
                    {competitiveData.keyInsights.map((insight, index) => (
                      <li key={index} className="text-on-surface text-sm flex items-start">
                        <Check className="w-4 h-4 mr-2 mt-0.5 text-green-400 flex-shrink-0" />
                        {insight}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className="text-purple-300 font-medium mb-2">Market Opportunities</h4>
                  <ul className="space-y-2">
                    {competitiveData.marketOpportunities.map((opp, index) => (
                      <li key={index} className="text-on-surface text-sm">
                        <div className="flex items-center mb-1">
                          <Target className="w-4 h-4 mr-2 text-keplo-accent" />
                          <span className="font-medium">{opp.opportunity}</span>
                          <Badge className={`ml-2 text-xs ${
                            opp.impact === 'High' ? 'bg-red-500/20 text-red-300' : 'bg-keplo-accent/20 text-keplo-accent'
                          }`}>
                            {opp.impact} Impact
                          </Badge>
                        </div>
                        <div className="text-purple-300 text-xs ml-6">{opp.rationale}</div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Product Comparison Grid */}
        <Card className="keplo-card">
          <CardHeader>
            <CardTitle className="text-on-surface text-xl flex items-center">
              <Grid3X3 className="w-6 h-6 mr-3 text-purple-400" />
              Competitive Product Analysis
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-6">
              {productsFromAnalyses.length > 0 ? productsFromAnalyses.map((product) => (
                <div
                  key={product.id}
                  className={`border-2 rounded-lg p-4 cursor-pointer transition-colors ${
                    product.isOriginal
                      ? 'bg-keplo-accent/20 border-keplo-accent/40 hover:border-keplo-accent/60'
                      : activeASIN === product.asin
                      ? 'bg-purple-900/40 border-purple-400 hover:border-purple-400/80'
                      : 'bg-purple-950/30 border-purple-400/20 hover:border-purple-400/40'
                  }`}
                  onClick={() => {
                    setActiveASIN(product.asin);
                    setActiveMainTab("individual-analysis");
                  }}
                >
                  <div className="flex items-center mb-3">
                    <img
                      src={product.mainImageUrl}
                      alt={product.title}
                      className="w-12 h-12 sm:w-16 sm:h-16 object-cover rounded mr-3 flex-shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <h3 className="text-on-surface font-bold text-sm leading-tight mb-1 break-words">
                        {product.title.length > 50 ? `${product.title.substring(0, 50)}...` : product.title}
                      </h3>
                      <div className="flex items-center space-x-3 text-xs">
                        <span className="text-green-400 font-bold">{product.price}</span>
                        <div className="flex items-center">
                          <Star className="w-3 h-3 text-keplo-accent mr-1" />
                          <span className="text-keplo-accent font-medium">{product.rating}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-purple-300">Revenue:</span>
                      <span className="text-green-400 font-medium">{product.revenue}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-purple-300">Position:</span>
                      <span className="text-on-surface font-medium">{product.marketPosition}</span>
                    </div>
                    <div className="text-purple-300">
                      <span className="font-medium text-green-400">Strength:</span> {product.keyStrength}
                    </div>
                    <div className="text-purple-300">
                      <span className="font-medium text-red-400">Weakness:</span> {product.mainWeakness}
                    </div>
                    {product.isOriginal && (
                      <Badge className="bg-keplo-accent/20 text-keplo-accent border-keplo-accent/50 text-xs">
                        Original Product
                      </Badge>
                    )}
                  </div>
                </div>
              )) : (
                <div className="col-span-3 text-center py-12">
                  <p className="text-on-surface-variant">No competitive products available</p>
                  <p className="text-muted-foreground text-sm mt-2">Product comparison data will appear here when available</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  };

  const IndividualAnalysisSection = ({ analysis }: { analysis?: any }) => (
    <div className="space-y-6">
      <ProductTabs 
        products={Array.isArray(productData) ? productData : [productData]} 
        activeTab={activeProductTab} 
        onTabChange={setActiveProductTab} 
      />
      <ProductHeader product={currentProduct} />
      <AnalysisSummary reviewAnalysis={currentProduct?.reviewAnalysis} />
      <CustomerFeedbackTabs 
        key={`${currentProduct?.asin || currentProduct?.id || activeProductTab}`}
        reviewAnalysis={currentProduct?.reviewAnalysis} 
        analysis={currentProductAnalysis} 
      />
    </div>
  );

  const DemographicsSection = () => (
    <div className="space-y-6">
      <Card className="border-purple-400/30 bg-black/50">
        <CardHeader>
          <CardTitle className="text-purple-400 flex items-center space-x-2">
            <Users className="w-5 h-5" />
            <span>Customer Demographics</span>
          </CardTitle>
          <p className="text-purple-300 text-sm">
            Comprehensive demographic analysis from 5-prompt AI system
          </p>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {/* Demographics Image Generation */}
            <div className="bg-gradient-to-r from-purple-950/30 to-pink-950/30 rounded-lg p-6 border border-purple-400/20">
              <h3 className="text-on-surface text-xl font-bold mb-4 flex items-center gap-2">
                <Grid3x3 className="w-5 h-5 text-purple-400" />
                Generate Customer Visualization
              </h3>
              <p className="text-purple-200 mb-6">Create AI-generated images representing your target customer demographics and usage scenarios</p>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                <DemographicsImageGenerator 
                  type="customer-profile"
                  title="Primary Customer"
                  description="35-55 year old home cooking enthusiasts"
                  prompt="Professional lifestyle photo of a 45-year-old person in a modern suburban kitchen, cooking with fresh ingredients, warm natural lighting, showing kitchen efficiency and organization, high-quality DSLR photography style"
                />
                <DemographicsImageGenerator 
                  type="usage-scenario" 
                  title="Usage Scenario"
                  description="Daily meal prep and cooking"
                  prompt="Overhead shot of meal prep in a bright modern kitchen, garlic being prepared alongside fresh vegetables, organized cooking process, professional food photography style, natural daylight"
                />
                <DemographicsImageGenerator 
                  type="seasonal-context"
                  title="Holiday Context" 
                  description="Holiday cooking and gift-giving"
                  prompt="Cozy holiday kitchen scene with family cooking together, warm lighting, seasonal decorations, multiple generations preparing a feast, professional lifestyle photography"
                />
              </div>
            </div>

            {/* Primary Customer Profile */}
            <div className="bg-gradient-to-r from-purple-950/30 to-blue-950/30 rounded-lg p-6 border border-purple-400/20">
              <h3 className="text-on-surface text-xl font-bold mb-4 flex items-center gap-2">
                <Target className="w-5 h-5 text-purple-400" />
                Primary Customer Profile
              </h3>
              
              {/* Demographics Grid */}
              <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 mb-6">
                <div className="bg-black/30 rounded-lg p-3 sm:p-4 border border-purple-400/20">
                  <h4 className="text-purple-300 font-medium mb-2">Age Range</h4>
                  <p className="text-white text-lg">35-55 years old</p>
                </div>
                <div className="bg-black/30 rounded-lg p-3 sm:p-4 border border-purple-400/20">
                  <h4 className="text-purple-300 font-medium mb-2">Income Level</h4>
                  <p className="text-white text-base sm:text-lg">$40-80K household</p>
                </div>
                <div className="bg-black/30 rounded-lg p-3 sm:p-4 border border-purple-400/20">
                  <h4 className="text-purple-300 font-medium mb-2">Family Status</h4>
                  <p className="text-white text-base sm:text-lg">Families & couples</p>
                </div>
                <div className="bg-black/30 rounded-lg p-3 sm:p-4 border border-purple-400/20">
                  <h4 className="text-purple-300 font-medium mb-2">Location</h4>
                  <p className="text-white text-base sm:text-lg">Suburban US</p>
                </div>
                <div className="bg-black/30 rounded-lg p-3 sm:p-4 border border-purple-400/20">
                  <h4 className="text-purple-300 font-medium mb-2">Gender Split</h4>
                  <p className="text-white text-base sm:text-lg">60-65% female</p>
                </div>
                <div className="bg-black/30 rounded-lg p-3 sm:p-4 border border-purple-400/20">
                  <h4 className="text-purple-300 font-medium mb-2">Lifestyle</h4>
                  <p className="text-white text-base sm:text-lg">Home cooking enthusiasts</p>
                </div>
              </div>

              {/* Profile Summary */}
              <div className="bg-black/30 rounded-lg p-4 border border-purple-400/20">
                <h4 className="text-purple-300 font-medium mb-3">Customer Profile Summary</h4>
                <p className="text-purple-100 leading-relaxed">
                  Busy home cooks aged 35-55 who prioritize kitchen efficiency and are willing to invest in quality tools that save time and simplify meal preparation. They research thoroughly before purchasing and value easy-to-clean, durable products that enhance their cooking experience.
                </p>
              </div>
            </div>

            {/* Key Insights & Marketing */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
              <div className="bg-gradient-to-r from-green-950/30 to-emerald-950/30 rounded-lg p-4 sm:p-6 border border-green-400/20">
                <h3 className="text-white text-lg sm:text-xl font-bold mb-4 flex items-center gap-2">
                  <Lightbulb className="w-5 h-5 text-green-400" />
                  Key Marketing Insights
                </h3>
                <div className="space-y-4">
                  <div>
                    <h4 className="text-green-300 font-medium mb-2">Ideal Message</h4>
                    <p className="text-white">"Professional-grade durability meets effortless cleanup"</p>
                  </div>
                  <div>
                    <h4 className="text-green-300 font-medium mb-2">Primary Motivation</h4>
                    <p className="text-white">Time-saving convenience for daily cooking</p>
                  </div>
                  <div>
                    <h4 className="text-green-300 font-medium mb-2">Biggest Concern</h4>
                    <p className="text-white">Handle breaking after short-term use</p>
                  </div>
                  <div>
                    <h4 className="text-green-300 font-medium mb-2">Decision Trigger</h4>
                    <p className="text-white">Easy cleaning with removable parts</p>
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-r from-blue-950/30 to-cyan-950/30 rounded-lg p-4 sm:p-6 border border-blue-400/20">
                <h3 className="text-white text-lg sm:text-xl font-bold mb-4 flex items-center gap-2">
                  <Users className="w-5 h-5 text-blue-400" />
                  Secondary Segments
                </h3>
                <div className="space-y-4">
                  <div className="bg-surface-high dark:bg-black/20 rounded-lg p-4">
                    <div className="flex justify-between items-center mb-2">
                      <h4 className="text-blue-300 font-medium">Gift Buyers</h4>
                      <Badge className="bg-blue-950/50 text-blue-200">20%</Badge>
                    </div>
                    <p className="text-blue-100 text-sm">Focus on presentation and giftability</p>
                  </div>
                  <div className="bg-surface-high dark:bg-black/20 rounded-lg p-4">
                    <div className="flex justify-between items-center mb-2">
                      <h4 className="text-blue-300 font-medium">Arthritis Sufferers</h4>
                      <Badge className="bg-blue-950/50 text-blue-200">15%</Badge>
                    </div>
                    <p className="text-blue-100 text-sm">Need ergonomic design and minimal force</p>
                  </div>
                  <div className="bg-surface-high dark:bg-black/20 rounded-lg p-4">
                    <div className="flex justify-between items-center mb-2">
                      <h4 className="text-blue-300 font-medium">Professional Cooks</h4>
                      <Badge className="bg-blue-950/50 text-blue-200">10%</Badge>
                    </div>
                    <p className="text-blue-100 text-sm">Require commercial-grade durability</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Usage Patterns */}
            <div className="bg-gradient-to-r from-orange-950/30 to-red-950/30 rounded-lg p-4 sm:p-6 border border-orange-400/20">
              <h3 className="text-white text-lg sm:text-xl font-bold mb-4 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-orange-400" />
                Usage Patterns & Behavior
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                <div>
                  <h4 className="text-orange-300 font-medium mb-3">Usage Frequency</h4>
                  <p className="text-orange-100 mb-4">Daily to multiple times per week for frequent garlic users, with many reviews mentioning 'use constantly', 'practically every day', and 'use regularly'</p>
                  
                  <h4 className="text-orange-300 font-medium mb-3">Peak Usage Times</h4>
                  <p className="text-orange-100">Heavy weeknight cooking when time-saving is critical, based on emphasis on 'saves so much time' and 'total time saver' in reviews</p>
                </div>
                <div>
                  <h4 className="text-orange-300 font-medium mb-3">Batch Cooking</h4>
                  <p className="text-orange-100 mb-4">Process multiple cloves at once (2-5 cloves) for meal prep efficiency, with many reviews highlighting 'multiple cloves in literally one press'</p>
                  
                  <h4 className="text-orange-300 font-medium mb-3">Recipe Types</h4>
                  <p className="text-orange-100">Garlic-heavy cuisines including stir-fries, roasted vegetables, garlic butter, pasta dishes, and marinades</p>
                </div>
              </div>
            </div>

            {/* Seasonal & Competitive Intelligence */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
              <div className="bg-gradient-to-r from-keplo-accent/30 to-amber-950/30 rounded-lg p-4 sm:p-6 border border-keplo-accent/20">
                <h3 className="text-on-surface text-xl font-bold mb-4 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-keplo-accent" />
                  Seasonal Patterns
                </h3>
                <div className="space-y-4">
                  <div>
                    <h4 className="text-keplo-accent font-medium mb-2">Peak Seasons</h4>
                    <div className="flex gap-2 mb-3">
                      <Badge className="bg-keplo-accent/50 text-keplo-accent">Fall/Winter</Badge>
                      <Badge className="bg-keplo-accent/50 text-keplo-accent">Holiday Season</Badge>
                    </div>
                    <p className="text-keplo-accent text-sm">Strong gift-giving surge during November-December with holiday meal prep driving increased usage</p>
                  </div>
                  <div>
                    <h4 className="text-keplo-accent font-medium mb-2">Gift Giving Patterns</h4>
                    <p className="text-keplo-accent text-sm">Frequently purchased as thoughtful gifts for home cooks, newlyweds, and family members who enjoy cooking</p>
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-r from-teal-950/30 to-green-950/30 rounded-lg p-4 sm:p-6 border border-teal-400/20">
                <h3 className="text-on-surface text-xl font-bold mb-4 flex items-center gap-2">
                  <Award className="w-5 h-5 text-teal-400" />
                  Brand Positioning
                </h3>
                <div className="space-y-4">
                  <div>
                    <h4 className="text-teal-300 font-medium mb-2">Trusted Brands</h4>
                    <div className="flex flex-wrap gap-2 mb-3">
                      <Badge className="bg-teal-950/50 text-teal-200">Zulay Kitchen</Badge>
                      <Badge className="bg-teal-950/50 text-teal-200">ORBLUE</Badge>
                      <Badge className="bg-teal-950/50 text-teal-200">OXO</Badge>
                      <Badge className="bg-teal-950/50 text-teal-200">Zyliss</Badge>
                    </div>
                  </div>
                  <div>
                    <h4 className="text-teal-300 font-medium mb-2">Price Sweet Spot</h4>
                    <p className="text-teal-100 text-sm">$12-16 range with meaningful accessories - customers willing to pay slight premium for convenience features</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const ProductDevelopmentSection = () => {
    // Sample product development data based on garlic press analysis
    const productData = {
      productTitle: "Zulay Kitchen Premium Garlic Press Set - Enhanced Durability & Easy-Clean Professional Garlic Mincer Tool",
      criticalProductDevelopmentFixes: [
        {
          id: 1,
          fix: "Handle Structural Reinforcement System",
          priority: 1,
          reason: "Handle breaking is the most critical failure point with 0.91 review correlation impact. Current soft ergonomic handle design creates weak points at attachment joints. Market data shows handle durability is the top complaint destroying value proposition, with customers immediately returning products that break during normal use. This single issue prevents premium positioning despite other quality features.",
          designSolution: {
            approach: "Dual-material overmold construction with internal steel core reinforcement and stress distribution geometry",
            materials: [
              {
                component: "Handle core structure",
                material: "304 Stainless Steel with 2mm wall thickness",
                specification: "Yield strength 205 MPa minimum, continuous through hinge pivot point",
                reason: "Eliminates weak joint failure points while maintaining corrosion resistance"
              },
              {
                component: "Ergonomic grip overmold", 
                material: "TPE (Thermoplastic Elastomer) Shore A 40-50",
                specification: "2.5mm thick overmold with micro-textured surface, chemically bonded to steel",
                reason: "Provides comfort and grip while transferring stress loads to steel core"
              }
            ],
            manufacturingProcess: "Insert molding with pre-heated steel cores, followed by mechanical interlocking features",
            testingRequirements: "10,000 cycle fatigue testing at 50kg force loads, drop testing from 1.5m height"
          }
        },
        {
          id: 2,
          fix: "Detachable Chamber Architecture Implementation",
          priority: 2,
          reason: "Easy cleaning ranks as the highest sales correlation factor (0.92) yet current fixed chamber design traps garlic residue in holes, creating the #1 customer pain point. Top competitors with removable baskets achieve superior BSR rankings and customer loyalty. Without detachable components, the product cannot compete effectively in the premium segment where thorough cleaning is expected.",
          designSolution: {
            approach: "Quarter-turn bayonet lock system with removable perforated basket and self-cleaning ejector mechanism",
            materials: [
              {
                component: "Removable pressing chamber",
                material: "Food-grade 316L stainless steel",
                specification: "0.8mm perforations in hexagonal pattern, 15-degree draft angles",
                reason: "Superior corrosion resistance with easy-release geometry for thorough cleaning"
              },
              {
                component: "Bayonet lock housing",
                material: "Investment cast 304 stainless steel", 
                specification: "Precision machined locking grooves with 0.05mm tolerances",
                reason: "Ensures secure attachment while enabling effortless removal for cleaning"
              }
            ],
            manufacturingProcess: "Deep drawing for chamber, investment casting for housing, precision CNC finishing",
            features: [
              "Tool-free chamber removal in single quarter-turn motion",
              "Nested ejector pins that auto-clear garlic residue during removal",
              "Dishwasher-safe modular components with no trapped debris zones"
            ]
          }
        },
        {
          id: 3,
          fix: "Chamber Capacity Expansion Engineering",
          priority: 3,
          reason: "Current capacity limitations conflict with primary usage pattern of processing 2-5 cloves simultaneously for meal prep efficiency. Large chamber capacity shows 0.71 sales correlation, and customers specifically seek 'multiple cloves in one press' functionality. Meal preppers and frequent users abandon products that require multiple pressing cycles, directly impacting retention and repeat purchases.",
          designSolution: {
            approach: "Oval chamber geometry optimization with graduated pressing zones for 2-6 clove capacity",
            specifications: {
              chamberVolume: "45ml internal volume (baseline 28ml)",
              clovesCapacity: "2-6 large cloves simultaneous processing"
            },
            materials: [
              {
                component: "Expanded pressing chamber",
                material: "Deep-drawn 316L stainless steel",
                specification: "65mm x 35mm oval profile with 25mm depth, variable perforation density",
                reason: "Maximizes garlic contact area while maintaining structural integrity under high loads"
              }
            ],
            manufacturingProcess: "Progressive die forming with secondary piercing operations for optimized hole patterns",
            features: [
              "Graduated zone design processes different clove sizes efficiently", 
              "Center-focused perforation pattern prevents edge waste"
            ]
          }
        },
        {
          id: 4,
          fix: "Force Reduction Mechanical Optimization",
          priority: 4,
          reason: "Excessive force requirements create accessibility barriers for users with arthritis or limited grip strength, representing an underserved market segment. Current easy-squeeze claims are undermined by reviews mentioning difficulty in operation. Mechanical advantage optimization could reduce required pressing force by 40% while maintaining performance, expanding addressable market and improving user experience across all demographics.",
          designSolution: {
            approach: "Compound leverage system with 3.2:1 mechanical advantage and progressive force multiplication",
            performanceRatio: "40% force reduction from 25kg to 15kg required pressing force",
            materials: [
              {
                component: "Extended leverage arms",
                material: "Forged 6061-T6 aluminum alloy",
                specification: "180mm effective length with optimized I-beam cross-section",
                reason: "Lightweight yet rigid construction maximizes mechanical advantage while reducing user fatigue"
              },
              {
                component: "Pivot mechanism",
                material: "Hardened steel bushings with PTFE washings",
                specification: "Self-lubricating bearing system with 0.02mm radial clearance",
                reason: "Minimizes friction losses while maintaining smooth operation over product lifetime"
              }
            ],
            manufacturingProcess: "Precision forging followed by CNC machining of pivot points and bearing surfaces"
          }
        }
      ],
      manufacturingBrief: {
        primaryManufacturingProcesses: [
          "Investment casting for main body components with precision machining",
          "Progressive die forming for chamber components with secondary piercing",
          "Insert overmolding for handle assemblies with automated core positioning",
          "Multi-stage assembly with torque-controlled fastening and leak testing"
        ],
        qualityControlRequirements: [
          "Dimensional inspection using CMM for all critical tolerances ±0.05mm",
          "Material certification for food-grade compliance and corrosion resistance",
          "Functional testing including 5,000-cycle durability and force measurement",
          "Surface finish verification Ra 0.8μm maximum for food contact surfaces"
        ],
        estimatedDevelopmentTimeline: "16-20 weeks from design freeze to production samples"
      },
      investmentSummary: {
        toolingInvestment: "$85,000-$120,000",
        developmentCosts: "$25,000-$35,000",
        targetRetailPricePoint: "$35-$45",
        projectedMargin: "45-52%"
      }
    };

    return (
      <div className="space-y-6">
        {/* Critical Development Fixes */}
        <Card className="border-purple-400/30 bg-black/50">
          <CardHeader>
            <CardTitle className="text-purple-400 flex items-center space-x-2">
              <AlertTriangle className="w-5 h-5" />
              <span>Critical Product Development Fixes</span>
            </CardTitle>
            <p className="text-purple-300 text-sm">
              Priority-ranked improvements based on review analysis and market intelligence
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            {productData.criticalProductDevelopmentFixes.map((fix) => (
              <div key={fix.id} className="border border-purple-400/20 rounded-lg p-3 sm:p-4 space-y-3 sm:space-y-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <Badge variant="outline" className="text-purple-400 border-purple-400/50 flex-shrink-0">
                        Priority {fix.priority}
                      </Badge>
                      <h3 className="text-white font-semibold text-sm sm:text-base">{fix.fix}</h3>
                    </div>
                    <p className="text-purple-200 text-sm mb-3">{fix.reason}</p>
                  </div>
                </div>

                {/* Design Solution */}
                <Collapsible>
                  <CollapsibleTrigger className="flex items-center space-x-2 text-purple-400 hover:text-purple-300 transition-colors">
                    <ChevronDown className="w-4 h-4" />
                    <span className="font-medium">Design Solution</span>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="mt-3 space-y-3 pl-3 sm:pl-6">
                    <div>
                      <p className="text-purple-300 font-medium">Approach:</p>
                      <p className="text-purple-200 text-sm">{fix.designSolution.approach}</p>
                    </div>
                    
                    {fix.designSolution.materials && (
                      <div>
                        <p className="text-purple-300 font-medium mb-2">Materials:</p>
                        <div className="space-y-2">
                          {fix.designSolution.materials.map((material, idx) => (
                            <div key={idx} className="bg-black/30 rounded p-3 text-sm">
                              <p className="text-on-surface font-medium">{material.component}</p>
                              <p className="text-purple-200">Material: {material.material}</p>
                              <p className="text-purple-200">Spec: {material.specification}</p>
                              <p className="text-purple-300 text-xs mt-1">{material.reason}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {fix.designSolution.manufacturingProcess && (
                      <div>
                        <p className="text-purple-300 font-medium">Manufacturing Process:</p>
                        <p className="text-purple-200 text-sm">{fix.designSolution.manufacturingProcess}</p>
                      </div>
                    )}

                    {fix.designSolution.testingRequirements && (
                      <div>
                        <p className="text-purple-300 font-medium">Testing Requirements:</p>
                        <p className="text-purple-200 text-sm">{fix.designSolution.testingRequirements}</p>
                      </div>
                    )}

                    {fix.designSolution.features && (
                      <div>
                        <p className="text-purple-300 font-medium">Key Features:</p>
                        <ul className="text-purple-200 text-sm space-y-1">
                          {fix.designSolution.features.map((feature, idx) => (
                            <li key={idx} className="flex items-start space-x-2">
                              <Check className="w-3 h-3 text-green-400 mt-0.5 flex-shrink-0" />
                              <span>{feature}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </CollapsibleContent>
                </Collapsible>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Manufacturing Brief */}
        <Card className="border-purple-400/30 bg-black/50">
          <CardHeader>
            <CardTitle className="text-purple-400 flex items-center space-x-2">
              <Package className="w-5 h-5" />
              <span>Manufacturing Brief</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h4 className="text-purple-300 font-medium mb-2">Primary Manufacturing Processes</h4>
              <ul className="space-y-1">
                {productData.manufacturingBrief.primaryManufacturingProcesses.map((process, idx) => (
                  <li key={idx} className="text-purple-200 text-sm flex items-start space-x-2">
                    <div className="w-1.5 h-1.5 bg-purple-400 rounded-full mt-2 flex-shrink-0"></div>
                    <span>{process}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-purple-300 font-medium mb-2">Quality Control Requirements</h4>
              <ul className="space-y-1">
                {productData.manufacturingBrief.qualityControlRequirements.map((requirement, idx) => (
                  <li key={idx} className="text-purple-200 text-sm flex items-start space-x-2">
                    <div className="w-1.5 h-1.5 bg-purple-400 rounded-full mt-2 flex-shrink-0"></div>
                    <span>{requirement}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-black/30 rounded p-3">
              <p className="text-purple-300 font-medium">Estimated Development Timeline</p>
              <p className="text-white text-lg">{productData.manufacturingBrief.estimatedDevelopmentTimeline}</p>
            </div>
          </CardContent>
        </Card>

        {/* Investment Summary */}
        <Card className="border-purple-400/30 bg-black/50">
          <CardHeader>
            <CardTitle className="text-purple-400 flex items-center space-x-2">
              <DollarSign className="w-5 h-5" />
              <span>Investment Summary</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-black/30 rounded p-3 text-center">
                <p className="text-purple-300 text-sm">Tooling Investment</p>
                <p className="text-white font-bold text-lg">{productData.investmentSummary.toolingInvestment}</p>
              </div>
              <div className="bg-black/30 rounded p-3 text-center">
                <p className="text-purple-300 text-sm">Development Costs</p>
                <p className="text-white font-bold text-lg">{productData.investmentSummary.developmentCosts}</p>
              </div>
              <div className="bg-black/30 rounded p-3 text-center">
                <p className="text-purple-300 text-sm">Target Retail Price</p>
                <p className="text-white font-bold text-lg">{productData.investmentSummary.targetRetailPricePoint}</p>
              </div>
              <div className="bg-black/30 rounded p-3 text-center">
                <p className="text-purple-300 text-sm">Projected Margin</p>
                <p className="text-white font-bold text-lg">{productData.investmentSummary.projectedMargin}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  };

  // AI Product Development Assistant Section - DEMO VERSION
  const AiProductAssistantSection = ({ analysis }: { analysis?: any }) => {
    // Mock demo conversations to showcase functionality
    const [activeConversationId] = useState(1);
    
    // Mock conversation history
    const conversations = [
      {
        id: 1,
        title: 'Product Optimization Strategy',
        createdAt: '2025-08-08T10:00:00'
      },
      {
        id: 2,
        title: 'Competitive Analysis Review',
        createdAt: '2025-08-07T14:30:00'
      },
      {
        id: 3,
        title: 'Marketing Campaign Ideas',
        createdAt: '2025-08-06T09:15:00'
      },
      {
        id: 4,
        title: 'Feature Prioritization',
        createdAt: '2025-08-05T16:45:00'
      }
    ];

    // Mock messages with images to demonstrate capabilities - Apple Design Philosophy
    const mockMessages = [
      {
        id: 1,
        role: 'user',
        content: 'Looking at the analysis data, if Sir Jony Ive was to design an Apple-inspired garlic press, what would it look like?',
        createdAt: '2025-08-08T10:00:00'
      },
      {
        id: 2,
        role: 'assistant',
        content: `Fascinating question! Based on your analysis showing 18% failure rates and user frustrations, here's how Jony Ive would reimagine the garlic press:

**The "Press Pro" - An Apple Design Philosophy Applied**

**1. Unibody Construction**
- Single piece of precision-milled aluminum, no joints or welds
- Aerospace-grade 7000 series aluminum (same as MacBook Pro)
- Impossible to deform, addressing your #1 complaint
- Anodized in Space Gray, Silver, and a special "Midnight Green"

**2. Minimalist Geometry**
- Perfect cylindrical pressing chamber with golden ratio proportions
- Magnetic alignment system - parts "click" together satisfyingly
- Hidden cleaning tool that slides out from the handle seamlessly
- No visible screws, joints, or rough edges

**3. Revolutionary "Press ID" System**
- Haptic feedback when optimal pressure is reached
- Prevents over-pressing and preserves garlic oils
- Silent operation - no metal clanging

**4. The Apple Touch**
- Comes in a minimalist white box with perfectly fitted foam
- Includes a leather sleeve for storage (like AirPods Max)
- QR code links to exclusive garlic recipes from Michelin chefs
- Price: $149 (because it's Apple)`,
        createdAt: '2025-08-08T10:00:30'
      },
      {
        id: 3,
        role: 'user',
        content: 'That sounds amazing! Can you show me what this design would look like?',
        createdAt: '2025-08-08T10:01:00'
      },
      {
        id: 4,
        role: 'assistant',
        content: `Here's a conceptual rendering of the Apple-inspired garlic press:`,
        createdAt: '2025-08-08T10:01:30',
        imageUrl: whiteHeroImage // Apple-style white product hero shot
      },
      {
        id: 5,
        role: 'assistant',
        content: `Notice the design elements:
- **Seamless unibody** - No visible joints or assembly points
- **Precision chamfered edges** - Classic Apple design language
- **Symmetrical form** - Beautiful from every angle
- **Premium materials** - Brushed aluminum with ceramic pressing surface

The design eliminates every pain point from your analysis while adding that unmistakable Apple premium feel.`,
        createdAt: '2025-08-08T10:01:45'
      },
      {
        id: 6,
        role: 'user',
        content: 'How would Apple market this compared to the current #1 sellers?',
        createdAt: '2025-08-08T10:02:00'
      },
      {
        id: 7,
        role: 'assistant',
        content: `Apple's marketing would be radically different from current garlic press advertising:

**The Apple Approach:**

**Campaign: "Press Different"**

*Opening Scene:* Close-up of a chef's hands, no product visible
*Voiceover:* "For centuries, we've pressed garlic the same way."

*Cut to:* Frustrated home cook with broken press (your 18% failure rate visualized)
*Voiceover:* "We thought different."

*Reveal:* The Press Pro emerging from shadow, rotating slowly
*Voiceover:* "Precision. Perfection. Press Pro."

**Key Marketing Differentiators:**

1. **Never mention competitors**
   - While Zulay says "Better than OXO!"
   - Apple says "The future of food preparation"

2. **Focus on experience, not features**
   - Don't say "Holds 4 cloves"
   - Say "Transforms your cooking ritual"

3. **Premium positioning through scarcity**
   - "Available exclusively at Apple Stores"
   - 6-week waitlist at launch
   - Influencers posting unboxing videos

4. **Lifestyle integration**
   - Shows up in Apple TV+ cooking shows
   - Pairs with iPhone recipe app via NFC
   - "Shot on iPhone" cooking videos featuring the press`,
        createdAt: '2025-08-08T10:02:30'
      },
      {
        id: 8,
        role: 'user',
        content: 'Create a lifestyle image showing this Apple garlic press in a modern kitchen setting',
        createdAt: '2025-08-08T10:03:00'
      },
      {
        id: 9,
        role: 'assistant',
        content: `Here's the lifestyle shot showcasing the Apple aesthetic in meal preparation:`,
        createdAt: '2025-08-08T10:03:30',
        imageUrl: sixClovesImage // "6 Cloves. 1 Press." Apple-style product shot
      },
      {
        id: 10,
        role: 'assistant',
        content: `This image perfectly captures the Apple lifestyle integration:

**Visual Story Elements:**
- **Minimalist environment** - Clean, organized, intentional
- **Premium ingredients** - Fresh, organic, carefully selected
- **Color harmony** - The Space Gray press complements the modern kitchen
- **Meal prep elevated** - Not just cooking, but "culinary craftsmanship"

**The Apple Narrative:**
"This isn't just meal prep. It's meal *precision*. Every container perfectly portioned, every ingredient thoughtfully prepared. The Press Pro doesn't just mince garlic - it elevates your entire cooking experience."

**Instagram Caption:**
"Meal prep, reimagined. Press Pro brings professional precision to your kitchen ritual. #PressProLife #DesignedByCooksInCalifornia #ThinkDifferentCookDifferent"

Notice how Apple would never mention "dishwasher safe" or "lifetime warranty" - those are assumed at this price point. Instead, they sell the dream of becoming a better cook through better tools.`,
        createdAt: '2025-08-08T10:03:45'
      },
      {
        id: 11,
        role: 'user',
        content: 'What about the engineering? How would Apple approach the core functionality?',
        createdAt: '2025-08-08T10:04:00'
      },
      {
        id: 12,
        role: 'assistant',
        content: `Apple would completely reimagine the engineering with their signature "less is more" philosophy:`,
        createdAt: '2025-08-08T10:04:30',
        imageUrl: steelCoreImage // "Steel Core. Lifetime Strong." engineering shot
      },
      {
        id: 13,
        role: 'assistant',
        content: `**The Engineering Revolution:**

**"Steel Core. Lifetime Strong."**

This isn't just marketing - it's a fundamental rethinking of garlic press construction:

**1. Unibody Construction**
- Milled from a single block of surgical-grade stainless steel
- No weak joints, no failure points
- The same process used for MacBook Pro chassis

**2. Precision Tolerances**
- 0.01mm precision in the pressing chamber
- Perfect seal means maximum extraction
- Self-cleaning geometry inspired by fluid dynamics

**3. Force Distribution**
- Leveraging biomechanics research from Apple Watch
- 40% less force required than traditional designs
- Pressure distributed evenly across all cloves

**4. Material Science Innovation**
- Diamond-Like Carbon (DLC) coating on contact surfaces
- Same coating used in Apple Watch Edition
- Never dulls, never corrodes, always pristine`,
        createdAt: '2025-08-08T10:04:45'
      },
      {
        id: 14,
        role: 'user',
        content: 'Show me the innovative cleaning mechanism you mentioned',
        createdAt: '2025-08-08T10:05:00'
      },
      {
        id: 15,
        role: 'assistant',
        content: `Here's the revolutionary self-cleaning system that would make Jony Ive proud:`,
        createdAt: '2025-08-08T10:05:30',
        imageUrl: quarterTurnImage // "Quarter Turn. Completely Clean." feature shot
      },
      {
        id: 16,
        role: 'assistant',
        content: `**"Quarter Turn. Completely Clean."**

Apple's approach to the #1 complaint (cleaning difficulty):

**The MagClean™ System:**
- Magnetic alignment guides the cleaning mechanism
- Quarter-turn rotation ejects all residue
- Inspired by MagSafe technology

**Design Philosophy:**
"We didn't just solve the cleaning problem. We eliminated it. When you turn the Press Pro, physics does the work. The same centrifugal forces used in our cooling systems now keep your kitchen tools pristine."

**User Experience:**
1. Press your garlic (effortless with new leverage design)
2. Quarter turn counterclockwise
3. All residue automatically ejects
4. Rinse under water - done

No tools. No scrubbing. No frustration.

This is what happens when you apply trillion-dollar R&D to a $15 problem.`,
        createdAt: '2025-08-08T10:05:45'
      },
      {
        id: 17,
        role: 'user',
        content: 'How would this be packaged and presented?',
        createdAt: '2025-08-08T10:06:00'
      },
      {
        id: 18,
        role: 'assistant',
        content: `The unboxing experience would be pure Apple theater:`,
        createdAt: '2025-08-08T10:06:30',
        imageUrl: packagingImage // Premium packaging box image
      },
      {
        id: 19,
        role: 'assistant',
        content: `**The Unboxing Ceremony:**

**Packaging Design:**
- Matte black box with subtle embossed logo
- Magnetic closure with satisfying resistance
- Interior: Beige microfiber cradle (same as AirPods Max)
- Hidden compartment with:
  - Leather care cloth
  - QR code for exclusive recipes
  - "Designed by Apple in California" booklet

**The Experience Arc:**
1. **The Lift** - Box lid rises slowly (air dampening)
2. **The Reveal** - Product nestled like jewelry
3. **The Touch** - First contact with cold, perfect steel
4. **The Weight** - Surprisingly substantial (quality signal)
5. **The Certificate** - Serial number etched, registered to your Apple ID

**Retail Display:**
- Dedicated Apple Store table
- Interactive demo with real garlic
- Genius Bar support for "optimal pressing technique"
- Trade-in program for your old press

Price: $149
But you're not buying a garlic press.
You're buying confidence in every meal you'll ever make.`,
        createdAt: '2025-08-08T10:06:45'
      },
      {
        id: 20,
        role: 'user', 
        content: 'This is brilliant! Can you show me how Apple would highlight the precision engineering?',
        createdAt: '2025-08-08T10:07:00'
      },
      {
        id: 21,
        role: 'assistant',
        content: `Here's how Apple would showcase the obsessive attention to detail:`,
        createdAt: '2025-08-08T10:07:30',
        imageUrl: blackHeroImage // Black hero shot showing premium finish
      },
      {
        id: 22,
        role: 'assistant',
        content: `**"Precision. Redefined."**

Every surface, every angle, every detail has been obsessed over:

**The Details That Matter:**

**Surface Finish:**
- 12-step anodization process
- Same finish as Space Black Apple Watch Ultra
- Fingerprint-resistant oleophobic coating
- Micro-textured grip zones for wet hands

**Engineering Tolerances:**
- Press chamber: ±0.01mm precision
- Hinge mechanism: 50,000 cycle tested
- Zero play, zero wobble, zero compromise

**Hidden Innovations:**
- Internal dampers prevent metal-on-metal contact
- Acoustic engineering for satisfying "press sound"
- Balanced weight distribution (like AirPods case)
- Serial number laser-etched at 5 microns depth

**The Jony Ive Quote:**
"True simplicity is derived from so much more than just the absence of clutter. It's about bringing order to complexity. This garlic press doesn't just work better - it disappears into the ritual of cooking, becoming an extension of the chef's intent."

When you hold it, you'll understand why we spent 3 years perfecting a tool that's been "good enough" for centuries.`,
        createdAt: '2025-08-08T10:07:45'
      }
    ];

    const [inputMessage, setInputMessage] = useState('');
    const [showDemoAlert, setShowDemoAlert] = useState(false);
    const [sidebarOpen, setSidebarOpen] = useState(false);

    // Handler for demo interactions
    const handleDemoInteraction = () => {
      setShowDemoAlert(true);
      setTimeout(() => setShowDemoAlert(false), 3000);
    };

    return (
      <div className="space-y-6">
        {/* Demo Mode Banner */}
        <div className="bg-gradient-to-r from-purple-950/50 to-blue-950/50 border border-purple-400/30 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-purple-500/20 rounded-full flex items-center justify-center">
                <Bot className="w-5 h-5 text-purple-400" />
              </div>
              <div>
                <h3 className="text-on-surface font-medium">AI Assistant Demo Mode</h3>
                <p className="text-purple-300 text-sm">
                  This is a preview of AI Assistant capabilities. Upgrade to Conversion Club for full access.
                </p>
              </div>
            </div>
            <Badge className="bg-purple-950/50 text-purple-300 border-purple-400/30">
              Demo Mode
            </Badge>
          </div>
        </div>

        <Card className="keplo-card">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-blue-600 rounded-lg flex items-center justify-center">
                  <Bot className="w-6 h-6 text-white" />
                </div>
                <div>
                  <CardTitle className="text-on-surface text-xl">AI Product Development Assistant</CardTitle>
                  <p className="text-on-surface-variant text-sm">
                    Expert guidance with full access to your analysis data and image generation
                  </p>
                </div>
              </div>
              <Button 
                onClick={handleDemoInteraction}
                className="opacity-75 cursor-not-allowed"
                disabled
              >
                <Plus className="w-4 h-4 mr-2" />
                New Chat (Demo)
              </Button>
            </div>
          </CardHeader>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 sm:gap-6">
          {/* Conversations Sidebar - Collapsible on mobile */}
          <div className="lg:col-span-1">
            <Card className="keplo-card lg:h-[600px] flex flex-col">
              <CardHeader className="pb-3 cursor-pointer lg:cursor-default" onClick={() => setSidebarOpen(!sidebarOpen)}>
                <div className="flex items-center justify-between">
                  <h3 className="text-on-surface font-medium">Conversations</h3>
                  <ChevronDown className={`w-4 h-4 text-purple-400 lg:hidden transition-transform ${sidebarOpen ? 'rotate-180' : ''}`} />
                </div>
              </CardHeader>
              <CardContent className={`flex-1 overflow-y-auto ${sidebarOpen ? 'block' : 'hidden'} lg:block`}>
                <div className="space-y-2">
                  {conversations.map((conversation) => (
                    <div
                      key={conversation.id}
                      onClick={() => { setActiveConversationId(conversation.id); setSidebarOpen(false); }}
                      className={`p-3 rounded-lg cursor-pointer transition-colors ${
                        activeConversationId === conversation.id
                          ? 'bg-purple-950/50 border border-purple-400/30'
                          : 'bg-surface-high/30 hover:bg-surface-high/50'
                      }`}
                    >
                      <h4 className="text-white text-sm font-medium truncate">
                        {conversation.title}
                      </h4>
                      <p className="text-on-surface-variant text-xs">
                        {new Date(conversation.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                  
                  {conversations.length === 0 && (
                    <div className="text-center py-8">
                      <Bot className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                      <p className="text-on-surface-variant text-sm">No conversations yet</p>
                      <p className="text-muted-foreground text-xs">Start a new chat to get product development insights</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Chat Interface - Demo Version */}
          <div className="lg:col-span-3">
            <Card className="keplo-card h-[400px] sm:h-[600px] flex flex-col relative">
              {/* Chat Messages - Demo */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {/* Display mock messages */}
                {mockMessages.map((message) => (
                  <div key={message.id} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[90%] sm:max-w-[80%] rounded-lg p-3 sm:p-4 ${
                      message.role === 'user'
                        ? 'bg-purple-600 text-white'
                        : 'bg-surface-high/50 text-white/30'
                    }`}>
                      <div className="whitespace-pre-wrap">{message.content}</div>
                      
                      {/* Display image if present */}
                      {message.imageUrl && (
                        <div className="mt-3">
                          <img 
                            src={message.imageUrl} 
                            alt="AI Generated Product Concept"
                            className="w-full rounded-lg/30"
                          />
                        </div>
                      )}
                      
                      <div className="text-xs opacity-70 mt-2">
                        {new Date(message.createdAt).toLocaleTimeString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Input Area - Demo (Disabled) */}
              <div className="border-t/30 p-4">
                {showDemoAlert && (
                  <div className="mb-3 p-2 bg-purple-950/30 border border-purple-400/30 rounded-lg text-center">
                    <p className="text-purple-300 text-sm">This is a demo. Upgrade to Conversion Club for full access.</p>
                  </div>
                )}
                <div className="flex items-end space-x-3">
                  <div className="flex-1">
                    <textarea
                      value={inputMessage}
                      onChange={(e) => setInputMessage(e.target.value)}
                      placeholder="Try typing a question about product development..."
                      className="w-full bg-surface-high/30 rounded-lg px-3 py-2 text-white placeholder-on-surface-variant opacity-75 cursor-not-allowed resize-none"
                      rows={3}
                      disabled
                      onFocus={handleDemoInteraction}
                    />
                  </div>
                  <Button
                    onClick={handleDemoInteraction}
                    disabled
                    className="opacity-75 cursor-not-allowed"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
                <div className="flex items-center justify-between mt-2">
                  <p className="text-muted-foreground text-xs">
                    Demo Mode - View example conversations above
                  </p>
                  <div className="flex items-center space-x-2">
                    <Badge className="bg-purple-950/50 text-purple-300 border-purple-400/30">
                      Analysis Data Connected
                    </Badge>
                    <Badge className="bg-green-950/50 text-green-300 border-green-400/30">
                      Image Generation Ready
                    </Badge>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    );
  };

  const renderMainContent = () => {
    switch (activeMainTab) {
      case "competitive-analysis":
        return <CompetitiveAnalysisSection />;
      case "individual-analysis":
        return <IndividualAnalysisSection analysis={currentAnalysis} />;
      case "demographics":
        return <DemographicsSection />;
      case "product-development":
        return <ProductDevelopmentSection />;
      case "feature-matrix":
        return <FeatureMatrixSection />;
      
      case "ai-assistant":
        // Disable AI assistant in shared view
        if (isSharedView) {
          return (
            <div className="keplo-card p-8 text-center">
              <div className="max-w-md mx-auto">
                <Bot className="w-12 h-12 text-purple-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-on-surface mb-2">AI Assistant Not Available</h3>
                <p className="text-on-surface-variant">
                  The AI Assistant is not available in shared views. Sign up for Keplo to access this feature and get personalized insights.
                </p>
              </div>
            </div>
          );
        }
        return <AiProductAssistantSection analysis={currentAnalysis} />;
      
      case "pd-brief":
        return <PDBriefSection product={currentProduct} isSharedView={isSharedView} />;

      default:
        return <CompetitiveAnalysisSection />;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Dashboard Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <Link href="/">
                <Button variant="ghost" size="sm" className="text-on-surface-variant hover:text-white">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to Dashboard
                </Button>
              </Link>

            </div>
          </div>

          <div className="keplo-card p-4 sm:p-6 mb-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-purple-400/20 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Package className="w-5 h-5 sm:w-6 sm:h-6 text-purple-400" />
                </div>
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-on-surface mb-1">Product Development Analysis</h1>
                  <p className="text-on-surface-variant">
                    Transform customer insights into winning product development strategies
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                {activeASIN && !isSharedView && (
                  <ProductAnalysisShareButton 
                    asin={activeASIN}
                  />
                )}
                <Button
                  onClick={() => setShowFeatureRequestModal(true)}
                  size="sm"
                  className="bg-purple-500/10 border border-purple-500/20 text-purple-400 hover:bg-purple-500/20 hover:text-purple-300"
                >
                  <MessageSquare className="w-4 h-4 mr-2" />
                  Send Feature Request
                </Button>
              </div>
            </div>
            
            {/* Analysis Description Section */}
            <div className="mt-6 pt-6 border-t/50">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                <div className="bg-surface-base/50 rounded-lg p-4/30">
                  <div className="flex items-center gap-2 mb-3">
                    <TrendingUp className="w-5 h-5 text-green-400" />
                    <h3 className="text-white font-semibold">Market Intelligence</h3>
                  </div>
                  <p className="text-on-surface-variant text-sm leading-relaxed">
                    Compare 6 competing products with detailed analysis of ratings, pricing, market position, and customer feedback patterns to identify opportunities.
                  </p>
                </div>
                
                <div className="bg-surface-base/50 rounded-lg p-4/30">
                  <div className="flex items-center gap-2 mb-3">
                    <Users className="w-5 h-5 text-blue-400" />
                    <h3 className="text-white font-semibold">Customer Demographics</h3>
                  </div>
                  <p className="text-on-surface-variant text-sm leading-relaxed">
                    Analyze customer profiles, usage scenarios, and seasonal contexts with AI-generated visualizations to understand your target market.
                  </p>
                </div>
                
                <div className="bg-surface-base/50 rounded-lg p-4/30">
                  <div className="flex items-center gap-2 mb-3">
                    <Grid3X3 className="w-5 h-5 text-purple-400" />
                    <h3 className="text-white font-semibold">Feature Matrix</h3>
                  </div>
                  <p className="text-on-surface-variant text-sm leading-relaxed">
                    Discover product features, common problems, and market intelligence across competitors to guide your development priorities.
                  </p>
                </div>
                
                <div className="bg-surface-base/50 rounded-lg p-4/30">
                  <div className="flex items-center gap-2 mb-3">
                    <Lightbulb className="w-5 h-5 text-keplo-accent" />
                    <h3 className="text-white font-semibold">PD Ideation</h3>
                  </div>
                  <p className="text-on-surface-variant text-sm leading-relaxed">
                    Generate innovative product concepts and variations based on market gaps, customer needs, and competitive opportunities.
                  </p>
                </div>
                
                <div className="bg-surface-base/50 rounded-lg p-4/30">
                  <div className="flex items-center gap-2 mb-3">
                    <Bot className="w-5 h-5 text-cyan-400" />
                    <h3 className="text-white font-semibold">AI Assistant</h3>
                  </div>
                  <p className="text-on-surface-variant text-sm leading-relaxed">
                    Chat with an AI assistant that has deep knowledge of your analysis data to get personalized insights and answer specific questions.
                  </p>
                </div>
                
                <div className="bg-surface-base/50 rounded-lg p-4/30">
                  <div className="flex items-center gap-2 mb-3">
                    <FileText className="w-5 h-5 text-orange-400" />
                    <h3 className="text-white font-semibold">PD Brief</h3>
                  </div>
                  <p className="text-on-surface-variant text-sm leading-relaxed">
                    Access comprehensive product development briefs with detailed specifications, target market analysis, and development recommendations.
                  </p>
                </div>
              </div>
              
              <div className="mt-6 pt-4 border-t/30">
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 bg-blue-500/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <div className="w-2 h-2 bg-blue-400 rounded-full"></div>
                  </div>
                  <div>
                    <h4 className="text-white font-medium mb-1">What This Analysis Provides</h4>
                    <p className="text-on-surface-variant text-sm leading-relaxed">
                      This comprehensive analysis combines AI-powered review analysis, competitive intelligence, customer demographics, and strategic insights to help you make data-driven product development decisions. Navigate through the tabs above to explore different aspects of the market and identify opportunities for innovation.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <MainTabs activeTab={activeMainTab} onTabChange={setActiveMainTab} />
        
        <div className="mt-8">
          {renderMainContent()}
        </div>
      </div>

      {/* Feature Request Modal */}
      <Dialog open={showFeatureRequestModal} onOpenChange={setShowFeatureRequestModal}>
        <DialogContent className="bg-card border-border max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-white">Send Feature Request</DialogTitle>
          </DialogHeader>
          <FeatureRequestForm 
            onSuccess={() => setShowFeatureRequestModal(false)}
            productAsin={activeASIN}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Feature Request Form Component
function FeatureRequestForm({ onSuccess, productAsin }: { onSuccess: () => void; productAsin: string }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [email, setEmail] = useState("");
  const { toast } = useToast();
  
  // Check if we're in a shared view
  const isSharedView = (window as any).__isSharedView || false;

  const submitMutation = useMutation({
    mutationFn: async (data: any) => {
      // Use public endpoint for shared views
      const endpoint = isSharedView ? "/api/public/feature-requests" : "/api/feature-requests";
      
      if (isSharedView) {
        // For public requests, we don't use apiRequest as it may require auth
        const response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(data),
        });
        
        if (!response.ok) {
          let errorMessage = "Failed to submit feature request";
          try {
            const error = await response.json();
            errorMessage = error.error || error.message || errorMessage;
            console.error("Feature request submission error:", error);
          } catch (parseError) {
            console.error("Failed to parse error response:", parseError);
            console.error("Raw response:", await response.text());
          }
          throw new Error(errorMessage);
        }
        
        const result = await response.json();
        console.log("Feature request submission successful:", result);
        return result;
      } else {
        // For authenticated requests, use apiRequest
        return apiRequest(endpoint, {
          method: "POST",
          body: JSON.stringify(data),
        });
      }
    },
    onSuccess: () => {
      toast({
        title: "Feature Request Sent",
        description: "Your feature request has been submitted successfully!",
        variant: "default"
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/feature-requests"] });
      onSuccess();
    },
    onError: (error: any) => {
      errorToast({
        title: "Error",
        description: error.message || "Failed to submit feature request"
      });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !description) {
      errorToast({
        title: "Missing Information",
        description: "Please fill in all required fields"
      });
      return;
    }

    // For shared views, include email if provided
    const requestData = {
      title,
      description,
      priority: "medium", // Default priority
      productAsin,
      source: isSharedView ? "shared_analysis_page" : "product_analysis_page",
      ...(isSharedView && email && { email })
    };

    submitMutation.mutate(requestData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="title" className="text-on-surface text-sm">
          Feature Title *
        </Label>
        <Input
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Brief title for your feature request"
          className="bg-card border-border text-white placeholder:text-muted-foreground"
          required
        />
      </div>

      <div>
        <Label htmlFor="description" className="text-on-surface text-sm">
          Description *
        </Label>
        <Textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe the feature you'd like to see and why it would be valuable..."
          className="bg-card border-border text-white placeholder:text-muted-foreground min-h-[120px]"
          required
        />
      </div>

      {/* Show email field for shared views */}
      {isSharedView && (
        <div>
          <Label htmlFor="email" className="text-on-surface text-sm">
            Email (optional)
          </Label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Your email for follow-up (optional)"
            className="bg-card border-border text-white placeholder:text-muted-foreground"
          />
          <p className="text-xs text-on-surface-variant mt-1">
            Provide your email if you'd like us to follow up on your feature request
          </p>
        </div>
      )}

      <div className="flex justify-end gap-3 pt-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => onSuccess()}
          className="bg-transparent text-on-surface hover:bg-surface-low"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={submitMutation.isPending}
          className="bg-purple-600 hover:bg-purple-700 text-white"
        >
          {submitMutation.isPending ? "Submitting..." : "Submit Request"}
        </Button>
      </div>
    </form>
  );
}

export default ProductAnalysisPage;
