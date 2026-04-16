import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { 
  Mail, 
  Copy, 
  Check, 
  Clock, 
  AlertCircle,
  X,
  ChevronRight
} from 'lucide-react';

interface SupportTicket {
  id: number;
  userId: string | null;
  email: string;
  userName: string | null;
  subject: string;
  message: string;
  status: string;
  snoozedUntil: string | null;
  createdAt: string;
}

interface SupportTicketNotificationProps {
  isAdmin: boolean;
}

export function SupportTicketNotification({ isAdmin }: SupportTicketNotificationProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [hasShown, setHasShown] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: tickets = [], isLoading } = useQuery<SupportTicket[]>({
    queryKey: ['/api/admin/support-tickets'],
    enabled: isAdmin,
    refetchInterval: 60000,
  });

  useEffect(() => {
    if (!hasShown && tickets.length > 0 && isAdmin) {
      setIsOpen(true);
      setHasShown(true);
    }
  }, [tickets, hasShown, isAdmin]);

  const resolveMutation = useMutation({
    mutationFn: async (ticketId: number) => {
      return apiRequest('PATCH', `/api/admin/support-tickets/${ticketId}/resolve`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/support-tickets'] });
      toast({
        title: 'Ticket Resolved',
        description: 'Support ticket has been marked as resolved.',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to resolve ticket.',
        variant: 'destructive',
      });
    },
  });

  const snoozeMutation = useMutation({
    mutationFn: async ({ ticketId, hours }: { ticketId: number; hours: number }) => {
      return apiRequest('PATCH', `/api/admin/support-tickets/${ticketId}/snooze`, { hours });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/support-tickets'] });
      toast({
        title: 'Reminder Set',
        description: 'You will be reminded about this ticket later.',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to snooze ticket.',
        variant: 'destructive',
      });
    },
  });

  const copyEmail = async (email: string, ticketId: number) => {
    try {
      await navigator.clipboard.writeText(email);
      setCopiedId(ticketId);
      toast({
        title: 'Email Copied',
        description: email,
      });
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      toast({
        title: 'Failed to copy',
        variant: 'destructive',
      });
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (!isAdmin || isLoading) return null;

  return (
    <>
      {tickets.length > 0 && !isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-4 right-4 z-50 flex items-center gap-2 px-4 py-2 rounded-full shadow-lg transition-colors"
          style={{ background: 'var(--keplo-accent)', color: '#000' }}
        >
          <Mail className="w-4 h-4" />
          <span className="font-medium">{tickets.length} Support Ticket{tickets.length !== 1 ? 's' : ''}</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      )}

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[80vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-keplo-accent" />
              Support Tickets
              <Badge variant="secondary" className="ml-2">
                {tickets.length} pending
              </Badge>
            </DialogTitle>
          </DialogHeader>

          <ScrollArea className="max-h-[60vh] pr-4">
            {tickets.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Check className="w-12 h-12 mx-auto mb-2 text-green-500" />
                <p>All caught up! No pending support tickets.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {tickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="border rounded-lg p-4 bg-surface-base/50"
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-white truncate">
                          {ticket.subject}
                        </h4>
                        <div className="flex items-center gap-2 text-sm text-on-surface-variant mt-1">
                          <span>{ticket.userName || 'Anonymous'}</span>
                          <span>•</span>
                          <button
                            onClick={() => copyEmail(ticket.email, ticket.id)}
                            className="flex items-center gap-1 hover:text-keplo-accent transition-colors"
                          >
                            {copiedId === ticket.id ? (
                              <Check className="w-3 h-3 text-green-500" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                            {ticket.email}
                          </button>
                        </div>
                      </div>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {formatDate(ticket.createdAt)}
                      </span>
                    </div>

                    <p className="text-sm text-on-surface mb-3 whitespace-pre-wrap line-clamp-3">
                      {ticket.message}
                    </p>

                    <div className="flex items-center gap-2 flex-wrap">
                      <Button
                        size="sm"
                        onClick={() => copyEmail(ticket.email, ticket.id)}
                        variant="outline"
                        className="h-8"
                      >
                        {copiedId === ticket.id ? (
                          <Check className="w-3 h-3 mr-1" />
                        ) : (
                          <Copy className="w-3 h-3 mr-1" />
                        )}
                        Copy Email
                      </Button>

                      <Button
                        size="sm"
                        onClick={() => resolveMutation.mutate(ticket.id)}
                        disabled={resolveMutation.isPending}
                        className="h-8 bg-green-600 hover:bg-green-700"
                      >
                        <Check className="w-3 h-3 mr-1" />
                        Resolve
                      </Button>

                      <Button
                        size="sm"
                        onClick={() => snoozeMutation.mutate({ ticketId: ticket.id, hours: 24 })}
                        disabled={snoozeMutation.isPending}
                        variant="secondary"
                        className="h-8"
                      >
                        <Clock className="w-3 h-3 mr-1" />
                        Remind Later (24h)
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>

          {tickets.length > 0 && (
            <div className="flex justify-end pt-4 border-t">
              <Button variant="ghost" onClick={() => setIsOpen(false)}>
                <X className="w-4 h-4 mr-1" />
                Close
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
