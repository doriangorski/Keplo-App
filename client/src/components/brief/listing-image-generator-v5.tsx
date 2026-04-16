import { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Download, X, ZoomIn, AlertCircle, Edit, MoreVertical, Copy, ChevronDown, ChevronUp, Sparkles, Upload, ImageIcon, Check, Trash2, Eraser, Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { AWSLoadingStage } from './aws-loading-stage';
import { persistentImageGeneration } from '@/utils/persistent-image-generation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast, errorToast } from '@/hooks/use-toast';
import { ToastAction } from '@/components/ui/toast';
import { apiRequest } from '@/lib/queryClient';
import { useAuth } from '@/hooks/useAuth';
import { useWebSocket } from '@/hooks/useWebSocket';
import { useImageSSE } from '@/hooks/useImageSSE';

import { sanitizeForN8N, logWebhookData, validateWebhookData } from '@/utils/n8n-sanitization';
import { n8nWebhookQueue } from '@/utils/request-queue';
import { ProductImageUploadModal } from './ProductImageUploadModal';
import { GenerationLimitModal } from "@/components/ui/generation-limit-modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import chatGptLogo from "@assets/ChatGPT_logo.svg_1774345511453.png";
import geminiLogo from "@assets/rectangle-gemini-google-icon-symbol-logo-free-png_1774345511453.png";
import { useImageAnnotations, ImageAnnotationStar, ImageAnnotationNote, getStarredBorderClass } from './image-annotation';

interface ListingImageGeneratorV5Props {
  element: {
    id: number;
    elementType: string;
    aiImageDirection: string;
    briefId: number;
    userId?: string;
    mainImageUrl?: string;
  };
  brief: {
    productTitle: string;
    asin: string;
    marketplace: string;
    productImageUrl?: string;
  };
  mainImageUrl?: string;
  customImages?: string[];
  externalTrigger?: {
    batchSize: number;
    timestamp: number;
  };
  isDemoBrief?: boolean;
  selectedModel?: 'gpt-image' | 'nano-banana';
  generateWithText?: boolean;
  onUpdateElement?: (elementId: number, updates: Record<string, any>) => void;
  generationCooldown?: boolean;
}

export function ListingImageGeneratorV5({ element, brief, mainImageUrl, customImages = [], externalTrigger, isDemoBrief = false, selectedModel = 'gpt-image', generateWithText = true, onUpdateElement, generationCooldown = false }: ListingImageGeneratorV5Props) {
  const [generatedImages, setGeneratedImages] = useState<string[]>([]);
  const [imageMetadata, setImageMetadata] = useState<Record<string, { modelUsed?: string; timestamp?: string; id?: string }>>({});
  const [isGenerating, setIsGenerating] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [currentBatchSize, setCurrentBatchSize] = useState(1);
  const [n8nStatus, setN8nStatus] = useState<'pending' | 'accepted' | 'failed'>('pending');
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);
  const [imageToDelete, setImageToDelete] = useState<string | null>(null);
  const [lastRequestTime, setLastRequestTime] = useState(0);
  const [editingImage, setEditingImage] = useState<string | null>(null);
  const [editPrompt, setEditPrompt] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [editReferenceFile, setEditReferenceFile] = useState<File | null>(null);
  const [editReferencePreview, setEditReferencePreview] = useState<string | null>(null);
  const [editReferenceUrl, setEditReferenceUrl] = useState<string | null>(null);
  const [isUploadingEditRef, setIsUploadingEditRef] = useState(false);
  const editRefInputRef = useRef<HTMLInputElement>(null);
  const editRefUploadGenRef = useRef(0);
  const [openMenu, setOpenMenu] = useState<number | null>(null);
  const [activePromptDrawer, setActivePromptDrawer] = useState<number | null>(null);
  const [expandedPrompt, setExpandedPrompt] = useState(false);
  const [imagePrompts, setImagePrompts] = useState<Record<string, string>>({});
  const [elementAiDirection, setElementAiDirection] = useState<string | null>(null);
  const [isUploadingCustom, setIsUploadingCustom] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const customUploadInputRef = useRef<HTMLInputElement>(null);

  const { annotations, toggleStar, saveComment } = useImageAnnotations(element.id, !isDemoBrief);

  const [removingTextImages, setRemovingTextImages] = useState<Set<string>>(new Set());

  const handleRemoveTextGraphics = useCallback(async (imageUrl: string) => {
    setRemovingTextImages(prev => new Set(prev).add(imageUrl));
    try {
      await apiRequest('POST', '/api/images/remove-text-graphics', {
        imageUrl,
        elementId: element.id,
        briefId: element.briefId,
      });
      toast({ title: 'Processing', description: 'Generating without text — the new image will appear shortly.' });
    } catch (error: any) {
      console.error('Remove text & graphics error:', error);
      errorToast('Failed to start text removal. Please try again.');
      setRemovingTextImages(prev => { const next = new Set(prev); next.delete(imageUrl); return next; });
    }
  }, [element.id, element.briefId]);

  // Product image upload modal state (shown when product image is missing)
  const [showProductImageUpload, setShowProductImageUpload] = useState(false);
  const [pendingBatchSize, setPendingBatchSize] = useState<number | null>(null);
  const [pendingTriggerSource, setPendingTriggerSource] = useState<string | undefined>(undefined);
  const [uploadedProductImageUrl, setUploadedProductImageUrl] = useState<string | null>(null);
  
  // Generation limit modal state
  const [showLimitModal, setShowLimitModal] = useState(false);
  const [limitModalData, setLimitModalData] = useState<{
    currentCount: number;
    imageLimit: number;
    purchaseCost: number;
  } | null>(null);
  
  // Batch progress tracking for real-time updates from WebSocket
  const [batchProgress, setBatchProgress] = useState<{
    receivedCount: number;
    expectedCount: number;
    batchId: string | null;
  } | null>(null);
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { subscribe } = useWebSocket();
  
  const hasInitializedRef = useRef(false);
  const prevElementIdRef = useRef(element.id);
  
  // Refs to avoid stale closures in callbacks
  const generatedImagesRef = useRef<string[]>([]);
  const isGeneratingRef = useRef(false);
  const currentBatchSizeRef = useRef(1);
  
  // PRIMARY POLLING MECHANISM: Track baseline for detecting new images during generation
  // N8N saves images directly to S3 without callback, so polling is how we detect new images
  const baselineImageCountRef = useRef<number>(0);
  const expectedBatchSizeRef = useRef<number>(0);
  const generationStartTimeRef = useRef<number>(0);
  
  // Track URLs that user has deleted - polling should filter these out to prevent resurrection
  const pendingDeletedUrlsRef = useRef<Set<string>>(new Set());
  
  // Grace period ref: when polling detects all images, wait for batch_complete before terminating
  const completionDetectedAtRef = useRef<number | null>(null);
  
  useEffect(() => {
    if (prevElementIdRef.current !== element.id) {
      hasInitializedRef.current = false;
      prevElementIdRef.current = element.id;
    }
  }, [element.id]);
  
  // Keep refs in sync with state
  useEffect(() => {
    generatedImagesRef.current = generatedImages;
  }, [generatedImages]);
  
  useEffect(() => {
    isGeneratingRef.current = isGenerating;
  }, [isGenerating]);
  
  useEffect(() => {
    currentBatchSizeRef.current = currentBatchSize;
  }, [currentBatchSize]);

  // Toggle dropdown menu
  const toggleMenu = (index: number) => {
    setOpenMenu(openMenu === index ? null : index);
  };

  const { data: imagesData, refetch: refetchImages } = useQuery({
    queryKey: [`/api/brief-elements/${element.id}/images`],
    enabled: true,
    refetchInterval: isGenerating ? false : 20000,
    refetchOnWindowFocus: true,
    refetchOnMount: 'always' as const,
    staleTime: 3000,
  });

  // Helper function to deduplicate images by URL
  const deduplicateImages = (images: string[]): string[] => {
    const seen = new Set<string>();
    let hasDuplicates = false;
    
    for (const imageUrl of images) {
      if (seen.has(imageUrl)) {
        hasDuplicates = true;
        break;
      }
      seen.add(imageUrl);
    }
    
    if (!hasDuplicates) {
      return images;
    }
    
    seen.clear();
    const deduplicated: string[] = [];
    for (const imageUrl of images) {
      if (!seen.has(imageUrl)) {
        seen.add(imageUrl);
        deduplicated.push(imageUrl);
      }
    }
    
    console.log(`🔧 Deduplication: Removed ${images.length - deduplicated.length} duplicate(s), ${deduplicated.length} unique images remaining`);
    return deduplicated;
  };

  const reconciliationRefresh = useCallback(async () => {
    console.log('🔄 Listing V5: Reconciliation refresh - ensuring all images are loaded for element', element.id);
    
    await refetchImages();
    queryClient.invalidateQueries({ queryKey: [`/api/brief-elements/${element.id}/images`] });
    
    const retryDelays = [1000, 3000, 5000, 10000, 20000];
    retryDelays.forEach((delay) => {
      setTimeout(async () => {
        console.log(`🔄 Listing V5: Retry refetch at +${delay}ms for element ${element.id}`);
        await refetchImages();
        if (delay >= 5000) {
          queryClient.invalidateQueries({ queryKey: [`/api/brief-elements/${element.id}/images`] });
        }
      }, delay);
    });
  }, [refetchImages, queryClient, element.id]);

  useEffect(() => {
    if (imagesData && typeof imagesData === 'object' && 'images' in imagesData) {
      const data = imagesData as any;
      if (data.imagePrompts && typeof data.imagePrompts === 'object') {
        setImagePrompts(data.imagePrompts);
      }
      const metadata = data.imageMetadata || {};
      if (Object.keys(metadata).length > 0) {
        setImageMetadata(metadata);
      }
      setElementAiDirection(data.aiImageDirection ?? null);
      const images = data.images;
      if (Array.isArray(images)) {
        console.log(`🖼️ V5 Listing Generator: API returned ${images.length} images for element ${element.id}`);

        // Filter out any URLs that are pending deletion
        const pendingDeleted = pendingDeletedUrlsRef.current;
        const filteredImages = images.filter((url: string) => !pendingDeleted.has(url));
        if (pendingDeleted.size > 0) {
          console.log(`🗑️ V5 Listing Generator: Filtered out ${images.length - filteredImages.length} pending deleted images`);
        }

        // Deduplicate images before setting state
        const deduplicatedImages = deduplicateImages(filteredImages);

        setGeneratedImages(currentImages => {
          const deduplicatedCurrent = deduplicateImages(currentImages);
          
          if (isGeneratingRef.current && deduplicatedImages.length < deduplicatedCurrent.length) {
            console.log(`🛡️ V5 Listing Generator: Keeping current images during active generation (${deduplicatedCurrent.length}) - API has fewer (${deduplicatedImages.length})`);
            return deduplicatedCurrent;
          }

          if (deduplicatedCurrent.length === 0 || deduplicatedImages.length !== deduplicatedCurrent.length) {
            console.log(`📥 V5 Listing Generator: Updating images ${deduplicatedCurrent.length} -> ${deduplicatedImages.length}`);
            return deduplicatedImages;
          }

          const contentsMatch = deduplicatedCurrent.every((url, i) => url === deduplicatedImages[i]);
          if (contentsMatch) {
            return currentImages;
          }
          console.log(`🔄 V5 Listing Generator: Images same count but different contents (${deduplicatedImages.length})`);
          return deduplicatedImages;
        });

        if (!hasInitializedRef.current && !isGeneratingRef.current) {
          hasInitializedRef.current = true;
          persistentImageGeneration.clearStaleOnNavigation();
          const restoredState = persistentImageGeneration.initializeState(element.id, 'listing', images.length);
          if (restoredState) {
            console.log(`🔄 V5 Listing Generator: Restored generation state - still generating ${restoredState.batchSize} images`);
            setIsGenerating(true);
            setCurrentBatchSize(restoredState.batchSize);
            baselineImageCountRef.current = restoredState.initialImageCount;
            expectedBatchSizeRef.current = restoredState.batchSize;
            generationStartTimeRef.current = restoredState.startTime;
          } else if (images.length > 0) {
            console.log(`✅ V5 Listing Generator: Found ${images.length} images without active generation - clearing any stuck states`);
            setIsGenerating(false);
            setElapsedTime(0);
          }
        }
      }
    }
  }, [imagesData]);

  // Subscribe to persistent generation state
  const wasGeneratingRef = useRef(false);
  
  useEffect(() => {
    let currentTimer: NodeJS.Timeout | null = null;
    let timerStartTime: number | null = null;

    const unsubscribe = persistentImageGeneration.subscribe(element.id, 'listing', (state) => {
      if (state) {
        wasGeneratingRef.current = true;
        setIsGenerating(true);
        isGeneratingRef.current = true;
        setCurrentBatchSize(state.batchSize);
        baselineImageCountRef.current = state.initialImageCount;
        expectedBatchSizeRef.current = state.batchSize;
        generationStartTimeRef.current = state.startTime;

        if (!currentTimer || timerStartTime !== state.startTime) {
          if (currentTimer) {
            clearInterval(currentTimer);
          }
          timerStartTime = state.startTime;
          currentTimer = setInterval(() => {
            setElapsedTime(Math.floor((Date.now() - state.startTime) / 1000));
          }, 1000);
        }
      } else {
        if (currentTimer) {
          clearInterval(currentTimer);
          currentTimer = null;
          timerStartTime = null;
        }
        if (wasGeneratingRef.current) {
          wasGeneratingRef.current = false;
          console.log(`🔄 Listing V5: Generation ended for element ${element.id} - triggering recovery refetch`);
          reconciliationRefresh();
        }
        setIsGenerating(false);
        isGeneratingRef.current = false;
        setElapsedTime(0);
      }
    });

    return () => {
      if (currentTimer) {
        clearInterval(currentTimer);
      }
      unsubscribe();
    };
  }, [element.id, reconciliationRefresh]);

  // Track image count changes for progress display only
  // DO NOT stop generation based on local count - wait for WebSocket batch_complete
  useEffect(() => {
    if (isGenerating && generatedImages.length > 0) {
      const state = persistentImageGeneration.getState(element.id, 'listing');
      if (state) {
        // Update internal count tracking for progress display
        persistentImageGeneration.updateImageCount(element.id, 'listing', generatedImages.length);
        
        const newImagesGenerated = generatedImages.length - state.initialImageCount;
        // Log progress but DO NOT stop generation - let WebSocket batch_complete handle it
        if (newImagesGenerated >= state.batchSize) {
          console.log(`📊 Listing V5: Local count shows ${newImagesGenerated}/${state.batchSize} - waiting for backend batch_complete`);
        } else if (newImagesGenerated > 0) {
          console.log(`📊 Listing V5: Progress ${newImagesGenerated}/${state.batchSize} images`);
        }
      }
    }
  }, [generatedImages, isGenerating]);

  // Handle external triggers
  useEffect(() => {
    if (externalTrigger && externalTrigger.timestamp > lastRequestTime) {
      setLastRequestTime(externalTrigger.timestamp);
      generateImages(externalTrigger.batchSize);
    }
  }, [externalTrigger, lastRequestTime]);

  // PRIMARY POLLING MECHANISM - This is the main way images appear during generation
  // N8N saves images directly to S3 but DOES NOT call back to webhook, so polling detects new images
  useEffect(() => {
    // Guard: Don't run if not generating or no expected batch size set
    if (!isGenerating || expectedBatchSizeRef.current <= 0) {
      return;
    }

    const baseline = baselineImageCountRef.current;
    const expected = expectedBatchSizeRef.current;
    const startTime = generationStartTimeRef.current;
    const TIMEOUT_MS = 4 * 60 * 1000; // 4 minute timeout

    let intervalId: NodeJS.Timeout | null = null;
    let isCleanedUp = false;

    console.log(`🔄 Listing V5: Starting PRIMARY polling mechanism (baseline: ${baseline}, expected: ${expected}, batch size: ${currentBatchSize})`);
    
    // Helper function to check for new images and update progress
    const pollForImages = async () => {
      if (isCleanedUp || !isGeneratingRef.current) return;
      
      try {
        // Force fresh data from API
        queryClient.invalidateQueries({ queryKey: [`/api/brief-elements/${element.id}/images`] });
        const result = await refetchImages();
        
        if (result.data && typeof result.data === 'object' && 'images' in result.data) {
          const rawImages = (result.data as any).images as string[];
          
          // Filter out any URLs that are pending deletion
          const pendingDeleted = pendingDeletedUrlsRef.current;
          const currentImages = rawImages?.filter(url => !pendingDeleted.has(url)) || [];
          
          // Clear URLs from pending set that are no longer in API response
          if (pendingDeleted.size > 0) {
            const urlsInResponse = new Set(rawImages || []);
            const toRemove: string[] = [];
            pendingDeleted.forEach(url => {
              if (!urlsInResponse.has(url)) {
                toRemove.push(url);
              }
            });
            toRemove.forEach(url => {
              pendingDeleted.delete(url);
              console.log(`✅ Cleared from pending deleted (confirmed): ${url.substring(0, 50)}...`);
            });
          }
          
          const currentCount = currentImages?.length || 0;
          const localStateCount = generatedImagesRef.current.length;
          const effectiveCount = Math.max(currentCount, localStateCount);
          const detectedNewImages = Math.max(0, effectiveCount - baseline);
          const elapsedMs = Date.now() - startTime;
          
          console.log(`📊 Listing V5 POLL: api=${currentCount}, local=${localStateCount}, effective=${effectiveCount}, baseline=${baseline}, new=${detectedNewImages}/${expected}, elapsed=${Math.floor(elapsedMs/1000)}s`);
          
          // Update batch progress state for UI display (this drives the progress indicator)
          if (detectedNewImages > 0) {
            setBatchProgress({
              receivedCount: detectedNewImages,
              expectedCount: expected,
              batchId: null
            });
          }
          
          if (detectedNewImages >= expected) {
            if (completionDetectedAtRef.current === null) {
              completionDetectedAtRef.current = Date.now();
              console.log(`📊 Listing V5 POLL: All ${expected} images detected - starting 5s grace period for batch_complete`);
            } else {
              const gracePeriodElapsed = Date.now() - completionDetectedAtRef.current;
              if (gracePeriodElapsed >= 5000) {
                console.log(`✅ Listing V5 POLL: Grace period expired (${Math.floor(gracePeriodElapsed/1000)}s) - batch_complete not received, completing via polling fallback`);
                
                completionDetectedAtRef.current = null;
                isGeneratingRef.current = false;
                persistentImageGeneration.stopGeneration(element.id, 'listing');

                setIsGenerating(false);
                setElapsedTime(0);
                setBatchProgress(null);
                
                if (intervalId) {
                  clearInterval(intervalId);
                  intervalId = null;
                }
                
                reconciliationRefresh();
                
                toast({
                  title: "Generation Complete",
                  description: `Generated ${detectedNewImages} images successfully`
                });
                return;
              } else {
                console.log(`⏳ Listing V5 POLL: All images detected, grace period ${Math.floor(gracePeriodElapsed/1000)}s/5s - waiting for batch_complete`);
              }
            }
          } else {
            completionDetectedAtRef.current = null;
          }
          
          // Check for timeout (4 minutes)
          if (elapsedMs > TIMEOUT_MS) {
            console.log(`⏱️ Listing V5 POLL: Timeout reached after ${Math.floor(elapsedMs/1000)}s with ${detectedNewImages}/${expected} images`);
            
            isGeneratingRef.current = false;
            persistentImageGeneration.stopGeneration(element.id, 'listing');

            setIsGenerating(false);
            setElapsedTime(0);
            setBatchProgress(null);
            
            // Clear interval on timeout
            if (intervalId) {
              clearInterval(intervalId);
              intervalId = null;
            }
            
            reconciliationRefresh();
            
            if (detectedNewImages > 0) {
              toast({
                title: "Generation Complete",
                description: `Generated ${detectedNewImages} of ${expected} images. Some may still be processing.`
              });
            } else {
              toast({
                title: "Generation Timeout",
                description: "Images are still processing. Refresh the page to see completed images."
              });
            }
            return;
          }
        }
      } catch (error) {
        console.error('🔄 Listing V5 POLL: Error checking for images:', error);
      }
    };
    
    // Start polling immediately, then every 3 seconds
    pollForImages();
    intervalId = setInterval(pollForImages, 3000);

    // Cleanup function - clears interval on unmount or when dependencies change
    return () => {
      isCleanedUp = true;
      if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
      console.log('🔄 Listing V5: Stopped PRIMARY polling mechanism');
    };
  }, [isGenerating, currentBatchSize, refetchImages, queryClient, element.id, reconciliationRefresh]);

  const lastKnownCountRef = useRef<number>(0);
  const stableCountSinceRef = useRef<number>(Date.now());

  useEffect(() => {
    lastKnownCountRef.current = generatedImagesRef.current.length;
    stableCountSinceRef.current = Date.now();
    let isFirstPoll = true;

    const bgPoll = setInterval(async () => {
      if (!isGeneratingRef.current && lastKnownCountRef.current > 0 && Date.now() - stableCountSinceRef.current > 30000) {
        return;
      }
      try {
        const result = await refetchImages();
        if (result.data && typeof result.data === 'object' && 'images' in result.data) {
          const responseData = result.data as { images?: string[] };
          const apiCount = responseData.images?.length || 0;
          if (isFirstPoll) {
            lastKnownCountRef.current = Math.max(lastKnownCountRef.current, apiCount);
            isFirstPoll = false;
          } else if (apiCount > lastKnownCountRef.current) {
            const newCount = apiCount - lastKnownCountRef.current;
            console.log(`📡 Listing V5 BG-POLL: Detected ${newCount} new image(s)`);
            lastKnownCountRef.current = apiCount;
            stableCountSinceRef.current = Date.now();
            if (!isGeneratingRef.current) {
              toast({
                title: "New image ready",
                description: `${newCount} new image(s) available`,
              });
            }
          }
        }
      } catch {}
    }, 10000);

    return () => clearInterval(bgPoll);
  }, [element.id, refetchImages]);

  useImageSSE(element.id, !isDemoBrief && isGenerating, {
    onImageReceived: useCallback((data) => {
      console.log(`📡 Listing V5 SSE: image_received - triggering refetch`);
      stableCountSinceRef.current = Date.now();
      refetchImages();
      if (data.imageUrl) {
        setGeneratedImages(prev => {
          if (!prev.includes(data.imageUrl)) {
            if (!isGeneratingRef.current) {
              toast({ title: "New image ready", description: "A new listing image has arrived" });
            }
            return [...prev, data.imageUrl];
          }
          return prev;
        });
      }
    }, [refetchImages]),
    onBatchComplete: useCallback((data) => {
      console.log(`📡 Listing V5 SSE: batch_complete`);
      completionDetectedAtRef.current = null;
      isGeneratingRef.current = false;
      persistentImageGeneration.stopGeneration(element.id, 'listing');
      setIsGenerating(false);
      setElapsedTime(0);
      setBatchProgress(null);
      reconciliationRefresh();
    }, [element.id, reconciliationRefresh]),
  });

  // WebSocket real-time image generation updates - uses refs to avoid stale closures
  useEffect(() => {
    console.log(`🔔 Listing V5: Setting up WebSocket subscription for element ${element.id}`);
    
    const unsubscribe = subscribe(`listing-generator-${element.id}`, (message: any) => {
      // AGGRESSIVE LOGGING: Log ALL messages received by this handler
      console.log(`🔥 Listing V5: WebSocket message received for element ${element.id}:`, {
        type: message.type,
        messageElementId: message.elementId,
        messageElementIdType: typeof message.elementId,
        componentElementId: element.id,
        componentElementIdType: typeof element.id,
        fullMessage: JSON.stringify(message).substring(0, 500)
      });
      
      if (message.type === 'websocket_reconnected') {
        console.log('🔄 Listing V5: WebSocket reconnected - refreshing images');
        refetchImages();
        return;
      }
      
      const messageElementId = message.elementId ? Number(message.elementId) : null;
      const componentElementId = Number(element.id);
      
      if (message.type === 'n8n_accepted' && messageElementId === componentElementId) {
        console.log(`✅ Listing V5: N8N accepted generation request`);
        setN8nStatus('accepted');
      }

      if (message.type === 'image_received') {
        console.log(`📥 Listing V5: image_received check - messageElementId: ${messageElementId}, componentElementId: ${componentElementId}, match: ${messageElementId === componentElementId}`);
        
        if (messageElementId === componentElementId) {
          console.log(`📥 Listing V5: Image received via WebSocket: ${message.receivedCount}/${message.expectedCount}`);
          
          // Update progress state for UI with new format
          setBatchProgress({
            receivedCount: message.receivedCount || 1,
            expectedCount: message.expectedCount || 1,
            batchId: message.batchId || null
          });
          
          // CRITICAL FIX: Check multiple possible field names for image URL
          // Backend might send imageUrl, image_url, url, or generatedImageUrl
          const imageUrl = message.imageUrl || message.image_url || message.url || message.generatedImageUrl;
          
          if (imageUrl) {
            console.log(`🖼️ Listing V5: Adding new image directly to state: ${imageUrl.substring(0, 80)}...`);
            console.log(`🖼️ Listing V5: Current images count before add: ${generatedImagesRef.current.length}`);
            
            setGeneratedImages(prev => {
              if (!prev.includes(imageUrl)) {
                const newImages = [...prev, imageUrl];
                console.log(`✅ Listing V5: Image added to state, new count: ${newImages.length}`);
                return newImages;
              }
              console.log(`⚠️ Listing V5: Image already in state, skipping duplicate`);
              return prev;
            });
            
            // Also update query cache for consistency AND force invalidation
            queryClient.setQueryData([`/api/brief-elements/${element.id}/images`], (oldData: any) => {
              if (oldData?.images && !oldData.images.includes(imageUrl)) {
                const updated = { images: [...oldData.images, imageUrl] };
                console.log(`📦 Listing V5: Query cache updated, new count: ${updated.images.length}`);
                return updated;
              }
              return oldData;
            });
            
            // Force invalidate to trigger re-render
            queryClient.invalidateQueries({ queryKey: [`/api/brief-elements/${element.id}/images`] });
          } else {
            console.log(`⚠️ Listing V5: image_received message has no imageUrl field. Available fields:`, Object.keys(message));
          }
          
          // Also refetch to ensure we have all images in sync
          refetchImages();
        }
      }

      if (message.type === 'batch_complete' && messageElementId === componentElementId) {
        console.log(`✅ Listing V5: Batch complete! Total images: ${message.totalImages}`);
        
        completionDetectedAtRef.current = null;
        isGeneratingRef.current = false;
        persistentImageGeneration.stopGeneration(element.id, 'listing');

        setIsGenerating(false);
        setElapsedTime(0);
        setBatchProgress(null);
        
        // RECONCILIATION REFRESH - Force fetch all images
        reconciliationRefresh();
        
        toast({
          title: "Generation Complete",
          description: `Generated ${message.totalImages} images successfully`
        });
      }

      if (message.type === 'batch_failed' && messageElementId === componentElementId) {
        console.log(`❌ Listing V5: Batch failed: ${message.error}`);
        
        setN8nStatus('failed');
        isGeneratingRef.current = false;
        persistentImageGeneration.stopGeneration(element.id, 'listing');

        setIsGenerating(false);
        setElapsedTime(0);
        setBatchProgress(null);
        
        errorToast({
          title: "Image Generation Failed",
          description: message.error || "There was an issue generating images. Please try again."
        });
        
        // Still refresh to see any images that were generated before failure
        reconciliationRefresh();
      }

      if (message.type === 'batch_timeout' && messageElementId === componentElementId) {
        console.log(`⏱️ Listing V5: Batch timeout - fetching any completed images`);
        
        isGeneratingRef.current = false;
        persistentImageGeneration.stopGeneration(element.id, 'listing');

        setIsGenerating(false);
        setElapsedTime(0);
        setBatchProgress(null);
        
        // Refresh to get whatever images completed
        reconciliationRefresh();
        
        toast({
          title: "Generation Complete",
          description: "Some images may still be processing. Refresh if you don't see all images."
        });
      }

      const messageBriefId = message.briefId ? Number(message.briefId) : null;
      const componentBriefId = Number(element.briefId);
      
      if (message.type === 'image_generation_update' && 
          messageBriefId === componentBriefId && 
          messageElementId === componentElementId) {

        console.log(`🔥 Listing V5: image_generation_update received - status: ${message.status}`);

        const imageUrl = message.imageUrl || message.image_url || message.url || message.generatedImageUrl;

        if (message.status === 'completed' && imageUrl) {
          console.log(`✅ Listing V5: Image received via image_generation_update: ${imageUrl.substring(0, 80)}...`);

          const isNewImage = !generatedImagesRef.current.includes(imageUrl);
          
          setGeneratedImages(prev => {
            if (!prev.includes(imageUrl)) {
              const newImages = [...prev, imageUrl];
              console.log(`✅ Listing V5: image_generation_update - Image added to state, new count: ${newImages.length}`);
              return newImages;
            }
            console.log(`⚠️ Listing V5: image_generation_update - Image already in state, skipping`);
            return prev;
          });

          queryClient.setQueryData([`/api/brief-elements/${element.id}/images`], (oldData: any) => {
            if (oldData && oldData.images) {
              if (!oldData.images.includes(imageUrl)) {
                const newImages = [...oldData.images, imageUrl];
                console.log(`🖼️ Listing V5: Updated cache with new image - total: ${newImages.length}`);
                return { images: newImages };
              }
            }
            return oldData;
          });
          
          queryClient.invalidateQueries({ queryKey: [`/api/brief-elements/${element.id}/images`] });

          refetchImages();

          const currentState = persistentImageGeneration.getState(element.id, 'listing');
          if (currentState) {
            const currentImageCount = generatedImagesRef.current.length;
            const dedupedCount = currentImageCount + (isNewImage ? 1 : 0);
            const newImagesGenerated = Math.max(0, dedupedCount - currentState.initialImageCount);
            
            console.log(`📊 Listing V5: image_generation_update progress: ${newImagesGenerated}/${currentState.batchSize} (isNew: ${isNewImage})`);
            
            if (newImagesGenerated >= currentState.batchSize) {
              console.log(`✅ Listing V5: All ${currentState.batchSize} images received via image_generation_update - completing generation`);
              
              completionDetectedAtRef.current = null;
              isGeneratingRef.current = false;
              persistentImageGeneration.stopGeneration(element.id, 'listing');
              setIsGenerating(false);
              setElapsedTime(0);
              setBatchProgress(null);
              
              reconciliationRefresh();
              
              toast({
                title: "Generation Complete",
                description: `Generated ${newImagesGenerated} images successfully`
              });
            }
          }

        } else if (message.status === 'failed') {
          console.log(`⚠️ Listing V5: Single image failed via WebSocket - waiting for batch signals`);
        }
      }

      if (message.type === 'remove_text_complete' && messageElementId === componentElementId) {
        console.log('✅ Listing V5: Generate without text complete');
        setRemovingTextImages(prev => {
          const next = new Set(prev);
          if (message.sourceImageUrl) next.delete(message.sourceImageUrl);
          else next.clear();
          return next;
        });
        queryClient.invalidateQueries({ queryKey: [`/api/brief-elements/${element.id}/images`] });
        refetchImages();
        toast({ title: 'Image Generated', description: 'The text-free image has been added to your gallery.' });
      }

      if (message.type === 'remove_text_failed' && messageElementId === componentElementId) {
        console.log('❌ Listing V5: Remove text & graphics failed:', message.error);
        setRemovingTextImages(prev => {
          const next = new Set(prev);
          if (message.sourceImageUrl) next.delete(message.sourceImageUrl);
          else next.clear();
          return next;
        });
        errorToast(message.error || 'Failed to remove text & graphics. Please try again.');
      }
    });

    return unsubscribe;
  }, [subscribe, element.id, element.briefId, refetchImages, queryClient, reconciliationRefresh]);

  const handleCustomImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploadingCustom(true);
    setUploadProgress(`Uploading ${files.length} image${files.length > 1 ? 's' : ''}...`);

    try {
      const formData = new FormData();
      for (let i = 0; i < files.length; i++) {
        formData.append('images', files[i]);
      }

      const response = await fetch(`/api/brief-elements/${element.id}/upload-image`, {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Upload failed');
      }

      const result = await response.json();
      toast({
        title: "Upload Complete",
        description: result.message,
      });

      queryClient.invalidateQueries({ queryKey: [`/api/brief-elements/${element.id}/images`] });
      refetchImages();
    } catch (error: any) {
      console.error('❌ Custom image upload error:', error);
      toast({
        title: "Upload Failed",
        description: error.message || 'Failed to upload image(s)',
        variant: "destructive",
      });
    } finally {
      setIsUploadingCustom(false);
      setUploadProgress(null);
      if (customUploadInputRef.current) {
        customUploadInputRef.current.value = '';
      }
    }
  };

  const generateImages = async (requestedBatchSize: number = 1, triggerSource?: string, overrideProductImageUrl?: string) => {
    console.log(`🖱️ Listing Generate clicked: element=${element.id}, batch=${requestedBatchSize}, isGenerating=${isGenerating}, cooldown=${generationCooldown}`);

    const now = Date.now();
    const timeSinceLastRequest = now - lastRequestTime;
    if (timeSinceLastRequest < 5000) {
      console.log(`⏳ Listing Generate blocked: rate limit (${timeSinceLastRequest}ms since last request)`);
      errorToast({
        title: "Please wait",
        description: "Please wait a few seconds between requests to prevent server overload."
      });
      return;
    }

    if (persistentImageGeneration.isGenerating(element.id, 'listing')) {
      console.log(`🔒 Listing Generate blocked: persistent generation state active for element ${element.id}`);
      errorToast({
        title: "Generation in progress",
        description: "Please wait for the current generation to complete."
      });
      return;
    }

    try {
      const readyRes = await fetch(`/api/brief-elements/${element.id}/generation-ready`, { credentials: 'include' });
      if (readyRes.ok) {
        const readyData = await readyRes.json();
        if (!readyData.ready && readyData.reason !== 'missing_product_image') {
          const isLockIssue = readyData.reason === 'generation_in_progress';
          toast({
            title: "Not ready",
            description: readyData.message || "Element is not ready for generation.",
            variant: 'destructive',
            ...(isLockIssue ? {
              action: <ToastAction altText="Force retry" onClick={async () => {
                try {
                  const res = await fetch(`/api/brief-elements/${element.id}/force-unlock`, { method: 'POST', credentials: 'include' });
                  if (res.ok) {
                    toast({ title: "Lock cleared", description: "You can now retry generation." });
                  } else {
                    errorToast({ title: "Unlock failed", description: "Could not clear the lock. Please wait and try again." });
                  }
                } catch (e) {
                  console.error('Force unlock failed:', e);
                  errorToast({ title: "Unlock failed", description: "Could not clear the lock. Please try again." });
                }
              }}>Force retry</ToastAction>
            } : {})
          });
          return;
        }
      }
    } catch (err) {
      console.error('Generation readiness check failed (proceeding anyway):', err);
    }

    // Check if product image is available - if not, show upload modal
    const effectiveProductImageUrl = overrideProductImageUrl || uploadedProductImageUrl || mainImageUrl || brief.customProductImageUrl || brief.productImageUrl || element.mainImageUrl;
    if (!effectiveProductImageUrl) {
      console.log('⚠️ Listing Generator: No product image URL available, showing upload modal');
      setPendingBatchSize(requestedBatchSize);
      setPendingTriggerSource(triggerSource);
      setShowProductImageUpload(true);
      return;
    }

    // Image generation limit check removed - unlimited generation enabled
    // Previously checked for image limits here, now allowing unlimited generation

    try {
      setLastRequestTime(now);
      setCurrentBatchSize(requestedBatchSize);
      setBatchProgress(null);
      setN8nStatus('pending');

      setIsGenerating(true);
      isGeneratingRef.current = true;

      // Set baseline refs for PRIMARY polling mechanism
      baselineImageCountRef.current = generatedImages.length;
      expectedBatchSizeRef.current = requestedBatchSize;
      generationStartTimeRef.current = Date.now();

      // Start persistent tracking (force=true to clear any stale state)
      persistentImageGeneration.startGeneration(element.id, 'listing', requestedBatchSize, generatedImages.length, true);

      const batchTimestamp = Date.now();
      const batchId = `batch_${element.id}_${batchTimestamp}`;

      toast({
        title: `Generating ${requestedBatchSize} Listing Image${requestedBatchSize > 1 ? 's' : ''}`,
        description: "Your images are being generated. This may take up to 3 minutes.",
      });

      // Send N8N webhook requests with staggered timing
      for (let i = 0; i < requestedBatchSize; i++) {
        const callbackUrl = `${window.location.origin}/api/webhook/image-completed`;
        console.log(`🔗 Listing Image Callback URL: ${callbackUrl}`);

        const activeDirection = elementAiDirection ?? element.aiImageDirection;
        const sanitizedDirection = sanitizeForN8N(activeDirection);
        console.log(`🧹 Listing Image - Sanitizing AI direction (${activeDirection?.length || 0} → ${sanitizedDirection.length} chars)`);

        const uniqueImageId = `img_${element.id}_${batchTimestamp}_${i}_${Math.random().toString(36).substr(2, 6)}`;

        const webhookData: any = {
          elementId: element.id,
          elementTitle: "Listing Image",
          productTitle: brief.productTitle,
          asin: brief.asin,
          aiImageDirection: sanitizedDirection,
          productImageUrl: overrideProductImageUrl || uploadedProductImageUrl || mainImageUrl || brief.productImageUrl || element.mainImageUrl || '',
          elementType: 'listing',
          briefId: element.briefId,
          briefID: element.briefId,
          batchIndex: i + 1,
          batchSize: requestedBatchSize,
          batchId: batchId,
          expectedImageId: uniqueImageId,
          marketplace: brief.marketplace || 'us',
          model: selectedModel, // Add the selected AI model
          text: generateWithText ? "with text" : "without text" // Add text parameter
        };

        // Add custom reference images (up to 4)
        console.log(`📷 Listing - Custom images available: ${customImages.length}`, customImages);
        if (customImages.length > 0) {
          webhookData.referenceImageOne = customImages[0] || null;
        }
        if (customImages.length > 1) {
          webhookData.referenceImageTwo = customImages[1] || null;
        }
        if (customImages.length > 2) {
          webhookData.referenceImageThree = customImages[2] || null;
        }
        if (customImages.length > 3) {
          webhookData.referenceImageFour = customImages[3] || null;
        }
        console.log(`🚀 Listing - Sending webhook with reference images:`, {
          referenceImageOne: webhookData.referenceImageOne || 'none',
          referenceImageTwo: webhookData.referenceImageTwo || 'none',
          referenceImageThree: webhookData.referenceImageThree || 'none',
          referenceImageFour: webhookData.referenceImageFour || 'none'
        });

        // Use shared single-worker queue to serialize webhook calls across all generators
        await n8nWebhookQueue.add(async () => {
          const response = await fetch('/api/listing-image/n8n-webhook', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(webhookData)
          });

          if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: response.statusText }));
            console.error('N8N webhook error details:', errorData);
            
            if (errorData.error === 'GENERATION_LOCKED') {
              errorToast({ title: "Generation in progress", description: errorData.message || "Another generation is already running for this element." });
              isGeneratingRef.current = false;
              persistentImageGeneration.stopGeneration(element.id, 'listing');
              return;
            }
            
            if (errorData.error === 'GENERATION_LIMIT_REACHED') {
              setLimitModalData({
                currentCount: errorData.currentCount,
                imageLimit: errorData.imageLimit,
                purchaseCost: errorData.purchaseCost
              });
              setShowLimitModal(true);
              isGeneratingRef.current = false;
              persistentImageGeneration.stopGeneration(element.id, 'listing');
  
              return;
            }
            
            throw new Error(errorData.error || `N8N webhook failed: ${response.statusText}`);
          }

          console.log(`🎯 Listing webhook ${i + 1}/${requestedBatchSize} sent successfully`);
          return response;
        });
      }

    } catch (error) {
      console.error('Listing generation error:', error);
      isGeneratingRef.current = false;
      persistentImageGeneration.stopGeneration(element.id, 'listing');

      errorToast({
        title: "Generation Failed",
        description: "Failed to start image generation. Please try again."
      });
    }
  };

  const stopGeneration = () => {
    isGeneratingRef.current = false;
    setIsGenerating(false);
    setElapsedTime(0);
    persistentImageGeneration.stopGeneration(element.id, 'listing');
    toast({
      title: "Generation Stopped",
      description: "Image generation has been stopped.",
    });
  };

  const getPromptForImage = (imageUrl: string): string | null => {
    return imagePrompts[imageUrl] || elementAiDirection || element.aiImageDirection || null;
  };

  const handleTogglePromptDrawer = (index: number) => {
    if (activePromptDrawer === index) {
      setActivePromptDrawer(null);
      setExpandedPrompt(false);
    } else {
      setActivePromptDrawer(index);
      setExpandedPrompt(false);
    }
  };

  const handleReusePrompt = async (prompt: string) => {
    let copied = false;
    try {
      await navigator.clipboard.writeText(prompt);
      copied = true;
    } catch {
      copied = false;
    }

    try {
      await apiRequest('POST', `/api/brief-elements/${element.id}/update-direction`, {
        aiImageDirection: prompt,
      });
      setElementAiDirection(prompt);
      if (onUpdateElement) {
        onUpdateElement(element.id, { aiImageDirection: prompt });
      }
      queryClient.invalidateQueries({ queryKey: [`/api/brief-elements/${element.id}/images`] });
      queryClient.invalidateQueries({ queryKey: [`/api/brief-elements/${element.id}/direction-history`] });
      toast({
        title: copied ? "Prompt Copied & Applied" : "Prompt Applied",
        description: copied 
          ? "Creative direction copied to clipboard and set as active prompt." 
          : "Creative direction set as active prompt for next generation.",
      });
    } catch (err) {
      console.error('Failed to update element direction:', err);
      errorToast({
        title: "Update Failed",
        description: "Could not set as active prompt. Please try again.",
      });
    }
  };

  const removeImage = async (imageUrl: string) => {
    try {
      // Add to pending deleted set - polling will filter this out
      pendingDeletedUrlsRef.current.add(imageUrl);
      console.log(`🗑️ Added to pending deleted: ${imageUrl.substring(0, 50)}...`);
      
      // Update local state immediately for instant UI feedback
      setGeneratedImages(prev => {
        const newImages = prev.filter(url => url !== imageUrl);
        console.log(`🗑️ V5 Listing Generator: Image removed, ${prev.length} -> ${newImages.length} images`);

        // If generation is active, update the expected count
        const activeState = persistentImageGeneration.getState(element.id, 'listing');
        if (activeState) {
          // Decrease expected images by 1 since we deleted one
          activeState.expectedImages = Math.max(0, activeState.expectedImages - 1);
          console.log(`📉 Adjusted expected images to ${activeState.expectedImages} due to deletion`);
        }

        return newImages;
      });

      // Add a small delay to prevent rate limiting
      await new Promise(resolve => setTimeout(resolve, 500));

      // Make the API call to persist the deletion
      await apiRequest("DELETE", `/api/brief-elements/${element.id}/remove-image`, { imageUrl });

      // Update the cache data directly instead of invalidating to prevent refetch
      queryClient.setQueryData([`/api/brief-elements/${element.id}/images`], (oldData: any) => {
        if (oldData?.images) {
          const updatedImages = oldData.images.filter((url: string) => url !== imageUrl);
          console.log(`📊 Cache updated: ${oldData.images.length} -> ${updatedImages.length} images`);
          return {
            ...oldData,
            images: updatedImages,
            hasImages: updatedImages.length > 0
          };
        }
        return oldData;
      });

      toast({
        title: "Image Removed",
        description: "The image has been removed successfully.",
      });
    } catch (error) {
      console.error('Remove image error:', error);

      // Remove from pending deleted set since deletion failed
      pendingDeletedUrlsRef.current.delete(imageUrl);
      console.log(`⚠️ Removed from pending deleted (API failed): ${imageUrl.substring(0, 50)}...`);

      // Invalidate cache to ensure fresh data from server (not filtered cache)
      queryClient.invalidateQueries({ queryKey: [`/api/brief-elements/${element.id}/images`] });
      
      // Revert the local state if API call failed
      refetchImages();

      errorToast({
        title: "Remove Failed",
        description: "Failed to remove the image. Please try again."
      });
    }
  };

  const downloadImage = (imageUrl: string, index: number) => {
    // Use download proxy to handle S3 CORS issues
    const filename = `listing_image_${element.id}_${index + 1}.png`;
    const downloadUrl = `/api/download-image?url=${encodeURIComponent(imageUrl)}&filename=${encodeURIComponent(filename)}`;
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const resetEditReferenceImage = () => {
    editRefUploadGenRef.current += 1;
    if (editReferenceFile) {
      setEditReferenceFile(null);
    }
    if (editReferencePreview) {
      URL.revokeObjectURL(editReferencePreview);
    }
    setEditReferencePreview(null);
    setEditReferenceUrl(null);
    setIsUploadingEditRef(false);
  };

  const editRefHistoryQuery = useQuery<{ success: boolean; images: Array<{ id: number; briefId: number; elementId: number | null; userId: string; imageUrl: string; originalFilename: string | null; createdAt: string }> }>({
    queryKey: ['/api/briefs', element.briefId, 'edit-reference-images', element.id],
    queryFn: async () => {
      const res = await fetch(`/api/briefs/${element.briefId}/edit-reference-images?elementId=${element.id}`, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch edit reference image history');
      return res.json();
    },
    enabled: !!editingImage,
  });

  const editInstructionsHistoryQuery = useQuery<{ success: boolean; history: Array<{ id: number; briefId: number; elementId: number; userId: string; instructions: string; imageUrl: string | null; createdAt: string }> }>({
    queryKey: ['/api/briefs', element.briefId, 'edit-instructions-history', element.id],
    queryFn: async () => {
      const res = await fetch(`/api/briefs/${element.briefId}/edit-instructions-history?elementId=${element.id}`, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch edit instructions history');
      return res.json();
    },
    enabled: !!editingImage,
  });

  const openEditDialog = (imageUrl: string) => {
    setEditingImage(imageUrl);
    setEditPrompt('');
    resetEditReferenceImage();
  };

  const handleEditReferenceUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      errorToast({
        title: "Invalid file type",
        description: "Please upload an image file."
      });
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      errorToast({
        title: "File too large",
        description: "Reference image must be under 10 MB."
      });
      return;
    }

    editRefUploadGenRef.current += 1;
    const currentGen = editRefUploadGenRef.current;
    if (editReferencePreview) {
      URL.revokeObjectURL(editReferencePreview);
    }
    setEditReferenceFile(file);
    setEditReferencePreview(URL.createObjectURL(file));
    setEditReferenceUrl(null);
    setIsUploadingEditRef(true);

    try {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('elementId', String(element.id));

      const response = await fetch(`/api/briefs/${element.briefId}/edit-reference-images`, {
        method: 'POST',
        credentials: 'include',
        body: formData
      });

      if (!response.ok) {
        throw new Error('Failed to upload reference image');
      }

      if (currentGen !== editRefUploadGenRef.current) return;

      const data = await response.json();
      setEditReferenceUrl(data.imageUrl || null);
      queryClient.invalidateQueries({ queryKey: ['/api/briefs', element.briefId, 'edit-reference-images', element.id] });
    } catch (error: any) {
      if (currentGen !== editRefUploadGenRef.current) return;
      console.error('Edit reference image upload error:', error);
      errorToast({
        title: "Upload failed",
        description: "Failed to upload reference image. Please try again."
      });
      setEditReferenceFile(null);
      setEditReferencePreview((prev) => { if (prev) URL.revokeObjectURL(prev); return null; });
      setEditReferenceUrl(null);
    } finally {
      if (currentGen === editRefUploadGenRef.current) {
        setIsUploadingEditRef(false);
      }
      if (event.target) event.target.value = '';
    }
  };

  const submitEdit = async () => {
    if (!editingImage || !editPrompt.trim()) {
      errorToast({
        title: "Missing Information",
        description: "Please enter edit instructions."
      });
      return;
    }

    try {
      setIsEditing(true);

      const webhookData: any = {
        imageUrl: editingImage,
        originalImageUrl: editingImage,

        editPrompt: editPrompt.trim(),
        editInstructions: editPrompt.trim(),

        elementId: element.id,
        elementTitle: "Listing Image",
        productTitle: brief.productTitle,
        asin: brief.asin,

        aiImageDirection: element.aiImageDirection,
        currentCreativeDirection: element.aiImageDirection,

        productImageUrl: uploadedProductImageUrl || mainImageUrl || brief.productImageUrl || element.mainImageUrl || '',

        elementType: 'listing',
        briefId: element.briefId,
        marketplace: brief.marketplace || 'us',

        operationType: 'edit',
        isEditOperation: true,

        model: selectedModel,

        text: generateWithText ? "with text" : "without text",

        ...(editReferenceUrl ? { editReferenceImageUrl: editReferenceUrl } : {})
      };

      // Add custom reference images (up to 4)
      if (customImages.length > 0) {
        webhookData.referenceImageOne = customImages[0] || null;
      }
      if (customImages.length > 1) {
        webhookData.referenceImageTwo = customImages[1] || null;
      }
      if (customImages.length > 2) {
        webhookData.referenceImageThree = customImages[2] || null;
      }
      if (customImages.length > 3) {
        webhookData.referenceImageFour = customImages[3] || null;
      }

      console.log('📝 Edit Image Webhook Payload:', {
        originalImage: webhookData.originalImageUrl,
        editInstructions: webhookData.editInstructions,
        creativeDirection: webhookData.currentCreativeDirection,
        hasReferenceImages: customImages.length > 0,
        referenceImageCount: customImages.length
      });

      const response = await fetch('https://keplo.app.n8n.cloud/webhook/d0875df0-61ad-4cf3-b55e-447909a7cbd0', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(webhookData)
      });

      if (!response.ok) {
        throw new Error(`Edit webhook failed: ${response.statusText}`);
      }

      // Start loading stage for image editing with persistent state
      {
        let currentImageCount = generatedImages.length;
        if (imagesData && typeof imagesData === 'object' && 'images' in imagesData) {
          const images = (imagesData as any).images;
          if (Array.isArray(images)) {
            currentImageCount = images.length;
            console.log(`📊 Edit: Using API count of ${currentImageCount} images (state has ${generatedImages.length})`);
          }
        }

        baselineImageCountRef.current = currentImageCount;
        expectedBatchSizeRef.current = 1;
        generationStartTimeRef.current = Date.now();
        console.log(`🎨 Edit: Set polling baseline=${currentImageCount}, expected=1`);

        persistentImageGeneration.startGeneration(element.id, 'listing', 1, currentImageCount, true);

        setIsGenerating(true);
        setCurrentBatchSize(1);

        console.log(`🎨 Started loading stage for listing image edit: ${editingImage}, current count: ${currentImageCount}`);
      }

      try {
        const historyRes = await fetch(`/api/briefs/${element.briefId}/edit-instructions-history`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            elementId: element.id,
            instructions: editPrompt.trim(),
            imageUrl: editingImage,
          }),
        });
        if (historyRes.ok) {
          queryClient.invalidateQueries({ queryKey: ['/api/briefs', element.briefId, 'edit-instructions-history', element.id] });
        }
      } catch (e) {
        console.error('Failed to save edit instructions history:', e);
      }

      setEditingImage(null);
      setEditPrompt('');
      resetEditReferenceImage();

      console.log(`🎨 Listing image edit request sent successfully for: ${editingImage}`);

    } catch (error) {
      console.error('Listing image edit error:', error);

      errorToast({
        title: "Edit Failed",
        description: "Failed to send edit request. Please try again."
      });
    } finally {
      setIsEditing(false);
    }
  };

  const onCheckImages = () => {
    refetchImages();
    console.log('🔄 Manual image refresh triggered');
  };

  // Show loading stage when generating
  if (isGenerating) {
    return (
      <div className="space-y-4">
        <AWSLoadingStage
          isVisible={true}
          imageType="listing"
          batchSize={currentBatchSize}
          elapsedTime={elapsedTime}
          onStop={stopGeneration}
          onCheckImages={onCheckImages}
          onRetry={() => { stopGeneration(); setTimeout(() => generateImages(currentBatchSize), 500); }}
          elementId={element.id}
          n8nStatus={n8nStatus}
          hasReceivedImages={batchProgress !== null && batchProgress.receivedCount > 0}
        />

        {/* Show existing images below loading */}
        {Array.isArray(generatedImages) && generatedImages.length > 0 && (
          <div className="mt-8">
            <h4 className="text-lg font-medium mb-6 text-center">Previously Generated Images</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-6xl mx-auto">
              {(Array.isArray(generatedImages) ? generatedImages : []).map((imageUrl, index) => {
                const modelUsed = imageMetadata[imageUrl]?.modelUsed;
                const starredClass = getStarredBorderClass(annotations, imageUrl);
                return (
                <div key={index}>
                <div 
                  className={`group relative bg-white dark:bg-[#2D3748] rounded-xl border border-gray-200 dark:border-[#4A5568] hover:border-gray-400 dark:hover:border-[#718096] transition-all duration-300 shadow-md hover:shadow-lg overflow-hidden ${starredClass}`}
                >
                  <div className="relative p-6">
                    <ImageAnnotationStar elementId={element.id} imageUrl={imageUrl} annotations={annotations} onToggleStar={toggleStar} />
                    {(modelUsed === 'gpt-image' || modelUsed === 'nano-banana') && (
                      <img
                        src={modelUsed === 'gpt-image' ? chatGptLogo : geminiLogo}
                        alt={modelUsed === 'gpt-image' ? 'GPT' : 'Gemini'}
                        className="absolute top-3 right-3 z-10 w-5 h-5 rounded shadow-lg"
                      />
                    )}
                    <div 
                      className="flex justify-center items-center min-h-[300px] cursor-pointer"
                      onClick={() => handleTogglePromptDrawer(index)}
                    >
                      <img
                        src={imageUrl}
                        alt={`Listing Image ${index + 1}`}
                        className="max-w-full max-h-[400px] w-auto h-auto rounded-lg shadow-md object-contain"
                        loading="lazy"
                      />
                    </div>

                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-all duration-300 rounded-lg flex items-end md:items-center justify-center opacity-100 md:opacity-0 md:group-hover:opacity-100 pointer-events-none">
                      <div className="flex gap-2 md:gap-3 p-2 pointer-events-auto">
                        <Button
                          onClick={(e) => { e.stopPropagation(); downloadImage(imageUrl, index); }}
                          className="min-h-[44px] min-w-[44px] w-11 h-11 md:w-10 md:h-10 md:min-h-0 md:min-w-0 bg-black/80 hover:bg-keplo-accent text-white hover:text-black rounded-lg transition-all duration-150 shadow-lg border border-white/20 touch-manipulation"
                          title="Download image"
                          aria-label="Download Listing Image"
                        >
                          <Download className="w-4 h-4" />
                        </Button>
                        <Button
                          onClick={(e) => { e.stopPropagation(); setZoomedImage(imageUrl); }}
                          className="min-h-[44px] min-w-[44px] w-11 h-11 md:w-10 md:h-10 md:min-h-0 md:min-w-0 bg-black/80 hover:bg-keplo-accent text-white hover:text-black rounded-lg transition-all duration-150 shadow-lg border border-white/20 touch-manipulation"
                          title="View full size"
                          aria-label="View Listing Image full size"
                        >
                          <ZoomIn className="w-4 h-4" />
                        </Button>
                        <Button
                          onClick={(e) => { e.stopPropagation(); openEditDialog(imageUrl); }}
                          className="min-h-[44px] min-w-[44px] w-11 h-11 md:w-10 md:h-10 md:min-h-0 md:min-w-0 bg-blue-600/80 hover:bg-blue-500 text-white rounded-lg transition-all duration-150 shadow-lg border border-blue-400/30 touch-manipulation"
                          title="Edit image"
                          aria-label="Edit Listing Image"
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          onClick={(e) => { e.stopPropagation(); setImageToDelete(imageUrl); }}
                          className="min-h-[44px] min-w-[44px] w-11 h-11 md:w-10 md:h-10 md:min-h-0 md:min-w-0 bg-red-600/80 hover:bg-red-500 text-white rounded-lg transition-all duration-150 shadow-lg border border-red-400/30 touch-manipulation"
                          title="Remove image"
                          aria-label="Remove Listing Image"
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>

                    {(() => {
                      const prompt = getPromptForImage(imageUrl);
                      const isOpen = activePromptDrawer === index;
                      if (!prompt) return null;
                      return (
                        <div
                          className={`absolute bottom-0 left-0 right-0 transition-all duration-300 ease-in-out ${
                            isOpen ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0 pointer-events-none'
                          }`}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="backdrop-blur-md bg-black/70 rounded-b-lg p-3">
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <div className="flex items-center gap-1.5 text-xs text-gray-300 font-medium">
                                <Sparkles className="w-3 h-3" />
                                <span>Creative Direction</span>
                              </div>
                              <button
                                onClick={() => { setActivePromptDrawer(null); setExpandedPrompt(false); }}
                                className="text-gray-400 hover:text-white transition-colors p-0.5"
                                aria-label="Close prompt drawer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <p className={`text-sm text-gray-200 leading-relaxed ${
                              expandedPrompt ? '' : 'line-clamp-2'
                            }`}>
                              {prompt}
                            </p>
                            {prompt.length > 120 && (
                              <button
                                onClick={() => setExpandedPrompt(!expandedPrompt)}
                                className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 mt-1 transition-colors"
                              >
                                {expandedPrompt ? (
                                  <><ChevronUp className="w-3 h-3" /> Show less</>
                                ) : (
                                  <><ChevronDown className="w-3 h-3" /> Show more</>
                                )}
                              </button>
                            )}
                            <div className="flex gap-2 mt-2 pt-2 border-t border-white/10">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleReusePrompt(prompt)}
                                className="h-7 px-2.5 text-xs text-gray-300 hover:text-white hover:bg-white/10"
                              >
                                <Copy className="w-3 h-3 mr-1" />
                                Reuse Prompt
                              </Button>
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  <div className="px-6 pb-6">
                    <h4 className="text-lg font-medium text-foreground dark:text-[#E2E8F0] text-center mb-4">Listing Image {index + 1}</h4>

                    <div className="flex flex-wrap gap-3 justify-center md:hidden">
                      <Button
                        onClick={() => downloadImage(imageUrl, index)}
                        className="w-10 h-10 bg-black/80 hover:bg-keplo-accent text-white hover:text-black rounded-lg transition-all duration-150 shadow-lg border border-white/20"
                        title="Download image"
                        aria-label="Download Listing Image"
                      >
                        <Download className="w-4 h-4" />
                      </Button>
                      <Button
                        onClick={() => setZoomedImage(imageUrl)}
                        className="w-10 h-10 bg-black/80 hover:bg-keplo-accent text-white hover:text-black rounded-lg transition-all duration-150 shadow-lg border border-white/20"
                        title="View full size"
                        aria-label="View Listing Image full size"
                      >
                        <ZoomIn className="w-4 h-4" />
                      </Button>
                      <Button
                        onClick={() => openEditDialog(imageUrl)}
                        className="w-10 h-10 bg-blue-600/80 hover:bg-blue-500 text-white rounded-lg transition-all duration-150 shadow-lg border border-blue-400/30"
                        title="Edit image"
                        aria-label="Edit Listing Image"
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        onClick={() => setImageToDelete(imageUrl)}
                        className="w-10 h-10 bg-red-600/80 hover:bg-red-500 text-white rounded-lg transition-all duration-150 shadow-lg border border-red-400/30"
                        title="Remove image"
                        aria-label="Remove Listing Image"
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
                {!isDemoBrief && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={removingTextImages.has(imageUrl)}
                    onClick={(e) => { e.stopPropagation(); handleRemoveTextGraphics(imageUrl); }}
                    className="w-full mt-1.5 h-8 text-xs gap-1.5 border-dashed"
                  >
                    {removingTextImages.has(imageUrl) ? (
                      <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Generating Without Text…</>
                    ) : (
                      <><Eraser className="w-3.5 h-3.5" /> Generate Without Text</>
                    )}
                  </Button>
                )}
                <ImageAnnotationNote elementId={element.id} imageUrl={imageUrl} annotations={annotations} onSaveComment={saveComment} />
                </div>
              );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Generation Controls - Primary Action Buttons */}
      {!isDemoBrief && (
        <div className="flex flex-wrap justify-center gap-3 max-w-2xl mx-auto mb-8">
          <Button
            onClick={() => generateImages(1)}
            disabled={isGenerating || generationCooldown}
            className="h-12 px-6 text-base rounded-lg disabled:opacity-50"
          >
            Generate 1 Image
          </Button>
          <Button
            onClick={() => generateImages(3)}
            disabled={isGenerating || generationCooldown}
            className="h-12 px-6 text-base rounded-lg disabled:opacity-50"
          >
            Generate 3 Images
          </Button>
          {user?.isAiClubMember && (
            <Button
              onClick={() => generateImages(5)}
              disabled={isGenerating || generationCooldown}
              className="h-12 px-6 text-base rounded-lg disabled:opacity-50"
            >
              Generate 5 Images
            </Button>
          )}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            multiple
            onChange={handleCustomImageUpload}
            className="hidden"
            ref={customUploadInputRef}
          />
          <Button
            onClick={() => customUploadInputRef.current?.click()}
            disabled={isUploadingCustom || isGenerating}
            variant="outline"
            className="h-12 px-6 text-base rounded-lg disabled:opacity-50"
          >
            {isUploadingCustom ? (
              <>{uploadProgress || 'Uploading...'}</>
            ) : (
              <><Upload className="w-4 h-4 mr-2" /> Upload</>
            )}
          </Button>
        </div>
      )}

      {/* Generated Images Grid - Clean 2-Column Layout */}
      {Array.isArray(generatedImages) && generatedImages.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-6xl mx-auto">
          {(Array.isArray(generatedImages) ? generatedImages : []).map((imageUrl, index) => {
            const modelUsed = imageMetadata[imageUrl]?.modelUsed;
            const starredClass = getStarredBorderClass(annotations, imageUrl);
            return (
            <div key={index}>
            <div 
              className={`group relative bg-white dark:bg-[#2D3748] rounded-xl border border-gray-200 dark:border-[#4A5568] hover:border-gray-400 dark:hover:border-[#718096] transition-all duration-300 shadow-md hover:shadow-lg overflow-hidden ${starredClass}`}
            >
              <div className="relative p-2">
                <ImageAnnotationStar elementId={element.id} imageUrl={imageUrl} annotations={annotations} onToggleStar={toggleStar} />
                {(modelUsed === 'gpt-image' || modelUsed === 'nano-banana') && (
                  <img
                    src={modelUsed === 'gpt-image' ? chatGptLogo : geminiLogo}
                    alt={modelUsed === 'gpt-image' ? 'GPT' : 'Gemini'}
                    className="absolute top-3 right-3 z-10 w-5 h-5 rounded shadow-lg"
                  />
                )}
                <div 
                  className="flex justify-center items-center cursor-pointer"
                  onClick={() => handleTogglePromptDrawer(index)}
                >
                  <img
                    src={imageUrl}
                    alt={`Listing Image ${index + 1}`}
                    className="max-w-full max-h-[400px] w-auto h-auto rounded-lg shadow-md object-contain"
                    loading="lazy"
                  />
                </div>

                {!isDemoBrief && (
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-all duration-300 rounded-lg flex items-end md:items-center justify-center opacity-100 md:opacity-0 md:group-hover:opacity-100 pointer-events-none">
                    <div className="grid grid-cols-2 gap-2 p-2 pointer-events-auto">
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              onClick={(e) => { e.stopPropagation(); downloadImage(imageUrl, index); }}
                              className="min-h-[44px] min-w-[44px] w-11 h-11 md:w-9 md:h-9 md:min-h-0 md:min-w-0 bg-black/80 hover:bg-keplo-accent text-white hover:text-black rounded-md transition-all duration-150 shadow-lg border border-white/20 touch-manipulation"
                              aria-label="Download Listing Image"
                            >
                              <Download className="w-4 h-4 md:w-3.5 md:h-3.5" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Download image</TooltipContent>
                        </Tooltip>

                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              onClick={(e) => { e.stopPropagation(); setZoomedImage(imageUrl); }}
                              className="min-h-[44px] min-w-[44px] w-11 h-11 md:w-9 md:h-9 md:min-h-0 md:min-w-0 bg-black/80 hover:bg-keplo-accent text-white hover:text-black rounded-md transition-all duration-150 shadow-lg border border-white/20 touch-manipulation"
                              aria-label="View Listing Image full size"
                            >
                              <ZoomIn className="w-4 h-4 md:w-3.5 md:h-3.5" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>View full size</TooltipContent>
                        </Tooltip>

                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              onClick={(e) => { e.stopPropagation(); openEditDialog(imageUrl); }}
                              className="min-h-[44px] min-w-[44px] w-11 h-11 md:w-9 md:h-9 md:min-h-0 md:min-w-0 bg-blue-600/80 hover:bg-blue-500 text-white rounded-md transition-all duration-150 shadow-lg border border-blue-400/30 touch-manipulation"
                              aria-label="Edit with AI Prompt"
                            >
                              <Edit className="w-4 h-4 md:w-3.5 md:h-3.5" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Edit with AI prompt</TooltipContent>
                        </Tooltip>

                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              onClick={(e) => { e.stopPropagation(); setImageToDelete(imageUrl); }}
                              className="min-h-[44px] min-w-[44px] w-11 h-11 md:w-9 md:h-9 md:min-h-0 md:min-w-0 bg-red-600/80 hover:bg-red-500 text-white rounded-md transition-all duration-150 shadow-lg border border-red-400/30 touch-manipulation"
                              aria-label="Remove Listing Image"
                            >
                              <X className="w-4 h-4 md:w-3.5 md:h-3.5" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Remove image</TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </div>
                  </div>
                )}

                {(() => {
                  const prompt = getPromptForImage(imageUrl);
                  const isOpen = activePromptDrawer === index;
                  if (!prompt) return null;
                  return (
                    <div
                      className={`absolute bottom-0 left-0 right-0 transition-all duration-300 ease-in-out ${
                        isOpen ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0 pointer-events-none'
                      }`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="backdrop-blur-md bg-black/70 rounded-b-lg p-3">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="flex items-center gap-1.5 text-xs text-gray-300 font-medium">
                            <Sparkles className="w-3 h-3" />
                            <span>Creative Direction</span>
                          </div>
                          <button
                            onClick={() => { setActivePromptDrawer(null); setExpandedPrompt(false); }}
                            className="text-gray-400 hover:text-white transition-colors p-0.5"
                            aria-label="Close prompt drawer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className={`text-sm text-gray-200 leading-relaxed ${
                          expandedPrompt ? '' : 'line-clamp-2'
                        }`}>
                          {prompt}
                        </p>
                        {prompt.length > 120 && (
                          <button
                            onClick={() => setExpandedPrompt(!expandedPrompt)}
                            className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 mt-1 transition-colors"
                          >
                            {expandedPrompt ? (
                              <><ChevronUp className="w-3 h-3" /> Show less</>
                            ) : (
                              <><ChevronDown className="w-3 h-3" /> Show more</>
                            )}
                          </button>
                        )}
                        {!isDemoBrief && (
                          <div className="flex gap-2 mt-2 pt-2 border-t border-white/10">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleReusePrompt(prompt)}
                              className="h-7 px-2.5 text-xs text-gray-300 hover:text-white hover:bg-white/10"
                            >
                              <Copy className="w-3 h-3 mr-1" />
                              Reuse Prompt
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
            {!isDemoBrief && (
              <Button
                size="sm"
                variant="outline"
                disabled={removingTextImages.has(imageUrl)}
                onClick={(e) => { e.stopPropagation(); handleRemoveTextGraphics(imageUrl); }}
                className="w-full mt-1.5 h-8 text-xs gap-1.5 border-dashed"
              >
                {removingTextImages.has(imageUrl) ? (
                  <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Generating Without Text…</>
                ) : (
                  <><Eraser className="w-3.5 h-3.5" /> Generate Without Text</>
                )}
              </Button>
            )}
            <ImageAnnotationNote elementId={element.id} imageUrl={imageUrl} annotations={annotations} onSaveComment={saveComment} />
            </div>
          );
          })}
        </div>
      ) : (
        <div className="text-center py-8 border-2 border-dashed border-surface-bright dark:border-surface-bright rounded-lg">
          <AlertCircle className="w-8 h-8 mx-auto mb-2 text-on-surface-variant" />
          <p className="text-muted-foreground dark:text-on-surface-variant">No listing images generated yet</p>
          <p className="text-sm text-on-surface-variant dark:text-muted-foreground">Click "Generate" to create your first listing image</p>
        </div>
      )}

      {/* Zoom Modal */}
      <Dialog open={!!zoomedImage} onOpenChange={(open) => !open && setZoomedImage(null)}>
        <DialogContent className="w-[95vw] max-w-4xl">
          {zoomedImage && (
            <img
              src={zoomedImage}
              alt="Zoomed Listing Image"
              className="w-full h-auto rounded-lg"
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={!!editingImage} onOpenChange={(open) => { if (!open) { setEditingImage(null); resetEditReferenceImage(); } }}>
        <DialogContent className="w-[95vw] max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Listing Image</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {editingImage && (
              <div className="flex justify-center">
                <img
                  src={editingImage}
                  alt="Image to edit"
                  className="w-80 h-80 object-contain rounded-lg border border-surface-bright"
                />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="edit-prompt">Edit Instructions</Label>
              <Textarea
                id="edit-prompt"
                placeholder="Describe what changes you want to make to this image..."
                value={editPrompt}
                onChange={(e) => setEditPrompt(e.target.value)}
                className="min-h-[100px]"
              />
              {editInstructionsHistoryQuery.data?.history && editInstructionsHistoryQuery.data.history.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-xs font-medium text-muted-foreground">Previous instructions</span>
                  <div className="max-h-[120px] overflow-y-auto space-y-1 rounded-md border border-surface-bright/40 p-1.5">
                    {editInstructionsHistoryQuery.data.history.map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => setEditPrompt(entry.instructions)}
                        className={`w-full text-left text-xs px-2 py-1.5 rounded transition-colors truncate ${
                          editPrompt === entry.instructions
                            ? 'bg-keplo-accent/15 text-keplo-accent border border-keplo-accent/30'
                            : 'hover:bg-surface-low/60 text-on-surface-variant'
                        }`}
                        title={entry.instructions}
                      >
                        {entry.instructions}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-medium text-on-surface-variant">
                <ImageIcon className="w-4 h-4" />
                Reference Image
                {editReferenceUrl && (
                  <span className="text-xs text-green-400 ml-1">(attached)</span>
                )}
              </div>

              <div className="flex gap-3 items-start">
                <div
                  className={`relative flex-shrink-0 w-20 h-20 rounded-lg border-2 border-dashed transition-colors cursor-pointer flex items-center justify-center ${
                    isUploadingEditRef ? 'border-keplo-accent/50 bg-keplo-accent/5' : 'border-surface-bright/60 hover:border-keplo-accent/40 bg-surface-low/40'
                  }`}
                  onClick={() => editRefInputRef.current?.click()}
                >
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleEditReferenceUpload}
                    className="hidden"
                    ref={editRefInputRef}
                  />
                  {isUploadingEditRef ? (
                    <div className="w-5 h-5 border-2 border-keplo-accent border-t-transparent rounded-full animate-spin" />
                  ) : editReferencePreview && !editRefHistoryQuery.data?.images?.some(img => img.imageUrl === editReferenceUrl) ? (
                    <>
                      <img
                        src={editReferencePreview}
                        alt="Reference"
                        className="w-full h-full object-cover rounded-md"
                      />
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); resetEditReferenceImage(); }}
                        disabled={isEditing}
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
                </div>

                {editRefHistoryQuery.data?.images && editRefHistoryQuery.data.images.length > 0 && (
                  <div className="flex gap-2 overflow-x-auto flex-1 py-0.5">
                    {editRefHistoryQuery.data.images.map((img) => (
                      <div
                        key={img.id}
                        className={`relative flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden cursor-pointer border-2 transition-all group ${
                          editReferenceUrl === img.imageUrl
                            ? 'border-keplo-accent shadow-md shadow-keplo-accent/20'
                            : 'border-transparent hover:border-surface-bright'
                        }`}
                        onClick={() => {
                          if (editReferenceUrl === img.imageUrl) {
                            resetEditReferenceImage();
                          } else {
                            if (editReferencePreview) URL.revokeObjectURL(editReferencePreview);
                            setEditReferenceFile(null);
                            setEditReferencePreview(img.imageUrl);
                            setEditReferenceUrl(img.imageUrl);
                            setIsUploadingEditRef(false);
                          }
                        }}
                      >
                        <img src={img.imageUrl} alt={img.originalFilename || 'Reference'} className="w-full h-full object-cover" />
                        {editReferenceUrl === img.imageUrl && (
                          <div className="absolute inset-0 bg-keplo-accent/20 flex items-center justify-center">
                            <Check className="w-4 h-4 text-white drop-shadow-md" />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <Button
                variant="outline"
                onClick={() => { setEditingImage(null); resetEditReferenceImage(); }}
                disabled={isEditing}
              >
                Cancel
              </Button>
              <Button
                onClick={submitEdit}
                disabled={isEditing || !editPrompt.trim() || isUploadingEditRef}
                variant="accent"
              >
                {isEditing ? "Processing..." : "Apply Edit"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Product Image Upload Modal - shown when product image is missing */}
      <ProductImageUploadModal
        isOpen={showProductImageUpload}
        onClose={() => {
          setShowProductImageUpload(false);
          setPendingBatchSize(null);
          setPendingTriggerSource(undefined);
        }}
        briefId={element.briefId}
        productTitle={brief.productTitle}
        onImageUploaded={(imageUrl) => {
          console.log('✅ Listing Generator: Product image uploaded:', imageUrl);
          setUploadedProductImageUrl(imageUrl);
          setShowProductImageUpload(false);
          if (pendingBatchSize) {
            setTimeout(() => {
              generateImages(pendingBatchSize, pendingTriggerSource, imageUrl);
              setPendingBatchSize(null);
              setPendingTriggerSource(undefined);
            }, 500);
          }
        }}
      />

      {/* Generation Limit Modal */}
      {showLimitModal && limitModalData && (
        <GenerationLimitModal
          open={showLimitModal}
          onOpenChange={setShowLimitModal}
          briefId={element.briefId}
          currentCount={limitModalData.currentCount}
          imageLimit={limitModalData.imageLimit}
          purchaseCost={limitModalData.purchaseCost}
        />
      )}

      <ConfirmDialog
        open={!!imageToDelete}
        onOpenChange={(open) => { if (!open) setImageToDelete(null); }}
        title="Are you sure you want to delete this image?"
        description="This cannot be undone."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="destructive"
        onConfirm={() => {
          if (imageToDelete) {
            removeImage(imageToDelete);
            setImageToDelete(null);
          }
        }}
      />
    </div>
  );
}