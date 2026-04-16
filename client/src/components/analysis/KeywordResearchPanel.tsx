import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Search, TrendingUp, Target, CheckCircle, AlertCircle } from 'lucide-react';

interface KeywordResearchData {
  productTitle?: {
    text: string;
    characterCount: number;
    primaryKeywords: string[];
    keywordVolumes: number[];
    titleStructure?: {
      brand?: string;
      productType?: string;
      keyFeatures?: string[];
      sizeQuantity?: string;
      targetUse?: string;
    };
  };
  keywordAnalysis?: {
    selectedKeywords: Array<{
      keyword: string;
      searchVolume: string;
      relevanceScore: string;
      usageLocation: string[];
      selectionReason: string;
    }>;
    totalKeywordsUtilized: number;
    highVolumeKeywordsUsed: string[];
    keywordCoverageScore: string;
  };
  bulletStrategy?: {
    primaryFocus: string;
    keyBenefitsHighlighted: string[];
    concernsAddressed: string[];
    keywordsTargeted: string[];
  };
  bullets?: Array<{
    bullet: number;
    text: string;
    characterCount: number;
    targets: string;
    keyword: string;
    keywordSearchVolume: string;
  }>;
  complianceCheck?: {
    titleCompliant: boolean;
    noCompetitorMentions: boolean;
    noWarrantyClaims: boolean;
    noPriceReferences: boolean;
    noReviewQuotes: boolean;
    amazonCompliant: boolean;
  };
  metadata?: {
    processedAt: string;
    titleCharacterCount: number;
    totalBullets: number;
    totalKeywords: number;
    keywordsInTitle: number;
    avgBulletCharacterCount: number;
    validationSummary: {
      titleWithinLimit: boolean;
      bulletsWithinLimit: boolean;
      hasKeywords: boolean;
      compliant: boolean;
      hasTitle: boolean;
      hasBullets: boolean;
      complete: boolean;
    };
    validationMessages: string[];
  };
}

interface KeywordResearchPanelProps {
  data: KeywordResearchData;
}

