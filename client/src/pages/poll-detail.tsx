import { useQuery } from "@tanstack/react-query";
import { useRoute } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";
import { ArrowLeft, Users, Trophy, Package } from "lucide-react";
import { SerpTestVoting } from "@/components/polls/serp-test-voting";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";

interface PollResponse {
  id: number;
  title: string;
  description?: string;
  pollType: 'image' | 'serp';
  serpImageUrl?: string;
  serpSearchQuery?: string;
  createdAt: string;
  userId: string;
  voteCount: number;
  hasVoted: boolean;
  products?: Array<{
    id: number;
    pollId: number;
    asin: string;
    title: string;
    price: string;
    rating: string;
    reviewCount: number;
    imageUrl: string;
    isPrime: boolean;
    isSponsoredAd: boolean;
    position: number;
    voteCount?: number;
  }>;
}

export default function PollDetail() {
  const [, params] = useRoute("/polls/:id");
  const { user } = useAuth();
  const pollId = params?.id;

  const { data: poll, isLoading, error, refetch } = useQuery<PollResponse>({
    queryKey: [`/api/polls/${pollId}`],
    enabled: !!pollId,
    queryFn: async () => {
      const response = await fetch(`/api/polls/${pollId}`, {
        credentials: 'include',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        }
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch poll');
      }
      
      return data.poll;
    }
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (error || !poll) {
    return (
      <div className="min-h-screen p-8">
        <Card className="max-w-4xl mx-auto">
          <CardContent className="p-8 text-center">
            <h2 className="text-xl font-semibold mb-2 text-red-500">Poll not found</h2>
            <p className="text-on-surface-variant mb-4">This poll may have been removed or doesn't exist.</p>
            <Link href="/polls">
              <Button className="bg-keplo-yellow text-keplo-black hover:bg-keplo-yellow/80">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Polls
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isCreator = poll.userId === user?.id;

  return (
    <div className="min-h-screen bg-keplo-black p-4">
      <div className="max-w-7xl mx-auto">
        <Link href="/polls">
          <Button 
            variant="ghost" 
            className="mb-6 text-on-surface-variant hover:text-on-surface"
            data-testid="back-to-polls"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to All Polls
          </Button>
        </Link>

        <Card className="bg-gradient-to-br from-purple-900/20 via-purple-800/10 to-blue-900/20 border-purple-700/50">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
                  {poll.title}
                </CardTitle>
                {poll.description && (
                  <p className="text-on-surface mt-2">{poll.description}</p>
                )}
                {poll.serpSearchQuery && (
                  <p className="text-sm text-on-surface-variant mt-2">
                    Search Query: <span className="text-on-surface">"{poll.serpSearchQuery}"</span>
                  </p>
                )}
              </div>
              <div className="flex items-center gap-4">
                <Badge 
                  variant="secondary" 
                  className="bg-purple-600/20 text-purple-300 border-purple-600/50"
                  data-testid="poll-type-badge"
                >
                  <Package className="h-3 w-3 mr-1" />
                  {poll.pollType === 'serp' ? 'SERP Test' : 'Hero Image Test'}
                </Badge>
                {isCreator && (
                  <Badge 
                    variant="secondary" 
                    className="bg-green-600/20 text-green-300 border-green-600/50"
                  >
                    <Trophy className="h-3 w-3 mr-1" />
                    Your Test
                  </Badge>
                )}
              </div>
            </div>
            <div className="flex items-center gap-4 mt-4 text-sm text-on-surface-variant">
              <span className="flex items-center gap-1">
                <Users className="h-4 w-4" />
                {poll.voteCount} {poll.voteCount === 1 ? 'vote' : 'votes'}
              </span>
              <span>
                Created {new Date(poll.createdAt).toLocaleDateString()}
              </span>
            </div>
          </CardHeader>

          <CardContent className="p-6">
            {poll.hasVoted || isCreator ? (
              <div className="space-y-6" data-testid="poll-results">
                <div className="text-center p-8 bg-purple-900/20 rounded-lg">
                  <Trophy className="h-12 w-12 text-keplo-yellow mx-auto mb-4" />
                  <h3 className="text-xl font-semibold mb-2 text-white">
                    {isCreator ? "Your test is live!" : "Thanks for voting!"}
                  </h3>
                  <p className="text-on-surface">
                    {isCreator 
                      ? `Your test has received ${poll.voteCount} ${poll.voteCount === 1 ? 'vote' : 'votes'} so far.`
                      : "You've earned 1 credit for voting on this test."
                    }
                  </p>
                  {poll.pollType === 'serp' && poll.products && (
                    <div className="mt-6">
                      <p className="text-sm text-on-surface-variant mb-4">Product Vote Distribution:</p>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                        {poll.products.slice(0, 8).map(product => (
                          <div key={product.asin} className="p-2 bg-black/30 rounded">
                            <p className="text-xs text-muted-foreground">Position {product.position}</p>
                            <p className="text-sm font-medium text-white">{product.voteCount || 0} votes</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                <div className="text-center">
                  <Link href="/polls">
                    <Button className="bg-keplo-yellow text-keplo-black hover:bg-keplo-yellow/80">
                      View More Tests
                    </Button>
                  </Link>
                </div>
              </div>
            ) : (
              poll.pollType === 'serp' ? (
                <SerpTestVoting 
                  poll={poll} 
                  onVoteComplete={() => refetch()}
                  data-testid="serp-voting-component"
                />
              ) : (
                <div className="text-center p-8">
                  <p className="text-on-surface-variant">Hero image voting component would go here</p>
                </div>
              )
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}