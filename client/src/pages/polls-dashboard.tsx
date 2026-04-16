import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ActivePollsGrid } from "@/components/polls/active-polls-grid";
import { MyPollsManagement } from "@/components/polls/my-polls-management";
import { ForumPostList } from "@/components/forum/forum-post-list";
import { ForumBetaDialog } from "@/components/forum/forum-beta-dialog";
import {
  TrendingUp,
  Star,
  Users,
  ChartBar,
  ArrowLeft,
  Trophy,
  MessageSquare,
  Zap,
  Settings,
  Lock
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { useState } from "react";

export default function PollsDashboard() {
  const { user } = useAuth();
  const [location] = useLocation();
  const userId = (user as any)?.dbId || (user as any)?.id || '';
  const isAdmin = (user as any)?.isAdmin || false;
  const [showBetaDialog, setShowBetaDialog] = useState(false);
  const [selectedTab, setSelectedTab] = useState(location.includes('#forum') && isAdmin ? 'forum' : 'active');
  
  // Check if we should default to forum tab based on URL hash and admin status
  const defaultTab = location.includes('#forum') && isAdmin ? 'forum' : 'active';

  // Fetch polls stats
  const { data: stats } = useQuery<{
    totalActivePolls: number;
    totalVotes: number;
    myActivePolls: number;
    myCompletedPolls: number;
    creditsEarned: number;
  }>({
    queryKey: ['/api/polls/stats', userId],
    enabled: !!userId
  });

  const totalActivePolls = stats?.totalActivePolls || 0;
  const totalVotes = stats?.totalVotes || 0;
  const myActivePolls = stats?.myActivePolls || 0;
  const myCompletedPolls = stats?.myCompletedPolls || 0;
  const creditsEarned = stats?.creditsEarned || 0;

  const handleTabChange = (value: string) => {
    if (value === 'forum' && !isAdmin) {
      setShowBetaDialog(true);
      return;
    }
    setSelectedTab(value);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900">
      {/* Beta Dialog */}
      <ForumBetaDialog 
        open={showBetaDialog} 
        onOpenChange={setShowBetaDialog} 
      />
      {/* Header */}
      <div className="sticky top-0 z-20 bg-surface-low/95 dark:bg-black/80 backdrop-blur-md border-b border-purple-800/30">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link href="/">
                <Button variant="ghost" size="sm" className="gap-2 text-on-surface hover:text-on-surface">
                  <ArrowLeft className="h-4 w-4" />
                  Back to Dashboard
                </Button>
              </Link>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
                  Keplo Polls
                </h1>
                <p className="text-sm text-on-surface-variant">Community SERP Testing Platform</p>
              </div>
            </div>
            {(user as any)?.isAdmin && (
              <Link href="/admin/polls">
                <Button variant="outline" size="sm" className="gap-2 bg-purple-600/20 border-purple-600/50 hover:bg-purple-600/30 text-purple-300">
                  <Settings className="h-4 w-4" />
                  Admin Management
                </Button>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8 space-y-6">
        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2">
          <Card className="bg-surface-low dark:bg-black/50 dark:backdrop-blur-sm border-purple-700/30 hover:border-purple-600/50 transition-colors">
            <CardHeader className="p-3 pb-1">
              <div className="flex items-center gap-1">
                <ChartBar className="h-3 w-3 text-purple-400" />
                <span className="text-xs text-on-surface-variant">Active</span>
              </div>
            </CardHeader>
            <CardContent className="px-3 pb-3">
              <p className="text-lg font-bold text-purple-300">{totalActivePolls}</p>
            </CardContent>
          </Card>

          <Card className="bg-surface-low dark:bg-black/50 dark:backdrop-blur-sm border-blue-700/30 hover:border-blue-600/50 transition-colors">
            <CardHeader className="p-3 pb-1">
              <div className="flex items-center gap-1">
                <Users className="h-3 w-3 text-blue-400" />
                <span className="text-xs text-on-surface-variant">Votes</span>
              </div>
            </CardHeader>
            <CardContent className="px-3 pb-3">
              <p className="text-lg font-bold text-blue-300">{totalVotes}</p>
            </CardContent>
          </Card>

          <Card className="bg-surface-low dark:bg-black/50 dark:backdrop-blur-sm border-green-700/30 hover:border-green-600/50 transition-colors">
            <CardHeader className="p-3 pb-1">
              <div className="flex items-center gap-1">
                <Star className="h-3 w-3 text-green-400" />
                <span className="text-xs text-on-surface-variant">My Active</span>
              </div>
            </CardHeader>
            <CardContent className="px-3 pb-3">
              <p className="text-lg font-bold text-green-300">{myActivePolls}</p>
            </CardContent>
          </Card>

          <Card className="bg-surface-low dark:bg-black/50 dark:backdrop-blur-sm border-keplo-accent/30 hover:border-keplo-accent/50 transition-colors">
            <CardHeader className="p-3 pb-1">
              <div className="flex items-center gap-1">
                <Trophy className="h-3 w-3 text-keplo-accent" />
                <span className="text-xs text-on-surface-variant">Done</span>
              </div>
            </CardHeader>
            <CardContent className="px-3 pb-3">
              <p className="text-lg font-bold text-keplo-accent">{myCompletedPolls}</p>
            </CardContent>
          </Card>

          <Card className="bg-surface-low dark:bg-black/50 dark:backdrop-blur-sm border-amber-700/30 hover:border-amber-600/50 transition-colors">
            <CardHeader className="p-3 pb-1">
              <div className="flex items-center gap-1">
                <Zap className="h-3 w-3 text-amber-400" />
                <span className="text-xs text-on-surface-variant">Credits</span>
              </div>
            </CardHeader>
            <CardContent className="px-3 pb-3">
              <p className="text-lg font-bold text-amber-300">{creditsEarned}</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Tabs */}
        <Card className="bg-surface-low dark:bg-black/50 dark:backdrop-blur-sm border-surface-bright/50">
          <Tabs value={selectedTab} onValueChange={handleTabChange}>
            <CardHeader className="pb-0">
              <TabsList className="grid grid-cols-3 gap-2 w-full bg-transparent border-0 p-0">
                <TabsTrigger 
                  value="active" 
                  className="data-[state=active]:bg-purple-600 data-[state=active]:text-white bg-surface-low/50 border border-surface-bright gap-2"
                >
                  <TrendingUp className="h-4 w-4" />
                  Active Polls
                </TabsTrigger>
                <TabsTrigger 
                  value="my-polls" 
                  className="data-[state=active]:bg-purple-600 data-[state=active]:text-white bg-surface-low/50 border border-surface-bright gap-2"
                >
                  <Star className="h-4 w-4" />
                  My Polls
                </TabsTrigger>
                <TabsTrigger 
                  value="forum" 
                  className="data-[state=active]:bg-purple-600 data-[state=active]:text-white bg-surface-low/50 border border-surface-bright gap-2 relative"
                >
                  <MessageSquare className="h-4 w-4" />
                  Community Forum
                  {!isAdmin && <Lock className="h-3 w-3 absolute -top-1 -right-1 text-keplo-accent" />}
                </TabsTrigger>
              </TabsList>
            </CardHeader>

            <CardContent className="pt-6">
              <TabsContent value="active" className="mt-0 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-on-surface">Active Community Polls</h2>
                  <p className="text-sm text-on-surface-variant">Vote to earn credits</p>
                </div>
                <ActivePollsGrid userId={userId} />
              </TabsContent>

              <TabsContent value="my-polls" className="mt-0 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-on-surface">Manage Your Polls</h2>
                  <p className="text-sm text-on-surface-variant">Track and complete your tests</p>
                </div>
                <MyPollsManagement userId={userId} />
              </TabsContent>

              <TabsContent value="forum" className="mt-0 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-on-surface">Community Forum</h2>
                  <p className="text-sm text-on-surface-variant">Discuss, share ideas, and get help</p>
                </div>
                {isAdmin ? (
                  <ForumPostList />
                ) : (
                  <div className="text-center py-12 space-y-4">
                    <div className="inline-flex items-center justify-center p-3 bg-purple-600/20 rounded-full">
                      <Lock className="h-8 w-8 text-purple-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-on-surface">Beta Access Only</h3>
                    <p className="text-on-surface-variant max-w-md mx-auto">
                      The Community Forum is currently in beta and only accessible to admin users.
                      We're working on making it available to everyone soon!
                    </p>
                  </div>
                )}
              </TabsContent>
            </CardContent>
          </Tabs>
        </Card>
      </div>
    </div>
  );
}