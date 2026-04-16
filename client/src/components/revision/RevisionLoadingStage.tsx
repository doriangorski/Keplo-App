import React, { useState, useEffect } from 'react';
import { CheckCircle, Clock, AlertCircle, RefreshCw } from 'lucide-react';
import { useWebSocket } from '@/hooks/useWebSocket';

interface RevisionLoadingStageProps {
  briefId: number;
  onComplete: () => void;
  onError: (error: string) => void;
}

export function RevisionLoadingStage({ briefId, onComplete, onError }: RevisionLoadingStageProps) {
  const [currentStage, setCurrentStage] = useState<'processing' | 'completed' | 'failed'>('processing');
  const [message, setMessage] = useState('Processing your revision request...');
  const [timeElapsed, setTimeElapsed] = useState(0);
  const { subscribe } = useWebSocket();

  // Timer for elapsed time
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeElapsed(prev => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // WebSocket subscription for revision updates
  useEffect(() => {
    const unsubscribe = subscribe(`revision-${briefId}`, (message) => {
      if (message.type === 'revision_update' && message.briefId === briefId) {
        console.log('📄 Revision update received:', message);
        
        setCurrentStage(message.status);
        
        switch (message.status) {
          case 'processing':
            setMessage(message.message || 'Processing your revision request...');
            break;
          case 'completed':
            setMessage('Revision processing complete!');
            setTimeout(() => {
              onComplete();
            }, 1500);
            break;
          case 'failed':
            setMessage(message.message || 'Revision processing failed');
            onError(message.message || 'Processing failed');
            break;
        }
      }
    });

    return unsubscribe;
  }, [briefId, subscribe, onComplete, onError]);

  // Auto-timeout after 5 minutes
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (currentStage === 'processing') {
        setCurrentStage('failed');
        setMessage('Processing timeout - please try again');
        onError('Processing timeout');
      }
    }, 300000); // 5 minutes

    return () => clearTimeout(timeout);
  }, [currentStage, onError]);

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const getStageIcon = () => {
    switch (currentStage) {
      case 'processing':
        return <RefreshCw className="w-8 h-8 text-blue-500 animate-spin" />;
      case 'completed':
        return <CheckCircle className="w-8 h-8 text-green-500" />;
      case 'failed':
        return <AlertCircle className="w-8 h-8 text-red-500" />;
    }
  };

  const getStageColor = () => {
    switch (currentStage) {
      case 'processing':
        return 'text-blue-500';
      case 'completed':
        return 'text-green-500';
      case 'failed':
        return 'text-red-500';
    }
  };



  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-surface-low dark:bg-surface-low rounded-lg p-8 max-w-md w-full mx-4">
        <div className="text-center space-y-6">
          {/* Icon */}
          <div className="flex justify-center">
            {getStageIcon()}
          </div>

          {/* Title */}
          <h2 className="text-2xl font-bold text-on-surface dark:text-white">
            Content Revision
          </h2>

          {/* Message */}
          <p className={`text-lg ${getStageColor()}`}>
            {message}
          </p>

          {/* Time elapsed */}
          <div className="flex items-center justify-center space-x-2 text-sm text-muted-foreground dark:text-on-surface-variant">
            <Clock className="w-4 h-4" />
            <span>Time elapsed: {formatTime(timeElapsed)}</span>
          </div>

          {/* Processing stages */}
          <div className="space-y-3">
            <div className="flex items-center space-x-3">
              <div className="w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center">
                <CheckCircle className="w-4 h-4 text-white" />
              </div>
              <span className="text-sm text-muted-foreground dark:text-on-surface">
                Revision request submitted
              </span>
            </div>
            
            <div className="flex items-center space-x-3">
              <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
                currentStage === 'processing' ? 'bg-blue-500' : 
                currentStage === 'completed' ? 'bg-green-500' : 
                'bg-surface-bright'
              }`}>
                {currentStage === 'processing' ? (
                  <RefreshCw className="w-4 h-4 text-white animate-spin" />
                ) : currentStage === 'completed' ? (
                  <CheckCircle className="w-4 h-4 text-white" />
                ) : (
                  <Clock className="w-4 h-4 text-muted-foreground" />
                )}
              </div>
              <span className="text-sm text-muted-foreground dark:text-on-surface">
                Processing creative directions
              </span>
            </div>
            
            <div className="flex items-center space-x-3">
              <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
                currentStage === 'completed' ? 'bg-green-500' : 'bg-surface-bright'
              }`}>
                {currentStage === 'completed' ? (
                  <CheckCircle className="w-4 h-4 text-white" />
                ) : (
                  <Clock className="w-4 h-4 text-muted-foreground" />
                )}
              </div>
              <span className="text-sm text-muted-foreground dark:text-on-surface">
                Updating design brief
              </span>
            </div>
          </div>

          {/* Expected time */}
          {currentStage === 'processing' && (
            <div className="text-xs text-muted-foreground dark:text-on-surface-variant">
              Expected processing time: 1-2 minutes
            </div>
          )}
        </div>
      </div>
    </div>
  );
}