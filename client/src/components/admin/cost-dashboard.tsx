import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { DollarSign, FileText, TrendingUp, Users } from "lucide-react";

interface CostAnalytics {
  totalAnalyses: number;
  totalTokensUsed: number;
  operationalCostPerAnalysis: number;
  totalOperationalCosts: number;
  totalRevenue: number;
  totalProfit: number;
  profitMarginPercentage: number;
  averageRevenuePerAnalysis: number;
  aiClubAnalyses: number;
  regularAnalyses: number;
  averageTokensPerUser: number;
  monthlyGrowth: number;
}

export function CostDashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ["/api/admin/analysis-costs"],
    queryFn: async (): Promise<CostAnalytics> => {
      const response = await fetch("/api/admin/analysis-costs", {
        credentials: "include"
      });
      if (!response.ok) throw new Error("Failed to fetch cost analytics");
      return response.json();
    }
  });

  // Calculate profit margins for different pricing tiers
  const pricingTiers = [
    { name: "25 tokens", price: 2.69, discount: "54% off" },
    { name: "10 tokens", price: 5.27, discount: "11% off" },
    { name: "5 tokens", price: 5.56, discount: "6% off" },
    { name: "1 token", price: 5.90, discount: "No discount" }
  ];

  const operationalCost = 2.10;

  if (isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(8)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                <div className="h-4 bg-surface-high rounded w-24"></div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-8 bg-surface-high rounded w-16"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Analyses</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data?.totalAnalyses || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Tokens Used</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data?.totalTokensUsed || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Operational Cost/Analysis</CardTitle>
            <DollarSign className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">${data?.operationalCostPerAnalysis?.toFixed(2) || "0.00"}</div>
            <p className="text-xs text-muted-foreground">
              Average cost per analysis
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">${data?.totalRevenue?.toFixed(2) || "0.00"}</div>
            <p className="text-xs text-muted-foreground">
              ${data?.averageRevenuePerAnalysis?.toFixed(2) || "0.00"}/analysis avg
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Conversion Club Analyses</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data?.aiClubAnalyses || 0}</div>
            <p className="text-xs text-muted-foreground">
              Free tier usage
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Regular Analyses</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data?.regularAnalyses || 0}</div>
            <p className="text-xs text-muted-foreground">
              Paid usage
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Tokens/User</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data?.averageTokensPerUser?.toFixed(1) || "0.0"}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Monthly Growth</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data?.monthlyGrowth?.toFixed(1) || "0.0"}%</div>
            <p className="text-xs text-muted-foreground">
              Analysis volume
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Operational Cost Breakdown */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">N8N Workflow Costs</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">Total Operational Costs</span>
              <span className="font-bold text-red-600">${data?.totalOperationalCosts?.toFixed(2) || "0.00"}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm">Cost per Analysis</span>
              <span className="font-medium">${data?.operationalCostPerAnalysis?.toFixed(2) || "0.00"}</span>
            </div>
            <div className="border-t pt-3 space-y-2">
              <div className="flex justify-between items-center text-sm">
                <span>Average Operational Cost</span>
                <span className="text-muted-foreground font-medium">$2.10</span>
              </div>
              <div className="text-xs text-muted-foreground mt-2">
                Includes: OpenAI API, N8N execution, server processing & storage
              </div>
              <div className="border-t pt-2 mt-3">
                <div className="text-xs text-muted-foreground mb-2">Customer Pricing (per analysis):</div>
                <div className="flex justify-between items-center text-xs">
                  <span>25 tokens (cheapest)</span>
                  <span className="text-green-600 font-medium">$2.69</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span>10 tokens</span>
                  <span className="text-muted-foreground">$5.27</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span>5 tokens</span>
                  <span className="text-muted-foreground">$5.56</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span>1 token</span>
                  <span className="text-muted-foreground">$5.90</span>
                </div>
              </div>
            </div>
            <div className="bg-red-50 p-3 rounded-lg">
              <p className="text-sm text-red-800">
                <strong>Primary Cost Driver:</strong> OpenAI API for comprehensive 7-section analysis generation
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Profit & Revenue Analysis</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">Total Revenue</span>
              <span className="font-bold text-green-600">${data?.totalRevenue?.toFixed(2) || "0.00"}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">Total Profit</span>
              <span className={`font-bold ${(data?.totalProfit || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                ${data?.totalProfit?.toFixed(2) || "0.00"}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm">Profit Margin</span>
              <span className="font-medium">{data?.profitMarginPercentage?.toFixed(1) || "0.0"}%</span>
            </div>
            <div className="border-t pt-3 space-y-2">
              <div className="flex justify-between items-center text-sm">
                <span>Average Revenue per Analysis</span>
                <span className="text-muted-foreground">${data?.averageRevenuePerAnalysis?.toFixed(2) || "0.00"}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span>Conversion Club Free Analyses</span>
                <span className="text-muted-foreground">{data?.aiClubAnalyses || 0} ($0 revenue)</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span>Paid Analyses</span>
                <span className="text-muted-foreground">{data?.regularAnalyses || 0} analyses</span>
              </div>
            </div>
            <div className="bg-green-50 p-3 rounded-lg">
              <p className="text-sm text-green-800">
                <strong>Business Model:</strong> $59 customer pricing vs $2.75 operational cost = $56.25 profit per paid analysis
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}