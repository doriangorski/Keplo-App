import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { queryClient } from "@/lib/queryClient";
import { Navigation } from "@/components/layout/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";
import { FileText, Eye, Share, Plus, Calendar, Package } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface DesignBrief {
  id: number;
  title: string;
  summary: string;
  productTitle?: string;
  productImageUrl?: string;
  asin?: string;
  isShared: boolean;
  shareId?: string;
  createdAt: string;
  analysisId: number;
}

export default function DesignBriefsPage() {
  const { user } = useAuth();

  const { data: briefsResponse, isLoading } = useQuery({
    queryKey: ['/api/design-briefs'],
    enabled: !!user,
    queryFn: async () => {
      // Get auth headers for Zapier users
      const userData = queryClient.getQueryData(["/api/auth/user"]) as any;
      const authHeaders = userData?.authToken ? { 'Authorization': `Bearer ${userData.authToken}` } : {};
      
      const response = await fetch('/api/design-briefs', {
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
      });
      if (!response.ok) {
        throw new Error('Failed to fetch design briefs');
      }
      return response.json();
    },
  });

  const briefs = (briefsResponse as any)?.briefs || [];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <Navigation />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse space-y-8">
            <div className="h-8 bg-surface-bright rounded w-1/3" />
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-64 bg-surface-bright rounded" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navigation />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white">Design Briefs</h1>
            <p className="text-on-surface-variant">
              Manage your design briefs and collaborate with designers
            </p>
          </div>
          <Button asChild>
            <Link href="/">
              <Plus className="w-4 h-4 mr-2" />
              Create New Brief
            </Link>
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="bg-surface-high/50">
            <CardContent className="p-6">
              <div className="flex items-center">
                <FileText className="w-8 h-8 text-blue-400" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-on-surface">Total Briefs</p>
                  <p className="text-2xl font-bold text-white">{briefs.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-surface-high/50">
            <CardContent className="p-6">
              <div className="flex items-center">
                <Share className="w-8 h-8 text-green-400" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-on-surface">Shared Briefs</p>
                  <p className="text-2xl font-bold text-white">
                    {briefs.filter((b: DesignBrief) => b.isShared).length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-surface-high/50">
            <CardContent className="p-6">
              <div className="flex items-center">
                <Calendar className="w-8 h-8 text-purple-400" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-on-surface">This Month</p>
                  <p className="text-2xl font-bold text-white">
                    {briefs.filter((b: DesignBrief) => {
                      const briefDate = new Date(b.createdAt);
                      const now = new Date();
                      return briefDate.getMonth() === now.getMonth() && 
                             briefDate.getFullYear() === now.getFullYear();
                    }).length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Design Briefs Grid */}
        {briefs.length === 0 ? (
          <Card className="bg-surface-high/50">
            <CardContent className="p-12 text-center">
              <FileText className="w-12 h-12 text-on-surface-variant mx-auto mb-4" />
              <h3 className="text-lg font-medium text-white mb-2">No Design Briefs Yet</h3>
              <p className="text-on-surface mb-6">
                Create your first design brief from a completed analysis to get started.
              </p>
              <Button asChild>
                <Link href="/">
                  <Plus className="w-4 h-4 mr-2" />
                  Browse Analyses
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {briefs.map((brief: DesignBrief) => (
              <Card key={brief.id} className="bg-surface-high/50 hover:shadow-lg transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      {brief.productImageUrl && (
                        <img
                          src={brief.productImageUrl}
                          alt={brief.productTitle || brief.asin}
                          className="w-12 h-12 rounded-md object-cover border flex-shrink-0"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <CardTitle className="text-lg truncate">{brief.title}</CardTitle>
                        <p className="text-sm text-muted-foreground truncate">
                          {brief.productTitle || brief.asin}
                        </p>
                      </div>
                    </div>
                    {(brief as any).pushedFromEmail && (
                      <Badge className="ml-2 flex-shrink-0 border-blue-400/50 bg-blue-950/30 text-blue-300">
                        Shared by {(brief as any).pushedFromEmail.split('@')[0]}
                      </Badge>
                    )}
                    {brief.isShared && (
                      <Badge variant="secondary" className="ml-2 flex-shrink-0">
                        <Share className="w-3 h-3 mr-1" />
                        Shared
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                
                <CardContent className="pt-0">
                  <p className="text-sm text-on-surface-variant mb-4 line-clamp-3">
                    {brief.summary.substring(0, 150)}...
                  </p>
                  
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mb-4">
                    <Calendar className="w-3 h-3" />
                    {formatDistanceToNow(new Date(brief.createdAt), { addSuffix: true })}
                  </div>
                  
                  <div className="flex gap-2">
                    <Button size="sm" asChild className="flex-1 bg-green-600 hover:bg-green-700 text-white">
                      <Link href={`/design-briefs/${brief.id}`}>
                        <Eye className="w-3 h-3 mr-1" />
                        View Brief
                      </Link>
                    </Button>
                    
                    <Button size="sm" variant="outline" asChild>
                      <Link href={`/analysis/${brief.analysisId}`}>
                        <Package className="w-3 h-3 mr-1" />
                        Analysis
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}