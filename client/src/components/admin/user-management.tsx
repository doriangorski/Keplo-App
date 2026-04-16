import { useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Search, Filter, MoreHorizontal, User, CreditCard, Shield, Plus, Crown, Trash2, History, FileText, Palette, UserCheck, UserX } from "lucide-react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface UserManagementProps {
  users: any[];
}

interface AnalysisHistoryItem {
  id: number;
  type: 'analysis' | 'design_brief' | 'deleted_analysis';
  activityType: string;
  title: string;
  asin?: string;
  tokensUsed: number;
  status: string;
  createdAt: string;
  isDeleted?: boolean;
  metadata?: any;
}

interface DesignBrief {
  id: number;
  title: string;
  status: string;
  createdAt: string;
  tokensUsed: number;
}

function UserActivityHistoryView({ userId, userEmail }: { userId: string; userEmail: string }) {
  // Use the comprehensive activity history endpoint that includes deletions
  const { data: allActivities, isLoading } = useQuery<AnalysisHistoryItem[]>({
    queryKey: [`/api/admin/user-activity-history/${userId}`],
    enabled: !!userId,
    staleTime: 1000 * 60 * 5, // Cache for 5 minutes
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full" />
        <span className="ml-2 text-sm text-muted-foreground dark:text-on-surface-variant">Loading activity history...</span>
      </div>
    );
  }

  // Calculate statistics from comprehensive activity data
  const stats = allActivities ? {
    analyses: allActivities.filter(a => a.type === 'analysis' && !a.isDeleted).length,
    briefs: allActivities.filter(a => a.type === 'design_brief' && !a.isDeleted).length,
    deletedAnalyses: allActivities.filter(a => a.type === 'analysis' && a.isDeleted).length,
    deletedBriefs: allActivities.filter(a => a.type === 'design_brief' && a.isDeleted).length,
    totalTokensUsed: allActivities.reduce((sum, activity) => sum + Math.abs(activity.tokensUsed), 0)
  } : { analyses: 0, briefs: 0, deletedAnalyses: 0, deletedBriefs: 0, totalTokensUsed: 0 };

  const totalValueSpent = stats.totalTokensUsed * 5.90;

  return (
    <div className="space-y-6">
      {/* User Info & Summary */}
      <div className="bg-surface-lowest dark:bg-surface-low p-4 rounded-lg">
        <h3 className="font-semibold text-lg mb-2">{userEmail}</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <span className="text-muted-foreground dark:text-on-surface-variant">Analyses Created:</span>
            <div className="font-semibold text-blue-600">{stats.analyses}</div>
          </div>
          <div>
            <span className="text-muted-foreground dark:text-on-surface-variant">Design Briefs:</span>
            <div className="font-semibold text-purple-600">{stats.briefs}</div>
          </div>
          <div>
            <span className="text-muted-foreground dark:text-on-surface-variant">Items Deleted:</span>
            <div className="font-semibold text-red-600">{stats.deletedAnalyses + stats.deletedBriefs}</div>
          </div>
          <div>
            <span className="text-muted-foreground dark:text-on-surface-variant">Tokens Used:</span>
            <div className="font-semibold text-orange-600">{stats.totalTokensUsed}</div>
          </div>
          <div>
            <span className="text-muted-foreground dark:text-on-surface-variant">Value Spent:</span>
            <div className="font-semibold text-green-600">${totalValueSpent.toFixed(2)}</div>
          </div>
        </div>
      </div>

      {/* Activity List */}
      <div className="space-y-3">
        <h4 className="font-medium text-base">Complete Activity History ({allActivities?.length || 0} items)</h4>
        
        {!allActivities || allActivities.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground dark:text-on-surface-variant">
            <History className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No activity history found</p>
          </div>
        ) : (
          <div className="max-h-96 overflow-y-auto space-y-2">
            {allActivities.map((activity) => (
              <div key={`${activity.type}-${activity.id}-${activity.createdAt}`} 
                   className={`flex items-center justify-between p-3 rounded-lg border ${
                     activity.isDeleted 
                       ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800' 
                       : 'bg-surface-low dark:bg-surface-base border-surface-high dark:border-surface-bright'
                   }`}>
                <div className="flex items-center space-x-3">
                  <div className={`p-2 rounded-full ${
                    activity.isDeleted ? 'bg-red-100 dark:bg-red-900/30' :
                    activity.type === 'analysis' ? 'bg-blue-100 dark:bg-blue-900/30' :
                    activity.type === 'design_brief' ? 'bg-purple-100 dark:bg-purple-900/30' :
                    'bg-surface-low dark:bg-surface-bright'
                  }`}>
                    {activity.isDeleted && <Trash2 className="h-4 w-4 text-red-600 dark:text-red-400" />}
                    {!activity.isDeleted && activity.type === 'analysis' && <FileText className="h-4 w-4 text-blue-600 dark:text-blue-400" />}
                    {!activity.isDeleted && activity.type === 'design_brief' && <Palette className="h-4 w-4 text-purple-600 dark:text-purple-400" />}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-on-surface dark:text-white">
                      {activity.title}
                      {activity.asin && (
                        <span className="ml-2 text-sm text-muted-foreground dark:text-on-surface-variant">
                          (ASIN: {activity.asin})
                        </span>
                      )}
                    </p>
                    <div className="flex items-center space-x-4 text-xs text-muted-foreground dark:text-on-surface-variant mt-1">
                      <span className="capitalize">
                        {activity.isDeleted 
                          ? `${activity.type.replace('_', ' ')} deleted` 
                          : `${activity.type.replace('_', ' ')} created`
                        }
                      </span>
                      <span>•</span>
                      {!activity.isDeleted && activity.status && (
                        <>
                          <span className={`px-2 py-1 rounded-full text-xs ${
                            activity.status === 'completed' || activity.status === 'published' ? 
                            'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' :
                            activity.status === 'in_progress' || activity.status === 'processing' ?
                            'bg-keplo-accent text-surface-base dark:bg-keplo-accent/30 dark:text-keplo-accent' :
                            'bg-surface-low text-on-surface dark:bg-surface-bright dark:text-on-surface'
                          }`}>
                            {activity.status.replace('_', ' ')}
                          </span>
                          <span>•</span>
                        </>
                      )}
                      <span>
                        {new Date(activity.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                      {activity.isDeleted && (
                        <>
                          <span>•</span>
                          <span className="text-red-600 dark:text-red-400 font-medium">DELETED</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className={`text-sm font-medium ${
                    activity.tokensUsed < 0 
                      ? 'text-green-600 dark:text-green-400' 
                      : 'text-on-surface dark:text-white'
                  }`}>
                    {activity.tokensUsed < 0 ? '+' : '-'}{Math.abs(activity.tokensUsed)} tokens
                  </div>
                  <div className="text-xs text-muted-foreground dark:text-on-surface-variant">
                    ${(Math.abs(activity.tokensUsed) * 5.90).toFixed(2)} value
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function UserManagement({ users }: UserManagementProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [activeFilter, setActiveFilter] = useState("all");
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [tokenAmount, setTokenAmount] = useState("");
  const [isAddTokensOpen, setIsAddTokensOpen] = useState(false);
  const [isRemoveTokensOpen, setIsRemoveTokensOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<any>(null);
  const [isActivityHistoryOpen, setIsActivityHistoryOpen] = useState(false);
  const [selectedUserForHistory, setSelectedUserForHistory] = useState<any>(null);
  const [showBulkDeactivateDialog, setShowBulkDeactivateDialog] = useState(false);
  const [showBulkActivateDialog, setShowBulkActivateDialog] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const filteredUsers = users.filter(user => {
    const matchesSearch = 
      user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      `${user.firstName} ${user.lastName}`.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesFilter = 
      filterType === "all" ||
      (filterType === "ai-club" && user.isAiClubMember) ||
      (filterType === "regular" && !user.isAiClubMember) ||
      (filterType === "verified" && user.aiClubVerified) ||
      (filterType === "pending" && user.isAiClubMember && !user.aiClubVerified);

    const matchesActiveFilter = 
      activeFilter === "all" ||
      (activeFilter === "active" && user.isActive !== false) ||
      (activeFilter === "inactive" && user.isActive === false);

    return matchesSearch && matchesFilter && matchesActiveFilter;
  });

  const getUserStats = () => {
    return {
      total: users.length,
      aiClub: users.filter(u => u.isAiClubMember).length,
      verified: users.filter(u => u.aiClubVerified).length,
      pending: users.filter(u => u.isAiClubMember && !u.aiClubVerified).length,
      active: users.filter(u => u.isActive !== false).length,
      inactive: users.filter(u => u.isActive === false).length,
    };
  };

  const stats = getUserStats();

  // Mutations for user actions
  const addTokensMutation = useMutation({
    mutationFn: async ({ userId, tokens }: { userId: string; tokens: number }) => {
      return apiRequest("POST", `/api/admin/users/${userId}/tokens`, { tokens });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      // Removed toast notification as requested by user
      // toast({ title: "Success", description: "Tokens added successfully" });
      setIsAddTokensOpen(false);
      setTokenAmount("");
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to add tokens", variant: "destructive" });
    },
  });

  const removeTokensMutation = useMutation({
    mutationFn: async ({ userId, tokens }: { userId: string; tokens: number }) => {
      return apiRequest("POST", `/api/admin/users/${userId}/remove-tokens`, { tokens });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      // Removed toast notification as requested by user
      // toast({ title: "Success", description: "Tokens removed successfully" });
      setIsRemoveTokensOpen(false);
      setTokenAmount("");
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to remove tokens", variant: "destructive" });
    },
  });

  const upgradeToAiClubMutation = useMutation({
    mutationFn: async ({ userId }: { userId: string }) => {
      return apiRequest("POST", `/api/admin/users/${userId}/upgrade-ai-club`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      // Removed toast notification as requested by user
      // toast({ 
      //   title: "Success", 
      //   description: "User upgraded to Conversion Club with 100 monthly credits" 
      // });
    },
    onError: (error: any) => {
      toast({ 
        title: "Error", 
        description: error.message || "Failed to upgrade user", 
        variant: "destructive" 
      });
    },
  });

  const downgradeFromAiClubMutation = useMutation({
    mutationFn: async ({ userId }: { userId: string }) => {
      return apiRequest("POST", `/api/admin/ai-club/remove-member`, { userId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      // Removed toast notification as requested by user
      // toast({ 
      //   title: "Success", 
      //   description: "User downgraded from Conversion Club to regular user" 
      // });
    },
    onError: (error: any) => {
      toast({ 
        title: "Error", 
        description: error.message || "Failed to downgrade user", 
        variant: "destructive" 
      });
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: async ({ userId }: { userId: string }) => {
      const res = await apiRequest("POST", "/api/admin/delete-user", { userId });
      return res.json();
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      // Removed toast notification as requested by user
      // toast({ 
      //   title: "Success", 
      //   description: `User ${data.deletedEmail} deleted successfully` 
      // });
      setIsDeleteDialogOpen(false);
      setUserToDelete(null);
    },
    onError: (error: any) => {
      toast({ 
        title: "Error", 
        description: error.message || "Failed to delete user", 
        variant: "destructive" 
      });
    },
  });

  const bulkDeactivateMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/admin/bulk-deactivate-low-token-users", { maxTokens: 15 });
      return res.json();
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({ 
        title: "Success", 
        description: data.message || `Deactivated ${data.deactivatedCount} users` 
      });
      setShowBulkDeactivateDialog(false);
    },
    onError: (error: any) => {
      toast({ 
        title: "Error", 
        description: error.message || "Failed to bulk deactivate users", 
        variant: "destructive" 
      });
    },
  });

  const bulkActivateMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/admin/bulk-activate-zero-credit-users", {});
      return res.json();
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({ 
        title: "Success", 
        description: data.message || `Activated ${data.activatedCount} users` 
      });
      setShowBulkActivateDialog(false);
    },
    onError: (error: any) => {
      toast({ 
        title: "Error", 
        description: error.message || "Failed to bulk activate users", 
        variant: "destructive" 
      });
    },
  });

  const toggleAdminStatusMutation = useMutation({
    mutationFn: async ({ userId, isAdmin }: { userId: string; isAdmin: boolean }) => {
      const res = await apiRequest("POST", "/api/admin/toggle-admin-status", { userId, isAdmin });
      return res.json();
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
    },
    onError: (error: any) => {
      toast({ 
        title: "Error", 
        description: error.message || "Failed to update admin status", 
        variant: "destructive" 
      });
    },
  });

  const toggleActiveStatusMutation = useMutation({
    mutationFn: async ({ userId, isActive }: { userId: string; isActive: boolean }) => {
      const res = await apiRequest("POST", "/api/admin/toggle-active-status", { userId, isActive });
      return res.json();
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
    },
    onError: (error: any) => {
      toast({ 
        title: "Error", 
        description: error.message || "Failed to update active status", 
        variant: "destructive" 
      });
    },
  });

  const handleAddTokens = () => {
    const tokens = parseInt(tokenAmount);
    if (tokens > 0 && selectedUser) {
      addTokensMutation.mutate({ userId: selectedUser.id, tokens });
    }
  };

  const handleRemoveTokens = () => {
    const tokens = parseInt(tokenAmount);
    if (tokens > 0 && selectedUser) {
      removeTokensMutation.mutate({ userId: selectedUser.id, tokens });
    }
  };

  const handleDeleteUser = () => {
    if (userToDelete) {
      deleteUserMutation.mutate({ userId: userToDelete.id });
    }
  };

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <User className="w-4 h-4 text-blue-500" />
              <div>
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-sm text-muted-foreground">Total Users</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Shield className="w-4 h-4 text-purple-500" />
              <div>
                <p className="text-2xl font-bold">{stats.aiClub}</p>
                <p className="text-sm text-muted-foreground">Conversion Club Members</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <CreditCard className="w-4 h-4 text-green-500" />
              <div>
                <p className="text-2xl font-bold">{stats.verified}</p>
                <p className="text-sm text-muted-foreground">Verified</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Filter className="w-4 h-4 text-orange-500" />
              <div>
                <p className="text-2xl font-bold">{stats.pending}</p>
                <p className="text-sm text-muted-foreground">Pending Verification</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <UserCheck className="w-4 h-4 text-green-500" />
              <div>
                <p className="text-2xl font-bold">{stats.active}</p>
                <p className="text-sm text-muted-foreground">Active Users</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <UserX className="w-4 h-4 text-red-500" />
              <div>
                <p className="text-2xl font-bold">{stats.inactive}</p>
                <p className="text-sm text-muted-foreground">Inactive Users</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>User Management</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 mb-6">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-on-surface-variant w-4 h-4" />
              <Input
                placeholder="Search users..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="grid grid-cols-2 md:flex md:flex-row gap-3 md:gap-4">
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="w-full md:w-[180px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Users</SelectItem>
                  <SelectItem value="ai-club">Conversion Club Members</SelectItem>
                  <SelectItem value="regular">Regular Users</SelectItem>
                  <SelectItem value="verified">Verified</SelectItem>
                  <SelectItem value="pending">Pending Verification</SelectItem>
                </SelectContent>
              </Select>
              <Select value={activeFilter} onValueChange={setActiveFilter}>
                <SelectTrigger className="w-full md:w-[140px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active Only</SelectItem>
                  <SelectItem value="inactive">Inactive Only</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <Button 
                variant="destructive" 
                size="sm"
                onClick={() => setShowBulkDeactivateDialog(true)}
                disabled={bulkDeactivateMutation.isPending}
                data-testid="btn-bulk-deactivate"
                className="w-full sm:w-auto text-xs md:text-sm"
              >
                <UserX className="h-4 w-4 mr-2" />
                {bulkDeactivateMutation.isPending ? "Deactivating..." : "Deactivate Low Token Users"}
              </Button>
              <Button 
                variant="default" 
                size="sm"
                onClick={() => setShowBulkActivateDialog(true)}
                disabled={bulkActivateMutation.isPending}
                className="bg-green-600 hover:bg-green-700 w-full sm:w-auto text-xs md:text-sm"
              >
                <UserCheck className="h-4 w-4 mr-2" />
                {bulkActivateMutation.isPending ? "Activating..." : "Activate 0 Credit Users"}
              </Button>
            </div>
          </div>

          {/* Mobile: User Cards */}
          <div className="md:hidden space-y-3">
            {filteredUsers.length === 0 ? (
              <div className="flex flex-col items-center py-8">
                <User className="w-12 h-12 text-on-surface-variant mb-4" />
                <h3 className="text-lg font-medium text-on-surface mb-2">No users found</h3>
                <p className="text-muted-foreground text-sm">Try adjusting your search or filter criteria.</p>
              </div>
            ) : (
              filteredUsers.map((user: any) => (
                <div key={user.id} className="rounded-lg border p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2 min-w-0">
                      <Avatar className="h-8 w-8 flex-shrink-0">
                        <AvatarImage 
                          src={user.profileImageUrl} 
                          alt={`${user.firstName} ${user.lastName}`} 
                        />
                        <AvatarFallback>
                          {user.firstName?.[0]}{user.lastName?.[0]}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="font-medium text-sm truncate">{user.firstName} {user.lastName}</p>
                        <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                      </div>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm">
                          <MoreHorizontal className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => { setSelectedUser(user); setIsAddTokensOpen(true); }}>
                          <Plus className="w-4 h-4 mr-2" /> Add Tokens
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => { setSelectedUserForHistory(user); setIsActivityHistoryOpen(true); }} className="text-purple-600 hover:text-purple-700 hover:bg-purple-50">
                          <History className="w-4 h-4 mr-2" /> View Activity History
                        </DropdownMenuItem>
                        {user.tokens > 0 && (
                          <DropdownMenuItem onClick={() => { setSelectedUser(user); setIsRemoveTokensOpen(true); }} className="text-orange-600 hover:text-orange-700 hover:bg-orange-50">
                            <CreditCard className="w-4 h-4 mr-2" /> Remove Tokens
                          </DropdownMenuItem>
                        )}
                        {!user.isAiClubMember ? (
                          <DropdownMenuItem onClick={() => upgradeToAiClubMutation.mutate({ userId: user.id })} disabled={upgradeToAiClubMutation.isPending}>
                            <Crown className="w-4 h-4 mr-2" /> {upgradeToAiClubMutation.isPending ? "Upgrading..." : "Upgrade to Conversion Club"}
                          </DropdownMenuItem>
                        ) : (
                          <DropdownMenuItem onClick={() => { if (confirm(`Downgrade ${user.email} from Conversion Club?`)) downgradeFromAiClubMutation.mutate({ userId: user.id }); }} disabled={downgradeFromAiClubMutation.isPending} className="text-orange-600 hover:text-orange-700 hover:bg-orange-50">
                            <Crown className="w-4 h-4 mr-2" /> {downgradeFromAiClubMutation.isPending ? "Downgrading..." : "Downgrade from CC"}
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem onClick={() => toggleAdminStatusMutation.mutate({ userId: user.id, isAdmin: !user.isAdmin })} disabled={toggleAdminStatusMutation.isPending} className={user.isAdmin ? "text-orange-600" : "text-blue-600"}>
                          <Shield className="w-4 h-4 mr-2" /> {toggleAdminStatusMutation.isPending ? "Updating..." : user.isAdmin ? "Remove Admin" : "Grant Admin"}
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => toggleActiveStatusMutation.mutate({ userId: user.id, isActive: user.isActive === false ? true : false })} disabled={toggleActiveStatusMutation.isPending} className={user.isActive === false ? "text-green-600" : "text-red-600"}>
                          {user.isActive === false ? <><UserCheck className="w-4 h-4 mr-2" /> Activate User</> : <><UserX className="w-4 h-4 mr-2" /> Deactivate User</>}
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => { setUserToDelete(user); setIsDeleteDialogOpen(true); }} className="text-red-600 hover:text-red-700 hover:bg-red-50">
                          <Trash2 className="w-4 h-4 mr-2" /> Delete User
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {user.isAdmin && <Badge variant="secondary" className="text-xs">Admin</Badge>}
                    <Badge variant={user.isAiClubMember ? "default" : "outline"} className="text-xs">
                      {user.isAiClubMember ? "CC" : "Regular"}
                    </Badge>
                    {user.isAiClubMember ? (
                      <Badge variant={user.aiClubVerified ? "default" : "destructive"} className="text-xs">
                        {user.aiClubVerified ? "Verified" : "Pending"}
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-xs">Active</Badge>
                    )}
                    {user.isActive === false && <Badge variant="destructive" className="text-xs">INACTIVE</Badge>}
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <CreditCard className="w-3 h-3" />
                      <span className="font-medium">{user.tokens || 0} tokens</span>
                      {user.isAiClubMember && <span className="text-keplo-accent">(100/mo)</span>}
                    </div>
                    <span>Joined {new Date(user.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Desktop: Users Table */}
          <div className="hidden md:block rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Token Balance</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">
                      <div className="flex flex-col items-center">
                        <User className="w-12 h-12 text-on-surface-variant mb-4" />
                        <h3 className="text-lg font-medium text-on-surface mb-2">No users found</h3>
                        <p className="text-muted-foreground">Try adjusting your search or filter criteria.</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredUsers.map((user: any) => (
                    <TableRow key={user.id}>
                      <TableCell>
                        <div className="flex items-center space-x-3">
                          <Avatar className="h-8 w-8">
                            <AvatarImage 
                              src={user.profileImageUrl} 
                              alt={`${user.firstName} ${user.lastName}`} 
                            />
                            <AvatarFallback>
                              {user.firstName?.[0]}{user.lastName?.[0]}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium">{user.firstName} {user.lastName}</p>
                            {user.isAdmin && (
                              <Badge variant="secondary" className="text-xs">Admin</Badge>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>
                        <Badge variant={user.isAiClubMember ? "default" : "outline"}>
                          {user.isAiClubMember ? "Conversion Club" : "Regular"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <CreditCard className="w-4 h-4 text-on-surface-variant" />
                          <div className="flex flex-col">
                            <span className="font-medium">{user.tokens || 0}</span>
                            {user.isAiClubMember && (
                              <Badge variant="outline" className="text-xs text-surface-base border-keplo-accent bg-keplo-accent">
                                100/month
                              </Badge>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          {user.isAiClubMember ? (
                            <Badge variant={user.aiClubVerified ? "default" : "destructive"}>
                              {user.aiClubVerified ? "Verified" : "Pending"}
                            </Badge>
                          ) : (
                            <Badge variant="outline">Active</Badge>
                          )}
                          {user.isActive === false && (
                            <Badge variant="destructive" className="text-xs">INACTIVE</Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {new Date(user.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <MoreHorizontal className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => {
                                setSelectedUser(user);
                                setIsAddTokensOpen(true);
                              }}
                            >
                              <Plus className="w-4 h-4 mr-2" />
                              Add Tokens
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => {
                                setSelectedUserForHistory(user);
                                setIsActivityHistoryOpen(true);
                              }}
                              className="text-purple-600 hover:text-purple-700 hover:bg-purple-50"
                            >
                              <History className="w-4 h-4 mr-2" />
                              View Activity History
                            </DropdownMenuItem>
                            {user.tokens > 0 && (
                              <DropdownMenuItem
                                onClick={() => {
                                  setSelectedUser(user);
                                  setIsRemoveTokensOpen(true);
                                }}
                                className="text-orange-600 hover:text-orange-700 hover:bg-orange-50"
                              >
                                <CreditCard className="w-4 h-4 mr-2" />
                                Remove Tokens
                              </DropdownMenuItem>
                            )}
                            {!user.isAiClubMember ? (
                              <DropdownMenuItem
                                onClick={() => {
                                  upgradeToAiClubMutation.mutate({ userId: user.id });
                                }}
                                disabled={upgradeToAiClubMutation.isPending}
                              >
                                <Crown className="w-4 h-4 mr-2" />
                                {upgradeToAiClubMutation.isPending ? "Upgrading..." : "Upgrade to Conversion Club"}
                              </DropdownMenuItem>
                            ) : (
                              <DropdownMenuItem
                                onClick={() => {
                                  if (confirm(`Are you sure you want to downgrade ${user.email} from Conversion Club to regular user? This will remove their Conversion Club benefits.`)) {
                                    downgradeFromAiClubMutation.mutate({ userId: user.id });
                                  }
                                }}
                                disabled={downgradeFromAiClubMutation.isPending}
                                className="text-orange-600 hover:text-orange-700 hover:bg-orange-50"
                              >
                                <Crown className="w-4 h-4 mr-2" />
                                {downgradeFromAiClubMutation.isPending ? "Downgrading..." : "Downgrade from Conversion Club"}
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem
                              onClick={() => {
                                toggleAdminStatusMutation.mutate({ 
                                  userId: user.id, 
                                  isAdmin: !user.isAdmin 
                                });
                              }}
                              disabled={toggleAdminStatusMutation.isPending}
                              className={user.isAdmin ? "text-orange-600 hover:text-orange-700 hover:bg-orange-50" : "text-blue-600 hover:text-blue-700 hover:bg-blue-50"}
                            >
                              <Shield className="w-4 h-4 mr-2" />
                              {toggleAdminStatusMutation.isPending 
                                ? "Updating..." 
                                : user.isAdmin 
                                  ? "Remove Admin" 
                                  : "Grant Admin"
                              }
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => {
                                toggleActiveStatusMutation.mutate({ 
                                  userId: user.id, 
                                  isActive: user.isActive === false ? true : false 
                                });
                              }}
                              disabled={toggleActiveStatusMutation.isPending}
                              className={user.isActive === false ? "text-green-600 hover:text-green-700 hover:bg-green-50" : "text-red-600 hover:text-red-700 hover:bg-red-50"}
                            >
                              {user.isActive === false ? (
                                <>
                                  <UserCheck className="w-4 h-4 mr-2" />
                                  Activate User
                                </>
                              ) : (
                                <>
                                  <UserX className="w-4 h-4 mr-2" />
                                  Deactivate User
                                </>
                              )}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => {
                                setUserToDelete(user);
                                setIsDeleteDialogOpen(true);
                              }}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4 mr-2" />
                              Delete User
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

        {/* Bulk Deactivate Confirmation Dialog */}
        <AlertDialog open={showBulkDeactivateDialog} onOpenChange={setShowBulkDeactivateDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Deactivate Low Token Users?</AlertDialogTitle>
              <AlertDialogDescription>
                This will deactivate all users with 15 or fewer tokens. Admin users and Conversion Club members will NOT be affected. Deactivated users can still view their existing content but cannot create new analyses, briefs, or generate images until they join Conversion Club.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction 
                onClick={() => bulkDeactivateMutation.mutate()}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {bulkDeactivateMutation.isPending ? "Deactivating..." : "Deactivate Users"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Bulk Activate Zero Credit Users Dialog */}
        <AlertDialog open={showBulkActivateDialog} onOpenChange={setShowBulkActivateDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Activate Zero Credit Users?</AlertDialogTitle>
              <AlertDialogDescription>
                This will activate all currently inactive users who have 0 credits. These users will regain access to create analyses, briefs, and generate images.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction 
                onClick={() => bulkActivateMutation.mutate()}
                className="bg-green-600 hover:bg-green-700"
              >
                {bulkActivateMutation.isPending ? "Activating..." : "Activate Users"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        </CardContent>
      </Card>

      {/* Add Tokens Dialog */}
      <Dialog open={isAddTokensOpen} onOpenChange={setIsAddTokensOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Tokens</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>User</Label>
              <p className="text-sm text-muted-foreground">
                {selectedUser?.firstName} {selectedUser?.lastName} ({selectedUser?.email})
              </p>
            </div>
            <div>
              <Label htmlFor="tokenAmount">Number of Tokens</Label>
              <Input
                id="tokenAmount"
                type="number"
                value={tokenAmount}
                onChange={(e) => setTokenAmount(e.target.value)}
                placeholder="Enter number of tokens"
                min="1"
              />
            </div>
            <div className="flex justify-end space-x-2">
              <Button
                variant="outline"
                onClick={() => setIsAddTokensOpen(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={handleAddTokens}
                disabled={!tokenAmount || parseInt(tokenAmount) <= 0 || addTokensMutation.isPending}
              >
                {addTokensMutation.isPending ? "Adding..." : "Add Tokens"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Remove Tokens Dialog */}
      <Dialog open={isRemoveTokensOpen} onOpenChange={setIsRemoveTokensOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove Tokens</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {selectedUser && (
              <div>
                <Label>User</Label>
                <p className="text-sm text-muted-foreground">
                  {selectedUser.firstName} {selectedUser.lastName} ({selectedUser.email})
                </p>
                <p className="text-sm text-muted-foreground">
                  Current balance: {selectedUser.tokens || 0} tokens
                </p>
              </div>
            )}
            
            <div>
              <Label htmlFor="removeTokenAmount">Number of tokens to remove</Label>
              <Input
                id="removeTokenAmount"
                type="number"
                min="1"
                max={selectedUser?.tokens || 0}
                value={tokenAmount}
                onChange={(e) => setTokenAmount(e.target.value)}
                placeholder="Enter number of tokens"
              />
            </div>
            
            <div className="flex justify-end space-x-2">
              <Button
                variant="outline"
                onClick={() => {
                  setIsRemoveTokensOpen(false);
                  setTokenAmount("");
                }}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleRemoveTokens}
                disabled={!tokenAmount || parseInt(tokenAmount) <= 0 || parseInt(tokenAmount) > (selectedUser?.tokens || 0) || removeTokensMutation.isPending}
              >
                {removeTokensMutation.isPending ? "Removing..." : "Remove Tokens"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Activity History Dialog */}
      <Dialog open={isActivityHistoryOpen} onOpenChange={setIsActivityHistoryOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <History className="h-5 w-5 text-purple-500" />
              <span>Activity History - {selectedUserForHistory?.firstName} {selectedUserForHistory?.lastName}</span>
            </DialogTitle>
          </DialogHeader>
          <UserActivityHistoryView userId={selectedUserForHistory?.id} userEmail={selectedUserForHistory?.email} />
        </DialogContent>
      </Dialog>

      {/* Delete User Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete User</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex items-start">
                <Trash2 className="w-5 h-5 text-red-600 mt-0.5 mr-3" />
                <div>
                  <h3 className="text-sm font-medium text-red-800">Warning: This action cannot be undone</h3>
                  <p className="text-sm text-red-700 mt-1">
                    This will permanently delete the user account and all associated data including analyses, design briefs, and transaction history.
                  </p>
                </div>
              </div>
            </div>
            
            {userToDelete && (
              <div>
                <Label>User to delete</Label>
                <p className="text-sm text-muted-foreground">
                  {userToDelete.firstName} {userToDelete.lastName} ({userToDelete.email})
                </p>
              </div>
            )}
            
            <div className="flex justify-end space-x-2">
              <Button
                variant="outline"
                onClick={() => {
                  setIsDeleteDialogOpen(false);
                  setUserToDelete(null);
                }}
                disabled={deleteUserMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleDeleteUser}
                disabled={deleteUserMutation.isPending}
              >
                {deleteUserMutation.isPending ? "Deleting..." : "Delete User"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
