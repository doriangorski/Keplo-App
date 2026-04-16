import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { AlertTriangle, Copy, Check } from "lucide-react";

interface ErrorReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  analysisId?: number;
  webhookId?: string;
  asin?: string;
}

export function ErrorReportModal({ isOpen, onClose, analysisId, webhookId, asin }: ErrorReportModalProps) {
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("medium");
  const [copied, setCopied] = useState({ analysisId: false, webhookId: false });
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const submitErrorReportMutation = useMutation({
    mutationFn: async (data: { 
      subject: string; 
      description: string; 
      priority: string; 
      analysisId?: number; 
      webhookId?: string; 
    }) => {
      return await apiRequest("POST", "/api/error-reports", data);
    },
    onSuccess: () => {
      toast({
        title: "Error Report Submitted",
        description: "Thank you for reporting this issue. Our team will investigate and respond soon."
      });
      setSubject("");
      setDescription("");
      setPriority("medium");
      onClose();
      queryClient.invalidateQueries({ queryKey: ["/api/error-reports"] });
    },
    onError: (error: any) => {
      toast({
        title: "Submission Failed",
        description: error.message || "Failed to submit error report",
        variant: "destructive"
      });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!subject.trim() || !description.trim()) {
      toast({
        title: "Missing Information",
        description: "Please fill in both subject and description",
        variant: "destructive"
      });
      return;
    }

    submitErrorReportMutation.mutate({ 
      subject, 
      description, 
      priority, 
      analysisId, 
      webhookId 
    });
  };

  const copyToClipboard = async (text: string, type: 'analysisId' | 'webhookId') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied({ ...copied, [type]: true });
      setTimeout(() => setCopied({ ...copied, [type]: false }), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center space-x-2">
            <AlertTriangle className="w-5 h-5 text-orange-500" />
            <DialogTitle>Report Analysis Error</DialogTitle>
          </div>
          <DialogDescription>
            Report technical issues with your analysis processing or data retrieval
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Analysis Context */}
          {(analysisId || webhookId || asin) && (
            <div className="bg-surface-lowest p-4 rounded-lg space-y-2">
              <h3 className="text-sm font-medium text-on-surface-variant">Analysis Information</h3>
              {asin && (
                <div className="text-sm text-muted-foreground">
                  <span className="font-medium">ASIN:</span> {asin}
                </div>
              )}
              {analysisId && (
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <span><span className="font-medium">Analysis ID:</span> {analysisId}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => copyToClipboard(analysisId.toString(), 'analysisId')}
                    className="h-6 px-2"
                  >
                    {copied.analysisId ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  </Button>
                </div>
              )}
              {webhookId && (
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <span><span className="font-medium">Webhook ID:</span> {webhookId.slice(0, 8)}...</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => copyToClipboard(webhookId, 'webhookId')}
                    className="h-6 px-2"
                  >
                    {copied.webhookId ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Priority Selection */}
          <div>
            <label className="text-sm font-medium mb-2 block">Priority Level</label>
            <Select value={priority} onValueChange={setPriority}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Low - Minor issue</SelectItem>
                <SelectItem value="medium">Medium - Standard issue</SelectItem>
                <SelectItem value="high">High - Significant problem</SelectItem>
                <SelectItem value="critical">Critical - Blocking issue</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Subject */}
          <div>
            <label className="text-sm font-medium mb-2 block">Issue Summary</label>
            <Input
              placeholder="Brief description of the problem..."
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              maxLength={200}
            />
          </div>

          {/* Description */}
          <div>
            <label className="text-sm font-medium mb-2 block">Detailed Description</label>
            <Textarea
              placeholder="Please describe what happened, what you expected, and any error messages you saw..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={6}
              maxLength={2000}
            />
            <div className="text-xs text-muted-foreground mt-1">
              {description.length}/2000 characters
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-3 pt-4">
            <Button type="button" variant="outline" onClick={onClose} className="flex-1">
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={submitErrorReportMutation.isPending}
              className="flex-1"
            >
              {submitErrorReportMutation.isPending ? (
                <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2" />
              ) : (
                <AlertTriangle className="w-4 h-4 mr-2" />
              )}
              Submit Report
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
