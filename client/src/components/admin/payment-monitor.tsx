import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { 
  DollarSign, 
  CreditCard, 
  AlertCircle, 
  CheckCircle, 
  Clock,
  TrendingUp,
  Users,
  Package,
  Activity,
  Info
} from "lucide-react";

interface PaymentMonitorData {
  summary: {
    totalRevenue: number;
    totalTokensSold: number;
    pendingRevenue: number;
    totalPurchases: number;
    completedPurchases: number;
    pendingPurchases: number;
    failedPurchases: number;
    averagePurchaseValue: string | number;
  };
  allPurchases: any[];
  pendingPayments: any[];
  completedPayments: any[];
  failedPayments: any[];
  recentWebhookEvents: any[];
  packageDistribution: Record<string, number>;
  topBuyers: any[];
  webhookHealth: {
    isConfigured: boolean;
    lastSuccessfulWebhook: string | null;
    pendingCount: number;
    oldestPendingPayment: string | null;
  };
}

export function PaymentMonitor() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["/api/admin/payments-monitor"],
    queryFn: async (): Promise<PaymentMonitorData> => {
      const response = await fetch("/api/admin/payments-monitor", {
        credentials: "include"
      });
      if (!response.ok) throw new Error("Failed to fetch payment monitoring data");
      return response.json();
    },
    refetchInterval: 30000 // Refresh every 30 seconds
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-keplo-accent"></div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="border-red-500/50">
        <CardContent className="p-6">
          <div className="flex items-center gap-2 text-red-500">
            <AlertCircle className="h-5 w-5" />
            <span>Failed to load payment monitoring data</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge variant="default" className="bg-green-500">Completed</Badge>;
      case 'pending':
        return <Badge variant="secondary" className="bg-keplo-accent">Pending</Badge>;
      case 'failed':
        return <Badge variant="destructive">Failed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Webhook Health Alert */}
      {data.webhookHealth.pendingCount > 0 && (
        <Card className="border-keplo-accent/50 bg-keplo-accent/20">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-keplo-accent mt-0.5" />
              <div>
                <p className="font-semibold text-keplo-accent">
                  {data.webhookHealth.pendingCount} Pending Payments Detected
                </p>
                <p className="text-sm text-on-surface-variant mt-1">
                  These customers have paid but haven't received their tokens yet. 
                  {data.webhookHealth.oldestPendingPayment && (
                    <span> Oldest pending since: {format(new Date(data.webhookHealth.oldestPendingPayment), 'MMM dd, yyyy HH:mm')}</span>
                  )}
                </p>
                <p className="text-xs text-muted-foreground mt-2">
                  Webhook Secret Status: {data.webhookHealth.isConfigured ? 
                    <span className="text-green-500">✓ Configured</span> : 
                    <span className="text-red-500">✗ Not Configured</span>
                  }
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="keplo-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-on-surface">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">
              ${data.summary.totalRevenue.toFixed(2)}
            </div>
            <p className="text-xs text-on-surface-variant">
              Avg: ${data.summary.averagePurchaseValue}
            </p>
          </CardContent>
        </Card>

        <Card className="keplo-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-on-surface">Tokens Sold</CardTitle>
            <Package className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">
              {data.summary.totalTokensSold}
            </div>
            <p className="text-xs text-on-surface-variant">
              From {data.summary.completedPurchases} purchases
            </p>
          </CardContent>
        </Card>

        <Card className="keplo-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-on-surface">Pending Revenue</CardTitle>
            <Clock className="h-4 w-4 text-keplo-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-keplo-accent">
              ${data.summary.pendingRevenue.toFixed(2)}
            </div>
            <p className="text-xs text-on-surface-variant">
              {data.summary.pendingPurchases} pending payments
            </p>
          </CardContent>
        </Card>

        <Card className="keplo-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-on-surface">Success Rate</CardTitle>
            <Activity className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">
              {data.summary.totalPurchases > 0 
                ? ((data.summary.completedPurchases / data.summary.totalPurchases) * 100).toFixed(1)
                : 0}%
            </div>
            <p className="text-xs text-on-surface-variant">
              {data.summary.failedPurchases} failed
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Tabs */}
      <Tabs defaultValue="all" className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="all">
            All ({data.allPurchases.length})
          </TabsTrigger>
          <TabsTrigger value="pending" className="text-keplo-accent">
            Pending ({data.pendingPayments.length})
          </TabsTrigger>
          <TabsTrigger value="completed" className="text-green-500">
            Completed ({data.completedPayments.length})
          </TabsTrigger>
          <TabsTrigger value="topbuyers">Top Buyers</TabsTrigger>
          <TabsTrigger value="webhooks">Webhooks</TabsTrigger>
        </TabsList>

        {/* All Purchases Tab */}
        <TabsContent value="all" className="mt-4">
          <Card className="keplo-card">
            <CardHeader>
              <CardTitle className="text-white">All Payment Transactions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-on-surface">Date</TableHead>
                      <TableHead className="text-on-surface">Customer</TableHead>
                      <TableHead className="text-on-surface">Email</TableHead>
                      <TableHead className="text-on-surface">Amount</TableHead>
                      <TableHead className="text-on-surface">Tokens</TableHead>
                      <TableHead className="text-on-surface">Status</TableHead>
                      <TableHead className="text-on-surface">Payment ID</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.allPurchases.map((purchase) => (
                      <TableRow key={purchase.id}>
                        <TableCell className="text-on-surface">
                          {purchase.createdAt ? format(new Date(purchase.createdAt), 'MMM dd, HH:mm') : 'N/A'}
                        </TableCell>
                        <TableCell className="text-white font-medium">
                          {purchase.userName}
                          {purchase.isAiClubMember && (
                            <Badge variant="outline" className="ml-2 text-xs">Conversion Club</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-on-surface-variant text-sm">
                          {purchase.userEmail}
                        </TableCell>
                        <TableCell className="text-white font-semibold">
                          ${Number(purchase.amount).toFixed(2)}
                        </TableCell>
                        <TableCell className="text-on-surface">
                          {purchase.tokensAdded}
                        </TableCell>
                        <TableCell>
                          {getStatusBadge(purchase.status)}
                        </TableCell>
                        <TableCell className="text-on-surface-variant text-xs font-mono">
                          {purchase.stripePaymentIntentId || 'N/A'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Pending Payments Tab */}
        <TabsContent value="pending" className="mt-4">
          <Card className="keplo-card border-keplo-accent/30">
            <CardHeader>
              <CardTitle className="text-keplo-accent flex items-center gap-2">
                <AlertCircle className="h-5 w-5" />
                Pending Payments (Action Required)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {data.pendingPayments.length === 0 ? (
                <div className="text-center py-8 text-on-surface-variant">
                  <CheckCircle className="h-12 w-12 mx-auto mb-2 text-green-500" />
                  <p>No pending payments - all transactions processed successfully!</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-on-surface">Date</TableHead>
                        <TableHead className="text-on-surface">Customer</TableHead>
                        <TableHead className="text-on-surface">Email</TableHead>
                        <TableHead className="text-on-surface">Amount</TableHead>
                        <TableHead className="text-on-surface">Tokens</TableHead>
                        <TableHead className="text-on-surface">Payment ID</TableHead>
                        <TableHead className="text-on-surface">Time Pending</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.pendingPayments.map((payment) => {
                        const timePending = payment.createdAt 
                          ? Math.floor((Date.now() - new Date(payment.createdAt).getTime()) / (1000 * 60))
                          : 0;
                        return (
                          <TableRow key={payment.id} className="border-keplo-accent/20">
                            <TableCell className="text-on-surface">
                              {payment.createdAt ? format(new Date(payment.createdAt), 'MMM dd, HH:mm') : 'N/A'}
                            </TableCell>
                            <TableCell className="text-white font-medium">
                              {payment.userName}
                            </TableCell>
                            <TableCell className="text-on-surface-variant text-sm">
                              {payment.userEmail}
                            </TableCell>
                            <TableCell className="text-keplo-accent font-semibold">
                              ${Number(payment.amount).toFixed(2)}
                            </TableCell>
                            <TableCell className="text-on-surface">
                              {payment.tokensAdded}
                            </TableCell>
                            <TableCell className="text-on-surface-variant text-xs font-mono">
                              {payment.stripePaymentIntentId || 'N/A'}
                            </TableCell>
                            <TableCell className="text-keplo-accent">
                              {timePending > 60 ? `${Math.floor(timePending / 60)}h` : `${timePending}m`}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                  <div className="mt-4 p-4 bg-keplo-accent/20 rounded-lg border border-keplo-accent/30">
                    <p className="text-sm text-keplo-accent">
                      <Info className="inline h-4 w-4 mr-1" />
                      These payments were initiated but tokens weren't added. Run the recovery script to process them.
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Completed Payments Tab */}
        <TabsContent value="completed" className="mt-4">
          <Card className="keplo-card">
            <CardHeader>
              <CardTitle className="text-green-500 flex items-center gap-2">
                <CheckCircle className="h-5 w-5" />
                Successful Payments
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-on-surface">Date</TableHead>
                      <TableHead className="text-on-surface">Customer</TableHead>
                      <TableHead className="text-on-surface">Email</TableHead>
                      <TableHead className="text-on-surface">Amount</TableHead>
                      <TableHead className="text-on-surface">Tokens</TableHead>
                      <TableHead className="text-on-surface">Payment ID</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.completedPayments.slice(0, 50).map((payment) => (
                      <TableRow key={payment.id}>
                        <TableCell className="text-on-surface">
                          {payment.createdAt ? format(new Date(payment.createdAt), 'MMM dd, HH:mm') : 'N/A'}
                        </TableCell>
                        <TableCell className="text-white font-medium">
                          {payment.userName}
                          {payment.isAiClubMember && (
                            <Badge variant="outline" className="ml-2 text-xs">Conversion Club</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-on-surface-variant text-sm">
                          {payment.userEmail}
                        </TableCell>
                        <TableCell className="text-green-500 font-semibold">
                          ${Number(payment.amount).toFixed(2)}
                        </TableCell>
                        <TableCell className="text-on-surface">
                          {payment.tokensAdded}
                        </TableCell>
                        <TableCell className="text-on-surface-variant text-xs font-mono">
                          {payment.stripePaymentIntentId || 'N/A'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Top Buyers Tab */}
        <TabsContent value="topbuyers" className="mt-4">
          <Card className="keplo-card">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-blue-500" />
                Top Buyers
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-on-surface">#</TableHead>
                      <TableHead className="text-on-surface">Customer</TableHead>
                      <TableHead className="text-on-surface">Email</TableHead>
                      <TableHead className="text-on-surface">Total Spent</TableHead>
                      <TableHead className="text-on-surface">Tokens Purchased</TableHead>
                      <TableHead className="text-on-surface">Purchases</TableHead>
                      <TableHead className="text-on-surface">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.topBuyers.map((buyer, index) => (
                      <TableRow key={buyer.userId}>
                        <TableCell className="text-on-surface-variant">
                          {index + 1}
                        </TableCell>
                        <TableCell className="text-white font-medium">
                          {buyer.userName}
                        </TableCell>
                        <TableCell className="text-on-surface-variant text-sm">
                          {buyer.userEmail}
                        </TableCell>
                        <TableCell className="text-green-500 font-semibold">
                          ${buyer.totalSpent.toFixed(2)}
                        </TableCell>
                        <TableCell className="text-on-surface">
                          {buyer.totalTokens}
                        </TableCell>
                        <TableCell className="text-on-surface">
                          {buyer.totalPurchases}
                        </TableCell>
                        <TableCell>
                          {buyer.isAiClubMember ? (
                            <Badge className="bg-purple-500">Conversion Club</Badge>
                          ) : (
                            <Badge variant="outline">Regular</Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Package Distribution */}
              <div className="mt-6">
                <h3 className="text-white font-semibold mb-3">Package Distribution</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {Object.entries(data.packageDistribution).map(([package_, count]) => (
                    <div key={package_} className="bg-surface-base p-3 rounded-lg">
                      <p className="text-on-surface-variant text-sm">{package_}</p>
                      <p className="text-white font-semibold text-lg">{count} sold</p>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Webhook Events Tab */}
        <TabsContent value="webhooks" className="mt-4">
          <Card className="keplo-card">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Activity className="h-5 w-5 text-blue-500" />
                Recent Webhook Events (Last 24 Hours)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {data.recentWebhookEvents.length === 0 ? (
                <div className="text-center py-8 text-on-surface-variant">
                  <Clock className="h-12 w-12 mx-auto mb-2 text-muted-foreground" />
                  <p>No webhook events in the last 24 hours</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-on-surface">Time</TableHead>
                        <TableHead className="text-on-surface">Event Type</TableHead>
                        <TableHead className="text-on-surface">Customer</TableHead>
                        <TableHead className="text-on-surface">Amount</TableHead>
                        <TableHead className="text-on-surface">Payment ID</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.recentWebhookEvents.map((event) => (
                        <TableRow key={event.id}>
                          <TableCell className="text-on-surface">
                            {event.timestamp ? format(new Date(event.timestamp), 'HH:mm:ss') : 'N/A'}
                          </TableCell>
                          <TableCell>
                            <Badge 
                              variant={event.type === 'payment.succeeded' ? 'default' : 'secondary'}
                              className={event.type === 'payment.succeeded' ? 'bg-green-500' : 'bg-keplo-accent'}
                            >
                              {event.type}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-white">
                            {event.userName}
                          </TableCell>
                          <TableCell className="text-on-surface">
                            ${Number(event.amount).toFixed(2)}
                          </TableCell>
                          <TableCell className="text-on-surface-variant text-xs font-mono">
                            {event.paymentIntentId || 'N/A'}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
              
              {/* Webhook Health Status */}
              <div className="mt-6 p-4 bg-surface-base rounded-lg">
                <h3 className="text-white font-semibold mb-3">Webhook Health Status</h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">Configuration</span>
                    <span className={data.webhookHealth.isConfigured ? 'text-green-500' : 'text-red-500'}>
                      {data.webhookHealth.isConfigured ? '✓ Configured' : '✗ Not Configured'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">Last Success</span>
                    <span className="text-white">
                      {data.webhookHealth.lastSuccessfulWebhook 
                        ? format(new Date(data.webhookHealth.lastSuccessfulWebhook), 'MMM dd, HH:mm')
                        : 'N/A'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">Pending Payments</span>
                    <span className={data.webhookHealth.pendingCount > 0 ? 'text-keplo-accent' : 'text-green-500'}>
                      {data.webhookHealth.pendingCount}
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}