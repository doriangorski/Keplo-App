import { useState, useRef, useEffect } from 'react';
import { cn } from '@/lib/utils';

const S3_BUCKET_DOMAIN = 'keploreplit.s3.eu-north-1.amazonaws.com';

function isS3Url(url: string): boolean {
  return url.includes(S3_BUCKET_DOMAIN);
}

export function resolveImageSrc(src: string): string {
  if (!src) return src;
  if (src.startsWith('data:')) return src;
  if (isS3Url(src)) return src;
  if (src.startsWith('http://') || src.startsWith('https://')) {
    return `/api/image-proxy?url=${encodeURIComponent(src)}`;
  }
  return src;
}

interface OptimizedImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  priority?: 'high' | 'medium' | 'low';
  lazy?: boolean;
  fallbackSrc?: string;
  onLoad?: () => void;
  onError?: () => void;
  className?: string;
  containerClassName?: string;
  showLoadingSpinner?: boolean;
  blurPlaceholder?: string;
  thumbnailSrc?: string;
}

const imageLoadQueue: Array<() => void> = [];
let isProcessingQueue = false;
const CONCURRENT_LOADS = 6;
const LOAD_DELAY = 100;

function processImageQueue() {
  if (isProcessingQueue || imageLoadQueue.length === 0) return;
  
  isProcessingQueue = true;
  const batch = imageLoadQueue.splice(0, CONCURRENT_LOADS);
  
  batch.forEach(loadFn => loadFn());
  
  setTimeout(() => {
    isProcessingQueue = false;
    processImageQueue();
  }, LOAD_DELAY);
}

export function OptimizedImage({
  src,
  alt,
  priority = 'medium',
  lazy = true,
  fallbackSrc,
  onLoad,
  onError,
  className,
  containerClassName,
  showLoadingSpinner = true,
  blurPlaceholder,
  thumbnailSrc,
  ...props
}: OptimizedImageProps) {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [thumbnailFailed, setThumbnailFailed] = useState(false);
  const [isInView, setIsInView] = useState(!lazy);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    if (!lazy || isInView) return;

    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            imageLoadQueue.push(() => {
              setIsInView(true);
            });
            processImageQueue();
            observerRef.current?.disconnect();
          }
        });
      },
      {
        rootMargin: '200px',
        threshold: 0.1
      }
    );

    if (sentinelRef.current) {
      observerRef.current.observe(sentinelRef.current);
    }

    return () => {
      observerRef.current?.disconnect();
    };
  }, [lazy, isInView]);

  const [retryCount, setRetryCount] = useState(0);
  const maxRetries = 3;

  const handleLoad = () => {
    setImageLoaded(true);
    setImageError(false);
    setRetryCount(0);
    onLoad?.();
  };

  const handleError = () => {
    if (thumbnailSrc && !thumbnailFailed) {
      setThumbnailFailed(true);
      return;
    }

    if (retryCount < maxRetries) {
      const retryDelay = Math.min(1000 * Math.pow(2, retryCount), 8000);
      setTimeout(() => {
        setRetryCount(prev => prev + 1);
        if (imgRef.current) {
          const url = new URL(activeSrc, window.location.origin);
          url.searchParams.set('retry', String(retryCount + 1));
          imgRef.current.src = url.toString();
        }
      }, retryDelay);
    } else {
      setImageError(true);
      setImageLoaded(false);
      onError?.();
    }
  };

  const shouldShowImage = isInView || !lazy;

  const effectiveSrc = (thumbnailSrc && !thumbnailFailed) ? thumbnailSrc : src;
  const activeSrc = resolveImageSrc(imageError && fallbackSrc ? fallbackSrc : effectiveSrc);

  return (
    <div ref={sentinelRef} className={cn('relative overflow-hidden', containerClassName)}>
      {blurPlaceholder && !imageLoaded && !imageError && (
        <img
          src={blurPlaceholder}
          alt=""
          aria-hidden="true"
          className={cn(
            'absolute inset-0 w-full h-full object-cover',
            'filter blur-sm scale-110',
            imageLoaded ? 'opacity-0' : 'opacity-100',
            'transition-opacity duration-500'
          )}
        />
      )}

      {shouldShowImage && (
        <img
          ref={imgRef}
          src={activeSrc}
          alt={alt}
          loading={priority === 'high' ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={priority}
          onLoad={handleLoad}
          onError={handleError}
          className={cn(
            'transition-opacity duration-300',
            imageLoaded ? 'opacity-100' : 'opacity-0',
            className
          )}
          {...props}
        />
      )}
      
      {showLoadingSpinner && !blurPlaceholder && !imageLoaded && !imageError && shouldShowImage && (
        <div className="absolute inset-0 flex items-center justify-center bg-surface-low/50 backdrop-blur-sm">
          <div className="animate-spin w-6 h-6 border-2 border-keplo-accent border-t-transparent rounded-full"></div>
        </div>
      )}
      
      {imageError && !fallbackSrc && (
        <div className="absolute inset-0 flex items-center justify-center bg-surface-low/50 backdrop-blur-sm">
          <div className="text-center">
            <div className="w-8 h-8 bg-red-500/20 rounded-lg flex items-center justify-center mx-auto mb-2">
              <span className="text-red-400 text-sm">✕</span>
            </div>
            <p className="text-on-surface-variant text-xs">Failed to load</p>
          </div>
        </div>
      )}
      
      {!shouldShowImage && !blurPlaceholder && (
        <div className="absolute inset-0 bg-surface-low/30 backdrop-blur-sm animate-pulse">
          <div className="w-full h-full flex items-center justify-center">
            <div className="w-8 h-8 bg-surface-high/50 rounded-lg"></div>
          </div>
        </div>
      )}
    </div>
  );
}