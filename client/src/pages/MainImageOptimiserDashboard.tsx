import { useState } from 'react';
import { Link } from 'wouter';
import { 
  ArrowLeft, 
  ChevronRight, 
  Star, 
  TrendingUp, 
  AlertCircle,
  Eye,
  Sparkles,
  Download,
  Share2,
  RefreshCw,
  CheckCircle2,
  XCircle,
  ImageIcon,
  BarChart3,
  Target,
  Zap,
  ShoppingCart,
  Users,
  DollarSign
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Navigation } from '@/components/layout/navigation';

// Mock data for the analysis
const mockAnalysis = {
  id: 'MIO-1001',
  asin: 'B08N5WRWNW',
  productTitle: 'Echo Dot (4th Gen) | Smart speaker with Alexa | Glacier White',
  marketplace: 'US',
  status: 'completed',
  createdAt: new Date().toISOString(),
  completedAt: new Date().toISOString(),
  
  // User's main image
  userImage: {
    url: 'https://m.media-amazon.com/images/I/61MbLLagiVL._AC_SL1000_.jpg',
    position: 4, // Position in search results
    clickThroughRate: 12.3,
    conversionRate: 8.7
  },
  
  // Competitor images (7 competitors)
  competitors: [
    {
      asin: 'B07XKF5RM3',
      title: 'Echo Dot (3rd Gen) - Smart speaker with Alexa - Charcoal',
      imageUrl: 'https://m.media-amazon.com/images/I/61u48FEs0rL._AC_SL1000_.jpg',
      position: 1,
      price: '$39.99',
      rating: 4.7,
      reviews: 432567,
      bsr: '#1',
      clickThroughRate: 24.5,
      conversionRate: 15.2
    },
    {
      asin: 'B09B8V1LZ3',
      title: 'Echo Show 5 (2nd Gen) | Smart display with Alexa',
      imageUrl: 'https://m.media-amazon.com/images/I/51i3U2jKpKL._AC_SL1000_.jpg',
      position: 2,
      price: '$84.99',
      rating: 4.5,
      reviews: 123456,
      bsr: '#3',
      clickThroughRate: 18.2,
      conversionRate: 11.4
    },
    {
      asin: 'B08MQZXN1X',
      title: 'Echo (4th Gen) | With premium sound, smart home hub',
      imageUrl: 'https://m.media-amazon.com/images/I/71UGFF-EzFL._AC_SL1000_.jpg',
      position: 3,
      price: '$99.99',
      rating: 4.6,
      reviews: 87654,
      bsr: '#5',
      clickThroughRate: 15.7,
      conversionRate: 9.8
    },
    {
      asin: 'B085M66LH1',
      title: 'HomePod mini - Space Gray',
      imageUrl: 'https://m.media-amazon.com/images/I/61y0MNMtmSL._AC_SL1500_.jpg',
      position: 5,
      price: '$99.00',
      rating: 4.4,
      reviews: 65432,
      bsr: '#8',
      clickThroughRate: 11.2,
      conversionRate: 7.6
    },
    {
      asin: 'B0B8VHMK2C',
      title: 'Google Nest Mini (2nd Generation) Smart Speaker',
      imageUrl: 'https://m.media-amazon.com/images/I/71pqkig4nNL._AC_SL1500_.jpg',
      position: 6,
      price: '$49.99',
      rating: 4.5,
      reviews: 98765,
      bsr: '#4',
      clickThroughRate: 14.3,
      conversionRate: 10.1
    },
    {
      asin: 'B09B93ZDG4',
      title: 'Bose Home Speaker 300 with Alexa Built-In',
      imageUrl: 'https://m.media-amazon.com/images/I/71sIhbJZmWL._AC_SL1500_.jpg',
      position: 7,
      price: '$199.00',
      rating: 4.3,
      reviews: 23456,
      bsr: '#12',
      clickThroughRate: 8.9,
      conversionRate: 5.4
    },
    {
      asin: 'B07NFTVP7P',
      title: 'Sonos One (Gen 2) - Voice Controlled Smart Speaker',
      imageUrl: 'https://m.media-amazon.com/images/I/71wDdO4+73L._AC_SL1500_.jpg',
      position: 8,
      price: '$219.00',
      rating: 4.4,
      reviews: 34567,
      bsr: '#15',
      clickThroughRate: 7.2,
      conversionRate: 4.8
    }
  ],
  
  // Analysis insights
  insights: {
    mainFindings: [
      'Your main image ranks 4th in visual appeal, missing the critical top 3 positions',
      'Top performers use lifestyle shots showing the product in-use rather than isolated product shots',
      'Competitors emphasize smart home integration visually with connected device icons',
      'Your image lacks size reference - top 3 all include hand/object for scale'
    ],
    colorAnalysis: {
      userDominant: ['#FFFFFF', '#E5E5E5', '#333333'],
      competitorTrend: ['#1A1A1A', '#4A90E2', '#FFFFFF'],
      recommendation: 'Consider darker backgrounds to stand out in search results'
    },
    compositionScore: {
      user: 72,
      topCompetitor: 94,
      average: 81
    }
  },
  
  // Generated image concepts
  generatedConcepts: [
    {
      id: 'concept-1',
      title: 'Lifestyle Integration',
      description: 'Echo Dot in modern living room with voice command visualization',
      imageUrl: '/api/placeholder/400/400',
      score: 92
    },
    {
      id: 'concept-2',
      title: 'Smart Home Hub',
      description: 'Central placement with connected device icons radiating outward',
      imageUrl: '/api/placeholder/400/400',
      score: 88
    },
    {
      id: 'concept-3',
      title: 'Size Comparison',
      description: 'Echo Dot with hand for scale and dimension callouts',
      imageUrl: '/api/placeholder/400/400',
      score: 85
    }
  ]
};

