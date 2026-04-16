import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Navigation } from "./navigation";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { apiRequest } from "@/lib/queryClient";
import {
  LayoutDashboard,
  Send,
  FileText,
  MessageSquare,
  BookOpen,
  Megaphone,
  Settings,
  Bell,
  CreditCard,
  Crown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

const CC_NAV_ITEMS = [
  { href: "/cc/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/cc/submit", label: "Submit ASIN", icon: Send },
  { href: "/cc/reports", label: "Reports", icon: FileText },
  { href: "/cc/community", label: "Community", icon: MessageSquare },
  { href: "/cc/resources", label: "Resources", icon: BookOpen },
  { href: "/cc/news", label: "News", icon: Megaphone },
  { href: "/cc/settings", label: "Settings", icon: Settings },
];

function isActiveRoute(location: string, href: string): boolean {
  if (href === "/cc/dashboard") {
    return location === "/cc/dashboard";
  }
  if (href === "/cc/community") {
    return location.startsWith("/cc/community");
  }
  if (href === "/cc/reports") {
    return location.startsWith("/cc/reports");
  }
  return location.startsWith(href);
}

function SidebarNotificationBell() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const { data: unreadData } = useQuery<{ count: number }>({
    queryKey: ["/api/cc/notifications/unread-count"],
    refetchInterval: 30000,
  });

  const { data: notifications = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/cc/notifications"],
    enabled: open,
  });

  const unreadCount = unreadData?.count || 0;

  const markRead = async (id: number) => {
    try {
      await apiRequest("POST", `/api/cc/notifications/${id}/read`);
      queryClient.invalidateQueries({ queryKey: ["/api/cc/notifications"] });
      queryClient.invalidateQueries({ queryKey: ["/api/cc/notifications/unread-count"] });
    } catch (e) {}
  };

  const markAllRead = async () => {
    try {
      await apiRequest("POST", "/api/cc/notifications/mark-all-read");
      queryClient.invalidateQueries({ queryKey: ["/api/cc/notifications"] });
      queryClient.invalidateQueries({ queryKey: ["/api/cc/notifications/unread-count"] });
    } catch (e) {}
  };

  const getNotificationLink = (n: any): string => {
    switch (n.referenceType) {
      case "report": return `/cc/reports/${n.referenceId}`;
      case "forum_post": return `/cc/community/post/${n.referenceId}`;
      case "announcement": return "/cc/news";
      case "resource": return "/cc/resources";
      default: return "/cc/dashboard";
    }
  };

  const timeAgo = (date: string) => {
    const diff = Date.now() - new Date(date).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="relative h-9 w-9 rounded-full">
          <Bell className="w-4 h-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] text-white font-bold">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="start" side="right">
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <h4 className="text-sm font-semibold">Notifications</h4>
          {unreadCount > 0 && (
            <Button variant="ghost" size="sm" className="text-xs h-7" onClick={markAllRead}>
              Mark all read
            </Button>
          )}
        </div>
        <ScrollArea className="max-h-[360px]">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin w-5 h-5 border-2 border-primary border-t-transparent rounded-full" />
            </div>
          ) : notifications.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              No notifications yet
            </div>
          ) : (
            <div>
              {notifications.slice(0, 20).map((n: any) => (
                <a
                  key={n.id}
                  href={getNotificationLink(n)}
                  className={`block px-4 py-3 hover:bg-muted/50 transition-colors border-b last:border-b-0 ${!n.isRead ? "bg-primary/5" : ""}`}
                  onClick={() => { if (!n.isRead) markRead(n.id); setOpen(false); }}
                >
                  <div className="flex items-start gap-2">
                    {!n.isRead && <span className="mt-1.5 h-2 w-2 rounded-full bg-primary flex-shrink-0" />}
                    <div className={`flex-1 min-w-0 ${n.isRead ? "ml-4" : ""}`}>
                      <p className="text-sm font-medium truncate">{n.title}</p>
                      {n.message && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{n.message}</p>}
                      <p className="text-xs text-muted-foreground mt-1">{timeAgo(n.createdAt)}</p>
                    </div>
                  </div>
                </a>
              ))}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}

