import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import CcLayout from "@/components/layout/CcLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Loader2, Crown, Mail, CreditCard, Calendar, Settings } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

export default function CcSettings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: settings, isLoading } = useQuery<{
    emailDigestEnabled: boolean;
    ccMembershipStatus: string;
    ccMembershipStartedAt: string | null;
    ccMembershipEndsAt: string | null;
    ccMonthlyCredits: number;
    email: string;
    firstName: string;
    lastName: string;
  }>({
    queryKey: ['/api/cc/settings'],
  });

  const updateDigest = useMutation({
    mutationFn: async (enabled: boolean) => {
      await apiRequest('PATCH', '/api/cc/settings', { emailDigestEnabled: enabled });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/cc/settings'] });
      toast({ title: "Settings updated", description: "Your digest preference has been saved." });
    },
    onError: () => {
      toast({ title: "Failed to update", description: "Please try again.", variant: "destructive" });
    },
  });

  const formatDate = (date: string | null) => {
    if (!date) return "N/A";
    return new Date(date).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <CcLayout>
      <div className="keplo-container py-8 md:py-12 max-w-2xl mx-auto">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Settings className="w-6 h-6 text-keplo-accent" />
            <h1 className="text-2xl md:text-3xl font-bold text-foreground">CC Settings</h1>
          </div>
          <p className="text-on-surface-variant">Manage your Conversion Club preferences</p>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-keplo-accent" />
          </div>
        ) : settings ? (
          <div className="space-y-8">
            <Card className="keplo-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Crown className="w-5 h-5 text-keplo-accent" />
                  Membership
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-on-surface-variant">Status</span>
                  <Badge className={settings.ccMembershipStatus === 'active' ? 'bg-green-600 text-white' : 'bg-gray-600 text-white'}>
                    {settings.ccMembershipStatus === 'active' ? 'Active' : settings.ccMembershipStatus || 'None'}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-on-surface-variant">Member since</span>
                  <span className="text-sm text-foreground">{formatDate(settings.ccMembershipStartedAt)}</span>
                </div>
                {settings.ccMembershipEndsAt && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-on-surface-variant">Next billing date</span>
                    <span className="text-sm text-foreground">{formatDate(settings.ccMembershipEndsAt)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-sm text-on-surface-variant">Monthly credits</span>
                  <span className="text-sm text-foreground font-semibold">{settings.ccMonthlyCredits ?? 0}</span>
                </div>
              </CardContent>
            </Card>

            <Card className="keplo-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Mail className="w-5 h-5 text-blue-400" />
                  Email Preferences
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-foreground">Weekly Digest</p>
                    <p className="text-sm text-on-surface-variant mt-1">
                      Receive a summary of new posts, resources, and announcements every Monday at 9:00 AM UTC
                    </p>
                  </div>
                  <Switch
                    checked={settings.emailDigestEnabled}
                    onCheckedChange={(checked) => updateDigest.mutate(checked)}
                    disabled={updateDigest.isPending}
                  />
                </div>
              </CardContent>
            </Card>

            <Card className="keplo-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <CreditCard className="w-5 h-5 text-purple-400" />
                  Account
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-on-surface-variant">Name</span>
                  <span className="text-sm text-foreground">{settings.firstName} {settings.lastName}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-on-surface-variant">Email</span>
                  <span className="text-sm text-foreground">{settings.email}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        ) : (
          <div className="text-center py-10 text-on-surface-variant">
            Unable to load settings.
          </div>
        )}
      </div>
    </CcLayout>
  );
}
