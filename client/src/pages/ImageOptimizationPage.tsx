import { useState } from 'react';
import { useParams } from 'wouter';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel } from '@/components/ui/form';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Sparkles, Download, Heart, MessageSquare, Zap, ExternalLink } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { Link } from 'wouter';
import { Navigation } from '@/components/layout/navigation';

const iterationSchema = z.object({
  feedback: z.string().min(10, 'Please provide detailed feedback (minimum 10 characters)'),
  strategy: z.string().min(20, 'Please describe the optimization strategy (minimum 20 characters)')
});

type IterationData = z.infer<typeof iterationSchema>;

interface ImageOptimization {
  id: number;
  asin: string;
  marketplace: string;
  productUrl: string;
  status: string;
  currentImageUrl?: string;
  productTitle?: string;
  category?: string;
  price?: number;
  rating?: number;
  reviewsCount?: number;
  analysisResults?: any;
  createdAt: string;
  updatedAt: string;
}

interface OptimizationIteration {
  id: number;
  optimizationId: number;
  iterationNumber: number;
  generatedImageUrl?: string;
  strategy?: any;
  userFeedback?: any;
  metrics?: any;
  isSelected: boolean;
  createdAt: string;
}

const getStatusColor = (status: string) => {
  switch (status) {
    case 'analyzing': return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
    case 'ready': return 'bg-green-500/20 text-green-300 border-green-500/30';
    case 'optimizing': return 'bg-keplo-accent/20 text-keplo-accent border-keplo-accent/30';
    case 'completed': return 'bg-purple-500/20 text-purple-300 border-purple-500/30';
    case 'failed': return 'bg-red-500/20 text-red-300 border-red-500/30';
    default: return 'bg-surface-lowest0/20 text-on-surface/30';
  }
};

