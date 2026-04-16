import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { KeywordResearchPanel } from "./KeywordResearchPanel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export interface ContentPlanData {
  // Legacy content plan data fields
  listingOptimization?: {
    title: string;
    bulletPoints: string[];
  };
  contentStrategy?: {
    keyMessages: string[];
    visualRequirements: string[];
  };
  // Keyword research data from bulletPoints
  keywordResearch?: {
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
  };
  // New structured content plan fields
  strategy_focus?: {
    main_message?: string;
    top_3_benefits?: string[];
    addresses_concerns?: string[];
  };
  bullets?: Array<{
    text: string;
    bullet: number;
    keyword: string;
    targets: string;
    character_count?: number;
  }>;
  bullet_strategy?: {
    primary_focus?: string;
    keywords_targeted?: string[];
    concerns_addressed?: string[];
    key_benefits_highlighted?: string[];
  };
  compliance_check?: {
    amazon_compliant: boolean;
    no_review_quotes: boolean;
    no_warranty_claims: boolean;
    no_price_references: boolean;
    no_competitor_mentions: boolean;
  };
  aplus_focus?: {
    [key: string]: {
      type: string;
      content: string;
      headline: string;
      subheadline?: string;
      photography?: string;
      layout?: string;
      typography?: string;
      addresses?: string;
      visual_direction?: string;
    };
  };
  listing_images?: Array<{
    type: string;
    image: number;
    title?: string;
    visual?: string;
    content?: string;
    photography?: string;
    layout?: string;
    typography?: string;
    addresses?: string;
    requirements?: string;
    text_overlay?: {
      points?: string[];
      headline?: string;
      primary_text?: string;
      supporting_text?: string;
    };
  }>;
  compliance?: {
    no_prices: boolean;
    no_reviews: boolean;
    no_warranties: boolean;
    amazon_compliant: boolean;
  };
}

export interface ContentPlanSectionProps {
  data: ContentPlanData;
}

export function ContentPlanSection({ data }: ContentPlanSectionProps) {
  if (!data) return (
    <div className="text-on-surface-variant text-center py-8">
      <p className="text-lg mb-2">Content Plan Not Available</p>
      <p className="text-sm">This analysis doesn't have content plan data yet. Try running a new analysis to get the latest features.</p>
    </div>
  );

  // Check if we have keyword research data
  const hasKeywordResearch = data.keywordResearch && (
    data.keywordResearch.productTitle || 
    data.keywordResearch.keywordAnalysis || 
    data.keywordResearch.bullets
  );

  // Check if we have legacy content plan data
  const hasLegacyData = data.listingOptimization || data.contentStrategy;

  // If we have keyword research data, show it in tabs with other content
  if (hasKeywordResearch) {
    return (
      <Tabs defaultValue="content-plan" className="w-full">
        <TabsList className="flex justify-center gap-2 bg-transparent p-1">
          <TabsTrigger value="keyword-research" className="bg-black text-white hover:bg-surface-low data-[state=active]:bg-black data-[state=active]:text-white">SEO Strategy</TabsTrigger>
          <TabsTrigger value="content-plan" className="bg-black text-white hover:bg-surface-low data-[state=active]:bg-black data-[state=active]:text-white">Content Strategy</TabsTrigger>
          {hasLegacyData && <TabsTrigger value="legacy" className="bg-black text-white hover:bg-surface-low data-[state=active]:bg-black data-[state=active]:text-white">Original Plan</TabsTrigger>}
        </TabsList>
        
        <TabsContent value="keyword-research" className="space-y-4">
          {data.keywordResearch && <KeywordResearchPanel data={data.keywordResearch} />}
        </TabsContent>
        
        <TabsContent value="content-plan" className="space-y-4">
          <ContentPlanDisplay data={data} />
        </TabsContent>
        
        {hasLegacyData && (
          <TabsContent value="legacy" className="space-y-4">
            <LegacyContentPlan listingOptimization={data.listingOptimization} contentStrategy={data.contentStrategy} />
          </TabsContent>
        )}
      </Tabs>
    );
  }

  // Otherwise show the normal content plan
  return <ContentPlanDisplay data={data} />;
}

