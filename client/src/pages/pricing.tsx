import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle, ArrowRight, Zap, Brain, Target, Users } from "lucide-react";
import { Navigation } from "@/components/layout/navigation";

export default function Pricing() {
  return (
    <div className="min-h-screen bg-background text-white">
      <Navigation />
      
      {/* Hero Section */}
      <section className="relative py-20 sm:py-32 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#1C1B1B] via-[#0E0E0E] to-[#1C1B1B]"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold mb-6 leading-tight">
              Choose Your <span className="text-primary">Analysis</span> Plan
            </h1>
            <p className="text-xl sm:text-2xl text-on-surface mb-12 max-w-3xl mx-auto leading-relaxed">
              Get comprehensive Amazon product intelligence with flexible pricing options. Start free or unlock premium AI features.
            </p>
          </div>
        </div>
      </section>

      {/* Pricing Cards */}
      <section id="pricing" className="py-16 bg-secondary/50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
            
            {/* Regular User */}
            <Card className="bg-surface-high/50 p-8">
              <CardContent className="p-0">
                <div className="w-12 h-12 bg-surface-high/20 rounded-xl flex items-center justify-center mb-6">
                  <Target className="w-6 h-6 text-on-surface-variant" />
                </div>
                <h3 className="text-2xl font-bold text-white mb-2">Regular User</h3>
                <p className="text-on-surface-variant mb-6">Start with 1 free analysis, buy more as needed</p>
                
                <div className="mb-8">
                  <div className="text-3xl font-bold text-white mb-2">1 Free Token</div>
                  <div className="text-on-surface-variant mb-6">Then purchase token packages:</div>
                  
                  <div className="space-y-3 mb-6">
                    <div className="flex justify-between items-center py-2 border-b">
                      <span className="text-on-surface">1 token:</span>
                      <span className="text-white font-semibold">$5.90</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b">
                      <span className="text-on-surface">5 tokens:</span>
                      <div className="text-right">
                        <span className="text-white font-semibold">$27.80</span>
                        <span className="text-green-400 text-sm ml-2">(6% off)</span>
                      </div>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b">
                      <span className="text-on-surface">10 tokens:</span>
                      <div className="text-right">
                        <span className="text-white font-semibold">$52.70</span>
                        <span className="text-green-400 text-sm ml-2">(11% off)</span>
                      </div>
                    </div>
                    <div className="flex justify-between items-center py-2">
                      <span className="text-on-surface">25 tokens:</span>
                      <div className="text-right">
                        <span className="text-white font-semibold">$110.63</span>
                        <span className="text-green-400 text-sm ml-2">(25% off)</span>
                      </div>
                    </div>
                  </div>
                </div>
                
                <ul className="space-y-4 mb-8">
                  <li className="flex items-center text-on-surface">
                    <CheckCircle className="w-5 h-5 text-green-400 mr-3 flex-shrink-0" />
                    Complete 7-section analysis
                  </li>
                  <li className="flex items-center text-on-surface">
                    <CheckCircle className="w-5 h-5 text-green-400 mr-3 flex-shrink-0" />
                    Raw customer reviews & insights
                  </li>
                  <li className="flex items-center text-on-surface">
                    <CheckCircle className="w-5 h-5 text-green-400 mr-3 flex-shrink-0" />
                    Content recommendations
                  </li>
                  <li className="flex items-center text-on-surface">
                    <CheckCircle className="w-5 h-5 text-green-400 mr-3 flex-shrink-0" />
                    Public sharing links
                  </li>
                  <li className="flex items-center text-on-surface">
                    <CheckCircle className="w-5 h-5 text-green-400 mr-3 flex-shrink-0" />
                    Priority Actions dashboard
                  </li>
                  <li className="flex items-center text-on-surface">
                    <CheckCircle className="w-5 h-5 text-green-400 mr-3 flex-shrink-0" />
                    Demographics analysis
                  </li>
                </ul>
                
                <Button 
                  size="lg" 
                  variant="outline"
                  className="w-full text-white hover:bg-surface-bright"
                  onClick={() => window.location.href = '/api/login'}
                >
                  Start Free Trial
                </Button>
              </CardContent>
            </Card>
            
            {/* Conversion Club */}
            <Card className="bg-surface-high/50 border-keplo-accent/50 p-8 relative">
              <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                <div className="bg-keplo-accent text-surface-base px-4 py-1 rounded-full text-sm font-semibold">
                  Most Popular
                </div>
              </div>
              <CardContent className="p-0">
                <div className="w-12 h-12 bg-keplo-accent/20 rounded-xl flex items-center justify-center mb-6">
                  <Brain className="w-6 h-6 text-keplo-accent" />
                </div>
                <h3 className="text-2xl font-bold text-white mb-2">Conversion Club Member</h3>
                <p className="text-on-surface-variant mb-6">Exclusive access to premium AI features</p>
                
                <div className="mb-8">
                  <div className="text-3xl font-bold text-white mb-2">100 Monthly Credits</div>
                  <div className="text-on-surface-variant mb-4">Plus exclusive AI features:</div>
                  <div className="bg-keplo-accent/10 border border-keplo-accent/20 rounded-lg p-4">
                    <div className="text-keplo-accent font-semibold text-sm mb-2">Conversion Club Benefits Worth $442</div>
                    <div className="text-on-surface text-sm">100 monthly analyses + AI chatbot + design briefs</div>
                  </div>
                </div>
                
                <ul className="space-y-4 mb-8">
                  <li className="flex items-center text-on-surface">
                    <CheckCircle className="w-5 h-5 text-keplo-accent mr-3 flex-shrink-0" />
                    <span className="font-medium">100 monthly analysis credits</span>
                  </li>
                  <li className="flex items-center text-on-surface">
                    <CheckCircle className="w-5 h-5 text-keplo-accent mr-3 flex-shrink-0" />
                    <span className="font-medium">AI Design Brief Creation</span>
                  </li>
                  <li className="flex items-center text-on-surface">
                    <CheckCircle className="w-5 h-5 text-keplo-accent mr-3 flex-shrink-0" />
                    Exclusive AI chatbot for insights
                  </li>
                  <li className="flex items-center text-on-surface">
                    <CheckCircle className="w-5 h-5 text-keplo-accent mr-3 flex-shrink-0" />
                    Professional creative templates
                  </li>
                  <li className="flex items-center text-on-surface">
                    <CheckCircle className="w-5 h-5 text-keplo-accent mr-3 flex-shrink-0" />
                    Team collaboration & sharing
                  </li>
                  <li className="flex items-center text-on-surface">
                    <CheckCircle className="w-5 h-5 text-keplo-accent mr-3 flex-shrink-0" />
                    Priority support
                  </li>
                  <li className="flex items-center text-on-surface">
                    <CheckCircle className="w-5 h-5 text-keplo-accent mr-3 flex-shrink-0" />
                    Advanced Amazon optimization insights
                  </li>
                </ul>
                
                <div className="space-y-3">
                  <Button 
                    size="lg"
                    variant="outline"
                    className="w-full border-primary/50 text-primary hover:bg-primary/10"
                    onClick={() => window.location.href = '/api/login'}
                  >
                    Login as Conversion Club Member
                  </Button>
                  <Button 
                    size="lg"
                    variant="accent"
                    className="w-full"
                    onClick={() => window.open('https://keplo.com', '_blank')}
                  >
                    Join Conversion Club
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Feature Comparison */}
      <section className="py-16 bg-background">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Feature Comparison
            </h2>
            <p className="text-xl text-on-surface">
              See what's included with each plan
            </p>
          </div>

          <div className="bg-surface-high/30 rounded-2xl overflow-hidden">
            <div className="grid md:grid-cols-3 gap-0">
              {/* Feature Column */}
              <div className="bg-surface-base/50 p-6">
                <h3 className="text-lg font-semibold text-white mb-6">Features</h3>
                <div className="space-y-4">
                  <div className="py-3 border-b text-on-surface">7-Section Analysis</div>
                  <div className="py-3 border-b text-on-surface">Raw Reviews Access</div>
                  <div className="py-3 border-b text-on-surface">Content Recommendations</div>
                  <div className="py-3 border-b text-on-surface">Public Sharing</div>
                  <div className="py-3 border-b text-on-surface">AI Design Brief Creation</div>
                  <div className="py-3 border-b text-on-surface">AI Chatbot Access</div>
                  <div className="py-3 border-b text-on-surface">Priority Support</div>
                  <div className="py-3 text-on-surface">Team Collaboration</div>
                </div>
              </div>

              {/* Regular User Column */}
              <div className="p-6">
                <h3 className="text-lg font-semibold text-white mb-6">Regular User</h3>
                <div className="space-y-4">
                  <div className="py-3 border-b text-center">
                    <CheckCircle className="w-5 h-5 text-green-400 mx-auto" />
                  </div>
                  <div className="py-3 border-b text-center">
                    <CheckCircle className="w-5 h-5 text-green-400 mx-auto" />
                  </div>
                  <div className="py-3 border-b text-center">
                    <CheckCircle className="w-5 h-5 text-green-400 mx-auto" />
                  </div>
                  <div className="py-3 border-b text-center">
                    <CheckCircle className="w-5 h-5 text-green-400 mx-auto" />
                  </div>
                  <div className="py-3 border-b text-center text-muted-foreground">-</div>
                  <div className="py-3 border-b text-center text-muted-foreground">-</div>
                  <div className="py-3 border-b text-center text-muted-foreground">-</div>
                  <div className="py-3 text-center text-muted-foreground">-</div>
                </div>
              </div>

              {/* Conversion Club Column */}
              <div className="p-6 bg-keplo-accent/5 border-l border-keplo-accent/20">
                <h3 className="text-lg font-semibold text-keplo-accent mb-6">Conversion Club Member</h3>
                <div className="space-y-4">
                  <div className="py-3 border-b text-center">
                    <CheckCircle className="w-5 h-5 text-keplo-accent mx-auto" />
                  </div>
                  <div className="py-3 border-b text-center">
                    <CheckCircle className="w-5 h-5 text-keplo-accent mx-auto" />
                  </div>
                  <div className="py-3 border-b text-center">
                    <CheckCircle className="w-5 h-5 text-keplo-accent mx-auto" />
                  </div>
                  <div className="py-3 border-b text-center">
                    <CheckCircle className="w-5 h-5 text-keplo-accent mx-auto" />
                  </div>
                  <div className="py-3 border-b text-center">
                    <CheckCircle className="w-5 h-5 text-keplo-accent mx-auto" />
                  </div>
                  <div className="py-3 border-b text-center">
                    <CheckCircle className="w-5 h-5 text-keplo-accent mx-auto" />
                  </div>
                  <div className="py-3 border-b text-center">
                    <CheckCircle className="w-5 h-5 text-keplo-accent mx-auto" />
                  </div>
                  <div className="py-3 text-center">
                    <CheckCircle className="w-5 h-5 text-keplo-accent mx-auto" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-16 bg-secondary/50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-6">
            <Card className="bg-surface-high/50">
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold text-white mb-3">
                  What's included in each analysis?
                </h3>
                <p className="text-on-surface">
                  Every analysis includes 7 comprehensive sections: Review Analysis, Raw Reviews (100+ customer reviews), Priority Actions, Deep Research, Content Plan, Demographics, and Rufus Analysis. You get complete Amazon optimization insights for your product.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-surface-high/50">
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold text-white mb-3">
                  How does the Conversion Club membership work?
                </h3>
                <p className="text-on-surface">
                  Conversion Club members get 100 monthly analysis credits, exclusive access to AI Design Brief Creation, an AI chatbot for insights, professional templates, and priority support. It's a one-time purchase with lifetime benefits.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-surface-high/50">
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold text-white mb-3">
                  Can I upgrade from Regular User to Conversion Club?
                </h3>
                <p className="text-on-surface">
                  Yes! You can upgrade to Conversion Club membership at any time. Your existing tokens will be preserved, and you'll immediately get access to all Conversion Club features plus 100 monthly credits refresh.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-surface-high/50">
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold text-white mb-3">
                  Do tokens expire?
                </h3>
                <p className="text-on-surface">
                  No, tokens never expire. Once purchased, they remain in your account until used. This gives you complete flexibility to analyze products at your own pace.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-surface-high/50">
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold text-white mb-3">
                  What payment methods do you accept?
                </h3>
                <p className="text-on-surface">
                  We accept all major credit cards (Visa, MasterCard, American Express) and PayPal through our secure Stripe payment processing. All transactions are encrypted and secure.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Call to Action */}
      <section className="py-20 bg-gradient-to-br from-[#1C1B1B] via-[#2A2A2A] to-[#1C1B1B]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl md:text-5xl font-bold mb-6">
            Ready to <span className="text-primary">Optimize</span> Your Amazon Listings?
          </h2>
          <p className="text-xl text-on-surface mb-8 max-w-2xl mx-auto">
            Start with 1 free analysis and experience the power of AI-driven insights. Upgrade to Conversion Club for premium features.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button 
              size="lg" 
              variant="accent"
              className="px-12 py-4 text-xl"
              onClick={() => window.location.href = '/api/login'}
            >
              Start Free Analysis
            </Button>
            <Button 
              variant="outline" 
              size="lg" 
              className="border-primary/50 text-primary hover:bg-primary/10 px-12 py-4 text-xl"
              onClick={() => window.open('https://keplo.com', '_blank')}
            >
              Join Conversion Club
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-background border-t border-border py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="flex items-center justify-center mb-4">
              <div className="w-8 h-8 bg-keplo-accent rounded-lg flex items-center justify-center">
                <span className="text-surface-base font-bold text-lg">K</span>
              </div>
              <span className="ml-3 text-xl font-bold text-white">Keplo</span>
            </div>
            <p className="text-on-surface-variant mb-4">
              AI-powered Amazon product intelligence platform providing comprehensive analysis, customer insights, and optimization strategies for sellers.
            </p>
            <div className="text-muted-foreground text-sm">
              © 2025 Keplo. All rights reserved.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}