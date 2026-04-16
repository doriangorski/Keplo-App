import React, { useEffect, useState } from "react";
import { Navigation } from "@/components/layout/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle, XCircle, ArrowRight, Loader2 } from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function CheckoutSuccess() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(true);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const sessionIdFromUrl = urlParams.get('session_id');
    if (sessionIdFromUrl) {
      setSessionId(sessionIdFromUrl);
    }
  }, []);

  const completePurchaseMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      const response = await apiRequest("POST", "/api/stripe/confirm-payment", { sessionId });
      return response.json();
    },
    onSuccess: (data) => {
      setIsProcessing(false);
      toast({
        title: "Payment Successful!",
        description: `${data.tokensAdded} credits have been added to your account`,
        variant: "default"
      });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
    },
    onError: (error: any) => {
      setIsProcessing(false);
      toast({
        title: "Payment Processing Error",
        description: error.message || "Unable to complete payment verification",
        variant: "destructive"
      });
    }
  });

  useEffect(() => {
    if (sessionId) {
      completePurchaseMutation.mutate(sessionId);
    }
  }, [sessionId]);

  if (!sessionId) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="max-w-2xl mx-auto p-4 md:p-6 space-y-8 pt-20">
          <Card className="bg-surface-high/50">
            <CardContent className="p-8 text-center">
              <div className="text-red-400 mb-4">
                <XCircle className="w-16 h-16 mx-auto" />
              </div>
              <h1 className="text-2xl font-bold text-white mb-4">
                Invalid Session
              </h1>
              <p className="text-on-surface mb-6">
                We couldn't find your payment session. Please try purchasing again.
              </p>
              <Link href="/buy-tokens">
                <Button variant="accent">
                  Return to Purchase
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (isProcessing) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="max-w-2xl mx-auto p-4 md:p-6 space-y-8 pt-20">
          <Card className="bg-surface-high/50">
            <CardContent className="p-8 text-center">
              <div className="text-blue-400 mb-4">
                <Loader2 className="w-16 h-16 mx-auto animate-spin" />
              </div>
              <h1 className="text-2xl font-bold text-white mb-4">
                Processing Your Payment
              </h1>
              <p className="text-on-surface">
                Please wait while we confirm your payment and add credits to your account...
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <div className="max-w-2xl mx-auto p-4 md:p-6 space-y-8 pt-20">
        <Card className="bg-surface-high/50">
          <CardContent className="p-8 text-center">
            <div className="text-emerald-400 mb-6">
              <CheckCircle className="w-20 h-20 mx-auto" />
            </div>
            
            <h1 className="text-3xl font-bold text-white mb-4">
              Payment Successful!
            </h1>
            
            <p className="text-lg text-on-surface mb-6">
              Your credits have been added to your account. You can now start analyzing Amazon products.
            </p>

            {user && (
              <div className="bg-primary/10 border border-primary/30 rounded-lg p-4 mb-6">
                <div className="text-sm text-primary mb-1">Current Balance</div>
                <div className="text-2xl font-bold text-white">
                  {user.tokens} Credits
                </div>
              </div>
            )}

            <div className="space-y-4">
              <Link href="/">
                <Button size="lg" variant="accent" className="w-full">
                  <ArrowRight className="w-4 h-4 mr-2" />
                  Start Analyzing Products
                </Button>
              </Link>
              
              <Link href="/buy-tokens">
                <Button variant="outline" size="lg" className="w-full text-on-surface hover:bg-surface-bright">
                  Purchase More Credits
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-center text-white">What's Next?</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 bg-primary/20 text-primary rounded-full flex items-center justify-center text-sm font-medium flex-shrink-0 mt-0.5">
                  1
                </div>
                <div>
                  <h3 className="font-medium text-white">Find a Product</h3>
                  <p className="text-sm text-on-surface-variant">Enter any Amazon ASIN (product ID) to start your analysis.</p>
                </div>
              </div>
              
              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 bg-primary/20 text-primary rounded-full flex items-center justify-center text-sm font-medium flex-shrink-0 mt-0.5">
                  2
                </div>
                <div>
                  <h3 className="font-medium text-white">Get Comprehensive Analysis</h3>
                  <p className="text-sm text-on-surface-variant">Receive detailed insights across 7 key areas including reviews, demographics, and content optimization.</p>
                </div>
              </div>
              
              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 bg-primary/20 text-primary rounded-full flex items-center justify-center text-sm font-medium flex-shrink-0 mt-0.5">
                  3
                </div>
                <div>
                  <h3 className="font-medium text-white">Optimize Your Listings</h3>
                  <p className="text-sm text-on-surface-variant">Use our actionable recommendations to improve your Amazon product performance.</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
