import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { CreditCard, ImageIcon, ShoppingCart, Coins } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

interface ImageUsageTrackerProps {
  briefId: number;
  onUsageUpdate?: (usage: any) => void;
}

export function ImageUsageTracker({ briefId, onUsageUpdate }: ImageUsageTrackerProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: usage, isLoading, error, isError } = useQuery({
    queryKey: [`/api/briefs/${briefId}/image-usage`],
    refetchInterval: 10000, // Refresh every 10 seconds
  });



  const { data: user } = useQuery({
    queryKey: ['/api/auth/user'],
  });

  const purchaseMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', `/api/briefs/${briefId}/purchase-image-batch`);
      return await response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Purchase Successful",
        description: `You now have ${data.newImageLimit} total images available for this brief`,
      });
      queryClient.invalidateQueries({ queryKey: [`/api/briefs/${briefId}/image-usage`] });
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      if (onUsageUpdate) onUsageUpdate(data);
    },
    onError: (error: any) => {
      const errorData = error.response?.data;
      toast({
        title: "Purchase Failed",
        description: errorData?.message || "Failed to purchase additional images",
        variant: "destructive",
      });
    },
  });

  // Show error state if API request failed
  if (isError && !isLoading) {
    return (
      <Card className="mb-6 border-l-4 border-l-red-500">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-red-500" />
            <CardTitle className="text-lg">Image Usage - Error</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <p className="text-red-600">Failed to load image usage data</p>
            <p className="text-sm text-muted-foreground">
              Error: {error?.message || 'Unknown error occurred'}
            </p>
            <p className="text-xs text-muted-foreground">
              Brief ID: {briefId} | User: {(user as any)?.email || 'Unknown'}
            </p>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => queryClient.invalidateQueries({ queryKey: [`/api/briefs/${briefId}/image-usage`] })}
            >
              Retry
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Show loading state
  if (isLoading || !usage) {
    return (
      <Card className="mb-6">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <ImageIcon className="w-5 h-5" />
            <CardTitle className="text-lg">Image Usage</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-3">
            <div className="h-4 bg-surface-high rounded w-3/4"></div>
            <div className="h-2 bg-surface-high rounded"></div>
            <div className="h-8 bg-surface-high rounded w-1/3"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const { totalImages, allowedImages, batchesPurchased } = usage as any;
  const remainingImages = Math.max(0, allowedImages - totalImages);
  const usagePercentage = (totalImages / allowedImages) * 100;
  const isNearLimit = remainingImages <= 5;
  const isAtLimit = remainingImages === 0;

  return (
    <Card className="mb-6 border-l-4 border-l-blue-500">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-blue-500" />
            <CardTitle className="text-lg">Image Usage</CardTitle>
          </div>
          <Badge variant={isAtLimit ? "destructive" : isNearLimit ? "secondary" : "default"}>
            {remainingImages} remaining
          </Badge>
        </div>
        <CardDescription>
          Track your image generation usage for this design brief
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Usage Progress */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Images Used</span>
            <span className="font-medium">{totalImages} / {allowedImages}</span>
          </div>
          <Progress 
            value={usagePercentage} 
            className={`h-2 ${isAtLimit ? 'bg-red-100' : isNearLimit ? 'bg-keplo-accent' : 'bg-green-100'}`}
          />
        </div>

        {/* Batch Information */}
        <div className="flex items-center justify-between p-3 bg-surface-lowest rounded-lg">
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">Image Batches</span>
          </div>
          <div className="text-sm font-medium">
            {batchesPurchased} × 30 images
          </div>
        </div>

        {/* Purchase More Images */}
        {isNearLimit && (
          <div className="p-4 bg-keplo-accent border border-keplo-accent rounded-lg">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0">
                <CreditCard className="w-5 h-5 text-keplo-accent" />
              </div>
              <div className="flex-1">
                <h4 className="text-sm font-medium text-surface-base mb-1">
                  {isAtLimit ? "Image limit reached" : "Running low on images"}
                </h4>
                <p className="text-sm text-keplo-accent mb-3">
                  {isAtLimit 
                    ? "Purchase additional images to continue generating" 
                    : "Consider purchasing more images before you run out"
                  }
                </p>
                <div className="flex items-center gap-4">
                  <Button
                    size="sm"
                    onClick={() => purchaseMutation.mutate()}
                    disabled={purchaseMutation.isPending}
                    className="bg-keplo-accent hover:bg-keplo-accent text-white"
                  >
                    {purchaseMutation.isPending ? (
                      <div className="flex items-center gap-2">
                        <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                        Processing...
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <Coins className="w-4 h-4" />
                        Buy 30 Images (5 tokens)
                      </div>
                    )}
                  </Button>
                  {user && (
                    <span className="text-sm text-keplo-accent">
                      Your tokens: {(user as any).tokens}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Success State */}
        {!isNearLimit && totalImages > 0 && (
          <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-sm text-green-700">
                You have {remainingImages} images remaining for this brief
              </span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}