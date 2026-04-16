import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Settings, Mail, User, Shield, Crown, TrendingUp, Calendar, ArrowLeft, History, FileText, Trash2, ChevronRight, Users, UserPlus, UserMinus, Clock, CheckCircle, XCircle, LogOut } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { Link } from 'wouter';
import { Navigation } from '@/components/layout/navigation';

interface UserSettings {
  emailNotifications: boolean;
  email: string;
  firstName: string;
  lastName: string;
}

interface MonthlyUsageStats {
  currentPeriodUsage: number;
  currentTokenBalance: number;
  monthlyAllocation: number;
  nextAllocationDate: string;
  periodStartDate: string;
  isAiClubMember: boolean;
}

interface AnalysisHistoryItem {
  id: number;
  type: 'analysis' | 'design_brief' | 'deleted_analysis';
  title: string;
  asin?: string;
  tokensUsed: number;
  status: string;
  createdAt: string;
  deletedAt?: string;
}

interface DesignBrief {
  id: number;
  title: string;
  status: string;
  createdAt: string;
  tokensUsed: number;
}

interface TeamMember {
  id: number;
  userId: string;
  teamOwnerId: string;
  invitedEmail: string;
  status: 'pending' | 'active' | 'removed';
  invitedAt: string;
  acceptedAt?: string;
}

interface TeamStatus {
  isTeamMember: boolean;
  isTeamOwner?: boolean;
  teamMemberCount?: number;
  teamOwner?: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
  };
}

interface UserDataResponse {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  isTeamOwner?: boolean;
  teamMemberCount?: number;
  isTeamMember?: boolean;
  teamOwnerId?: string;
  teamOwnerEmail?: string;
  isAdmin?: boolean;
}

