import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckCircle, ArrowRight, ArrowLeft, Loader2 } from "lucide-react";
import { Link } from "wouter";

const applicationSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  amazonStoreUrl: z.string().url("Please enter a valid URL").min(5, "Amazon store URL is required"),
  monthlyRevenueRange: z.string().min(1, "Please select a revenue range"),
  asinCount: z.string().min(1, "Please select the number of ASINs"),
  biggestChallenge: z.string().min(20, "Please describe your biggest challenge (at least 20 characters)"),
  whyJoin: z.string().min(20, "Please tell us why you want to join (at least 20 characters)"),
});

type ApplicationFormData = z.infer<typeof applicationSchema>;

const STEPS = [
  { title: "About You", fields: ["name", "email"] as const },
  { title: "Your Business", fields: ["amazonStoreUrl", "monthlyRevenueRange", "asinCount"] as const },
  { title: "Your Goals", fields: ["biggestChallenge", "whyJoin"] as const },
];

const REVENUE_RANGES = [
  { value: "under_10k", label: "Under $10,000/mo" },
  { value: "10k_25k", label: "$10,000 - $25,000/mo" },
  { value: "25k_50k", label: "$25,000 - $50,000/mo" },
  { value: "50k_100k", label: "$50,000 - $100,000/mo" },
  { value: "100k_250k", label: "$100,000 - $250,000/mo" },
  { value: "250k_plus", label: "$250,000+/mo" },
];

const ASIN_COUNTS = [
  { value: "1_5", label: "1 - 5" },
  { value: "6_15", label: "6 - 15" },
  { value: "16_50", label: "16 - 50" },
  { value: "51_100", label: "51 - 100" },
  { value: "100_plus", label: "100+" },
];

export default function CcApply() {
  const [step, setStep] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const { toast } = useToast();

  const form = useForm<ApplicationFormData>({
    resolver: zodResolver(applicationSchema),
    defaultValues: {
      name: "",
      email: "",
      amazonStoreUrl: "",
      monthlyRevenueRange: "",
      asinCount: "",
      biggestChallenge: "",
      whyJoin: "",
    },
  });

  const submitMutation = useMutation({
    mutationFn: async (data: ApplicationFormData) => {
      const res = await apiRequest("POST", "/api/cc/applications", data);
      return res.json();
    },
    onSuccess: () => {
      setSubmitted(true);
    },
    onError: (error: any) => {
      toast({
        title: "Application Error",
        description: error.message || "Failed to submit application. Please try again.",
        variant: "destructive",
      });
    },
  });

  const currentStepFields = STEPS[step].fields;

  const canProceed = () => {
    return currentStepFields.every((field) => {
      const value = form.getValues(field);
      return value && value.length > 0;
    });
  };

  const handleNext = async () => {
    const valid = await form.trigger(currentStepFields as any);
    if (valid && step < STEPS.length - 1) {
      setStep(step + 1);
    }
  };

  const handleBack = () => {
    if (step > 0) setStep(step - 1);
  };

  const onSubmit = (data: ApplicationFormData) => {
    submitMutation.mutate(data);
  };

  if (submitted) {
    return (
      <div className="min-h-screen keplo-bg-gradient flex items-center justify-center p-4">
        <Card className="keplo-card max-w-lg w-full text-center">
          <CardContent className="pt-8 pb-8">
            <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-green-500" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">Application Received!</h2>
            <p className="text-on-surface mb-6">
              Thanks for applying to Conversion Club. We'll review your application and get back to you via email.
            </p>
            <Link href="/apply/status">
              <Button variant="outline" className="border-keplo-accent text-keplo-accent hover:bg-keplo-accent hover:text-black">
                Check Application Status
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen keplo-bg-gradient flex items-center justify-center p-4">
      <div className="max-w-xl w-full">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">Apply to Conversion Club</h1>
          <p className="text-on-surface">Join a community of Amazon sellers optimizing their listings for maximum conversions.</p>
        </div>

        {/* Step indicator */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {STEPS.map((s, i) => (
            <div key={i} className="flex items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors ${
                i < step ? "bg-green-500 text-white" :
                i === step ? "bg-keplo-accent text-black" :
                "bg-surface-bright text-on-surface-variant"
              }`}>
                {i < step ? <CheckCircle className="w-4 h-4" /> : i + 1}
              </div>
              {i < STEPS.length - 1 && (
                <div className={`w-12 h-0.5 mx-1 ${i < step ? "bg-green-500" : "bg-surface-bright"}`} />
              )}
            </div>
          ))}
        </div>

        <Card className="keplo-card">
          <CardHeader>
            <CardTitle className="text-white text-lg">{STEPS[step].title}</CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                {step === 0 && (
                  <>
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-on-surface">Full Name</FormLabel>
                          <FormControl>
                            <Input placeholder="John Smith" className="bg-surface-base border-surface-bright text-white" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-on-surface">Email Address</FormLabel>
                          <FormControl>
                            <Input type="email" placeholder="john@example.com" className="bg-surface-base border-surface-bright text-white" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </>
                )}

                {step === 1 && (
                  <>
                    <FormField
                      control={form.control}
                      name="amazonStoreUrl"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-on-surface">Amazon Store URL</FormLabel>
                          <FormControl>
                            <Input placeholder="https://www.amazon.com/stores/..." className="bg-surface-base border-surface-bright text-white" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="monthlyRevenueRange"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-on-surface">Monthly Revenue</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger className="bg-surface-base border-surface-bright text-white">
                                <SelectValue placeholder="Select revenue range" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {REVENUE_RANGES.map((r) => (
                                <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="asinCount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-on-surface">How Many ASINs?</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger className="bg-surface-base border-surface-bright text-white">
                                <SelectValue placeholder="Select ASIN count" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {ASIN_COUNTS.map((a) => (
                                <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </>
                )}

                {step === 2 && (
                  <>
                    <FormField
                      control={form.control}
                      name="biggestChallenge"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-on-surface">What's your biggest challenge selling on Amazon?</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Tell us about the challenges you're facing..."
                              className="bg-surface-base border-surface-bright text-white min-h-[100px]"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="whyJoin"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-on-surface">Why do you want to join Conversion Club?</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="What are you hoping to achieve..."
                              className="bg-surface-base border-surface-bright text-white min-h-[100px]"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </>
                )}

                <div className="flex justify-between pt-4">
                  {step > 0 ? (
                    <Button type="button" variant="outline" onClick={handleBack} className="border-surface-bright text-on-surface">
                      <ArrowLeft className="w-4 h-4 mr-2" />
                      Back
                    </Button>
                  ) : (
                    <div />
                  )}

                  {step < STEPS.length - 1 ? (
                    <Button type="button" onClick={handleNext} className="bg-keplo-accent text-black hover:bg-keplo-accent/80">
                      Next
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  ) : (
                    <Button type="submit" disabled={submitMutation.isPending} className="bg-keplo-accent text-black hover:bg-keplo-accent/80">
                      {submitMutation.isPending ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Submitting...
                        </>
                      ) : (
                        "Submit Application"
                      )}
                    </Button>
                  )}
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>

        <p className="text-center text-on-surface-variant text-sm mt-4">
          Already applied?{" "}
          <Link href="/apply/status" className="text-keplo-accent hover:underline">
            Check your status
          </Link>
        </p>
      </div>
    </div>
  );
}