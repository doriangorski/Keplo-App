import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { XCircle, RefreshCw, AlertTriangle, RotateCcw } from 'lucide-react';

interface AWSLoadingStageProps {
  isVisible: boolean;
  imageType: 'hero' | 'listing' | 'aplus';
  batchSize: number;
  elapsedTime: number;
  onStop: () => void;
  onCheckImages?: () => void;
  onRetry?: () => void;
  elementId?: number;
  n8nStatus?: 'pending' | 'accepted' | 'failed';
  hasReceivedImages?: boolean;
}

export function AWSLoadingStage({ 
  isVisible, 
  imageType, 
  batchSize, 
  elapsedTime, 
  onStop,
  onCheckImages,
  onRetry,
  elementId,
  n8nStatus = 'pending',
  hasReceivedImages = false
}: AWSLoadingStageProps) {
  const totalTime = 240;
  const intermediateWarningTime = 120;
  const progress = Math.min((elapsedTime / totalTime) * 100, 100);
  const [showIntermediateWarning, setShowIntermediateWarning] = useState(false);
  const [timeoutCheckFired, setTimeoutCheckFired] = useState(false);

  useEffect(() => {
    if (elapsedTime >= intermediateWarningTime && !showIntermediateWarning && !hasReceivedImages) {
      setShowIntermediateWarning(true);
    }
    if (hasReceivedImages && showIntermediateWarning) {
      setShowIntermediateWarning(false);
    }
  }, [elapsedTime, intermediateWarningTime, showIntermediateWarning, hasReceivedImages]);

  useEffect(() => {
    setShowIntermediateWarning(false);
  }, [elementId, imageType]);

  useEffect(() => {
    const checkIntervals = [60, 120, 180, 210];
    for (const interval of checkIntervals) {
      if (elapsedTime >= interval && elapsedTime < interval + 5) {
        console.log(`Automatic image check at ${interval/60} minutes for ${imageType} images`);
        if (onCheckImages) {
          onCheckImages();
        }
        break;
      }
    }
  }, [elapsedTime, imageType, onCheckImages]);

  useEffect(() => {
    if (elapsedTime >= totalTime && !timeoutCheckFired) {
      setTimeoutCheckFired(true);
      console.log(`AWSLoadingStage: Timeout display reached for ${imageType} images - NOT auto-stopping (polling loop handles termination)`);
      if (onCheckImages) {
        onCheckImages();
      }
    }
  }, [elapsedTime, totalTime, imageType, onCheckImages, timeoutCheckFired]);

  if (!isVisible) return null;

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getImageTypeLabel = (type: string): string => {
    switch (type) {
      case 'hero': return 'Hero';
      case 'listing': return 'Listing';
      case 'aplus': return 'A+ Content';
      default: return 'Image';
    }
  };

  const getStatusMessage = (): { icon: string; message: string } => {
    if (n8nStatus === 'failed') {
      return { icon: '❌', message: 'Generation request failed' };
    }
    if (elapsedTime < 10) {
      return { icon: '📤', message: 'Uploading image...' };
    } else if (elapsedTime < 20) {
      return { icon: '🔍', message: 'Reviewing the direction...' };
    } else if (elapsedTime < 30) {
      return { icon: '✨', message: 'Best practices applied...' };
    } else if (n8nStatus === 'accepted') {
      return { icon: '🎨', message: 'Request accepted — generating image...' };
    } else if (elapsedTime < 60) {
      return { icon: '🚀', message: 'Sending for generation...' };
    } else {
      return { icon: '🎨', message: 'Generating the image...' };
    }
  };

  return (
    <Card className="w-full max-w-md mx-auto bg-gradient-to-br from-surface-base to-surface-low text-white">
      <CardContent className="p-6 space-y-6">
        <div className="text-center space-y-2">
          <h3 className="text-lg font-semibold">
            Generating {batchSize} {getImageTypeLabel(imageType)} {batchSize === 1 ? 'Image' : 'Images'}
          </h3>
          
          <div className="flex items-center justify-center gap-2 py-2">
            <span className="text-xl animate-pulse">{getStatusMessage().icon}</span>
            <p className="text-sm text-on-surface animate-pulse">
              {getStatusMessage().message}
            </p>
          </div>
          
          <div className="text-center mt-2">
            <div className="text-2xl font-bold text-blue-400">
              {formatTime(elapsedTime)}
            </div>
            <div className="text-xs text-on-surface-variant">
              Expected: up to 4:00 minutes
            </div>
          </div>
        </div>

        {showIntermediateWarning && elapsedTime < totalTime && (
          <div className="bg-yellow-900/30 border border-yellow-600/50 rounded-lg p-3 space-y-2">
            <div className="flex items-center gap-2 text-yellow-400">
              <AlertTriangle className="w-4 h-4" />
              <span className="text-sm font-medium">Taking longer than expected</span>
            </div>
            <p className="text-xs text-yellow-300/80">
              No images detected yet after 2 minutes. You can retry or keep waiting.
            </p>
            {onRetry && (
              <Button
                onClick={onRetry}
                size="sm"
                variant="outline"
                className="bg-yellow-700/50 border-yellow-600 text-yellow-300 hover:bg-yellow-600 hover:text-white mt-1"
              >
                <RotateCcw className="w-3 h-3 mr-1" />
                Retry Generation
              </Button>
            )}
          </div>
        )}

        <div className="space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-on-surface">Progress</span>
            <span className="text-on-surface">{Math.round(progress)}%</span>
          </div>
          <div className="w-full bg-surface-bright rounded-full h-4">
            <div 
              className="bg-gradient-to-r from-blue-500 to-green-500 h-4 rounded-full transition-all duration-500 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="flex gap-3 justify-center">
          <Button
            onClick={onStop}
            variant="outline"
            className="bg-surface-bright text-on-surface hover:bg-surface-high hover:text-white"
          >
            <XCircle className="w-4 h-4 mr-2" />
            Stop Generation
          </Button>
          
          {onCheckImages && (
            <Button
              onClick={onCheckImages}
              variant="outline"
              className="bg-blue-700 border-blue-600 text-blue-300 hover:bg-blue-600 hover:text-white"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Check Images
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}