interface CcLayoutProps {
  children: React.ReactNode;
}

export default function CcLayout({ children }: CcLayoutProps) {
  const [location] = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  const { data: dashboard } = useQuery({
    queryKey: ["/api/cc/dashboard"],
  });

  const credits = (dashboard as any)?.membership?.credits ?? 0;

  return (
    <div className="min-h-screen keplo-bg-gradient">
      <Navigation />

      <div className="hidden md:flex">
        <aside
          className={`sticky top-16 h-[calc(100vh-4rem)] flex-shrink-0 border-r border-surface-bright bg-surface-low/50 transition-all duration-200 ${
            collapsed ? "w-16" : "w-60"
          }`}
        >
          <div className="flex flex-col h-full">
            <div className={`p-4 pb-3 border-b border-surface-bright ${collapsed ? "items-center" : ""}`}>
              <div className={`flex items-center ${collapsed ? "justify-center" : "justify-between"} mb-4`}>
                {!collapsed && (
                  <div className="flex items-center gap-2">
                    <Crown className="w-5 h-5 text-keplo-accent" />
                    <span className="text-sm font-semibold text-on-surface">Conversion Club</span>
                  </div>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 w-7 p-0 text-on-surface-variant hover:text-on-surface"
                  onClick={() => setCollapsed(!collapsed)}
                >
                  {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
                </Button>
              </div>

              {!collapsed && (
                <div className="flex items-center gap-2.5 px-3 py-2 rounded-md bg-surface-base">
                  <CreditCard className="w-4 h-4 text-blue-400 flex-shrink-0" />
                  <span className="text-sm text-on-surface-variant">Credits:</span>
                  <span className="text-sm font-bold text-on-surface">{credits}</span>
                </div>
              )}
              {collapsed && (
                <div className="flex justify-center mt-1" title={`Credits: ${credits}`}>
                  <span className="text-xs font-bold text-on-surface bg-surface-base rounded px-1.5 py-0.5">{credits}</span>
                </div>
              )}
            </div>

            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {CC_NAV_ITEMS.map((item) => {
                const active = isActiveRoute(location, item.href);
                const Icon = item.icon;
                return (
                  <Link key={item.href} href={item.href}>
                    <div
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                        active
                          ? "bg-keplo-accent/15 text-keplo-accent border border-keplo-accent/30"
                          : "text-on-surface-variant hover:text-on-surface hover:bg-surface-base"
                      } ${collapsed ? "justify-center px-2" : ""}`}
                      title={collapsed ? item.label : undefined}
                    >
                      <Icon className={`w-4 h-4 flex-shrink-0 ${active ? "text-keplo-accent" : ""}`} />
                      {!collapsed && <span>{item.label}</span>}
                    </div>
                  </Link>
                );
              })}
            </nav>

            <div className={`p-4 border-t border-surface-bright ${collapsed ? "flex justify-center" : ""}`}>
              <SidebarNotificationBell />
            </div>
          </div>
        </aside>

        <main className="flex-1 min-w-0">
          {children}
        </main>
      </div>

      <div className="md:hidden">
        <div className="sticky top-16 z-40 bg-surface-low/95 backdrop-blur-sm border-b border-surface-bright">
          <div className="flex items-center gap-2 px-3 py-2.5 overflow-x-auto scrollbar-hide">
            {CC_NAV_ITEMS.map((item) => {
              const active = isActiveRoute(location, item.href);
              const Icon = item.icon;
              return (
                <Link key={item.href} href={item.href}>
                  <div
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? "bg-keplo-accent/15 text-keplo-accent border border-keplo-accent/30"
                        : "text-on-surface-variant hover:text-on-surface hover:bg-surface-base border border-transparent"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>{item.label}</span>
                  </div>
                </Link>
              );
            })}
            <div className="flex-shrink-0 pl-1">
              <SidebarNotificationBell />
            </div>
          </div>
        </div>

        <main>
          {children}
        </main>
      </div>
    </div>
  );
}
