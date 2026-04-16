import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BarChart3, Star, Calendar, HelpCircle, AlertTriangle, Target, ShieldAlert } from "lucide-react";

export interface SummaryData {
  why_people_buy?: {
    primary_reasons?: string[];
    emotional_drivers?: string[];
    decision_factors?: string[];
  };
  how_they_use?: {
    primary_use_cases?: string[];
    usage_contexts?: string[];
    application_methods?: string[];
  };
  content_priorities?: Array<{
    priority: number;
    focus: string;
    content_type: string;
  }>;
  main_purchase_barriers?: Array<{
    barrier: string;
    impact: string;
    evidence: string;
  }>;
  how_to_wow?: Array<{
    strategy: string;
    execution: string;
  }>;
  total_reviews?: number;
  avg_rating?: number;
  date_range?: string;
  questions_analyzed?: number;
  critical_issues?: number;
  rufus_accuracy?: number | null;
  [key: string]: any;
}

export interface SummarySectionProps {
  data: SummaryData;
}

function hasNonEmptyContent(val: any): boolean {
  if (!val) return false;
  if (Array.isArray(val)) return val.length > 0;
  if (typeof val === 'object') return Object.values(val).some(v => Array.isArray(v) ? v.length > 0 : !!v);
  return !!val;
}

function isResearchSummaryFormat(data: any): boolean {
  return (
    hasNonEmptyContent(data?.why_people_buy) ||
    hasNonEmptyContent(data?.how_they_use) ||
    hasNonEmptyContent(data?.main_purchase_barriers) ||
    hasNonEmptyContent(data?.content_priorities) ||
    hasNonEmptyContent(data?.how_to_wow)
  );
}

function formatLabel(key: string): string {
  return key
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\b\w/g, c => c.toUpperCase());
}

