import { useState, useEffect, useCallback } from 'react';

interface ImagePreloadOptions {
  priority?: 'high' | 'medium' | 'low';
  lazy?: boolean;
  batchSize?: number;
}

interface PreloadedImage {
  url: string;
  loaded: boolean;
  error: boolean;
}

export function useImagePreloader(imageUrls: string[], options: ImagePreloadOptions = {}) {
  const { priority = 'medium', lazy = false, batchSize = 4 } = options;
  const [preloadedImages, setPreloadedImages] = useState<Map<string, PreloadedImage>>(new Map());
  const [loadingCount, setLoadingCount] = useState(0);

  const preloadImage = useCallback((url: string): Promise<void> => {
    return new Promise((resolve) => {
      const img = new Image();
      
      // Set loading priority
      if (priority === 'high') {
        img.loading = 'eager';
        img.fetchPriority = 'high';
      } else if (priority === 'low') {
        img.loading = 'lazy';
        img.fetchPriority = 'low';
      }

      img.onload = () => {
        setPreloadedImages(prev => new Map(prev.set(url, { url, loaded: true, error: false })));
        setLoadingCount(prev => prev - 1);
        resolve();
      };

      img.onerror = () => {
        setPreloadedImages(prev => new Map(prev.set(url, { url, loaded: false, error: true })));
        setLoadingCount(prev => prev - 1);
        resolve();
      };

      setPreloadedImages(prev => new Map(prev.set(url, { url, loaded: false, error: false })));
      setLoadingCount(prev => prev + 1);
      img.src = url;
    });
  }, [priority]);

  const preloadBatch = useCallback(async (urls: string[], startIndex: number = 0) => {
    const batch = urls.slice(startIndex, startIndex + batchSize);
    if (batch.length === 0) return;

    await Promise.all(batch.map(preloadImage));
    
    // Preload next batch with small delay to prevent overwhelming
    if (startIndex + batchSize < urls.length) {
      setTimeout(() => {
        preloadBatch(urls, startIndex + batchSize);
      }, 100);
    }
  }, [batchSize, preloadImage]);

  useEffect(() => {
    if (imageUrls.length === 0) return;

    // Filter out already loaded images
    const newUrls = imageUrls.filter(url => !preloadedImages.has(url));
    if (newUrls.length === 0) return;

    if (lazy) {
      // For lazy loading, start with first batch only
      preloadBatch(newUrls, 0);
    } else {
      // For eager loading, preload all in batches
      preloadBatch(newUrls);
    }
  }, [imageUrls, lazy, preloadBatch, preloadedImages]);

  const getImageStatus = useCallback((url: string) => {
    return preloadedImages.get(url) || { url, loaded: false, error: false };
  }, [preloadedImages]);

  const isAllLoaded = imageUrls.every(url => preloadedImages.get(url)?.loaded === true);
  const loadedCount = Array.from(preloadedImages.values()).filter(img => img.loaded).length;
  const errorCount = Array.from(preloadedImages.values()).filter(img => img.error).length;

  return {
    preloadedImages: preloadedImages,
    getImageStatus,
    isAllLoaded,
    loadedCount,
    errorCount,
    loadingCount,
    preloadImage
  };
}