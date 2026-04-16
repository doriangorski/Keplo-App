import React, { useState } from "react";
import { Navigation } from "@/components/layout/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, ArrowLeft, Star, Zap, Shield, Search, Palette } from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { loadStripe } from "@stripe/stripe-js";

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY);

interface TokenPackage {
  id: string;
  name: string;
  tokens: number;
  price: number;
  originalPrice?: number;
  popular?: boolean;
  description: string;
  features: string[];
}

const tokenPackages: TokenPackage[] = [
  {
    id: "single",
    name: "Single Analysis",
    tokens: 1,
    price: 5.90,
    description: "Try our platform with one analysis",
    features: [
      "1 complete analysis",
      "Full 7-section report",
      "Raw review data",
      "Content recommendations",
      "Email support"
    ]
  },
  {
    id: "starter",
    name: "Starter Pack",
    tokens: 5,
    price: 27.80,
    originalPrice: 29.50,
    description: "Perfect for testing our platform",
    features: [
      "5 complete analyses",
      "Full 7-section reports",
      "Raw review data",
      "Content recommendations",
      "6% discount savings"
    ]
  },
  {
    id: "professional",
    name: "Professional",
    tokens: 10,
    price: 52.70,
    originalPrice: 59.00,
    popular: true,
    description: "Great value for regular sellers",
    features: [
      "10 complete analyses",
      "Full 7-section reports", 
      "Raw review data",
      "Content recommendations",
      "11% discount savings"
    ]
  },
  {
    id: "business",
    name: "Business Pack",
    tokens: 25,
    price: 110.63,
    originalPrice: 147.50,
    description: "25% discount for power users",
    features: [
      "25 complete analyses",
      "Full 7-section reports",
      "Raw review data", 
      "Content recommendations",
      "25% discount savings"
    ]
  }
];

