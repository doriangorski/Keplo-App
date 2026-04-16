import { useState, useEffect, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';

export interface ImageDetail {
  fullUrl: string;
  thumbnailUrl?: string;
  blurPlaceholder?: string;
}

interface BulkImageData {
  elementId: number;
  elementType: string;
  images: string[];
  imageDetails?: ImageDetail[];
}

interface UseBulkImageLoaderOptions {
  briefId: number;
  enabled?: boolean;
  refetchInterval?: number;
  staleTime?: number;
}

export function useBulkImageLoader({ briefId, enabled = true, refetchInterval = false, staleTime = 30000 }: UseBulkImageLoaderOptions) {
  const [imageCache, setImageCache] = useState<Map<number, string[]>>(new Map());
  const [imageDetailsCache, setImageDetailsCache] = useState<Map<number, ImageDetail[]>>(new Map());
  const [loadingElements, setLoadingElements] = useState<Set<number>>(new Set());

  const { data: bulkData, isLoading, error, refetch } = useQuery({
    queryKey: [`/api/design-briefs/${briefId}/all-images`],
    enabled: enabled && briefId > 0,
    refetchInterval,
    staleTime,
    refetchOnWindowFocus: false,
    retry: 2,
  });

  useEffect(() => {
    if (bulkData && Array.isArray(bulkData)) {
      const newCache = new Map<number, string[]>();
      const newDetailsCache = new Map<number, ImageDetail[]>();
      bulkData.forEach((item: BulkImageData) => {
        if (item.elementId && Array.isArray(item.images)) {
          newCache.set(item.elementId, item.images);
          if (item.imageDetails && Array.isArray(item.imageDetails)) {
            newDetailsCache.set(item.elementId, item.imageDetails);
          } else {
            newDetailsCache.set(item.elementId, item.images.map(url => ({ fullUrl: url })));
          }
        }
      });
      setImageCache(newCache);
      setImageDetailsCache(newDetailsCache);
      
      setLoadingElements(prev => {
        const newSet = new Set(prev);
        bulkData.forEach((item: BulkImageData) => {
          if (item.elementId) {
            newSet.delete(item.elementId);
          }
        });
        return newSet;
      });
    }
  }, [bulkData]);

  const getImagesForElement = useCallback((elementId: number): string[] => {
    return imageCache.get(elementId) || [];
  }, [imageCache]);

  const getImageDetailsForElement = useCallback((elementId: number): ImageDetail[] => {
    return imageDetailsCache.get(elementId) || [];
  }, [imageDetailsCache]);

  const isElementLoading = useCallback((elementId: number): boolean => {
    return loadingElements.has(elementId) || (isLoading && !imageCache.has(elementId));
  }, [loadingElements, isLoading, imageCache]);

  const refreshElement = useCallback(async (elementId: number) => {
    setLoadingElements(prev => new Set(prev.add(elementId)));
    
    try {
      await refetch();
    } catch (error) {
      console.error(`Failed to refresh images for element ${elementId}:`, error);
    } finally {
      setLoadingElements(prev => {
        const newSet = new Set(prev);
        newSet.delete(elementId);
        return newSet;
      });
    }
  }, [refetch]);

  const getAllImages = useCallback((): string[] => {
    const allImages: string[] = [];
    imageCache.forEach(images => {
      allImages.push(...images);
    });
    return allImages;
  }, [imageCache]);

  const getTotalImageCount = useCallback((): number => {
    let count = 0;
    imageCache.forEach(images => {
      count += images.length;
    });
    return count;
  }, [imageCache]);

  const hasImagesForElement = useCallback((elementId: number): boolean => {
    return imageCache.has(elementId) && (imageCache.get(elementId)?.length || 0) > 0;
  }, [imageCache]);

  return {
    getImagesForElement,
    getImageDetailsForElement,
    isElementLoading,
    refreshElement,
    getAllImages,
    getTotalImageCount,
    hasImagesForElement,
    isLoading,
    error,
    refetch,
    imageCache: imageCache
  };
}