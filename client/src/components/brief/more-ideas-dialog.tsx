import { useState, useEffect, useCallback, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Sparkles, Loader2, Check, ImageIcon, Bookmark, RefreshCw, CheckSquare, Square } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { queryClient } from '@/lib/queryClient';
import { useQuery } from '@tanstack/react-query';
import { useWebSocket } from '@/hooks/useWebSocket';

interface CreativeIdea {
  id: number;
  title: string;
  prompt: string;
}

interface PreviewState {
  loading: boolean;
  imageBase64: string | null;
  error: boolean;
}

interface MoreIdeasDialogProps {
  isOpen: boolean;
  onClose: () => void;
  elementId: number;
  briefId: number;
  elementType?: string;
  onNewDirectionGenerated: (newDirection: string) => void;
  onGenerateImages: (batchSize: number) => void;
  onGenerateMultipleIdeas?: (ideas: { title: string; prompt: string }[]) => Promise<void>;
  selectedModel?: 'gpt-image' | 'nano-banana';
  currentDirection?: string;
  initialFeedback?: string;
  initialReferenceImageUrl?: string;
  generationCooldown?: boolean;
}

const LOADING_STEPS = [
  'Sending data',
  'Reviewing category',
  'Applying Best Practices',
  'Generating Prompts',
];

const MIN_SELECTION = 3;
const MAX_SELECTION = 5;

