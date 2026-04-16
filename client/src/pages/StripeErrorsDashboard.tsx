import { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Search, AlertCircle, CheckCircle, XCircle, Calendar, Filter, Eye, Check } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

interface StripeError {
  id: number;
  userId?: string;
  email?: string;
  errorType: string;
  errorCode?: string;
  errorMessage: string;
  endpoint: string;
  httpStatus?: number;
  stripeEventId?: string;
  stripePaymentIntentId?: string;
  stripeSessionId?: string;
  stripeCustomerId?: string;
  requestBody?: any;
  responseBody?: any;
  webhookBody?: any;
  metadata?: any;
  resolved: boolean;
  resolvedAt?: string;
  resolvedBy?: string;
  resolutionNotes?: string;
  createdAt: string;
}

export function StripeErrorsDashboard() {
  const [selectedError, setSelectedError] = useState<StripeError | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'unresolved' | 'resolved'>('unresolved');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterTimeRange, setFilterTimeRange] = useState<string>('7days');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const { toast } = useToast();

  // Fetch errors
  const { data: responseData, isLoading, refetch } = useQuery<{ errors: StripeError[], totalCount: number, unresolvedCount: number }>({
    queryKey: ['/api/admin/stripe-errors', filterStatus, filterType, filterTimeRange],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filterStatus !== 'all') params.append('status', filterStatus);
      if (filterType !== 'all') params.append('type', filterType);
      if (filterTimeRange !== 'all') params.append('timeRange', filterTimeRange);
      
      const response = await fetch(`/api/admin/stripe-errors?${params}`, {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Failed to fetch errors');
      return response.json();
    }
  });

  const errors = responseData?.errors || [];

  // Resolve error mutation
  const resolveMutation = useMutation({
    mutationFn: async ({ errorId, notes }: { errorId: number; notes: string }) => {
      return apiRequest('POST', `/api/admin/stripe-errors/${errorId}/resolve`, { notes });
    },
    onSuccess: () => {
      // Removed toast notification as requested by user
      setSelectedError(null);
      setResolutionNotes('');
      refetch();
    },
    onError: () => {
      toast({
        title: "Failed to Resolve",
        description: "Could not mark the error as resolved.",
        variant: "destructive"
      });
    }
  });

  // Filter errors based on search
  const filteredErrors = errors.filter(error => {
    if (!searchTerm) return true;
    const search = searchTerm.toLowerCase();
    return (
      error.email?.toLowerCase().includes(search) ||
      error.userId?.toLowerCase().includes(search) ||
      error.stripePaymentIntentId?.toLowerCase().includes(search) ||
      error.stripeSessionId?.toLowerCase().includes(search) ||
      error.errorMessage.toLowerCase().includes(search)
    );
  });

  // Calculate stats
  const totalErrors = errors.length;
  const unresolvedErrors = errors.filter(e => !e.resolved).length;
  const resolvedErrors = errors.filter(e => e.resolved).length;
  const resolutionRate = totalErrors > 0 ? Math.round((resolvedErrors / totalErrors) * 100) : 0;

  // Get unique error types for filter
  const errorTypes = Array.from(new Set(errors.map(e => e.errorType)));

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-white">Stripe Error Monitoring</h1>
        <Button 
          onClick={() => refetch()} 
          variant="blue"
        >
          Refresh
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="keplo-card">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-on-surface-variant">Total Errors</p>
                <p className="text-2xl font-bold text-white">{totalErrors}</p>
              </div>
              <AlertCircle className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card className="keplo-card">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-on-surface-variant">Unresolved</p>
                <p className="text-2xl font-bold text-red-500">{unresolvedErrors}</p>
              </div>
              <XCircle className="h-8 w-8 text-red-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="keplo-card">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-on-surface-variant">Resolved</p>
                <p className="text-2xl font-bold text-green-500">{resolvedErrors}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="keplo-card">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-on-surface-variant">Resolution Rate</p>
                <p className="text-2xl font-bold text-white">{resolutionRate}%</p>
              </div>
              <div className="h-8 w-8 rounded-full bg-surface-bright flex items-center justify-center">
                <span className="text-xs text-white">{resolutionRate}%</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card className="keplo-card">
        <CardContent className="p-6">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[250px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-on-surface-variant h-4 w-4" />
                <Input
                  placeholder="Search by email, user ID, or Stripe IDs..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="keplo-input pl-10"
                />
              </div>
            </div>

            <Select value={filterStatus} onValueChange={(value: any) => setFilterStatus(value)}>
              <SelectTrigger className="w-[150px] keplo-input">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="unresolved">Unresolved</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="w-[180px] keplo-input">
                <SelectValue placeholder="Error Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {errorTypes.map(type => (
                  <SelectItem key={type} value={type}>{type}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={filterTimeRange} onValueChange={setFilterTimeRange}>
              <SelectTrigger className="w-[150px] keplo-input">
                <SelectValue placeholder="Time Range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1day">Last 24 Hours</SelectItem>
                <SelectItem value="7days">Last 7 Days</SelectItem>
                <SelectItem value="30days">Last 30 Days</SelectItem>
                <SelectItem value="all">All Time</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Error Table */}
      <Card className="keplo-card">
        <CardHeader>
          <CardTitle className="text-white">Error Log</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-on-surface-variant">Loading errors...</div>
          ) : filteredErrors.length === 0 ? (
            <div className="text-center py-8 text-on-surface-variant">
              {searchTerm || filterStatus !== 'all' || filterType !== 'all' 
                ? 'No errors match your filters' 
                : 'No Stripe errors recorded'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="px-4 py-3 text-left text-sm font-semibold text-on-surface">Status</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-on-surface">User</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-on-surface">Type</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-on-surface">Error</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-on-surface">Endpoint</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-on-surface">Time</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-on-surface">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredErrors.map((error) => (
                    <tr key={error.id} className="border-b hover:bg-surface-base/50">
                      <td className="px-4 py-3">
                        {error.resolved ? (
                          <Badge className="bg-green-500/20 text-green-400 border-green-500/50">
                            Resolved
                          </Badge>
                        ) : (
                          <Badge className="bg-red-500/20 text-red-400 border-red-500/50">
                            Open
                          </Badge>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-sm">
                          <div className="text-white">{error.email || 'Unknown'}</div>
                          {error.userId && (
                            <div className="text-muted-foreground text-xs">{error.userId}</div>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge className="bg-surface-bright text-on-surface">
                          {error.errorType}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-sm">
                          <div className="text-white truncate max-w-xs" title={error.errorMessage}>
                            {error.errorCode && <span className="text-amber-400">[{error.errorCode}]</span>} {error.errorMessage}
                          </div>
                          {error.stripePaymentIntentId && (
                            <div className="text-muted-foreground text-xs">PI: {error.stripePaymentIntentId}</div>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-sm text-on-surface">
                          {error.endpoint}
                          {error.httpStatus && (
                            <span className="ml-2 text-xs text-muted-foreground">({error.httpStatus})</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-sm text-on-surface-variant">
                          {format(new Date(error.createdAt), 'MMM d, HH:mm')}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setSelectedError(error)}
                            className="text-on-surface-variant hover:text-white"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          {!error.resolved && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setSelectedError(error);
                                setResolutionNotes('');
                              }}
                              className="text-green-400 hover:text-green-300"
                            >
                              <Check className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Error Details Modal */}
      <Dialog open={!!selectedError} onOpenChange={() => setSelectedError(null)}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto bg-card border-border">
          <DialogHeader>
            <DialogTitle className="text-white">Error Details</DialogTitle>
          </DialogHeader>
          
          {selectedError && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-on-surface-variant">Error ID</p>
                  <p className="text-white">#{selectedError.id}</p>
                </div>
                <div>
                  <p className="text-sm text-on-surface-variant">Status</p>
                  <p className="text-white">
                    {selectedError.resolved ? (
                      <Badge className="bg-green-500/20 text-green-400">Resolved</Badge>
                    ) : (
                      <Badge className="bg-red-500/20 text-red-400">Open</Badge>
                    )}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-on-surface-variant">User Email</p>
                  <p className="text-white">{selectedError.email || 'Unknown'}</p>
                </div>
                <div>
                  <p className="text-sm text-on-surface-variant">User ID</p>
                  <p className="text-white">{selectedError.userId || 'Unknown'}</p>
                </div>
                <div>
                  <p className="text-sm text-on-surface-variant">Error Type</p>
                  <p className="text-white">{selectedError.errorType}</p>
                </div>
                <div>
                  <p className="text-sm text-on-surface-variant">Error Code</p>
                  <p className="text-white">{selectedError.errorCode || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm text-on-surface-variant">Endpoint</p>
                  <p className="text-white">{selectedError.endpoint}</p>
                </div>
                <div>
                  <p className="text-sm text-on-surface-variant">HTTP Status</p>
                  <p className="text-white">{selectedError.httpStatus || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm text-on-surface-variant">Timestamp</p>
                  <p className="text-white">{format(new Date(selectedError.createdAt), 'PPpp')}</p>
                </div>
                {selectedError.stripePaymentIntentId && (
                  <div>
                    <p className="text-sm text-on-surface-variant">Payment Intent ID</p>
                    <p className="text-white font-mono text-sm">{selectedError.stripePaymentIntentId}</p>
                  </div>
                )}
                {selectedError.stripeSessionId && (
                  <div>
                    <p className="text-sm text-on-surface-variant">Session ID</p>
                    <p className="text-white font-mono text-sm">{selectedError.stripeSessionId}</p>
                  </div>
                )}
                {selectedError.stripeCustomerId && (
                  <div>
                    <p className="text-sm text-on-surface-variant">Customer ID</p>
                    <p className="text-white font-mono text-sm">{selectedError.stripeCustomerId}</p>
                  </div>
                )}
              </div>

              <div>
                <p className="text-sm text-on-surface-variant mb-2">Error Message</p>
                <div className="bg-surface-low p-4 rounded-lg">
                  <p className="text-white whitespace-pre-wrap">{selectedError.errorMessage}</p>
                </div>
              </div>

              {selectedError.requestBody && (
                <div>
                  <p className="text-sm text-on-surface-variant mb-2">Request Body</p>
                  <div className="bg-surface-low p-4 rounded-lg overflow-x-auto">
                    <pre className="text-white text-xs">
                      {JSON.stringify(selectedError.requestBody, null, 2)}
                    </pre>
                  </div>
                </div>
              )}

              {selectedError.responseBody && (
                <div>
                  <p className="text-sm text-on-surface-variant mb-2">Response Body</p>
                  <div className="bg-surface-low p-4 rounded-lg overflow-x-auto">
                    <pre className="text-white text-xs">
                      {JSON.stringify(selectedError.responseBody, null, 2)}
                    </pre>
                  </div>
                </div>
              )}

              {selectedError.metadata && (
                <div>
                  <p className="text-sm text-on-surface-variant mb-2">Metadata</p>
                  <div className="bg-surface-low p-4 rounded-lg overflow-x-auto">
                    <pre className="text-white text-xs">
                      {JSON.stringify(selectedError.metadata, null, 2)}
                    </pre>
                  </div>
                </div>
              )}

              {selectedError.resolved && selectedError.resolutionNotes && (
                <div>
                  <p className="text-sm text-on-surface-variant mb-2">Resolution Notes</p>
                  <div className="bg-green-900/20 p-4 rounded-lg border border-green-500/30">
                    <p className="text-white">{selectedError.resolutionNotes}</p>
                    <p className="text-sm text-on-surface-variant mt-2">
                      Resolved by {selectedError.resolvedBy} on {format(new Date(selectedError.resolvedAt!), 'PPpp')}
                    </p>
                  </div>
                </div>
              )}

              {!selectedError.resolved && (
                <div className="space-y-4 pt-4 border-t">
                  <h3 className="text-white font-semibold">Mark as Resolved</h3>
                  <Textarea
                    placeholder="Add resolution notes..."
                    value={resolutionNotes}
                    onChange={(e) => setResolutionNotes(e.target.value)}
                    className="keplo-input min-h-[100px]"
                  />
                  <div className="flex gap-2 justify-end">
                    <Button
                      variant="outline"
                      onClick={() => setSelectedError(null)}
                      className="border-surface-bright text-on-surface"
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={() => resolveMutation.mutate({ 
                        errorId: selectedError.id, 
                        notes: resolutionNotes 
                      })}
                      disabled={resolveMutation.isPending}
                      variant="accent"
                    >
                      {resolveMutation.isPending ? 'Resolving...' : 'Mark as Resolved'}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}