function ContentPlanDisplay({ data }: { data: ContentPlanData }) {

  return (
    <div className="space-y-6">
      {/* 1. Strategy Focus */}
      {data.strategy_focus && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-white">Strategy Focus</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.strategy_focus.main_message && (
                <div className="bg-blue-900/20 border border-blue-800/30 p-4 rounded-lg">
                  <h4 className="font-semibold text-blue-400 mb-2">Main Message</h4>
                  <p className="text-blue-300">{data.strategy_focus.main_message}</p>
                </div>
              )}
              
              {data.strategy_focus.top_3_benefits && data.strategy_focus.top_3_benefits.length > 0 && (
                <div>
                  <h4 className="font-semibold text-white mb-3">Top 3 Benefits</h4>
                  <div className="space-y-2">
                    {data.strategy_focus.top_3_benefits.map((benefit, index) => (
                      <div key={index} className="flex items-start gap-3">
                        <Badge className="bg-keplo-accent text-black hover:bg-keplo-accent mt-1">#{index + 1}</Badge>
                        <p className="text-on-surface">{benefit}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {data.strategy_focus.addresses_concerns && data.strategy_focus.addresses_concerns.length > 0 && (
                <div>
                  <h4 className="font-semibold text-white mb-3">Addresses Key Concerns</h4>
                  <div className="space-y-2">
                    {data.strategy_focus.addresses_concerns.map((concern, index) => (
                      <div key={index} className="flex items-start gap-3 bg-green-900/20 border border-green-800/30 p-3 rounded-md">
                        <span className="text-green-400">✓</span>
                        <p className="text-on-surface">{concern}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}


      {/* 3. Listing Images */}
      {data.listing_images && data.listing_images.length > 0 && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-white">Listing Images Strategy</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.listing_images.map((image, index) => (
                <div key={index} className="border p-4 rounded-lg bg-surface-base/30">
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex gap-2">
                      <Badge className="bg-keplo-accent text-black">Image {image.image}</Badge>
                      <Badge variant="outline" className="border-surface-bright text-on-surface">{image.type}</Badge>
                    </div>
                    {image.title && <h4 className="font-semibold text-white">{image.title}</h4>}
                  </div>
                  
                  {image.content && (
                    <p className="text-on-surface mb-3 leading-relaxed">{image.content}</p>
                  )}
                  
                  {image.visual && (
                    <p className="text-on-surface mb-3"><strong className="text-keplo-accent">Visual:</strong> {image.visual}</p>
                  )}
                  
                  {image.photography && (
                    <div className="mb-3">
                      <p className="text-sm font-medium text-keplo-accent mb-1">Photography</p>
                      <p className="text-on-surface text-sm leading-relaxed">{image.photography}</p>
                    </div>
                  )}
                  
                  {image.layout && (
                    <div className="mb-3">
                      <p className="text-sm font-medium text-keplo-accent mb-1">Layout</p>
                      <p className="text-on-surface text-sm leading-relaxed">{image.layout}</p>
                    </div>
                  )}
                  
                  {image.typography && (
                    <div className="mb-3">
                      <p className="text-sm font-medium text-keplo-accent mb-1">Typography</p>
                      <p className="text-on-surface text-sm leading-relaxed">{image.typography}</p>
                    </div>
                  )}
                  
                  {image.addresses && (
                    <div className="mb-3">
                      <p className="text-sm font-medium text-keplo-accent mb-1">Addresses</p>
                      <p className="text-on-surface text-sm leading-relaxed">{image.addresses}</p>
                    </div>
                  )}
                  
                  {image.requirements && (
                    <div className="mb-3">
                      <p className="text-sm font-medium text-keplo-accent mb-1">Requirements</p>
                      <p className="text-on-surface text-sm leading-relaxed">{image.requirements}</p>
                    </div>
                  )}
                  
                  {image.text_overlay && (
                    <div className="bg-surface-base/50 p-3 rounded-md mt-3">
                      {image.text_overlay.headline && (
                        <h5 className="font-medium text-white mb-2">{image.text_overlay.headline}</h5>
                      )}
                      {image.text_overlay.primary_text && (
                        <p className="text-on-surface text-sm mb-2">{image.text_overlay.primary_text}</p>
                      )}
                      {image.text_overlay.supporting_text && (
                        <p className="text-on-surface-variant text-sm mb-2">{image.text_overlay.supporting_text}</p>
                      )}
                      {image.text_overlay.points && image.text_overlay.points.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {image.text_overlay.points.map((point, pointIndex) => (
                            <Badge key={pointIndex} className="bg-keplo-accent text-black">{point}</Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 4. A+ Content Focus */}
      {data.aplus_focus && Object.keys(data.aplus_focus).length > 0 && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-white">A+ Content Modules ({Object.keys(data.aplus_focus).length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {Object.entries(data.aplus_focus).map(([moduleKey, module], index) => {
                const borderColors = [
                  'border-blue-500',
                  'border-purple-500', 
                  'border-green-500',
                  'border-orange-500',
                  'border-red-500',
                  'border-indigo-500',
                  'border-pink-500',
                  'border-teal-500',
                  'border-keplo-accent',
                  'border-surface-bright'
                ];
                const borderColor = borderColors[index % borderColors.length];
                
                return (
                  <div key={moduleKey} className={`border-l-4 ${borderColor} pl-4 bg-surface-base/30 p-4 rounded-r-lg`}>
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-semibold text-white">{module.headline}</h4>
                      <div className="flex gap-2">
                        <Badge variant="outline" className="border-surface-bright text-on-surface">{moduleKey.replace('module_', 'Module ')}</Badge>
                        <Badge className="bg-keplo-accent text-black">{module.type}</Badge>
                      </div>
                    </div>
                    {module.subheadline && (
                      <p className="text-on-surface-variant text-sm mb-2 italic">{module.subheadline}</p>
                    )}
                    <p className="text-on-surface leading-relaxed mb-3">{module.content}</p>
                    
                    {module.photography && (
                      <div className="mb-3">
                        <p className="text-sm font-medium text-keplo-accent mb-1">Photography</p>
                        <p className="text-on-surface text-sm leading-relaxed">{module.photography}</p>
                      </div>
                    )}
                    
                    {module.layout && (
                      <div className="mb-3">
                        <p className="text-sm font-medium text-keplo-accent mb-1">Layout</p>
                        <p className="text-on-surface text-sm leading-relaxed">{module.layout}</p>
                      </div>
                    )}
                    
                    {module.typography && (
                      <div className="mb-3">
                        <p className="text-sm font-medium text-keplo-accent mb-1">Typography</p>
                        <p className="text-on-surface text-sm leading-relaxed">{module.typography}</p>
                      </div>
                    )}
                    
                    {module.addresses && (
                      <div className="mb-3">
                        <p className="text-sm font-medium text-keplo-accent mb-1">Addresses</p>
                        <p className="text-on-surface text-sm leading-relaxed">{module.addresses}</p>
                      </div>
                    )}
                    
                    {module.visual_direction && (
                      <div className="mb-3">
                        <p className="text-sm font-medium text-keplo-accent mb-1">Visual Direction</p>
                        <p className="text-on-surface text-sm leading-relaxed">{module.visual_direction}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 5. Amazon Compliance Check */}
      {data.compliance_check && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-white">Amazon Compliance Check</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className="text-center">
                <div className={`text-2xl ${data.compliance_check.amazon_compliant ? 'text-green-400' : 'text-red-400'}`}>
                  {data.compliance_check.amazon_compliant ? '✓' : '✗'}
                </div>
                <div className="text-sm text-on-surface">Amazon Compliant</div>
              </div>
              <div className="text-center">
                <div className={`text-2xl ${data.compliance_check.no_review_quotes ? 'text-green-400' : 'text-red-400'}`}>
                  {data.compliance_check.no_review_quotes ? '✓' : '✗'}
                </div>
                <div className="text-sm text-on-surface">No Review Quotes</div>
              </div>
              <div className="text-center">
                <div className={`text-2xl ${data.compliance_check.no_warranty_claims ? 'text-green-400' : 'text-red-400'}`}>
                  {data.compliance_check.no_warranty_claims ? '✓' : '✗'}
                </div>
                <div className="text-sm text-on-surface">No Warranty Claims</div>
              </div>
              <div className="text-center">
                <div className={`text-2xl ${data.compliance_check.no_price_references ? 'text-green-400' : 'text-red-400'}`}>
                  {data.compliance_check.no_price_references ? '✓' : '✗'}
                </div>
                <div className="text-sm text-on-surface">No Price References</div>
              </div>
              <div className="text-center">
                <div className={`text-2xl ${data.compliance_check.no_competitor_mentions ? 'text-green-400' : 'text-red-400'}`}>
                  {data.compliance_check.no_competitor_mentions ? '✓' : '✗'}
                </div>
                <div className="text-sm text-on-surface">No Competitor Mentions</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}


    </div>
  );
}

function LegacyContentPlan({ 
  listingOptimization, 
  contentStrategy 
}: { 
  listingOptimization?: ContentPlanData['listingOptimization'];
  contentStrategy?: ContentPlanData['contentStrategy'];
}) {
  return (
    <div className="space-y-6">
      {listingOptimization && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-white">Listing Optimization</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <h4 className="font-semibold text-white mb-2">Title Strategy</h4>
                <p className="text-on-surface">{listingOptimization.title}</p>
              </div>
              {listingOptimization.bulletPoints && listingOptimization.bulletPoints.length > 0 && (
                <div>
                  <h4 className="font-semibold text-white mb-2">Bullet Points</h4>
                  <ul className="space-y-2">
                    {listingOptimization.bulletPoints.map((point, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <Badge className="bg-keplo-accent text-black mt-1">{index + 1}</Badge>
                        <p className="text-on-surface">{point}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {contentStrategy && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-white">Content Strategy</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {contentStrategy.keyMessages && contentStrategy.keyMessages.length > 0 && (
                <div>
                  <h4 className="font-semibold text-white mb-2">Key Messages</h4>
                  <ul className="space-y-2">
                    {contentStrategy.keyMessages.map((message, index) => (
                      <li key={index} className="text-on-surface">• {message}</li>
                    ))}
                  </ul>
                </div>
              )}
              {contentStrategy.visualRequirements && contentStrategy.visualRequirements.length > 0 && (
                <div>
                  <h4 className="font-semibold text-white mb-2">Visual Requirements</h4>
                  <ul className="space-y-2">
                    {contentStrategy.visualRequirements.map((req, index) => (
                      <li key={index} className="text-on-surface">• {req}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}