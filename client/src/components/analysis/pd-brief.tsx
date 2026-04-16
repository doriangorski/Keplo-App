import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { 
  Share2, 
  Clock, 
  DollarSign, 
  Target,
  Package,
  TrendingUp,
  Settings,
  Zap,
  CheckCircle,
  ExternalLink,
  Copy,
  Check,
  Eye,
  Heart
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

// Product images will be dynamically loaded or generated
// Using placeholder images and product renders

// Import premium garlic press product images
import image1 from "@assets/OpenAI Playground 2025-08-06 at 12.24.16 (2)_1754556413643.png";
import image2 from "@assets/OpenAI Playground 2025-08-06 at 12.51.49 (2)_1754556413643.png";
import image3 from "@assets/OpenAI Playground 2025-08-06 at 12.52.04 (1)_1754556413643.png";
import image4 from "@assets/OpenAI Playground 2025-08-06 at 12.52.13 (3)_1754556413643.png";
import image5 from "@assets/OpenAI Playground 2025-08-06 at 12.52.23 (3)_1754556413643.png";
import image6 from "@assets/OpenAI Playground 2025-08-06 at 12.44.10 (1)_1754556413643.png";
import image7 from "@assets/OpenAI Playground 2025-08-06 at 12.24.54 (3)_1754556413643.png";
import image8 from "@assets/OpenAI Playground 2025-08-06 at 12.39.35 (4)_1754556413643.png";
import image9 from "@assets/OpenAI Playground 2025-08-06 at 12.38.12 (3)_1754556413643.png";
import image10 from "@assets/OpenAI Playground 2025-08-06 at 12.36.34 (0)_1754556413643.png";
import image11 from "@assets/OpenAI Playground 2025-08-06 at 12.29.00 (4)_1754556413643.png";
import image12 from "@assets/OpenAI Playground 2025-08-06 at 12.33.04 (1)_1754556413643.png";
import heroImage from "@assets/OpenAI Playground 2025-08-06 at 12.39.35 (4)_1754556438227.png";

interface PDBriefSectionProps {
  product?: {
    title: string;
    price: string;
    rating: number;
    totalReviews: number;
    mainImageUrl: string;
  };
  isSharedView?: boolean;
}

export function PDBriefSection({ product, isSharedView = false }: PDBriefSectionProps) {
  const { toast } = useToast();
  const [showShareDialog, setShowShareDialog] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Complete Product Development Brief Data from the attached specification
  const productBrief = {
    product: {
      name: "Next-Generation Garlic Press",
      tagline: "Precision Engineering Meets Culinary Excellence",
      category: "Premium Kitchen Tools",
      targetPrice: "$35-$45",
      developmentTimeline: "16-20 weeks",
      investmentRequired: "$110,000-$155,000"
    },
    executiveSummary: {
      overview: "Premium garlic press addressing four critical market failures through Apple/Braun design principles",
      philosophy: "Functional minimalism, premium materials, and engineering excellence",
      marketPosition: "Category-defining tool that transcends traditional kitchen gadgets"
    },
    designVision: {
      principle: "Less but better - Dieter Rams philosophy",
      description: "Every element serves a purpose, every surface communicates quality"
    },
    improvements: [
      {
        priority: 1,
        title: "Handle Structural Reinforcement",
        problem: "Handle failure represents 91% of product returns",
        solution: "Dual-material overmold construction with internal steel core",
        tagline: "Steel Core. Lifetime Strong.",
        specifications: {
          coreStructure: {
            material: "304 Stainless Steel",
            thickness: "2mm wall thickness"
          },
          outerShell: {
            material: "TPE Shore A 40-50",
            bonding: "Chemically bonded"
          },
          testing: "10,000 cycles at 50kg force"
        },
        benefits: [
          "Eliminates primary failure point",
          "Maintains ergonomic comfort",
          "Lifetime durability guarantee"
        ]
      },
      {
        priority: 2,
        title: "Detachable Chamber Architecture",
        problem: "Fixed chambers trap debris, making cleaning impossible",
        solution: "Quarter-turn bayonet lock with magnetic alignment",
        tagline: "Quarter Turn. Completely Clean.",
        specifications: {
          chamber: {
            material: "316L stainless steel",
            perforations: "0.8mm hexagonal pattern"
          },
          lockSystem: {
            type: "Precision-machined bayonet",
            tolerance: "0.05mm"
          },
          cleaning: "Dishwasher-safe, zero trapped zones"
        },
        benefits: [
          "Complete disassembly in 2 seconds",
          "MagSafe-inspired alignment",
          "100% cleanable design"
        ]
      },
      {
        priority: 3,
        title: "Chamber Capacity Expansion",
        problem: "Single-clove pressing wastes meal prep time",
        solution: "Optimized oval geometry for 2-6 cloves",
        tagline: "6 Cloves. 1 Press.",
        specifications: {
          dimensions: {
            profile: "65mm x 35mm oval",
            depth: "25mm"
          },
          capacity: "2-6 cloves simultaneously",
          efficiency: "300% throughput improvement"
        },
        benefits: [
          "Handles various clove sizes",
          "Reduces prep time by 70%",
          "Perfect for family cooking"
        ]
      },
      {
        priority: 4,
        title: "Force Reduction Engineering",
        problem: "Excessive force excludes users with limited strength",
        solution: "Extended leverage arms with compound advantage",
        tagline: "Effortless. For Everyone.",
        specifications: {
          leverage: "3.2:1 mechanical advantage",
          handleLength: "180mm effective length",
          material: "Forged 6061-T6 aluminum"
        },
        benefits: [
          "40% force reduction",
          "Accessible to all users",
          "Maintains compact form"
        ]
      }
    ],
    productDetails: {
      finishDetails: [
        "Bead-blasted aluminum matching MacBook Pro",
        "Laser-etched serial numbers (0.5mm height)",
        "Shadow gaps replacing visible joints",
        "Zero visible fasteners"
      ]
    },
    packaging: {
      description: "Apple-style unboxing experience",
      features: [
        "Soft-touch black box with spot UV",
        "Biodegradable molded pulp tray",
        "Magnetic closure (3mm reveal)",
        "Braun yellow accent tab"
      ]
    },
    manufacturing: {
      processes: {
        body: "Investment casting with CNC finishing",
        chamber: "Progressive die forming",
        handles: "Insert overmolding",
        assembly: "Torque-controlled with 100% testing"
      },
      qualityStandards: {
        tolerance: "±0.05mm critical features",
        surface: "Ra 0.8μm maximum",
        certification: "Food-grade compliance",
        durability: "5,000-cycle minimum"
      }
    },
    competitive: {
      positioning: "Category transformation, not competition",
      differentiators: [
        "Lifetime-guaranteed steel core handles",
        "MagSafe-inspired chamber alignment",
        "6-clove capacity in compact form",
        "40% force reduction without bulk"
      ]
    },
    investment: {
      timeline: {
        phase1: { name: "Engineering Validation", duration: "Weeks 1-4" },
        phase2: { name: "Prototype Testing", duration: "Weeks 5-8" },
        phase3: { name: "Tooling Development", duration: "Weeks 9-14" },
        phase4: { name: "Production Validation", duration: "Weeks 15-18" },
        phase5: { name: "Launch Preparation", duration: "Weeks 19-20" }
      },
      costs: {
        tooling: "$85,000-$120,000",
        development: "$25,000-$35,000",
        projectedMargin: "45-52%"
      }
    }
  };

  const handleShare = () => {
    const shareUrl = `${window.location.origin}/pd-brief/garlic-press-${Date.now()}`;
    navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
    toast({
      title: "Share link copied!",
      description: "The PD Brief link has been copied to your clipboard",
    });
  };

  return (
    <div className="space-y-6 p-4">
      {/* Hero Section */}
      <div className="relative rounded-xl overflow-hidden bg-gradient-to-b from-purple-950/50 to-black/50">
        <div className="w-full h-[250px] sm:h-[400px] relative">
          <img 
            src={heroImage} 
            alt="Next-Generation Garlic Press"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-8">
          <h1 className="text-2xl sm:text-4xl font-bold text-white mb-2">
            {productBrief.product.name}
          </h1>
          <p className="text-base sm:text-xl text-purple-200 mb-4">
            {productBrief.product.tagline}
          </p>
          <div className="flex flex-wrap gap-2 sm:gap-4">
            <Badge className="bg-purple-600/80 text-white px-3 py-1">
              {productBrief.product.category}
            </Badge>
            {!isSharedView && (
              <Button 
                onClick={() => setShowShareDialog(true)}
                className="bg-surface-low/10 hover:bg-surface-low/20 text-white border border-white/20"
              >
                <Share2 className="w-4 h-4 mr-2" />
                Share Brief
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-purple-950/30 border-purple-700">
          <CardHeader className="pb-3">
            <CardTitle className="text-purple-200 text-sm flex items-center">
              <Target className="w-4 h-4 mr-2" />
              Target Price
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-white">
              {productBrief.product.targetPrice}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-purple-950/30 border-purple-700">
          <CardHeader className="pb-3">
            <CardTitle className="text-purple-200 text-sm flex items-center">
              <Clock className="w-4 h-4 mr-2" />
              Timeline
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-white">
              {productBrief.product.developmentTimeline}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-purple-950/30 border-purple-700">
          <CardHeader className="pb-3">
            <CardTitle className="text-purple-200 text-sm flex items-center">
              <DollarSign className="w-4 h-4 mr-2" />
              Investment
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-white">
              {productBrief.product.investmentRequired}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Product Improvements */}
      <Card className="bg-purple-950/30 border-purple-700">
        <CardHeader>
          <CardTitle className="text-white text-xl flex items-center">
            <Zap className="w-5 h-5 mr-2" />
            Key Improvements
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {productBrief.improvements.map((improvement, index) => (
            <div key={index} className="border-l-4 border-purple-500 pl-4 space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="mb-2">
                    <h3 className="text-lg font-semibold text-white">
                      {improvement.title}
                    </h3>
                  </div>
                  <p className="text-purple-100 font-medium italic mb-2">
                    "{improvement.tagline}"
                  </p>
                  <div className="space-y-2 mb-3">
                    <div className="flex items-start gap-2">
                      <span className="text-red-400 font-medium">Problem:</span>
                      <span className="text-purple-200">{improvement.problem}</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="text-green-400 font-medium">Solution:</span>
                      <span className="text-purple-200">{improvement.solution}</span>
                    </div>
                  </div>
                  <div className="space-y-1">
                    {improvement.benefits.map((benefit, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 text-green-400 flex-shrink-0" />
                        <span className="text-purple-200 text-sm">{benefit}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Product Gallery */}
      <Card className="bg-purple-950/30 border-purple-700">
        <CardHeader>
          <CardTitle className="text-white text-xl flex items-center">
            <Package className="w-5 h-5 mr-2" />
            Product Design Gallery
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 sm:gap-4">
            {[
              image1, image2, image3, image4,
              image5, image6, image7, image8,
              image9, image10, image11, image12
            ].map((image, index) => (
              <div key={index} className="relative group cursor-pointer">
                <div className="aspect-square rounded-lg overflow-hidden bg-surface-base relative">
                  <img 
                    src={image} 
                    alt={`Product view ${index + 1}`}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Manufacturing Details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="bg-purple-950/30 border-purple-700">
          <CardHeader>
            <CardTitle className="text-white text-lg flex items-center">
              <Settings className="w-5 h-5 mr-2" />
              Manufacturing Process
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {Object.entries(productBrief.manufacturing.processes).map(([key, value]) => (
              <div key={key} className="flex items-start gap-2">
                <span className="text-purple-300 font-medium capitalize">
                  {key}:
                </span>
                <span className="text-purple-200">{value}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="bg-purple-950/30 border-purple-700">
          <CardHeader>
            <CardTitle className="text-white text-lg flex items-center">
              <TrendingUp className="w-5 h-5 mr-2" />
              Investment Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-start gap-2">
              <span className="text-purple-300 font-medium">Tooling:</span>
              <span className="text-purple-200">{productBrief.investment.costs.tooling}</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-purple-300 font-medium">Development:</span>
              <span className="text-purple-200">{productBrief.investment.costs.development}</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-purple-300 font-medium">Projected Margin:</span>
              <span className="text-green-400 font-bold">{productBrief.investment.costs.projectedMargin}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Share Dialog */}
      <Dialog open={showShareDialog} onOpenChange={setShowShareDialog}>
        <DialogContent className="bg-card border-border">
          <DialogHeader>
            <DialogTitle className="text-white">Share Product Development Brief</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-purple-200">
              Share this product development brief with your team or stakeholders.
            </p>
            <div className="flex gap-2">
              <Button 
                onClick={handleShare}
                className="flex-1 bg-purple-600 hover:bg-purple-700"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-4 h-4 mr-2" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 mr-2" />
                    Copy Link
                  </>
                )}
              </Button>
              <Button
                variant="outline"
                onClick={() => window.open('mailto:?subject=Product Development Brief&body=Check out this product development brief')}
                className="border-purple-500 text-purple-300 hover:bg-purple-950/50"
              >
                <ExternalLink className="w-4 h-4 mr-2" />
                Email
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}