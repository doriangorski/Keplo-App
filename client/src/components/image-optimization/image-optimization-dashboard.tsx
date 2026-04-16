import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Image, ExternalLink, Trash2, Eye } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { Link } from 'wouter';

const createOptimizationSchema = z.object({
  inputType: z.enum(['asin', 'url']),
  asin: z.string().optional(),
  url: z.string().optional(),
  marketplace: z.string().default('us')
}).refine((data) => {
  if (data.inputType === 'asin') {
    return data.asin && data.asin.length === 10;
  } else {
    return data.url && data.url.includes('amazon');
  }
}, {
  message: "Valid ASIN or Amazon URL is required"
});

type CreateOptimizationData = z.infer<typeof createOptimizationSchema>;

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

const marketplaceOptions = [
  { value: 'us', label: 'United States (amazon.com)' },
  { value: 'uk', label: 'United Kingdom (amazon.co.uk)' },
  { value: 'de', label: 'Germany (amazon.de)' },
  { value: 'fr', label: 'France (amazon.fr)' },
  { value: 'it', label: 'Italy (amazon.it)' },
  { value: 'es', label: 'Spain (amazon.es)' },
  { value: 'ca', label: 'Canada (amazon.ca)' },
  { value: 'au', label: 'Australia (amazon.com.au)' },
  { value: 'mx', label: 'Mexico (amazon.com.mx)' },
  { value: 'in', label: 'India (amazon.in)' },
  { value: 'jp', label: 'Japan (amazon.co.jp)' }
];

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

export function ImageOptimizationDashboard() {
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const { toast } = useToast();

  const form = useForm<CreateOptimizationData>({
    resolver: zodResolver(createOptimizationSchema),
    defaultValues: {
      inputType: 'asin',
      marketplace: 'us'
    }
  });

  const { data: optimizations = [], isLoading, refetch } = useQuery<ImageOptimization[]>({
    queryKey: ['/api/image-optimizations'],
    refetchInterval: 30000
  });

  const onSubmit = async (data: CreateOptimizationData) => {
    try {
      const payload = {
        asin: data.inputType === 'asin' ? data.asin : undefined,
        url: data.inputType === 'url' ? data.url : undefined,
        marketplace: data.marketplace
      };

      const response = await fetch('/api/image-optimization/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error('Failed to start optimization');
      }

      toast({
        title: "Optimization Started",
        description: "Your image optimization request has been submitted successfully."
      });

      setCreateDialogOpen(false);
      form.reset();
      refetch();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to start image optimization. Please try again.",
        variant: "destructive"
      });
    }
  };

  const deleteOptimization = async (id: number) => {
    try {
      const response = await fetch(`/api/image-optimization/${id}`, {
        method: 'DELETE',
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error('Failed to delete optimization');
      }

      toast({
        title: "Deleted",
        description: "Image optimization deleted successfully."
      });

      refetch();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete optimization.",
        variant: "destructive"
      });
    }
  };

  const inputType = form.watch('inputType');

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold text-white">Image Optimization</h1>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="keplo-card animate-pulse">
              <CardContent className="p-6">
                <div className="h-4 bg-surface-bright rounded mb-4"></div>
                <div className="h-20 bg-surface-bright rounded mb-4"></div>
                <div className="h-4 bg-surface-bright rounded"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Image Optimization</h1>
          <p className="text-on-surface-variant mt-2">
            AI-powered Amazon main image enhancement for better conversion rates
          </p>
        </div>
        
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button variant="accent">
              <Plus className="w-4 h-4 mr-2" />
              New Optimization
            </Button>
          </DialogTrigger>
          <DialogContent className="keplo-card">
            <DialogHeader>
              <DialogTitle className="text-white">Start Image Optimization</DialogTitle>
            </DialogHeader>
            
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="inputType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-white">Input Method</FormLabel>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          onClick={() => field.onChange('asin')}
                          variant={field.value === 'asin' ? 'accent' : 'blue'}
                        >
                          ASIN
                        </Button>
                        <Button
                          type="button"
                          onClick={() => field.onChange('url')}
                          style={{
                            backgroundColor: field.value === 'url' ? '#2563EB' : '#374151',
                            color: 'white',
                            borderColor: field.value === 'url' ? '#2563EB' : '#4B5563'
                          }}
                        >
                          Amazon URL
                        </Button>
                      </div>
                    </FormItem>
                  )}
                />

                {inputType === 'asin' ? (
                  <FormField
                    control={form.control}
                    name="asin"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-white">ASIN</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            placeholder="B08N5WRWNW"
                            className="keplo-input"
                            maxLength={10}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                ) : (
                  <FormField
                    control={form.control}
                    name="url"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-white">Amazon Product URL</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            placeholder="https://amazon.com/dp/B08N5WRWNW"
                            className="keplo-input"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                )}

                <FormField
                  control={form.control}
                  name="marketplace"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-white">Marketplace</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger className="keplo-input">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="keplo-card">
                          {marketplaceOptions.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />

                <div className="flex gap-2 pt-4">
                  <Button
                    type="button"
                    onClick={() => setCreateDialogOpen(false)}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button type="submit" className="flex-1">
                    Start Optimization
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {optimizations.length === 0 ? (
        <Card className="keplo-card text-center py-12">
          <CardContent>
            <Image className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">No Optimizations Yet</h3>
            <p className="text-on-surface-variant mb-6">
              Start your first image optimization to enhance your Amazon product photos
            </p>
            <Button 
              onClick={() => setCreateDialogOpen(true)}
              variant="accent"
            >
              Create First Optimization
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {(optimizations as ImageOptimization[]).map((optimization: ImageOptimization) => (
            <Card key={optimization.id} className="keplo-card group hover:scale-[1.02] transition-transform">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-white text-sm truncate">
                      {optimization.productTitle || `ASIN: ${optimization.asin}`}
                    </CardTitle>
                    <p className="text-on-surface-variant text-xs mt-1">
                      ID: {optimization.id} • {optimization.marketplace.toUpperCase()}
                    </p>
                  </div>
                  <Badge className={`ml-2 text-xs ${getStatusColor(optimization.status)}`}>
                    {optimization.status}
                  </Badge>
                </div>
              </CardHeader>
              
              <CardContent className="pt-0">
                {optimization.currentImageUrl && (
                  <div className="mb-4">
                    <img
                      src={optimization.currentImageUrl}
                      alt="Product"
                      className="w-full h-32 object-cover rounded"
                    />
                  </div>
                )}
                
                <div className="space-y-2 text-sm">
                  {optimization.category && (
                    <div className="text-on-surface-variant">
                      Category: <span className="text-on-surface">{optimization.category}</span>
                    </div>
                  )}
                  {optimization.price && (
                    <div className="text-on-surface-variant">
                      Price: <span className="text-green-400">${optimization.price}</span>
                    </div>
                  )}
                  {optimization.rating && (
                    <div className="text-on-surface-variant">
                      Rating: <span className="text-keplo-accent">{optimization.rating}★</span>
                      {optimization.reviewsCount && (
                        <span className="text-muted-foreground"> ({optimization.reviewsCount})</span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex gap-2 mt-4">
                  <Link href={`/image-optimization/${optimization.id}`}>
                    <Button size="sm" className="flex-1">
                      <Eye className="w-3 h-3 mr-1" />
                      View
                    </Button>
                  </Link>
                  <Button
                    size="sm"
                    onClick={() => window.open(optimization.productUrl, '_blank')}
                    variant="blue"
                  >
                    <ExternalLink className="w-3 h-3" />
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => deleteOptimization(optimization.id)}
                    className="text-red-400 hover:text-red-300"
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}