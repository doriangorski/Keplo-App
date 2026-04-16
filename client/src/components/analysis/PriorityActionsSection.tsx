import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export interface PriorityActionsData {
  key_patterns?: Array<{
    issue: string;
    impact: string;
    frequency: string;
    found_in?: string[];
  }>;
  top_5_improvements?: Array<{
    rank: number;
    title: string;
    expected_result: string;
  }>;
  quick_wins?: Array<{ 
    fix?: string; 
    action?: string;
    location?: string; 
    effort?: string;
    reasoning?: string;
  }>;
  quickWins?: Array<{ 
    fix?: string; 
    action?: string;
    location?: string; 
    effort?: string;
    reasoning?: string;
  }>;
  mustFix?: Array<any>;
  highlights?: Array<any>;
  implementation_order?: string[];
}

export interface PriorityActionsSectionProps {
  data: PriorityActionsData;
}

export function PriorityActionsSection({ data }: PriorityActionsSectionProps) {
  if (!data) return <div>No priority actions data available</div>;

  return (
    <div className="space-y-6">
      {/* Key Patterns */}
      {data.key_patterns && data.key_patterns.length > 0 && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-white">Key Patterns</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.key_patterns.map((pattern, index) => (
                <div key={index} className="border-l-4 border-keplo-accent pl-4">
                  <h4 className="font-semibold text-white">{pattern.issue}</h4>
                  <div className="flex gap-2 mt-2">
                    <Badge className="bg-keplo-accent text-black hover:bg-keplo-accent">Impact: {pattern.impact}</Badge>
                    <Badge variant="outline" className="text-on-surface">Frequency: {pattern.frequency}</Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Top 5 Improvements */}
      {data.top_5_improvements && data.top_5_improvements.length > 0 && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-white">Top 5 Priority Improvements</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.top_5_improvements.map((improvement, index) => (
                <div key={index} className="flex items-start gap-3">
                  <Badge className="bg-keplo-accent text-black hover:bg-keplo-accent mt-1">{improvement.rank}</Badge>
                  <div>
                    <h4 className="font-semibold text-white">{improvement.title}</h4>
                    <p className="text-on-surface mt-1">{improvement.expected_result}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick Wins */}
      {((data.quick_wins && data.quick_wins.length > 0) || (data.quickWins && data.quickWins.length > 0)) && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-white">Quick Wins</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {(data.quick_wins || data.quickWins || []).map((win, index) => (
                <div key={index} className="flex justify-between items-start">
                  <div className="flex-1">
                    <p className="font-medium text-white">
                      {win.fix || win.action || `Quick Win ${index + 1}`}
                    </p>
                    {win.location && <p className="text-sm text-on-surface-variant">{win.location}</p>}
                    {win.reasoning && <p className="text-sm text-muted-foreground mt-1">{win.reasoning}</p>}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Implementation Order */}
      {data.implementation_order && data.implementation_order.length > 0 && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-white">Implementation Order</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="space-y-2">
              {data.implementation_order.map((step, index) => (
                <li key={index} className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-6 h-6 bg-keplo-accent text-black rounded-full flex items-center justify-center text-sm font-medium">
                    {index + 1}
                  </span>
                  <span className="text-on-surface">{step}</span>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      )}
    </div>
  );
}