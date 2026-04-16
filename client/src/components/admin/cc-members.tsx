import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Crown, Users, AlertCircle } from "lucide-react";

interface CCMember {
  id: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  profileImageUrl: string | null;
  ccMembershipStatus: string | null;
  ccMembershipStartedAt: string | null;
  ccStripeSubscriptionId: string | null;
}

const statusColors: Record<string, string> = {
  active: "bg-green-600 text-white",
  applied: "bg-blue-600 text-white",
  approved: "bg-purple-600 text-white",
  past_due: "bg-yellow-600 text-black",
  cancelled: "bg-red-600 text-white",
  removed: "bg-gray-600 text-white",
};

export function CCMembersPanel() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [updatingUser, setUpdatingUser] = useState<string | null>(null);

  const { data, isLoading } = useQuery<{
    members: CCMember[];
    capacity: { maxSeats: number; activeCount: number };
  }>({
    queryKey: ["/api/admin/cc-members"],
    retry: false,
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ userId, status }: { userId: string; status: string }) => {
      const res = await apiRequest("POST", `/api/admin/cc-members/${userId}/status`, { status });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/cc-members"] });
      setUpdatingUser(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update status",
        variant: "destructive",
      });
    },
  });

  const members = data?.members || [];
  const capacity = data?.capacity || { maxSeats: 100, activeCount: 0 };
  const activeMembers = members.filter((m) => m.ccMembershipStatus === "active").length;

  const formatDate = (date: string | null) => {
    if (!date) return "-";
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Users className="w-4 h-4 text-blue-500" />
              <div>
                <p className="text-2xl font-bold">{members.length}</p>
                <p className="text-sm text-muted-foreground">Total CC Members</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Crown className="w-4 h-4 text-green-500" />
              <div>
                <p className="text-2xl font-bold">{activeMembers}</p>
                <p className="text-sm text-muted-foreground">Active</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Users className="w-4 h-4 text-purple-500" />
              <div>
                <p className="text-2xl font-bold">
                  {capacity.maxSeats - capacity.activeCount}
                </p>
                <p className="text-sm text-muted-foreground">Seats Available</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-yellow-500" />
              <div>
                <p className="text-2xl font-bold">
                  {members.filter((m) => m.ccMembershipStatus === "past_due").length}
                </p>
                <p className="text-sm text-muted-foreground">Past Due</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="keplo-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-white">
            <Crown className="w-5 h-5 text-keplo-accent" />
            CC Members
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-on-surface-variant">Loading members...</div>
          ) : members.length === 0 ? (
            <div className="text-center py-8 text-on-surface-variant">
              <Crown className="h-12 w-12 mx-auto mb-2 text-muted-foreground" />
              <p>No CC members yet</p>
            </div>
          ) : (
            <>
              <div className="md:hidden space-y-3">
                {members.map((member) => (
                  <div
                    key={member.id}
                    className="p-3 bg-surface-base rounded-lg border border-surface-bright"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={member.profileImageUrl || undefined} />
                        <AvatarFallback>
                          {(member.firstName?.[0] || member.email?.[0] || "?").toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-white text-sm font-medium truncate">
                          {member.firstName} {member.lastName}
                        </p>
                        <p className="text-on-surface-variant text-xs truncate">{member.email}</p>
                      </div>
                      <Badge className={statusColors[member.ccMembershipStatus || ""] || "bg-gray-500"}>
                        {member.ccMembershipStatus}
                      </Badge>
                    </div>
                    <p className="text-on-surface-variant text-xs">
                      Joined: {formatDate(member.ccMembershipStartedAt)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="hidden md:block overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-surface-bright">
                      <TableHead className="text-on-surface">Member</TableHead>
                      <TableHead className="text-on-surface">Email</TableHead>
                      <TableHead className="text-on-surface">Status</TableHead>
                      <TableHead className="text-on-surface">Joined</TableHead>
                      <TableHead className="text-on-surface">Subscription</TableHead>
                      <TableHead className="text-on-surface">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {members.map((member) => (
                      <TableRow key={member.id} className="border-surface-bright">
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Avatar className="h-8 w-8">
                              <AvatarImage src={member.profileImageUrl || undefined} />
                              <AvatarFallback>
                                {(member.firstName?.[0] || member.email?.[0] || "?").toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-white font-medium">
                              {member.firstName} {member.lastName}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-on-surface">{member.email}</TableCell>
                        <TableCell>
                          <Badge className={statusColors[member.ccMembershipStatus || ""] || "bg-gray-500"}>
                            {member.ccMembershipStatus}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-on-surface">
                          {formatDate(member.ccMembershipStartedAt)}
                        </TableCell>
                        <TableCell className="text-on-surface font-mono text-xs">
                          {member.ccStripeSubscriptionId
                            ? member.ccStripeSubscriptionId.substring(0, 20) + "..."
                            : "-"}
                        </TableCell>
                        <TableCell>
                          <Select
                            value={member.ccMembershipStatus || "none"}
                            onValueChange={(status) =>
                              updateStatusMutation.mutate({ userId: member.id, status })
                            }
                          >
                            <SelectTrigger className="w-[130px] h-8">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">None</SelectItem>
                              <SelectItem value="applied">Applied</SelectItem>
                              <SelectItem value="approved">Approved</SelectItem>
                              <SelectItem value="active">Active</SelectItem>
                              <SelectItem value="past_due">Past Due</SelectItem>
                              <SelectItem value="cancelled">Cancelled</SelectItem>
                              <SelectItem value="removed">Removed</SelectItem>
                            </SelectContent>
                          </Select>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
