import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import CcLayout from "@/components/layout/CcLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";
import { Send, ArrowLeft, CheckCircle, AlertCircle } from "lucide-react";
import { Link } from "wouter";

const marketplaces = [
  { value: "us", label: "United States (US)" },
  { value: "uk", label: "United Kingdom (UK)" },
  { value: "de", label: "Germany (DE)" },
  { value: "fr", label: "France (FR)" },
  { value: "it", label: "Italy (IT)" },
  { value: "es", label: "Spain (ES)" },
  { value: "ca", label: "Canada (CA)" },
  { value: "jp", label: "Japan (JP)" },
  { value: "mx", label: "Mexico (MX)" },
  { value: "in", label: "India (IN)" },
];

export default function CcSubmit() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();

  const [asin, setAsin] = useState("");
  const [marketplace, setMarketplace] = useState("us");
  const [submitted, setSubmitted] = useState(false);
  const [submittedReport, setSubmittedReport] = useState<any>(null);

  const isValidAsin = (val: string) => /^B[A-Z0-9]{9}$/.test(val.toUpperCase());

  const submitMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/cc/submit", {
        asin: asin.toUpperCase(),
        marketplace,
      });
      return res.json();
    },
    onSuccess: (data) => {
      setSubmitted(true);
      setSubmittedReport(data);
      queryClient.invalidateQueries({ queryKey: ["/api/cc/dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["/api/cc/reports"] });
      toast({ title: "ASIN Submitted", description: "Your report request has been submitted successfully." });
    },
    onError: (error: any) => {
      const message = error?.message || "Failed to submit ASIN";
      if (message.includes("already submitted")) {
        toast({
          title: "Already Submitted",
          description: "You have already submitted a report this month. Check back next month.",
          variant: "destructive",
        });
      } else {
        toast({ title: "Submission Failed", description: message, variant: "destructive" });
      }
    },
  });

  if (submitted && submittedReport) {
    return (
      <CcLayout>
        <div className="keplo-container py-10">
          <Card className="keplo-card max-w-lg mx-auto border-green-500/30">
            <CardContent className="p-8 text-center space-y-6">
              <div className="w-16 h-16 rounded-full bg-green-600/20 flex items-center justify-center mx-auto">
                <CheckCircle className="w-8 h-8 text-green-400" />
              </div>
              <h2 className="text-xl font-bold text-foreground">Report Submitted!</h2>
              <div className="space-y-2 text-sm">
                <p className="text-on-surface">
                  ASIN: <span className="font-mono text-foreground">{submittedReport.asin}</span>
                </p>
                <p className="text-on-surface">
                  Marketplace: <span className="text-foreground">{submittedReport.marketplace?.toUpperCase()}</span>
                </p>
              </div>
              <p className="text-on-surface-variant text-sm">
                Your report is now in the queue. You'll receive an email notification when it's ready, typically within 3-5 business days.
              </p>
              <div className="flex gap-3 justify-center pt-2">
                <Link href="/cc/dashboard">
                  <Button variant="outline" className="border-surface-bright text-foreground hover:bg-surface-low">
                    Back to Dashboard
                  </Button>
                </Link>
                <Link href="/cc/reports">
                  <Button className="bg-keplo-accent hover:bg-keplo-accent/90 text-black font-semibold">
                    View Reports
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </CcLayout>
    );
  }

  return (
    <CcLayout>
      <div className="keplo-container py-8 md:py-12">
        <Card className="keplo-card max-w-lg mx-auto">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-foreground">
              <Send className="w-5 h-5 text-keplo-accent" />
              Submit Monthly ASIN
            </CardTitle>
            <p className="text-on-surface-variant mt-1">
              Submit one ASIN per calendar month for your Conversion Club report.
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-medium text-on-surface">ASIN</label>
              <Input
                placeholder="e.g. B0XXXXXXXXX"
                value={asin}
                onChange={(e) => setAsin(e.target.value.toUpperCase())}
                className="bg-surface-base border-surface-bright text-foreground font-mono"
                maxLength={10}
              />
              {asin && !isValidAsin(asin) && (
                <p className="text-sm text-red-400 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  ASIN must be 10 characters starting with B
                </p>
              )}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-on-surface">Marketplace</label>
              <Select value={marketplace} onValueChange={setMarketplace}>
                <SelectTrigger className="bg-surface-base border-surface-bright text-foreground">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {marketplaces.map((mp) => (
                    <SelectItem key={mp.value} value={mp.value}>
                      {mp.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Button
              className="w-full bg-keplo-accent hover:bg-keplo-accent/90 text-black font-semibold"
              disabled={!isValidAsin(asin) || submitMutation.isPending}
              onClick={() => submitMutation.mutate()}
            >
              {submitMutation.isPending ? (
                <>Submitting...</>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Submit ASIN
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    </CcLayout>
  );
}