export default function MainImageOptimiserDashboard() {
  const [selectedTab, setSelectedTab] = useState('amazon-simulation');
  const [selectedConcept, setSelectedConcept] = useState<string | null>(null);
  const analysis = mockAnalysis;

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation Menu */}
      <Navigation />
      
      {/* Header */}
      <div className="bg-surface-low dark:bg-black/50 border-b">
        <div className="max-w-7xl mx-auto px-6 py-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              <Link href="/">
                <Button variant="ghost" size="sm" className="text-on-surface-variant hover:text-on-surface px-4 py-2">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to Dashboard
                </Button>
              </Link>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></div>
                <span className="text-sm text-on-surface-variant">Analysis Complete</span>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              <Button variant="outline" size="sm" className="px-4 py-2">
                <Share2 className="w-4 h-4 mr-2" />
                Share
              </Button>
              <Button variant="outline" size="sm" className="px-4 py-2">
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Title Section */}
      <div className="bg-gradient-to-r from-purple-900/10 to-blue-900/10 border-b border-purple-400/10">
        <div className="max-w-7xl mx-auto px-6 py-10">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <ImageIcon className="w-7 h-7 text-purple-400" />
                <h1 className="text-3xl font-bold text-on-surface">Main Image Optimiser Analysis</h1>
                <span className="px-3 py-1 bg-purple-400/20 text-purple-300 text-xs rounded-full font-medium">
                  BETA
                </span>
              </div>
              <p className="text-on-surface text-base mt-2 mb-4">{analysis.productTitle}</p>
              <div className="flex items-center gap-6 text-sm text-on-surface-variant">
                <span>ASIN: <span className="text-purple-400 font-mono">{analysis.asin}</span></span>
                <span>•</span>
                <span>Marketplace: <span className="text-purple-400">{analysis.marketplace.toUpperCase()}</span></span>
                <span>•</span>
                <span>Analysis ID: <span className="text-purple-400">{analysis.id}</span></span>
              </div>
            </div>
          </div>
        </div>
      </div>



      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        <Tabs value={selectedTab} onValueChange={setSelectedTab} className="space-y-8">
          <TabsList className="bg-surface-high dark:bg-black/50 p-1 rounded-lg">
            <TabsTrigger value="amazon-simulation" className="data-[state=active]:bg-purple-600 data-[state=active]:text-white px-6 py-2">
              Amazon Search View
            </TabsTrigger>
            <TabsTrigger value="competitive-analysis" className="data-[state=active]:bg-purple-600 data-[state=active]:text-white px-6 py-2">
              Competitive Analysis
            </TabsTrigger>
            <TabsTrigger value="ai-concepts" className="data-[state=active]:bg-purple-600 data-[state=active]:text-white px-6 py-2">
              AI Generated Concepts
            </TabsTrigger>
            <TabsTrigger value="action-plan" className="data-[state=active]:bg-purple-600 data-[state=active]:text-white px-6 py-2">
              Action Plan
            </TabsTrigger>
          </TabsList>

          {/* Amazon Search Simulation */}
          <TabsContent value="amazon-simulation" className="space-y-6">
            <div className="bg-surface-low dark:bg-black/50 rounded-xl p-8">
              <h2 className="text-xl font-semibold text-on-surface mb-3">
                Amazon Search Results Simulation
              </h2>
              <p className="text-base text-on-surface-variant mb-8">
                This is how your product appears alongside competitors in Amazon search results
              </p>
              
              {/* Search Bar Mock */}
              <div className="bg-surface-base rounded-lg p-4 mb-8">
                <div className="flex items-center gap-3">
                  <div className="text-orange-500 font-bold">amazon</div>
                  <input 
                    type="text" 
                    value="smart speaker alexa" 
                    readOnly
                    className="flex-1 bg-transparent text-on-surface outline-none"
                  />
                  <Button className="bg-orange-500 hover:bg-orange-600 text-black font-medium px-4 py-1">
                    Search
                  </Button>
                </div>
              </div>

              {/* Search Results Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                {/* Competitor 1-3 */}
                {analysis.competitors.slice(0, 3).map((competitor, index) => (
                  <div key={competitor.asin} className="bg-surface-base/50 rounded-lg p-4 hover:border-surface-bright transition-colors">
                    <div className="relative">
                      <div className="absolute top-2 left-2 bg-keplo-accent text-black text-xs font-bold px-2 py-1 rounded">
                        #{index + 1}
                      </div>
                      {index === 0 && (
                        <div className="absolute top-2 right-2 bg-orange-500 text-white text-xs font-bold px-2 py-1 rounded">
                          Best Seller
                        </div>
                      )}
                      <img 
                        src={competitor.imageUrl} 
                        alt={competitor.title}
                        className="w-full h-48 object-contain bg-surface-low rounded"
                      />
                    </div>
                    <div className="mt-3">
                      <h3 className="text-sm text-on-surface line-clamp-2">{competitor.title}</h3>
                      <div className="flex items-center gap-1 mt-2">
                        <div className="flex text-keplo-accent">
                          {[...Array(5)].map((_, i) => (
                            <Star key={i} className="w-3 h-3 fill-current" />
                          ))}
                        </div>
                        <span className="text-xs text-on-surface-variant">{competitor.reviews.toLocaleString()}</span>
                      </div>
                      <div className="text-lg font-bold text-on-surface mt-1">{competitor.price}</div>
                      <div className="text-xs text-green-400 mt-1">Prime FREE Delivery</div>
                    </div>
                  </div>
                ))}

                {/* User's Product (Position 4) */}
                <div className="bg-surface-base/50 border-2 border-purple-400 rounded-lg p-4 relative">
                  <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-purple-600 text-white text-xs font-bold px-3 py-1 rounded-full">
                    YOUR PRODUCT
                  </div>
                  <div className="relative">
                    <div className="absolute top-2 left-2 bg-purple-400 text-black text-xs font-bold px-2 py-1 rounded">
                      #4
                    </div>
                    <img 
                      src={analysis.userImage.url} 
                      alt={analysis.productTitle}
                      className="w-full h-48 object-contain bg-surface-low rounded"
                    />
                  </div>
                  <div className="mt-3">
                    <h3 className="text-sm text-on-surface line-clamp-2">{analysis.productTitle}</h3>
                    <div className="flex items-center gap-1 mt-2">
                      <div className="flex text-keplo-accent">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} className="w-3 h-3 fill-current" />
                        ))}
                      </div>
                      <span className="text-xs text-on-surface-variant">234,567</span>
                    </div>
                    <div className="text-lg font-bold text-on-surface mt-1">$49.99</div>
                    <div className="text-xs text-green-400 mt-1">Prime FREE Delivery</div>
                  </div>
                </div>

                {/* Competitors 5-8 */}
                {analysis.competitors.slice(3).map((competitor, index) => (
                  <div key={competitor.asin} className="bg-surface-base/50 rounded-lg p-4 hover:border-surface-bright transition-colors">
                    <div className="relative">
                      <div className="absolute top-2 left-2 bg-surface-high text-white text-xs font-bold px-2 py-1 rounded">
                        #{index + 5}
                      </div>
                      <img 
                        src={competitor.imageUrl} 
                        alt={competitor.title}
                        className="w-full h-48 object-contain bg-surface-low rounded"
                      />
                    </div>
                    <div className="mt-3">
                      <h3 className="text-sm text-on-surface line-clamp-2">{competitor.title}</h3>
                      <div className="flex items-center gap-1 mt-2">
                        <div className="flex text-keplo-accent">
                          {[...Array(5)].map((_, i) => (
                            <Star key={i} className="w-3 h-3 fill-current" />
                          ))}
                        </div>
                        <span className="text-xs text-on-surface-variant">{competitor.reviews.toLocaleString()}</span>
                      </div>
                      <div className="text-lg font-bold text-on-surface mt-1">{competitor.price}</div>
                      <div className="text-xs text-green-400 mt-1">Prime FREE Delivery</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>

          {/* Competitive Analysis */}
          <TabsContent value="competitive-analysis" className="space-y-6">
            <div className="bg-surface-low dark:bg-black/50 rounded-xl p-8">
              <h2 className="text-xl font-semibold text-on-surface mb-8">
                Main Image Performance Metrics
              </h2>
              
              {/* Key Insights */}
              <div className="bg-surface-high dark:bg-black rounded-lg p-4 mb-6">
                <h3 className="text-sm font-medium text-purple-400 mb-3">Key Insights</h3>
                <div className="space-y-2">
                  {analysis.insights.mainFindings.map((finding, index) => (
                    <div key={index} className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-keplo-accent mt-0.5 flex-shrink-0" />
                      <p className="text-sm text-on-surface">{finding}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Performance Comparison Table */}
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-3 px-4 text-xs font-medium text-on-surface-variant">Position</th>
                      <th className="text-left py-3 px-4 text-xs font-medium text-on-surface-variant">Product</th>
                      <th className="text-center py-3 px-4 text-xs font-medium text-on-surface-variant">CTR</th>
                      <th className="text-center py-3 px-4 text-xs font-medium text-on-surface-variant">Conversion</th>
                      <th className="text-center py-3 px-4 text-xs font-medium text-on-surface-variant">BSR</th>
                      <th className="text-center py-3 px-4 text-xs font-medium text-on-surface-variant">Reviews</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analysis.competitors.slice(0, 3).map((competitor) => (
                      <tr key={competitor.asin} className="border-b hover:bg-surface-base/50">
                        <td className="py-3 px-4">
                          <span className="bg-keplo-accent text-black text-xs font-bold px-2 py-1 rounded">
                            #{competitor.position}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <img src={competitor.imageUrl} alt="" className="w-10 h-10 object-contain bg-surface-low rounded" />
                            <span className="text-sm text-on-surface truncate max-w-xs">{competitor.title}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="text-green-400 font-medium">{competitor.clickThroughRate}%</span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="text-blue-400 font-medium">{competitor.conversionRate}%</span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="text-purple-400 font-medium">{competitor.bsr}</span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="text-on-surface-variant">{competitor.reviews.toLocaleString()}</span>
                        </td>
                      </tr>
                    ))}
                    <tr className="border-b border-purple-400 bg-purple-950/20">
                      <td className="py-3 px-4">
                        <span className="bg-purple-400 text-black text-xs font-bold px-2 py-1 rounded">
                          #4
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <img src={analysis.userImage.url} alt="" className="w-10 h-10 object-contain bg-surface-low rounded" />
                          <div>
                            <span className="text-sm text-on-surface truncate max-w-xs block">Your Product</span>
                            <span className="text-xs text-purple-400">Current Position</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="text-keplo-accent font-medium">{analysis.userImage.clickThroughRate}%</span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="text-keplo-accent font-medium">{analysis.userImage.conversionRate}%</span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="text-purple-400 font-medium">#7</span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="text-on-surface-variant">234,567</span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Visual Analysis */}
              <div className="grid md:grid-cols-2 gap-6 mt-6">
                <div className="bg-surface-high dark:bg-black rounded-lg p-4">
                  <h3 className="text-sm font-medium text-blue-400 mb-3">Color Analysis</h3>
                  <div className="space-y-3">
                    <div>
                      <p className="text-xs text-on-surface-variant mb-2">Your Dominant Colors</p>
                      <div className="flex gap-2">
                        {analysis.insights.colorAnalysis.userDominant.map((color) => (
                          <div 
                            key={color}
                            className="w-12 h-12 rounded"
                            style={{ backgroundColor: color }}
                          />
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="text-xs text-on-surface-variant mb-2">Top Competitor Trend</p>
                      <div className="flex gap-2">
                        {analysis.insights.colorAnalysis.competitorTrend.map((color) => (
                          <div 
                            key={color}
                            className="w-12 h-12 rounded"
                            style={{ backgroundColor: color }}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-keplo-accent mt-3">
                      💡 {analysis.insights.colorAnalysis.recommendation}
                    </p>
                  </div>
                </div>

                <div className="bg-surface-high dark:bg-black rounded-lg p-4">
                  <h3 className="text-sm font-medium text-green-400 mb-3">Composition Score</h3>
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-on-surface-variant">Your Score</span>
                        <span className="text-white font-medium">{analysis.insights.compositionScore.user}/100</span>
                      </div>
                      <div className="bg-surface-low rounded-full h-2">
                        <div 
                          className="bg-purple-400 h-2 rounded-full"
                          style={{ width: `${analysis.insights.compositionScore.user}%` }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-on-surface-variant">Top Competitor</span>
                        <span className="text-white font-medium">{analysis.insights.compositionScore.topCompetitor}/100</span>
                      </div>
                      <div className="bg-surface-low rounded-full h-2">
                        <div 
                          className="bg-green-400 h-2 rounded-full"
                          style={{ width: `${analysis.insights.compositionScore.topCompetitor}%` }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-on-surface-variant">Category Average</span>
                        <span className="text-white font-medium">{analysis.insights.compositionScore.average}/100</span>
                      </div>
                      <div className="bg-surface-low rounded-full h-2">
                        <div 
                          className="bg-blue-400 h-2 rounded-full"
                          style={{ width: `${analysis.insights.compositionScore.average}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* AI Generated Concepts */}
          <TabsContent value="ai-concepts" className="space-y-6">
            <div className="bg-surface-low dark:bg-black/50 rounded-xl p-8">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-xl font-semibold text-on-surface">
                  AI-Generated Main Image Concepts
                </h2>
                <Button className="bg-purple-600 hover:bg-purple-700">
                  <Sparkles className="w-4 h-4 mr-2" />
                  Generate More
                </Button>
              </div>

              <div className="grid md:grid-cols-3 gap-6">
                {analysis.generatedConcepts.map((concept) => (
                  <div 
                    key={concept.id}
                    className={`bg-black border rounded-lg p-4 cursor-pointer transition-all ${
                      selectedConcept === concept.id 
                        ? 'border-purple-400 ring-2 ring-purple-400/50' 
                        : 'border-surface-bright hover:border-surface-bright'
                    }`}
                    onClick={() => setSelectedConcept(concept.id)}
                  >
                    <div className="bg-surface-low rounded-lg h-64 mb-4 flex items-center justify-center">
                      <ImageIcon className="w-16 h-16 text-muted-foreground" />
                    </div>
                    <h3 className="text-white font-medium mb-2">{concept.title}</h3>
                    <p className="text-sm text-on-surface-variant mb-3">{concept.description}</p>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <BarChart3 className="w-4 h-4 text-green-400" />
                        <span className="text-sm text-green-400">Score: {concept.score}/100</span>
                      </div>
                      <Button size="sm" variant="outline" className="text-purple-400 border-purple-400/50">
                        Preview
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              {selectedConcept && (
                <div className="mt-6 bg-purple-950/20 border border-purple-400/30 rounded-lg p-4">
                  <h3 className="text-sm font-medium text-purple-400 mb-2">Next Steps</h3>
                  <p className="text-sm text-on-surface mb-3">
                    Ready to implement this concept? Download the creative brief or work with our AI to refine it further.
                  </p>
                  <div className="flex gap-3">
                    <Button className="bg-purple-600 hover:bg-purple-700">
                      Download Brief
                    </Button>
                    <Button variant="outline" className="text-purple-400 border-purple-400/50">
                      Refine Concept
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </TabsContent>

          {/* Action Plan */}
          <TabsContent value="action-plan" className="space-y-6">
            <div className="bg-surface-low dark:bg-black/50 rounded-xl p-8">
              <h2 className="text-xl font-semibold text-on-surface mb-8">
                Your Main Image Optimization Action Plan
              </h2>

              <div className="space-y-4">
                <div className="bg-red-950/20 border border-red-400/30 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <div className="bg-red-400 text-black rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold flex-shrink-0">
                      1
                    </div>
                    <div className="flex-1">
                      <h3 className="text-white font-medium mb-2">Critical: Add Lifestyle Context</h3>
                      <p className="text-sm text-on-surface mb-3">
                        Your current image shows the product in isolation. Top performers show the Echo Dot in a real room setting with visible voice command interactions.
                      </p>
                      <div className="flex items-center gap-4 text-xs">
                        <span className="text-red-400">Impact: High</span>
                        <span className="text-muted-foreground">•</span>
                        <span className="text-on-surface-variant">Effort: Medium</span>
                        <span className="text-muted-foreground">•</span>
                        <span className="text-green-400">+12% CTR Expected</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-keplo-accent/20 border border-keplo-accent/30 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <div className="bg-keplo-accent text-black rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold flex-shrink-0">
                      2
                    </div>
                    <div className="flex-1">
                      <h3 className="text-white font-medium mb-2">Important: Include Size Reference</h3>
                      <p className="text-sm text-on-surface mb-3">
                        Add a hand or common object for scale. Customers can't gauge the compact size from your current image.
                      </p>
                      <div className="flex items-center gap-4 text-xs">
                        <span className="text-keplo-accent">Impact: Medium</span>
                        <span className="text-muted-foreground">•</span>
                        <span className="text-on-surface-variant">Effort: Low</span>
                        <span className="text-muted-foreground">•</span>
                        <span className="text-green-400">+8% CTR Expected</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-blue-950/20 border border-blue-400/30 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <div className="bg-blue-400 text-black rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold flex-shrink-0">
                      3
                    </div>
                    <div className="flex-1">
                      <h3 className="text-white font-medium mb-2">Optimize: Adjust Background Color</h3>
                      <p className="text-sm text-on-surface mb-3">
                        Switch from light to dark background to match category leaders and improve shelf appeal in search results.
                      </p>
                      <div className="flex items-center gap-4 text-xs">
                        <span className="text-blue-400">Impact: Low-Medium</span>
                        <span className="text-muted-foreground">•</span>
                        <span className="text-on-surface-variant">Effort: Low</span>
                        <span className="text-muted-foreground">•</span>
                        <span className="text-green-400">+5% CTR Expected</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-green-950/20 border border-green-400/30 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-6 h-6 text-green-400 flex-shrink-0" />
                    <div className="flex-1">
                      <h3 className="text-white font-medium mb-2">Projected Results</h3>
                      <div className="grid grid-cols-3 gap-4 mt-3">
                        <div>
                          <p className="text-xs text-on-surface-variant">New Position</p>
                          <p className="text-lg font-bold text-green-400">#2</p>
                        </div>
                        <div>
                          <p className="text-xs text-on-surface-variant">CTR Increase</p>
                          <p className="text-lg font-bold text-green-400">+25%</p>
                        </div>
                        <div>
                          <p className="text-xs text-on-surface-variant">Revenue Gain</p>
                          <p className="text-lg font-bold text-green-400">+$18K/mo</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex justify-center">
                <Button className="bg-purple-600 hover:bg-purple-700 px-8">
                  <Zap className="w-4 h-4 mr-2" />
                  Start Implementation
                </Button>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}