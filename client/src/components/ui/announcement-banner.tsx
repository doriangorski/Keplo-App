import React, { useState, useEffect } from 'react';
import { AlertTriangle, Info, Megaphone, Zap, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface Announcement {
  id: number;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'critical' | 'update' | 'news';
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

const AnnouncementBanner: React.FC = () => {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [dismissedIds, setDismissedIds] = useState<number[]>([]);

  useEffect(() => {
    fetchAnnouncements();
    
    // Load dismissed announcements from localStorage
    const dismissed = localStorage.getItem('dismissedAnnouncements');
    if (dismissed) {
      setDismissedIds(JSON.parse(dismissed));
    }
  }, []);

  const fetchAnnouncements = async () => {
    try {
      const response = await fetch('/api/announcements');
      if (response.ok) {
        const data = await response.json();
        setAnnouncements(data);
      }
    } catch (error) {
      console.error('Failed to fetch announcements:', error);
    }
  };

  const dismissAnnouncement = (id: number) => {
    const newDismissed = [...dismissedIds, id];
    setDismissedIds(newDismissed);
    localStorage.setItem('dismissedAnnouncements', JSON.stringify(newDismissed));
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'critical':
        return <AlertTriangle className="w-4 h-4" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4" />;
      case 'update':
        return <Zap className="w-4 h-4" />;
      case 'news':
        return <Megaphone className="w-4 h-4" />;
      default:
        return <Info className="w-4 h-4" />;
    }
  };

  const getVariant = (type: string) => {
    switch (type) {
      case 'critical':
        return 'destructive';
      case 'warning':
        return 'destructive';
      default:
        return 'default';
    }
  };

  const getStyles = (type: string) => {
    switch (type) {
      case 'critical':
        return 'border-red-500 bg-red-500/10 text-red-100';
      case 'warning':
        return 'border-keplo-accent bg-keplo-accent/10 text-keplo-accent';
      case 'update':
        return 'border-keplo-yellow bg-keplo-yellow/10 text-keplo-yellow';
      case 'news':
        return 'border-blue-500 bg-blue-500/10 text-blue-100';
      default:
        return 'border-surface-bright bg-surface-high/10 text-on-surface';
    }
  };

  const visibleAnnouncements = announcements.filter(
    announcement => !dismissedIds.includes(announcement.id)
  );

  if (visibleAnnouncements.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2 mb-6">
      {visibleAnnouncements.map((announcement) => (
        <Alert 
          key={announcement.id} 
          className={`${getStyles(announcement.type)} border-l-4`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-start space-x-3">
              {getIcon(announcement.type)}
              <div className="flex-1">
                <h4 className="font-semibold text-sm mb-1">{announcement.title}</h4>
                <AlertDescription className="text-sm opacity-90">
                  {announcement.message}
                </AlertDescription>
              </div>
            </div>
            
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0 opacity-60 hover:opacity-100"
              onClick={() => dismissAnnouncement(announcement.id)}
            >
              <X className="w-3 h-3" />
            </Button>
          </div>
        </Alert>
      ))}
    </div>
  );
};

export default AnnouncementBanner;