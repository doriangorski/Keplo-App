import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { Download, Eye, X } from 'lucide-react';

interface DynamicImageContainerProps {
  imageUrl: string;
  title: string;
  index?: number;
  onDownload: () => void;
  onRemove: () => void;
  showZoom?: boolean;
  onZoom?: () => void;
}

export function DynamicImageContainer({ 
  imageUrl, 
  title, 
  index = 0, 
  onDownload, 
  onRemove,
  showZoom,
  onZoom 
}: DynamicImageContainerProps) {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageDimensions, setImageDimensions] = useState<{ width: number; height: number } | null>(null);

  // Debug logging
  console.log('🖼️ DynamicImageContainer props:', { imageUrl, title, index });

  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    console.error('❌ Image failed to load:', imageUrl);
    console.error('Error event:', e);
  };

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    setImageDimensions({ width: img.naturalWidth, height: img.naturalHeight });
    setImageLoaded(true);
  };

  const getAspectRatio = () => {
    if (!imageDimensions) return 'aspect-square';
    
    const ratio = imageDimensions.width / imageDimensions.height;
    
    if (ratio > 1.5) return 'aspect-[3/2]';
    if (ratio > 1.2) return 'aspect-[4/3]';
    if (ratio < 0.8) return 'aspect-[2/3]';
    return 'aspect-square';
  };

  return (
    <div className="space-y-1">
      <div className={`relative ${getAspectRatio()} rounded-lg overflow-hidden bg-surface-low dark:bg-surface-low border border-surface-high dark:border-surface-bright shadow-sm hover:shadow-md transition-all duration-200`}>
        <img
          src={imageUrl}
          alt={`${title} ${(index || 0) + 1}`}
          className="w-full h-full object-cover"
          onLoad={handleImageLoad}
          onError={handleImageError}
        />
      </div>
      
      <p className="text-xs text-center text-muted-foreground dark:text-on-surface-variant truncate">
        {title}
      </p>
      
      {/* Control buttons below image */}
      <div className="flex justify-center gap-1">
        <Dialog>
          <DialogTrigger asChild>
            <Button
              size="sm"
              variant="ghost"
              className="h-5 w-5 p-0 text-muted-foreground hover:text-on-surface-variant dark:text-on-surface-variant dark:hover:text-on-surface"
            >
              <Eye className="w-3 h-3" />
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] p-2">
            <div className="relative">
              <img
                src={imageUrl}
                alt="Zoomed image"
                className="w-full h-auto max-h-[85vh] object-contain rounded-md"
              />
            </div>
          </DialogContent>
        </Dialog>

        <Button
          size="sm"
          variant="ghost"
          className="h-5 w-5 p-0 text-muted-foreground hover:text-on-surface-variant dark:text-on-surface-variant dark:hover:text-on-surface"
          onClick={onDownload}
        >
          <Download className="w-3 h-3" />
        </Button>

        <Button
          size="sm"
          variant="ghost"
          className="h-5 w-5 p-0 text-muted-foreground hover:text-red-500 dark:text-on-surface-variant dark:hover:text-red-400"
          onClick={onRemove}
        >
          <X className="w-3 h-3" />
        </Button>
      </div>
    </div>
  );
}