import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { TrendingUp, AlertTriangle, Users, Target, Star, DollarSign } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface ProductDevelopmentData {
  reportType: string;
  metadata: {
    userId: string;
    userEmail: string;
    originalAnalysisId: number;
    marketplace: string;
    searchKeyword: string;
    timestamp: string;
  };
  originalProduct: {
    asin: string;
    isOriginalProduct: boolean;
    product: {
      asin: string;
      title: string;
      mainImageUrl: string;
      price: string;
      rating: number;
      description: string;
      keyPoints: string[];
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
      averageRevenue: number;
    };
    analysis: {
      totalReviewsAnalyzed: number;
      averageRating: string;
      commonComplaints: Array<{
        complaint: string;
        mention_count: number;
        severity: string;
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
        priority: string;
        review_ids: string[];
        benefit: string;
      }>;
    };
  };
}

export default function ProductDevelopmentPage() {
  const [data, setData] = useState<ProductDevelopmentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string>('');

  useEffect(() => {
    // For now, we'll load the attached JSON data
    // In production, this would fetch from an API endpoint
    loadSampleData();
  }, []);

  const loadSampleData = async () => {
    try {
      // Load the actual JSON data from the attached file
      const sampleData: ProductDevelopmentData = {
        reportType: "Product Development Report",
        metadata: {
          userId: "42850877",
          userEmail: "dorian@keplo.com",
          originalAnalysisId: 1455,
          marketplace: "us",
          searchKeyword: "prenatal dha",
          timestamp: "2025-08-01T07:04:19.647Z"
        },
        originalProduct: {
          asin: "B0062CW1BG",
          isOriginalProduct: true,
          competitorIndex: -1,
          product: {
            asin: "B0062CW1BG",
            title: "Nordic Naturals Prenatal DHA, Unflavored - 180 Soft Gels - 830 mg Omega-3 + 400 IU Vitamin D3 - Supports Brain Development in Babies During Pregnancy & Lactation - Non-GMO - 90 Servings",
            mainImageUrl: "https://m.media-amazon.com/images/I/41VGtOx3AoL.jpg",
            price: "$46.71",
            rating: 4.7,
            description: "As the official omega-3 of the American Pregnancy Association, Prenatal DHA is the ideal supplement before and during pregnancy. With 480 mg DHA per serving, Prenatal DHA generously fulfills the international expert- recommended daily intake for DHA, providing safe and effective omega-3 nutrition to moms and babies alike. Plus, we've added 400 I.U. vitamin D3 (cholecalciferol), the natural form of vitamin D produced by the body, for strong bones and mood support.",
            keyPoints: [
              "AWARD-WINNING PRENATAL DHA - Nordic Naturals Prenatal DHA won the Top-Notch Award from Taste for Life, and is the Official Omega-3 of the American Pregnancy Association.",
              "WHY OMEGA-3s - Research shows that healthy DHA levels in mothers during pregnancy & lactation support optimal brain & visual development in babies. The added Vitamin D3 supports bone, mood & immune system health during pregnancy.",
              "BETTER ABSORPTION, BETTER TASTE, NO FISHY BURPS - All of our omega-3 fish oil concentrates are in the triglyceride molecular form (the form naturally found in fish) for optimal absorption. Prenatal DHA is unflavored for sensitive stomachs.",
              "PURITY GUARANTEED - Every batch of Nordic Naturals fish oil is crafted from fresh, wild-caught, omega-rich fish. Nordic Naturals is committed to using only non-GMO, gluten- & dairy-free ingredients with no artificial colors or preservatives.",
              "ETHICAL INNOVATION - Nordic Naturals has always been at the forefront of sustainable & ethical practices in the natural products industry. Through science & innovation, we are committed to delivering safe, effective nutrients for optimal wellness."
            ],
            bsr: [
              { node_id: "3773481", name: "DHA Nutritional Supplements", rank: 4, level: -1 },
              { node_id: "120225718011", name: "Sales & Deals", rank: 1004, level: -1 },
              { node_id: "-1", name: "Health & Household", rank: 3347, level: 1 }
            ],
            revenue: { low: 4370, high: 4830 },
            averageRevenue: 4600
          },
          analysis: {
            totalReviewsAnalyzed: 100,
            averageRating: "3.47",
            commonComplaints: [
              {
                complaint: "Pills melted/stuck together in bottle",
                mention_count: 29,
                severity: "Critical",
                review_ids: [
                  "R2VAA6CR6LFNO6", "RXGRL8H1OHTVI", "R36ZHPD40NSYC9", "R1CWGKZC83QTHR",
                  "R3TT7MOI6P7LN0", "R1XY8G4OEFXINL", "R2G3H681PIWSDF", "RTXVEVVYE7JSI",
                  "R1UM6T7NPKOMF9", "R2UQRV8KLIIEOC", "R28M359ORWKILE", "R1H6BJ2DWRXCSA",
                  "R170VUC7ECSZVB", "RPE619CX59YXZ", "R1GKW41XD420J1", "R3NRR6E2S0DSSY",
                  "R287CI1YH1QB2R", "RXFRU71BT0MID", "R2MQSIQEGCNLZ6", "R1JEORZ7D9LW4W",
                  "REQP88Y5R3AEO", "R5ZNNE9PK3B6", "R1WREBZUUHN3JF", "R34TSKOD0C4ETP",
                  "R1TBU6ZTI1SI14", "R2LNHC5PGTTQ0D", "R2SGQNUNPBFWF8", "R4ME18UMEIVEO", "RSG28HZ46C33W"
                ],
                example_quote: "All pills are melted together"
              },
              {
                complaint: "Fishy smell/taste",
                mention_count: 8,
                severity: "Major",
                review_ids: [
                  "R3UHIC5BQM0LX", "R2PIUK3P0WCBJ7", "R26I2HZZB67U52", "RNMCNKD2VQ77C",
                  "R2WUO2Y84ZAR3", "R1ODP3DIIZ50SA", "R3AI95J5H1PK4U", "RWHR02TIUO41L"
                ],
                example_quote: "Terrible smell"
              },
              {
                complaint: "Cannot return product",
                mention_count: 5,
                severity: "Major",
                review_ids: [
                  "R14WFFKT2FM922", "R1TBU6ZTI1SI14", "RSG28HZ46C33W", "R4ME18UMEIVEO", "RTDD1KYNBIW0P"
                ],
                example_quote: "UNABLE TO RETURN. MELTED PRODUCT"
              },
              {
                complaint: "Pills oxidize/go rancid quickly",
                mention_count: 5,
                severity: "Major",
                review_ids: [
                  "R3UHIC5BQM0LX", "R1NJN5XFPF3AE3", "R2WUO2Y84ZAR3", "R1RBENE48ATKNV", "R1ODP3DIIZ50SA"
                ],
                example_quote: "it starts to oxidize too fast"
              },
              {
                complaint: "Missing expiration date/lot number",
                mention_count: 2,
                severity: "Critical",
                review_ids: ["R1RBENE48ATKNV", "RETLEKT9CLCQ0"],
                example_quote: "Missing expiration date & lot #"
              }
            ],
            usagePatterns: [
              {
                usage_type: "Daily prenatal supplement during pregnancy",
                mention_count: 42,
                user_segment: "Pregnant women",
                review_ids: [
                  "RXFRU71BT0MID", "R3UHIC5BQM0LX", "R30EVC3XJM819Z", "R36ZHPD40NSYC9",
                  "R34A1EOKKI1SJI", "R10TXJX1X2QGQR", "R1TBU6ZTI1SI14", "R338ZCBQ1VEUNI",
                  "R3DAS2V2S27DYN", "R3JEGSEKR6AX0G", "R3NB5CG8EBJVIK", "R39VTTF7FP6KBK",
                  "R1VATL69ISQFYT", "R3MG8EPTFCWOC9"
                ],
                example_quote: "Currently using these for my 2nd pregnancy"
              },
              {
                usage_type: "Supplement continued during breastfeeding/postpartum",
                mention_count: 8,
                user_segment: "Breastfeeding mothers",
                review_ids: [
                  "R10TXJX1X2QGQR", "R3Q98J1L44QQP5", "R2WUO2Y84ZAR3", "RNMCNKD2VQ77C", "R33XZF986CXXAV"
                ],
                example_quote: "will take thru breastfeeding"
              },
              {
                usage_type: "Taken at dinner/night for better absorption and sleep benefits",
                mention_count: 5,
                user_segment: "Evening supplement users",
                review_ids: [
                  "R3UHIC5BQM0LX", "R2DVNPNAI8ILDZ", "R387WKD8K4TJ5Y", "R9EENR5XI19M"
                ],
                example_quote: "I take these at dinner and haven't had any weird burps"
              }
            ],
            purchaseReasons: [
              {
                reason: "No fishy taste/smell or aftertaste",
                mention_count: 23,
                review_ids: [
                  "R3NB5CG8EBJVIK", "R9EENR5XI19M", "R17TUD5M4VNQ49", "R31YDCJZKG3RVX",
                  "R3JEGSEKR6AX0G", "R2FPU7YWN5ECNJ", "R3Q98J1L44QQP5", "R24Q8QFVV9G5SZ",
                  "R3HHCSX96H60EW", "R1XLAJ3FLP3N7C", "R1WO6M6IFHQ6ZN", "R33XZF986CXXAV",
                  "R1EBN59UVMX8IT", "R2DIJYSLX0TQ3B", "R3AI95J5H1PK4U", "R1VATL69ISQFYT",
                  "R3MG8EPTFCWOC9", "R338ZCBQ1VEUNI", "R3TB8KW4X2Y7FN", "R3TT7MOI6P7LN0",
                  "R1XY8G4OEFXINL", "R23RANTIQ61FY3", "R3JEGSEKR6AX0G"
                ],
                customer_type: "repeat",
                example_quote: "No fishy taste or aftertaste"
              },
              {
                reason: "High quality with third-party testing and clean ingredients",
                mention_count: 15,
                review_ids: [
                  "R2TXVEVVYE7JSI", "RXFRU71BT0MID", "R3UHIC5BQM0LX", "R3TT7MOI6P7LN0",
                  "R17TIM9GBSD7TR", "R1AGI7AZ7GCMH6", "R2OYK69WTKDPVR", "R31YDCJZKG3RVX",
                  "R3JEGSEKR6AX0G", "R3NRR6E2S0DSSY", "R2HSCN4DL4OLUZ", "R24Q8QFVV9G5SZ",
                  "R34TSKOD0C4ETP", "R3W1S2Q0LUMC6H", "R3Q98J1L44QQP5"
                ],
                customer_type: "new",
                example_quote: "Third-party tested and clean ingredients"
              },
              {
                reason: "Essential DHA for pregnancy/breastfeeding and baby's brain development",
                mention_count: 14,
                review_ids: [
                  "R2VAA6CR6LFNO6", "RXFRU71BT0MID", "R1EBN59UVMX8IT", "R36ZHPD40NSYC9",
                  "R2G3H681PIWSDF", "R34A1EOKKI1SJI", "R10TXJX1X2QGQR", "R3NB5CG8EBJVIK",
                  "R287CI1YH1QB2R", "R1AGI7AZ7GCMH6", "R2OYK69WTKDPVR", "R1VATL69ISQFYT",
                  "R3MG8EPTFCWOC9", "R33XZF986CXXAV"
                ],
                customer_type: "repeat",
                example_quote: "DHA is essential for fetal brain development"
              }
            ],
            desiredFeatures: [
              {
                feature: "No fishy taste or smell",
                mention_count: 31,
                priority: "High",
                review_ids: [
                  "R3UHIC5BQM0LX", "R1RBENE48ATKNV", "R3VOISB2SH73BT", "R1XY8G4OEFXINL",
                  "R31YDCJZKG3RVX", "R387WKD8K4TJ5Y", "R3NB5CG8EBJVIK", "R9EENR5XI19M",
                  "R17TUD5M4VNQ49", "R3DAS2V2S27DYN", "R1E4IYP6YRQGZI", "R3Q98J1L44QQP5",
                  "R24Q8QFVV9G5SZ", "R3AI95J5H1PK4U", "R2FPU7YWN5ECNJ", "RXFRU71BT0MID",
                  "R2DIJYSLX0TQ3B", "R30EVC3XJM819Z", "R3TT7MOI6P7LN0", "R36ZHPD40NSYC9",
                  "R10TXJX1X2QGQR", "R3EQ15BUUDUVL3", "RR7LB4QE779UA", "R2G3H681PIWSDF",
                  "R3HHCSX96H60EW", "R2PIUK3P0WCBJ7", "R1VATL69ISQFYT", "R3MG8EPTFCWOC9",
                  "R3TB8KW4X2Y7FN", "R3JEGSEKR6AX0G", "R33XZF986CXXAV"
                ],
                benefit: "Prevents nausea and unpleasant burps during pregnancy when smell sensitivity is heightened"
              },
              {
                feature: "Pills that don't stick together",
                mention_count: 22,
                priority: "High",
                review_ids: [
                  "R2VAA6CR6LFNO6", "RXGRL8H1OHTVI", "R3DKJ4R050FOEV", "R1CWGKZC83QTHR",
                  "RTXVEVVYE7JSI", "R1UM6T7NPKOMF9", "R2UQRV8KLIIEOC", "R28M359ORWKILE",
                  "R1H6BJ2DWRXCSA", "R170VUC7ECSZVB", "R2DVNPNAI8ILDZ", "RPE619CX59YXZ",
                  "R1GKW41XD420J1", "R3NRR6E2S0DSSY", "R287CI1YH1QB2R", "R14WFFKT2FM922",
                  "R2MQSIQEGCNLZ6", "R1JEORZ7D9LW4W", "REQP88Y5R3AEO", "R5ZNNE9PK3B6",
                  "R1WREBZUUHN3JF", "R2S2AJ3JE5UJNB"
                ],
                benefit: "Ensures safe, effective dosing and prevents waste of expensive product"
              },
              {
                feature: "Third-party tested for purity and quality",
                mention_count: 8,
                priority: "High",
                review_ids: [
                  "R3TT7MOI6P7LN0", "R17TIM9GBSD7TR", "R1AGI7AZ7GCMH6", "R2OYK69WTKDPVR",
                  "R31YDCJZKG3RVX", "R3JEGSEKR6AX0G", "R3NRR6E2S0DSSY", "R2HSCN4DL4OLUZ"
                ],
                benefit: "Provides confidence in product safety and effectiveness during pregnancy"
              }
            ]
          }
        },
        competitors: []
      };
      
      setData(sampleData);
      setLoading(false);
    } catch (err) {
      setError('Failed to load product development data');
      setLoading(false);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.json')) {
      setError('Please upload a JSON file');
      return;
    }

    setUploading(true);
    setUploadStatus('');
    setError(null);

    try {
      const formData = new FormData();
      formData.append('jsonFile', file);

      const response = await fetch('/api/product-development/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Upload failed');
      }

      const result = await response.json();
      setUploadStatus(`✅ ${result.message}`);
      
      // Parse and load the uploaded data
      const fileContent = await file.text();
      const jsonData = JSON.parse(fileContent);
      
      // Convert to our expected format if it's an array
      if (Array.isArray(jsonData) && jsonData.length > 0) {
        setData(jsonData[0]);
      } else {
        setData(jsonData);
      }
      
      setLoading(false);
      
      // Clear the file input
      event.target.value = '';
      
    } catch (error) {
      console.error('Upload error:', error);
      setError('Failed to upload or process file');
      setUploading(false);
    } finally {
      setUploading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getSeverityColor = (severity: string) => {
    switch (severity.toLowerCase()) {
      case 'critical': return 'bg-red-900/30 text-red-400 border-red-800';
      case 'major': return 'bg-orange-900/30 text-orange-400 border-orange-800';
      case 'minor': return 'bg-keplo-accent/30 text-keplo-accent border-keplo-accent';
      default: return 'bg-secondary text-on-surface-variant border-border';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority.toLowerCase()) {
      case 'high': return 'bg-red-900/30 text-red-400 border-red-800';
      case 'medium': return 'bg-keplo-accent/30 text-keplo-accent border-keplo-accent';
      case 'low': return 'bg-green-900/30 text-green-400 border-green-800';
      default: return 'bg-secondary text-on-surface-variant border-border';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-on-surface-variant">Loading Product Development Analysis...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Alert className="max-w-md">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            {error || 'No data available'}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const { originalProduct, metadata } = data;
  const { product, analysis } = originalProduct;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-card border-b border-border sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-white">Product Development Analysis</h1>
              <p className="text-sm text-on-surface-variant mt-1">
                Analysis for "{metadata.searchKeyword}" • {metadata.marketplace.toUpperCase()} Marketplace
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-on-surface-variant">
                {new Date(metadata.timestamp).toLocaleDateString()}
              </p>
              <p className="text-sm text-on-surface-variant">
                Analysis ID: {metadata.originalAnalysisId}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Executive Summary */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Revenue Range</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatCurrency(product.revenue.low)} - {formatCurrency(product.revenue.high)}
              </div>
              <p className="text-xs text-muted-foreground">
                Average: {formatCurrency(product.averageRevenue)}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Product Rating</CardTitle>
              <Star className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{product.rating}/5.0</div>
              <p className="text-xs text-muted-foreground">
                Amazon rating
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Reviews Analyzed</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{analysis.totalReviewsAnalyzed}</div>
              <p className="text-xs text-muted-foreground">
                Avg rating: {analysis.averageRating}/5.0
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Best BSR</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">#{product.bsr[0]?.rank}</div>
              <p className="text-xs text-muted-foreground">
                in {product.bsr[0]?.name}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Product Overview */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Product Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col lg:flex-row gap-6">
              <div className="lg:w-1/4">
                <img 
                  src={product.mainImageUrl} 
                  alt={product.title}
                  className="w-full h-auto rounded-lg border border-border"
                />
              </div>
              <div className="lg:w-3/4">
                <h3 className="text-xl font-semibold mb-2">{product.title}</h3>
                <p className="text-on-surface-variant mb-4">{product.description}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-medium mb-2">Key Points:</h4>
                    <ul className="space-y-1">
                      {product.keyPoints.slice(0, 3).map((point, index) => (
                        <li key={index} className="text-sm text-on-surface-variant">
                          • {point.split(' - ')[0]}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-medium mb-2">Marketplace Performance:</h4>
                    <div className="space-y-1">
                      <p className="text-sm text-on-surface-variant">Price: {product.price}</p>
                      <p className="text-sm text-on-surface-variant">ASIN: {product.asin}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Analysis Insights */}
        <Tabs defaultValue="complaints" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="complaints">Complaints</TabsTrigger>
            <TabsTrigger value="usage">Usage Patterns</TabsTrigger>
            <TabsTrigger value="reasons">Purchase Reasons</TabsTrigger>
            <TabsTrigger value="features">Desired Features</TabsTrigger>
          </TabsList>

          <TabsContent value="complaints" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-red-500" />
                  Common Complaints Analysis
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {analysis.commonComplaints.map((complaint, index) => (
                    <div key={index} className="border border-border rounded-lg p-4">
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-medium">{complaint.complaint}</h4>
                        <Badge className={getSeverityColor(complaint.severity)}>
                          {complaint.severity}
                        </Badge>
                      </div>
                      <p className="text-sm text-on-surface-variant mb-3">"{complaint.example_quote}"</p>
                      <div className="flex items-center gap-4">
                        <span className="text-sm font-medium">{complaint.mention_count} mentions</span>
                        <Progress 
                          value={(complaint.mention_count / analysis.totalReviewsAnalyzed) * 100} 
                          className="flex-1 h-2"
                        />
                        <span className="text-sm text-on-surface-variant">
                          {((complaint.mention_count / analysis.totalReviewsAnalyzed) * 100).toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="usage" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-blue-500" />
                  Usage Patterns
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {analysis.usagePatterns.map((pattern, index) => (
                    <div key={index} className="border border-border rounded-lg p-4">
                      <h4 className="font-medium mb-2">{pattern.usage_type}</h4>
                      <p className="text-sm text-on-surface-variant mb-3">"{pattern.example_quote}"</p>
                      <div className="flex items-center justify-between">
                        <Badge variant="outline">{pattern.user_segment}</Badge>
                        <span className="text-sm font-medium">{pattern.mention_count} mentions</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="reasons" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5 text-green-500" />
                  Purchase Reasons
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {analysis.purchaseReasons.map((reason, index) => (
                    <div key={index} className="border border-border rounded-lg p-4">
                      <h4 className="font-medium mb-2">{reason.reason}</h4>
                      <p className="text-sm text-on-surface-variant mb-3">"{reason.example_quote}"</p>
                      <div className="flex items-center justify-between">
                        <Badge variant="outline">{reason.customer_type} customers</Badge>
                        <span className="text-sm font-medium">{reason.mention_count} mentions</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="features" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Star className="h-5 w-5 text-purple-500" />
                  Desired Features
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {analysis.desiredFeatures.map((feature, index) => (
                    <div key={index} className="border border-border rounded-lg p-4">
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-medium">{feature.feature}</h4>
                        <Badge className={getPriorityColor(feature.priority)}>
                          {feature.priority} Priority
                        </Badge>
                      </div>
                      <p className="text-sm text-on-surface-variant mb-3">{feature.benefit}</p>
                      <div className="flex items-center gap-4">
                        <span className="text-sm font-medium">{feature.mention_count} mentions</span>
                        <Progress 
                          value={(feature.mention_count / analysis.totalReviewsAnalyzed) * 100} 
                          className="flex-1 h-2"
                        />
                        <span className="text-sm text-on-surface-variant">
                          {((feature.mention_count / analysis.totalReviewsAnalyzed) * 100).toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* File Upload Section */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle>Upload Additional Product Development Data</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="bg-blue-900/20 border border-blue-800 rounded-lg p-4">
                <p className="text-sm text-blue-300 mb-4">
                  Upload JSON files containing Product Development Report data from N8N workflows. 
                  Each file should contain analysis data for competitors or additional market insights.
                </p>
              </div>
              
              <div className="grid w-full max-w-sm items-center gap-1.5">
                <Label htmlFor="jsonFile">JSON File Upload</Label>
                <Input 
                  id="jsonFile" 
                  type="file" 
                  accept=".json"
                  onChange={handleFileUpload}
                  disabled={uploading}
                />
                {uploading && (
                  <p className="text-sm text-on-surface-variant">Uploading and processing...</p>
                )}
                {uploadStatus && (
                  <p className="text-sm text-green-600">{uploadStatus}</p>
                )}
              </div>
              
              {data && (
                <div className="bg-green-900/20 border border-green-800 rounded-lg p-4">
                  <p className="text-sm text-green-300">
                    ✅ Currently displaying: {data.reportType} 
                    {data.metadata && ` • Analysis ID: ${data.metadata.originalAnalysisId}`}
                    {data.originalProduct && ` • Product: ${data.originalProduct.product.title.substring(0, 50)}...`}
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}