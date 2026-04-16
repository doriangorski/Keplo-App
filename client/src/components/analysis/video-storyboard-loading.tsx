import { useEffect, useState } from "react";
import { Loader2, Film, Clock } from "lucide-react";
import { Progress } from "@/components/ui/progress";

interface VideoStoryboardLoadingProps {
  storyboardId: number;
  analysisId: number;
  purpose: string;
  orientation: string;
  duration: number;
}

export function VideoStoryboardLoading({
  storyboardId,
  analysisId,
  purpose,
  orientation,
  duration,
}: VideoStoryboardLoadingProps) {
  const [progress, setProgress] = useState(0);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [statusMessage, setStatusMessage] = useState("Initializing storyboard generation...");
  
  // Simulate progress over 2-3 minutes
  useEffect(() => {
    const totalDuration = 150000; // 2.5 minutes in milliseconds
    const updateInterval = 1000; // Update every second
    
    const progressTimer = setInterval(() => {
      setElapsedTime(prev => {
        const newElapsed = prev + updateInterval;
        
        // Calculate progress (0-95%, leave 5% for final completion)
        const calculatedProgress = Math.min((newElapsed / totalDuration) * 95, 95);
        setProgress(calculatedProgress);
        
        // Update status message based on progress
        if (calculatedProgress < 20) {
          setStatusMessage("Analyzing product and market context...");
        } else if (calculatedProgress < 40) {
          setStatusMessage("Generating creative concepts...");
        } else if (calculatedProgress < 60) {
          setStatusMessage("Creating scene descriptions...");
        } else if (calculatedProgress < 80) {
          setStatusMessage("Generating scene imagery...");
        } else {
          setStatusMessage("Finalizing your storyboard...");
        }
        
        return newElapsed;
      });
    }, updateInterval);
    
    return () => clearInterval(progressTimer);
  }, []);
  
  // Format elapsed time
  const formatTime = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };
  
  // Calculate number of scenes
  const sceneCount = Math.ceil(duration / 4);
  
  return (
    <div className="fixed inset-0 bg-black/90 backdrop-blur-sm z-[9999] flex items-center justify-center">
      <div className="bg-black border border-keplo-accent/50 rounded-lg p-8 max-w-2xl w-full mx-4 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Film className="w-8 h-8 text-keplo-accent animate-pulse" />
            <h2 className="text-2xl font-bold text-white">Creating Your Video Storyboard</h2>
          </div>
          <div className="flex items-center gap-2 text-on-surface-variant">
            <Clock className="w-5 h-5" />
            <span className="text-sm font-mono">{formatTime(elapsedTime)}</span>
          </div>
        </div>
        
        {/* Progress Bar */}
        <div className="mb-6">
          <Progress value={progress} className="h-3 bg-black/50 border border-keplo-accent/30">
            <div 
              className="h-full bg-gradient-to-r from-keplo-accent to-keplo-accent transition-all duration-500 ease-out rounded-sm"
              style={{ width: `${progress}%` }}
            />
          </Progress>
          <div className="flex justify-between mt-2">
            <span className="text-xs text-muted-foreground">Progress: {Math.round(progress)}%</span>
            <span className="text-xs text-muted-foreground">Estimated time: 2-3 minutes</span>
          </div>
        </div>
        
        {/* Status Message */}
        <div className="mb-6 flex items-center gap-3">
          <Loader2 className="w-5 h-5 text-keplo-accent animate-spin" />
          <p className="text-white">{statusMessage}</p>
        </div>
        
        {/* Storyboard Details */}
        <div className="bg-black/50 border border-keplo-accent/20 rounded-lg p-4 mb-6">
          <h3 className="text-keplo-accent font-semibold mb-3">Storyboard Details</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Purpose:</span>
              <span className="text-white max-w-xs text-right truncate">{purpose}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Orientation:</span>
              <span className="text-white capitalize">{orientation} ({orientation === 'horizontal' ? '16:9' : '9:16'})</span>
            </div>
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Duration:</span>
              <span className="text-white">{duration} seconds</span>
            </div>
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Number of Scenes:</span>
              <span className="text-white">{sceneCount} {sceneCount === 1 ? 'scene' : 'scenes'}</span>
            </div>
          </div>
        </div>
        
        {/* AI Generation Info */}
        <div className="bg-keplo-accent/10 border border-keplo-accent/30 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <div className="w-2 h-2 bg-keplo-accent rounded-full mt-1.5 animate-pulse" />
            <div>
              <p className="text-keplo-accent font-semibold mb-1">AI-Powered Generation</p>
              <p className="text-on-surface text-sm leading-relaxed">
                Our AI is creating a compelling storyboard tailored to your product. Each scene will include 
                creative direction and custom-generated imagery designed to maximize engagement and conversion.
              </p>
            </div>
          </div>
        </div>
        
        {/* Footer Note */}
        <p className="text-center text-xs text-muted-foreground mt-6">
          Please keep this window open. You'll be notified when your storyboard is ready.
        </p>
      </div>
    </div>
  );
}