export const MoreIdeasDialog: React.FC<MoreIdeasDialogProps> = ({
  isOpen,
  onClose,
  elementId,
  briefId,
  elementType,
  onNewDirectionGenerated,
  onGenerateMultipleIdeas,
  currentDirection,
  initialFeedback,
  initialReferenceImageUrl,
  generationCooldown = false,
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [ideas, setIdeas] = useState<CreativeIdea[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [previews, setPreviews] = useState<Map<number, PreviewState>>(new Map());
  const [userFeedback, setUserFeedback] = useState('');
  const [productImageUrl, setProductImageUrl] = useState<string | null>(null);
  const [savingIds, setSavingIds] = useState<Set<number>>(new Set());
  const [optimisticSavedPrompts, setOptimisticSavedPrompts] = useState<Set<string>>(new Set());
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [isSubmittingBatch, setIsSubmittingBatch] = useState(false);
  const [selectedRefImageUrl, setSelectedRefImageUrl] = useState<string | null>(null);
  const { toast } = useToast();
  const inFlightSavesRef = useRef(0);
  const previewRunTokenRef = useRef(0);

  const savedIdeasQuery = useQuery<{ success: boolean; ideas: { prompt: string }[] }>({
    queryKey: ['/api/brief-elements', elementId, 'saved-ideas'],
    queryFn: async () => {
      const response = await apiRequest('GET', `/api/brief-elements/${elementId}/saved-ideas`);
      return response.json();
    },
    enabled: !!elementId,
    staleTime: 30000,
    retry: 2,
  });

  const savedIdeaPrompts = new Set<string>([
    ...optimisticSavedPrompts,
  ]);

  const selectedCount = selectedIds.size;
  const isValidSelection = selectedCount >= MIN_SELECTION && selectedCount <= MAX_SELECTION;

  const toggleSelection = (ideaId: number) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(ideaId)) {
        next.delete(ideaId);
      } else {
        if (next.size >= MAX_SELECTION) {
          toast({
            title: "Selection Limit",
            description: `You can select up to ${MAX_SELECTION} ideas at a time.`,
          });
          return prev;
        }
        next.add(ideaId);
      }
      return next;
    });
  };

  const handleGenerateSelected = async () => {
    if (!isValidSelection || !onGenerateMultipleIdeas) return;

    const selectedIdeasFull = ideas.filter(idea => selectedIds.has(idea.id));

    if (selectedIdeasFull.length < MIN_SELECTION) return;

    setIsSubmittingBatch(true);

    try {
      const selectedIdeas = selectedIdeasFull.map(idea => ({ title: idea.title, prompt: idea.prompt }));
      await onGenerateMultipleIdeas(selectedIdeas);
      toast({
        title: "Batch Generation Started",
        description: `Generating images for ${selectedIdeas.length} creative directions`,
      });
      handleClose();
    } catch (err) {
      console.error('Error submitting batch generation:', err);
      toast({
        title: "Generation Failed",
        description: "Could not start batch generation. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmittingBatch(false);
    }
  };

  const { subscribe } = useWebSocket();

  const ideaTitlesRef = useRef<Map<number, string>>(new Map());

  useEffect(() => {
    const unsubscribe = subscribe(`preview-image-${elementId}`, (message: any) => {
      if (message.type !== 'preview_image_completed') return;
      
      const { ideaId, success, imageBase64, error } = message;
      if (!ideaId) return;

      const numericIdeaId = typeof ideaId === 'string' ? parseInt(ideaId) : ideaId;
      console.log(`📡 Preview WebSocket received for idea ${numericIdeaId}: success=${success}`);

      if (success && imageBase64) {
        setPreviews(prev => {
          const newMap = new Map(prev);
          newMap.set(numericIdeaId, { loading: false, imageBase64, error: false });
          return newMap;
        });

        const ideaTitle = ideaTitlesRef.current.get(numericIdeaId) || `Idea ${numericIdeaId}`;
        apiRequest('POST', `/api/brief-elements/${elementId}/save-preview-image`, {
          imageBase64,
          ideaTitle,
        }, { timeout: 60000 }).then(() => {
          console.log(`✅ Preview for idea ${numericIdeaId} saved to element ${elementId} stack`);
          queryClient.invalidateQueries({ queryKey: [`/api/brief-elements/${elementId}/images`] });
        }).catch((err: any) => {
          console.error(`⚠️ Failed to save preview for idea ${numericIdeaId} to stack:`, err);
        });
      } else {
        console.error(`❌ Preview failed for idea ${numericIdeaId}: ${error}`);
        setPreviews(prev => {
          const newMap = new Map(prev);
          newMap.set(numericIdeaId, { loading: false, imageBase64: null, error: true });
          return newMap;
        });
      }
    });

    return unsubscribe;
  }, [elementId, subscribe]);

  const sendPreviewRequest = useCallback(async (idea: CreativeIdea, imgUrl: string | null, refImageUrl?: string | null) => {
    try {
      const response = await apiRequest('POST', '/api/preview-image/generate', {
        prompt: idea.prompt,
        ideaId: idea.id,
        productImageUrl: imgUrl || undefined,
        elementType: elementType || undefined,
        elementId,
        briefId,
        ...(refImageUrl ? { referenceImageUrl: refImageUrl } : {})
      }, { timeout: 20000 });
      const data = await response.json();
      if (!data.success) {
        throw new Error(data.message || 'Failed to send preview request');
      }
      console.log(`📡 Preview request sent for idea ${idea.id} (requestId: ${data.requestId})`);
    } catch (err) {
      console.error(`❌ Failed to send preview request for idea ${idea.id}:`, err);
      setPreviews(prev => {
        const newMap = new Map(prev);
        newMap.set(idea.id, { loading: false, imageBase64: null, error: true });
        return newMap;
      });
    }
  }, [elementId, elementType, briefId]);

  const generateAllPreviews = useCallback((ideasList: CreativeIdea[], imgUrl: string | null, refImageUrl?: string | null) => {
    ++previewRunTokenRef.current;
    
    ideaTitlesRef.current.clear();
    ideasList.forEach(idea => ideaTitlesRef.current.set(idea.id, idea.title));

    ideasList.forEach(idea => {
      setPreviews(prev => {
        const newMap = new Map(prev);
        newMap.set(idea.id, { loading: true, imageBase64: null, error: false });
        return newMap;
      });
    });

    ideasList.forEach(idea => sendPreviewRequest(idea, imgUrl, refImageUrl));

    const timeoutId = setTimeout(() => {
      setPreviews(prev => {
        const newMap = new Map(prev);
        for (const [id, state] of newMap.entries()) {
          if (state.loading) {
            newMap.set(id, { loading: false, imageBase64: null, error: true });
          }
        }
        return newMap;
      });
    }, 5 * 60 * 1000);

    return () => clearTimeout(timeoutId);
  }, [sendPreviewRequest]);

  const pollActiveRef = useRef(false);
  const pollCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const hasLoading = Array.from(previews.values()).some(p => p.loading);
    if (hasLoading && !pollActiveRef.current) {
      pollActiveRef.current = true;
      let cancelled = false;
      let pollTimer: ReturnType<typeof setInterval> | null = null;

      const delayId = setTimeout(() => {
        if (cancelled) return;
        pollTimer = setInterval(async () => {
          if (cancelled) return;
          try {
            const resp = await fetch(`/api/preview-image/poll?elementId=${elementId}`, { credentials: 'include' });
            if (!resp.ok) return;
            const data = await resp.json();
            if (data.success && data.results?.length > 0) {
              setPreviews(prev => {
                const newMap = new Map(prev);
                for (const result of data.results) {
                  const numId = typeof result.ideaId === 'string' ? parseInt(result.ideaId) : result.ideaId;
                  if (numId == null) continue;
                  const existing = newMap.get(numId);
                  if (!existing || !existing.loading) continue;
                  console.log(`📡 Preview poll received for idea ${numId}: success=${result.success}`);
                  if (result.success && result.imageBase64) {
                    newMap.set(numId, { loading: false, imageBase64: result.imageBase64, error: false });
                    const ideaTitle = ideaTitlesRef.current.get(numId) || `Idea ${numId}`;
                    apiRequest('POST', `/api/brief-elements/${elementId}/save-preview-image`, {
                      imageBase64: result.imageBase64,
                      ideaTitle,
                    }, { timeout: 60000 }).then(() => {
                      queryClient.invalidateQueries({ queryKey: [`/api/brief-elements/${elementId}/images`] });
                    }).catch(() => {});
                  } else {
                    newMap.set(numId, { loading: false, imageBase64: null, error: true });
                  }
                }
                const stillLoading = Array.from(newMap.values()).some(p => p.loading);
                if (!stillLoading && pollTimer) {
                  clearInterval(pollTimer);
                  pollTimer = null;
                  pollActiveRef.current = false;
                }
                return newMap;
              });
            }
          } catch (pollErr) {
            console.warn('⚠️ Preview poll request failed:', pollErr);
          }
        }, 10000);
      }, 30000);

      const cleanup = () => {
        cancelled = true;
        clearTimeout(delayId);
        if (pollTimer) clearInterval(pollTimer);
        pollActiveRef.current = false;
      };
      pollCleanupRef.current = cleanup;
    } else if (!hasLoading && pollActiveRef.current) {
      pollCleanupRef.current?.();
      pollCleanupRef.current = null;
    }
  }, [elementId, previews]);

  useEffect(() => {
    return () => {
      pollCleanupRef.current?.();
      pollCleanupRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (isOpen && elementId) {
      if (initialFeedback !== undefined) {
        setUserFeedback(initialFeedback);
      }
      setSelectedRefImageUrl(initialReferenceImageUrl || null);
      fetchIdeas(initialFeedback, initialReferenceImageUrl || '');
      savedIdeasQuery.refetch();
    } else if (!isOpen) {
      previewRunTokenRef.current++;
    }
  }, [isOpen, elementId]);

  useEffect(() => {
    if (!isLoading) {
      setCurrentStep(0);
      return;
    }

    const interval = setInterval(() => {
      setCurrentStep((prev) => {
        if (prev < LOADING_STEPS.length - 1) {
          return prev + 1;
        }
        return prev;
      });
    }, 3500);

    return () => clearInterval(interval);
  }, [isLoading]);

  const fetchIdeas = async (feedbackOverride?: string, refImageUrlOverride?: string) => {
    const safeFeedback = typeof feedbackOverride === 'string' ? feedbackOverride : undefined;
    const safeRefImage = typeof refImageUrlOverride === 'string' ? refImageUrlOverride : undefined;

    setIsLoading(true);
    setError(null);
    setIdeas([]);
    setPreviews(new Map());
    setCurrentStep(0);
    setSelectedIds(new Set());
    setOptimisticSavedPrompts(new Set());
    setSavingIds(new Set());

    const feedbackToSend = safeFeedback !== undefined ? safeFeedback : userFeedback;
    const refImageUrl = safeRefImage !== undefined ? safeRefImage : selectedRefImageUrl;

    try {
      const response = await apiRequest(
        'POST',
        `/api/brief-elements/${elementId}/more-ideas-n8n`,
        {
          userFeedback: (feedbackToSend || '').trim() || undefined,
          currentDirection: currentDirection || undefined,
          referenceImageUrl: refImageUrl || undefined,
        },
        { timeout: 120000 }
      );
      const data = await response.json();

      if (data.success && data.ideas) {
        setIdeas(data.ideas);
        setProductImageUrl(data.productImageUrl || null);
        generateAllPreviews(data.ideas, data.productImageUrl || null, refImageUrl || null);
      } else {
        throw new Error(data.message || 'Failed to generate ideas');
      }
    } catch (err: any) {
      console.error('Error fetching ideas:', err);
      setError(err.message || 'Failed to generate creative ideas');
      toast({
        title: "Generation Failed",
        description: err.message || "Could not generate creative ideas. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveIdea = async (idea: CreativeIdea, e: React.MouseEvent) => {
    e.stopPropagation();

    if (savedIdeaPrompts.has(idea.prompt)) return;

    setSavingIds(prev => new Set(prev).add(idea.id));
    setOptimisticSavedPrompts(prev => new Set(prev).add(idea.prompt));
    inFlightSavesRef.current++;

    const attemptSave = async (retryCount: number): Promise<boolean> => {
      try {
        const previewState = previews.get(idea.id);
        const response = await apiRequest('POST', `/api/brief-elements/${elementId}/saved-ideas`, {
          title: idea.title,
          prompt: idea.prompt,
          previewImageBase64: previewState?.imageBase64 || null,
        }, { timeout: 90000 });
        const data = await response.json();

        if (data.success) {
          return true;
        }
        throw new Error(data.message || 'Server returned unsuccessful response');
      } catch (err) {
        if (retryCount > 0) {
          await new Promise(r => setTimeout(r, 1500));
          return attemptSave(retryCount - 1);
        }
        throw err;
      }
    };

    try {
      await attemptSave(1);

      queryClient.invalidateQueries({ queryKey: [`/api/brief-elements/${elementId}/saved-ideas`] });
      toast({
        title: "Idea Saved",
        description: `"${idea.title}" saved to your library`,
      });
    } catch (err) {
      console.error('Error saving idea:', err);
      setOptimisticSavedPrompts(prev => {
        const next = new Set(prev);
        next.delete(idea.prompt);
        return next;
      });
      toast({
        title: "Save Failed",
        description: "Could not save this idea. Please try again.",
        variant: "destructive",
      });
    } finally {
      inFlightSavesRef.current--;
      setSavingIds(prev => {
        const next = new Set(prev);
        next.delete(idea.id);
        return next;
      });
    }
  };

  const handleSelectIdea = (idea: CreativeIdea) => {
    if (onGenerateMultipleIdeas) {
      onGenerateMultipleIdeas([{ title: idea.title, prompt: idea.prompt }]).catch((err: any) => {
        console.error(`Error generating image for idea "${idea.title}":`, err);
        toast({
          title: "Generation Failed",
          description: `Failed to generate image for "${idea.title}". Please try again.`,
          variant: "destructive",
        });
      });
      toast({
        title: "Generation Started",
        description: `Generating image for "${idea.title}"`,
      });
    } else {
      onNewDirectionGenerated(idea.prompt);
      toast({
        title: "Direction Updated",
        description: `Applied "${idea.title}" creative direction`,
      });
    }
    handleClose();
  };

  const handleClose = () => {
    if (inFlightSavesRef.current > 0) {
      toast({
        title: "Saving in progress",
        description: "Please wait for ideas to finish saving before closing.",
      });
      return;
    }
    setIdeas([]);
    setError(null);
    setIsLoading(false);
    setCurrentStep(0);
    setPreviews(new Map());
    setUserFeedback('');
    setProductImageUrl(null);
    setOptimisticSavedPrompts(new Set());
    setSavingIds(new Set());
    setSelectedIds(new Set());
    setIsSubmittingBatch(false);
    setSelectedRefImageUrl(null);
    onClose();
  };

  const renderPreviewImage = (ideaId: number) => {
    const previewState = previews.get(ideaId);
    
    const isAplus = elementType?.includes('aplus') ?? false;
    const aspectClass = isAplus ? 'aspect-[16/9]' : 'aspect-square';

    if (!previewState || previewState.loading) {
      return (
        <div className={`w-full ${aspectClass} bg-surface-bright/50 rounded-lg flex flex-col items-center justify-center gap-2`}>
          <Loader2 className="w-8 h-8 text-keplo-accent animate-spin" />
          <span className="text-xs text-on-surface-variant">Generating preview...</span>
          <span className="text-[10px] text-muted-foreground">Estimated 60 seconds</span>
        </div>
      );
    }

    if (previewState.error || !previewState.imageBase64) {
      return (
        <div className={`w-full ${aspectClass} bg-surface-bright/30 rounded-lg flex flex-col items-center justify-center gap-2`}>
          <ImageIcon className="w-8 h-8 text-muted-foreground" />
          <span className="text-xs text-muted-foreground">Preview unavailable</span>
        </div>
      );
    }

    return (
      <div className={`w-full ${aspectClass} rounded-lg overflow-hidden bg-surface-base flex items-center justify-center`}>
        <img 
          src={`data:image/jpeg;base64,${previewState.imageBase64}`}
          alt="Creative direction preview"
          className="w-full h-full object-contain"
          data-testid={`preview-image-${ideaId}`}
        />
      </div>
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="w-[95vw] max-w-5xl bg-card border-border text-foreground max-h-[90vh] overflow-y-auto" data-testid="more-ideas-dialog">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Sparkles className="w-5 h-5 text-keplo-accent" />
            Creative Direction Ideas
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 min-h-[300px]">
          {selectedRefImageUrl && (
            <div className="flex items-center gap-2 text-sm text-on-surface-variant">
              <ImageIcon className="w-4 h-4" />
              <span>Reference image attached</span>
              <div className="w-10 h-10 rounded-md overflow-hidden border border-surface-bright/30 flex-shrink-0">
                <img src={selectedRefImageUrl} alt="Reference" className="w-full h-full object-cover" />
              </div>
            </div>
          )}

          {isLoading && (
            <div className="flex flex-col items-center justify-center py-10" data-testid="loading-state">
              <Loader2 className="w-12 h-12 text-keplo-accent animate-spin mb-6" />
              
              <div className="w-full max-w-sm space-y-3">
                {LOADING_STEPS.map((step, index) => {
                  const isCompleted = index < currentStep;
                  const isActive = index === currentStep;
                  const isPending = index > currentStep;

                  return (
                    <div
                      key={step}
                      className={`flex items-center gap-3 transition-all duration-500 ${
                        isPending ? 'opacity-40' : 'opacity-100'
                      }`}
                    >
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center transition-all duration-300 ${
                        isCompleted 
                          ? 'bg-green-500' 
                          : isActive 
                            ? 'bg-keplo-accent animate-pulse' 
                            : 'bg-surface-bright'
                      }`}>
                        {isCompleted ? (
                          <Check className="w-4 h-4 text-white" />
                        ) : isActive ? (
                          <div className="w-2 h-2 bg-black rounded-full" />
                        ) : (
                          <div className="w-2 h-2 bg-surface-lowest0 rounded-full" />
                        )}
                      </div>
                      <span className={`text-sm transition-all duration-300 ${
                        isCompleted 
                          ? 'text-green-600 dark:text-green-400' 
                          : isActive 
                            ? 'text-keplo-accent font-medium' 
                            : 'text-muted-foreground'
                      }`}>
                        {step}
                        {isActive && <span className="ml-1 animate-pulse">...</span>}
                      </span>
                    </div>
                  );
                })}
              </div>
              
              <p className="text-muted-foreground text-xs mt-6">This may take up to 60 seconds</p>
            </div>
          )}

          {error && !isLoading && (
            <div className="flex flex-col items-center justify-center py-16" data-testid="error-state">
              <p className="text-red-600 dark:text-red-400 text-lg mb-4">{error}</p>
              <Button
                onClick={() => fetchIdeas()}
                className="bg-surface-low hover:bg-surface-high text-on-surface"
                data-testid="retry-button"
              >
                Try Again
              </Button>
            </div>
          )}

          {!isLoading && !error && ideas.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-on-surface-variant text-sm">
                  {onGenerateMultipleIdeas
                    ? 'Select 3-5 ideas to generate in batch, or click "Use This" for a single idea.'
                    : 'These are concept previews. Click "Use This" to apply a direction, or save ideas for later.'}
                </p>
                {onGenerateMultipleIdeas && selectedCount > 0 && (
                  <span className={`text-sm font-medium px-3 py-1 rounded-full ${
                    isValidSelection 
                      ? 'bg-green-500/20 text-green-400 border border-green-500/30' 
                      : 'bg-keplo-accent/20 text-keplo-accent border border-keplo-accent/30'
                  }`} data-testid="selection-counter">
                    {selectedCount} / {MAX_SELECTION} selected
                  </span>
                )}
              </div>
              <div className={`grid gap-4 ${elementType?.includes('aplus') ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5'}`}>
                {ideas.map((idea) => {
                  const isSaved = savedIdeaPrompts.has(idea.prompt);
                  const isSaving = savingIds.has(idea.id);
                  const isSelected = selectedIds.has(idea.id);

                  return (
                    <div
                      key={idea.id}
                      className={`flex flex-col rounded-xl/60 bg-surface-low/80 transition-all duration-200 group overflow-hidden relative ${
                        isSelected ? 'ring-2 ring-keplo-accent ring-offset-1 ring-offset-transparent' : ''
                      }`}
                      data-testid={`idea-card-${idea.id}`}
                    >
                      {onGenerateMultipleIdeas && (
                        <button
                          onClick={() => toggleSelection(idea.id)}
                          className={`absolute top-4 right-4 z-10 w-7 h-7 rounded-md flex items-center justify-center transition-all duration-200 ${
                            isSelected
                              ? 'bg-keplo-accent text-white shadow-lg'
                              : 'bg-black/50 text-white/70 hover:bg-black/70 hover:text-white backdrop-blur-sm'
                          }`}
                          data-testid={`select-idea-${idea.id}`}
                        >
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                      )}
                      <div className="p-2.5 relative">
                        {renderPreviewImage(idea.id)}
                      </div>
                      <div className="px-3 pb-3 flex flex-col flex-1">
                        <h3 className="font-semibold text-foreground text-sm mb-1 line-clamp-2 leading-snug">
                          {idea.title}
                        </h3>
                        <p className="text-on-surface-variant text-xs line-clamp-2 flex-1 leading-relaxed mb-3">
                          {(() => {
                            const isHeaderLine = (l: string) => {
                              const t = l.trim();
                              return /^[A-Z][A-Z\s\-&\/]+$/.test(t) || /^[A-Z][A-Z\s\-&\/]+\s*:/.test(t) || /^\*\*[^*]+\*\*\s*:/.test(t);
                            };
                            const firstContentLine = idea.prompt.split('\n').find(l => l.trim() && !isHeaderLine(l));
                            const preview = firstContentLine || idea.prompt;
                            return preview.length > 100 ? `${preview.substring(0, 100)}...` : preview;
                          })()}
                        </p>
                        <div className="flex flex-col gap-1.5 mt-auto">
                          <Button
                            size="sm"
                            onClick={() => handleSelectIdea(idea)}
                            className="w-full h-8 text-xs bg-surface-low/90 hover:bg-surface-low text-on-surface font-semibold rounded-lg"
                          >
                            Use This
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={(e: React.MouseEvent) => handleSaveIdea(idea, e)}
                            disabled={isSaved || isSaving}
                            className={`w-full h-8 text-xs rounded-lg font-medium ${
                              isSaved 
                                ? 'bg-green-400/10 border-green-400/30 text-green-400 hover:bg-green-400/10' 
                                : 'border-surface-bright text-on-surface hover:border-surface-bright hover:bg-surface-bright/50'
                            }`}
                          >
                            {isSaving ? (
                              <><Loader2 className="w-3 h-3 mr-1.5 animate-spin" />Saving...</>
                            ) : isSaved ? (
                              <><Bookmark className="w-3 h-3 mr-1.5 fill-current" />Saved</>
                            ) : (
                              <><Bookmark className="w-3 h-3 mr-1.5" />Save for Later</>
                            )}
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {!isLoading && !error && ideas.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16" data-testid="empty-state">
              <p className="text-on-surface-variant text-lg">No ideas available</p>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3 pt-4 border-t/60">
          {onGenerateMultipleIdeas && ideas.length > 0 && !isLoading && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-on-surface-variant">
                {selectedCount === 0
                  ? `Select ideas to generate multiple at once (${MIN_SELECTION}-${MAX_SELECTION})`
                  : selectedCount < MIN_SELECTION 
                    ? `Select at least ${MIN_SELECTION} ideas to generate in batch` 
                    : `${selectedCount} idea${selectedCount !== 1 ? 's' : ''} ready for batch generation`}
              </p>
              <Button
                onClick={handleGenerateSelected}
                disabled={!isValidSelection || isSubmittingBatch || generationCooldown}
                className="px-6 bg-keplo-accent hover:bg-keplo-accent/90 text-white font-semibold rounded-lg disabled:opacity-50"
                data-testid="generate-selected-button"
              >
                {isSubmittingBatch ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Generating...</>
                ) : (
                  <><Sparkles className="w-4 h-4 mr-2" />Generate Selected ({selectedCount})</>
                )}
              </Button>
            </div>
          )}
          <div className="flex gap-2 items-center">
            <input
              type="text"
              value={userFeedback}
              onChange={(e) => setUserFeedback(e.target.value)}
              placeholder="Describe what you're looking for..."
              disabled={isLoading}
              style={{ color: '#000000', backgroundColor: '#ffffff' }}
              className="flex-1 px-3 py-2.5 border border-gray-300 rounded-lg text-sm placeholder:text-gray-500 focus:outline-none focus:border-keplo-accent/60 focus:ring-1 focus:ring-keplo-accent/20 disabled:opacity-50 transition-colors"
              data-testid="user-feedback-input"
            />
            <Button 
              onClick={() => fetchIdeas()}
              disabled={isLoading}
              className="h-[42px] px-5 bg-surface-bright hover:bg-surface-high text-foreground text-sm font-medium rounded-lg"
              data-testid="refresh-button"
            >
              <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isLoading ? 'animate-spin' : ''}`} />
              {isLoading ? 'Generating...' : 'New Ideas'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
