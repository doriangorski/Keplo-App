import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Link } from "wouter";
import { 
  Crown, 
  Sparkles, 
  Eye, 
  Share2, 
  Lock,
  ArrowLeft,
  MessageCircle,
  Zap,
  Target,
  TrendingUp,
  DollarSign,
  Calendar,
  Package
} from "lucide-react";

// Import the same product images as the real PD Brief
import image1 from "@assets/OpenAI Playground 2025-08-06 at 12.24.54 (3)_1754492917005.png";
import image2 from "@assets/OpenAI Playground 2025-08-06 at 12.29.00 (4)_1754492917005.png";
import image3 from "@assets/OpenAI Playground 2025-08-06 at 12.33.04 (1)_1754492917005.png";
import image4 from "@assets/OpenAI Playground 2025-08-06 at 12.36.34 (0)_1754492917005.png";
import image5 from "@assets/OpenAI Playground 2025-08-06 at 12.38.12 (3)_1754492917005.png";
import image6 from "@assets/OpenAI Playground 2025-08-06 at 12.39.35 (1)_1754492917005.png";
import image7 from "@assets/OpenAI Playground 2025-08-06 at 12.39.35 (4)_1754492917005.png";
import image8 from "@assets/OpenAI Playground 2025-08-06 at 12.51.49 (2)_1754492917005.png";
import image9 from "@assets/OpenAI Playground 2025-08-06 at 12.52.04 (1)_1754492917005.png";
import image10 from "@assets/OpenAI Playground 2025-08-06 at 12.52.13 (3)_1754492917005.png";
import image11 from "@assets/OpenAI Playground 2025-08-06 at 12.52.23 (3)_1754492917005.png";
// Using the Apple-style packaging image as the main hero image
import heroImage from "@assets/OpenAI Playground 2025-08-06 at 12.39.35 (4)_1754494540017.png";

