import { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Sparkles, Loader2, MessageSquare, Clock, ImageIcon, Upload, X, Trash2, Check } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { queryClient } from '@/lib/queryClient';
import { useQuery } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';

interface ReferenceImage {
  id: number;
  briefId: number;
  scope: string;
  elementId: number | null;
  imageUrl: string;
  originalFilename: string | null;
  createdAt: string;
}

function getRefImageScope(elementType?: string, elementId?: number): string {
  if (!elementType) return `element_${elementId}`;
  if (elementType.includes('hero')) return `hero_${elementId}`;
  if (elementType.includes('listing_image')) return 'listing';
  if (elementType.includes('aplus')) return 'aplus';
  return `element_${elementId}`;
}

interface FeedbackPromptDialogProps {
  isOpen: boolean;
  onClose: () => void;
  elementId: number;
  briefId: number;
  elementType: string;
  generatedImages?: string[];
  onProceed: (feedback: string, referenceImageUrl?: string) => void;
}

export const FeedbackPromptDialog: React.FC<FeedbackPromptDialogProps> = ({
  isOpen,
  onClose,
  elementId,
  briefId,
  elementType,
  generatedImages,
  onProceed,
}) => {
  const [feedback, setFeedback] = useState('');
  const [selectedRefImage, setSelectedRefImage] = useState<ReferenceImage | null>(null);
  const [selectedGeneratedImageUrl, setSelectedGeneratedImageUrl] = useState<string | null>(null);
  const [isUploadingRef, setIsUploadingRef] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const scope = getRefImageScope(elementType, elementId);

  const historyQuery = useQuery<{ success: boolean; history: { id: number; feedback: string; createdAt: string }[] }>({
    queryKey: ['/api/brief-elements', elementId, 'feedback-history'],
    queryFn: async () => {
      const response = await apiRequest('GET', `/api/brief-elements/${elementId}/feedback-history`);
      return response.json();
    },
    enabled: isOpen && !!elementId,
    staleTime: 10000,
  });

  const refImagesQuery = useQuery<{ success: boolean; images: ReferenceImage[] }>({
    queryKey: ['/api/reference-images', briefId, scope],
    queryFn: async () => {
      const response = await apiRequest('GET', `/api/reference-images?briefId=${briefId}&scope=${scope}`);
      return response.json();
    },
    enabled: isOpen && !!briefId && !!scope,
    staleTime: 15000,
  });

  const refImages = refImagesQuery.data?.images || [];
  const historyItems = historyQuery.data?.history || [];

  useEffect(() => {
    if (!isOpen) {
      setFeedback('');
      setSelectedRefImage(null);
      setSelectedGeneratedImageUrl(null);
    }
  }, [isOpen]);

  const handleUploadRefImage = async (file: File) => {
    setIsUploadingRef(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('briefId', String(briefId));
      formData.append('scope', scope);
      if (elementType?.includes('hero')) {
        formData.append('elementId', String(elementId));
      }

      const response = await fetch('/api/reference-images/upload', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });
      const data = await response.json();

      if (data.success && data.referenceImage) {
        setSelectedRefImage(data.referenceImage);
        setSelectedGeneratedImageUrl(null);
        queryClient.invalidateQueries({ queryKey: ['/api/reference-images', briefId, scope] });
        toast({ title: "Reference Image Uploaded", description: file.name });
      } else {
        throw new Error(data.message || 'Upload failed');
      }
    } catch (err: any) {
      console.error('Error uploading reference image:', err);
      toast({ title: "Upload Failed", description: err.message || "Could not upload reference image.", variant: "destructive" });
    } finally {
      setIsUploadingRef(false);
    }
  };

  const handleDeleteRefImage = async (imageId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await apiRequest('DELETE', `/api/reference-images/${imageId}`);
      if (selectedRefImage?.id === imageId) {
        setSelectedRefImage(null);
      }
      queryClient.invalidateQueries({ queryKey: ['/api/reference-images', briefId, scope] });
      toast({ title: "Reference Image Removed" });
    } catch (err) {
      console.error('Error deleting reference image:', err);
      toast({ title: "Delete Failed", description: "Could not remove reference image.", variant: "destructive" });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleUploadRefImage(file);
    }
    if (e.target) e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      handleUploadRefImage(file);
    }
  };

  const handleGenerateWithFeedback = async () => {
    const trimmed = feedback.trim();
    if (!trimmed) return;

    try {
      await apiRequest('POST', `/api/brief-elements/${elementId}/feedback-history`, {
        feedback: trimmed,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/brief-elements', elementId, 'feedback-history'] });
    } catch (err) {
      console.error('Failed to save feedback to history:', err);
    }

    onProceed(trimmed, selectedGeneratedImageUrl || selectedRefImage?.imageUrl);
  };

  const handleGenerateWithoutFeedback = () => {
    onProceed('', selectedGeneratedImageUrl || selectedRefImage?.imageUrl);
  };

  const handleChipClick = (text: string) => {
    setFeedback(text);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="w-[95vw] max-w-lg bg-card border-border text-foreground max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <MessageSquare className="w-5 h-5 text-keplo-accent" />
            Any specific feedback or direction?
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <p className="text-sm text-on-surface-variant">
            Help us generate better ideas by sharing what you're looking for, or skip to generate freely.
          </p>

          <Textarea
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="e.g. More lifestyle shots, brighter colors, focus on product durability..."
            className="min-h-[100px] bg-surface-base border-surface-bright/30 text-foreground placeholder:text-muted-foreground resize-none focus:border-keplo-accent/60 focus:ring-1 focus:ring-keplo-accent/20"
          />

          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium text-on-surface-variant">
              <ImageIcon className="w-4 h-4" />
              Reference Image
              {selectedRefImage && (
                <span className="inline-flex items-center gap-1 text-xs text-green-400 ml-1 bg-green-400/10 px-1.5 py-0.5 rounded-full">
                  <Check className="w-3 h-3" />
                  Uploaded image attached
                </span>
              )}
              {selectedGeneratedImageUrl && (
                <span className="inline-flex items-center gap-1 text-xs text-blue-400 ml-1 bg-blue-400/10 px-1.5 py-0.5 rounded-full">
                  <Check className="w-3 h-3" />
                  Generated image attached
                </span>
              )}
            </div>

            <div className={`rounded-lg p-2.5 transition-colors ${selectedRefImage ? 'bg-green-400/5 border border-green-400/20' : 'bg-transparent'}`}>
              <div className="text-[10px] uppercase tracking-wider text-on-surface-variant/70 font-medium mb-1.5">Upload</div>
              <div className="flex gap-3 items-start">
                <div
                  className={`relative flex-shrink-0 w-20 h-20 rounded-lg border-2 border-dashed transition-colors cursor-pointer flex items-center justify-center ${
                    isUploadingRef ? 'border-keplo-accent/50 bg-keplo-accent/5' : selectedRefImage ? 'border-green-400/50 bg-green-400/5' : 'border-surface-bright/60 hover:border-keplo-accent/40 bg-surface-low/40'
                  }`}
                  onClick={() => fileInputRef.current?.click()}
                  onDrop={handleDrop}
                  onDragOver={(e) => e.preventDefault()}
                >
                  {isUploadingRef ? (
                    <Loader2 className="w-5 h-5 text-keplo-accent animate-spin" />
                  ) : selectedRefImage ? (
                    <>
                      <img
                        src={selectedRefImage.imageUrl}
                        alt="Selected reference"
                        className="w-full h-full object-cover rounded-md"
                      />
                      <button
                        onClick={(e) => { e.stopPropagation(); setSelectedRefImage(null); }}
                        className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center shadow-md hover:bg-red-600 transition-colors"
                      >
                        <X className="w-3 h-3 text-white" />
                      </button>
                    </>
                  ) : (
                    <div className="flex flex-col items-center gap-1">
                      <Upload className="w-4 h-4 text-muted-foreground" />
                      <span className="text-[10px] text-muted-foreground">Upload</span>
                    </div>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </div>

                {refImages.length > 0 && (
                  <div className="flex gap-2 overflow-x-auto flex-1 py-0.5">
                    {refImages.map((img) => (
                      <div
                        key={img.id}
                        className={`relative flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden cursor-pointer border-2 transition-all group ${
                          selectedRefImage?.id === img.id
                            ? 'border-green-400 shadow-md shadow-green-400/20'
                            : 'border-transparent hover:border-surface-bright'
                        }`}
                        onClick={() => { setSelectedRefImage(selectedRefImage?.id === img.id ? null : img); setSelectedGeneratedImageUrl(null); }}
                      >
                        <img
                          src={img.imageUrl}
                          alt={img.originalFilename || 'Reference'}
                          className="w-full h-full object-cover"
                        />
                        <button
                          onClick={(e) => handleDeleteRefImage(img.id, e)}
                          className="absolute top-0.5 right-0.5 w-4 h-4 bg-black/70 rounded-full items-center justify-center hidden group-hover:flex hover:bg-red-500 transition-colors"
                        >
                          <Trash2 className="w-2.5 h-2.5 text-white" />
                        </button>
                        {selectedRefImage?.id === img.id && (
                          <div className="absolute inset-0 bg-green-400/20 flex items-center justify-center">
                            <Check className="w-4 h-4 text-white drop-shadow-md" />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {generatedImages && generatedImages.length > 0 && (
              <div className={`rounded-lg p-2.5 transition-colors ${selectedGeneratedImageUrl ? 'bg-blue-400/5 border border-blue-400/20' : 'border border-surface-bright/20 bg-transparent'}`}>
                <div className="text-[10px] uppercase tracking-wider text-on-surface-variant/70 font-medium mb-1.5">From generated images</div>
                <div className="flex gap-2 flex-wrap py-0.5 max-h-[120px] overflow-y-auto">
                  {generatedImages.map((url, idx) => (
                    <div
                      key={idx}
                      className={`relative flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden cursor-pointer border-2 transition-all ${
                        selectedGeneratedImageUrl === url
                          ? 'border-blue-400 shadow-md shadow-blue-400/20'
                          : 'border-transparent hover:border-surface-bright'
                      }`}
                      onClick={() => {
                        setSelectedGeneratedImageUrl(selectedGeneratedImageUrl === url ? null : url);
                        setSelectedRefImage(null);
                      }}
                    >
                      <img
                        src={url}
                        alt={`Generated ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      {selectedGeneratedImageUrl === url && (
                        <div className="absolute inset-0 bg-blue-400/20 flex items-center justify-center">
                          <Check className="w-4 h-4 text-white drop-shadow-md" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {historyItems.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs text-on-surface-variant">
                <Clock className="w-3 h-3" />
                <span>Previous feedback</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {historyItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => handleChipClick(item.feedback)}
                    className="px-2.5 py-1.5 text-xs bg-surface-low/80 hover:bg-surface-bright/60 text-on-surface-variant hover:text-foreground rounded-full border border-surface-bright/30 hover:border-keplo-accent/40 transition-colors max-w-[200px] truncate"
                    title={item.feedback}
                  >
                    {item.feedback.length > 40 ? `${item.feedback.substring(0, 40)}...` : item.feedback}
                  </button>
                ))}
              </div>
            </div>
          )}

          {historyQuery.isLoading && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="w-3 h-3 animate-spin" />
              Loading history...
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <Button
              onClick={handleGenerateWithoutFeedback}
              variant="outline"
              className="flex-1 border-surface-bright/40 bg-transparent hover:bg-surface-low/30 text-on-surface"
            >
              Generate without feedback
            </Button>
            <Button
              onClick={handleGenerateWithFeedback}
              disabled={!feedback.trim()}
              className="flex-1 bg-green-600 hover:bg-green-700 text-white disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4 mr-1.5" />
              Generate with feedback
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
