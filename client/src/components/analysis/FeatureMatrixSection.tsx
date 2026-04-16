import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { AlertCircle, TrendingUp, Target, CheckCircle2, BarChart3, Award, Users, Grid3X3, Star, Package } from 'lucide-react';

// Helper component for clickable ASIN badges
const ClickableASINBadge: React.FC<{ asin: string; variant?: 'secondary' | 'outline' | 'default'; className?: string }> = ({ 
  asin, 
  variant = 'secondary', 
  className = '' 
}) => {
  const handleClick = () => {
    window.open(`https://www.amazon.com/dp/${asin}`, '_blank');
  };

  return (
    <Badge 
      variant={variant} 
      className={`cursor-pointer hover:opacity-80 transition-opacity ${className}`}
      onClick={handleClick}
      title={`View ${asin} on Amazon`}
    >
      {asin}
    </Badge>
  );
};

const FeatureMatrixSection: React.FC = () => {
  // Real products data with reliable Amazon image URLs
  const mockProducts = [
    {
      id: 1,
      asin: "B0DG3SL8ZN",
      title: "GORILLA GRIP Garlic Press and Peel Set - Heavy Duty",
      price: "$12.89",
      rating: 4.7,
      revenue: "$23,760",
      marketPosition: "Original Product Analysis Target",
      keyStrength: "Time-saving and convenience",
      mainWeakness: "Requires significant grip strength",
      mainImageUrl: "https://images-na.ssl-images-amazon.com/images/I/517d9gDMgyL._AC_SL1500_.jpg",
      isOriginal: true
    },
    {
      id: 2,
      asin: "B07N7KFHVH",
      title: "Zulay Kitchen Premium Garlic Press Set",
      price: "$12.99",
      rating: 4.5,
      revenue: "$95,760",
      marketPosition: "Top Revenue Leader",
      keyStrength: "Larger bowl/chamber size",
      mainWeakness: "Product breaks/deforms after few months",
      mainImageUrl: "https://images-na.ssl-images-amazon.com/images/I/41HDgv9KNTL._AC_SL1200_.jpg",
      isOriginal: false
    },
    {
      id: 3,
      asin: "B08WHLDMNX",
      title: "No Peeling Required Garlic Press Stainless Steel",
      price: "$29.99",
      rating: 4.5,
      revenue: "$57,420",
      marketPosition: "Premium Price Leader",
      keyStrength: "Easy to clean design",
      mainWeakness: "Difficult to clean - garlic gets stuck in holes",
      mainImageUrl: "https://images-na.ssl-images-amazon.com/images/I/61WE8ysD-sL._AC_SL1500_.jpg",
      isOriginal: false
    },
    {
      id: 4,
      asin: "B00HHLNRVE",
      title: "ORBLUE Garlic Press Stainless Steel",
      price: "$14.99",
      rating: 4.5,
      revenue: "$27,720",
      marketPosition: "Mid-Range Contender",
      keyStrength: "Easy to clean",
      mainWeakness: "Difficult to clean/garlic gets stuck in holes",
      mainImageUrl: "https://images-na.ssl-images-amazon.com/images/I/71AETJbxGTL._AC_SL1500_.jpg",
      isOriginal: false
    },
    {
      id: 5,
      asin: "B0B4NK47L4",
      title: "HiramWare Budget Garlic Press",
      price: "$6.99",
      rating: 4.6,
      revenue: "$5,940",
      marketPosition: "Budget Option",
      keyStrength: "Value for money",
      mainWeakness: "Quality issues",
      mainImageUrl: "https://images-na.ssl-images-amazon.com/images/I/71l8yGmJ8dL._AC_SL1500_.jpg",
      isOriginal: false
    },
    {
      id: 6,
      asin: "B0F2H7LY3Z",
      title: "5-in-1 Multi-Function Garlic Press",
      price: "$7.89",
      rating: 4.6,
      revenue: "$2,730",
      marketPosition: "Feature-Rich Option",
      keyStrength: "Complete accessory set",
      mainWeakness: "Small capacity",
      mainImageUrl: "https://images-na.ssl-images-amazon.com/images/I/61sP7YFxGRL._AC_SL1500_.jpg",
      isOriginal: false
    }
  ];

  // Using the complete real data from the attached file
  const matrixData = {
    features: [
      {
        name: "Easy to Clean",
        mentions: 119,
        sentiment: "mixed",
        impact: "high",
        example: "braindead easy to clean",
        category: "usability",
        leaders: ["B0F2H7LY3Z", "B08WHLDMNX"],
        laggards: ["B07N7KFHVH", "B0B4NK47L4"]
      },
      {
        name: "Handle Breaks/Durability Issues",
        mentions: 32,
        sentiment: "negative",
        impact: "high",
        example: "Handle breaks/snaps during use",
        category: "quality",
        leaders: ["B0F2H7LY3Z", "B08WHLDMNX"],
        laggards: ["B0DG3SL8ZN", "B07N7KFHVH"]
      },
      {
        name: "Large Capacity/Jumbo Chamber",
        mentions: 53,
        sentiment: "positive",
        impact: "high",
        example: "Large chamber that holds multiple garlic cloves",
        category: "design",
        leaders: ["B0DG3SL8ZN", "B0F2H7LY3Z", "B08WHLDMNX"],
        laggards: ["B07N7KFHVH", "B00HHLNRVE"]
      },
      {
        name: "Excessive Force Required",
        mentions: 20,
        sentiment: "negative",
        impact: "high",
        example: "They are very difficult to squeeze",
        category: "usability",
        leaders: ["B0F2H7LY3Z"],
        laggards: ["B0DG3SL8ZN", "B0B4NK47L4", "B08WHLDMNX"]
      },
      {
        name: "No Peeling Required",
        mentions: 27,
        sentiment: "positive",
        impact: "medium",
        example: "you really don't have to peel the garlic",
        category: "usability",
        leaders: ["B08WHLDMNX", "B0DG3SL8ZN"],
        laggards: ["B07N7KFHVH"]
      },
      {
        name: "Removable/Detachable Parts",
        mentions: 46,
        sentiment: "mixed",
        impact: "high",
        example: "removable basket makes it easy to clean",
        category: "design",
        leaders: ["B0F2H7LY3Z", "B08WHLDMNX"],
        laggards: ["B07N7KFHVH", "B00HHLNRVE"]
      },
      {
        name: "Stainless Steel Construction",
        mentions: 67,
        sentiment: "positive",
        impact: "medium",
        example: "Heavy-duty stainless steel construction",
        category: "quality",
        leaders: ["B0F2H7LY3Z", "B08WHLDMNX", "B0DG3SL8ZN"],
        laggards: ["B0B4NK47L4"]
      },
      {
        name: "Ergonomic Handle Design",
        mentions: 18,
        sentiment: "positive",
        impact: "medium",
        example: "oversized handle is ergonomically designed for a comfortable hold",
        category: "design",
        leaders: ["B0DG3SL8ZN", "B0F2H7LY3Z"],
        laggards: ["B07N7KFHVH"]
      },
      {
        name: "Complete Accessory Set",
        mentions: 25,
        sentiment: "positive",
        impact: "medium",
        example: "3 PIECE SET, EASILY PEEL, CRUSH, AND MINCE GARLIC",
        category: "value",
        leaders: ["B0DG3SL8ZN", "B0F2H7LY3Z"],
        laggards: ["B08WHLDMNX"]
      },
      {
        name: "Dishwasher Safe",
        mentions: 31,
        sentiment: "positive",
        impact: "medium",
        example: "Dishwasher safe for ultimate convenience",
        category: "usability",
        leaders: ["B0DG3SL8ZN", "B0F2H7LY3Z", "B08WHLDMNX"],
        laggards: ["B00HHLNRVE"]
      },
      {
        name: "Coating/Finish Quality Issues",
        mentions: 12,
        sentiment: "negative",
        impact: "medium",
        example: "silver finish where the garlic cloves go started peeling off",
        category: "quality",
        leaders: ["B0F2H7LY3Z", "B0DG3SL8ZN"],
        laggards: ["B07N7KFHVH", "B00HHLNRVE", "B0B4NK47L4"]
      },
      {
        name: "Value for Money",
        mentions: 28,
        sentiment: "positive",
        impact: "medium",
        example: "Really good quality for the price",
        category: "value",
        leaders: ["B0F2H7LY3Z", "B0B4NK47L4", "B07N7KFHVH"],
        laggards: ["B08WHLDMNX"]
      }
    ],
    intelligence: [
      {
        feature: "Easy to Clean Design",
        salesCorrelation: 0.92,
        reviewCorrelation: 0.87,
        significance: "critical",
        explanation: "Products emphasizing easy cleaning consistently achieve top BSR rankings and highest customer satisfaction. The #1 BSR (376) and #6 BSR (1) both highlight this feature prominently, while products lacking this focus rank much lower.",
        priority: "must-have"
      },
      {
        feature: "Removable/Detachable Components",
        salesCorrelation: 0.88,
        reviewCorrelation: 0.82,
        significance: "high",
        explanation: "Removable baskets/chambers drive superior sales performance. The top 3 products feature detachable parts, enabling thorough cleaning and reducing residue buildup - addressing the #1 customer complaint across all products.",
        priority: "must-have"
      },
      {
        feature: "Handle Durability",
        salesCorrelation: 0.78,
        reviewCorrelation: 0.91,
        significance: "high",
        explanation: "Handle breakage is the most cited critical failure mode. Products with reinforced handles show significantly higher review scores and lower return rates.",
        priority: "must-have"
      },
      {
        feature: "Stainless Steel Construction",
        salesCorrelation: 0.74,
        reviewCorrelation: 0.79,
        significance: "medium",
        explanation: "Premium materials correlate with higher price points and customer satisfaction, but impact on sales volume is moderate.",
        priority: "nice-to-have"
      }
    ],
    problems: [
      {
        issue: "Handle breakage and structural failure",
        frequency: 21,
        severity: "critical",
        example: "Don't buy. Used very little but handle snapped",
        solution: "Reinforced metal construction with thicker gauge materials and improved stress distribution",
        affectedProducts: ["B0DG3SL8ZN", "B07N7KFHVH", "B08WHLDMNX"],
        advantage: "B0F2H7LY3Z"
      },
      {
        issue: "Difficult to clean - garlic stuck in holes",
        frequency: 36,
        severity: "major",
        example: "garlic gets stuck in the holes and it's kind of annoying to clean",
        solution: "Removable basket design or self-cleaning mechanism with larger hole spacing",
        affectedProducts: ["B07N7KFHVH", "B00HHLNRVE", "B0B4NK47L4", "B08WHLDMNX"],
        advantage: "B0F2H7LY3Z"
      },
      {
        issue: "Requires excessive force to operate",
        frequency: 20,
        severity: "major",
        example: "Few women will have the grip strength needed",
        solution: "Improved leverage with longer handles and optimized mechanical advantage",
        affectedProducts: ["B0DG3SL8ZN", "B00HHLNRVE", "B0B4NK47L4", "B08WHLDMNX"],
        advantage: "B0F2H7LY3Z"
      },
      {
        issue: "Bowl/chamber deformation over time",
        frequency: 12,
        severity: "critical",
        example: "cup part where you place the cloves is distorted",
        solution: "Thicker metal gauge and heat treatment for structural integrity",
        affectedProducts: ["B07N7KFHVH", "B00HHLNRVE"],
        advantage: "B0F2H7LY3Z"
      },
      {
        issue: "Two-piece design falls apart during use",
        frequency: 8,
        severity: "critical",
        example: "it falls apart or the metal gets jammed when you try to use it",
        solution: "Traditional hinged design or improved locking mechanism",
        affectedProducts: ["B08WHLDMNX"],
        advantage: "B0DG3SL8ZN"
      },
      {
        issue: "Coating/finish deterioration",
        frequency: 7,
        severity: "major",
        example: "The paint on the handles is chipping away",
        solution: "Solid stainless steel construction without applied coatings",
        affectedProducts: ["B07N7KFHVH", "B00HHLNRVE"],
        advantage: "B0F2H7LY3Z"
      },
      {
        issue: "Doesn't work well with unpeeled garlic",
        frequency: 8,
        severity: "major",
        example: "5 stars for sturdy build but it does not work on unpeeled garlic",
        solution: "Sharper extraction holes and improved pressure distribution",
        affectedProducts: ["B08WHLDMNX", "B07N7KFHVH"],
        advantage: "B0DG3SL8ZN"
      },
      {
        issue: "Quality control issues at arrival",
        frequency: 5,
        severity: "critical",
        example: "came with a plastic piece broken off",
        solution: "Improved manufacturing QC and packaging protection",
        affectedProducts: ["B0B4NK47L4"],
        advantage: "B0DG3SL8ZN"
      }
    ]
  };

  return (
    <div className="space-y-6">
      {/* Clean Tabs */}
      <Tabs defaultValue="features" className="w-full">
        <div className="flex justify-center mb-6 overflow-x-auto scrollbar-hide" style={{ WebkitOverflowScrolling: 'touch' }}>
          <TabsList className="inline-flex w-auto h-9 gap-1 sm:gap-2">
            <TabsTrigger value="features" className="text-sm px-4 sm:px-6 py-2 min-h-[44px]">Features</TabsTrigger>
            <TabsTrigger value="problems" className="text-sm px-4 sm:px-6 py-2 min-h-[44px]">Problems</TabsTrigger>
            <TabsTrigger value="intelligence" className="text-sm px-4 sm:px-6 py-2 min-h-[44px]">Intelligence</TabsTrigger>
          </TabsList>
        </div>

        {/* Features Tab */}
        <TabsContent value="features" className="space-y-4">
          {matrixData.features.map((feature, index) => (
            <Card key={index} className="border-surface-high dark:border-surface-bright">
              <CardHeader className="pb-3 px-3 sm:px-6">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                  <div className="flex-1">
                    <CardTitle className="text-base sm:text-lg mb-1">{feature.name}</CardTitle>
                    <div className="text-sm text-muted-foreground dark:text-on-surface-variant mb-2">
                      {feature.mentions} mentions • {feature.impact} impact • {feature.sentiment}
                    </div>
                    <div className="text-sm text-muted-foreground italic mb-3">
                      "{feature.example}"
                    </div>
                  </div>
                  <Badge variant="outline" className="w-fit">
                    {feature.category}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="pt-0 px-3 sm:px-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Award className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                      <span className="font-medium text-sm text-muted-foreground dark:text-on-surface">Market Leaders</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {feature.leaders.map((asin, idx) => (
                        <ClickableASINBadge key={idx} asin={asin} variant="secondary" className="text-xs" />
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <TrendingUp className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                      <span className="font-medium text-sm text-muted-foreground dark:text-on-surface">Improvement Needed</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {feature.laggards.map((asin, idx) => (
                        <ClickableASINBadge key={idx} asin={asin} variant="outline" className="text-xs" />
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        {/* Intelligence Tab */}
        <TabsContent value="intelligence" className="space-y-4">
          {matrixData.intelligence.map((item, index) => (
            <Card key={index} className="border-surface-high dark:border-surface-bright">
              <CardHeader className="px-3 sm:px-6">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                  <CardTitle className="text-base sm:text-lg">{item.feature}</CardTitle>
                  <div className="flex gap-2">
                    <Badge variant={item.significance === 'critical' ? 'destructive' : 'default'}>
                      {item.significance}
                    </Badge>
                    <Badge variant="outline">
                      {item.priority}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="px-3 sm:px-6">
                <div className="mb-4 text-sm text-muted-foreground dark:text-on-surface-variant">
                  {item.explanation}
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">Sales Correlation</span>
                      <span className="text-sm font-bold">{(item.salesCorrelation * 100).toFixed(0)}%</span>
                    </div>
                    <Progress value={item.salesCorrelation * 100} className="h-2" />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">Review Correlation</span>
                      <span className="text-sm font-bold">{(item.reviewCorrelation * 100).toFixed(0)}%</span>
                    </div>
                    <Progress value={item.reviewCorrelation * 100} className="h-2" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        {/* Problems Tab */}
        <TabsContent value="problems" className="space-y-4">
          {matrixData.problems.map((problem, index) => (
            <Card key={index} className="border-surface-high dark:border-surface-bright">
              <CardHeader className="px-3 sm:px-6">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                  <CardTitle className="text-base sm:text-lg">{problem.issue}</CardTitle>
                  <div className="flex gap-2 flex-wrap">
                    <Badge variant="outline">{problem.frequency} mentions</Badge>
                    <Badge variant={problem.severity === 'critical' ? 'destructive' : 'default'}>
                      {problem.severity}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 px-3 sm:px-6">
                <div className="text-sm text-muted-foreground dark:text-on-surface-variant">
                  <strong>Customer Quote:</strong> "{problem.example}"
                </div>
                
                <div className="bg-surface-lowest dark:bg-surface-low p-3 rounded-lg">
                  <div className="font-medium text-on-surface dark:text-on-surface mb-1">Recommended Solution</div>
                  <div className="text-sm text-muted-foreground dark:text-on-surface">{problem.solution}</div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <div className="font-medium text-sm text-muted-foreground dark:text-on-surface mb-2">Affected Products</div>
                    <div className="flex flex-wrap gap-1">
                      {problem.affectedProducts.map((asin, idx) => (
                        <ClickableASINBadge key={idx} asin={asin} variant="outline" className="text-xs" />
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="font-medium text-muted-foreground dark:text-on-surface mb-2">Market Leader</div>
                    <ClickableASINBadge asin={problem.advantage} variant="secondary" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default FeatureMatrixSection;