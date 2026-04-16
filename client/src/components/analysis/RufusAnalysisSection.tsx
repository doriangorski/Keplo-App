import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export interface RufusAnalysisData {
  trust_builders?: Array<{
    add_location: string;
    missing_proof: string;
    trust_content: string;
    buyer_question: string;
    conversion_lift: string;
  }>;
  revenue_actions?: Array<{
    action: string;
    effort: string;
    fixes_concern: string;
    conversion_gain: string;
  }>;
  conversion_impact?: {
    urgency: string;
    estimated_impact: string;
    questions_analyzed: number;
    conversion_barriers: number;
  };
  purchase_blockers?: Array<{
    rufus_gap: string;
    impact_score: number;
    conversion_fix: string;
    customer_concern: string;
    lost_sales_reason: string;
  }>;
  conversion_boosters?: {
    image_callouts: Array<{
      callout: string;
      image_num: number;
      overcomes: string;
    }>;
    bullet_benefits: Array<{
      benefit: string;
      position: number;
      addresses: string;
    }>;
    title_power_words: string[];
  };
}

export interface RufusAnalysisSectionProps {
  data: RufusAnalysisData;
}

export function RufusAnalysisSection({ data }: RufusAnalysisSectionProps) {
  if (!data) return <div>No Rufus analysis data available</div>;

  const getConversionColor = (lift: string) => {
    switch (lift.toLowerCase()) {
      case 'high': return 'bg-green-800/50 text-green-300 border-green-700';
      case 'medium': return 'bg-blue-800/50 text-blue-300 border-blue-700';
      case 'low': return 'bg-surface-bright/50 text-on-surface';
      default: return 'bg-surface-bright/50 text-on-surface';
    }
  };

  const getImpactColor = (score: number) => {
    if (score >= 8) return 'bg-red-800/50 text-red-300 border-red-700';
    if (score >= 6) return 'bg-keplo-accent/50 text-keplo-accent border-keplo-accent';
    return 'bg-green-800/50 text-green-300 border-green-700';
  };

  return (
    <div className="space-y-6">
      {/* Conversion Impact Overview */}
      {data.conversion_impact && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-foreground">Conversion Impact Analysis</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">{data.conversion_impact.estimated_impact}</div>
                <div className="text-sm text-on-surface">Estimated Impact</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">{data.conversion_impact.urgency}</div>
                <div className="text-sm text-on-surface">Urgency</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">{data.conversion_impact.questions_analyzed}</div>
                <div className="text-sm text-on-surface">Questions Analyzed</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-red-600 dark:text-red-400">{data.conversion_impact.conversion_barriers}</div>
                <div className="text-sm text-on-surface">Barriers Found</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Trust Builders */}
      {data.trust_builders && data.trust_builders.length > 0 && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-foreground">Trust Builders</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.trust_builders.map((builder, index) => (
                <div key={index} className="border-l-4 border-green-500 pl-4">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-semibold text-foreground">{builder.buyer_question}</h4>
                    <Badge className={getConversionColor(builder.conversion_lift)}>
                      {builder.conversion_lift} Impact
                    </Badge>
                  </div>
                  <p className="text-on-surface mb-2">{builder.missing_proof}</p>
                  <div className="bg-surface-base/50 p-3 rounded-md">
                    <strong className="text-foreground">Add to {builder.add_location}:</strong> <span className="text-on-surface">{builder.trust_content}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Revenue Actions */}
      {data.revenue_actions && data.revenue_actions.length > 0 && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-foreground">Revenue Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.revenue_actions.map((action, index) => (
                <div key={index} className="flex justify-between items-start border-b pb-4">
                  <div className="flex-1">
                    <h4 className="font-semibold text-foreground">{action.action}</h4>
                    <p className="text-on-surface mt-1">{action.fixes_concern}</p>
                    <div className="flex gap-2 mt-2">
                      <Badge variant="outline" className="text-on-surface">Effort: {action.effort}</Badge>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Purchase Blockers */}
      {data.purchase_blockers && data.purchase_blockers.length > 0 && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-foreground">Purchase Blockers</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.purchase_blockers.map((blocker, index) => (
                <div key={index} className="border-l-4 border-red-500 pl-4">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-semibold text-foreground">{blocker.customer_concern}</h4>
                    <Badge className={getImpactColor(blocker.impact_score)}>
                      Impact: {blocker.impact_score}/10
                    </Badge>
                  </div>
                  <p className="text-on-surface mb-2"><strong className="text-foreground">Gap:</strong> {blocker.rufus_gap}</p>
                  <p className="text-on-surface mb-2"><strong className="text-foreground">Lost Sales:</strong> {blocker.lost_sales_reason}</p>
                  <div className="bg-green-800/20 p-3 rounded-md">
                    <strong className="text-foreground">Fix:</strong> <span className="text-on-surface">{blocker.conversion_fix}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Conversion Boosters */}
      {data.conversion_boosters && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-foreground">Conversion Boosters</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {/* Image Callouts */}
              {data.conversion_boosters.image_callouts && data.conversion_boosters.image_callouts.length > 0 && (
                <div>
                  <h4 className="font-semibold text-foreground mb-3">Image Callouts</h4>
                  <div className="space-y-3">
                    {data.conversion_boosters.image_callouts.map((callout, index) => (
                      <div key={index} className="flex justify-between items-center bg-blue-900/20 border border-blue-800/30 p-3 rounded-md">
                        <div className="text-on-surface">
                          <span className="font-medium text-foreground">Image {callout.image_num}:</span> {callout.callout}
                        </div>
                        <Badge variant="outline" className="border-surface-bright text-on-surface">{callout.overcomes}</Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Bullet Benefits */}
              {data.conversion_boosters.bullet_benefits && data.conversion_boosters.bullet_benefits.length > 0 && (
                <div>
                  <h4 className="font-semibold text-foreground mb-3">Bullet Point Benefits</h4>
                  <div className="space-y-3">
                    {data.conversion_boosters.bullet_benefits.map((benefit, index) => (
                      <div key={index} className="flex items-start gap-3 bg-green-900/20 border border-green-800/30 p-3 rounded-md">
                        <Badge className="mt-1 bg-keplo-accent text-black">#{benefit.position}</Badge>
                        <div>
                          <p className="font-medium text-foreground">{benefit.benefit}</p>
                          <p className="text-sm text-on-surface">Addresses: {benefit.addresses}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Title Power Words */}
              {data.conversion_boosters.title_power_words && data.conversion_boosters.title_power_words.length > 0 && (
                <div>
                  <h4 className="font-semibold text-foreground mb-3">Title Power Words</h4>
                  <div className="flex flex-wrap gap-2">
                    {data.conversion_boosters.title_power_words.map((word, index) => (
                      <Badge key={index} className="bg-purple-800/50 text-purple-300 border border-purple-700">
                        {word}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}