export function KeywordResearchPanel({ data }: KeywordResearchPanelProps) {
  if (!data) return null;

  const getRelevanceColor = (score: string) => {
    const numScore = parseInt(score);
    if (numScore >= 8) return 'bg-green-500';
    if (numScore >= 6) return 'bg-keplo-accent';
    return 'bg-orange-500';
  };

  const formatSearchVolume = (volume: string | number) => {
    const num = typeof volume === 'string' ? parseInt(volume) : volume;
    if (num >= 10000) return `${(num / 1000).toFixed(0)}K`;
    return num.toLocaleString();
  };

  const getCoverageScore = (score: string) => {
    const match = score.match(/(\d+)/);
    if (match) return parseInt(match[1]) * 10;
    return 0;
  };

  return (
    <div className="space-y-6">
      {/* Selected Keywords Analysis - MOVED TO TOP */}
      {data.keywordAnalysis?.selectedKeywords && data.keywordAnalysis.selectedKeywords.length > 0 && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Search className="w-5 h-5" />
              Keyword Research & Selection
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.keywordAnalysis.selectedKeywords.map((kw, index) => (
                <div key={index} className="border rounded-lg p-3 bg-surface-base/30">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <Badge className="bg-keplo-accent text-black font-medium">
                      {kw.keyword}
                    </Badge>
                    <Badge variant="outline" className="text-green-300">
                      {formatSearchVolume(kw.searchVolume)} searches
                    </Badge>
                    <Badge className={`${getRelevanceColor(kw.relevanceScore)} text-white`}>
                      Relevance: {kw.relevanceScore}/10
                    </Badge>
                  </div>
                  <p className="text-xs text-on-surface-variant mb-2">{kw.selectionReason}</p>
                  <div className="flex flex-wrap gap-1">
                    {kw.usageLocation.map((loc, locIndex) => (
                      <Badge key={locIndex} variant="outline" className="text-xs text-on-surface">
                        {loc}
                      </Badge>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Keyword Coverage Score */}
      {data.keywordAnalysis?.keywordCoverageScore && (
        <Card className="bg-gradient-to-r from-blue-900/20 to-purple-900/20 border-purple-700">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              Keyword Coverage Score
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <Progress 
                  value={getCoverageScore(data.keywordAnalysis.keywordCoverageScore)} 
                  className="h-3"
                />
              </div>
              <Badge className="bg-purple-500 text-white text-lg px-3 py-1">
                {data.keywordAnalysis.keywordCoverageScore}
              </Badge>
            </div>
            <div className="mt-4 flex gap-2">
              <Badge variant="outline" className="text-blue-300">
                {data.keywordAnalysis.totalKeywordsUtilized} Keywords Used
              </Badge>
              <Badge variant="outline" className="text-green-300">
                {data.keywordAnalysis.highVolumeKeywordsUsed?.length || 0} High Volume
              </Badge>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Product Title Analysis */}
      {data.productTitle && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-white">Optimized Product Title</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="bg-surface-base/50 p-4 rounded-lg">
                <p className="text-white font-medium mb-2">{data.productTitle.text}</p>
                <Badge variant="outline" className="text-on-surface">
                  {data.productTitle.characterCount} characters
                </Badge>
              </div>

              {data.productTitle.primaryKeywords && data.productTitle.primaryKeywords.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-on-surface mb-2">Primary Keywords in Title</h4>
                  <div className="flex flex-wrap gap-2">
                    {data.productTitle.primaryKeywords.map((keyword, index) => (
                      <div key={index} className="flex items-center gap-1">
                        <Badge className="bg-blue-500 text-white">{keyword}</Badge>
                        {data.productTitle?.keywordVolumes?.[index] && (
                          <Badge variant="outline" className="text-blue-300">
                            {formatSearchVolume(data.productTitle.keywordVolumes[index])}
                          </Badge>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {data.productTitle.titleStructure && (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {data.productTitle.titleStructure.brand && (
                    <div>
                      <span className="text-xs text-on-surface-variant">Brand</span>
                      <p className="text-white font-medium">{data.productTitle.titleStructure.brand}</p>
                    </div>
                  )}
                  {data.productTitle.titleStructure.productType && (
                    <div>
                      <span className="text-xs text-on-surface-variant">Product Type</span>
                      <p className="text-white font-medium">{data.productTitle.titleStructure.productType}</p>
                    </div>
                  )}
                  {data.productTitle.titleStructure.targetUse && (
                    <div>
                      <span className="text-xs text-on-surface-variant">Target Use</span>
                      <p className="text-white font-medium">{data.productTitle.titleStructure.targetUse}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Optimized Bullet Points */}
      {data.bullets && data.bullets.length > 0 && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Target className="w-5 h-5" />
              Keyword-Optimized Bullet Points
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.bullets.map((bullet) => (
                <div key={bullet.bullet} className="border rounded-lg p-4 bg-surface-base/30">
                  <div className="flex justify-between items-start mb-2">
                    <Badge className="bg-keplo-accent text-black">Bullet {bullet.bullet}</Badge>
                    <div className="flex gap-2">
                      <Badge variant="outline" className="border-green-600 text-green-300">
                        {formatSearchVolume(bullet.keywordSearchVolume)} vol
                      </Badge>
                      <Badge variant="outline" className="border-blue-600 text-blue-300">
                        {bullet.characterCount} chars
                      </Badge>
                    </div>
                  </div>
                  <p className="text-white mb-3">{bullet.text}</p>
                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="text-on-surface-variant">Keyword:</span>
                    <Badge className="bg-purple-500 text-white">{bullet.keyword}</Badge>
                    <span className="text-on-surface-variant ml-2">Targets:</span>
                    <span className="text-on-surface">{bullet.targets}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Bullet Strategy Overview */}
      {data.bulletStrategy && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-white">Bullet Strategy Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.bulletStrategy.primaryFocus && (
                <div className="bg-blue-900/20 border border-blue-800/30 p-4 rounded-lg">
                  <h4 className="font-semibold text-blue-400 mb-2">Primary Focus</h4>
                  <p className="text-blue-300">{data.bulletStrategy.primaryFocus}</p>
                </div>
              )}
              
              {data.bulletStrategy.keywordsTargeted && data.bulletStrategy.keywordsTargeted.length > 0 && (
                <div>
                  <h4 className="font-semibold text-white mb-3">Keywords Targeted</h4>
                  <div className="flex flex-wrap gap-2">
                    {data.bulletStrategy.keywordsTargeted.map((keyword, index) => (
                      <Badge key={index} className="bg-green-400 text-black">{keyword}</Badge>
                    ))}
                  </div>
                </div>
              )}

              {data.bulletStrategy.concernsAddressed && data.bulletStrategy.concernsAddressed.length > 0 && (
                <div>
                  <h4 className="font-semibold text-white mb-3">Concerns Addressed</h4>
                  <div className="space-y-2">
                    {data.bulletStrategy.concernsAddressed.map((concern, index) => (
                      <div key={index} className="flex items-start gap-3 bg-orange-900/20 border border-orange-800/30 p-3 rounded-md">
                        <span className="text-orange-400">⚠</span>
                        <p className="text-on-surface">{concern}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {data.bulletStrategy.keyBenefitsHighlighted && data.bulletStrategy.keyBenefitsHighlighted.length > 0 && (
                <div>
                  <h4 className="font-semibold text-white mb-3">Key Benefits Highlighted</h4>
                  <div className="space-y-2">
                    {data.bulletStrategy.keyBenefitsHighlighted.map((benefit, index) => (
                      <div key={index} className="flex items-start gap-3 bg-green-900/20 border border-green-800/30 p-3 rounded-md">
                        <span className="text-green-400">✓</span>
                        <p className="text-on-surface">{benefit}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Compliance Check */}
      {data.complianceCheck && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-white">Amazon Compliance Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {Object.entries(data.complianceCheck).map(([key, value]) => {
                const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
                return (
                  <div key={key} className="flex items-center gap-2">
                    {value ? (
                      <CheckCircle className="w-5 h-5 text-green-400" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-red-400" />
                    )}
                    <span className="text-sm text-on-surface">{label}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Metadata */}
      {data.metadata && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-white">Analysis Metadata</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
              <div>
                <span className="text-on-surface-variant">Total Keywords</span>
                <p className="text-white font-medium">{data.metadata.totalKeywords}</p>
              </div>
              <div>
                <span className="text-on-surface-variant">Keywords in Title</span>
                <p className="text-white font-medium">{data.metadata.keywordsInTitle}</p>
              </div>
              <div>
                <span className="text-on-surface-variant">Total Bullets</span>
                <p className="text-white font-medium">{data.metadata.totalBullets}</p>
              </div>
              <div>
                <span className="text-on-surface-variant">Avg Bullet Length</span>
                <p className="text-white font-medium">{data.metadata.avgBulletCharacterCount} chars</p>
              </div>
            </div>
            {data.metadata.validationMessages && data.metadata.validationMessages.length > 0 && (
              <div className="mt-4">
                <span className="text-sm text-on-surface-variant">Validation Messages</span>
                <div className="space-y-1 mt-1">
                  {data.metadata.validationMessages.map((msg, index) => (
                    <p key={index} className="text-xs text-keplo-accent">{msg}</p>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}