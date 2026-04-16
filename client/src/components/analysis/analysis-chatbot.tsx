import React, { useState, useRef, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Loader2, Send, Bot, User, Sparkles } from "lucide-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

interface AnalysisChatbotProps {
  analysisId: number;
}

export function AnalysisChatbot({ analysisId }: AnalysisChatbotProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  // Fetch suggested questions
  const { data: suggestedQuestions } = useQuery<{ questions: string[] }>({
    queryKey: [`/api/analyses/${analysisId}/suggested-questions`],
    enabled: !!analysisId,
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });

  // Chat mutation
  const chatMutation = useMutation({
    mutationFn: async (question: string) => {
      const res = await apiRequest("POST", `/api/analyses/${analysisId}/chat`, {
        question,
        messages: messages.map(msg => ({
          role: msg.role,
          content: msg.content
        }))
      }, { timeout: 120000 });
      return await res.json();
    },
    onSuccess: (data) => {
      setMessages(prev => [
        ...prev,
        {
          role: "assistant",
          content: data.response,
          timestamp: new Date()
        }
      ]);
      setCurrentQuestion("");
    },
    onError: (error: Error) => {
      const errorMsg = error.message || "Something went wrong";
      const isTimeout = errorMsg.includes("timeout") || errorMsg.includes("Timeout");
      toast({
        title: isTimeout ? "Response Timeout" : "Chat Error",
        description: isTimeout 
          ? "The AI is taking longer than expected. Please try a shorter or more specific question."
          : errorMsg.includes("too large") 
            ? errorMsg 
            : "Unable to get a response. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSendMessage = (question: string) => {
    if (!question.trim()) return;

    // Add user message
    setMessages(prev => [
      ...prev,
      {
        role: "user",
        content: question,
        timestamp: new Date()
      }
    ]);

    // Send to AI
    chatMutation.mutate(question);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSendMessage(currentQuestion);
  };

  const handleSuggestedQuestion = (question: string) => {
    setCurrentQuestion(question);
    handleSendMessage(question);
  };

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2">
            <Bot className="w-5 h-5 text-blue-500" />
            Ask AI about your analysis
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Get insights and answers about your product analysis data. Ask specific questions to understand your customers better.
          </p>
        </CardHeader>
      </Card>

      {/* Suggested Questions */}
      {messages.length === 0 && suggestedQuestions?.questions && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-keplo-accent" />
              Suggested Questions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {suggestedQuestions.questions.map((question: string, index: number) => (
              <Button
                key={index}
                variant="outline"
                size="sm"
                className="h-auto p-2 md:p-3 text-left justify-start whitespace-normal text-xs md:text-sm w-full"
                onClick={() => handleSuggestedQuestion(question)}
                disabled={chatMutation.isPending}
              >
                {question}
              </Button>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Chat Messages */}
      <Card className="flex-1">
        <CardContent className="p-0">
          <ScrollArea className="h-80 md:h-96 p-3 md:p-4">
            <div className="space-y-3 md:space-y-4">
              {messages.length === 0 && (
                <div className="text-center text-muted-foreground py-6 md:py-8">
                  <Bot className="w-10 md:w-12 h-10 md:h-12 mx-auto mb-2 text-on-surface" />
                  <p className="text-sm md:text-base">Ask me anything about your analysis!</p>
                  <p className="text-xs md:text-sm">Try asking about customer complaints, listing improvements, or pricing strategies.</p>
                </div>
              )}
              
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={`flex gap-2 md:gap-3 ${
                    message.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  {message.role === "assistant" && (
                    <div className="w-7 md:w-8 h-7 md:h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                      <Bot className="w-3 md:w-4 h-3 md:h-4 text-blue-600" />
                    </div>
                  )}
                  
                  <div
                    className={`max-w-[85%] md:max-w-[80%] rounded-lg p-2 md:p-3 ${
                      message.role === "user"
                        ? "bg-blue-600 text-white"
                        : "bg-surface-low text-on-surface"
                    }`}
                  >
                    <div className="whitespace-pre-wrap text-sm md:text-base">{message.content}</div>
                    <div
                      className={`text-xs mt-1 ${
                        message.role === "user" ? "text-blue-100" : "text-muted-foreground"
                      }`}
                    >
                      {message.timestamp.toLocaleTimeString()}
                    </div>
                  </div>
                  
                  {message.role === "user" && (
                    <div className="w-7 md:w-8 h-7 md:h-8 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0">
                      <User className="w-3 md:w-4 h-3 md:h-4 text-white" />
                    </div>
                  )}
                </div>
              ))}
              
              {chatMutation.isPending && (
                <div className="flex gap-3 justify-start">
                  <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                    <Bot className="w-4 h-4 text-blue-600" />
                  </div>
                  <div className="bg-surface-low rounded-lg p-3">
                    <div className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span className="text-muted-foreground">Thinking...</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div ref={messagesEndRef} />
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Input Form */}
      <Card>
        <CardContent className="p-3 md:p-4">
          <form onSubmit={handleSubmit} className="flex gap-2">
            <label htmlFor="chat-input" className="sr-only">Your question</label>
            <Input
              id="chat-input"
              value={currentQuestion}
              onChange={(e) => setCurrentQuestion(e.target.value)}
              placeholder="Ask about your analysis data..."
              disabled={chatMutation.isPending}
              className="flex-1 text-sm md:text-base h-9 md:h-10"
            />
            <Button
              type="submit"
              disabled={!currentQuestion.trim() || chatMutation.isPending}
              size="sm"
              className="h-9 md:h-10 px-3 md:px-4"
            >
              {chatMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}