function GenericSummary({ data }: { data: Record<string, any> }) {
  const metricKeys = Object.keys(data).filter(k => {
    const v = data[k];
    return typeof v === 'number' || typeof v === 'string' || v === null;
  });

  const objectKeys = Object.keys(data).filter(k => {
    const v = data[k];
    return v !== null && typeof v === 'object' && !Array.isArray(v);
  });

  const arrayKeys = Object.keys(data).filter(k => Array.isArray(data[k]));

  const iconForKey = (key: string) => {
    const k = key.toLowerCase();
    if (k.includes('review') || k.includes('total')) return <BarChart3 className="w-5 h-5 text-[var(--keplo-accent)]" />;
    if (k.includes('rating')) return <Star className="w-5 h-5 text-[var(--keplo-accent)]" />;
    if (k.includes('date') || k.includes('range')) return <Calendar className="w-5 h-5 text-[var(--keplo-accent)]" />;
    if (k.includes('question')) return <HelpCircle className="w-5 h-5 text-[var(--keplo-accent)]" />;
    if (k.includes('critical') || k.includes('issue')) return <AlertTriangle className="w-5 h-5 text-[var(--keplo-accent)]" />;
    if (k.includes('accuracy') || k.includes('rufus')) return <Target className="w-5 h-5 text-[var(--keplo-accent)]" />;
    return <BarChart3 className="w-5 h-5 text-[var(--keplo-accent)]" />;
  };

  const formatValue = (value: any): string => {
    if (value === null || value === undefined) return "N/A";
    if (typeof value === 'number') {
      if (Number.isInteger(value)) return value.toLocaleString();
      return value.toFixed(1);
    }
    return String(value);
  };

  return (
    <div className="space-y-6">
      {metricKeys.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {metricKeys.map(key => (
            <Card key={key} className="bg-surface-high/50">
              <CardContent className="p-4 flex items-center gap-3">
                {iconForKey(key)}
                <div>
                  <p className="text-xs text-on-surface-variant uppercase tracking-wide">{formatLabel(key)}</p>
                  <p className="text-lg font-semibold text-on-surface">{formatValue(data[key])}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {objectKeys.map(key => (
        <Card key={key} className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-on-surface">{formatLabel(key)}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.entries(data[key]).map(([subKey, subVal]) => (
                <div key={subKey}>
                  <p className="text-xs text-on-surface-variant uppercase tracking-wide mb-1">{formatLabel(subKey)}</p>
                  {Array.isArray(subVal) ? (
                    <ul className="space-y-1">
                      {(subVal as any[]).map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="flex-shrink-0 w-1.5 h-1.5 mt-2 rounded-full bg-[var(--keplo-accent)]" />
                          <span className="text-on-surface text-sm">{typeof item === 'object' ? JSON.stringify(item) : String(item)}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-on-surface text-sm">{formatValue(subVal)}</p>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ))}

      {arrayKeys.map(key => (
        <Card key={key} className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-on-surface">{formatLabel(key)}</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {(data[key] as any[]).map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="flex-shrink-0 w-1.5 h-1.5 mt-2 rounded-full bg-[var(--keplo-accent)]" />
                  <span className="text-on-surface text-sm">{typeof item === 'object' ? JSON.stringify(item) : String(item)}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function SummarySection({ data }: SummarySectionProps) {
  if (!data) return <div className="text-on-surface-variant text-sm">No summary data available</div>;

  if (isResearchSummaryFormat(data)) {
    return <ResearchSummary data={data} />;
  }

  if (typeof data === 'object' && Object.keys(data).length > 0) {
    return <GenericSummary data={data} />;
  }

  return <div className="text-on-surface-variant text-sm">No summary data available</div>;
}

function ResearchSummary({ data }: { data: SummaryData }) {
  const renderList = (items: string[] | undefined) => {
    if (!items || items.length === 0) return null;
    return (
      <ul className="space-y-2 mt-2">
        {items.map((item, index) => (
          <li key={index} className="flex items-start gap-2">
            <span className="flex-shrink-0 w-1.5 h-1.5 mt-2 rounded-full bg-[var(--keplo-accent)]" />
            <span className="text-on-surface text-sm">{item}</span>
          </li>
        ))}
      </ul>
    );
  };

  return (
    <div className="space-y-6">
      {data.why_people_buy && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-on-surface">Why People Buy</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {data.why_people_buy.primary_reasons && data.why_people_buy.primary_reasons.length > 0 && (
                <div>
                  <h4 className="font-semibold text-[var(--keplo-accent)] text-sm uppercase tracking-wide mb-2">Primary Reasons</h4>
                  {renderList(data.why_people_buy.primary_reasons)}
                </div>
              )}
              {data.why_people_buy.emotional_drivers && data.why_people_buy.emotional_drivers.length > 0 && (
                <div>
                  <h4 className="font-semibold text-[var(--keplo-accent)] text-sm uppercase tracking-wide mb-2">Emotional Drivers</h4>
                  {renderList(data.why_people_buy.emotional_drivers)}
                </div>
              )}
              {data.why_people_buy.decision_factors && data.why_people_buy.decision_factors.length > 0 && (
                <div>
                  <h4 className="font-semibold text-[var(--keplo-accent)] text-sm uppercase tracking-wide mb-2">Decision Factors</h4>
                  {renderList(data.why_people_buy.decision_factors)}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {data.how_they_use && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-on-surface">How They Use</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {data.how_they_use.primary_use_cases && data.how_they_use.primary_use_cases.length > 0 && (
                <div>
                  <h4 className="font-semibold text-[var(--keplo-accent)] text-sm uppercase tracking-wide mb-2">Primary Use Cases</h4>
                  {renderList(data.how_they_use.primary_use_cases)}
                </div>
              )}
              {data.how_they_use.usage_contexts && data.how_they_use.usage_contexts.length > 0 && (
                <div>
                  <h4 className="font-semibold text-[var(--keplo-accent)] text-sm uppercase tracking-wide mb-2">Usage Contexts</h4>
                  {renderList(data.how_they_use.usage_contexts)}
                </div>
              )}
              {data.how_they_use.application_methods && data.how_they_use.application_methods.length > 0 && (
                <div>
                  <h4 className="font-semibold text-[var(--keplo-accent)] text-sm uppercase tracking-wide mb-2">Application Methods</h4>
                  {renderList(data.how_they_use.application_methods)}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {data.main_purchase_barriers && data.main_purchase_barriers.length > 0 && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-[var(--keplo-accent)]" />
              Main Purchase Barriers
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.main_purchase_barriers.map((item, index) => {
                const impactLower = item.impact?.toLowerCase() || '';
                const badgeClass = impactLower === 'critical'
                  ? 'bg-red-600 text-white hover:bg-red-600'
                  : impactLower === 'high'
                    ? 'bg-amber-600 text-white hover:bg-amber-600'
                    : 'bg-gray-600 text-white hover:bg-gray-600';
                return (
                  <div key={index} className="border-l-4 border-red-500/60 pl-4">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-semibold text-on-surface">{item.barrier}</h4>
                      <Badge className={badgeClass}>{item.impact}</Badge>
                    </div>
                    {item.evidence && (
                      <p className="text-on-surface-variant text-sm italic">"{item.evidence}"</p>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {data.content_priorities && data.content_priorities.length > 0 && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-on-surface">Content Priorities</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.content_priorities.map((item, index) => (
                <div key={index} className="flex items-start gap-3">
                  <Badge className="bg-[var(--keplo-accent)] text-black hover:bg-[var(--keplo-accent)] mt-0.5 flex-shrink-0">{item.priority}</Badge>
                  <div>
                    <h4 className="font-semibold text-on-surface">{item.focus}</h4>
                    <p className="text-on-surface text-sm mt-1">{item.content_type}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {data.how_to_wow && data.how_to_wow.length > 0 && (
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-on-surface">How to Wow</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.how_to_wow.map((item, index) => (
                <div key={index} className="border-l-4 border-[var(--keplo-accent)] pl-4">
                  <h4 className="font-semibold text-on-surface">{item.strategy}</h4>
                  <p className="text-on-surface text-sm mt-1">{item.execution}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