export function ImageOptimizationPage() {
  const { id } = useParams();
  const [createIterationOpen, setCreateIterationOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<IterationData>({
    resolver: zodResolver(iterationSchema),
    defaultValues: {
      feedback: '',
      strategy: ''
    }
  });

  const { data, isLoading } = useQuery<{optimization: ImageOptimization, iterations: OptimizationIteration[]}>({
    queryKey: ['/api/image-optimization', id],
    queryFn: async () => {
      const response = await fetch(`/api/image-optimization/${id}`, {
        credentials: 'include'
      });
      if (!response.ok) {
        throw new Error('Failed to fetch optimization');
      }
      return response.json();
    },
    refetchInterval: 15000
  });

  const createIterationMutation = useMutation({
    mutationFn: async (data: IterationData) => {
      const response = await fetch(`/api/image-optimization/${id}/iterate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(data)
      });
      if (!response.ok) {
        throw new Error('Failed to create iteration');
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Iteration Created",
        description: "Your optimization iteration has been submitted successfully."
      });
      setCreateIterationOpen(false);
      form.reset();
      queryClient.invalidateQueries({ queryKey: ['/api/image-optimization', id] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create iteration. Please try again.",
        variant: "destructive"
      });
    }
  });

  const selectIterationMutation = useMutation({
    mutationFn: async (iterationId: number) => {
      const response = await fetch(`/api/image-optimization/${id}/select-iteration`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({ iterationId })
      });
      if (!response.ok) {
        throw new Error('Failed to select iteration');
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Iteration Selected",
        description: "This iteration has been marked as your preferred version."
      });
      queryClient.invalidateQueries({ queryKey: ['/api/image-optimization', id] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to select iteration.",
        variant: "destructive"
      });
    }
  });

  const onSubmit = (data: IterationData) => {
    createIterationMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/image-optimization">
            <Button variant="blue">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </Link>
          <h1 className="text-3xl font-bold text-white">Loading...</h1>
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="keplo-card animate-pulse">
            <CardContent className="p-6">
              <div className="h-48 bg-surface-bright rounded mb-4"></div>
              <div className="space-y-2">
                <div className="h-4 bg-surface-bright rounded"></div>
                <div className="h-4 bg-surface-bright rounded w-3/4"></div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/image-optimization">
            <Button variant="blue">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </Link>
          <h1 className="text-3xl font-bold text-white">Optimization Not Found</h1>
        </div>
      </div>
    );
  }

  const { optimization, iterations = [] } = data;
  
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/image-optimization">
            <Button variant="blue">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-white">
              {optimization.productTitle || `ASIN: ${optimization.asin}`}
            </h1>
            <div className="flex items-center gap-4 mt-2">
              <Badge className={getStatusColor(optimization.status)}>
                {optimization.status}
              </Badge>
              <span className="text-on-surface-variant">
                ID: {optimization.id} • {optimization.marketplace.toUpperCase()}
              </span>
              <Button
                size="sm"
                onClick={() => window.open(optimization.productUrl, '_blank')}
                variant="blue"
              >
                <ExternalLink className="w-3 h-3 mr-1" />
                View Product
              </Button>
            </div>
          </div>
        </div>

        <Dialog open={createIterationOpen} onOpenChange={setCreateIterationOpen}>
          <DialogTrigger asChild>
            <Button variant="accent">
              <Sparkles className="w-4 h-4 mr-2" />
              New Iteration
            </Button>
          </DialogTrigger>
          <DialogContent className="keplo-card max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-white">Create New Iteration</DialogTitle>
            </DialogHeader>
            
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="feedback"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-white">Feedback on Current Image</FormLabel>
                      <FormControl>
                        <Textarea
                          {...field}
                          placeholder="Describe what you like or dislike about the current image, what needs improvement, and your vision for the enhanced version..."
                          className="keplo-input min-h-[100px]"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="strategy"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-white">Optimization Strategy</FormLabel>
                      <FormControl>
                        <Textarea
                          {...field}
                          placeholder="Describe the specific enhancements you want: lighting effects, background elements, product positioning, visual effects, text overlays, etc..."
                          className="keplo-input min-h-[100px]"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <div className="flex gap-2 pt-4">
                  <Button
                    type="button"
                    onClick={() => setCreateIterationOpen(false)}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    className="flex-1"
                    disabled={createIterationMutation.isPending}
                  >
                    {createIterationMutation.isPending ? (
                      <>
                        <Zap className="w-4 h-4 mr-2 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 mr-2" />
                        Create Iteration
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Product Overview */}
      <Card className="keplo-card">
        <CardHeader>
          <CardTitle className="text-white">Product Overview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              {optimization.currentImageUrl && (
                <div className="mb-4">
                  <h4 className="text-white font-medium mb-2">Current Main Image</h4>
                  <img
                    src={optimization.currentImageUrl}
                    alt="Current Product Image"
                    className="w-full max-w-sm h-64 object-cover rounded"
                  />
                </div>
              )}
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                {optimization.category && (
                  <div>
                    <span className="text-on-surface-variant">Category:</span>
                    <p className="text-white font-medium">{optimization.category}</p>
                  </div>
                )}
                {optimization.price && (
                  <div>
                    <span className="text-on-surface-variant">Price:</span>
                    <p className="text-green-400 font-medium">${optimization.price}</p>
                  </div>
                )}
                {optimization.rating && (
                  <div>
                    <span className="text-on-surface-variant">Rating:</span>
                    <p className="text-keplo-accent font-medium">
                      {optimization.rating}★
                      {optimization.reviewsCount && (
                        <span className="text-muted-foreground ml-1">({optimization.reviewsCount})</span>
                      )}
                    </p>
                  </div>
                )}
                <div>
                  <span className="text-on-surface-variant">ASIN:</span>
                  <p className="text-white font-medium">{optimization.asin}</p>
                </div>
              </div>
              
              {optimization.analysisResults && (
                <div>
                  <h4 className="text-white font-medium mb-2">Analysis Summary</h4>
                  <div className="text-on-surface text-sm space-y-1">
                    {optimization.analysisResults.keyInsights?.map((insight: string, index: number) => (
                      <p key={index}>• {insight}</p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Optimization Iterations */}
      <div>
        <h2 className="text-2xl font-bold text-white mb-4">
          Optimization Iterations ({iterations.length})
        </h2>
        
        {iterations.length === 0 ? (
          <Card className="keplo-card text-center py-12">
            <CardContent>
              <Sparkles className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">No Iterations Yet</h3>
              <p className="text-on-surface-variant mb-6">
                Create your first optimization iteration to start enhancing your product image
              </p>
              <Button 
                onClick={() => setCreateIterationOpen(true)}
                variant="accent"
              >
                Create First Iteration
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            {iterations.map((iteration: OptimizationIteration) => (
              <Card key={iteration.id} className={`keplo-card ${iteration.isSelected ? 'ring-2 ring-keplo-accent' : ''}`}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-white text-lg">
                      Iteration #{iteration.iterationNumber}
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      {iteration.isSelected && (
                        <Badge className="bg-keplo-accent/20 text-keplo-accent border-keplo-accent/30">
                          <Heart className="w-3 h-3 mr-1" />
                          Selected
                        </Badge>
                      )}
                      {!iteration.isSelected && (
                        <Button
                          size="sm"
                          onClick={() => selectIterationMutation.mutate(iteration.id)}
                          variant="blue"
                          disabled={selectIterationMutation.isPending}
                        >
                          <Heart className="w-3 h-3 mr-1" />
                          Select
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>
                
                <CardContent>
                  {iteration.generatedImageUrl && (
                    <div className="mb-4">
                      <img
                        src={iteration.generatedImageUrl}
                        alt={`Iteration ${iteration.iterationNumber}`}
                        className="w-full h-48 object-cover rounded"
                      />
                      <Button
                        size="sm"
                        onClick={() => window.open(iteration.generatedImageUrl, '_blank')}
                        className="mt-2 w-full"
                      >
                        <Download className="w-3 h-3 mr-1" />
                        Download
                      </Button>
                    </div>
                  )}
                  
                  {iteration.strategy && (
                    <div className="mb-4">
                      <h4 className="text-white font-medium mb-2 flex items-center">
                        <Sparkles className="w-4 h-4 mr-1" />
                        Strategy
                      </h4>
                      <p className="text-on-surface text-sm bg-surface-high/50 p-3 rounded">
                        {iteration.strategy}
                      </p>
                    </div>
                  )}
                  
                  {iteration.userFeedback && (
                    <div className="mb-4">
                      <h4 className="text-white font-medium mb-2 flex items-center">
                        <MessageSquare className="w-4 h-4 mr-1" />
                        Feedback
                      </h4>
                      <p className="text-on-surface text-sm bg-surface-high/50 p-3 rounded">
                        {iteration.userFeedback}
                      </p>
                    </div>
                  )}
                  
                  {iteration.metrics && (
                    <div>
                      <h4 className="text-white font-medium mb-2">Performance Metrics</h4>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        {Object.entries(iteration.metrics).map(([key, value]) => (
                          <div key={key} className="bg-surface-high/50 p-2 rounded">
                            <span className="text-on-surface-variant capitalize">{key}:</span>
                            <span className="text-white ml-1">{String(value)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  <div className="text-xs text-muted-foreground mt-4">
                    Created: {new Date(iteration.createdAt).toLocaleDateString()}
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