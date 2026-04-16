import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Lock, MessageCircle, Sparkles, Crown, ArrowRight } from "lucide-react";

interface LockedAIChatProps {
  analysisData: any;
}

export function LockedAIChat({ analysisData }: LockedAIChatProps) {
  const handleJoinAIClub = () => {
    window.open('https://stan.store/keplo/p/amazon-ai-club', '_blank');
  };

  // Generate mock preview questions based on analysis data
  const previewQuestions = [
    "What are the top 3 conversion barriers affecting my product?",
    "How can I optimize my listing title based on customer feedback?",
    "Which customer segment should I target for maximum ROI?",
    "What A+ content modules would increase my conversion rate?",
    "How does my Rufus AI score compare to competitors?"
  ];

  return (
    <div className="space-y-6">
      {/* Header with Lock Icon */}
      <Card className="border-2 border-dashed border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50">
        <CardHeader className="text-center pb-4">
          <div className="flex justify-center mb-4">
            <div className="relative">
              <div className="w-16 h-16 bg-gradient-to-br from-amber-400 to-orange-500 rounded-full flex items-center justify-center">
                <Lock className="w-8 h-8 text-white" />
              </div>
              <div className="absolute -top-2 -right-2">
                <Crown className="w-6 h-6 text-amber-600" />
              </div>
            </div>
          </div>
          <CardTitle className="text-2xl font-bold text-on-surface">
            AI-Powered Analysis Chat
          </CardTitle>
          <div className="flex items-center justify-center gap-2 mt-2">
            <Badge variant="secondary" className="bg-amber-100 text-amber-800 border-amber-300">
              <Sparkles className="w-3 h-3 mr-1" />
              Conversion Club Exclusive
            </Badge>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-6">
          {/* What you get preview */}
          <div className="text-center space-y-4">
            <h3 className="text-lg font-semibold text-on-surface">
              Get instant AI insights about your analysis
            </h3>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Chat with our advanced AI that understands all 7 sections of your analysis. 
              Get personalized recommendations, conversion optimization tips, and strategic insights.
            </p>
          </div>

          {/* Mock chat preview */}
          <div className="bg-surface-low rounded-lg border shadow-sm p-4 space-y-3 opacity-75">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-surface-low rounded-full flex items-center justify-center">
                <MessageCircle className="w-4 h-4 text-muted-foreground" />
              </div>
              <div className="flex-1">
                <div className="text-sm font-medium text-on-surface mb-1">You</div>
                <div className="bg-blue-50 rounded-lg p-3 text-sm">
                  What are the main issues preventing customers from buying my product?
                </div>
              </div>
            </div>
            
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <div className="flex-1">
                <div className="text-sm font-medium text-on-surface mb-1">AI Assistant</div>
                <div className="bg-surface-lowest rounded-lg p-3 text-sm text-muted-foreground">
                  <div className="blur-sm select-none">
                    Based on your analysis of {analysisData?.rawReviews?.total_reviews || '100+'} reviews, 
                    I've identified 3 critical conversion barriers affecting your product...
                  </div>
                  <div className="mt-2 flex items-center justify-center">
                    <Lock className="w-4 h-4 text-on-surface-variant mr-2" />
                    <span className="text-xs text-muted-foreground">Join Conversion Club to see full response</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Sample questions preview */}
          <div className="space-y-3">
            <h4 className="font-medium text-on-surface">Sample questions you can ask:</h4>
            <div className="grid gap-2">
              {previewQuestions.map((question, index) => (
                <div key={index} className="flex items-center gap-3 p-3 bg-surface-lowest rounded-lg opacity-60">
                  <MessageCircle className="w-4 h-4 text-on-surface-variant flex-shrink-0" />
                  <span className="text-sm text-muted-foreground">{question}</span>
                  <Lock className="w-3 h-3 text-on-surface-variant flex-shrink-0 ml-auto" />
                </div>
              ))}
            </div>
          </div>

          {/* Benefits list */}
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-4 space-y-3">
            <h4 className="font-medium text-on-surface flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-600" />
              Conversion Club Benefits
            </h4>
            <div className="grid md:grid-cols-2 gap-2 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 bg-green-500 rounded-full"></div>
                Unlimited AI chat sessions
              </div>
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 bg-green-500 rounded-full"></div>
                Context-aware responses
              </div>
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 bg-green-500 rounded-full"></div>
                Smart suggested questions
              </div>
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 bg-green-500 rounded-full"></div>
                100 monthly analysis credits
              </div>
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 bg-green-500 rounded-full"></div>
                Priority support
              </div>
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 bg-green-500 rounded-full"></div>
                Early access to new features
              </div>
            </div>
          </div>

          {/* CTA Button */}
          <div className="text-center pt-4">
            <Button 
              onClick={handleJoinAIClub}
              className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-semibold px-8 py-3 text-lg rounded-lg shadow-lg hover:shadow-xl transition-all duration-200"
            >
              <Crown className="w-5 h-5 mr-2" />
              Join Conversion Club to Unlock Chat
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
            <p className="text-xs text-muted-foreground mt-2">
              Get instant access + 100 monthly analysis credits
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}