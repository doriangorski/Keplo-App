import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Users, UserPlus, UserMinus, Clock, CheckCircle, XCircle, LogOut, User, FileText, Coins, Search, ArrowLeft } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { Navigation } from '@/components/layout/navigation';
import { Link } from 'wouter';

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
}

interface SearchUser {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
}

export default function TeamManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [inviteEmail, setInviteEmail] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const { data: userData, isLoading: isUserDataLoading } = useQuery<UserDataResponse>({
    queryKey: ['/api/auth/user'],
  });

  const { data: teamStatus, isLoading: isTeamStatusLoading } = useQuery<TeamStatus>({
    queryKey: ['/api/team/status'],
    enabled: !!userData,
    retry: false,
  });

  const { data: teamMembers, isLoading: isTeamMembersLoading } = useQuery<TeamMember[]>({
    queryKey: ['/api/team/members'],
    enabled: !!userData?.isTeamOwner || (!userData?.isTeamMember && !!userData),
    staleTime: 1000 * 60 * 2,
  });

  const { data: searchResults, isLoading: isSearching } = useQuery<{ users: SearchUser[] }>({
    queryKey: ['/api/team/search-users', searchQuery],
    queryFn: async () => {
      const response = await fetch(`/api/team/search-users?email=${encodeURIComponent(searchQuery)}`, {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to search users');
      return response.json();
    },
    enabled: searchQuery.length >= 3,
    staleTime: 1000 * 30,
  });

  const inviteMemberMutation = useMutation({
    mutationFn: (email: string) =>
      apiRequest('POST', '/api/team/invite', { email }),
    onSuccess: () => {
      setInviteEmail('');
      queryClient.invalidateQueries({ queryKey: ['/api/team/members'] });
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error?.message || "Failed to send invitation.",
        variant: "destructive",
      });
    },
  });

  const removeMemberMutation = useMutation({
    mutationFn: (memberId: number) =>
      apiRequest('DELETE', `/api/team/members/${memberId}`),
    onSuccess: () => {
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

  const leaveTeamMutation = useMutation({
    mutationFn: () =>
      apiRequest('POST', '/api/team/leave'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/team/status'] });
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to leave team.",
        variant: "destructive",
      });
    },
  });

  const handleInviteMember = () => {
    if (!inviteEmail) {
      toast({
        title: "Error",
        description: "Please enter an email address.",
        variant: "destructive",
      });
      return;
    }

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

  const isLoading = isUserDataLoading || isTeamStatusLoading;
  const isTeamOwner = userData?.isTeamOwner || (teamMembers && teamMembers.length > 0);
  const isTeamMember = userData?.isTeamMember && !userData?.isTeamOwner;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <Navigation />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse">
            <div className="h-8 bg-muted rounded mb-4 w-1/3"></div>
            <div className="space-y-4">
              <div className="h-64 bg-muted rounded"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navigation />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <Users className="h-8 w-8 text-keplo-accent" />
            <div>
              <h1 className="text-3xl font-bold text-white">Team Management</h1>
              <p className="text-on-surface-variant">Manage your team members and access</p>
            </div>
          </div>
          
          <Link href="/">
            <Button variant="ghost" size="sm" className="text-on-surface-variant hover:text-white">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>
        </div>

        {isTeamOwner && (
          <div className="space-y-6">
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2 text-white">
                  <Users className="h-5 w-5" />
                  <span>Team Overview</span>
                </CardTitle>
                <CardDescription className="text-on-surface-variant">
                  Manage your team members and invitations
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-blue-900/20 p-4 rounded-lg border border-blue-800">
                    <div className="flex items-center space-x-2 mb-2">
                      <Users className="h-4 w-4 text-blue-400" />
                      <Label className="text-sm font-medium text-blue-200">Active Members</Label>
                    </div>
                    <div className="text-2xl font-bold text-blue-400">
                      {teamMembers?.filter(m => m.status === 'active').length || 0}
                    </div>
                  </div>

                  <div className="bg-keplo-accent/20 p-4 rounded-lg border border-keplo-accent">
                    <div className="flex items-center space-x-2 mb-2">
                      <Clock className="h-4 w-4 text-keplo-accent" />
                      <Label className="text-sm font-medium text-keplo-accent">Pending Invites</Label>
                    </div>
                    <div className="text-2xl font-bold text-keplo-accent">
                      {teamMembers?.filter(m => m.status === 'pending').length || 0}
                    </div>
                  </div>

                  <div className="bg-green-900/20 p-4 rounded-lg border border-green-800">
                    <div className="flex items-center space-x-2 mb-2">
                      <UserPlus className="h-4 w-4 text-green-400" />
                      <Label className="text-sm font-medium text-green-200">Total Invitations</Label>
                    </div>
                    <div className="text-2xl font-bold text-green-400">
                      {teamMembers?.length || 0}
                    </div>
                  </div>
                </div>

                <div className="border-t border-border pt-6">
                  <Label className="text-base font-medium mb-3 block text-white">Invite New Member</Label>
                  <div className="flex gap-2">
                    <Input
                      type="email"
                      placeholder="Enter email address"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      className="flex-1 bg-background border-border text-white placeholder:text-muted-foreground"
                      disabled={inviteMemberMutation.isPending}
                    />
                    <Button
                      onClick={handleInviteMember}
                      disabled={inviteMemberMutation.isPending || !inviteEmail}
                      variant="accent"
                      className="min-w-[120px]"
                    >
                      {inviteMemberMutation.isPending ? (
                        <div className="flex items-center space-x-2">
                          <div className="animate-spin w-4 h-4 border-2 border-black border-t-transparent rounded-full" />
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

                <div className="border-t border-border pt-6">
                  <Label className="text-base font-medium mb-3 block text-white">Team Members</Label>
                  {isTeamMembersLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <div className="animate-spin w-6 h-6 border-2 border-keplo-accent border-t-transparent rounded-full" />
                      <span className="ml-2 text-sm text-on-surface-variant">Loading team members...</span>
                    </div>
                  ) : teamMembers && teamMembers.length > 0 ? (
                    <div className="space-y-2">
                      {teamMembers.map((member) => (
                        <div key={member.id} className="flex items-center justify-between p-3 bg-background rounded-lg border border-border">
                          <div className="flex items-center space-x-3">
                            <div className={`p-2 rounded-full ${
                              member.status === 'active' ? 'bg-green-900/30' :
                              member.status === 'pending' ? 'bg-keplo-accent/30' :
                              'bg-red-900/30'
                            }`}>
                              {member.status === 'active' && <CheckCircle className="h-4 w-4 text-green-400" />}
                              {member.status === 'pending' && <Clock className="h-4 w-4 text-keplo-accent" />}
                              {member.status === 'removed' && <XCircle className="h-4 w-4 text-red-400" />}
                            </div>
                            <div>
                              <p className="font-medium text-white">{member.invitedEmail}</p>
                              <div className="flex items-center space-x-4 text-xs text-on-surface-variant mt-1">
                                <span className={`px-2 py-1 rounded-full text-xs ${
                                  member.status === 'active' ? 'bg-green-900/30 text-green-400' :
                                  member.status === 'pending' ? 'bg-keplo-accent/30 text-keplo-accent' :
                                  'bg-red-900/30 text-red-400'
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
                                  className="text-red-400 hover:text-red-300 hover:bg-red-900/20"
                                >
                                  <UserMinus className="h-4 w-4" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent className="bg-card border-border">
                                <AlertDialogHeader>
                                  <AlertDialogTitle className="text-white">Remove Team Member</AlertDialogTitle>
                                  <AlertDialogDescription className="text-on-surface-variant">
                                    Are you sure you want to remove {member.invitedEmail} from your team? 
                                    They will lose access to your account data immediately.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel className="bg-surface-bright text-white border-border hover:bg-surface-high">Cancel</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => removeMemberMutation.mutate(member.id)}
                                    className="bg-red-600 hover:bg-red-700 text-white"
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

            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2 text-white">
                  <Search className="h-5 w-5" />
                  <span>Search Keplo Users</span>
                </CardTitle>
                <CardDescription className="text-on-surface-variant">
                  Find and invite existing Keplo users to your team
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex gap-2">
                  <Input
                    type="text"
                    placeholder="Search by email (min 3 characters)..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="flex-1 bg-background border-border text-white placeholder:text-muted-foreground"
                  />
                  {isSearching && (
                    <div className="flex items-center px-3">
                      <div className="animate-spin h-4 w-4 border-2 border-keplo-accent border-t-transparent rounded-full"></div>
                    </div>
                  )}
                </div>
                
                {searchQuery.length > 0 && searchQuery.length < 3 && (
                  <p className="text-xs text-muted-foreground mt-2">Type at least 3 characters to search</p>
                )}
                
                {searchResults?.users && searchResults.users.length > 0 && (
                  <div className="mt-4 space-y-2">
                    <p className="text-sm text-on-surface-variant">Found {searchResults.users.length} user(s):</p>
                    {searchResults.users.map((user) => {
                      const isAlreadyMember = teamMembers?.some(m => m.invitedEmail === user.email && m.status !== 'removed');
                      return (
                        <div key={user.id} className="flex items-center justify-between p-3 bg-background rounded-lg border border-border">
                          <div>
                            <p className="text-white font-medium">
                              {user.firstName || user.lastName ? `${user.firstName} ${user.lastName}`.trim() : 'User'}
                            </p>
                            <p className="text-sm text-on-surface-variant">{user.email}</p>
                          </div>
                          {isAlreadyMember ? (
                            <span className="text-xs text-muted-foreground px-3 py-1 bg-surface-low rounded">Already invited</span>
                          ) : (
                            <Button
                              size="sm"
                              onClick={() => {
                                inviteMemberMutation.mutate(user.email);
                                setSearchQuery('');
                              }}
                              disabled={inviteMemberMutation.isPending}
                              variant="accent"
                            >
                              <UserPlus className="h-4 w-4 mr-1" />
                              Invite
                            </Button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
                
                {searchQuery.length >= 3 && !isSearching && searchResults?.users?.length === 0 && (
                  <p className="text-sm text-on-surface-variant mt-4">No users found matching "{searchQuery}"</p>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {isTeamMember && (
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2 text-white">
                <Users className="h-5 w-5" />
                <span>Team Membership</span>
              </CardTitle>
              <CardDescription className="text-on-surface-variant">
                You are part of a team
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="bg-blue-900/20 border border-blue-800 rounded-lg p-4">
                  <div className="flex items-start space-x-3">
                    <User className="h-5 w-5 text-blue-400 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-blue-200">
                        Team Owner
                      </p>
                      <p className="text-lg font-semibold text-blue-100 mt-1">
                        {teamStatus?.teamOwner ? 
                          `${teamStatus.teamOwner.firstName} ${teamStatus.teamOwner.lastName}`.trim() || teamStatus.teamOwner.email : 
                          userData?.teamOwnerEmail || 'Unknown'}
                      </p>
                      {teamStatus?.teamOwner?.email && (
                        <p className="text-sm text-blue-300 mt-1">
                          {teamStatus.teamOwner.email}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="bg-background border border-border rounded-lg p-4">
                  <h3 className="text-base font-medium text-white mb-4 flex items-center">
                    <CheckCircle className="h-4 w-4 text-green-400 mr-2" />
                    You have access to:
                  </h3>
                  <div className="space-y-3">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-keplo-accent/20 rounded-lg">
                        <Coins className="h-4 w-4 text-keplo-accent" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-white">Team Credits</p>
                        <p className="text-xs text-on-surface-variant">Use the team owner's credits for analyses</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-purple-900/20 rounded-lg">
                        <FileText className="h-4 w-4 text-purple-400" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-white">Analyses & Reports</p>
                        <p className="text-xs text-on-surface-variant">View and create product analyses</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-blue-900/20 rounded-lg">
                        <Users className="h-4 w-4 text-blue-400" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-white">Design Briefs</p>
                        <p className="text-xs text-on-surface-variant">Access team design briefs and projects</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="border-t border-border pt-6">
                  <Label className="text-base font-medium mb-3 block text-white">Leave Team</Label>
                  <p className="text-sm text-on-surface-variant mb-4">
                    If you leave the team, you will lose access to the team owner's data and analyses.
                  </p>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="outline"
                        className="text-red-400 border-red-800 hover:bg-red-900/20"
                      >
                        <LogOut className="h-4 w-4 mr-2" />
                        Leave Team
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent className="bg-card border-border">
                      <AlertDialogHeader>
                        <AlertDialogTitle className="text-white">Leave Team</AlertDialogTitle>
                        <AlertDialogDescription className="text-on-surface-variant">
                          Are you sure you want to leave this team? You will lose access to all team data and analyses immediately.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel className="bg-surface-bright text-white border-border hover:bg-surface-high">Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => leaveTeamMutation.mutate()}
                          className="bg-red-600 hover:bg-red-700 text-white"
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

        {!isTeamOwner && !isTeamMember && (
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2 text-white">
                <Users className="h-5 w-5" />
                <span>Team Management</span>
              </CardTitle>
              <CardDescription className="text-on-surface-variant">
                Invite team members to share access to your account
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="bg-background p-6 rounded-lg border border-border">
                <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <div className="text-center">
                  <p className="text-lg font-medium text-white mb-2">
                    Start Your Team
                  </p>
                  <p className="text-sm text-on-surface-variant mb-4">
                    Invite team members to give them full access to your analyses, design briefs, and tokens.
                  </p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6 text-left">
                    <div className="p-4 bg-card rounded-lg border border-border">
                      <div className="flex items-center space-x-2 mb-2">
                        <Coins className="h-4 w-4 text-keplo-accent" />
                        <span className="text-sm font-medium text-white">Shared Credits</span>
                      </div>
                      <p className="text-xs text-on-surface-variant">Team members use your credit balance for analyses</p>
                    </div>
                    <div className="p-4 bg-card rounded-lg border border-border">
                      <div className="flex items-center space-x-2 mb-2">
                        <FileText className="h-4 w-4 text-purple-400" />
                        <span className="text-sm font-medium text-white">Shared Access</span>
                      </div>
                      <p className="text-xs text-on-surface-variant">Everyone sees the same analyses and briefs</p>
                    </div>
                    <div className="p-4 bg-card rounded-lg border border-border">
                      <div className="flex items-center space-x-2 mb-2">
                        <Users className="h-4 w-4 text-blue-400" />
                        <span className="text-sm font-medium text-white">Easy Management</span>
                      </div>
                      <p className="text-xs text-on-surface-variant">Add or remove team members anytime</p>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="border-t border-border pt-6">
                <Label className="text-base font-medium mb-3 block text-white">Invite Your First Team Member</Label>
                <div className="flex gap-2">
                  <Input
                    type="email"
                    placeholder="Enter email address"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    className="flex-1 bg-background border-border text-white placeholder:text-muted-foreground"
                    disabled={inviteMemberMutation.isPending}
                  />
                  <Button
                    onClick={handleInviteMember}
                    disabled={inviteMemberMutation.isPending || !inviteEmail}
                    variant="accent"
                    className="min-w-[120px]"
                  >
                    {inviteMemberMutation.isPending ? (
                      <div className="flex items-center space-x-2">
                        <div className="animate-spin w-4 h-4 border-2 border-black border-t-transparent rounded-full" />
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
      </div>
    </div>
  );
}
