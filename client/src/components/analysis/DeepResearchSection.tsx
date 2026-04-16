import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export interface DeepResearchData {
  purchase_barriers?: Array<{
    barrier: string;
    impact: string;
    mentions: number;
    solutions?: string[];
  }>;
  top_customer_questions?: Array<{
    question: string;
    category: string;
    frequency: number;
  }>;
  marketing_opportunities?: Array<{
    opportunity: string;
    potential: string;
    action: string;
  }>;
  psychological_triggers?: Array<{
    trigger: string;
    description: string;
    application: string;
  }>;
  strategic_priorities?: Array<{
    priority: string;
    impact: string;
    timeline: string;
  }>;
}

export interface DeepResearchSectionProps {
  data: DeepResearchData;
}

export function DeepResearchSection({ data }: DeepResearchSectionProps) {
  if (!data) return <div>No deep research data available</div>;

  return (
    <div className="space-y-6">
      {/* Purchase Barriers */}
      {data.purchase_barriers && data.purchase_barriers.length > 0 && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-foreground">Purchase Barriers</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.purchase_barriers.map((barrier, index) => (
                <div key={index} className="border-l-4 border-red-500 pl-4">
                  <div className="mb-2">
                    <h4 className="font-semibold text-foreground">{barrier.barrier}</h4>
                  </div>
                  <p className="text-on-surface mb-2">Impact: {barrier.impact}</p>
                  {barrier.solutions && barrier.solutions.length > 0 && (
                    <div className="mt-2">
                      <p className="text-sm font-medium text-on-surface">Solutions:</p>
                      <ul className="list-disc list-inside text-sm text-on-surface mt-1">
                        {barrier.solutions.map((solution, idx) => (
                          <li key={idx}>{solution}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Top Customer Questions */}
      {data.top_customer_questions && data.top_customer_questions.length > 0 && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-foreground">Top Customer Questions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.top_customer_questions.map((question, index) => (
                <div key={index} className="flex justify-between items-start">
                  <div className="flex-1">
                    <p className="font-medium text-foreground">{question.question}</p>
                    <Badge variant="outline" className="mt-1 text-on-surface">{question.category}</Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Marketing Opportunities */}
      {data.marketing_opportunities && data.marketing_opportunities.length > 0 && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-foreground">Marketing Opportunities</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.marketing_opportunities.map((opportunity, index) => (
                <div key={index} className="border-l-4 border-green-500 pl-4">
                  <h4 className="font-semibold text-foreground">{opportunity.opportunity}</h4>
                  <p className="text-on-surface mt-1">Potential: {opportunity.potential}</p>
                  <p className="text-sm text-blue-600 dark:text-blue-400 mt-2">Action: {opportunity.action}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Psychological Triggers */}
      {data.psychological_triggers && data.psychological_triggers.length > 0 && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-foreground">Psychological Triggers</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.psychological_triggers.map((trigger, index) => (
                <div key={index} className="bg-purple-900/20 border border-purple-800/30 p-4 rounded-lg">
                  <h4 className="font-semibold text-purple-600 dark:text-purple-300">{trigger.trigger}</h4>
                  <p className="text-purple-500 dark:text-purple-200 mt-1">{trigger.description}</p>
                  <p className="text-sm text-purple-600 dark:text-purple-300 mt-2">Application: {trigger.application}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Strategic Priorities */}
      {data.strategic_priorities && data.strategic_priorities.length > 0 && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-foreground">Strategic Priorities</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.strategic_priorities.map((priority, index) => (
                <div key={index} className="flex justify-between items-start">
                  <div className="flex-1">
                    <p className="font-medium text-foreground">{priority.priority}</p>
                    <p className="text-on-surface mt-1">{priority.impact}</p>
                  </div>
                  <Badge variant="outline" className="border-surface-bright text-on-surface">{priority.timeline}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}