export default function UserSettings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [inviteEmail, setInviteEmail] = useState('');
  const [activeTab, setActiveTab] = useState('account');

  // Fetch user settings
  const { data: settings, isLoading } = useQuery<UserSettings>({
    queryKey: ['/api/user/settings'],
  });

  // Fetch user data to check team status
  const { data: userData, isLoading: isUserDataLoading } = useQuery<UserDataResponse>({
    queryKey: ['/api/auth/user'],
  });

  // Fetch monthly usage stats for Conversion Club members
  const { data: monthlyUsage, isLoading: isUsageLoading } = useQuery<MonthlyUsageStats>({
    queryKey: ['/api/user/monthly-usage'],
    retry: false, // Don't retry if user is not Conversion Club member
  });

  // Fetch user's analysis history
  const { data: analysisHistory, isLoading: isHistoryLoading } = useQuery<AnalysisHistoryItem[]>({
    queryKey: ['/api/user/activity-history'],
    staleTime: 1000 * 60 * 5, // Cache for 5 minutes
  });

  // Fetch user's design briefs
  const { data: designBriefsResponse, isLoading: isBriefsLoading } = useQuery<{briefs: DesignBrief[]}>({
    queryKey: ['/api/design-briefs'],
    staleTime: 1000 * 60 * 5, // Cache for 5 minutes
  });

  const designBriefs = designBriefsResponse?.briefs;

  // Fetch team status
  const { data: teamStatus, isLoading: isTeamStatusLoading } = useQuery<TeamStatus>({
    queryKey: ['/api/team/status'],
    enabled: !!userData,
    retry: false,
  });

  // Fetch team members (only for team owners)
  const { data: teamMembers, isLoading: isTeamMembersLoading } = useQuery<TeamMember[]>({
    queryKey: ['/api/team/members'],
    enabled: !!userData?.isTeamOwner,
    staleTime: 1000 * 60 * 2, // Cache for 2 minutes
  });

  // Check if user should see the Team tab - always show it for all users
  const showTeamTab = true;

  // Update notification preferences
  const notificationMutation = useMutation({
    mutationFn: (emailNotifications: boolean) =>
      apiRequest('/api/user/settings/notifications', 'PATCH', { emailNotifications }),
    onSuccess: () => {
      // Removed toast notification as requested by user
      queryClient.invalidateQueries({ queryKey: ['/api/user/settings'] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update notification preferences.",
        variant: "destructive",
      });
    },
  });

  // Invite team member mutation
  const inviteMemberMutation = useMutation({
    mutationFn: (email: string) =>
      apiRequest('/api/team/invite', 'POST', { email }),
    onSuccess: () => {
      // Removed toast notification as requested by user
      setInviteEmail('');
      queryClient.invalidateQueries({ queryKey: ['/api/team/members'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error?.message || "Failed to send invitation.",
        variant: "destructive",
      });
    },
  });

  // Remove team member mutation
  const removeMemberMutation = useMutation({
    mutationFn: (memberId: number) =>
      apiRequest(`/api/team/members/${memberId}`, 'DELETE'),
    onSuccess: () => {
      // Removed toast notification as requested by user
      queryClient.invalidateQueries({ queryKey: ['/api/team/members'] });
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to remove team member.",
        variant: "destructive",
      });
    },
  });

  const handleNotificationToggle = (checked: boolean) => {
    notificationMutation.mutate(checked);
  };

  const handleInviteMember = () => {
    if (!inviteEmail) {
      toast({
        title: "Error",
        description: "Please enter an email address.",
        variant: "destructive",
      });
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(inviteEmail)) {
      toast({
        title: "Error",
        description: "Please enter a valid email address.",
        variant: "destructive",
      });
      return;
    }

    inviteMemberMutation.mutate(inviteEmail);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <Navigation />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse">
            <div className="h-8 bg-secondary rounded mb-4"></div>
            <div className="space-y-4">
              <div className="h-64 bg-secondary rounded"></div>
              <div className="h-32 bg-secondary rounded"></div>
              <div className="h-48 bg-secondary rounded"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navigation />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Header with Back Button */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <Settings className="h-8 w-8 text-keplo-accent" />
            <div>
              <h1 className="text-3xl font-bold text-white">User Settings</h1>
              <p className="text-on-surface-variant">Manage your account preferences and team</p>
            </div>
          </div>
          
          <Link href="/">
            <Button variant="ghost" size="sm" className="text-on-surface-variant hover:text-white">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="flex w-full overflow-x-auto gap-1">
            <TabsTrigger value="account">Account</TabsTrigger>
            <TabsTrigger value="usage">Usage</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
            <TabsTrigger value="notifications">Notifications</TabsTrigger>
            {userData?.isAdmin && (
              <TabsTrigger value="team">Team</TabsTrigger>
            )}
          </TabsList>

          {/* Account Tab */}
          <TabsContent value="account" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <User className="h-5 w-5" />
                  <span>Account Information</span>
                </CardTitle>
                <CardDescription>
                  Your account details and profile information
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="firstName">First Name</Label>
                    <Input
                      id="firstName"
                      value={settings?.firstName || ''}
                      disabled
                      className="bg-secondary"
                    />
                  </div>
                  <div>
                    <Label htmlFor="lastName">Last Name</Label>
                    <Input
                      id="lastName"
                      value={settings?.lastName || ''}
                      disabled
                      className="bg-secondary"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    id="email"
                    value={settings?.email || ''}
                    disabled
                    className="bg-secondary"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Account Security */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Shield className="h-5 w-5" />
                  <span>Account Security</span>
                </CardTitle>
                <CardDescription>
                  Manage your account access and authentication
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-base font-medium">Account Access</Label>
                  <p className="text-sm text-on-surface-variant mb-3">
                    Sign out and back in to refresh your authentication or switch accounts
                  </p>
                  <Button
                    variant="outline"
                    onClick={() => window.location.href = '/api/logout'}
                    className="w-full sm:w-auto"
                  >
                    Sign Out
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Usage Tab */}
          <TabsContent value="usage" className="space-y-6">
            {/* Conversion Club Monthly Usage Tracking - Only shown for Conversion Club members */}
            {monthlyUsage && monthlyUsage.isAiClubMember ? (
              <Card className="border-l-4 border-l-keplo-accent">
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Crown className="h-5 w-5 text-keplo-accent" />
                    <span>Conversion Club Monthly Credits</span>
                  </CardTitle>
                  <CardDescription>
                    Track your monthly credit usage and allocation
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Usage Overview */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-secondary p-4 rounded-lg">
                      <div className="flex items-center space-x-2 mb-2">
                        <TrendingUp className="h-4 w-4 text-blue-500" />
                        <Label className="text-sm font-medium">Credits Used</Label>
                      </div>
                      <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                        {monthlyUsage.currentPeriodUsage}
                      </div>
                      <p className="text-xs text-on-surface-variant">
                        of {monthlyUsage.monthlyAllocation} monthly
                      </p>
                    </div>

                    <div className="bg-secondary p-4 rounded-lg">
                      <div className="flex items-center space-x-2 mb-2">
                        <Crown className="h-4 w-4 text-keplo-accent" />
                        <Label className="text-sm font-medium">Current Balance</Label>
                      </div>
                      <div className="text-2xl font-bold text-keplo-accent dark:text-keplo-accent">
                        {monthlyUsage.currentTokenBalance}
                      </div>
                      <p className="text-xs text-on-surface-variant">
                        tokens remaining
                      </p>
                    </div>

                    <div className="bg-secondary p-4 rounded-lg">
                      <div className="flex items-center space-x-2 mb-2">
                        <Calendar className="h-4 w-4 text-green-500" />
                        <Label className="text-sm font-medium">Next Allocation</Label>
                      </div>
                      <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                        {new Date(monthlyUsage.nextAllocationDate).toLocaleDateString('en-US', { 
                          month: 'short', 
                          day: 'numeric'
                        })}
                      </div>
                      <p className="text-xs text-on-surface-variant">
                        {new Date(monthlyUsage.nextAllocationDate).getFullYear()}
                      </p>
                    </div>
                  </div>

                  {/* Usage Progress Bar */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <Label className="text-sm font-medium">Monthly Usage Progress</Label>
                      <span className="text-sm text-on-surface-variant">
                        {Math.round((monthlyUsage.currentPeriodUsage / monthlyUsage.monthlyAllocation) * 100)}%
                      </span>
                    </div>
                    <div className="w-full bg-surface-high dark:bg-surface-bright rounded-full h-2">
                      <div 
                        className="bg-gradient-to-r from-keplo-accent to-keplo-accent h-2 rounded-full transition-all duration-300"
                        style={{ 
                          width: `${Math.min(
                            (monthlyUsage.currentPeriodUsage / monthlyUsage.monthlyAllocation) * 100, 
                            100
                          )}%` 
                        }}
                      ></div>
                    </div>
                  </div>

                  {/* Additional Info */}
                  <div className="bg-keplo-accent dark:bg-keplo-accent/20 border border-keplo-accent dark:border-keplo-accent rounded-lg p-4">
                    <div className="flex items-start space-x-3">
                      <Crown className="h-5 w-5 text-keplo-accent mt-0.5" />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-surface-base dark:text-keplo-accent">
                          Conversion Club Member Benefits
                        </p>
                        <p className="text-xs text-keplo-accent dark:text-keplo-accent mt-1">
                          • 100 monthly credits (worth $590+)
                          <br />
                          • Credits refresh every month on your Conversion Club anniversary
                          <br />
                          • Design briefs cost 10 tokens each
                          <br />
                          • Product analyses cost 1 token each
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Purchase Additional Tokens */}
                  <div className="pt-4 border-t border-border">
                    <div className="flex justify-between items-center">
                      <div>
                        <Label className="text-sm font-medium">Need more credits?</Label>
                        <p className="text-xs text-on-surface-variant mt-1">
                          Purchase additional tokens for extra analyses
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        onClick={() => window.location.href = '/buy-tokens'}
                        className="text-keplo-accent border-keplo-accent hover:bg-keplo-accent hover:text-surface-base dark:hover:bg-keplo-accent/20"
                      >
                        Buy Tokens
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle>Usage Information</CardTitle>
                  <CardDescription>
                    Track your credit usage and purchases
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-8 text-on-surface-variant">
                    <TrendingUp className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>Not a Conversion Club member</p>
                    <p className="text-sm mt-1">Join Conversion Club to get 100 monthly credits</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* History Tab */}
          <TabsContent value="history" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <History className="h-5 w-5" />
                  <span>Analysis History</span>
                </CardTitle>
                <CardDescription>
                  Complete history of your analyses, design briefs, and token usage
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isHistoryLoading || isBriefsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full" />
                    <span className="ml-2 text-sm text-on-surface-variant">Loading history...</span>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Summary Stats */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                      <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
                        <div className="flex items-center space-x-2 mb-2">
                          <FileText className="h-4 w-4 text-blue-500" />
                          <Label className="text-sm font-medium text-blue-800 dark:text-blue-200">Total Analyses</Label>
                        </div>
                        <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                          {analysisHistory?.filter(item => item.type === 'analysis').length || 0}
                        </div>
                      </div>

                      <div className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-lg border border-purple-200 dark:border-purple-800">
                        <div className="flex items-center space-x-2 mb-2">
                          <FileText className="h-4 w-4 text-purple-500" />
                          <Label className="text-sm font-medium text-purple-800 dark:text-purple-200">Design Briefs</Label>
                        </div>
                        <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                          {designBriefs?.length || 0}
                        </div>
                      </div>

                      <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg border border-red-200 dark:border-red-800">
                        <div className="flex items-center space-x-2 mb-2">
                          <Trash2 className="h-4 w-4 text-red-500" />
                          <Label className="text-sm font-medium text-red-800 dark:text-red-200">Deleted Items</Label>
                        </div>
                        <div className="text-2xl font-bold text-red-600 dark:text-red-400">
                          {analysisHistory?.filter(item => item.type === 'deleted_analysis').length || 0}
                        </div>
                      </div>
                    </div>

                    {/* Recent Activity List */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label className="text-base font-medium">Recent Activity</Label>
                        <span className="text-sm text-on-surface-variant">
                          Last 30 days
                        </span>
                      </div>
                      
                      <div className="max-h-96 overflow-y-auto space-y-2">
                        {(() => {
                          // Combine and sort all activities by date
                          const allActivities: AnalysisHistoryItem[] = [];
                          
                          // Add analyses
                          if (analysisHistory) {
                            allActivities.push(...analysisHistory.map(item => ({
                              ...item,
                              type: item.type || 'analysis' as const,
                              tokensUsed: 1, // Analyses cost 1 token
                            })));
                          }
                          
                          // Add design briefs
                          if (designBriefs) {
                            allActivities.push(...designBriefs.map(brief => ({
                              id: brief.id,
                              type: 'design_brief' as const,
                              title: brief.title,
                              tokensUsed: 10, // Design briefs cost 10 tokens
                              status: brief.status || 'published', // Design briefs are published by default
                              createdAt: brief.createdAt,
                            })));
                          }
                          
                          // Sort by creation date (newest first)
                          const sortedActivities = allActivities
                            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                            .slice(0, 20); // Show last 20 items
                          
                          if (sortedActivities.length === 0) {
                            return (
                              <div className="text-center py-8 text-on-surface-variant">
                                <History className="h-12 w-12 mx-auto mb-4 opacity-50" />
                                <p>No activity history yet</p>
                                <p className="text-sm mt-1">Start analyzing products to see your history here</p>
                              </div>
                            );
                          }
                          
                          return sortedActivities.map((activity) => (
                            <div key={`${activity.type}-${activity.id}`} className="flex items-center justify-between p-3 bg-secondary rounded-lg border border-border hover:bg-secondary/80 transition-colors">
                              <div className="flex items-center space-x-3">
                                <div className={`p-2 rounded-full ${
                                  activity.type === 'analysis' ? 'bg-blue-100 dark:bg-blue-900/30' :
                                  activity.type === 'design_brief' ? 'bg-purple-100 dark:bg-purple-900/30' :
                                  'bg-red-100 dark:bg-red-900/30'
                                }`}>
                                  {activity.type === 'analysis' && <FileText className="h-4 w-4 text-blue-600 dark:text-blue-400" />}
                                  {activity.type === 'design_brief' && <FileText className="h-4 w-4 text-purple-600 dark:text-purple-400" />}
                                  {activity.type === 'deleted_analysis' && <Trash2 className="h-4 w-4 text-red-600 dark:text-red-400" />}
                                </div>
                                <div className="flex-1">
                                  <p className="font-medium text-white">
                                    {activity.title}
                                    {activity.asin && (
                                      <span className="ml-2 text-sm text-on-surface-variant">
                                        (ASIN: {activity.asin})
                                      </span>
                                    )}
                                  </p>
                                  <div className="flex items-center space-x-4 text-xs text-on-surface-variant mt-1">
                                    <span className="capitalize">
                                      {activity.type.replace('_', ' ')}
                                    </span>
                                    <span>•</span>
                                    <span className={`px-2 py-1 rounded-full text-xs ${
                                      activity.status === 'completed' || activity.status === 'published' ? 
                                      'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' :
                                      activity.status === 'in_progress' || activity.status === 'processing' ?
                                      'bg-keplo-accent text-surface-base dark:bg-keplo-accent/30 dark:text-keplo-accent' :
                                      'bg-surface-low text-on-surface dark:bg-surface-bright dark:text-on-surface'
                                    }`}>
                                      {activity.status?.replace('_', ' ') || 'Unknown'}
                                    </span>
                                    <span>•</span>
                                    <span>
                                      {new Date(activity.createdAt).toLocaleDateString('en-US', {
                                        month: 'short',
                                        day: 'numeric',
                                        year: 'numeric'
                                      })}
                                    </span>
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center space-x-2">
                                <div className="text-right">
                                  <div className="text-sm font-medium text-white">
                                    -{activity.tokensUsed} tokens
                                  </div>
                                  <div className="text-xs text-on-surface-variant">
                                    ${(activity.tokensUsed * 5.90).toFixed(2)} value
                                  </div>
                                </div>
                                <ChevronRight className="h-4 w-4 text-on-surface-variant" />
                              </div>
                            </div>
                          ));
                        })()}
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Notifications Tab */}
          <TabsContent value="notifications" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Mail className="h-5 w-5" />
                  <span>Email Notifications</span>
                </CardTitle>
                <CardDescription>
                  Control which email notifications you receive
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label htmlFor="email-notifications" className="text-base font-medium">
                      Analysis Notifications
                    </Label>
                    <p className="text-sm text-on-surface-variant">
                      Receive emails when your Amazon product analyses are started
                    </p>
                  </div>
                  <Switch
                    id="email-notifications"
                    checked={settings?.emailNotifications ?? true}
                    onCheckedChange={handleNotificationToggle}
                    disabled={notificationMutation.isPending}
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Team Tab - Admin Only (Feature in Testing) */}
          {userData?.isAdmin && (
            <TabsContent value="team" className="space-y-6">
              {/* Team Owner View */}
              {userData?.isTeamOwner && (
                <>
                  {/* Team Overview */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center space-x-2">
                        <Users className="h-5 w-5" />
                        <span>Team Management</span>
                      </CardTitle>
                      <CardDescription>
                        Manage your team members and invitations
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      {/* Team Stats */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
                          <div className="flex items-center space-x-2 mb-2">
                            <Users className="h-4 w-4 text-blue-500" />
                            <Label className="text-sm font-medium text-blue-800 dark:text-blue-200">Active Members</Label>
                          </div>
                          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                            {teamMembers?.filter(m => m.status === 'active').length || 0}
                          </div>
                        </div>

                        <div className="bg-keplo-accent dark:bg-keplo-accent/20 p-4 rounded-lg border border-keplo-accent dark:border-keplo-accent">
                          <div className="flex items-center space-x-2 mb-2">
                            <Clock className="h-4 w-4 text-keplo-accent" />
                            <Label className="text-sm font-medium text-surface-base dark:text-keplo-accent">Pending Invites</Label>
                          </div>
                          <div className="text-2xl font-bold text-keplo-accent dark:text-keplo-accent">
                            {teamMembers?.filter(m => m.status === 'pending').length || 0}
                          </div>
                        </div>

                        <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg border border-green-200 dark:border-green-800">
                          <div className="flex items-center space-x-2 mb-2">
                            <UserPlus className="h-4 w-4 text-green-500" />
                            <Label className="text-sm font-medium text-green-800 dark:text-green-200">Total Invitations</Label>
                          </div>
                          <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                            {teamMembers?.length || 0}
                          </div>
                        </div>
                      </div>

                      {/* Invite New Member */}
                      <div className="border-t pt-6">
                        <Label className="text-base font-medium mb-3 block">Invite New Member</Label>
                        <div className="flex gap-2">
                          <Input
                            type="email"
                            placeholder="Enter email address"
                            value={inviteEmail}
                            onChange={(e) => setInviteEmail(e.target.value)}
                            className="flex-1"
                            disabled={inviteMemberMutation.isPending}
                          />
                          <Button
                            onClick={handleInviteMember}
                            disabled={inviteMemberMutation.isPending || !inviteEmail}
                            className="min-w-[120px]"
                          >
                            {inviteMemberMutation.isPending ? (
                              <div className="flex items-center space-x-2">
                                <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                                <span>Inviting...</span>
                              </div>
                            ) : (
                              <div className="flex items-center space-x-2">
                                <UserPlus className="h-4 w-4" />
                                <span>Send Invite</span>
                              </div>
                            )}
                          </Button>
                        </div>
                      </div>

                      {/* Team Members List */}
                      <div className="border-t pt-6">
                        <Label className="text-base font-medium mb-3 block">Team Members</Label>
                        {isTeamMembersLoading ? (
                          <div className="flex items-center justify-center py-8">
                            <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full" />
                            <span className="ml-2 text-sm text-on-surface-variant">Loading team members...</span>
                          </div>
                        ) : teamMembers && teamMembers.length > 0 ? (
                          <div className="space-y-2">
                            {teamMembers.map((member) => (
                              <div key={member.id} className="flex items-center justify-between p-3 bg-secondary rounded-lg border border-border">
                                <div className="flex items-center space-x-3">
                                  <div className={`p-2 rounded-full ${
                                    member.status === 'active' ? 'bg-green-100 dark:bg-green-900/30' :
                                    member.status === 'pending' ? 'bg-keplo-accent dark:bg-keplo-accent/30' :
                                    'bg-red-100 dark:bg-red-900/30'
                                  }`}>
                                    {member.status === 'active' && <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />}
                                    {member.status === 'pending' && <Clock className="h-4 w-4 text-keplo-accent dark:text-keplo-accent" />}
                                    {member.status === 'removed' && <XCircle className="h-4 w-4 text-red-600 dark:text-red-400" />}
                                  </div>
                                  <div>
                                    <p className="font-medium text-white">{member.invitedEmail}</p>
                                    <div className="flex items-center space-x-4 text-xs text-on-surface-variant mt-1">
                                      <span className={`px-2 py-1 rounded-full text-xs ${
                                        member.status === 'active' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' :
                                        member.status === 'pending' ? 'bg-keplo-accent text-surface-base dark:bg-keplo-accent/30 dark:text-keplo-accent' :
                                        'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                                      }`}>
                                        {member.status}
                                      </span>
                                      <span>•</span>
                                      <span>
                                        Invited: {new Date(member.invitedAt).toLocaleDateString('en-US', {
                                          month: 'short',
                                          day: 'numeric',
                                          year: 'numeric'
                                        })}
                                      </span>
                                      {member.acceptedAt && (
                                        <>
                                          <span>•</span>
                                          <span>
                                            Joined: {new Date(member.acceptedAt).toLocaleDateString('en-US', {
                                              month: 'short',
                                              day: 'numeric',
                                              year: 'numeric'
                                            })}
                                          </span>
                                        </>
                                      )}
                                    </div>
                                  </div>
                                </div>
                                {member.status !== 'removed' && (
                                  <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
                                      >
                                        <UserMinus className="h-4 w-4" />
                                      </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                      <AlertDialogHeader>
                                        <AlertDialogTitle>Remove Team Member</AlertDialogTitle>
                                        <AlertDialogDescription>
                                          Are you sure you want to remove {member.invitedEmail} from your team? 
                                          They will lose access to your account data immediately.
                                        </AlertDialogDescription>
                                      </AlertDialogHeader>
                                      <AlertDialogFooter>
                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                        <AlertDialogAction
                                          onClick={() => removeMemberMutation.mutate(member.id)}
                                          className="bg-red-600 hover:bg-red-700"
                                        >
                                          Remove Member
                                        </AlertDialogAction>
                                      </AlertDialogFooter>
                                    </AlertDialogContent>
                                  </AlertDialog>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center py-8 text-on-surface-variant">
                            <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                            <p>No team members yet</p>
                            <p className="text-sm mt-1">Invite your first team member using the form above</p>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </>
              )}

              {/* Default View for Non-Team Members */}
              {!userData?.isTeamOwner && !userData?.isTeamMember && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Users className="h-5 w-5" />
                      <span>Team Management</span>
                    </CardTitle>
                    <CardDescription>
                      Invite team members to share access to your account
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="bg-secondary p-6 rounded-lg border border-border">
                      <Users className="h-12 w-12 text-on-surface-variant mx-auto mb-4" />
                      <div className="text-center">
                        <p className="text-lg font-medium text-white mb-2">
                          Start Your Team
                        </p>
                        <p className="text-sm text-on-surface-variant mb-4">
                          Invite team members to give them full access to your analyses, design briefs, and tokens.
                        </p>
                      </div>
                    </div>
                    
                    {/* Invite Form */}
                    <div className="border-t pt-6">
                      <Label className="text-base font-medium mb-3 block">Invite Your First Team Member</Label>
                      <div className="flex gap-2">
                        <Input
                          type="email"
                          placeholder="Enter email address"
                          value={inviteEmail}
                          onChange={(e) => setInviteEmail(e.target.value)}
                          className="flex-1"
                          disabled={inviteMemberMutation.isPending}
                        />
                        <Button
                          onClick={handleInviteMember}
                          disabled={inviteMemberMutation.isPending || !inviteEmail}
                          className="min-w-[120px]"
                        >
                          {inviteMemberMutation.isPending ? (
                            <div className="flex items-center space-x-2">
                              <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                              <span>Inviting...</span>
                            </div>
                          ) : (
                            <div className="flex items-center space-x-2">
                              <UserPlus className="h-4 w-4" />
                              <span>Send Invite</span>
                            </div>
                          )}
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Team Member View */}
              {userData?.isTeamMember && !userData?.isTeamOwner && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Users className="h-5 w-5" />
                      <span>Team Membership</span>
                    </CardTitle>
                    <CardDescription>
                      You are part of a team
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {/* Team Owner Info */}
                      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                        <div className="flex items-start space-x-3">
                          <User className="h-5 w-5 text-blue-500 mt-0.5" />
                          <div className="flex-1">
                            <p className="text-sm font-medium text-blue-800 dark:text-blue-200">
                              Team Owner
                            </p>
                            <p className="text-lg font-semibold text-blue-900 dark:text-blue-100 mt-1">
                              {userData?.teamOwnerEmail || 'Unknown'}
                            </p>
                            <p className="text-sm text-blue-700 dark:text-blue-300 mt-2">
                              You have access to this account's analyses and credits.
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Leave Team Option */}
                      <div className="border-t pt-4">
                        <Label className="text-base font-medium mb-3 block">Leave Team</Label>
                        <p className="text-sm text-on-surface-variant mb-4">
                          If you leave the team, you will lose access to the team owner's data and analyses.
                        </p>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="outline"
                              className="text-red-600 border-red-300 hover:bg-red-50 dark:hover:bg-red-900/20"
                            >
                              <LogOut className="h-4 w-4 mr-2" />
                              Leave Team
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Leave Team</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to leave this team? You will lose access to all team data and analyses immediately.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                className="bg-red-600 hover:bg-red-700"
                              >
                                Leave Team
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          )}
        </Tabs>

        {/* Footer Note */}
        <div className="text-center text-sm text-on-surface-variant mt-8">
          Account authentication is managed by Replit Auth.
        </div>
      </div>
    </div>
  );
}