import { useQuery } from '@tanstack/react-query';
import { Link } from 'wouter';
import { Users, ArrowLeft, Calendar, Lock, MessageSquare, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import CcLayout from '@/components/layout/CcLayout';

interface CcMember {
  id: string;
  firstName: string | null;
  lastName: string | null;
  profileImageUrl: string | null;
  aiClubJoinedAt: string;
  postCount: number;
  lastActiveAt: string;
}

function formatRelativeDate(dateString: string) {
  const diffMs = Date.now() - new Date(dateString).getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffHours / 24);
  if (diffHours < 1) return 'Just now';
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`;
  return new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function MemberCardSkeleton() {
  return (
    <Card className="keplo-card p-4">
      <div className="flex items-center gap-3">
        <Skeleton className="h-12 w-12 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-24" />
          <div className="flex gap-3">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-3 w-20" />
          </div>
        </div>
      </div>
    </Card>
  );
}

export default function CcCommunityMembers() {
  const { data: members, isLoading, error } = useQuery<CcMember[]>({
    queryKey: ['/api/cc/community/members'],
    queryFn: async () => {
      const response = await fetch('/api/cc/community/members', { credentials: 'include' });
      if (response.status === 403) throw new Error('CC_MEMBERSHIP_REQUIRED');
      if (!response.ok) throw new Error('Failed to fetch members');
      return response.json();
    },
  });

  const getInitials = (first: string | null, last: string | null) =>
    `${(first || '')[0] || ''}${(last || '')[0] || ''}`.toUpperCase() || '?';

  if (error?.message === 'CC_MEMBERSHIP_REQUIRED') {
    return (
      <CcLayout>
        <div className="max-w-lg mx-auto py-12 px-4 text-center">
          <Card className="keplo-card p-12">
            <Lock className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
            <h2 className="text-2xl font-bold text-foreground mb-2">Conversion Club Members Only</h2>
            <p className="text-on-surface-variant mb-6">The member directory is exclusively available to active Conversion Club members.</p>
            <Link href="/"><Button>Back to Dashboard</Button></Link>
          </Card>
        </div>
      </CcLayout>
    );
  }

  return (
    <CcLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Member Directory</h1>
            <p className="text-on-surface-variant">{members?.length || 0} active Conversion Club members</p>
          </div>
          <Link href="/cc/community">
            <Button variant="ghost" size="sm"><ArrowLeft className="mr-2 h-4 w-4" />Back to Community</Button>
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 9 }).map((_, i) => (
              <MemberCardSkeleton key={i} />
            ))}
          </div>
        ) : !members?.length ? (
          <Card className="keplo-card p-12 text-center">
            <Users className="h-12 w-12 mx-auto opacity-50 text-muted-foreground" />
            <p className="text-lg font-medium text-foreground mt-4">No members found</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {members.map((member) => (
              <Link key={member.id} href={`/cc/community/members/${member.id}`}>
                <Card className="keplo-card p-5 hover:border-primary/30 transition-colors cursor-pointer">
                  <div className="flex items-center gap-4">
                    <Avatar className="h-12 w-12">
                      <AvatarImage src={member.profileImageUrl || undefined} />
                      <AvatarFallback className="bg-primary/20 text-primary">{getInitials(member.firstName, member.lastName)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-foreground truncate">{`${member.firstName || ''} ${member.lastName || ''}`.trim() || 'Member'}</p>
                      <p className="text-sm text-muted-foreground flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 shrink-0" />
                        Joined {new Date(member.aiClubJoinedAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                      </p>
                      <div className="flex items-center gap-3 mt-1.5">
                        <span className="text-sm text-on-surface-variant flex items-center gap-1">
                          <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                          {member.postCount} post{member.postCount !== 1 ? 's' : ''}
                        </span>
                        {member.postCount > 0 && (
                          <span className="text-sm text-muted-foreground flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 shrink-0" />
                            {formatRelativeDate(member.lastActiveAt)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </CcLayout>
  );
}
