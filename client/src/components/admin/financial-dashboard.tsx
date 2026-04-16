import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { DollarSign, TrendingUp, FileText, Users, CreditCard, Calendar, Activity } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { PaymentMonitor } from "./payment-monitor";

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

interface PaymentDetail {
  id: number;
  amount: number | string;
  tokens: number;
  stripePaymentIntentId: string;
  createdAt: string;
  status: string;
  userEmail: string;
  userFirstName: string;
  userLastName: string;
}

export function FinancialDashboard() {
  const { data: costData, isLoading: costLoading } = useQuery({
    queryKey: ["/api/admin/analysis-costs"],
    queryFn: async (): Promise<CostAnalytics> => {
      const response = await fetch("/api/admin/analysis-costs", {
        credentials: "include"
      });
      if (!response.ok) throw new Error("Failed to fetch cost analytics");
      return response.json();
    }
  });

  const { data: paymentData, isLoading: paymentLoading } = useQuery({
    queryKey: ["/api/admin/payment-details"],
    queryFn: async (): Promise<PaymentDetail[]> => {
      const response = await fetch("/api/admin/payment-details", {
        credentials: "include"
      });
      if (!response.ok) throw new Error("Failed to fetch payment details");
      return response.json();
    }
  });

  // Pricing tiers with $2.10 operational cost
  const pricingTiers = [
    { name: "25 tokens", price: 2.69, discount: "54% off" },
    { name: "10 tokens", price: 5.27, discount: "11% off" },
    { name: "5 tokens", price: 5.56, discount: "6% off" },
    { name: "1 token", price: 5.90, discount: "No discount" }
  ];

  const operationalCost = 2.10;

  return (
    <div className="space-y-6">
      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="payments">Payment Details</TabsTrigger>
          <TabsTrigger value="monitor" className="flex items-center gap-2">
            <Activity className="h-4 w-4" />
            Payment Monitor
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="overview" className="space-y-6">
          {costLoading ? (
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
          ) : costData ? (
            <>
              {/* Financial Overview Cards */}
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                    <DollarSign className="h-4 w-4 text-green-600" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-green-600">${costData.totalRevenue.toFixed(2)}</div>
                    <p className="text-xs text-muted-foreground">
                      ${costData.averageRevenuePerAnalysis.toFixed(2)} avg per analysis
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Costs</CardTitle>
                    <DollarSign className="h-4 w-4 text-red-600" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-red-600">${costData.totalOperationalCosts.toFixed(2)}</div>
                    <p className="text-xs text-muted-foreground">
                      $2.10 per analysis
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Net Profit</CardTitle>
                    <TrendingUp className="h-4 w-4 text-green-600" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-green-600">${costData.totalProfit.toFixed(2)}</div>
                    <p className="text-xs text-muted-foreground">
                      {costData.profitMarginPercentage.toFixed(1)}% margin
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Analyses</CardTitle>
                    <FileText className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{costData.totalAnalyses}</div>
                    <p className="text-xs text-muted-foreground">
                      {costData.monthlyGrowth.toFixed(1)}% monthly growth
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Revenue & Cost Analysis */}
              <div className="grid gap-6 md:grid-cols-2">
                {/* Pricing Tier Profitability */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Pricing Tier Profitability</CardTitle>
                    <p className="text-sm text-muted-foreground">Profit margin per analysis by package</p>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {pricingTiers.map((tier) => {
                      const profit = tier.price - operationalCost;
                      const marginPercent = ((profit / tier.price) * 100);
                      return (
                        <div key={tier.name} className="space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="text-sm font-medium">{tier.name}</span>
                            <span className="text-xs text-muted-foreground">{tier.discount}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-xs">Revenue: ${tier.price.toFixed(2)} - Cost: $2.10</span>
                            <span className={`font-medium ${profit > 0 ? 'text-green-600' : 'text-red-600'}`}>
                              +${profit.toFixed(2)} ({marginPercent.toFixed(1)}%)
                            </span>
                          </div>
                          <div className="w-full bg-surface-high rounded-full h-2">
                            <div 
                              className={`h-2 rounded-full ${profit > 0 ? 'bg-green-500' : 'bg-red-500'}`}
                              style={{ width: `${Math.min(marginPercent, 100)}%` }}
                            ></div>
                          </div>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>

                {/* Business Metrics */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Business Metrics</CardTitle>
                    <p className="text-sm text-muted-foreground">Key performance indicators</p>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <p className="text-xs text-muted-foreground">Conversion Club Analyses</p>
                        <p className="text-2xl font-bold text-blue-600">{costData.aiClubAnalyses}</p>
                      </div>
                      <div className="space-y-2">
                        <p className="text-xs text-muted-foreground">Regular Analyses</p>
                        <p className="text-2xl font-bold">{costData.regularAnalyses}</p>
                      </div>
                      <div className="space-y-2">
                        <p className="text-xs text-muted-foreground">Tokens Used</p>
                        <p className="text-2xl font-bold">{costData.totalTokensUsed}</p>
                      </div>
                      <div className="space-y-2">
                        <p className="text-xs text-muted-foreground">Avg Tokens/User</p>
                        <p className="text-2xl font-bold">{costData.averageTokensPerUser.toFixed(1)}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </>
          ) : null}
        </TabsContent>
        
        <TabsContent value="payments" className="space-y-6">
          {paymentLoading ? (
            <div className="animate-pulse space-y-4">
              <div className="h-32 bg-surface-high rounded"></div>
              <div className="space-y-2">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="h-16 bg-surface-high rounded"></div>
                ))}
              </div>
            </div>
          ) : paymentData ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5" />
                  Stripe Payment Details ({paymentData.length} payments)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {paymentData.map((payment) => (
                    <div key={payment.id} className="flex items-center justify-between p-4 border rounded-lg bg-surface-lowest">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <Badge variant={payment.status === 'completed' ? 'default' : 'secondary'}>
                            {payment.status}
                          </Badge>
                          <span className="font-medium">
                            {payment.userFirstName} {payment.userLastName}
                          </span>
                          <span className="text-sm text-muted-foreground">({payment.userEmail})</span>
                        </div>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            {format(new Date(payment.createdAt), 'MMM dd, yyyy HH:mm')}
                          </span>
                          <span>Payment ID: {payment.stripePaymentIntentId}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-green-600">
                          ${typeof payment.amount === 'string' ? parseFloat(payment.amount).toFixed(2) : payment.amount.toFixed(2)}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {payment.tokens} tokens
                        </div>
                      </div>
                    </div>
                  ))}
                  {paymentData.length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                      No payment records found
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : null}
        </TabsContent>

        <TabsContent value="monitor" className="space-y-6">
          <PaymentMonitor />
        </TabsContent>
      </Tabs>
    </div>
  );
}