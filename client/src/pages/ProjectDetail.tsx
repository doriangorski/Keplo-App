import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'wouter';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Download, MessageSquare, CheckCircle, ArrowLeft, Send } from 'lucide-react';
import { useState } from 'react';
import { apiRequest } from '../lib/queryClient';
import { useToast } from '../hooks/use-toast';

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const [revisionNotes, setRevisionNotes] = useState('');
  const [showRevisionForm, setShowRevisionForm] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: project, isLoading } = useQuery({
    queryKey: ['project', id],
    queryFn: async () => {
      const response = await apiRequest('GET', `/api/projects/${id}`);
      return response;
    },
  });

  const { data: deliverables } = useQuery({
    queryKey: ['deliverables', id],
    queryFn: async () => {
      const response = await apiRequest('GET', `/api/projects/${id}/deliverables`);
      return response;
    },
    enabled: !!id,
  });

  const requestRevisionMutation = useMutation({
    mutationFn: async (notes: string) => {
      return apiRequest('POST', `/api/projects/${id}/request-revision`, { notes });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', id] });
      setShowRevisionForm(false);
      setRevisionNotes('');
      toast({
        title: "Revision Requested",
        description: "Your revision request has been sent to the design team.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to request revision",
        variant: "destructive",
      });
    },
  });

  const approveMutation = useMutation({
    mutationFn: async () => {
      return apiRequest('POST', `/api/projects/${id}/approve`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', id] });
      toast({
        title: "Project Approved",
        description: "Project has been marked as completed.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to approve project",
        variant: "destructive",
      });
    },
  });

  const createBriefMutation = useMutation({
    mutationFn: async () => {
      return apiRequest('POST', `/api/projects/${id}/create-brief`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', id] });
      toast({
        title: "Brief Sent",
        description: "Design brief has been sent to the design team.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to send brief",
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-surface-high dark:bg-surface-bright rounded w-1/3"></div>
          <div className="h-64 bg-surface-high dark:bg-surface-bright rounded"></div>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <Card>
          <CardContent className="text-center py-12">
            <h2 className="text-xl font-semibold mb-2">Project Not Found</h2>
            <p className="text-muted-foreground dark:text-on-surface-variant">The project you're looking for doesn't exist or you don't have access to it.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const statusConfig = {
    awaiting_assets: { label: 'Awaiting Assets', color: 'bg-keplo-accent text-white', description: 'Upload your product assets to get started' },
    brief_creation: { label: 'Brief Creation', color: 'bg-blue-500 text-white', description: 'Ready to send brief to design team' },
    in_design: { label: 'In Design', color: 'bg-purple-500 text-white', description: 'Design team is working on your images' },
    client_review: { label: 'Ready for Review', color: 'bg-orange-500 text-white', description: 'Images are ready for your review' },
    delivered: { label: 'Delivered', color: 'bg-green-500 text-white', description: 'Project completed successfully' },
  };

  const status = statusConfig[project.status as keyof typeof statusConfig] || statusConfig.awaiting_assets;

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => window.history.back()}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-white">{project.productName}</h1>
            <div className="flex items-center gap-2 mt-1">
              <Badge className={status.color}>{status.label}</Badge>
              <span className="text-sm text-on-surface-variant">{status.description}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Project Info */}
      <Card className="bg-surface-low border-surface-bright">
        <CardHeader>
          <CardTitle className="text-keplo-accent">Project Details</CardTitle>
        </CardHeader>
        <CardContent className="grid md:grid-cols-2 gap-4">
          <div>
            <div className="text-sm text-on-surface-variant">ASIN</div>
            <div className="text-white">{project.productAsin || 'Not provided'}</div>
          </div>
          <div>
            <div className="text-sm text-on-surface-variant">Images Requested</div>
            <div className="text-white">{project.imagesRequested}</div>
          </div>
          <div>
            <div className="text-sm text-on-surface-variant">Created</div>
            <div className="text-white">{new Date(project.createdAt).toLocaleDateString()}</div>
          </div>
          <div>
            <div className="text-sm text-on-surface-variant">Project Month</div>
            <div className="text-white">{project.projectMonth}</div>
          </div>
        </CardContent>
      </Card>

      {/* Brief Creation CTA */}
      {project.status === 'brief_creation' && (
        <Card className="bg-blue-900 border-blue-600">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-white mb-2">Ready to Start Design</h3>
                <p className="text-blue-200">Your assets have been uploaded. Send the brief to our design team to begin work.</p>
              </div>
              <Button 
                onClick={() => createBriefMutation.mutate()}
                disabled={createBriefMutation.isPending}
                variant="accent"
              >
                <Send className="w-4 h-4 mr-2" />
                {createBriefMutation.isPending ? 'Sending...' : 'Send Brief'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Deliverables */}
      {deliverables && deliverables.length > 0 && (
        <Card className="bg-surface-low border-surface-bright">
          <CardHeader>
            <CardTitle className="text-keplo-accent">Delivered Images</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-4">
              {deliverables.map((item: any) => (
                <div key={item.deliverable.id} className="border border-surface-bright rounded-lg p-4 bg-surface-low">
                  <div className="flex justify-between items-start mb-2">
                    <div className="font-medium text-white">{item.deliverable.fileName}</div>
                    <Badge variant={item.deliverable.isRevision ? "secondary" : "default"}>
                      v{item.deliverable.version}
                    </Badge>
                  </div>
                  <div className="text-sm text-on-surface-variant mb-2">
                    By {item.designer?.name || 'Design Team'} • {new Date(item.deliverable.uploadedAt).toLocaleDateString()}
                  </div>
                  {item.deliverable.revisionNotes && (
                    <div className="text-sm bg-surface-high p-2 rounded mb-2">
                      <strong className="text-keplo-accent">Revision notes:</strong> 
                      <span className="text-on-surface"> {item.deliverable.revisionNotes}</span>
                    </div>
                  )}
                  <Button variant="outline" size="sm" className="w-full">
                    <Download className="w-4 h-4 mr-2" />
                    Download
                  </Button>
                </div>
              ))}
            </div>

            {/* Action Buttons */}
            {project.status === 'client_review' && (
              <div className="flex gap-4 mt-6">
                <Button 
                  onClick={() => approveMutation.mutate()} 
                  disabled={approveMutation.isPending}
                  className="flex-1 bg-green-600 hover:bg-green-700"
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  {approveMutation.isPending ? 'Approving...' : 'Approve & Complete'}
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => setShowRevisionForm(true)}
                  className="flex-1"
                >
                  <MessageSquare className="w-4 h-4 mr-2" />
                  Request Revision
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Revision Form */}
      {showRevisionForm && (
        <Card className="bg-surface-low border-surface-bright">
          <CardHeader>
            <CardTitle className="text-keplo-accent">Request Revision</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-on-surface">Revision Notes</label>
                <textarea
                  value={revisionNotes}
                  onChange={(e) => setRevisionNotes(e.target.value)}
                  className="w-full mt-1 p-3 border border-surface-bright rounded bg-surface-bright text-white placeholder-on-surface-variant"
                  rows={4}
                  placeholder="Please describe what changes you'd like..."
                  required
                />
              </div>
              <div className="flex gap-2">
                <Button 
                  onClick={() => requestRevisionMutation.mutate(revisionNotes)}
                  disabled={!revisionNotes.trim() || requestRevisionMutation.isPending}
                  variant="accent"
                >
                  {requestRevisionMutation.isPending ? 'Submitting...' : 'Submit Revision Request'}
                </Button>
                <Button variant="outline" onClick={() => setShowRevisionForm(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}