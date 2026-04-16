import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Bot, MessageCircle, X, Minimize2, Maximize2, Star, TrendingUp, Target, ExternalLink, Sparkles } from "lucide-react";
import { AnalysisChatbot } from "./analysis-chatbot";
import { LockedAIChat } from "./locked-ai-chat";
import { useAuth } from "@/hooks/useAuth";

interface FloatingAIChatProps {
  analysisId: number;
  analysisData?: any;
}

// Removed prewritten prompt suggestions as requested

// Enhanced AI Club chatbot
function EnhancedAnalysisChatbot({ analysisId }: { analysisId: number }) {
  return (
    <div className="h-full flex flex-col space-y-4">
      {/* Welcome message */}
      <div className="text-center bg-gradient-to-r from-blue-50 to-purple-50 p-4 rounded-lg border">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Sparkles className="w-5 h-5 text-keplo-accent" />
          <h3 className="font-semibold text-on-surface">Ask me anything!</h3>
        </div>
        <p className="text-sm text-muted-foreground">Get instant Amazon optimization insights from your analysis data</p>
      </div>

      {/* Original chatbot component */}
      <div className="flex-1 min-h-0">
        <AnalysisChatbot analysisId={analysisId} />
      </div>
    </div>
  );
}

// Enhanced locked chat with AI Club upgrade
function EnhancedLockedAIChat({ analysisData }: { analysisData?: any }) {
  return (
    <div className="h-full flex flex-col space-y-4">
      {/* AI Club upgrade message */}
      <div className="text-center bg-gradient-to-r from-purple-100 to-blue-100 p-4 rounded-lg border-2 border-purple-200">
        <div className="flex items-center justify-center gap-2 mb-3">
          <Bot className="w-6 h-6 text-purple-600" />
          <h3 className="font-bold text-purple-900">Ask me anything!</h3>
        </div>
        <p className="text-sm text-purple-700 mb-3">
          Unlock AI-powered Amazon optimization insights with Conversion Club membership
        </p>
        <a 
          href="https://keplo.stan.store" 
          target="_blank" 
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:from-purple-700 hover:to-blue-700 transition-colors"
        >
          <Star className="w-4 h-4" />
          Join Conversion Club Now
          <ExternalLink className="w-4 h-4" />
        </a>
      </div>

      {/* AI Club benefits */}
      <div className="space-y-2 sm:space-y-3">
        <h4 className="text-xs sm:text-sm font-medium text-on-surface-variant">What you can ask with Conversion Club:</h4>
        <div className="space-y-1.5 sm:space-y-2">
          <div className="flex items-start gap-2 sm:gap-3 p-2 sm:p-3 bg-surface-lowest rounded-lg border opacity-60">
            <Target className="w-3 h-3 sm:w-4 sm:h-4 text-blue-500 mt-0.5 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-xs sm:text-sm text-on-surface-variant font-medium">Ask any Amazon optimization question</p>
              <p className="text-xs text-muted-foreground mt-0.5 sm:mt-1">Get detailed insights and strategies</p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom CTA */}
      <div className="mt-auto pt-2 sm:pt-4">
        <a 
          href="https://keplo.stan.store" 
          target="_blank" 
          rel="noopener noreferrer"
          className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white px-3 py-2.5 sm:px-4 sm:py-3 rounded-lg text-sm sm:text-base font-medium hover:from-purple-700 hover:to-blue-700 transition-colors touch-manipulation active:scale-95"
        >
          <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          Unlock AI Optimization Insights
        </a>
      </div>
    </div>
  );
}

export function FloatingAIChat({ analysisId, analysisData }: FloatingAIChatProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const { user } = useAuth();
  
  const isAiClubMember = user?.isAiClubMember || false;

  if (!isOpen) {
    return (
      <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 relative group">
        <Button
          onClick={() => setIsOpen(true)}
          className="rounded-full w-12 h-12 sm:w-16 sm:h-16 shadow-xl hover:shadow-2xl transition-all duration-300 bg-gradient-to-r from-keplo-accent to-keplo-accent hover:from-keplo-accent hover:to-keplo-accent"
          size="lg"
        >
          <Bot className="w-5 h-5 sm:w-7 sm:h-7 text-black" />
        </Button>
        
        {/* Enhanced tooltip with call to action - hidden on mobile */}
        <div className="hidden sm:block absolute bottom-20 right-0 mb-2 mr-2 bg-gradient-to-r from-keplo-accent to-keplo-accent text-black text-sm px-3 py-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none whitespace-nowrap shadow-lg">
          <div className="font-medium">Ask me anything!</div>
          <div className="text-xs opacity-80">
            {isAiClubMember ? 'Get Amazon optimization insights' : 'Join Conversion Club for full access'}
          </div>
        </div>
        
        {/* Static indicator dot */}
        <div className="absolute -top-0.5 -right-0.5 sm:-top-1 sm:-right-1 w-3 h-3 sm:w-4 sm:h-4 bg-keplo-accent rounded-full"></div>
      </div>
    );
  }

  return (
    <div className={`fixed z-50 ${
      isMinimized 
        ? 'bottom-4 right-4 sm:bottom-6 sm:right-6' 
        : 'inset-0 sm:inset-auto sm:bottom-4 sm:right-4 sm:max-w-sm md:bottom-6 md:right-6 md:max-w-md'
    }`}>
      <Card className={`shadow-2xl transition-all duration-300 ${
        isMinimized 
          ? 'w-60 sm:w-72 md:w-80 h-16' 
          : 'w-full h-full sm:w-80 sm:h-[80vh] sm:max-h-[600px] md:w-96 md:h-[600px]'
      }`}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 bg-surface-low border-b">
          <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
            <Bot className="w-4 h-4 sm:w-5 sm:h-5 text-blue-500" />
            {isAiClubMember ? 'AI Assistant' : 'AI Chat'}
          </CardTitle>
          <div className="flex items-center gap-1">
            {/* Hide minimize button on mobile */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsMinimized(!isMinimized)}
              className="hidden sm:flex h-8 w-8 p-0"
            >
              {isMinimized ? (
                <Maximize2 className="w-4 h-4" />
              ) : (
                <Minimize2 className="w-4 h-4" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsOpen(false)}
              className="h-8 w-8 p-0"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </CardHeader>
        
        {!isMinimized && (
          <CardContent className="p-3 sm:p-4 h-[calc(100vh-4rem)] sm:h-[calc(80vh-4rem)] md:h-[520px] overflow-hidden">
            {/* AI Club check REMOVED - Everyone can use AI chat now */}
            <div className="h-full">
              <EnhancedAnalysisChatbot analysisId={analysisId} />
            </div>
          </CardContent>
        )}
      </Card>
    </div>
  );
}