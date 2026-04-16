import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export interface DemographicsData {
  key_insights?: {
    ideal_message?: string;
    biggest_concern?: string;
    decision_trigger?: string;
    primary_motivation?: string;
  };
  marketing_focus?: {
    avoid?: string[];
    channels?: string[];
    value_props?: string[];
    target_emotions?: string[];
  };
  primary_customer?: {
    demographics?: {
      age?: string;
      family?: string;
      income?: string;
      location?: string;
      gender_skew?: string;
    };
    psychographics?: {
      lifestyle?: string;
      core_values?: string[];
      pain_points?: string[];
    };
    buying_behavior?: {
      loyalty?: string;
      research_style?: string;
      purchase_driver?: string;
      price_sensitivity?: string;
    };
    profile_summary?: string;
  };
  secondary_customers?: Array<{
    segment: string;
    percentage: number;
    key_difference: string;
  }>;
}

export interface DemographicsSectionProps {
  data: DemographicsData;
  isDemoAnalysis?: boolean;
  isAiClubMember?: boolean;
  analysisId?: number;
}

export function DemographicsSection({ 
  data, 
  isDemoAnalysis = false, 
  isAiClubMember = false,
  analysisId
}: DemographicsSectionProps) {
  if (!data) return <div>No demographics data available</div>;

  return (
    <div className="space-y-6">
      {/* Primary Customer */}
      {data.primary_customer && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-white">Primary Customer Profile</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {data.primary_customer.profile_summary && (
                <div className="bg-surface-base/50 p-4 rounded-lg">
                  <h4 className="font-semibold text-white mb-2">Profile Summary</h4>
                  <p className="text-on-surface">{data.primary_customer.profile_summary}</p>
                </div>
              )}
              
              {/* Demographics */}
              {data.primary_customer.demographics && (
                <div>
                  <h4 className="font-semibold text-white mb-3">Demographics</h4>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {data.primary_customer.demographics.age && (
                      <div className="text-center p-3 bg-surface-base/50 rounded-lg">
                        <div className="font-medium text-white">Age</div>
                        <div className="text-sm text-on-surface">{data.primary_customer.demographics.age}</div>
                      </div>
                    )}
                    {data.primary_customer.demographics.family && (
                      <div className="text-center p-3 bg-surface-base/50 rounded-lg">
                        <div className="font-medium text-white">Family</div>
                        <div className="text-sm text-on-surface">{data.primary_customer.demographics.family}</div>
                      </div>
                    )}
                    {data.primary_customer.demographics.income && (
                      <div className="text-center p-3 bg-surface-base/50 rounded-lg">
                        <div className="font-medium text-white">Income</div>
                        <div className="text-sm text-on-surface">{data.primary_customer.demographics.income}</div>
                      </div>
                    )}
                    {data.primary_customer.demographics.location && (
                      <div className="text-center p-3 bg-surface-base/50 rounded-lg">
                        <div className="font-medium text-white">Location</div>
                        <div className="text-sm text-on-surface">{data.primary_customer.demographics.location}</div>
                      </div>
                    )}
                    {data.primary_customer.demographics.gender_skew && (
                      <div className="text-center p-3 bg-surface-base/50 rounded-lg">
                        <div className="font-medium text-white">Gender Skew</div>
                        <div className="text-sm text-on-surface">{data.primary_customer.demographics.gender_skew}</div>
                      </div>
                    )}
                  </div>
                </div>
              )}
              
              {/* Psychographics */}
              {data.primary_customer.psychographics && (
                <div>
                  <h4 className="font-semibold text-white mb-3">Psychographics</h4>
                  <div className="space-y-4">
                    {data.primary_customer.psychographics.lifestyle && (
                      <div>
                        <div className="font-medium text-white mb-2">Lifestyle</div>
                        <p className="text-on-surface">{data.primary_customer.psychographics.lifestyle}</p>
                      </div>
                    )}
                    
                    {data.primary_customer.psychographics.core_values && data.primary_customer.psychographics.core_values.length > 0 && (
                      <div>
                        <div className="font-medium text-white mb-2">Core Values</div>
                        <div className="flex flex-wrap gap-2">
                          {data.primary_customer.psychographics.core_values.map((value, index) => (
                            <Badge key={index} className="bg-keplo-accent text-black">{value}</Badge>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {data.primary_customer.psychographics.pain_points && data.primary_customer.psychographics.pain_points.length > 0 && (
                      <div>
                        <div className="font-medium text-white mb-2">Pain Points</div>
                        <div className="flex flex-wrap gap-2">
                          {data.primary_customer.psychographics.pain_points.map((pain, index) => (
                            <Badge key={index} className="bg-red-500 text-white">{pain}</Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
              
              {/* Buying Behavior */}
              {data.primary_customer.buying_behavior && (
                <div>
                  <h4 className="font-semibold text-white mb-3">Buying Behavior</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {data.primary_customer.buying_behavior.loyalty && (
                      <div className="text-center p-3 bg-surface-base/50 rounded-lg">
                        <div className="font-medium text-white">Loyalty</div>
                        <div className="text-sm text-on-surface">{data.primary_customer.buying_behavior.loyalty}</div>
                      </div>
                    )}
                    {data.primary_customer.buying_behavior.research_style && (
                      <div className="text-center p-3 bg-surface-base/50 rounded-lg">
                        <div className="font-medium text-white">Research Style</div>
                        <div className="text-sm text-on-surface">{data.primary_customer.buying_behavior.research_style}</div>
                      </div>
                    )}
                    {data.primary_customer.buying_behavior.purchase_driver && (
                      <div className="text-center p-3 bg-surface-base/50 rounded-lg">
                        <div className="font-medium text-white">Purchase Driver</div>
                        <div className="text-sm text-on-surface">{data.primary_customer.buying_behavior.purchase_driver}</div>
                      </div>
                    )}
                    {data.primary_customer.buying_behavior.price_sensitivity && (
                      <div className="text-center p-3 bg-surface-base/50 rounded-lg">
                        <div className="font-medium text-white">Price Sensitivity</div>
                        <div className="text-sm text-on-surface">{data.primary_customer.buying_behavior.price_sensitivity}</div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Key Insights */}
      {data.key_insights && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-white">Key Customer Insights</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.key_insights.ideal_message && (
                <div className="bg-blue-900/20 border border-blue-800/30 p-4 rounded-lg">
                  <h4 className="font-semibold text-blue-400 mb-2">Ideal Message</h4>
                  <p className="text-blue-300">{data.key_insights.ideal_message}</p>
                </div>
              )}
              
              {data.key_insights.biggest_concern && (
                <div className="bg-red-900/20 border border-red-800/30 p-4 rounded-lg">
                  <h4 className="font-semibold text-red-400 mb-2">Biggest Concern</h4>
                  <p className="text-red-300">{data.key_insights.biggest_concern}</p>
                </div>
              )}
              
              {data.key_insights.decision_trigger && (
                <div className="bg-green-900/20 border border-green-800/30 p-4 rounded-lg">
                  <h4 className="font-semibold text-green-400 mb-2">Decision Trigger</h4>
                  <p className="text-green-300">{data.key_insights.decision_trigger}</p>
                </div>
              )}
              
              {data.key_insights.primary_motivation && (
                <div className="bg-purple-900/20 border border-purple-800/30 p-4 rounded-lg">
                  <h4 className="font-semibold text-purple-400 mb-2">Primary Motivation</h4>
                  <p className="text-purple-300">{data.key_insights.primary_motivation}</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Marketing Focus */}
      {data.marketing_focus && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-white">Marketing Strategy</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {data.marketing_focus.value_props && data.marketing_focus.value_props.length > 0 && (
                <div>
                  <h4 className="font-semibold text-white mb-3">Value Propositions</h4>
                  <div className="space-y-2">
                    {data.marketing_focus.value_props.map((prop, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <Badge className="bg-green-800/50 text-green-300">✓</Badge>
                        <span className="text-on-surface">{prop}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              {data.marketing_focus.target_emotions && data.marketing_focus.target_emotions.length > 0 && (
                <div>
                  <h4 className="font-semibold text-white mb-3">Target Emotions</h4>
                  <div className="space-y-2">
                    {data.marketing_focus.target_emotions.map((emotion, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <Badge className="bg-keplo-accent text-black">❤️</Badge>
                        <span className="text-white">{emotion}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              {data.marketing_focus.channels && data.marketing_focus.channels.length > 0 && (
                <div>
                  <h4 className="font-semibold text-white mb-3">Marketing Channels</h4>
                  <div className="space-y-2">
                    {data.marketing_focus.channels.map((channel, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <Badge variant="secondary">📢</Badge>
                        <span className="text-white">{channel}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              {data.marketing_focus.avoid && data.marketing_focus.avoid.length > 0 && (
                <div>
                  <h4 className="font-semibold text-white mb-3">Avoid</h4>
                  <div className="space-y-2">
                    {data.marketing_focus.avoid.map((item, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <Badge className="bg-red-500 text-white">✗</Badge>
                        <span className="text-white">{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Secondary Customers */}
      {data.secondary_customers && data.secondary_customers.length > 0 && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-white">Secondary Customer Segments</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.secondary_customers.map((segment, index) => (
                <div key={index} className="border p-4 rounded-lg bg-surface-base/30">
                  <div className="mb-3">
                    <h4 className="font-semibold text-white mb-2">{segment.segment}</h4>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-on-surface mb-2">Key Difference:</p>
                    <p className="text-white">{segment.key_difference}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}