import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DatePickerWithRange } from "@/components/ui/date-picker-range";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { Link } from "wouter";
import { 
  ChevronLeft,
  Search,
  Trash2,
  Edit,
  Eye,
  Filter,
  ChartBar,
  Users,
  Star,
  Clock,
  Grid3x3,
  TrendingUp,
  AlertCircle,
  Ban,
  CheckCircle,
  RefreshCw,
  Calendar,
  Download
} from "lucide-react";

interface Poll {
  id: number;
  userId: string;
  title: string;
  description?: string;
  serpImageUrl: string;
  status: "active" | "suspended" | "completed";
  totalVotes: number;
  averageRating: string | null;
  pollType: "image" | "serp";
  searchQuery?: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  userEmail?: string;
  userFirstName?: string;
  userLastName?: string;
  voteCount?: number;
}

interface PollStats {
  totalPolls: number;
  activePolls: number;
  suspendedPolls: number;
  completedPolls: number;
  totalVotes: number;
}

export default function AdminPolls() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Filter states
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [dateRange, setDateRange] = useState<{ from: Date | undefined; to: Date | undefined }>({
    from: undefined,
    to: undefined
  });
  
  // Dialog states
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [pollToDelete, setPollToDelete] = useState<Poll | null>(null);
  
  // Fetch all polls data
  const { data: pollsData, isLoading, refetch } = useQuery<{
    success: boolean;
    polls: Poll[];
    stats: PollStats;
  }>({
    queryKey: ["/api/admin/polls", statusFilter, typeFilter, searchQuery, dateRange],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.append("status", statusFilter);
      if (typeFilter !== "all") params.append("type", typeFilter);
      if (searchQuery) params.append("search", searchQuery);
      if (dateRange.from) params.append("dateFrom", dateRange.from.toISOString());
      if (dateRange.to) params.append("dateTo", dateRange.to.toISOString());
      
      const response = await fetch(`/api/admin/polls?${params}`);
      return response.json();
    }
  });
  
  const polls = pollsData?.polls || [];
  const stats = pollsData?.stats || {
    totalPolls: 0,
    activePolls: 0,
    suspendedPolls: 0,
    completedPolls: 0,
    totalVotes: 0
  };
  
  // Delete poll mutation
  const deletePollMutation = useMutation({
    mutationFn: async (pollId: number) => {
      const response = await apiRequest("DELETE", `/api/admin/polls/${pollId}`);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Poll Deleted",
        description: "The poll and all associated votes have been deleted successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/polls"] });
      setDeleteDialogOpen(false);
      setPollToDelete(null);
    },
    onError: (error: any) => {
      toast({
        title: "Failed to delete poll",
        description: error.message || "An error occurred while deleting the poll.",
        variant: "destructive",
      });
    },
  });
  
  // Update poll status mutation
  const updateStatusMutation = useMutation({
    mutationFn: async ({ pollId, status }: { pollId: number; status: string }) => {
      const response = await apiRequest("PUT", `/api/admin/polls/${pollId}/status`, { status });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Status Updated",
        description: "Poll status has been updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/polls"] });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to update status",
        description: error.message || "An error occurred while updating the status.",
        variant: "destructive",
      });
    },
  });
  
  const handleDeleteClick = (poll: Poll) => {
    setPollToDelete(poll);
    setDeleteDialogOpen(true);
  };
  
  const handleStatusChange = (pollId: number, newStatus: string) => {
    updateStatusMutation.mutate({ pollId, status: newStatus });
  };
  
  const getStatusBadge = (status: string) => {
    const styles = {
      active: "bg-green-600/20 text-green-400 border-green-600/50",
      suspended: "bg-keplo-accent/20 text-keplo-accent border-keplo-accent/50",
      completed: "bg-surface-high/20 text-on-surface-variant border-surface-bright/50"
    };
    
    const icons = {
      active: <CheckCircle className="h-3 w-3" />,
      suspended: <Ban className="h-3 w-3" />,
      completed: <Clock className="h-3 w-3" />
    };
    
    return (
      <Badge className={styles[status as keyof typeof styles]}>
        <span className="flex items-center gap-1">
          {icons[status as keyof typeof icons]}
          {status.charAt(0).toUpperCase() + status.slice(1)}
        </span>
      </Badge>
    );
  };
  
  // Export polls data
  const handleExport = () => {
    const csvContent = [
      ["ID", "Title", "Type", "Status", "Creator Email", "Created Date", "Votes", "Average Rating"],
      ...polls.map(poll => [
        poll.id,
        poll.title,
        poll.pollType,
        poll.status,
        poll.userEmail || "N/A",
        format(new Date(poll.createdAt), "yyyy-MM-dd"),
        poll.voteCount || 0,
        poll.averageRating || "N/A"
      ])
    ].map(row => row.join(",")).join("\n");
    
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `polls-export-${format(new Date(), "yyyy-MM-dd")}.csv`;
    link.click();
  };
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-black/80 backdrop-blur-md border-b border-purple-800/30">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link href="/admin">
                <Button variant="ghost" size="sm" className="gap-2 text-on-surface hover:text-white">
                  <ChevronLeft className="h-4 w-4" />
                  Admin Dashboard
                </Button>
              </Link>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
                  Poll Management
                </h1>
                <p className="text-sm text-on-surface-variant">Manage and moderate all community polls</p>
              </div>
            </div>
            <Button 
              onClick={() => refetch()} 
              variant="outline" 
              size="sm"
              className="gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
          </div>
        </div>
      </div>
      
      <div className="container mx-auto px-4 py-8 space-y-6">
        {/* Statistics Summary */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <Card className="bg-black/50 backdrop-blur-sm border-surface-bright/50 hover:border-surface-bright/50 transition-colors">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-on-surface">Total Polls</span>
                <ChartBar className="h-4 w-4 text-purple-400" />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-white">{stats.totalPolls}</p>
            </CardContent>
          </Card>
          
          <Card className="bg-black/50 backdrop-blur-sm border-green-700/30 hover:border-green-600/50 transition-colors">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-on-surface">Active</span>
                <CheckCircle className="h-4 w-4 text-green-400" />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-green-300">{stats.activePolls}</p>
            </CardContent>
          </Card>
          
          <Card className="bg-black/50 backdrop-blur-sm border-keplo-accent/30 hover:border-keplo-accent/50 transition-colors">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-on-surface">Suspended</span>
                <Ban className="h-4 w-4 text-keplo-accent" />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-keplo-accent">{stats.suspendedPolls}</p>
            </CardContent>
          </Card>
          
          <Card className="bg-black/50 backdrop-blur-sm border-surface-bright/30 hover:border-surface-bright/50 transition-colors">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-on-surface">Completed</span>
                <Clock className="h-4 w-4 text-on-surface-variant" />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-on-surface">{stats.completedPolls}</p>
            </CardContent>
          </Card>
          
          <Card className="bg-black/50 backdrop-blur-sm border-blue-700/30 hover:border-blue-600/50 transition-colors">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-on-surface">Total Votes</span>
                <Users className="h-4 w-4 text-blue-400" />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-blue-300">{stats.totalVotes}</p>
            </CardContent>
          </Card>
        </div>
        
        {/* Filters */}
        <Card className="bg-black/50 backdrop-blur-sm border-surface-bright/50">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Filters
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              <div>
                <label className="text-sm text-on-surface-variant mb-1 block">Status</label>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="bg-surface-low/50 border-surface-bright text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-surface-base border-surface-bright">
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="suspended">Suspended</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <label className="text-sm text-on-surface-variant mb-1 block">Type</label>
                <Select value={typeFilter} onValueChange={setTypeFilter}>
                  <SelectTrigger className="bg-surface-low/50 border-surface-bright text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-surface-base border-surface-bright">
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="image">Image</SelectItem>
                    <SelectItem value="serp">SERP</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="lg:col-span-2">
                <label className="text-sm text-on-surface-variant mb-1 block">Search</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-on-surface-variant" />
                  <Input
                    type="text"
                    placeholder="Search by title or email..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 bg-surface-low/50 border-surface-bright text-white"
                  />
                </div>
              </div>
              
              <div className="flex items-end">
                <Button 
                  onClick={handleExport}
                  variant="outline"
                  className="w-full gap-2"
                >
                  <Download className="h-4 w-4" />
                  Export CSV
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
        
        {/* Polls Table */}
        <Card className="bg-black/50 backdrop-blur-sm border-surface-bright/50">
          <CardHeader>
            <CardTitle className="text-white">All Polls</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-12">
                <div className="animate-spin w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full mx-auto" />
              </div>
            ) : polls.length === 0 ? (
              <div className="text-center py-12 text-on-surface-variant">
                <AlertCircle className="h-12 w-12 mx-auto mb-4" />
                <p>No polls found matching the filters.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-surface-bright">
                      <TableHead className="text-on-surface">ID</TableHead>
                      <TableHead className="text-on-surface">Title</TableHead>
                      <TableHead className="text-on-surface">Type</TableHead>
                      <TableHead className="text-on-surface">Status</TableHead>
                      <TableHead className="text-on-surface">Creator</TableHead>
                      <TableHead className="text-on-surface">Created</TableHead>
                      <TableHead className="text-on-surface">Votes</TableHead>
                      <TableHead className="text-on-surface">Rating</TableHead>
                      <TableHead className="text-on-surface text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {polls.map((poll) => (
                      <TableRow key={poll.id} className="border-surface-bright hover:bg-surface-low/30">
                        <TableCell className="text-on-surface-variant">#{poll.id}</TableCell>
                        <TableCell className="text-white font-medium">
                          <div className="max-w-xs truncate" title={poll.title}>
                            {poll.title}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="border-purple-600/50 text-purple-300">
                            {poll.pollType === "serp" ? (
                              <span className="flex items-center gap-1">
                                <Grid3x3 className="h-3 w-3" />
                                SERP
                              </span>
                            ) : (
                              <span className="flex items-center gap-1">
                                <Eye className="h-3 w-3" />
                                Image
                              </span>
                            )}
                          </Badge>
                        </TableCell>
                        <TableCell>{getStatusBadge(poll.status)}</TableCell>
                        <TableCell className="text-on-surface">
                          <div className="text-sm">
                            <div>{poll.userEmail || "Unknown"}</div>
                            {(poll.userFirstName || poll.userLastName) && (
                              <div className="text-xs text-muted-foreground">
                                {poll.userFirstName} {poll.userLastName}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-on-surface">
                          {format(new Date(poll.createdAt), "MMM dd, yyyy")}
                        </TableCell>
                        <TableCell className="text-on-surface">
                          <div className="flex items-center gap-1">
                            <Users className="h-3 w-3" />
                            {poll.voteCount || poll.totalVotes || 0}
                          </div>
                        </TableCell>
                        <TableCell className="text-on-surface">
                          {poll.averageRating ? (
                            <div className="flex items-center gap-1">
                              <Star className="h-3 w-3 text-keplo-accent fill-keplo-accent" />
                              {parseFloat(poll.averageRating).toFixed(1)}
                            </div>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Select
                              value={poll.status}
                              onValueChange={(value) => handleStatusChange(poll.id, value)}
                            >
                              <SelectTrigger className="w-32 h-8 text-xs bg-surface-low border-surface-bright">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="bg-surface-base border-surface-bright">
                                <SelectItem value="active">Active</SelectItem>
                                <SelectItem value="suspended">Suspended</SelectItem>
                                <SelectItem value="completed">Completed</SelectItem>
                              </SelectContent>
                            </Select>
                            <Link href={`/polls/${poll.id}`}>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0"
                                title="View Poll"
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            </Link>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0 text-red-400 hover:text-red-300"
                              onClick={() => handleDeleteClick(poll)}
                              title="Delete Poll"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
      
      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Delete Poll"
        description={`Are you sure you want to delete the poll "${pollToDelete?.title}"? This will also delete all ${pollToDelete?.voteCount || 0} votes associated with this poll. This action cannot be undone.`}
        onConfirm={() => {
          if (pollToDelete) {
            deletePollMutation.mutate(pollToDelete.id);
          }
        }}
        variant="destructive"
      />
    </div>
  );
}