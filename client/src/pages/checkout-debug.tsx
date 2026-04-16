import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Navigation } from "@/components/layout/navigation";
import { useToast } from "@/hooks/use-toast";

export default function CheckoutDebug() {
  const [paymentIntentId, setPaymentIntentId] = useState("");
  const [debugResult, setDebugResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleDebugPayment = async () => {
    if (!paymentIntentId.trim()) {
      toast({
        title: "Error",
        description: "Please enter a payment intent ID",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`/api/debug/payment/${paymentIntentId}`);
      const data = await response.json();
      setDebugResult(data);
      
      if (!response.ok) {
        toast({
          title: "Error",
          description: data.message || "Failed to debug payment",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      toast({
        title: "Error", 
        description: error.message || "Failed to debug payment",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleReconcile = async () => {
    if (!paymentIntentId.trim()) {
      toast({
        title: "Error",
        description: "Please enter a payment intent ID",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`/api/debug/reconcile-payment/${paymentIntentId}`, {
        method: 'POST'
      });
      const data = await response.json();
      
      if (response.ok) {
        toast({
          title: "Success",
          description: `Action: ${data.action}. Stripe: ${data.stripe_status}, DB: ${data.database_status}`,
        });
        // Refresh debug data
        handleDebugPayment();
      } else {
        toast({
          title: "Error",
          description: data.message || "Failed to reconcile payment",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      toast({
        title: "Error", 
        description: error.message || "Failed to reconcile payment",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white mb-2">Payment Debug Tool</h1>
          <p className="text-on-surface-variant">Debug and reconcile payment issues</p>
        </div>

        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Debug Payment Intent</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-4">
                <Input
                  placeholder="Enter payment intent ID (pi_...)"
                  value={paymentIntentId}
                  onChange={(e) => setPaymentIntentId(e.target.value)}
                  className="flex-1"
                />
                <Button onClick={handleDebugPayment} disabled={loading}>
                  {loading ? "Loading..." : "Debug"}
                </Button>
                <Button onClick={handleReconcile} disabled={loading} variant="outline">
                  Reconcile
                </Button>
              </div>
            </CardContent>
          </Card>

          {debugResult && (
            <Card>
              <CardHeader>
                <CardTitle>Debug Results</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <h3 className="font-semibold text-lg mb-2">Stripe Status</h3>
                    <div className="bg-surface-lowest p-4 rounded-lg">
                      <pre className="text-sm overflow-x-auto">
                        {JSON.stringify(debugResult.stripe, null, 2)}
                      </pre>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-semibold text-lg mb-2">Database Status</h3>
                    <div className="bg-surface-lowest p-4 rounded-lg">
                      <pre className="text-sm overflow-x-auto">
                        {JSON.stringify(debugResult.database, null, 2)}
                      </pre>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-semibold text-lg mb-2">Sync Status</h3>
                    <div className={`p-4 rounded-lg ${
                      debugResult.sync_status === 'synced' ? 'bg-green-50 text-green-800' :
                      debugResult.sync_status === 'out_of_sync' ? 'bg-red-50 text-red-800' :
                      'bg-keplo-accent text-surface-base'
                    }`}>
                      <span className="font-semibold">{debugResult.sync_status}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}