export default function BuyTokens() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedPackage, setSelectedPackage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const createPaymentMutation = useMutation({
    mutationFn: async (packageData: { tokens: number; amount: number }) => {
      const response = await apiRequest("POST", "/api/create-payment-intent", packageData);
      return response.json();
    },
    onSuccess: async (data) => {
      if (data.url) {
        window.location.href = data.url;
      } else if (data.sessionId) {
        const stripe = await stripePromise;
        if (!stripe) {
          throw new Error("Stripe failed to load");
        }

        const { error } = await stripe.redirectToCheckout({
          sessionId: data.sessionId
        });

        if (error) {
          throw new Error(error.message);
        }
      } else {
        throw new Error("No checkout URL received");
      }
    },
    onError: (error: any) => {
      setIsProcessing(false);
      console.error("Payment error:", error);
      
      // Handle authentication-specific errors
      if (error.message?.includes("log in again") || error.requiresReauth) {
        toast({
          title: "Authentication Required",
          description: "Please refresh the page and log in again to complete your purchase",
          variant: "destructive"
        });
        // Redirect to login after a delay
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 3000);
      } else if (error.message?.includes("User account not found") || error.message?.includes("User not found")) {
        // Handle Zapier user authentication issues
        toast({
          title: "Account Activation Required",
          description: "Your Conversion Club account needs to be activated for purchases. Redirecting to help page...",
          variant: "destructive"
        });
        setTimeout(() => {
          window.location.href = "/zapier-help";
        }, 2000);
      } else {
        toast({
          title: "Payment Setup Failed",
          description: error.message || "Unable to initiate payment. Please try again.",
          variant: "destructive"
        });
      }
    }
  });

  const handlePurchase = async (pkg: TokenPackage) => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please log in to purchase tokens",
        variant: "destructive"
      });
      return;
    }

    setSelectedPackage(pkg.id);
    setIsProcessing(true);

    createPaymentMutation.mutate({
      tokens: pkg.tokens,
      amount: pkg.price
    });
  };

  const getSavingsPercentage = (originalPrice: number, currentPrice: number) => {
    return Math.round(((originalPrice - currentPrice) / originalPrice) * 100);
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <div className="max-w-6xl mx-auto p-4 md:p-6 space-y-6">
        {/* Header */}
        <div className="text-center space-y-4">
          <Link href="/">
            <Button variant="ghost" size="sm" className="mb-4 text-on-surface-variant hover:text-white">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>
          
          <h1 className="text-3xl md:text-4xl font-bold text-white">
            Choose Your Credit Package
          </h1>
          <p className="text-base text-on-surface-variant max-w-2xl mx-auto">
            Power your Amazon business with AI-driven insights and creative assets.
          </p>
        </div>

        {/* How Credits Work - Compact Inline */}
        <div className="bg-surface-high/50 rounded-lg p-4">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-8 text-sm">
            <div className="flex items-center gap-2">
              <Search className="w-4 h-4 text-[var(--keplo-accent)]" />
              <span className="text-on-surface">Standard Analysis:</span>
              <span className="font-semibold text-white">1 Credit</span>
            </div>
            <div className="hidden sm:block w-px h-4 bg-surface-high" />
            <div className="flex items-center gap-2">
              <Search className="w-4 h-4 text-[var(--keplo-accent)]" />
              <span className="text-on-surface">Extended Analysis:</span>
              <span className="font-semibold text-white">5 Credits</span>
            </div>
            <div className="hidden sm:block w-px h-4 bg-surface-high" />
            <div className="flex items-center gap-2">
              <Palette className="w-4 h-4 text-[var(--keplo-accent)]" />
              <span className="text-on-surface">Creative Brief:</span>
              <span className="font-semibold text-white">10 Credits</span>
            </div>
          </div>
        </div>

        {/* Current Credits */}
        {user && (
          <div className="flex justify-center">
            <div className="bg-surface-low rounded-lg px-6 py-3 inline-flex items-center gap-3">
              <span className="text-sm text-on-surface-variant">Current Balance:</span>
              <span className="text-xl font-bold text-[var(--keplo-accent)]">{user.tokens} Credits</span>
            </div>
          </div>
        )}

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {tokenPackages.map((pkg) => (
            <div 
              key={pkg.id} 
              className={`relative bg-surface-low rounded-lg border transition-all duration-200 hover:border-[var(--keplo-accent)]/50 ${
                pkg.popular ? 'border-[var(--keplo-accent)] ring-1 ring-keplo-accent/30' : 'border-surface-bright'
              }`}
            >
              {pkg.popular && (
                <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                  <Badge className="bg-[var(--keplo-accent)] text-black px-3 py-1 text-xs font-semibold">
                    <Star className="w-3 h-3 mr-1" />
                    Most Popular
                  </Badge>
                </div>
              )}
              
              <div className="p-5 text-center space-y-3">
                <h3 className="text-lg font-bold text-white">{pkg.name}</h3>
                <div className="space-y-1">
                  <div className="text-3xl font-bold text-white">
                    ${pkg.price}
                  </div>
                  {pkg.originalPrice && (
                    <div className="text-sm text-on-surface-variant">
                      <span className="line-through">${pkg.originalPrice}</span>
                      <span className="ml-2 text-[var(--keplo-accent)] font-medium">
                        Save {getSavingsPercentage(pkg.originalPrice, pkg.price)}%
                      </span>
                    </div>
                  )}
                  <div className="text-lg font-medium text-[var(--keplo-accent)]">
                    {pkg.tokens} Credits
                  </div>
                  <div className="text-sm text-on-surface-variant">
                    ${(pkg.price / pkg.tokens).toFixed(2)} per credit
                  </div>
                </div>
                <p className="text-sm text-on-surface-variant">{pkg.description}</p>
              </div>
              
              <div className="px-5 pb-5 space-y-4">
                <ul className="space-y-2">
                  {pkg.features.map((feature, index) => (
                    <li key={index} className="flex items-start space-x-2">
                      <CheckCircle className="w-4 h-4 text-[var(--keplo-accent)] mt-0.5 flex-shrink-0" />
                      <span className="text-sm text-on-surface">{feature}</span>
                    </li>
                  ))}
                </ul>
                
                <Button 
                  className={`w-full h-11 font-medium ${pkg.popular ? 
                    'bg-[var(--keplo-accent)] hover:bg-[#d4a501] text-black' : 
                    'bg-surface-bright hover:bg-surface-high text-white'
                  }`}
                  onClick={() => handlePurchase(pkg)}
                  disabled={isProcessing && selectedPackage === pkg.id}
                >
                  {isProcessing && selectedPackage === pkg.id ? (
                    <div className="flex items-center space-x-2">
                      <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      <span>Processing...</span>
                    </div>
                  ) : (
                    <>
                      <Zap className="w-4 h-4 mr-2" />
                      Purchase Now
                    </>
                  )}
                </Button>
              </div>
            </div>
          ))}
        </div>

        {/* Conversion Club Banner */}
        <div className="bg-gradient-to-r from-keplo-accent/10 to-surface-high/50 rounded-lg p-5 border border-keplo-accent/30">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-[var(--keplo-accent)]/20 flex items-center justify-center">
                <Star className="w-6 h-6 text-[var(--keplo-accent)]" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Conversion Club</h3>
                <p className="text-on-surface-variant text-sm">Get <span className="text-[var(--keplo-accent)] font-semibold">100 credits every month</span> plus expert community access</p>
              </div>
            </div>
            <Button 
              className="bg-[var(--keplo-accent)] hover:bg-[#d4a501] text-black font-semibold px-6"
              onClick={() => window.open('https://keplo.com', '_blank')}
            >
              Join the Conversion Club
            </Button>
          </div>
        </div>

        {/* Security & Trust */}
        <div className="bg-surface-high/50 rounded-lg p-4">
          <div className="text-center space-y-2">
            <div className="flex items-center justify-center space-x-2">
              <Shield className="w-4 h-4 text-[var(--keplo-accent)]" />
              <span className="font-medium text-white text-sm">Secure Payment via Stripe</span>
            </div>
            <div className="flex items-center justify-center flex-wrap gap-4 text-xs text-on-surface-variant">
              <span>256-bit SSL</span>
              <span>•</span>
              <span>PCI DSS compliant</span>
              <span>•</span>
              <span>30-day money back guarantee</span>
            </div>
          </div>
        </div>

        {/* FAQ Section */}
        <div className="bg-surface-low rounded-lg p-5">
          <h3 className="text-base font-bold text-white mb-4">Frequently Asked Questions</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-medium text-white text-sm mb-1">How many credits do I need for an analysis?</h4>
              <p className="text-sm text-on-surface-variant">
                Standard analysis (100 reviews) = 1 credit. Extended analysis (500 reviews) = 5 credits.
              </p>
            </div>
            <div>
              <h4 className="font-medium text-white text-sm mb-1">What is a Creative Brief?</h4>
              <p className="text-sm text-on-surface-variant">
                10 credits for AI-generated product images - up to 60 visuals for your listing.
              </p>
            </div>
            <div>
              <h4 className="font-medium text-white text-sm mb-1">Do credits expire?</h4>
              <p className="text-sm text-on-surface-variant">
                No, your credits never expire.
              </p>
            </div>
            <div>
              <h4 className="font-medium text-white text-sm mb-1">Can I get a refund?</h4>
              <p className="text-sm text-on-surface-variant">
                Yes, 30-day money-back guarantee if you're not satisfied.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}