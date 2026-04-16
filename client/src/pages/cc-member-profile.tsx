import { useQuery } from '@tanstack/react-query';
import { useParams, Link } from 'wouter';
import { ArrowLeft, Calendar, MessageSquare, Eye, ChevronUp, ChevronDown, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import CcLayout from '@/components/layout/CcLayout';
import { cn } from '@/lib/utils';
import { CC_FORUM_CATEGORY_LABELS } from '@shared/schema';

interface MemberProfile {
  id: string;
  firstName: string | null;
  lastName: string | null;
  profileImageUrl: string | null;
  aiClubJoinedAt: string;
  posts: {
    id: number;
    title: string;
    category: string;
    viewCount: number;
    upvotes: number;
    downvotes: number;
    createdAt: string;
  }[];
}

const CATEGORY_COLORS: Record<string, string> = {
  'listing-images': 'bg-green-500/10 text-green-500',
  'copy-content': 'bg-purple-500/10 text-purple-500',
  'ab-testing': 'bg-blue-500/10 text-blue-500',
  'data-analytics': 'bg-cyan-500/10 text-cyan-500',
  'general-discussion': 'bg-gray-500/10 text-gray-400',
  'wins-case-studies': 'bg-amber-500/10 text-amber-500',
};

function formatRelativeDate(dateString: string) {
  const diffMs = Date.now() - new Date(dateString).getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffHours / 24);
  if (diffHours < 1) return 'Just now';
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(dateString).toLocaleDateString();
}

export default function CcMemberProfile() {
  const { id } = useParams<{ id: string }>();

  const { data: member, isLoading, error } = useQuery<MemberProfile>({
    queryKey: ['/api/cc/community/members', id],
    queryFn: async () => {
      const response = await fetch(`/api/cc/community/members/${id}`, { credentials: 'include' });
      if (response.status === 403) throw new Error('CC_MEMBERSHIP_REQUIRED');
      if (!response.ok) throw new Error('Failed to fetch member');
      return response.json();
    },
    enabled: !!id,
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
            <p className="text-on-surface-variant mb-6">The community is exclusively available to active Conversion Club members.</p>
            <Link href="/"><Button>Back to Dashboard</Button></Link>
          </Card>
        </div>
      </CcLayout>
    );
  }

  if (isLoading) {
    return (
      <CcLayout>
        <div className="max-w-3xl mx-auto px-4 py-8 space-y-8">
          <Card className="keplo-card p-6"><div className="flex items-center gap-5"><Skeleton className="h-20 w-20 rounded-full" /><div className="space-y-2"><Skeleton className="h-6 w-48" /><Skeleton className="h-4 w-32" /></div></div></Card>
        </div>
      </CcLayout>
    );
  }

  if (!member) {
    return (
      <CcLayout>
        <div className="max-w-3xl mx-auto px-4 py-6">
          <Card className="keplo-card p-12 text-center">
            <p className="text-muted-foreground">Member not found</p>
            <Link href="/cc/community/members"><Button className="mt-4"><ArrowLeft className="mr-2 h-4 w-4" />Back to Members</Button></Link>
          </Card>
        </div>
      </CcLayout>
    );
  }

  const name = `${member.firstName || ''} ${member.lastName || ''}`.trim() || 'Member';

  return (
    <CcLayout>
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-8">

        <Card className="keplo-card p-6">
          <div className="flex items-center gap-5">
            <Avatar className="h-20 w-20">
              <AvatarImage src={member.profileImageUrl || undefined} />
              <AvatarFallback className="bg-primary/20 text-primary text-2xl">{getInitials(member.firstName, member.lastName)}</AvatarFallback>
            </Avatar>
            <div>
              <h1 className="text-2xl font-bold text-foreground">{name}</h1>
              <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-1.5">
                <Calendar className="h-4 w-4" />
                CC member since {new Date(member.aiClubJoinedAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </p>
              <p className="text-sm text-on-surface-variant mt-1.5">
                <MessageSquare className="h-4 w-4 inline mr-1" />
                {member.posts.length} post{member.posts.length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>
        </Card>

        <div>
          <h2 className="text-xl font-semibold text-foreground mb-4">Recent Posts</h2>
          {member.posts.length === 0 ? (
            <Card className="keplo-card p-8 text-center"><p className="text-muted-foreground">No posts yet</p></Card>
          ) : (
            <div className="space-y-4">
              {member.posts.map((post) => (
                <Link key={post.id} href={`/cc/community/post/${post.id}`}>
                  <Card className="keplo-card p-5 hover:border-primary/30 transition-colors cursor-pointer">
                    <div className="flex items-center gap-4">
                      <div className="flex flex-col items-center min-w-[40px]">
                        <ChevronUp className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-medium">{post.upvotes - post.downvotes}</span>
                        <ChevronDown className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge className={cn("text-xs", CATEGORY_COLORS[post.category] || 'bg-gray-500/10 text-gray-400')}>
                            {CC_FORUM_CATEGORY_LABELS[post.category] || post.category}
                          </Badge>
                        </div>
                        <h3 className="font-medium text-foreground">{post.title}</h3>
                        <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1.5">
                          <span>{formatRelativeDate(post.createdAt)}</span>
                          <span className="flex items-center gap-1"><Eye className="h-3 w-3" />{post.viewCount}</span>
                        </div>
                      </div>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </CcLayout>
  );
}