export default function PublicDemoPage() {
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  // Fetch demo data from our new endpoint
  const { data: demoData, isLoading } = useQuery({
    queryKey: ["/api/demo/pd-brief"],
    queryFn: async () => {
      const response = await fetch("/api/demo/pd-brief");
      if (!response.ok) throw new Error("Failed to load demo");
      return response.json();
    }
  });

  // Demo product images array
  const productImages = [
    heroImage, image1, image2, image3, image4, image5,
    image6, image7, image8, image9, image10, image11
  ];

  const demoProductBrief = {
    product: demoData?.product || {
      name: "Next-Generation Garlic Press",
      tagline: "Precision Engineering Meets Culinary Excellence",
      category: "Premium Kitchen Tools",
      targetPrice: "$35-$45",
      developmentTimeline: "16-20 weeks",
      investmentRequired: "$110,000-$155,000"
    },
    overview: {
      concept: "Revolutionary garlic press that combines aerospace-grade materials with ergonomic design, featuring a patented 6-clove chamber system and self-cleaning mechanism.",
      marketOpportunity: "The premium kitchen tools market shows 23% YoY growth, with consumers increasingly willing to pay premium prices for tools that deliver professional results at home.",
      uniqueValue: "First garlic press to feature steel core handles, lifetime durability guarantee, and Apple-inspired packaging that positions it as the premium choice."
    },
    keyFeatures: [
      {
        title: "6-Clove Processing Capacity",
        description: "Process up to 6 cloves simultaneously with precision-engineered chambers",
        impact: "3x faster than traditional single-clove presses"
      },
      {
        title: "Steel Core Handle System",
        description: "Aerospace-grade steel core wrapped in ergonomic grip material",
        impact: "50% more durable than aluminum alternatives"
      },
      {
        title: "Self-Cleaning Mechanism",
        description: "Innovative design that automatically clears garlic residue during use",
        impact: "Eliminates 90% of cleanup time compared to traditional presses"
      },
      {
        title: "Lifetime Durability Guarantee",
        description: "Built to professional kitchen standards with unconditional replacement warranty",
        impact: "Industry-first guarantee builds premium brand positioning"
      }
    ],
    improvements: [
      {
        title: "Premium Material Upgrade",
        description: "Transition from standard aluminum to steel core construction for superior durability and professional feel.",
        impact: "High",
        effort: "Medium",
        timeframe: "8-10 weeks"
      },
      {
        title: "Ergonomic Handle Redesign",
        description: "Implement contoured grip zones and anti-slip texturing based on hand biomechanics research.",
        impact: "High",
        effort: "High",
        timeframe: "12-14 weeks"
      },
      {
        title: "Apple-Style Packaging",
        description: "Premium unboxing experience with magnetic closures and premium materials that justify the price point.",
        impact: "Medium",
        effort: "Low",
        timeframe: "4-6 weeks"
      }
    ],
    marketPositioning: {
      primaryCompetitors: [
        { name: "Zulay Kitchen", price: "$15.97", rating: "4.5★", weakness: "Basic plastic construction" },
        { name: "ORBLUE", price: "$14.99", rating: "4.5★", weakness: "No multi-clove capacity" },
        { name: "HiramWare", price: "$6.99", rating: "4.6★", weakness: "Low-end positioning" }
      ],
      differentiators: [
        "Only garlic press with 6-clove capacity",
        "Steel core construction vs. aluminum competitors", 
        "Self-cleaning mechanism",
        "Lifetime durability guarantee",
        "Premium packaging and brand positioning"
      ],
      targetCustomers: [
        "Home cooking enthusiasts seeking professional tools",
        "Gift buyers looking for premium kitchen accessories",
        "Health-conscious cooks who use garlic frequently",
        "Quality-focused consumers willing to pay for durability"
      ]
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-surface-base border-b sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link href="/">
                <Button variant="ghost" size="sm" className="text-on-surface hover:text-white">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to Home
                </Button>
              </Link>
              <div>
                <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-6 h-6 text-keplo-accent" />
                  DEMO - COMING SOON
                </h1>
                <p className="text-on-surface-variant text-sm">Product Development Brief Preview</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <Badge variant="outline" className="text-keplo-accent border-keplo-accent/30 bg-keplo-accent/10">
                <Crown className="w-3 h-3 mr-1" />
                Demo Version
              </Badge>
              <Link href="/pricing">
                <Button variant="accent" className="font-semibold">
                  <Zap className="w-4 h-4 mr-2" />
                  Get Full Access
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto p-6 space-y-6">
        {/* Demo Notice */}
        <Alert className="border-keplo-accent/30 bg-keplo-accent/10">
          <Eye className="w-4 h-4 text-keplo-accent" />
          <AlertDescription className="text-keplo-accent">
            <strong>Demo Preview:</strong> This is a preview of our Product Development Brief feature. 
            AI chat is disabled in demo mode. <Link href="/pricing" className="underline hover:text-keplo-accent">Sign up</Link> to access the full interactive experience.
          </AlertDescription>
        </Alert>

        {/* Product Overview */}
        <Card className="bg-surface-base">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="text-2xl font-bold text-white mb-2">
                  {demoProductBrief.product.name}
                </CardTitle>
                <p className="text-lg text-on-surface mb-4">{demoProductBrief.product.tagline}</p>
                <div className="flex flex-wrap gap-3">
                  <Badge variant="outline" className="text-blue-300 border-blue-500">
                    <Package className="w-3 h-3 mr-1" />
                    {demoProductBrief.product.category}
                  </Badge>
                  <Badge variant="outline" className="text-green-300 border-green-500">
                    <DollarSign className="w-3 h-3 mr-1" />
                    {demoProductBrief.product.targetPrice}
                  </Badge>
                  <Badge variant="outline" className="text-purple-300 border-purple-500">
                    <Calendar className="w-3 h-3 mr-1" />
                    {demoProductBrief.product.developmentTimeline}
                  </Badge>
                </div>
              </div>
            </div>
          </CardHeader>
          
          <CardContent className="space-y-6">
            {/* Hero Image */}
            <div className="bg-gradient-to-b from-surface-low to-surface-base rounded-lg p-8 text-center">
              <div className="max-w-2xl mx-auto">
                <img
                  src={productImages[activeImageIndex]}
                  alt="Product visualization"
                  className="w-full max-w-md mx-auto rounded-lg shadow-2xl"
                />
                
                {/* Image Navigation */}
                <div className="flex justify-center gap-2 mt-6 flex-wrap">
                  {productImages.slice(0, 8).map((_, index) => (
                    <button
                      key={index}
                      onClick={() => setActiveImageIndex(index)}
                      className={`w-3 h-3 rounded-full transition-all ${
                        index === activeImageIndex
                          ? 'bg-keplo-accent w-8'
                          : 'bg-surface-high hover:bg-surface-lowest0'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Product Overview */}
            <div className="grid md:grid-cols-3 gap-6">
              <div className="space-y-3">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                  <Target className="w-5 h-5 text-blue-400" />
                  Concept
                </h3>
                <p className="text-on-surface text-sm">{demoProductBrief.overview.concept}</p>
              </div>
              <div className="space-y-3">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-green-400" />
                  Market Opportunity
                </h3>
                <p className="text-on-surface text-sm">{demoProductBrief.overview.marketOpportunity}</p>
              </div>
              <div className="space-y-3">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-keplo-accent" />
                  Unique Value
                </h3>
                <p className="text-on-surface text-sm">{demoProductBrief.overview.uniqueValue}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Key Features */}
        <Card className="bg-surface-base">
          <CardHeader>
            <CardTitle className="text-xl font-bold text-white flex items-center gap-2">
              <Zap className="w-5 h-5 text-keplo-accent" />
              Key Features & Innovation
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-6">
              {demoProductBrief.keyFeatures.map((feature, index) => (
                <div key={index} className="border-l-4 border-keplo-accent pl-4 space-y-2">
                  <h3 className="text-lg font-semibold text-white">{feature.title}</h3>
                  <p className="text-on-surface text-sm">{feature.description}</p>
                  <Badge variant="outline" className="text-keplo-accent border-keplo-accent">
                    {feature.impact}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Product Improvements */}
        <Card className="bg-surface-base">
          <CardHeader>
            <CardTitle className="text-xl font-bold text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-purple-400" />
              Strategic Improvements
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {demoProductBrief.improvements.map((improvement, index) => (
              <div key={index} className="border-l-4 border-purple-500 pl-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="mb-2">
                      <h3 className="text-lg font-semibold text-white">
                        {improvement.title}
                      </h3>
                    </div>
                    <p className="text-on-surface text-sm mb-3">{improvement.description}</p>
                    <div className="flex items-center gap-3">
                      <Badge variant={improvement.impact === 'High' ? 'default' : 'outline'} 
                             className="text-xs">
                        Impact: {improvement.impact}
                      </Badge>
                      <Badge variant="outline" className="text-xs">
                        Effort: {improvement.effort}
                      </Badge>
                      <span className="text-xs text-on-surface-variant">
                        {improvement.timeframe}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Market Positioning */}
        <Card className="bg-surface-base">
          <CardHeader>
            <CardTitle className="text-xl font-bold text-white flex items-center gap-2">
              <Target className="w-5 h-5 text-green-400" />
              Market Positioning & Strategy
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Competitors */}
            <div>
              <h3 className="text-lg font-semibold text-white mb-4">Primary Competitors</h3>
              <div className="grid md:grid-cols-3 gap-4">
                {demoProductBrief.marketPositioning.primaryCompetitors.map((competitor, index) => (
                  <div key={index} className="bg-surface-low rounded-lg p-4 space-y-2">
                    <h4 className="font-semibold text-white">{competitor.name}</h4>
                    <div className="flex items-center justify-between">
                      <span className="text-green-400 font-mono">{competitor.price}</span>
                      <span className="text-keplo-accent">{competitor.rating}</span>
                    </div>
                    <p className="text-on-surface-variant text-xs">{competitor.weakness}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Differentiators */}
            <div>
              <h3 className="text-lg font-semibold text-white mb-4">Key Differentiators</h3>
              <div className="grid md:grid-cols-2 gap-3">
                {demoProductBrief.marketPositioning.differentiators.map((diff, index) => (
                  <div key={index} className="flex items-center gap-2 text-on-surface">
                    <div className="w-2 h-2 bg-keplo-accent rounded-full" />
                    <span className="text-sm">{diff}</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Disabled Chat Section */}
        <Card className="bg-surface-base/50 border-dashed">
          <CardContent className="py-8 text-center">
            <div className="flex items-center justify-center gap-3 mb-4">
              <MessageCircle className="w-8 h-8 text-muted-foreground" />
              <Lock className="w-5 h-5 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold text-on-surface-variant mb-2">AI Chat Assistant</h3>
            <p className="text-muted-foreground mb-4">
              Interactive AI analysis and Q&A is available in the full version
            </p>
            <Link href="/pricing">
              <Button variant="accent">
                Upgrade to Chat with AI
              </Button>
            </Link>
          </CardContent>
        </Card>

        {/* Sample Shared Briefs */}
        <Card className="bg-surface-base/50">
          <CardHeader>
            <div className="flex items-center gap-3">
              <Share2 className="w-6 h-6 text-purple-400" />
              <CardTitle className="text-white">Sample Shared Briefs</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-on-surface mb-6">
              Explore real product development briefs shared by our users. Each brief contains 
              comprehensive analysis, market insights, and actionable strategies.
            </p>
            
            <div className="grid gap-4 sm:grid-cols-1 lg:grid-cols-3">
              <div className="bg-surface-high/50 rounded-lg p-4">
                <h4 className="font-semibold text-white mb-2">🐕 Pet Supplements</h4>
                <p className="text-sm text-on-surface-variant mb-3">
                  Comprehensive analysis for Zesty Paws Hip & Joint supplements
                </p>
                <Link href="/shared-brief/ac8q-W4_iV0Ttw1_">
                  <Button size="sm" className="w-full bg-purple-600 hover:bg-purple-700">
                    <Eye className="w-4 h-4 mr-2" />
                    View Brief
                  </Button>
                </Link>
              </div>

              <div className="bg-surface-high/50 rounded-lg p-4">
                <h4 className="font-semibold text-white mb-2">💡 LED Lantern</h4>
                <p className="text-sm text-on-surface-variant mb-3">
                  Strategic brief for rechargeable camping equipment
                </p>
                <Link href="/shared-brief/CU_6zTke3MajcF37">
                  <Button size="sm" className="w-full bg-purple-600 hover:bg-purple-700">
                    <Eye className="w-4 h-4 mr-2" />
                    View Brief
                  </Button>
                </Link>
              </div>

              <div className="bg-surface-high/50 rounded-lg p-4">
                <h4 className="font-semibold text-white mb-2">🧄 Kitchen Tools</h4>
                <p className="text-sm text-on-surface-variant mb-3">
                  Professional-grade garlic press development strategy
                </p>
                <Link href="/shared-brief/1ig9JoNqCMODn5oY">
                  <Button size="sm" className="w-full bg-purple-600 hover:bg-purple-700">
                    <Eye className="w-4 h-4 mr-2" />
                    View Brief
                  </Button>
                </Link>
              </div>
            </div>

            <div className="mt-6 p-4 bg-purple-900/20 border border-purple-700/30 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-5 h-5 text-purple-400" />
                <span className="font-medium text-purple-300">Try the Share Feature</span>
              </div>
              <p className="text-sm text-on-surface-variant">
                Each shared brief is fully interactive with complete analysis data, 
                generated images, and strategic recommendations. This demonstrates 
                the sharing functionality available to all users.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Bottom CTA */}
        <div className="text-center py-8 border-t">
          <h3 className="text-2xl font-bold text-white mb-4">
            Ready to create your own Product Development Briefs?
          </h3>
          <p className="text-on-surface mb-6 max-w-2xl mx-auto">
            Get access to the full platform with AI-powered analysis, interactive chat, 
            and comprehensive product development insights.
          </p>
          <div className="flex items-center justify-center gap-4">
            <Link href="/pricing">
              <Button variant="accent" className="font-semibold px-8 py-3">
                <Zap className="w-4 h-4 mr-2" />
                Start Free Trial
              </Button>
            </Link>
            <Link href="/">
              <Button variant="outline" className="border-surface-bright text-on-surface hover:text-white px-8 py-3">
                Learn More
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}