import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useAccountContext } from "@/contexts/AccountContext";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { LogOut, Settings, User, Shield, Mail, CreditCard, Menu, X, UserPlus, Camera, Coins, DollarSign, HelpCircle, Zap, Repeat, ChevronDown, Check, Archive, FolderOpen, BookOpen, Megaphone, MessageSquare, Bell, Crown, Sun, Moon } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { Link, useLocation } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import keploLogo from "@assets/Profile Picture Circle_1750447992040.png";
import keploLogoLight from "@assets/Profile_Picture_Circle_1775555388018.png";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { rateLimitHandler } from "@/utils/rate-limit-handler";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { apiRequest } from "@/lib/queryClient";

function NotificationBell() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const { data: unreadData } = useQuery<{ count: number }>({
    queryKey: ['/api/cc/notifications/unread-count'],
    refetchInterval: 30000,
  });

  const { data: notifications = [], isLoading } = useQuery<any[]>({
    queryKey: ['/api/cc/notifications'],
    enabled: open,
  });

  const unreadCount = unreadData?.count || 0;

  const markRead = async (id: number) => {
    try {
      await apiRequest('POST', `/api/cc/notifications/${id}/read`);
      queryClient.invalidateQueries({ queryKey: ['/api/cc/notifications'] });
      queryClient.invalidateQueries({ queryKey: ['/api/cc/notifications/unread-count'] });
    } catch (e) { /* silent */ }
  };

  const markAllRead = async () => {
    try {
      await apiRequest('POST', '/api/cc/notifications/mark-all-read');
      queryClient.invalidateQueries({ queryKey: ['/api/cc/notifications'] });
      queryClient.invalidateQueries({ queryKey: ['/api/cc/notifications/unread-count'] });
    } catch (e) { /* silent */ }
  };

  const getNotificationLink = (n: any): string => {
    switch (n.referenceType) {
      case 'report': return `/cc/reports/${n.referenceId}`;
      case 'forum_post': return `/forum/post/${n.referenceId}`;
      case 'announcement': return '/cc/news';
      case 'resource': return '/cc/resources';
      default: return '/cc/dashboard';
    }
  };

  const timeAgo = (date: string) => {
    const diff = Date.now() - new Date(date).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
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
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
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
                  className={`block px-4 py-3 hover:bg-muted/50 transition-colors border-b last:border-b-0 ${!n.isRead ? 'bg-primary/5' : ''}`}
                  onClick={() => { if (!n.isRead) markRead(n.id); setOpen(false); }}
                >
                  <div className="flex items-start gap-2">
                    {!n.isRead && <span className="mt-1.5 h-2 w-2 rounded-full bg-primary flex-shrink-0" />}
                    <div className={`flex-1 min-w-0 ${n.isRead ? 'ml-4' : ''}`}>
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

function WhatsNewDot() {
  const { data } = useQuery<{ newResources: number; newAnnouncements: number }>({
    queryKey: ['/api/cc/whats-new'],
    refetchInterval: 60000,
  });
  const total = (data?.newResources || 0) + (data?.newAnnouncements || 0);
  if (total === 0) return null;
  return (
    <span className="ml-auto flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] text-white font-bold">
      {total > 9 ? '9+' : total}
    </span>
  );
}

interface NavigationProps {}

function ThemeToggle() {
  const { theme, toggleTheme, forceDark } = useTheme();
  if (forceDark) return null;
  return (
    <Button
      variant="ghost"
      size="sm"
      className="h-9 w-9 rounded-full"
      onClick={toggleTheme}
      aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
    >
      {theme === "dark" ? (
        <Sun className="w-4 h-4 transition-transform duration-300" />
      ) : (
        <Moon className="w-4 h-4 transition-transform duration-300" />
      )}
    </Button>
  );
}

export function Navigation({}: NavigationProps) {
  const { user, isAuthenticated } = useAuth();
  const { viewingAs, teamOwnerInfo, isTeamMember, setViewingAs } = useAccountContext();
  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const [location] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [helpDialogOpen, setHelpDialogOpen] = useState(false);
  const [helpForm, setHelpForm] = useState({
    subject: '',
    message: '',
    email: user?.email || ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const { data: projectFolders = [] } = useQuery({
    queryKey: ["/api/project-folders", { viewingAs }],
    enabled: isAuthenticated,
  });
  const archivedFolders = (projectFolders as any[]).filter((f: any) => f.archived);

  const handleUnarchiveFolder = async (folderId: number) => {
    try {
      const res = await fetch(`/api/project-folders/${folderId}/unarchive`, { method: 'POST', credentials: 'include' });
      if (res.ok) {
        rateLimitHandler.clearCache("project-folders");
        queryClient.invalidateQueries({ queryKey: ["/api/project-folders"] });
        toast({ title: "Folder Restored", description: "The folder has been moved back to your dashboard." });
      } else {
        toast({ title: "Restore Failed", description: "Could not restore the folder. Please try again.", variant: "destructive" });
      }
    } catch {
      toast({ title: "Restore Failed", description: "Could not restore the folder. Please try again.", variant: "destructive" });
    }
  };

  const handleHelpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/support/send-message', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          subject: helpForm.subject,
          message: helpForm.message,
          userEmail: user?.email || helpForm.email,
          userName: `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'Anonymous User'
        }),
      });

      if (response.ok) {
        toast({
          title: "Message sent successfully",
          description: "Our support team will get back to you soon.",
        });
        setHelpForm({ subject: '', message: '', email: user?.email || '' });
        setHelpDialogOpen(false);
      } else {
        throw new Error('Failed to send message');
      }
    } catch (error) {
      console.error('Support message error:', error);
      toast({
        title: "Failed to send message",
        description: "Please try again or contact support directly at support@keplo.com",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = async () => {
    try {
      console.log("🚪 Starting logout process...");
      
      // Clear all cached data first
      queryClient.clear();
      
      // Remove auth data immediately from cache
      queryClient.setQueryData(["/api/auth/user"], null);
      
      // Clear local and session storage
      if (typeof localStorage !== 'undefined') {
        localStorage.clear();
      }
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.clear();
      }
      
      console.log("🌐 Making logout request...");
      
      // Make logout request with enhanced error handling
      const response = await fetch("/api/logout", {
        method: "GET",
        credentials: "include",
        headers: {
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache'
        }
      });
      
      console.log("📡 Logout response:", response.status, response.statusText);
      
      if (response.ok) {
        const result = await response.json();
        console.log("✅ Logout successful:", result.message);
      } else {
        console.warn("⚠️ Logout request failed:", response.status, response.statusText);
      }
      
    } catch (error) {
      console.error("❌ Logout error:", error);
    } finally {
      // Always redirect regardless of API response
      console.log("🔄 Redirecting to home page...");
      
      // Use multiple methods to ensure redirect works
      try {
        window.location.replace("/");
      } catch (replaceError) {
        console.warn("Replace failed, using href fallback");
        window.location.href = "/";
      }
    }
  };

  return (
    <nav className="keplo-nav sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <Link href="/" className="flex items-center">
              <img 
                src={theme === 'dark' ? keploLogo : keploLogoLight} 
                alt="Keplo Logo" 
                className="w-8 h-8"
              />
              <span className="ml-3 text-xl font-bold keplo-text-primary">
                Keplo
              </span>
            </Link>
          </div>

          <div className="flex items-center space-x-6">
            {!isAuthenticated ? (
              <>
                {/* Desktop Navigation */}
                <div className="hidden md:flex items-center space-x-8">
                  <a 
                    href="#features" 
                    className="text-on-surface-variant hover:text-on-surface px-3 py-2 text-sm font-medium transition-colors"
                    onClick={(e) => {
                      e.preventDefault();
                      const element = document.getElementById('features');
                      element?.scrollIntoView({ behavior: 'smooth' });
                    }}
                  >
                    Features
                  </a>
                  <a 
                    href="#how-it-works" 
                    className="text-on-surface-variant hover:text-on-surface px-3 py-2 text-sm font-medium transition-colors"
                    onClick={(e) => {
                      e.preventDefault();
                      const element = document.getElementById('how-it-works');
                      element?.scrollIntoView({ behavior: 'smooth' });
                    }}
                  >
                    How it Works
                  </a>
                  <a 
                    href="#pricing" 
                    className="text-on-surface-variant hover:text-on-surface px-3 py-2 text-sm font-medium transition-colors"
                    onClick={(e) => {
                      e.preventDefault();
                      const element = document.getElementById('pricing');
                      element?.scrollIntoView({ behavior: 'smooth' });
                    }}
                  >
                    Pricing
                  </a>

                  <ThemeToggle />

                  <Button 
                    variant="accent"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      window.location.href = '/api/login';
                    }}
                  >
                    Login
                  </Button>
                </div>

                {/* Mobile Login Button + Menu */}
                <div className="md:hidden flex items-center space-x-3">
                  <ThemeToggle />
                  <Button
                    variant="accent"
                    className="px-4 py-2 text-sm"
                    onClick={() => window.location.href = '/api/login'}
                  >
                    Login
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                    className="p-2 text-on-surface-variant hover:text-on-surface"
                    aria-label="Toggle menu"
                  >
                    {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                    <span className="sr-only">Toggle menu</span>
                  </Button>
                </div>
              </>
            ) : (
              <div className="flex items-center space-x-4">
                {user?.isAdmin && (
                  <Button variant="ghost" size="sm" asChild>
                    <Link href="/cc/dashboard">
                      <Crown className="w-4 h-4 mr-2" />
                      Conversion Club
                    </Link>
                  </Button>
                )}
                {user?.isAdmin && (
                  <Button variant="ghost" size="sm" asChild>
                    <Link href="/admin">
                      <Shield className="w-4 h-4 mr-2" />
                      Admin
                    </Link>
                  </Button>
                )}

                <ThemeToggle />

                {isTeamMember && location === '/' && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="h-8 px-3 text-on-surface-variant hover:text-on-surface hover:bg-surface-bright"
                      >
                        <Repeat className="w-4 h-4 mr-2" />
                        <span className="text-sm">
                          Switch Accounts
                        </span>
                        <ChevronDown className="w-3 h-3 ml-2" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-56" align="end">
                      <div className="px-2 py-1.5 text-xs text-muted-foreground font-medium">
                        Switch Accounts
                      </div>
                      <DropdownMenuItem 
                        className="cursor-pointer"
                        onSelect={() => {
                          setViewingAs('self');
                        }}
                      >
                        <User className="mr-2 h-4 w-4" />
                        <div className="flex-1 min-w-0">
                          <div>My Account</div>
                          <div className="text-xs text-muted-foreground truncate">{user?.email}</div>
                        </div>
                        {viewingAs === 'self' && <Check className="ml-2 h-4 w-4 text-keplo-accent" />}
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        className="cursor-pointer"
                        onSelect={() => {
                          setViewingAs('team_owner');
                        }}
                      >
                        <Shield className="mr-2 h-4 w-4" />
                        <div className="flex-1 min-w-0">
                          <div className="truncate">{teamOwnerInfo?.firstName} {teamOwnerInfo?.lastName}</div>
                          <div className="text-xs text-muted-foreground truncate">{teamOwnerInfo?.email}</div>
                        </div>
                        {viewingAs === 'team_owner' && <Check className="ml-2 h-4 w-4 text-keplo-accent" />}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
                
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="relative h-11 w-11 sm:h-8 sm:w-8 rounded-full">
                      <Avatar className="h-11 w-11 sm:h-8 sm:w-8">
                        <AvatarImage 
                          src={user?.profileImageUrl ?? undefined} 
                          alt={`${user?.firstName} ${user?.lastName}`} 
                        />
                        <AvatarFallback>
                          {user?.firstName?.[0]}{user?.lastName?.[0]}
                        </AvatarFallback>
                      </Avatar>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-56" align="end">
                    <div className="flex items-center justify-start gap-2 p-2">
                      <div className="flex flex-col space-y-1 leading-none">
                        <p className="font-medium">
                          {user?.firstName} {user?.lastName}
                        </p>
                        <p className="w-[200px] truncate text-sm text-muted-foreground">
                          {user?.email}
                        </p>
                        {user?.isAdmin && user?.isAiClubMember && (
                          <p className="text-xs text-primary font-medium">
                            Conversion Club Member
                          </p>
                        )}
                      </div>
                    </div>
                    <DropdownMenuItem asChild>
                      <Link href="/" className="cursor-pointer">
                        <User className="mr-2 h-4 w-4" />
                        Dashboard
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/buy-tokens" className="cursor-pointer">
                        <DollarSign className="mr-2 h-4 w-4" />
                        Buy Credits
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/payment-history" className="cursor-pointer">
                        <CreditCard className="mr-2 h-4 w-4" />
                        Payment History
                      </Link>
                    </DropdownMenuItem>

                    <DropdownMenuItem asChild>
                      <Link href="/user-settings" className="cursor-pointer">
                        <Settings className="mr-2 h-4 w-4" />
                        User Settings
                      </Link>
                    </DropdownMenuItem>
                    {user?.isAdmin && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem asChild>
                          <Link href="/cc/dashboard" className="cursor-pointer">
                            <Crown className="mr-2 h-4 w-4" />
                            Conversion Club
                          </Link>
                        </DropdownMenuItem>
                      </>
                    )}

                    {isTeamMember && location === '/' && (
                      <>
                        <DropdownMenuSeparator />
                        <div className="px-2 py-1.5 text-xs text-muted-foreground font-medium">
                          Switch Accounts
                        </div>
                        <DropdownMenuItem 
                          className="cursor-pointer"
                          onSelect={() => {
                            setViewingAs('self');
                          }}
                        >
                          <User className="mr-2 h-4 w-4" />
                          <div className="flex-1 min-w-0">
                            <div>My Account</div>
                            <div className="text-xs text-muted-foreground truncate">{user?.email}</div>
                          </div>
                          {viewingAs === 'self' && <Check className="ml-2 h-4 w-4 text-keplo-accent" />}
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          className="cursor-pointer"
                          onSelect={() => {
                            setViewingAs('team_owner');
                          }}
                        >
                          <Repeat className="mr-2 h-4 w-4" />
                          <div className="flex-1 min-w-0">
                            <div className="truncate">{teamOwnerInfo?.firstName} {teamOwnerInfo?.lastName}</div>
                            <div className="text-xs text-muted-foreground truncate">{teamOwnerInfo?.email}</div>
                          </div>
                          {viewingAs === 'team_owner' && <Check className="ml-2 h-4 w-4 text-keplo-accent" />}
                        </DropdownMenuItem>
                      </>
                    )}
                    
                    <Dialog open={helpDialogOpen} onOpenChange={setHelpDialogOpen}>
                      <DialogTrigger asChild>
                        <DropdownMenuItem 
                          className="cursor-pointer"
                          onSelect={(e) => {
                            e.preventDefault();
                            setHelpDialogOpen(true);
                          }}
                        >
                          <HelpCircle className="mr-2 h-4 w-4" />
                          Help & Support
                        </DropdownMenuItem>
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-[500px]">
                        <DialogHeader>
                          <DialogTitle>Contact Support</DialogTitle>
                        </DialogHeader>
                        <form onSubmit={handleHelpSubmit} className="space-y-4">
                          <div className="space-y-2">
                            <Label htmlFor="email">Email</Label>
                            <Input
                              id="email"
                              type="email"
                              value={helpForm.email}
                              onChange={(e) => setHelpForm(prev => ({ ...prev, email: e.target.value }))}
                              placeholder="your@email.com"
                              required
                              disabled={!!user?.email}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="subject">Subject</Label>
                            <Input
                              id="subject"
                              value={helpForm.subject}
                              onChange={(e) => setHelpForm(prev => ({ ...prev, subject: e.target.value }))}
                              placeholder="Brief description of your issue"
                              required
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="message">Message</Label>
                            <Textarea
                              id="message"
                              value={helpForm.message}
                              onChange={(e) => setHelpForm(prev => ({ ...prev, message: e.target.value }))}
                              placeholder="Please describe your issue in detail..."
                              rows={5}
                              required
                            />
                          </div>
                          <div className="flex justify-end space-x-2">
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => setHelpDialogOpen(false)}
                              disabled={isSubmitting}
                            >
                              Cancel
                            </Button>
                            <Button
                              type="submit"
                              disabled={isSubmitting}
                            >
                              {isSubmitting ? (
                                <>
                                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                                  Sending...
                                </>
                              ) : (
                                'Send Message'
                              )}
                            </Button>
                          </div>
                        </form>
                      </DialogContent>
                    </Dialog>

                    <DropdownMenuSeparator />
                    
                    <DropdownMenuItem 
                      className="cursor-pointer text-red-600 focus:text-red-600"
                      onClick={handleLogout}
                    >
                      <LogOut className="mr-2 h-4 w-4" />
                      Log out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown - Only for unauthenticated users */}
      {!isAuthenticated && mobileMenuOpen && (
        <div className="md:hidden bg-surface-low border-t border-[var(--glass-border)] shadow-lg">
          <div className="px-4 py-6 space-y-4">
            <a 
              href="#features" 
              className="block text-on-surface-variant hover:text-on-surface py-3 text-lg font-medium transition-colors"
              onClick={(e) => {
                e.preventDefault();
                const element = document.getElementById('features');
                element?.scrollIntoView({ behavior: 'smooth' });
                setMobileMenuOpen(false);
              }}
            >
              Features
            </a>
            <a 
              href="#how-it-works" 
              className="block text-on-surface-variant hover:text-on-surface py-3 text-lg font-medium transition-colors"
              onClick={(e) => {
                e.preventDefault();
                const element = document.getElementById('how-it-works');
                element?.scrollIntoView({ behavior: 'smooth' });
                setMobileMenuOpen(false);
              }}
            >
              How it Works
            </a>
            <a 
              href="#pricing" 
              className="block text-on-surface-variant hover:text-on-surface py-3 text-lg font-medium transition-colors"
              onClick={(e) => {
                e.preventDefault();
                const element = document.getElementById('pricing');
                element?.scrollIntoView({ behavior: 'smooth' });
                setMobileMenuOpen(false);
              }}
            >
              Pricing
            </a>
            <div className="pt-4 border-t">
              <Button 
                onClick={() => window.location.href = '/api/login'}
                variant="accent"
                className="w-full py-3 text-lg"
              >
                Login
              </Button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
