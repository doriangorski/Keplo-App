import { useState, useEffect } from "react";
import { useStripe, Elements, PaymentElement, useElements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Navigation } from "@/components/layout/navigation";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { CreditCard, Check, ArrowLeft } from "lucide-react";
import { Link } from "wouter";

if (!import.meta.env.VITE_STRIPE_PUBLIC_KEY) {
  throw new Error('Missing required Stripe key: VITE_STRIPE_PUBLIC_KEY');
}
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY);

const tokenPackages = [
  { tokens: 1, price: 5.90, discount: 0 }, // $5.90 per analysis
  { tokens: 5, price: 27.80, discount: 6 }, // $5.56 per analysis (6% discount)
  { tokens: 10, price: 52.70, discount: 11 }, // $5.27 per analysis (11% discount)
  { tokens: 25, price: 110.63, discount: 25 }, // $4.43 per analysis (25% discount)
];

const CheckoutForm = ({ tokens, onSuccess }: { tokens: number; onSuccess: () => void }) => {
  const stripe = useStripe();
  const elements = useElements();
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      console.log('Stripe not ready:', { stripe: !!stripe, elements: !!elements });
      toast({
        title: "Payment System Loading",
        description: "Please wait for the payment form to load completely.",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);

    try {
      // Use redirect: 'if_required' to handle the payment in the same page
      const result = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/payment-success`,
        },
        redirect: 'if_required'
      });

      const { error, paymentIntent } = result;

      if (error) {
        console.error('Payment error:', error);
        let errorMessage = "A processing error occurred.";
        
        // Provide more specific error messages
        if (error.type === 'card_error') {
          errorMessage = error.message || "Your card was declined.";
        } else if (error.type === 'validation_error') {
          errorMessage = "Please check your payment information and try again.";
        } else {
          errorMessage = error.message || errorMessage;
        }
        
        toast({
          title: "Payment Failed",
          description: errorMessage,
          variant: "destructive",
        });
      } else if (paymentIntent && paymentIntent.status === 'succeeded') {
        toast({
          title: "Payment Successful",
          description: `Successfully purchased ${tokens} tokens!`,
        });
        onSuccess();
      } else {
        console.log('Payment status:', paymentIntent?.status);
        toast({
          title: "Payment Processing",
          description: "Your payment is being processed. Please wait...",
        });
      }
    } catch (err: any) {
      console.error('Unexpected payment error:', err);
      
      // Handle specific DOMException errors
      let errorMessage = "An unexpected error occurred. Please try again.";
      if (err.name === 'DOMException') {
        errorMessage = "There was a browser compatibility issue. Please try refreshing the page or using a different browser.";
      } else if (err.message) {
        errorMessage = err.message;
      }
      
      toast({
        title: "Payment Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const isButtonDisabled = !stripe || !elements || isProcessing;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="min-h-[200px]">
        <PaymentElement 
          options={{
            layout: 'tabs'
          }}
        />
      </div>
      <Button 
        type="submit" 
        className="w-full" 
        disabled={isButtonDisabled}
      >
        {isProcessing ? (
          <>
            <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2" />
            Processing...
          </>
        ) : (
          `Complete Purchase - $${tokenPackages.find((p: any) => p.tokens === tokens)?.price || 0}`
        )}
      </Button>
      {isButtonDisabled && (
        <p className="text-sm text-on-surface-variant text-center">
          {!stripe || !elements ? 'Loading payment form...' : 'Processing payment...'}
        </p>
      )}
    </form>
  );
};

export default function Checkout() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedTokens, setSelectedTokens] = useState(5);
  const [clientSecret, setClientSecret] = useState("");

  const createPurchaseMutation = useMutation({
    mutationFn: async (tokens: number) => {
      const response = await apiRequest("POST", "/api/tokens/purchase", { tokens });
      return response.json();
    },
    onSuccess: (data) => {
      setClientSecret(data.clientSecret);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    createPurchaseMutation.mutate(selectedTokens);
  }, [selectedTokens]);

  const handleTokenSelect = (tokens: number) => {
    setSelectedTokens(tokens);
    setClientSecret(""); // Reset client secret to trigger new payment intent
  };

  const handlePaymentSuccess = () => {
    // Redirect to dashboard
    window.location.href = "/";
  };

  const handleCheckoutSession = async () => {
    try {
      const response = await apiRequest("POST", "/api/tokens/checkout-session", { tokens: selectedTokens });
      const data = await response.json();
      
      if (data.checkout_url) {
        // Redirect to Stripe Checkout
        window.location.href = data.checkout_url;
      } else {
        throw new Error("Failed to create checkout session");
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to create checkout session",
        variant: "destructive",
      });
    }
  };

  if (!clientSecret) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4" />
            <p>Preparing your purchase...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Link href="/">
          <Button variant="ghost" size="sm" className="text-on-surface-variant hover:text-white mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
        </Link>
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white mb-2">Purchase Analysis Tokens</h1>
          <p className="text-on-surface-variant">Choose a token package and complete your purchase.</p>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Token Packages */}
          <div>
            <h2 className="text-lg font-semibold mb-4">Select Token Package</h2>
            <div className="space-y-4">
              {tokenPackages.map((pkg) => (
                <Card
                  key={pkg.tokens}
                  className={`cursor-pointer transition-colors ${
                    selectedTokens === pkg.tokens
                      ? "ring-2 ring-primary bg-primary/5"
                      : "hover:bg-card"
                  }`}
                  onClick={() => handleTokenSelect(pkg.tokens)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                          <CreditCard className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                          <h3 className="font-semibold">
                            {pkg.tokens} Token{pkg.tokens > 1 ? "s" : ""}
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            ${(pkg.price / pkg.tokens).toFixed(2)} per analysis
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold">${pkg.price}</p>
                        {pkg.discount > 0 && (
                          <Badge variant="secondary" className="text-green-600">
                            {pkg.discount}% off
                          </Badge>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Current Balance */}
            <Card className="mt-6">
              <CardContent className="p-4">
                <h3 className="font-semibold mb-2">Current Balance</h3>
                <div className="flex items-center justify-between">
                  <span>Available Tokens</span>
                  <Badge variant="outline">{user?.tokens || 0}</Badge>
                </div>
                <div className="flex items-center justify-between mt-2">
                  <span>After Purchase</span>
                  <Badge className="bg-green-100 text-green-700">
                    {(user?.tokens || 0) + selectedTokens}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Payment Form */}
          <div>
            <Card>
              <CardHeader>
                <CardTitle>Payment Details</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="mb-6 p-4 bg-card rounded-lg">
                  <h3 className="font-semibold mb-2">Order Summary</h3>
                  <div className="flex justify-between mb-2">
                    <span>{selectedTokens} Analysis Token{selectedTokens > 1 ? "s" : ""}</span>
                    <span>${tokenPackages.find(p => p.tokens === selectedTokens)?.price}</span>
                  </div>
                  <div className="border-t pt-2 font-semibold">
                    <div className="flex justify-between">
                      <span>Total</span>
                      <span>${tokenPackages.find(p => p.tokens === selectedTokens)?.price}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <Button 
                    onClick={handleCheckoutSession}
                    className="w-full" 
                    size="lg"
                  >
                    Complete Purchase - ${tokenPackages.find(p => p.tokens === selectedTokens)?.price}
                  </Button>
                  
                  <div className="text-center">
                    <p className="text-sm text-on-surface-variant">
                      Secure payment processing powered by Stripe
                    </p>
                    <p className="text-xs text-on-surface-variant mt-1">
                      You'll be redirected to a secure payment page
                    </p>
                    <p className="text-xs text-on-surface-variant mt-2">
                      By completing this purchase, you agree to our{" "}
                      <a href="/terms" className="text-primary hover:underline">Terms of Service</a>.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Features Reminder */}
            <Card className="mt-6">
              <CardContent className="p-4">
                <h3 className="font-semibold mb-3">What you get with each token:</h3>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-center">
                    <Check className="w-4 h-4 text-green-500 mr-2" />
                    Comprehensive ASIN analysis
                  </li>
                  <li className="flex items-center">
                    <Check className="w-4 h-4 text-green-500 mr-2" />
                    Rufus AI optimization recommendations
                  </li>
                  <li className="flex items-center">
                    <Check className="w-4 h-4 text-green-500 mr-2" />
                    Review sentiment analysis
                  </li>
                  <li className="flex items-center">
                    <Check className="w-4 h-4 text-green-500 mr-2" />
                    Actionable improvement suggestions
                  </li>
                  <li className="flex items-center">
                    <Check className="w-4 h-4 text-green-500 mr-2" />
                    Mobile-optimized results dashboard
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
