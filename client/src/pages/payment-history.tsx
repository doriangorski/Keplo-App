import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Navigation } from "@/components/layout/navigation";
import { Loader2, Receipt, CreditCard, Calendar, DollarSign, ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";

interface Payment {
  id: string;
  amount: number;
  currency: string;
  status: string;
  created: string;
  description: string;
  receiptUrl?: string;
}

export default function PaymentHistory() {
  const { toast } = useToast();

  const { data: paymentData, isLoading, error } = useQuery({
    queryKey: ["/api/payments/history"],
    queryFn: async () => {
      const response = await fetch("/api/payments/history", {
        credentials: "include"
      });
      if (!response.ok) {
        throw new Error("Failed to fetch payment history");
      }
      return response.json();
    },
  });

  const handleViewReceipt = async (paymentId: string, receiptUrl?: string) => {
    try {
      if (receiptUrl) {
        window.open(receiptUrl, '_blank');
      } else {
        // Try to open receipt for any payment (database or Stripe)
        window.open(`/api/payments/receipt/${paymentId}`, '_blank');
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to open receipt",
        variant: "destructive",
      });
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatAmount = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      succeeded: { variant: "default" as const, label: "Paid" },
      paid: { variant: "default" as const, label: "Paid" },
      completed: { variant: "default" as const, label: "Paid" },
      pending: { variant: "secondary" as const, label: "Pending" },
      failed: { variant: "destructive" as const, label: "Failed" },
      canceled: { variant: "outline" as const, label: "Canceled" },
      processing: { variant: "secondary" as const, label: "Processing" },
      draft: { variant: "outline" as const, label: "Draft" },
      open: { variant: "secondary" as const, label: "Open" },
      void: { variant: "outline" as const, label: "Void" },
    };

    const config = statusConfig[status as keyof typeof statusConfig] || { variant: "outline" as const, label: status };
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  // Filter for successful payments only
  const successfulPayments = paymentData?.payments?.filter((payment: Payment) => 
    payment.status === 'succeeded' || payment.status === 'paid' || payment.status === 'completed'
  ) || [];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Card>
            <CardContent className="p-8 text-center">
              <p className="text-red-600">Failed to load payment history</p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Link href="/">
          <Button variant="ghost" size="sm" className="text-on-surface-variant hover:text-white mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
        </Link>
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">Payment History</h1>
          <p className="text-on-surface-variant">Showing successful payments only</p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <DollarSign className="h-8 w-8 text-green-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-on-surface-variant">Total Spent</p>
                  <p className="text-2xl font-bold text-white">
                    {formatAmount(
                      successfulPayments.reduce((sum, p) => sum + p.amount, 0),
                      successfulPayments[0]?.currency || 'USD'
                    )}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <CreditCard className="h-8 w-8 text-blue-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-on-surface-variant">Successful Payments</p>
                  <p className="text-2xl font-bold text-white">{successfulPayments.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Payment History */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              Successful Payments
            </CardTitle>
          </CardHeader>
          <CardContent>
            {successfulPayments.length === 0 ? (
              <div className="text-center py-8">
                <CreditCard className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-on-surface-variant">No successful payments found</p>
                <p className="text-sm text-on-surface-variant mt-2">Your successful payments will appear here</p>
              </div>
            ) : (
              <>
                <div className="sm:hidden space-y-3">
                  {successfulPayments.map((payment) => (
                    <div key={payment.id} className="bg-secondary rounded-lg p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-lg font-bold text-white">
                          {formatAmount(payment.amount, payment.currency)}
                        </span>
                        {getStatusBadge(payment.status)}
                      </div>
                      <p className="text-sm font-medium text-white">{payment.description}</p>
                      <div className="flex items-center gap-2 text-xs text-on-surface-variant">
                        <Calendar className="h-3 w-3" />
                        {formatDate(payment.created)}
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewReceipt(payment.id, payment.receiptUrl)}
                        className="w-full flex items-center justify-center gap-1"
                        title="View receipt"
                      >
                        <Receipt className="h-4 w-4" />
                        Receipt
                      </Button>
                    </div>
                  ))}
                </div>

                <div className="hidden sm:block overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Receipt</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {successfulPayments.map((payment) => (
                        <TableRow key={payment.id}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4 text-muted-foreground" />
                              {formatDate(payment.created)}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="font-medium">{payment.description}</div>
                            <div className="text-sm text-on-surface-variant">ID: {payment.id}</div>
                          </TableCell>
                          <TableCell className="font-mono">
                            {formatAmount(payment.amount, payment.currency)}
                          </TableCell>
                          <TableCell>
                            {getStatusBadge(payment.status)}
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleViewReceipt(payment.id, payment.receiptUrl)}
                              className="flex items-center gap-1"
                              title="View receipt"
                            >
                              <Receipt className="h-4 w-4" />
                              Receipt
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}