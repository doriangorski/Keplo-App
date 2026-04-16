import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Briefcase, 
  Users, 
  Calendar, 
  ExternalLink, 
  Search,
  Image,
  FileText,
  Eye,
  BarChart3,
  Crown,
  RefreshCw
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';

interface DesignBrief {
  id: number;
  userId: string;
  analysisId: number;
  title: string;
  summary: string;
  productTitle: string;
  productImageUrl: string;
  asin: string;
  shareId: string;
  isShared: boolean;
  createdAt: string;
  updatedAt: string;
  userEmail?: string;
  userFirstName?: string;
  userLastName?: string;
  userIsAiClubMember?: boolean;
}

interface BriefElement {
  id: number;
  briefId: number;
  elementType: string;
  elementIndex: number;
  title: string;
  description: string;
  uploadedImageUrl: string;
  aiImageDirection: string;
  createdAt: string;
}

interface User {
  email: string;
  firstName: string;
  lastName: string;
  isAiClubMember?: boolean;
}

interface BriefDetails {
  brief: DesignBrief;
  elements: BriefElement[];
  feedback: any[];
  user: User;
}

export default function AdminDesignBriefs() {
  const [selectedBrief, setSelectedBrief] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [syncingBriefId, setSyncingBriefId] = useState<number | null>(null);
  const { toast } = useToast();

  const handleSyncDirections = async (brief: DesignBrief) => {
    setSyncingBriefId(brief.id);
    try {
      const userData = queryClient.getQueryData(["/api/auth/user"]) as any;
      const authHeaders = userData?.authToken ? { 'Authorization': `Bearer ${userData.authToken}` } : {};
      
      const response = await fetch(`/api/admin/design-briefs/${brief.id}/sync-directions`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
      });
      
      const result = await response.json();
      
      if (response.ok && result.success) {
        toast({
          title: "Sync Complete",
          description: result.message || `Successfully synced creative directions`,
        });
      } else {
        toast({
          title: "Sync Failed",
          description: result.message || "Failed to sync creative directions",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "An unexpected error occurred",
        variant: "destructive",
      });
    } finally {
      setSyncingBriefId(null);
    }
  };

  const { data: briefs, isLoading } = useQuery({
    queryKey: ['/api/admin/design-briefs'],
    queryFn: async () => {
      // Get auth headers for Zapier users
      const userData = queryClient.getQueryData(["/api/auth/user"]) as any;
      const authHeaders = userData?.authToken ? { 'Authorization': `Bearer ${userData.authToken}` } : {};
      
      const response = await fetch('/api/admin/design-briefs', {
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
      });
      if (!response.ok) throw new Error('Failed to fetch design briefs');
      return response.json() as Promise<DesignBrief[]>;
    }
  });

  const { data: briefDetails } = useQuery({
    queryKey: ['/api/admin/design-briefs', selectedBrief],
    queryFn: async () => {
      // Get auth headers for Zapier users
      const userData = queryClient.getQueryData(["/api/auth/user"]) as any;
      const authHeaders = userData?.authToken ? { 'Authorization': `Bearer ${userData.authToken}` } : {};
      
      const response = await fetch(`/api/admin/design-briefs/${selectedBrief}`, {
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
      });
      if (!response.ok) throw new Error('Failed to fetch brief details');
      return response.json() as Promise<BriefDetails>;
    },
    enabled: !!selectedBrief
  });

  const filteredBriefs = briefs?.filter(brief =>
    brief.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    brief.asin.toLowerCase().includes(searchTerm.toLowerCase()) ||
    brief.productTitle?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    brief.userEmail?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    `${brief.userFirstName} ${brief.userLastName}`.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  const briefStats = {
    total: briefs?.length || 0,
    shared: briefs?.filter(b => b.isShared).length || 0,
    thisWeek: briefs?.filter(b => {
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      return new Date(b.createdAt) > weekAgo;
    }).length || 0
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Design Brief Management</h1>
          <p className="text-on-surface-variant mt-1">View and manage all user design briefs</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="keplo-card-dark">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-on-surface">Total Briefs</CardTitle>
            <Briefcase className="h-4 w-4 text-keplo-yellow" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{briefStats.total}</div>
          </CardContent>
        </Card>

        <Card className="keplo-card-dark">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-on-surface">Shared Briefs</CardTitle>
            <ExternalLink className="h-4 w-4 text-keplo-yellow" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{briefStats.shared}</div>
          </CardContent>
        </Card>

        <Card className="keplo-card-dark">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-on-surface">This Week</CardTitle>
            <Calendar className="h-4 w-4 text-keplo-yellow" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{briefStats.thisWeek}</div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="keplo-tabs">
          <TabsTrigger value="overview" className="keplo-tab">Overview</TabsTrigger>
          <TabsTrigger value="details" className="keplo-tab">Brief Details</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          {/* Search */}
          <Card className="keplo-card-dark">
            <CardContent className="pt-6">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-on-surface-variant" />
                <input
                  type="text"
                  placeholder="Search briefs by title, ASIN, product, or user email..."
                  className="w-full pl-10 pr-4 py-2 bg-surface-low border border-surface-bright rounded-md text-white placeholder-on-surface-variant focus:ring-2 focus:ring-keplo-yellow focus:border-transparent"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </CardContent>
          </Card>

          {/* Briefs List */}
          <Card className="keplo-card-dark">
            <CardHeader>
              <CardTitle className="text-white">All Design Briefs</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-center py-8 text-on-surface-variant">Loading design briefs...</div>
              ) : filteredBriefs.length === 0 ? (
                <div className="text-center py-8 text-on-surface-variant">No design briefs found</div>
              ) : (
                <div className="space-y-4">
                  {filteredBriefs.map((brief) => (
                    <div
                      key={brief.id}
                      className="p-4 bg-surface-low rounded-lg hover:bg-surface-low transition-colors"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="font-semibold text-white">{brief.title}</h3>
                            <Badge variant="outline" className="text-xs">
                              ID: {brief.id}
                            </Badge>
                            {brief.isShared && (
                              <Badge className="bg-keplo-yellow text-black">Shared</Badge>
                            )}
                          </div>
                          
                          {/* User Email Display */}
                          <div className="mb-3">
                            <span className="text-on-surface-variant text-sm">User:</span>
                            <div className="flex items-center gap-2">
                              <p className="text-keplo-yellow font-medium">
                                {brief.userEmail || 'Unknown User'}
                                {brief.userFirstName && brief.userLastName && 
                                  <span className="text-on-surface ml-2">
                                    ({brief.userFirstName} {brief.userLastName})
                                  </span>
                                }
                              </p>
                              {brief.userIsAiClubMember && (
                                <Badge className="bg-gradient-to-r from-keplo-accent to-keplo-accent text-black text-xs font-semibold">
                                  <Crown className="h-3 w-3 mr-1" />
                                  Conversion Club
                                </Badge>
                              )}
                            </div>
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                            <div>
                              <span className="text-on-surface-variant">Product:</span>
                              <p className="text-white truncate">{brief.productTitle || brief.asin}</p>
                            </div>
                            <div>
                              <span className="text-on-surface-variant">ASIN:</span>
                              <p className="text-white">{brief.asin}</p>
                            </div>
                            <div>
                              <span className="text-on-surface-variant">Analysis:</span>
                              <p className="text-white">#{brief.analysisId}</p>
                            </div>
                            <div>
                              <span className="text-on-surface-variant">Created:</span>
                              <p className="text-white">{format(new Date(brief.createdAt), 'MMM dd, yyyy')}</p>
                            </div>
                          </div>
                        </div>

                        <div className="flex gap-2 ml-4">
                          <Button
                            size="sm"
                            onClick={() => handleSyncDirections(brief)}
                            disabled={syncingBriefId === brief.id}
                            variant="blue"
                          >
                            <RefreshCw className={`h-4 w-4 mr-1 ${syncingBriefId === brief.id ? 'animate-spin' : ''}`} />
                            Sync Directions
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => window.open(`/design-briefs/${brief.id}`, '_blank')}
                            variant="accent"
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            View Brief
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="details" className="space-y-4">
          {selectedBrief ? (
            briefDetails ? (
              <div className="space-y-6">
                {/* Brief Header */}
                <Card className="keplo-card-dark">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                      <Briefcase className="h-5 w-5" />
                      {briefDetails.brief.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-3">
                        <div>
                          <span className="text-on-surface-variant text-sm">User:</span>
                          <div className="flex items-center gap-2">
                            <p className="text-white">{briefDetails.user?.email || 'Unknown'}</p>
                            {briefDetails.user?.isAiClubMember && (
                              <Badge className="bg-gradient-to-r from-keplo-accent to-keplo-accent text-black text-xs font-semibold">
                                <Crown className="h-3 w-3 mr-1" />
                                Conversion Club
                              </Badge>
                            )}
                          </div>
                        </div>
                        <div>
                          <span className="text-on-surface-variant text-sm">Product:</span>
                          <p className="text-white">{briefDetails.brief.productTitle}</p>
                        </div>
                        <div>
                          <span className="text-on-surface-variant text-sm">ASIN:</span>
                          <p className="text-white">{briefDetails.brief.asin}</p>
                        </div>
                        <div>
                          <span className="text-on-surface-variant text-sm">Analysis ID:</span>
                          <p className="text-white">#{briefDetails.brief.analysisId}</p>
                        </div>
                      </div>
                      <div className="space-y-3">
                        <div>
                          <span className="text-on-surface-variant text-sm">Created:</span>
                          <p className="text-white">{format(new Date(briefDetails.brief.createdAt), 'PPP')}</p>
                        </div>
                        <div>
                          <span className="text-on-surface-variant text-sm">Status:</span>
                          <Badge className={briefDetails.brief.isShared ? "bg-keplo-yellow text-black" : "bg-surface-high"}>
                            {briefDetails.brief.isShared ? 'Shared' : 'Private'}
                          </Badge>
                        </div>
                        {briefDetails.brief.isShared && (
                          <div>
                            <span className="text-on-surface-variant text-sm">Share URL:</span>
                            <p className="text-white text-sm break-all">
                              /shared-brief/{briefDetails.brief.shareId}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    {briefDetails.brief.summary && (
                      <div>
                        <span className="text-on-surface-variant text-sm">AI Summary:</span>
                        <p className="text-white mt-1 text-sm leading-relaxed">
                          {briefDetails.brief.summary}
                        </p>
                      </div>
                    )}
                    
                    {/* Admin Actions */}
                    <div className="flex gap-3 pt-4 border-t border-surface-bright">
                      <Button
                        onClick={() => window.open(`/design-briefs/${briefDetails.brief.id}`, '_blank')}
                        variant="accent"
                      >
                        <ExternalLink className="h-4 w-4 mr-2" />
                        Access Brief Dashboard
                      </Button>
                      
                      {briefDetails.brief.isShared && (
                        <Button
                          variant="blue"
                          onClick={() => window.open(`/shared-brief/${briefDetails.brief.shareId}`, '_blank')}
                        >
                          <Eye className="h-4 w-4 mr-2" />
                          View Shared Brief
                        </Button>
                      )}
                      
                      <Button
                        variant="blue"
                        onClick={() => window.open(`/analysis/${briefDetails.brief.analysisId}`, '_blank')}
                      >
                        <BarChart3 className="h-4 w-4 mr-2" />
                        View Analysis
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* Brief Elements */}
                <Card className="keplo-card-dark">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                      <Image className="h-5 w-5" />
                      Brief Elements ({briefDetails.elements.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {briefDetails.elements.map((element) => (
                        <div key={element.id} className="p-4 bg-surface-low rounded-lg">
                          <div className="flex items-start justify-between mb-3">
                            <div>
                              <h4 className="font-medium text-white">{element.title}</h4>
                              <Badge variant="outline" className="mt-1">
                                {element.elementType.replace('_', ' ')} #{element.elementIndex}
                              </Badge>
                            </div>
                          </div>
                          
                          {element.description && (
                            <p className="text-on-surface text-sm mb-3">{element.description}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <div className="text-center py-8 text-on-surface-variant">Loading brief details...</div>
            )
          ) : (
            <Card className="keplo-card-dark">
              <CardContent className="text-center py-12">
                <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-on-surface-variant">Select a design brief from the overview to view details</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}