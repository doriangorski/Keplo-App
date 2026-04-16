import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, Clock, XCircle, Users, AlertCircle, Loader2, Search } from "lucide-react";
import { Link } from "wouter";

const STATUS_CONFIG: Record<string, { icon: any; color: string; bgColor: string; label: string; description: string }> = {
  received: {
    icon: Clock,
    color: "text-blue-400",
    bgColor: "bg-blue-500/20",
    label: "Application Received",
    description: "Your application has been received and is in our review queue. We'll get back to you soon.",
  },
  approved: {
    icon: CheckCircle,
    color: "text-green-400",
    bgColor: "bg-green-500/20",
    label: "Approved",
    description: "Congratulations! Your application has been approved. Check your email for your invite link.",
  },
  rejected: {
    icon: XCircle,
    color: "text-red-400",
    bgColor: "bg-red-500/20",
    label: "Not Accepted",
    description: "Unfortunately, we weren't able to accept your application at this time. You're welcome to reapply in the future.",
  },
  waitlisted: {
    icon: Users,
    color: "text-yellow-400",
    bgColor: "bg-yellow-500/20",
    label: "Waitlisted",
    description: "We loved your application! We're currently at capacity, but you'll be notified as soon as a spot opens up.",
  },
  expired: {
    icon: AlertCircle,
    color: "text-orange-400",
    bgColor: "bg-orange-500/20",
    label: "Invite Expired",
    description: "Your invite link has expired. Please contact us if you'd like a new one.",
  },
};

export default function CcApplyStatus() {
  const [email, setEmail] = useState("");
  const [searchEmail, setSearchEmail] = useState("");

  const { data, isLoading, error } = useQuery({
    queryKey: ["/api/cc/applications/status", searchEmail],
    queryFn: async () => {
      if (!searchEmail) return null;
      const res = await fetch(`/api/cc/applications/status?email=${encodeURIComponent(searchEmail)}`);
      if (res.status === 404) return { notFound: true };
      if (!res.ok) throw new Error("Failed to check status");
      return res.json();
    },
    enabled: !!searchEmail,
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      setSearchEmail(email.trim().toLowerCase());
    }
  };

  const statusInfo = data?.status ? STATUS_CONFIG[data.status] : null;
  const StatusIcon = statusInfo?.icon || Clock;

  return (
    <div className="min-h-screen keplo-bg-gradient flex items-center justify-center p-4">
      <div className="max-w-lg w-full">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">Check Application Status</h1>
          <p className="text-on-surface">Enter the email you used to apply and see where you stand.</p>
        </div>

        <Card className="keplo-card">
          <CardContent className="pt-6">
            <form onSubmit={handleSearch} className="flex gap-2 mb-6">
              <Input
                type="email"
                placeholder="Enter your email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-surface-base border-surface-bright text-white flex-1"
              />
              <Button type="submit" disabled={isLoading || !email.trim()} className="bg-keplo-accent text-black hover:bg-keplo-accent/80">
                {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              </Button>
            </form>

            {data?.notFound && (
              <div className="text-center py-6">
                <AlertCircle className="w-12 h-12 text-on-surface-variant mx-auto mb-3" />
                <p className="text-on-surface mb-2">No application found for this email.</p>
                <Link href="/apply">
                  <Button variant="outline" className="border-keplo-accent text-keplo-accent hover:bg-keplo-accent hover:text-black mt-2">
                    Apply Now
                  </Button>
                </Link>
              </div>
            )}

            {statusInfo && data && !data.notFound && (
              <div className="text-center py-4">
                <div className={`w-16 h-16 ${statusInfo.bgColor} rounded-full flex items-center justify-center mx-auto mb-4`}>
                  <StatusIcon className={`w-8 h-8 ${statusInfo.color}`} />
                </div>
                <Badge className={`${statusInfo.bgColor} ${statusInfo.color} border-none mb-3`}>
                  {statusInfo.label}
                </Badge>
                <p className="text-on-surface text-sm mb-4">{statusInfo.description}</p>
                
                {data.waitlistPosition && (
                  <div className="bg-surface-base rounded-lg p-4 mb-4 border border-surface-bright">
                    <p className="text-on-surface-variant text-xs mb-1">Your Waitlist Position</p>
                    <p className="text-white text-3xl font-bold">#{data.waitlistPosition}</p>
                  </div>
                )}

                {data.appliedAt && (
                  <p className="text-on-surface-variant text-xs">
                    Applied on {new Date(data.appliedAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
                  </p>
                )}
              </div>
            )}

            {error && (
              <div className="text-center py-4">
                <p className="text-red-400 text-sm">Something went wrong. Please try again.</p>
              </div>
            )}
          </CardContent>
        </Card>

        <p className="text-center text-on-surface-variant text-sm mt-4">
          Haven't applied yet?{" "}
          <Link href="/apply" className="text-keplo-accent hover:underline">
            Apply to Conversion Club
          </Link>
        </p>
      </div>
    </div>
  );
}