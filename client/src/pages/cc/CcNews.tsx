import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import CcLayout from '@/components/layout/CcLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Megaphone, AlertTriangle, Info, Zap } from 'lucide-react';

interface Announcement {
  id: number;
  title: string;
  message: string;
  type: string;
  targetAudience: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export default function CcNews() {
  const { data: announcements = [], isLoading } = useQuery<Announcement[]>({
    queryKey: ['/api/cc/news'],
  });

  useEffect(() => {
    apiRequest('POST', '/api/cc/mark-seen').catch(() => {});
    queryClient.invalidateQueries({ queryKey: ['/api/cc/whats-new'] });
  }, []);

  const getIcon = (type: string) => {
    switch (type) {
      case 'critical': return <AlertTriangle className="w-5 h-5 text-red-500" />;
      case 'warning': return <AlertTriangle className="w-5 h-5 text-keplo-accent" />;
      case 'update': return <Zap className="w-5 h-5 text-keplo-yellow" />;
      case 'news': return <Megaphone className="w-5 h-5 text-blue-500" />;
      default: return <Info className="w-5 h-5 text-muted-foreground" />;
    }
  };

  const getTypeBadgeColor = (type: string) => {
    switch (type) {
      case 'critical': return 'bg-red-500/20 text-red-300 border-red-500/30';
      case 'warning': return 'bg-keplo-accent/20 text-keplo-accent border-keplo-accent/30';
      case 'update': return 'bg-keplo-yellow/20 text-keplo-yellow border-keplo-yellow/30';
      case 'news': return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
      default: return 'bg-surface-high/20 text-on-surface border-surface-bright/30';
    }
  };

  return (
    <CcLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-foreground mb-2">What's New</h1>
          <p className="text-on-surface-variant">Latest announcements for Conversion Club members</p>
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-on-surface-variant">Loading announcements...</div>
        ) : announcements.length === 0 ? (
          <div className="text-center py-12">
            <Megaphone className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-on-surface-variant">No announcements yet</p>
            <p className="text-sm text-muted-foreground mt-1">Check back later for updates</p>
          </div>
        ) : (
          <div className="space-y-5">
            {announcements.map((announcement) => (
              <Card key={announcement.id} className="bg-surface-low/50 border-surface-bright">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-3">
                    {getIcon(announcement.type)}
                    <CardTitle className="text-foreground text-lg flex-1">{announcement.title}</CardTitle>
                    <Badge className={getTypeBadgeColor(announcement.type)}>{announcement.type}</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-on-surface mb-4 whitespace-pre-wrap leading-relaxed">{announcement.message}</p>
                  <p className="text-sm text-muted-foreground">
                    {new Date(announcement.createdAt).toLocaleDateString('en-US', {
                      month: 'long', day: 'numeric', year: 'numeric'
                    })}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </CcLayout>
  );
}
