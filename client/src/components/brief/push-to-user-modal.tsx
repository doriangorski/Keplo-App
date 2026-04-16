import { useState, useEffect, useCallback } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { toast } from '@/hooks/use-toast';
import { Send, Search, User, Check, Loader2, ExternalLink } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';

interface UserResult {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  profileImageUrl: string | null;
}

interface PushToUserModalProps {
  briefId: number;
}

export function PushToUserModal({ briefId }: PushToUserModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<UserResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserResult | null>(null);
  const [pushComplete, setPushComplete] = useState(false);
  const [newBriefId, setNewBriefId] = useState<number | null>(null);

  const searchUsers = useCallback(async (query: string) => {
    if (query.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    setIsSearching(true);
    try {
      const res = await fetch(`/api/admin/users/search?q=${encodeURIComponent(query)}`, {
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        setSearchResults(data);
      }
    } catch (err) {
      console.error('Search failed:', err);
    } finally {
      setIsSearching(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery.trim().length >= 2) {
        searchUsers(searchQuery);
      } else {
        setSearchResults([]);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, searchUsers]);

  const pushMutation = useMutation({
    mutationFn: async (targetUserId: string) => {
      const res = await apiRequest('POST', `/api/admin/briefs/${briefId}/push-to-user`, { targetUserId });
      return await res.json();
    },
    onSuccess: (data: any) => {
      setPushComplete(true);
      setNewBriefId(data.newBriefId);
      toast({
        title: 'Brief pushed successfully',
        description: data.message,
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Push failed',
        description: error.message || 'Failed to push brief to user',
        variant: 'destructive',
      });
    },
  });

  const handlePush = () => {
    if (selectedUser) {
      pushMutation.mutate(selectedUser.id);
    }
  };

  const handleClose = (open: boolean) => {
    setIsOpen(open);
    if (!open) {
      setSearchQuery('');
      setSearchResults([]);
      setSelectedUser(null);
      setPushComplete(false);
      setNewBriefId(null);
    }
  };

  const getUserDisplayName = (user: UserResult) => {
    const parts = [user.firstName, user.lastName].filter(Boolean);
    return parts.length > 0 ? parts.join(' ') : user.email || user.id;
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2 min-h-[44px]">
          <Send className="h-4 w-4" />
          Push to User
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md" style={{ background: 'var(--surface-low)', border: '1px solid var(--surface-high)' }}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2.5" style={{ color: 'var(--on-surface)' }}>
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: 'var(--surface-high)' }}
            >
              <Send className="h-4 w-4" style={{ color: 'var(--keplo-accent)' }} />
            </div>
            Push Brief to User
          </DialogTitle>
          <DialogDescription style={{ color: 'var(--keplo-text-muted)' }}>
            {pushComplete
              ? 'The brief has been copied to the selected user.'
              : 'Search for a user to push a complete copy of this brief to their account.'}
          </DialogDescription>
        </DialogHeader>

        {pushComplete ? (
          <div className="space-y-4 pt-2">
            <div
              className="rounded-lg p-4 flex items-center gap-3"
              style={{ background: 'var(--surface-base)', border: '1px solid var(--surface-high)' }}
            >
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                style={{ background: 'var(--keplo-success)', color: '#fff' }}
              >
                <Check className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-medium" style={{ color: 'var(--on-surface)' }}>
                  Brief pushed to {getUserDisplayName(selectedUser!)}
                </p>
                <a
                  href={`/brief/${newBriefId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs mt-0.5 inline-flex items-center gap-1 hover:underline"
                  style={{ color: 'var(--keplo-accent)' }}
                >
                  View new brief #{newBriefId}
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
            <Button
              onClick={() => handleClose(false)}
              className="w-full font-medium"
              style={{ background: 'var(--keplo-accent)', color: 'var(--surface-base)' }}
            >
              Done
            </Button>
          </div>
        ) : (
          <div className="space-y-4 pt-2">
            {!selectedUser ? (
              <>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--keplo-text-muted)' }} />
                  <Input
                    placeholder="Search by name or email..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                    style={{
                      background: 'var(--surface-base)',
                      border: '1px solid var(--surface-high)',
                      color: 'var(--on-surface)',
                    }}
                    autoFocus
                  />
                  {isSearching && (
                    <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin" style={{ color: 'var(--keplo-text-muted)' }} />
                  )}
                </div>

                {searchResults.length > 0 && (
                  <div
                    className="rounded-lg overflow-hidden max-h-[240px] overflow-y-auto"
                    style={{ border: '1px solid var(--surface-high)' }}
                  >
                    {searchResults.map((user) => (
                      <button
                        key={user.id}
                        onClick={() => setSelectedUser(user)}
                        className="w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors hover:opacity-80"
                        style={{
                          background: 'var(--surface-base)',
                          borderBottom: '1px solid var(--surface-high)',
                        }}
                      >
                        {user.profileImageUrl ? (
                          <img src={user.profileImageUrl} alt="" className="w-8 h-8 rounded-full shrink-0" />
                        ) : (
                          <div
                            className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                            style={{ background: 'var(--surface-high)' }}
                          >
                            <User className="w-4 h-4" style={{ color: 'var(--on-surface-variant)' }} />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate" style={{ color: 'var(--on-surface)' }}>
                            {getUserDisplayName(user)}
                          </p>
                          {user.email && (
                            <p className="text-xs truncate" style={{ color: 'var(--keplo-text-muted)' }}>
                              {user.email}
                            </p>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {searchQuery.length >= 2 && !isSearching && searchResults.length === 0 && (
                  <p className="text-sm text-center py-4" style={{ color: 'var(--keplo-text-muted)' }}>
                    No users found
                  </p>
                )}
              </>
            ) : (
              <>
                <div
                  className="rounded-lg p-4 flex items-center gap-3"
                  style={{ background: 'var(--surface-base)', border: '1px solid var(--surface-high)' }}
                >
                  {selectedUser.profileImageUrl ? (
                    <img src={selectedUser.profileImageUrl} alt="" className="w-10 h-10 rounded-full shrink-0" />
                  ) : (
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                      style={{ background: 'var(--surface-high)' }}
                    >
                      <User className="w-5 h-5" style={{ color: 'var(--on-surface-variant)' }} />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium" style={{ color: 'var(--on-surface)' }}>
                      {getUserDisplayName(selectedUser)}
                    </p>
                    {selectedUser.email && (
                      <p className="text-xs" style={{ color: 'var(--keplo-text-muted)' }}>
                        {selectedUser.email}
                      </p>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedUser(null)}
                    style={{ color: 'var(--keplo-text-muted)' }}
                  >
                    Change
                  </Button>
                </div>

                <div
                  className="rounded-lg px-4 py-3"
                  style={{ background: 'var(--surface-base)', border: '1px solid var(--surface-high)' }}
                >
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--keplo-text-muted)' }}>
                    This will create a complete independent copy of the brief including all elements, brand guidelines, annotations, and generated images. The recipient will have full edit permissions.
                  </p>
                </div>

                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setSelectedUser(null)}
                    className="flex-1"
                    disabled={pushMutation.isPending}
                  >
                    Back
                  </Button>
                  <Button
                    onClick={handlePush}
                    disabled={pushMutation.isPending}
                    className="flex-1 font-medium"
                    style={{
                      background: pushMutation.isPending ? 'var(--surface-high)' : 'var(--keplo-accent)',
                      color: pushMutation.isPending ? 'var(--on-surface-variant)' : 'var(--surface-base)',
                    }}
                  >
                    {pushMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Pushing...
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4 mr-2" />
                        Push Brief
                      </>
                    )}
                  </Button>
                </div>
              </>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
