import React from 'react';
import { Loader2, StopCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface UnifiedLoadingStageProps {
  title: string;
  subtitle?: string;
  elapsedTime: number;
  estimatedTime?: number;
  onStop?: () => void;
}

export function UnifiedLoadingStage({ 
  title, 
  subtitle = "This process typically takes 2-3 minutes", 
  elapsedTime, 
  estimatedTime = 120,
  onStop
}: UnifiedLoadingStageProps) {
  const formatTime = (seconds: number) => {
    // Handle NaN or invalid values
    if (!seconds || isNaN(seconds) || seconds < 0) {
      return '0:00';
    }
    
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="bg-surface-base/50 rounded-lg p-4 border border-surface-bright">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-keplo-accent" />
          <span className="text-sm font-medium text-on-surface">
            {title}
          </span>
        </div>
        <span className="text-sm text-on-surface-variant font-mono">
          {formatTime(elapsedTime)}
        </span>
      </div>
      
      <div className="w-full bg-surface-bright rounded-full h-1.5">
        <div 
          className="bg-keplo-accent h-1.5 rounded-full transition-all duration-1000"
          style={{ 
            width: elapsedTime < estimatedTime ? `${(elapsedTime / estimatedTime) * 100}%` : '100%' 
          }}
        ></div>
      </div>
      
      <div className="flex items-center justify-between mt-3">
        <p className="text-xs text-on-surface-variant">
          {subtitle}
        </p>
        {onStop && (
          <Button 
            onClick={onStop} 
            variant="outline" 
            size="sm"
            className="text-xs h-7"
          >
            <StopCircle className="w-3 h-3 mr-1" />
            Stop
          </Button>
        )}
      </div>
    </div>
  );
}