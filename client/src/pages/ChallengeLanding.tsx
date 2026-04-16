import { useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Image, Type, Images, FileText, Loader2 } from "lucide-react";
import keploLogo from "@assets/Profile Picture Circle_1750447992040.png";
import keploLogoLight from "@assets/Profile_Picture_Circle_1775555388018.png";
import { useTheme } from "@/contexts/ThemeContext";

const months = [
  { name: "January", focus: "Main Image", icon: Image, description: "Optimize your hero image for maximum clicks" },
  { name: "February", focus: "Title Optimization", icon: Type, description: "Craft titles that convert browsers to buyers" },
  { name: "March", focus: "Listing Images", icon: Images, description: "Create scroll-stopping gallery images" },
  { name: "April", focus: "A+ Content", icon: FileText, description: "Build premium brand content that sells" },
];

const registrationSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Please enter a valid email address"),
  goals: z.string().optional(),
});

type RegistrationForm = z.infer<typeof registrationSchema>;

export default function ChallengeLanding() {
  const [, setLocation] = useLocation();
  const { theme } = useTheme();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<RegistrationForm>({
    resolver: zodResolver(registrationSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      goals: "",
    },
  });

  const handleSubmit = async (values: RegistrationForm) => {
    setIsLoading(true);
    setError(null);

    try {
      localStorage.setItem("challenge_email", values.email.trim().toLowerCase());
      localStorage.setItem("challenge_first_name", values.firstName.trim());
      localStorage.setItem("challenge_last_name", values.lastName.trim());

      const response = await fetch("/api/challenge/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: values.firstName.trim(),
          lastName: values.lastName.trim(),
          email: values.email.trim().toLowerCase(),
          goals: values.goals?.trim() || null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Registration failed");
      }

      if (data.isMember) {
        setLocation("/challenge/setup");
      } else {
        setLocation(`/challenge/verify?email=${encodeURIComponent(values.email.trim().toLowerCase())}`);
      }
    } catch (err: any) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-white">
      <div className="max-w-5xl mx-auto px-4 py-8 sm:py-16">
        <div className="flex justify-center mb-8">
          <img src={theme === 'dark' ? keploLogo : keploLogoLight} alt="Keplo" className="w-12 h-12" />
        </div>

        <div className="text-center mb-12">
          <h1 
            className="text-3xl sm:text-5xl md:text-6xl font-bold mb-4"
            style={{ color: "var(--keplo-accent)" }}
            data-testid="text-challenge-headline"
          >
            Double Your Conversion Challenge
          </h1>
          <p className="text-lg sm:text-xl text-on-surface mb-8" data-testid="text-challenge-subhead">
            4 months. 4 levers. Fix what actually matters.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-12">
          {months.map((month, index) => {
            const IconComponent = month.icon;
            return (
              <div
                key={month.name}
                className="bg-surface-base/50 rounded-xl p-6 text-center hover:border-keplo-accent/50 transition-colors"
                data-testid={`card-month-${index + 1}`}
              >
                <div 
                  className="w-12 h-12 mx-auto mb-4 rounded-lg flex items-center justify-center"
                  style={{ backgroundColor: "rgba(245, 190, 1, 0.1)" }}
                >
                  <IconComponent className="w-6 h-6" style={{ color: "var(--keplo-accent)" }} />
                </div>
                <h3 className="text-lg font-bold text-white mb-1">{month.name}</h3>
                <p className="text-sm font-medium mb-2" style={{ color: "var(--keplo-accent)" }}>{month.focus}</p>
                <p className="text-xs text-on-surface-variant">{month.description}</p>
              </div>
            );
          })}
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="max-w-md mx-auto mb-8">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="firstName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-on-surface">First Name</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="John"
                          {...field}
                          className="bg-surface-base text-white placeholder:text-muted-foreground h-12"
                          disabled={isLoading}
                          data-testid="input-first-name"
                        />
                      </FormControl>
                      <FormMessage className="text-red-400" />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="lastName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-on-surface">Last Name</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Doe"
                          {...field}
                          className="bg-surface-base text-white placeholder:text-muted-foreground h-12"
                          disabled={isLoading}
                          data-testid="input-last-name"
                        />
                      </FormControl>
                      <FormMessage className="text-red-400" />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-on-surface">Email</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder="john@example.com"
                        {...field}
                        className="bg-surface-base text-white placeholder:text-muted-foreground h-12"
                        disabled={isLoading}
                        data-testid="input-challenge-email"
                      />
                    </FormControl>
                    <FormMessage className="text-red-400" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="goals"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-on-surface">
                      What do you want to achieve with this challenge?
                      <span className="text-muted-foreground ml-1">(optional)</span>
                    </FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="e.g., Increase my conversion rate by 50%, improve my main image CTR..."
                        {...field}
                        className="bg-surface-base text-white placeholder:text-muted-foreground min-h-[80px] resize-none"
                        disabled={isLoading}
                        data-testid="input-goals"
                      />
                    </FormControl>
                    <FormMessage className="text-red-400" />
                  </FormItem>
                )}
              />

              <Button
                type="submit"
                disabled={isLoading}
                className="w-full h-12 font-semibold text-lg"
                style={{ backgroundColor: "var(--keplo-accent)", color: "#000" }}
                data-testid="button-start-challenge"
              >
                {isLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  "Start the Challenge →"
                )}
              </Button>
            </div>
            {error && (
              <p className="text-red-400 text-sm mt-4 text-center" data-testid="text-error-message">
                {error}
              </p>
            )}
          </form>
        </Form>

        <p className="text-center text-muted-foreground text-sm" data-testid="text-pricing-note">
          The challenge runs inside Conversion Club ($229/month)
        </p>
      </div>
    </div>
  );
}
