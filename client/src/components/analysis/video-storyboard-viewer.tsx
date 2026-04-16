import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { 
  Film, 
  Edit, 
  RefreshCw, 
  Upload, 
  Play, 
  Check, 
  X,
  Image as ImageIcon,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Video
} from "lucide-react";
import type { VideoStoryboard, VideoScene } from "@shared/schema";

interface VideoStoryboardViewerProps {
  analysisId: number;
  onClose: () => void;
}

export function VideoStoryboardViewer({ analysisId, onClose }: VideoStoryboardViewerProps) {
  const { toast } = useToast();
  const [editingScene, setEditingScene] = useState<number | null>(null);
  const [editedText, setEditedText] = useState("");
  const [currentSceneIndex, setCurrentSceneIndex] = useState(0);
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Fetch storyboard data
  const { data: storyboardData, isLoading, refetch } = useQuery({
    queryKey: [`/api/analyses/${analysisId}/video-storyboard`],
    enabled: !!analysisId,
  });
  
  const storyboard: VideoStoryboard | null = storyboardData?.storyboards?.[0] || null;
  const scenes: VideoScene[] = storyboardData?.scenes || [];
  
  // Update scene text mutation
  const updateSceneMutation = useMutation({
    mutationFn: async ({ sceneId, text }: { sceneId: number; text: string }) => {
      return apiRequest(`/api/video-scenes/${sceneId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ creativeDirection: text }),
      });
    },
    onSuccess: () => {
      toast({ title: "Scene updated successfully" });
      setEditingScene(null);
      refetch();
    },
    onError: () => {
      toast({ 
        title: "Failed to update scene",
        variant: "destructive" 
      });
    },
  });
  
  // Regenerate scene image mutation
  const regenerateImageMutation = useMutation({
    mutationFn: async (sceneId: number) => {
      return apiRequest(`/api/video-scenes/${sceneId}/regenerate-image`, {
        method: "POST",
      });
    },
    onSuccess: () => {
      toast({ title: "Regenerating image..." });
      // Will get WebSocket update when complete
    },
    onError: () => {
      toast({ 
        title: "Failed to regenerate image",
        variant: "destructive" 
      });
    },
  });
  
  // Generate final video mutation
  const generateVideoMutation = useMutation({
    mutationFn: async () => {
      return apiRequest(`/api/video-storyboards/${storyboard?.id}/generate-video`, {
        method: "POST",
      });
    },
    onSuccess: () => {
      toast({ 
        title: "Video generation started",
        description: "This will take 15-30 minutes. You'll be notified when it's ready."
      });
    },
    onError: () => {
      toast({ 
        title: "Failed to start video generation",
        variant: "destructive" 
      });
    },
  });
  
  // Regenerate entire storyboard mutation
  const regenerateStoryboardMutation = useMutation({
    mutationFn: async () => {
      return apiRequest(`/api/video-storyboards/${storyboard?.id}/regenerate`, {
        method: "POST",
      });
    },
    onSuccess: () => {
      toast({ 
        title: "Regenerating storyboard...",
        description: "This will take 2-3 minutes."
      });
      // Will close and show loading
    },
    onError: () => {
      toast({ 
        title: "Failed to regenerate storyboard",
        variant: "destructive" 
      });
    },
  });
  
  const handleEditScene = (scene: VideoScene) => {
    setEditingScene(scene.id);
    setEditedText(scene.creativeDirection);
  };
  
  const handleSaveSceneEdit = () => {
    if (editingScene && editedText.trim()) {
      updateSceneMutation.mutate({
        sceneId: editingScene,
        text: editedText.trim()
      });
    }
  };
  
  const handleCancelEdit = () => {
    setEditingScene(null);
    setEditedText("");
  };
  
  const navigateScene = (direction: 'prev' | 'next') => {
    if (direction === 'prev' && currentSceneIndex > 0) {
      setCurrentSceneIndex(currentSceneIndex - 1);
    } else if (direction === 'next' && currentSceneIndex < scenes.length - 1) {
      setCurrentSceneIndex(currentSceneIndex + 1);
    }
  };
  
  const handleCustomImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    // Validate file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      toast({
        title: "Invalid file type",
        description: "Please upload a JPG, PNG, GIF, or WEBP image",
        variant: "destructive"
      });
      return;
    }
    
    // Validate file size (10MB limit)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      toast({
        title: "File too large",
        description: "Please upload an image smaller than 10MB",
        variant: "destructive"
      });
      return;
    }
    
    setUploadingImage(true);
    
    try {
      const formData = new FormData();
      formData.append('image', file);
      
      const response = await fetch(`/api/video-scenes/${currentScene.id}/custom-image`, {
        method: 'POST',
        credentials: 'include',
        body: formData
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to upload image');
      }
      
      const result = await response.json();
      
      toast({
        title: "Image uploaded successfully",
        description: "Your custom image has been applied to this scene"
      });
      
      // Refetch storyboard data to get updated scene
      await refetch();
      
    } catch (error: any) {
      console.error('Upload error:', error);
      toast({
        title: "Upload failed",
        description: error.message || "Failed to upload custom image",
        variant: "destructive"
      });
    } finally {
      setUploadingImage(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };
  
  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-black/90 backdrop-blur-sm z-[9999] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-keplo-accent animate-spin" />
      </div>
    );
  }
  
  if (!storyboard || !scenes.length) {
    return (
      <div className="fixed inset-0 bg-black/90 backdrop-blur-sm z-[9999] flex items-center justify-center">
        <div className="bg-black border border-keplo-accent/50 rounded-lg p-8 max-w-md">
          <p className="text-white mb-4">No storyboard found</p>
          <Button onClick={onClose} variant="accent">
            Close
          </Button>
        </div>
      </div>
    );
  }
  
  const currentScene = scenes[currentSceneIndex];
  const isVideoReady = storyboard.status === 'video_completed' && storyboard.videoUrl;
  const isVideoGenerating = storyboard.status === 'video_generating';
  
  return (
    <div className="fixed inset-0 bg-black/95 backdrop-blur-sm z-[9999] overflow-auto">
      <div className="min-h-screen p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <Film className="w-8 h-8 text-keplo-accent" />
              <h1 className="text-2xl md:text-3xl font-bold text-white">Video Storyboard</h1>
            </div>
            <Button
              onClick={onClose}
              variant="ghost"
              className="text-white hover:bg-surface-low/10"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>
          
          {/* Storyboard Info Bar */}
          <div className="bg-black/50 border border-keplo-accent/30 rounded-lg p-4 mb-6">
            <div className="flex flex-wrap gap-6 text-sm">
              <div>
                <span className="text-on-surface-variant">Orientation:</span>
                <span className="text-white ml-2 capitalize">
                  {storyboard.orientation} ({storyboard.orientation === 'horizontal' ? '16:9' : '9:16'})
                </span>
              </div>
              <div>
                <span className="text-on-surface-variant">Duration:</span>
                <span className="text-white ml-2">{storyboard.durationSeconds} seconds</span>
              </div>
              <div>
                <span className="text-on-surface-variant">Scenes:</span>
                <span className="text-white ml-2">{scenes.length}</span>
              </div>
              <div>
                <span className="text-on-surface-variant">Purpose:</span>
                <span className="text-white ml-2">{storyboard.purpose}</span>
              </div>
            </div>
          </div>
          
          {/* Main Content Area */}
          <div className="grid lg:grid-cols-2 gap-6 mb-6">
            {/* Scene Preview */}
            <div className="bg-black border border-keplo-accent/30 rounded-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-white">
                  Scene {currentSceneIndex + 1} of {scenes.length}
                </h2>
                <div className="flex gap-2">
                  <Button
                    onClick={() => navigateScene('prev')}
                    disabled={currentSceneIndex === 0}
                    size="sm"
                    variant="ghost"
                    className="text-white hover:bg-surface-low/10 disabled:opacity-50"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <Button
                    onClick={() => navigateScene('next')}
                    disabled={currentSceneIndex === scenes.length - 1}
                    size="sm"
                    variant="ghost"
                    className="text-white hover:bg-surface-low/10 disabled:opacity-50"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              
              {/* Scene Image */}
              <div className="aspect-video bg-black/50 rounded-lg mb-4 relative overflow-hidden">
                {currentScene.imageUrl || currentScene.customImageUrl ? (
                  <img
                    src={currentScene.customImageUrl || currentScene.imageUrl}
                    alt={`Scene ${currentSceneIndex + 1}`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <ImageIcon className="w-16 h-16 text-muted-foreground" />
                  </div>
                )}
                {currentScene.isEdited && (
                  <div className="absolute top-2 right-2 bg-keplo-accent text-black px-2 py-1 rounded-sm text-xs font-semibold">
                    Edited
                  </div>
                )}
              </div>
              
              {/* Scene Actions */}
              <div className="flex gap-2">
                <Button
                  onClick={() => regenerateImageMutation.mutate(currentScene.id)}
                  disabled={regenerateImageMutation.isPending}
                  size="sm"
                  className="bg-keplo-accent/10 text-keplo-accent hover:bg-keplo-accent/20 border border-keplo-accent/30"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Regenerate Image
                </Button>
                <Button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingImage}
                  size="sm"
                  variant="ghost"
                  className="text-white hover:bg-surface-low/10"
                  data-testid="upload-custom-image"
                >
                  {uploadingImage ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Upload className="w-4 h-4 mr-2" />
                  )}
                  {uploadingImage ? 'Uploading...' : 'Upload Custom'}
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
                  onChange={handleCustomImageUpload}
                  className="hidden"
                  data-testid="file-input"
                />
              </div>
            </div>
            
            {/* Scene Details */}
            <div className="bg-black border border-keplo-accent/30 rounded-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-white">Creative Direction</h2>
                {editingScene !== currentScene.id && (
                  <Button
                    onClick={() => handleEditScene(currentScene)}
                    size="sm"
                    variant="ghost"
                    className="text-keplo-accent hover:bg-keplo-accent/10"
                  >
                    <Edit className="w-4 h-4 mr-2" />
                    Edit
                  </Button>
                )}
              </div>
              
              {editingScene === currentScene.id ? (
                <div className="space-y-4">
                  <Textarea
                    value={editedText}
                    onChange={(e) => setEditedText(e.target.value)}
                    className="min-h-[200px] bg-black/50 border-keplo-accent/30 text-white"
                    data-testid="scene-text-editor"
                  />
                  <div className="flex gap-2">
                    <Button
                      onClick={handleSaveSceneEdit}
                      disabled={updateSceneMutation.isPending}
                      variant="accent"
                    >
                      <Check className="w-4 h-4 mr-2" />
                      Save
                    </Button>
                    <Button
                      onClick={handleCancelEdit}
                      variant="ghost"
                      className="text-white hover:bg-surface-low/10"
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="bg-black/50 rounded-lg p-4">
                  <p className="text-white leading-relaxed whitespace-pre-wrap">
                    {currentScene.creativeDirection}
                  </p>
                </div>
              )}
              
              {/* Scene Duration Info */}
              <div className="mt-4 pt-4 border-t border-keplo-accent/20">
                <div className="flex items-center gap-2 text-sm text-on-surface-variant">
                  <Film className="w-4 h-4" />
                  <span>Duration: 4 seconds ({(currentSceneIndex * 4) + 1}-{(currentSceneIndex + 1) * 4}s)</span>
                </div>
              </div>
            </div>
          </div>
          
          {/* Scene Timeline */}
          <div className="bg-black/50 border border-keplo-accent/30 rounded-lg p-4 mb-6">
            <h3 className="text-white font-semibold mb-3">Scene Timeline</h3>
            <div className="flex gap-2 overflow-x-auto pb-2">
              {scenes.map((scene, index) => (
                <button
                  key={scene.id}
                  onClick={() => setCurrentSceneIndex(index)}
                  className={`flex-shrink-0 w-24 h-16 rounded-lg border-2 transition-all ${
                    index === currentSceneIndex
                      ? 'border-keplo-accent ring-2 ring-keplo-accent/50'
                      : 'border-keplo-accent/30 hover:border-keplo-accent/50'
                  } relative overflow-hidden`}
                  data-testid={`scene-thumbnail-${index}`}
                >
                  {scene.imageUrl || scene.customImageUrl ? (
                    <img
                      src={scene.customImageUrl || scene.imageUrl}
                      alt={`Scene ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-black/50 flex items-center justify-center">
                      <span className="text-xs text-muted-foreground">{index + 1}</span>
                    </div>
                  )}
                  {scene.isEdited && (
                    <div className="absolute top-0.5 right-0.5 w-2 h-2 bg-keplo-accent rounded-full" />
                  )}
                </button>
              ))}
            </div>
          </div>
          
          {/* Action Buttons */}
          <div className="flex flex-wrap gap-4">
            {isVideoReady ? (
              <Button
                onClick={() => window.open(storyboard.videoUrl, '_blank')}
                className="bg-green-600 text-white hover:bg-green-700"
              >
                <Play className="w-5 h-5 mr-2" />
                Watch Video
              </Button>
            ) : isVideoGenerating ? (
              <Button disabled variant="accent" className="opacity-50">
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Video Generating (15-30 min)
              </Button>
            ) : (
              <Button
                onClick={() => generateVideoMutation.mutate()}
                disabled={generateVideoMutation.isPending}
                variant="accent"
                data-testid="generate-video-button"
              >
                <Video className="w-5 h-5 mr-2" />
                Generate Video
              </Button>
            )}
            
            <Button
              onClick={() => regenerateStoryboardMutation.mutate()}
              disabled={regenerateStoryboardMutation.isPending || isVideoGenerating}
              variant="outline"
              className="border-keplo-accent/30 text-white hover:bg-keplo-accent/10"
            >
              <Sparkles className="w-5 h-5 mr-2" />
              Regenerate Entire Storyboard
            </Button>
            
            <Button
              onClick={onClose}
              variant="ghost"
              className="text-white hover:bg-surface-low/10"
            >
              Close
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}