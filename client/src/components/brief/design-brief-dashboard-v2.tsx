import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useLocation } from 'wouter';
// Removed Card import - using div structure for design system compliance
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { toast, errorToast } from '@/hooks/use-toast';
import { DesignBriefShareButton } from '@/components/ui/design-brief-share-button';
import { HeroImageGeneratorV5 } from '@/components/brief/hero-image-generator-v5';
import { ListingImageGeneratorV5 } from '@/components/brief/listing-image-generator-v5';
import { AplusImageGeneratorV5 } from '@/components/brief/aplus-image-generator-v5';
import { MoreIdeasDialog } from '@/components/brief/more-ideas-dialog';
import { FeedbackPromptDialog } from '@/components/brief/feedback-prompt-dialog';
import { ContentRevisionModal } from '@/components/revision/ContentRevisionModal';
import { RevisionLoadingStage } from '@/components/revision/RevisionLoadingStage';
import { BrandGuidelinesModal } from '@/components/brief/BrandGuidelinesModal';
import { TranslateBriefModal } from '@/components/brief/TranslateBriefModal';
import { CustomKwResearchModal } from '@/components/brief/CustomKwResearchModal';
import { OptimizedImage } from '@/components/ui/optimized-image';
import { SharedBriefComments } from '@/components/brief/shared-brief-comments';
import { CommentIndicator, CommentNotification, CommentManagementPanel } from '@/components/brief/owner-comment-panel';
import { DesignerNotePin } from '@/components/brief/designer-note-pin';
import { ImageEditor } from '@/components/image-editor/ImageEditor';
import { ImageAnnotationStar, ImageAnnotationNote, getStarredBorderClass, useImageAnnotations } from './image-annotation';

import { PushToUserModal } from '@/components/brief/push-to-user-modal';
import { CustomImageUpload } from '@/components/brief/CustomImageUpload';
import { ProductImageReplacer } from '@/components/brief/product-image-replacer';
import { persistentImageGeneration } from '@/utils/persistent-image-generation';
import { sanitizeForN8N } from '@/utils/n8n-sanitization';
import { n8nWebhookQueue } from '@/utils/request-queue';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { useWebSocket } from '@/hooks/useWebSocket';
import { useWebSocketQueue } from '@/hooks/useWebSocketQueue';
import { useBulkImageLoader, type ImageDetail } from '@/hooks/useBulkImageLoader';
import { useImagePreloader } from '@/hooks/useImagePreloader';
import type { DesignBrief, BriefElement } from '@shared/schema';
import { queryClient } from '@/lib/queryClient';
import { getElementDisplayTitle, getElementFileSafeTitle } from '@/lib/elementUtils';

interface ExtendedDesignBrief extends DesignBrief {
  isDemoBrief?: boolean;
  analysisCreatedAt?: string | Date | null;
  customImages?: string[];
}

interface ImageDisplaySettings {
  order?: number[];
  names?: Record<number, string>;
}

interface ExtendedBriefElement extends BriefElement {
  images?: string[];
  editedImages?: Record<string, string>;
  imageDisplaySettings?: ImageDisplaySettings | null;
}
import { 
  Sparkles,
  Eye,
  Copy,
  ArrowLeft,
  ArrowRight,
  Home,
  Edit3,
  Save,
  X,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Download,
  ZoomIn,
  RefreshCw,
  Check,
  Zap,
  FileText,
  Settings,
  MessageSquare,
  Users,
  Edit,
  Camera,
  Pencil,
  Clock,
  Lock,
  Crown,
  Palette,
  Languages,
  Search,
  List,
  Type,
  AlertCircle,
  Target,
  LayoutTemplate,
  CheckCircle,
  Wand2,
  Bookmark,
  Trash2,
  Loader2,
  ImageIcon,
  ArrowUp,
  ArrowDown,
  GripVertical,
  Lightbulb,
  Send,
} from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { SummarySection, SummaryData } from '@/components/analysis/SummarySection';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  rectSortingStrategy,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

// Admin Image Display Component with Optimized Loading
interface AdminImageDisplayProps {
  element: BriefElement;
  onZoomImage?: (imageUrl: string) => void;
  bulkImageLoader?: any;
}

function AdminImageDisplay({ element, onZoomImage, bulkImageLoader }: AdminImageDisplayProps) {
  const [images, setImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  // Use bulk loader if available, otherwise fallback to individual fetch
  useEffect(() => {
    if (bulkImageLoader) {
      const bulkImages = bulkImageLoader.getImagesForElement(element.id);
      setImages(bulkImages);
      setLoading(bulkImageLoader.isElementLoading(element.id));
    } else {
      // Fallback to individual fetch
      const fetchImages = async () => {
        try {
          console.log(`🔍 Admin: Fetching images for element ${element.id} (${element.elementType})`);
          const response = await fetch(`/api/brief-elements/${element.id}/images`);
          const data = await response.json();
          console.log(`📸 Admin: Received ${data.images?.length || 0} images for element ${element.id}:`, data.images);
          setImages(data.images || []);
        } catch (error) {
          console.error('❌ Admin: Error fetching images:', error);
          setImages([]);
        } finally {
          setLoading(false);
        }
      };

      fetchImages();
    }
  }, [element.id, bulkImageLoader]);

  if (loading) {
    return (
      <div className="bg-gradient-to-br from-black/40 to-gray-900/40 border border-surface-bright/30 rounded-xl p-6 backdrop-blur-sm">
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin w-6 h-6 border-2 border-surface-bright border-t-transparent rounded-full"></div>
          <span className="ml-2 text-on-surface">Loading images...</span>
        </div>
      </div>
    );
  }

  if (!Array.isArray(images) || images.length === 0) {
    return (
      <div className="bg-gradient-to-br from-black/40 to-gray-900/40 border border-surface-bright/30 rounded-xl p-6 backdrop-blur-sm">
        <div className="text-center py-8">
          <div className="w-12 h-12 bg-surface-bright/50 rounded-lg flex items-center justify-center mx-auto mb-3">
            <Sparkles className="w-6 h-6 text-on-surface-variant" />
          </div>
          <p className="text-on-surface-variant text-sm">No images generated yet</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-black/40 to-gray-900/40 border border-surface-bright/30 rounded-xl p-6 backdrop-blur-sm">
      <div className="flex items-center mb-4">
        <div className="w-8 h-8 bg-gradient-to-br from-gray-700/40 to-gray-800/40 rounded-xl flex items-center justify-center mr-3 border border-surface-bright/30">
          <Eye className="w-4 h-4 text-on-surface" />
        </div>
        <div>
          <h4 className="text-on-surface font-medium">Generated Images</h4>
          <p className="text-on-surface-variant text-sm">{images.length} image{images.length !== 1 ? 's' : ''} • View only</p>
        </div>
      </div>
      
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {(Array.isArray(images) ? images : []).map((imageUrl, index) => (
          <div key={index} className="group relative">
            <div className="aspect-[4/3] bg-surface-low/50 rounded-lg overflow-hidden border border-surface-bright/30">
              <OptimizedImage
                src={imageUrl}
                alt={`Generated image ${index + 1}`}
                priority={index < 4 ? 'high' : 'medium'}
                lazy={index >= 4}
                className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                containerClassName="w-full h-full"
                onError={() => {
                  console.error('Failed to load image:', imageUrl);
                }}
              />
            </div>
            
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-200 rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100">
              <div className="flex gap-2">
                {onZoomImage && (
                  <Button
                    size="sm"
                    variant="secondary"
                    className="bg-surface-low/90 text-on-surface hover:bg-surface-low min-w-0 h-8 w-8 p-0"
                    onClick={() => onZoomImage(imageUrl)}
                  >
                    <ZoomIn className="w-4 h-4" />
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="secondary"
                  className="bg-surface-low/90 text-on-surface hover:bg-surface-low min-w-0 h-8 w-8 p-0"
                  onClick={() => {
                    const link = document.createElement('a');
                    link.href = `/api/download-image?url=${encodeURIComponent(imageUrl)}`;
                    link.download = `${(element.title || 'image').replace(/[^a-zA-Z0-9]/g, '_')}_${index + 1}.png`;
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                  }}
                >
                  <Download className="w-4 h-4" />
                </Button>
              </div>
            </div>
            
            <div className="mt-2 text-center">
              <p className="text-sm font-medium text-on-surface truncate">Image {index + 1}</p>
              <p className="text-xs text-on-surface-variant">Tap to view</p>
            </div>
          </div>
        ))}
      </div>
      
      <div className="mt-4 pt-4 border-t border-surface-bright/30">
        <div className="flex items-center justify-center gap-2 text-sm text-on-surface-variant">
          <Eye className="w-4 h-4 text-on-surface-variant" />
          <span>Admin view-only mode</span>
        </div>
      </div>
    </div>
  );
}



class ElementErrorBoundary extends React.Component<
  { children: React.ReactNode; elementTitle?: string },
  { hasError: boolean; errorMessage: string }
> {
  constructor(props: { children: React.ReactNode; elementTitle?: string }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, errorMessage: `${error.message}\n${error.stack}` };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error(`Element render error (${this.props.elementTitle || 'unknown'}):`, error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="bg-gradient-to-br from-red-900/20 to-gray-900/40 border border-red-400/30 rounded-xl p-6 backdrop-blur-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-8 h-8 bg-red-400/20 rounded-lg flex items-center justify-center">
              <span className="text-red-400 text-lg">⚠</span>
            </div>
            <h4 className="text-on-surface font-medium">Unable to display this section</h4>
          </div>
          <p className="text-on-surface-variant text-sm">
            This content couldn't be loaded. Try refreshing the page.
          </p>
          {this.state.errorMessage && (
            <pre className="mt-2 text-xs text-red-300 bg-surface-high/50 dark:bg-black/30 p-2 rounded overflow-auto max-h-40 whitespace-pre-wrap">
              {this.state.errorMessage}
            </pre>
          )}
          <button
            onClick={() => this.setState({ hasError: false, errorMessage: '' })}
            className="mt-3 text-sm text-on-surface-variant hover:text-on-surface underline"
          >
            Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

interface SavedIdeaItem {
  id: number;
  elementId: number;
  title: string;
  prompt: string;
  previewImageBase64: string | null;
  createdAt: string;
}

interface SavedIdeasPanelProps {
  elementId: number;
}

function SavedIdeasPanel({ elementId }: SavedIdeasPanelProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [selectedIdea, setSelectedIdea] = useState<SavedIdeaItem | null>(null);
  const [applyingId, setApplyingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const qc = useQueryClient();

  const { data: savedIdeasData, isLoading } = useQuery<{ success: boolean; ideas: SavedIdeaItem[] }>({
    queryKey: [`/api/brief-elements/${elementId}/saved-ideas`],
    queryFn: async () => {
      const res = await apiRequest('GET', `/api/brief-elements/${elementId}/saved-ideas`);
      return res.json();
    },
    enabled: !!elementId,
    staleTime: 15000,
  });

  const ideas: SavedIdeaItem[] = savedIdeasData?.ideas || [];

  if (ideas.length === 0 && !isLoading) return null;

  const handleApply = async (idea: SavedIdeaItem) => {
    setApplyingId(idea.id);
    try {
      const response = await apiRequest('POST', `/api/brief-elements/${elementId}/apply-saved-idea`, {
        ideaId: idea.id,
      });
      const data = await response.json();
      if (data.success) {
        toast({ title: "Direction Applied", description: `"${idea.title}" is now your active creative direction` });
        qc.invalidateQueries({ queryKey: ['/api/brief-elements', elementId] });
        setSelectedIdea(null);
      }
    } catch (err) {
      toast({ title: "Apply Failed", description: "Could not apply this idea.", variant: "destructive" });
    } finally {
      setApplyingId(null);
    }
  };

  const handleDelete = async (idea: SavedIdeaItem, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeletingId(idea.id);
    try {
      await apiRequest('DELETE', `/api/brief-elements/${elementId}/saved-ideas/${idea.id}`);
      qc.invalidateQueries({ queryKey: [`/api/brief-elements/${elementId}/saved-ideas`] });
      if (selectedIdea?.id === idea.id) setSelectedIdea(null);
      toast({ title: "Removed", description: `"${idea.title}" removed from saved ideas` });
    } catch (err) {
      toast({ title: "Delete Failed", description: "Could not remove this idea.", variant: "destructive" });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="mt-4">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center gap-2 text-on-surface-variant hover:text-on-surface transition-colors mb-2"
      >
        <Bookmark className="w-3.5 h-3.5" />
        <span className="text-xs font-medium">Saved Ideas ({ideas.length})</span>
        <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} />
      </button>

      {isExpanded && (
        <div className="space-y-2">
          {isLoading ? (
            <div className="flex items-center gap-2 text-muted-foreground text-xs py-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Loading...
            </div>
          ) : (
            <div className="space-y-1.5">
              {ideas.map((idea) => {
                const isSelected = selectedIdea?.id === idea.id;
                return (
                  <div key={idea.id} className="group relative">
                    <div className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-150 ${
                      isSelected
                        ? 'bg-surface-low/80 border border-surface-bright/50'
                        : 'hover:bg-surface-low/40 border border-transparent'
                    }`}>
                      <button
                        onClick={() => setSelectedIdea(isSelected ? null : idea)}
                        className="flex items-center gap-3 flex-1 min-w-0 text-left min-h-[44px] touch-manipulation"
                      >
                        {idea.previewImageBase64 ? (
                          <div className="w-10 h-10 rounded-md overflow-hidden flex-shrink-0 bg-surface-base">
                            <img
                              src={`data:image/jpeg;base64,${idea.previewImageBase64}`}
                              alt={idea.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ) : (
                          <div className="w-10 h-10 rounded-md flex-shrink-0 bg-surface-low/60 flex items-center justify-center">
                            <Bookmark className="w-4 h-4 text-muted-foreground" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-on-surface/90 dark:text-white/90 text-sm font-medium truncate">{idea.title}</p>
                          <p className="text-muted-foreground text-xs truncate">{idea.prompt.substring(0, 80)}</p>
                        </div>
                        <ChevronRight className={`w-4 h-4 text-muted-foreground flex-shrink-0 transition-transform duration-150 ${isSelected ? 'rotate-90' : ''}`} />
                      </button>
                      <button
                        onClick={(e) => handleDelete(idea, e)}
                        disabled={deletingId === idea.id}
                        className="flex-shrink-0 p-2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md text-muted-foreground/50 hover:text-red-400 hover:bg-red-400/10 sm:opacity-0 sm:group-hover:opacity-100 transition-all duration-150 touch-manipulation"
                        title="Remove idea"
                      >
                        {deletingId === idea.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <X className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>

                    {isSelected && (
                      <div className="ml-[52px] mt-1 mb-2 pl-3 border-l-2 border-surface-bright/50">
                        <p className="text-on-surface-variant text-xs leading-relaxed mb-3">{idea.prompt}</p>
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            onClick={() => handleApply(idea)}
                            disabled={applyingId === idea.id}
                            className="h-7 text-xs bg-surface-low/90 hover:bg-surface-low text-on-surface font-semibold px-3"
                          >
                            {applyingId === idea.id ? (
                              <><Loader2 className="w-3 h-3 mr-1.5 animate-spin" />Applying...</>
                            ) : (
                              'Use This Direction'
                            )}
                          </Button>
                          <button
                            onClick={(e) => handleDelete(idea, e)}
                            disabled={deletingId === idea.id}
                            className="h-7 px-2 text-xs text-muted-foreground hover:text-red-400 transition-colors"
                          >
                            {deletingId === idea.id ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface DesignBriefDashboardProps {
  briefId: number | string;
  isSharedView?: boolean;
  autoGenerate?: boolean;
}

interface ElementFeedbackProps {
  element: ExtendedBriefElement;
  onUpdateElement: (elementId: number, updates: Partial<BriefElement>) => void;
  isSharedView: boolean;
  brief: ExtendedDesignBrief | null;
  fetchBriefData?: () => void;
  onZoomImage?: (imageUrl: string) => void;
  selectedModel?: 'gpt-image' | 'nano-banana';
  generateWithText?: boolean;
  onOpenCommentPanel?: (elementId: number) => void;
  hasEditorAccess?: boolean;
  setEditingImageUrl?: (url: string | null) => void;
  setEditingElementId?: (id: number | null) => void;
  externalGenerateTrigger?: { batchSize: number; timestamp: number };
  bulkImageLoader?: ReturnType<typeof useBulkImageLoader>;
  positionInGroup?: number;
  dragHandleProps?: React.HTMLAttributes<HTMLButtonElement>;
  generationCooldown?: boolean;
  onTriggerCooldown?: () => void;
  sharedAnnotations?: any[];
}

function ElementFeedbackCard({ element, onUpdateElement, isSharedView, brief, fetchBriefData, onZoomImage, selectedModel = 'gpt-image', generateWithText = true, onOpenCommentPanel, hasEditorAccess = false, setEditingImageUrl, setEditingElementId, externalGenerateTrigger, bulkImageLoader, positionInGroup, dragHandleProps, generationCooldown = false, onTriggerCooldown, sharedAnnotations = [] }: ElementFeedbackProps) {
  const [selectedStyle, setSelectedStyle] = useState('photorealistic');
  const [isEditingDirection, setIsEditingDirection] = useState(false);
  const [editedDirection, setEditedDirection] = useState(() => {
    try {
      return element?.aiImageDirection || '';
    } catch (error) {
      console.error('Error initializing editedDirection:', error);
      return '';
    }
  });
  
  // Check if this is a demo brief - block ALL actions if true
  const isDemoBrief = brief?.isDemoBrief === true || brief?.id === 645;
  const { annotations: fetchedAnnotations, toggleStar, saveComment } = useImageAnnotations(element.id, !isSharedView && !isDemoBrief);
  const elementAnnotations = isSharedView ? sharedAnnotations.filter((a: any) => a.elementId === element.id) : fetchedAnnotations;
  const elementImages = element.images || (element as any).generatedImages;
  const hasGeneratedImages = Array.isArray(elementImages) && elementImages.length > 0;
  const [isEditingPrompt, setIsEditingPrompt] = useState(false);
  const [editedPrompt, setEditedPrompt] = useState(() => {
    try {
      return element?.aiImagePrompt || '';
    } catch (error) {
      console.error('Error initializing editedPrompt:', error);
      return '';
    }
  });
  const [isGeneratingNewIdeas, setIsGeneratingNewIdeas] = useState(false);
  const [isMoreIdeasDialogOpen, setIsMoreIdeasDialogOpen] = useState(false);
  const [isFeedbackPromptOpen, setIsFeedbackPromptOpen] = useState(false);
  const [pendingFeedback, setPendingFeedback] = useState<string>('');
  const [pendingReferenceImageUrl, setPendingReferenceImageUrl] = useState<string>('');
  const [internalTrigger, setInternalTrigger] = useState<{ batchSize: number; timestamp: number } | undefined>(undefined);
  const [isFeedbackMode, setIsFeedbackMode] = useState(false);
  const [isImproving, setIsImproving] = useState(false);

  const elementImagesQuery = useQuery<{ images: string[] }>({
    queryKey: [`/api/brief-elements/${element.id}/images`],
    queryFn: async () => {
      const response = await apiRequest('GET', `/api/brief-elements/${element.id}/images`);
      return response.json();
    },
    enabled: isFeedbackPromptOpen && ['hero', 'listing_image', 'aplus_module'].some(t => element.elementType.includes(t)),
    staleTime: 10000,
  });
  
  // Combine internal trigger (from More Ideas dialog) with external trigger (from Generate All button)
  // Use the most recent trigger based on timestamp
  const effectiveTrigger = (() => {
    if (!internalTrigger && !externalGenerateTrigger) return undefined;
    if (!internalTrigger) return externalGenerateTrigger;
    if (!externalGenerateTrigger) return internalTrigger;
    return internalTrigger.timestamp > externalGenerateTrigger.timestamp ? internalTrigger : externalGenerateTrigger;
  })();
  const [feedbackInput, setFeedbackInput] = useState('');
  const [isProcessingFeedback, setIsProcessingFeedback] = useState(false);
  
  // Direction History State Management
  const [historyEntries, setHistoryEntries] = useState<any[]>([]);
  const [currentHistoryIndex, setCurrentHistoryIndex] = useState<number>(-1);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [isApplyingVersion, setIsApplyingVersion] = useState(false);
  const [previewDirection, setPreviewDirection] = useState<string>('');
  const [isKeywordsExpanded, setIsKeywordsExpanded] = useState(false);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editedTitle, setEditedTitle] = useState(() => getElementDisplayTitle(element));
  const titleSavedRef = useRef(false);
  
  const [localDisplaySettings, setLocalDisplaySettings] = useState<ImageDisplaySettings>(() => {
    const settings = element.imageDisplaySettings;
    return {
      order: settings?.order || [],
      names: settings?.names || {}
    };
  });
  const [editingImageName, setEditingImageName] = useState<number | null>(null);
  const [editingNameValue, setEditingNameValue] = useState('');
  const displaySettingsSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const saveDisplaySettings = useCallback((settings: ImageDisplaySettings) => {
    if (displaySettingsSaveTimer.current) {
      clearTimeout(displaySettingsSaveTimer.current);
    }
    displaySettingsSaveTimer.current = setTimeout(async () => {
      try {
        await fetch(`/api/brief-elements/${element.id}/image-display-settings`, {
          method: 'PATCH',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageDisplaySettings: settings })
        });
      } catch (err) {
        console.error('Failed to save image display settings:', err);
      }
    }, 1000);
  }, [element.id]);

  useEffect(() => {
    const settings = element.imageDisplaySettings;
    setLocalDisplaySettings({
      order: settings?.order || [],
      names: settings?.names || {}
    });
  }, [element.imageDisplaySettings]);

  useEffect(() => {
    return () => {
      if (displaySettingsSaveTimer.current) {
        clearTimeout(displaySettingsSaveTimer.current);
      }
    };
  }, []);

  const getDisplayOrder = useCallback((imageCount: number): number[] => {
    if (localDisplaySettings.order && localDisplaySettings.order.length === imageCount) {
      return localDisplaySettings.order;
    }
    return Array.from({ length: imageCount }, (_, i) => i);
  }, [localDisplaySettings.order]);

  const getImageDisplayName = useCallback((originalIndex: number): string => {
    return localDisplaySettings.names?.[originalIndex] || `Image ${originalIndex + 1}`;
  }, [localDisplaySettings.names]);

  const moveImage = useCallback((displayPosition: number, direction: 'up' | 'down') => {
    const images = element.images || [];
    const order = getDisplayOrder(images.length);
    const newOrder = [...order];
    const targetPos = direction === 'up' ? displayPosition - 1 : displayPosition + 1;
    if (targetPos < 0 || targetPos >= newOrder.length) return;
    [newOrder[displayPosition], newOrder[targetPos]] = [newOrder[targetPos], newOrder[displayPosition]];
    const newSettings = { ...localDisplaySettings, order: newOrder };
    setLocalDisplaySettings(newSettings);
    saveDisplaySettings(newSettings);
  }, [element.images, localDisplaySettings, getDisplayOrder, saveDisplaySettings]);

  const startRenamingImage = useCallback((originalIndex: number) => {
    setEditingImageName(originalIndex);
    setEditingNameValue(localDisplaySettings.names?.[originalIndex] || `Image ${originalIndex + 1}`);
  }, [localDisplaySettings.names]);

  const finishRenamingImage = useCallback(() => {
    if (editingImageName === null) return;
    const trimmed = editingNameValue.trim();
    const newNames = { ...localDisplaySettings.names };
    if (trimmed && trimmed !== `Image ${editingImageName + 1}`) {
      newNames[editingImageName] = trimmed;
    } else {
      delete newNames[editingImageName];
    }
    const newSettings = { ...localDisplaySettings, names: newNames };
    setLocalDisplaySettings(newSettings);
    saveDisplaySettings(newSettings);
    setEditingImageName(null);
    setEditingNameValue('');
  }, [editingImageName, editingNameValue, localDisplaySettings, saveDisplaySettings]);

  const { user } = useAuth();

  const generatorElementProp = useMemo(() => ({
    ...element,
    briefId: brief?.id as number
  }), [element, brief?.id]);

  const generatorBriefProp = useMemo(() => ({
    productTitle: brief?.productTitle || '',
    asin: brief?.asin || '',
    marketplace: brief?.marketplace || 'com',
    productImageUrl: brief?.customProductImageUrl || brief?.productImageUrl,
    analysisCreatedAt: brief?.analysisCreatedAt
  }), [brief?.productTitle, brief?.asin, brief?.marketplace, brief?.customProductImageUrl, brief?.productImageUrl, brief?.analysisCreatedAt]);

  const generatorCustomImages = useMemo(() => 
    Array.isArray(brief?.customImages) ? brief.customImages : []
  , [brief?.customImages]);

  const { data: directionVersionsData } = useQuery({
    queryKey: ['/api/design-briefs', brief?.id, 'elements', element.id, 'direction-versions'],
    queryFn: async () => {
      const res = await fetch(`/api/design-briefs/${brief?.id}/elements/${element.id}/direction-versions`);
      if (!res.ok) return null;
      return res.json();
    },
    enabled: !!brief?.id && !!element.id,
    staleTime: 30000,
  });

  const latestVersionKeywords = useMemo(() => {
    if (!directionVersionsData?.versions?.length) return null;
    const latest = directionVersionsData.versions[0];
    return latest?.keywordsUsed || null;
  }, [directionVersionsData]);

  const renderStructuredDirection = (rawDirection: string) => {
    if (!rawDirection) return <span></span>;

    const direction = rawDirection.replace(/\\n/g, '\n');

    if (direction.startsWith('<!--STRUCTURED_JSON-->')) {
      try {
        const jsonStr = direction.replace('<!--STRUCTURED_JSON-->', '');
        const data = JSON.parse(jsonStr);
        if (data && data.title && data.photography && data.layout && data.typography && data.prompt) {
          const sections = [
            { key: 'photography', label: 'Photography', icon: <Camera className="w-3.5 h-3.5" />, content: data.photography },
            { key: 'layout', label: 'Layout', icon: <LayoutTemplate className="w-3.5 h-3.5" />, content: data.layout },
            { key: 'typography', label: 'Typography', icon: <Type className="w-3.5 h-3.5" />, content: data.typography },
            { key: 'prompt', label: 'Imagen 3 Prompt', icon: <Wand2 className="w-3.5 h-3.5" />, content: data.prompt },
          ];

          const hasBrandGuidelines = /\[BRAND GUIDELINES:[\s\S]*?\]/.test(data.prompt || '');

          return (
            <div className="space-y-3">
              <div className="mb-3 pb-2 border-b border-surface-bright/30">
                <p className="text-on-surface font-semibold text-sm leading-snug">{data.title}</p>
              </div>

              {sections.map((section) => (
                <div key={section.key}>
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className="text-[var(--keplo-accent)]">{section.icon}</span>
                    <span className="text-[var(--keplo-accent)] text-xs font-semibold uppercase tracking-wide">{section.label}</span>
                  </div>
                  <div className="pl-5">
                    <p className="text-on-surface/90 dark:text-white/90 text-sm leading-relaxed">{section.content}</p>
                  </div>
                </div>
              ))}

              {hasBrandGuidelines && (
                <div className="flex items-center gap-1.5 mt-3 pt-2 border-t border-purple-400/20">
                  <div className="flex items-center gap-1 px-2 py-0.5 bg-purple-500/20 border border-purple-400/30 rounded-full">
                    <Palette className="w-3 h-3 text-purple-600 dark:text-purple-400" />
                    <span className="text-purple-600 dark:text-purple-300 text-[10px] font-medium uppercase tracking-wider">Brand Guidelines Applied</span>
                  </div>
                </div>
              )}
            </div>
          );
        }
      } catch (e) {
        // Fall through to existing rendering
      }
    }

    const stripBrandGuidelines = (text: string): string => {
      return text.replace(/\[BRAND GUIDELINES:[\s\S]*?\]/g, '').trim();
    };

    const getIconForSection = (header: string): React.ReactNode => {
      const h = header.toUpperCase().replace(/[*:]/g, '').trim();
      if (h.includes('PHOTOGRAPHY') || h.includes('LIGHTING')) return <Camera className="w-3.5 h-3.5" />;
      if (h.includes('LAYOUT') || h.includes('COMPOSITION')) return <LayoutTemplate className="w-3.5 h-3.5" />;
      if (h.includes('TYPOGRAPHY') || h.includes('TEXT OVERLAY')) return <Type className="w-3.5 h-3.5" />;
      if (h.includes('PROMPT')) return <Wand2 className="w-3.5 h-3.5" />;
      if (h.includes('BRAND GUIDELINES') || h.includes('BRAND')) return <Palette className="w-3.5 h-3.5" />;
      if (h.includes('FORMAT') || h.includes('SPECIFICATION')) return <FileText className="w-3.5 h-3.5" />;
      if (h.includes('SCENE')) return <Eye className="w-3.5 h-3.5" />;
      if (h.includes('KEY ELEMENTS') || h.includes('CONTENT STRUCTURE') || h.includes('AUTHENTIC DATA')) return <List className="w-3.5 h-3.5" />;
      if (h.includes('MOOD') || h.includes('STYLE') || h.includes('DESIGN GUIDELINES')) return <Palette className="w-3.5 h-3.5" />;
      if (h.includes('KEYWORD')) return <Search className="w-3.5 h-3.5" />;
      if (h.includes('VISUAL')) return <Eye className="w-3.5 h-3.5" />;
      if (h.includes('MESSAGING')) return <MessageSquare className="w-3.5 h-3.5" />;
      if (h.includes('STRATEGY')) return <Target className="w-3.5 h-3.5" />;
      if (h.includes('MODULE')) return <LayoutTemplate className="w-3.5 h-3.5" />;
      if (h.includes('CONTENT PLAN') || h.includes('ANALYSIS-DRIVEN') || h.includes('ANALYSIS DRIVEN')) return <FileText className="w-3.5 h-3.5" />;
      if (h.includes('ADDRESS')) return <AlertCircle className="w-3.5 h-3.5" />;
      if (h.includes('REQUIREMENT')) return <CheckCircle className="w-3.5 h-3.5" />;
      return <Sparkles className="w-3.5 h-3.5" />;
    };

    const formatLabel = (header: string): string => {
      return header.replace(/\*\*/g, '').replace(/:$/, '').trim();
    };

    const renderBulletContent = (content: string) => {
      const lines = content.split('\n').filter(l => l.trim());
      const elements: React.ReactNode[] = [];
      let currentParagraph: string[] = [];

      const flushParagraph = () => {
        if (currentParagraph.length > 0) {
          elements.push(
            <p key={`p-${elements.length}`} className="text-on-surface/90 dark:text-white/90 text-sm leading-relaxed">
              {currentParagraph.join(' ')}
            </p>
          );
          currentParagraph = [];
        }
      };

      lines.forEach((line, idx) => {
        const trimmed = line.trim();
        const bulletMatch = trimmed.match(/^[•\-\*]\s+(.*)/);
        if (bulletMatch) {
          flushParagraph();
          elements.push(
            <div key={`b-${idx}`} className="flex items-start gap-2 ml-1">
              <span className="text-[var(--keplo-accent)] mt-1.5 text-[6px]">●</span>
              <span className="text-on-surface/90 dark:text-white/90 text-sm leading-relaxed">{bulletMatch[1]}</span>
            </div>
          );
        } else {
          const subHeaderMatch = trimmed.match(/^([A-Z][a-zA-Z\s]+):\s*(.*)$/);
          if (subHeaderMatch && trimmed.length < 100) {
            flushParagraph();
            elements.push(
              <div key={`sh-${idx}`} className="mt-1">
                <span className="text-[var(--keplo-accent)]/80 text-xs font-medium">{subHeaderMatch[1]}</span>
                {subHeaderMatch[2]?.trim() && <span className="text-on-surface/90 dark:text-white/90 text-sm ml-1.5">{subHeaderMatch[2].trim()}</span>}
              </div>
            );
          } else {
            currentParagraph.push(trimmed);
          }
        }
      });
      flushParagraph();

      return <div className="space-y-1.5 pl-5">{elements}</div>;
    };

    const hasBrandGuidelines = /\[BRAND GUIDELINES:[\s\S]*?\]/.test(direction) || /^\*?\*?BRAND GUIDELINES\*?\*?\s*:?\s*$/m.test(direction);
    const cleaned = stripBrandGuidelines(direction);

    const brandGuidelinesBadge = hasBrandGuidelines ? (
      <div className="flex items-center gap-1.5 mt-3 pt-2 border-t border-purple-400/20">
        <div className="flex items-center gap-1 px-2 py-0.5 bg-purple-500/20 border border-purple-400/30 rounded-full">
          <Palette className="w-3 h-3 text-purple-600 dark:text-purple-400" />
          <span className="text-purple-600 dark:text-purple-300 text-[10px] font-medium uppercase tracking-wider">Brand Guidelines Applied</span>
        </div>
      </div>
    ) : null;

    if (cleaned.includes('**SCENE:**')) {
      const kwSectionConfig = [
        { key: 'SCENE', label: 'Scene', icon: <Eye className="w-3.5 h-3.5" /> },
        { key: 'KEY ELEMENTS', label: 'Key Elements', icon: <List className="w-3.5 h-3.5" /> },
        { key: 'MOOD & STYLE', label: 'Mood & Style', icon: <Palette className="w-3.5 h-3.5" /> },
        { key: 'TEXT OVERLAY', label: 'Text Overlay', icon: <Type className="w-3.5 h-3.5" /> },
        { key: 'KEYWORD FOCUS', label: 'Keyword Focus', icon: <Search className="w-3.5 h-3.5" /> },
      ];

      const kwSections: { key: string; label: string; icon: React.ReactNode; content: string }[] = [];

      for (let i = 0; i < kwSectionConfig.length; i++) {
        const { key, label, icon } = kwSectionConfig[i];
        const marker = `**${key}:**`;
        const startIdx = cleaned.indexOf(marker);
        if (startIdx === -1) continue;

        const contentStart = startIdx + marker.length;
        let contentEnd = cleaned.length;
        for (let j = i + 1; j < kwSectionConfig.length; j++) {
          const nextMarker = `**${kwSectionConfig[j].key}:**`;
          const nextIdx = cleaned.indexOf(nextMarker, contentStart);
          if (nextIdx !== -1) {
            contentEnd = nextIdx;
            break;
          }
        }

        const content = cleaned.slice(contentStart, contentEnd).trim();
        if (content) {
          kwSections.push({ key, label, icon, content });
        }
      }

      if (kwSections.length > 0) {
        return (
          <div className="space-y-3">
            {kwSections.map((section) => (
              <div key={section.key}>
                <div className="flex items-center gap-1.5 mb-1">
                  <span className="text-[var(--keplo-accent)]">{section.icon}</span>
                  <span className="text-[var(--keplo-accent)] text-xs font-semibold uppercase tracking-wide">{section.label}</span>
                </div>
                {renderBulletContent(section.content)}
              </div>
            ))}
            {brandGuidelinesBadge}
          </div>
        );
      }
    }

    const boilerplateSections = new Set([
      'CONTENT PLAN SYNC', 'MODULE SPECIFICATIONS', 'DESIGN GUIDELINES', 'TARGET',
      'POSITION', 'MODULE TYPE', 'ORIGINAL STRUCTURE', 'MODULE NUMBER',
      'BRAND GUIDELINES', 'FORMAT',
    ]);
    const isBoilerplateSection = (header: string): boolean => {
      const normalized = header.replace(/\*\*/g, '').replace(/:$/, '').trim().toUpperCase();
      return boilerplateSections.has(normalized);
    };

    const lines = cleaned.split('\n');
    const headerPattern = /^([A-Z][A-Z\s\-&\/]+(?:\([^)]*\))?)\s*:\s*(.*)/;
    const mixedCaseHeaderPattern = /^([A-Z][a-zA-Z\s]+)\s*:\s*(.*)/;
    const boldHeaderPattern = /^\*\*([^*]+)\*\*\s*:\s*(.*)/;
    const standaloneHeaderPattern = /^([A-Z][A-Z\s\-&\/]+)$/;
    const knownStandaloneHeaders = new Set([
      'PHOTOGRAPHY', 'LAYOUT', 'TYPOGRAPHY', 'PROMPT', 'COMPOSITION',
      'BRAND GUIDELINES', 'FORMAT', 'LIGHTING', 'TEXT OVERLAY',
      'SCENE', 'KEY ELEMENTS', 'MOOD', 'STYLE', 'VISUAL',
      'MESSAGING', 'STRATEGY', 'REQUIREMENTS', 'ADDRESSES',
    ]);

    let hasStructuredSections = false;
    for (const line of lines) {
      const trimmed = line.trim();
      if (headerPattern.test(trimmed) || boldHeaderPattern.test(trimmed)) {
        const matchUpper = trimmed.match(headerPattern);
        if (matchUpper) {
          const candidate = matchUpper[1].trim();
          if (candidate.length >= 3 && candidate === candidate.toUpperCase()) {
            hasStructuredSections = true;
            break;
          }
        }
        if (boldHeaderPattern.test(trimmed)) {
          hasStructuredSections = true;
          break;
        }
      }
      if (mixedCaseHeaderPattern.test(trimmed)) {
        const matchMixed = trimmed.match(mixedCaseHeaderPattern);
        if (matchMixed) {
          const candidate = matchMixed[1].trim();
          const knownHeaders = ['Visual', 'Addresses', 'Requirements', 'Headline', 'Composition', 'Strategy', 'Messaging'];
          if (knownHeaders.some(kh => candidate.startsWith(kh))) {
            hasStructuredSections = true;
            break;
          }
        }
      }
      const standaloneMatch = trimmed.match(standaloneHeaderPattern);
      if (standaloneMatch && knownStandaloneHeaders.has(standaloneMatch[1].trim())) {
        hasStructuredSections = true;
        break;
      }
    }

    if (!hasStructuredSections) {
      const paragraphs = cleaned.split(/\n\s*\n/).filter(p => p.trim());
      if (paragraphs.length <= 1 && !cleaned.includes('\n')) {
        return <div><span className="text-on-surface/90 dark:text-white/90 text-sm leading-relaxed">{cleaned}</span>{brandGuidelinesBadge}</div>;
      }
      return (
        <div className="space-y-3">
          {paragraphs.map((para, idx) => {
            const trimmed = para.trim();
            const paraLines = trimmed.split('\n').filter(l => l.trim());
            const hasBullets = paraLines.some(l => /^[•\-\*]\s+/.test(l.trim()));
            if (hasBullets) {
              return (
                <div key={idx} className="space-y-1.5">
                  {paraLines.map((line, li) => {
                    const bulletMatch = line.trim().match(/^[•\-\*]\s+(.*)/);
                    if (bulletMatch) {
                      return (
                        <div key={li} className="flex items-start gap-2 ml-1">
                          <span className="text-[var(--keplo-accent)] mt-1.5 text-[6px]">●</span>
                          <span className="text-on-surface/90 dark:text-white/90 text-sm leading-relaxed">{bulletMatch[1]}</span>
                        </div>
                      );
                    }
                    return <p key={li} className="text-on-surface/90 dark:text-white/90 text-sm leading-relaxed">{line.trim()}</p>;
                  })}
                </div>
              );
            }
            return <p key={idx} className="text-on-surface/90 dark:text-white/90 text-sm leading-relaxed">{trimmed}</p>;
          })}
          {brandGuidelinesBadge}
        </div>
      );
    }

    const titleLines: string[] = [];
    const sectionEntries: { header: string; content: string[] }[] = [];
    let currentSection: { header: string; content: string[] } | null = null;
    let foundFirstSection = false;

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;

      let isHeader = false;
      let headerText = '';
      let inlineContent = '';

      const boldMatch = trimmed.match(boldHeaderPattern);
      if (boldMatch) {
        isHeader = true;
        headerText = boldMatch[1].trim();
        inlineContent = boldMatch[2]?.trim() || '';
      }

      if (!isHeader) {
        const upperMatch = trimmed.match(headerPattern);
        if (upperMatch) {
          const candidate = upperMatch[1].trim();
          if (candidate.length >= 3 && candidate === candidate.toUpperCase()) {
            isHeader = true;
            headerText = candidate;
            inlineContent = upperMatch[2]?.trim() || '';
          }
        }
      }

      if (!isHeader) {
        const mixedMatch = trimmed.match(mixedCaseHeaderPattern);
        if (mixedMatch) {
          const candidate = mixedMatch[1].trim();
          const knownHeaders = ['Visual', 'Addresses', 'Requirements', 'Headline', 'Composition', 'Strategy', 'Messaging'];
          if (knownHeaders.some(kh => candidate.startsWith(kh))) {
            isHeader = true;
            headerText = candidate;
            inlineContent = mixedMatch[2]?.trim() || '';
          }
        }
      }

      if (!isHeader) {
        const standaloneMatch = trimmed.match(standaloneHeaderPattern);
        if (standaloneMatch && knownStandaloneHeaders.has(standaloneMatch[1].trim())) {
          isHeader = true;
          headerText = standaloneMatch[1].trim();
          inlineContent = '';
        }
      }

      if (isHeader) {
        foundFirstSection = true;
        if (currentSection && !isBoilerplateSection(currentSection.header)) {
          sectionEntries.push(currentSection);
        }
        currentSection = { header: headerText, content: inlineContent ? [inlineContent] : [] };
      } else if (foundFirstSection && currentSection) {
        currentSection.content.push(trimmed);
      } else if (!foundFirstSection) {
        titleLines.push(trimmed);
      }
    }
    if (currentSection && !isBoilerplateSection(currentSection.header)) {
      sectionEntries.push(currentSection);
    }

    const filteredSections = sectionEntries.filter(s => {
      const joined = s.content.join(' ').trim();
      return joined && joined.toUpperCase() !== 'N/A';
    });

    return (
      <div className="space-y-3">
        {titleLines.length > 0 && (
          <div className="mb-3 pb-2 border-b border-surface-bright/30">
            {titleLines.map((tl, idx) => (
              <p key={`title-${idx}`} className={
                idx === 0
                  ? "text-on-surface font-semibold text-sm leading-snug"
                  : idx === 1
                    ? "text-on-surface/90 dark:text-white/90 font-medium text-sm leading-snug mt-0.5"
                    : "text-on-surface/70 dark:text-white/70 text-sm leading-snug mt-0.5"
              }>{tl}</p>
            ))}
          </div>
        )}

        {filteredSections.map((section, idx) => (
          <div key={`section-${idx}`}>
            <div className="flex items-center gap-1.5 mb-1">
              <span className="text-[var(--keplo-accent)]">{getIconForSection(section.header)}</span>
              <span className="text-[var(--keplo-accent)] text-xs font-semibold uppercase tracking-wide">{formatLabel(section.header)}</span>
            </div>
            {renderBulletContent(section.content.join('\n'))}
          </div>
        ))}
        {brandGuidelinesBadge}
      </div>
    );
  };
  const wsService = useWebSocket();

  // Update edited states when element changes
  useEffect(() => {
    try {
      setEditedDirection(element.aiImageDirection || '');
      setEditedPrompt(element.aiImagePrompt || '');
    } catch (error) {
      console.error('Error updating element states:', error);
    }
  }, [element.aiImageDirection, element.aiImagePrompt]);

  // Reusable function to refresh direction history
  const refreshHistory = async () => {
    if (isSharedView || !element.id) return;
    
    setIsLoadingHistory(true);
    try {
      const response = await apiRequest('GET', `/api/brief-elements/${element.id}/direction-history`);
      const data = await response.json();
      
      if (data.history) {
        setHistoryEntries(data.history);
        // Set current index to the latest active entry
        const activeIndex = data.history.findIndex((h: any) => h.isActive);
        setCurrentHistoryIndex(activeIndex >= 0 ? activeIndex : data.history.length - 1);
      }
    } catch (error) {
      console.error('Error fetching direction history:', error);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  // Fetch direction history on component mount
  useEffect(() => {
    refreshHistory();
  }, [element.id, isSharedView]);

  // WebSocket event listeners for real-time history updates
  useEffect(() => {
    if (!wsService || !brief?.id) return;

    const handleDirectionUpdated = (data: any) => {
      if (data.elementId === element.id && data.userId !== user?.id) {
        // Refresh history using the shared function
        refreshHistory();
        // Cancel preview mode if active
        if (isPreviewMode) {
          setIsPreviewMode(false);
          setPreviewDirection('');
        }
        // Refresh the element data
        if (fetchBriefData) fetchBriefData();
      }
    };

    const handleDirectionRestored = (data: any) => {
      if (data.elementId === element.id && data.userId !== user?.id) {
        // Removed toast notification for direction restore as requested by user
        // Refresh history using the shared function
        refreshHistory();
        // Cancel preview mode if active
        if (isPreviewMode) {
          setIsPreviewMode(false);
          setPreviewDirection('');
        }
        // Update local state
        setEditedDirection(data.newDirection);
        if (fetchBriefData) fetchBriefData();
      }
    };

    // Subscribe to WebSocket events and store unsubscribe functions
    const unsubscribeDirectionUpdated = wsService.subscribe(`brief-${brief.id}-direction-updated`, handleDirectionUpdated);
    const unsubscribeDirectionRestored = wsService.subscribe(`brief-${brief.id}-direction-restored`, handleDirectionRestored);

    // Cleanup function
    return () => {
      if (unsubscribeDirectionUpdated) unsubscribeDirectionUpdated();
      if (unsubscribeDirectionRestored) unsubscribeDirectionRestored();
    };
  }, [wsService, brief?.id, element.id, user?.id, isPreviewMode, fetchBriefData]);

  // History navigation functions
  const navigateHistory = (direction: 'prev' | 'next') => {
    if (historyEntries.length === 0) return;
    
    let newIndex = currentHistoryIndex;
    if (direction === 'prev' && currentHistoryIndex > 0) {
      newIndex = currentHistoryIndex - 1;
    } else if (direction === 'next' && currentHistoryIndex < historyEntries.length - 1) {
      newIndex = currentHistoryIndex + 1;
    }
    
    if (newIndex !== currentHistoryIndex) {
      setCurrentHistoryIndex(newIndex);
      setIsPreviewMode(true);
      setPreviewDirection(historyEntries[newIndex].direction);
    }
  };

  const applyHistoryVersion = async () => {
    if (!isPreviewMode || currentHistoryIndex < 0) return;
    
    setIsApplyingVersion(true);
    const historyEntry = historyEntries[currentHistoryIndex];
    try {
      const response = await apiRequest('PUT', `/api/brief-elements/${element.id}/restore-direction/${historyEntry.id}`);
      const data = await response.json();
      
      if (data.success) {
        setIsPreviewMode(false);
        setEditedDirection(historyEntry.direction);
        if (fetchBriefData) fetchBriefData();
        await refreshHistory();
      }
    } catch (error) {
      console.error('Error restoring direction:', error);
      errorToast({
        title: "Restore Failed",
        description: "Unable to restore this version. Please try again."
      });
    } finally {
      setIsApplyingVersion(false);
    }
  };

  const cancelPreview = () => {
    setIsPreviewMode(false);
    setPreviewDirection('');
    // Reset to current active version
    const activeIndex = historyEntries.findIndex((h: any) => h.isActive);
    setCurrentHistoryIndex(activeIndex >= 0 ? activeIndex : historyEntries.length - 1);
  };



  const handleSaveDirection = async () => {
    try {
      onTriggerCooldown?.();
      // Use the update-direction endpoint to save history
      const response = await fetch(`/api/brief-elements/${element.id}/update-direction`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ aiImageDirection: editedDirection })
      });

      if (response.ok) {
        onUpdateElement(element.id, { aiImageDirection: editedDirection });
        setIsEditingDirection(false);
        // Refresh history to show navigation controls immediately
        await refreshHistory();
      } else {
        throw new Error('Failed to save direction');
      }
    } catch (error) {
      console.error('Error in handleSaveDirection:', error);
      errorToast({
        title: "Save Failed",
        description: "Unable to save the direction changes. Please try again."
      });
    }
  };

  const handleSavePrompt = () => {
    try {
      onUpdateElement(element.id, { aiImagePrompt: editedPrompt });
      setIsEditingPrompt(false);
    } catch (error) {
      console.error('Error in handleSavePrompt:', error);
      errorToast({
        title: "Save Failed",
        description: "Unable to save the prompt changes. Please try again."
      });
    }
  };

  const handleCancelDirection = () => {
    try {
      setEditedDirection(element.aiImageDirection || '');
      setIsEditingDirection(false);
    } catch (error) {
      console.error('Error canceling direction edit:', error);
    }
  };

  const handleCancelPrompt = () => {
    try {
      setEditedPrompt(element.aiImagePrompt || '');
      setIsEditingPrompt(false);
    } catch (error) {
      console.error('Error canceling prompt edit:', error);
    }
  };

  const handleGenerateNewIdeas = () => {
    // Convert to non-async to prevent unhandled promise rejections
    (async () => {
      try {
        setIsGeneratingNewIdeas(true);
        const response = await apiRequest("POST", `/api/brief-elements/${element.id}/generate-new-ideas`);
        const result = await response.json();
        
        if (result.success && result.newDirection) {
          // Update the edited direction with the new idea
          setEditedDirection(result.newDirection);
          setIsEditingDirection(true);
          
          toast({
            title: "New Creative Direction Generated",
            description: "A fresh creative direction has been generated. Review and save if you like it!",
          });
        } else {
          throw new Error(result.message || 'Failed to generate new ideas');
        }
      } catch (error) {
        console.error('Error generating new ideas:', error);
        errorToast({
          title: "Generation Failed", 
          description: "Unable to generate new creative ideas. Please try again."
        });
      } finally {
        setIsGeneratingNewIdeas(false);
      }
    })().catch((error) => {
      console.error('Unhandled new ideas error:', error);
      setIsGeneratingNewIdeas(false);
    });
  };

  const handleProcessFeedback = () => {
    // Convert to non-async to prevent unhandled promise rejections
    (async () => {
      try {
        if (!feedbackInput.trim()) {
          errorToast({
            title: "Feedback Required",
            description: "Please provide feedback to improve this creative direction."
          });
          return;
        }

        onTriggerCooldown?.();
        setIsProcessingFeedback(true);
        
        console.log('📤 Sending feedback request for element:', {
          elementId: element.id,
          elementType: element.elementType,
          feedbackLength: feedbackInput.trim().length
        });
        
        const response = await apiRequest("POST", `/api/brief-elements/${element.id}/process-feedback`, {
          feedback: feedbackInput.trim(),
          currentDirection: element.aiImageDirection
        });
        
        const result = await response.json();
        
        console.log('📥 Feedback response received:', {
          success: result.success,
          hasImprovedDirection: !!result.improvedDirection,
          message: result.message
        });
        
        if (result.success && result.improvedDirection) {
          // Update the edited direction with the improved version
          setEditedDirection(result.improvedDirection);
          setIsEditingDirection(true);
          setIsFeedbackMode(false);
          setFeedbackInput('');
          
          toast({
            title: "Direction Improved",
            description: "Your feedback has been applied to create an improved creative direction.",
          });
        } else {
          throw new Error(result.message || 'Failed to process feedback');
        }
      } catch (error) {
        console.error('Error processing feedback:', error);
        
        // Enhanced error handling for better user feedback
        let errorMessage = "Unable to process your feedback. Please try again.";
        
        if (error instanceof Error) {
          if (error.message.includes('401') || error.message.includes('API key')) {
            errorMessage = "AI service temporarily unavailable. Please try again later.";
          } else if (error.message.includes('network') || error.message.includes('fetch')) {
            errorMessage = "Network error. Please check your connection and try again.";
          }
        }
        
        errorToast({
          title: "Processing Failed", 
          description: errorMessage
        });
      } finally {
        setIsProcessingFeedback(false);
      }
    })().catch((error) => {
      console.error('Unhandled feedback processing error:', error);
      setIsProcessingFeedback(false);
    });
  };

  const handleCancelFeedback = () => {
    setIsFeedbackMode(false);
    setFeedbackInput('');
  };

  const handleImproveDirection = async () => {
    if (isImproving) return;
    onTriggerCooldown?.();
    setIsImproving(true);

    const genType = element.elementType === 'hero' ? 'hero'
      : element.elementType === 'listing_image' ? 'listing'
      : 'aplus' as const;

    const currentImages = element.images || (element as any).generatedImages || [];
    const currentImageCount = Array.isArray(currentImages) ? currentImages.length : 0;

    persistentImageGeneration.stopGeneration(element.id, genType);
    persistentImageGeneration.startGeneration(element.id, genType, 1, currentImageCount, true);

    toast({ title: 'Improving Image', description: 'Generating an improved image with updated direction...' });

    try {
      const response = await apiRequest('POST', `/api/brief-elements/${element.id}/improve-image`, {});
      const data = await response.json();
      if (data.success) {
        if (data.newDirection) {
          setEditedDirection(data.newDirection);
          onUpdateElement(element.id, { aiImageDirection: data.newDirection });
          await refreshHistory();
        }

        queryClient.invalidateQueries({ queryKey: [`/api/brief-elements/${element.id}`] });
        queryClient.invalidateQueries({ queryKey: ['/api/design-briefs', brief?.id] });
        if (fetchBriefData) fetchBriefData();

        persistentImageGeneration.setMetadata(element.id, {
          triggerGeneration: true,
          triggerSource: 'improve',
          updatedAiDirection: data.newDirection || undefined,
          timestamp: Date.now(),
        });
      } else {
        persistentImageGeneration.stopGeneration(element.id, genType);
        throw new Error(data.message || 'Failed to improve direction');
      }
    } catch (error: any) {
      console.error('Error improving direction:', error);
      persistentImageGeneration.stopGeneration(element.id, genType);
      let errorMsg = 'Failed to improve direction';
      try {
        const parsed = JSON.parse(error.message?.replace(/^\d+:\s*/, '') || '');
        if (parsed.message) errorMsg = parsed.message;
      } catch {
        if (error.message) errorMsg = error.message;
      }
      toast({ title: 'Error', description: errorMsg, variant: 'destructive' });
    } finally {
      setIsImproving(false);
    }
  };

  // Handler for when a new direction is generated from the MoreIdeasDialog
  const handleNewDirectionGenerated = async (newDirection: string) => {
    try {
      onTriggerCooldown?.();
      const response = await fetch(`/api/brief-elements/${element.id}/update-direction`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ aiImageDirection: newDirection, source: 'more_ideas' })
      });

      if (response.ok) {
        setEditedDirection(newDirection);
        onUpdateElement(element.id, { aiImageDirection: newDirection });
        await refreshHistory();
      } else {
        throw new Error('Failed to update direction');
      }

      const webhookEndpoint = element.elementType === 'hero'
        ? '/api/hero-image/n8n-webhook'
        : element.elementType === 'listing_image'
          ? '/api/listing-image/n8n-webhook'
          : '/api/aplus-image/n8n-webhook';

      const productImageUrl = brief?.customProductImageUrl || brief?.productImageUrl || '';

      let singleIdeaBrandData: {
        fonts: unknown[];
        brandingStyle: string | null;
        colors: Record<string, string>;
        logoUrl: string | null;
        guidelineFileUrl: string | null;
        notes: string | null;
      } | null = null;
      if (brief?.id) {
        try {
          const bgRes = await fetch(`/api/briefs/${brief.id}/brand-guidelines`, { credentials: 'include' });
          if (bgRes.ok) {
            const bgJson = await bgRes.json();
            if (bgJson) {
              singleIdeaBrandData = {
                fonts: bgJson.fonts || [],
                brandingStyle: bgJson.brandingStyle || null,
                colors: bgJson.colors || {},
                logoUrl: bgJson.logoUrl || null,
                guidelineFileUrl: bgJson.guidelineFileUrl || null,
                notes: bgJson.notes || null,
              };
            }
          }
        } catch (err) {
          console.error('Error fetching brand guidelines for single idea webhook:', err);
        }
      }

      const webhookData = {
        elementId: element.id,
        elementTitle: element.title || element.elementType,
        productTitle: brief?.productTitle || '',
        asin: brief?.asin || '',
        aiImageDirection: newDirection,
        productImageUrl,
        mainImageUrl: productImageUrl,
        elementType: element.elementType,
        briefId: brief?.id,
        briefID: brief?.id,
        batchIndex: 1,
        batchSize: 1,
        expectedImageId: `img_${element.id}_${Date.now()}_0_${Math.random().toString(36).substr(2, 6)}`,
        marketplace: brief?.marketplace || 'us',
        triggerSource: 'more_ideas_single',
        customImages: brief?.customImages || [],
        brandGuidelines: singleIdeaBrandData,
        ...(pendingReferenceImageUrl ? { referenceImageUrl: pendingReferenceImageUrl } : {}),
      };

      const webhookResponse = await fetch(webhookEndpoint, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(webhookData)
      });

      if (!webhookResponse.ok) {
        console.error(`Single-idea webhook failed with status ${webhookResponse.status}`);
      } else {
        console.log(`🚀 Single-idea generation: sent webhook for direction update`);
      }

      const genType = element.elementType === 'hero' ? 'hero'
        : element.elementType === 'listing_image' ? 'listing'
        : 'aplus';
      const currentImgs = element.images || (element as any).generatedImages || [];
      const currentImgCount = Array.isArray(currentImgs) ? currentImgs.length : 0;
      persistentImageGeneration.startGeneration(element.id, genType, 1, currentImgCount, true);

    } catch (error) {
      console.error('Error updating direction from More Ideas:', error);
      errorToast({
        title: "Update Failed",
        description: "Failed to apply the new creative direction"
      });
    }
  };

  // Handler for generating images from the MoreIdeasDialog
  const handleGenerateImagesFromDialog = (batchSize: number) => {
    // Close the dialog first
    setIsMoreIdeasDialogOpen(false);
    
    // Set the trigger to start image generation
    setInternalTrigger({
      batchSize,
      timestamp: Date.now()
    });
    
    console.log(`🚀 Triggering generation of ${batchSize} images from More Ideas dialog`);
    
    // Reset the trigger after a short delay to prevent re-triggering
    setTimeout(() => {
      setInternalTrigger(undefined);
    }, 1000);
  };

  const handleGenerateMultipleIdeas = async (selectedIdeas: { title: string; prompt: string }[]) => {
    onTriggerCooldown?.();
    const webhookEndpoint = element.elementType === 'hero'
      ? '/api/hero-image/n8n-webhook'
      : element.elementType === 'listing_image'
        ? '/api/listing-image/n8n-webhook'
        : '/api/aplus-image/n8n-webhook';

    const productImageUrl = brief?.customProductImageUrl || brief?.productImageUrl || '';
    const batchTimestamp = Date.now();
    const batchId = `batch_${element.id}_${batchTimestamp}`;

    const genType = element.elementType === 'hero' ? 'hero'
      : element.elementType === 'listing_image' ? 'listing'
      : 'aplus';
    const batchCurrentImgs = element.images || (element as any).generatedImages || [];
    const batchCurrentImgCount = Array.isArray(batchCurrentImgs) ? batchCurrentImgs.length : 0;
    persistentImageGeneration.startGeneration(element.id, genType, selectedIdeas.length, batchCurrentImgCount, true);
    console.log(`🚀 Batch generation: started loading state for ${selectedIdeas.length} ideas (baseline: ${batchCurrentImgCount})`);

    let brandGuidelinesData: {
      fonts: unknown[];
      brandingStyle: string | null;
      colors: Record<string, string>;
      logoUrl: string | null;
      guidelineFileUrl: string | null;
      notes: string | null;
    } | null = null;
    if (brief?.id) {
      try {
        const bgRes = await fetch(`/api/briefs/${brief.id}/brand-guidelines`, { credentials: 'include' });
        if (bgRes.ok) {
          const bgJson = await bgRes.json();
          if (bgJson) {
            brandGuidelinesData = {
              fonts: bgJson.fonts || [],
              brandingStyle: bgJson.brandingStyle || null,
              colors: bgJson.colors || {},
              logoUrl: bgJson.logoUrl || null,
              guidelineFileUrl: bgJson.guidelineFileUrl || null,
              notes: bgJson.notes || null,
            };
          }
        }
      } catch (err) {
        console.error('Error fetching brand guidelines for webhook:', err);
      }
    }

    // Pre-flight readiness check before batch generation (fail-open: if endpoint unavailable, allow generation)
    try {
      const readyRes = await fetch(`/api/brief-elements/${element.id}/generation-ready`, { credentials: 'include' });
      if (readyRes.ok) {
        const readyData = await readyRes.json();
        if (!readyData.ready) {
          toast({ title: 'Not ready', description: readyData.message || 'Element is not ready for generation.', variant: 'destructive' });
          persistentImageGeneration.stopGeneration(element.id, genType);
          return;
        }
      }
    } catch (err) {
      console.error('Generation readiness check failed (proceeding anyway):', err);
    }

    for (let i = 0; i < selectedIdeas.length; i++) {
      const idea = selectedIdeas[i];

      try {
        const dirResponse = await fetch(`/api/brief-elements/${element.id}/update-direction`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ aiImageDirection: idea.prompt, source: 'more_ideas' })
        });
        if (!dirResponse.ok) {
          console.error(`Direction update failed for idea "${idea.title}": ${dirResponse.status}`);
          toast({ title: 'Direction update failed', description: `Could not save direction for "${idea.title}". Skipping.`, variant: 'destructive' });
          continue;
        }
      } catch (err) {
        console.error(`Error saving direction for idea "${idea.title}":`, err);
        continue;
      }

      const sanitizedDirection = sanitizeForN8N(idea.prompt);
      const uniqueImageId = `img_${element.id}_${batchTimestamp}_${i}_${Math.random().toString(36).substr(2, 6)}`;

      const webhookData = {
        elementId: element.id,
        elementTitle: element.title || element.elementType,
        productTitle: brief?.productTitle || '',
        asin: brief?.asin || '',
        aiImageDirection: sanitizedDirection,
        productImageUrl,
        mainImageUrl: productImageUrl,
        elementType: element.elementType,
        briefId: brief?.id,
        briefID: brief?.id,
        batchIndex: i + 1,
        batchSize: selectedIdeas.length,
        batchId: batchId,
        expectedImageId: uniqueImageId,
        marketplace: brief?.marketplace || 'us',
        model: selectedModel,
        text: generateWithText ? "with text" : "without text",
        triggerSource: 'more_ideas_batch',
        customImages: brief?.customImages || [],
        brandGuidelines: brandGuidelinesData,
        ...(pendingReferenceImageUrl ? { referenceImageUrl: pendingReferenceImageUrl } : {}),
      };

      await n8nWebhookQueue.add(async () => {
        const webhookResponse = await fetch(webhookEndpoint, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(webhookData)
        });

        if (!webhookResponse.ok) {
          if (webhookResponse.status === 409) {
            const errData = await webhookResponse.json().catch(() => ({}));
            toast({ title: 'Generation locked', description: errData.message || 'Another generation is in progress.', variant: 'destructive' });
            return;
          }
          throw new Error(`Webhook ${i + 1}/${selectedIdeas.length} failed with status ${webhookResponse.status} for "${idea.title}"`);
        }
        console.log(`Batch generation: sent webhook ${i + 1}/${selectedIdeas.length} for "${idea.title}"`);
        toast({ title: 'Image Sent for Generation', description: `${idea.title} (${i + 1} of ${selectedIdeas.length}) sent to AI` });
      });

      if (i < selectedIdeas.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }

    const lastIdea = selectedIdeas[selectedIdeas.length - 1];
    setEditedDirection(lastIdea.prompt);
    onUpdateElement(element.id, { aiImageDirection: lastIdea.prompt });
    await refreshHistory();

    console.log(`🚀 Batch generation: dispatched ${selectedIdeas.length} image generations from More Ideas dialog`);
  };

  return (
    <div className="keplo-card border-l-4 border-l-gray-500 h-full flex flex-col">
      <div className="p-4 sm:p-6 md:p-8">
        <div className="flex items-center justify-between mb-4 sm:mb-6">
          <div className="flex items-center gap-3">
            {dragHandleProps && (
              <button
                {...dragHandleProps}
                className="cursor-grab active:cursor-grabbing p-1 rounded hover:bg-surface-high text-on-surface-variant hover:text-on-surface transition-colors touch-manipulation"
                title="Drag to reorder"
              >
                <GripVertical className="w-5 h-5" />
              </button>
            )}
            {isEditingTitle ? (
              <input
                type="text"
                value={editedTitle}
                onChange={(e) => setEditedTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    titleSavedRef.current = true;
                    const trimmed = editedTitle.trim();
                    if (trimmed && trimmed !== getElementDisplayTitle(element, positionInGroup)) {
                      onUpdateElement(element.id, { title: trimmed });
                    }
                    setIsEditingTitle(false);
                  } else if (e.key === 'Escape') {
                    titleSavedRef.current = true;
                    setEditedTitle(getElementDisplayTitle(element, positionInGroup));
                    setIsEditingTitle(false);
                  }
                }}
                onBlur={() => {
                  if (titleSavedRef.current) {
                    titleSavedRef.current = false;
                    return;
                  }
                  const trimmed = editedTitle.trim();
                  if (trimmed && trimmed !== getElementDisplayTitle(element, positionInGroup)) {
                    onUpdateElement(element.id, { title: trimmed });
                  }
                  setIsEditingTitle(false);
                }}
                className="text-keplo-heading-md text-on-surface bg-transparent border-b border-gray-500 focus:border-blue-500 outline-none px-0 py-0 w-auto min-w-[100px]"
                autoFocus
              />
            ) : (
              <h3
                className={`text-keplo-heading-md text-on-surface ${!isSharedView && !isDemoBrief ? 'cursor-pointer hover:text-gray-300' : ''}`}
                onClick={() => {
                  if (!isSharedView && !isDemoBrief) {
                    setEditedTitle(getElementDisplayTitle(element, positionInGroup));
                    setIsEditingTitle(true);
                  }
                }}
                title={!isSharedView && !isDemoBrief ? 'Click to rename' : undefined}
              >
                {getElementDisplayTitle(element, positionInGroup)}
              </h3>
            )}
            <DesignerNotePin
              elementId={element.id}
              initialNotes={element.designerNotes ?? null}
              isSharedView={isSharedView}
            />
            {/* Comment Indicator - Only shown for brief owners */}
            {!isSharedView && brief && onOpenCommentPanel && (
              <CommentIndicator
                briefId={brief.id}
                elementId={element.id}
                onOpenPanel={onOpenCommentPanel}
              />
            )}
          </div>
        </div>
      </div>
      
      <div className="px-4 pb-4 sm:px-6 sm:pb-6 md:px-8 md:pb-8 space-y-6 md:space-y-8 flex-grow flex flex-col">
        {/* Creative Direction - Admin users can view but not edit */}
        <div className="bg-surface-high/50 dark:bg-black/30 border border-surface-bright/30 rounded-xl p-4 sm:p-6 md:p-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 gap-3">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-surface-low/10 rounded-lg flex items-center justify-center mr-3 md:mr-4 flex-shrink-0">
                <Sparkles className="w-5 h-5 text-on-surface" />
              </div>
              <h4 className="text-keplo-heading-sm text-foreground">Creative Direction</h4>
            </div>
            
            {/* History Navigation Controls */}
            {!isSharedView && !isEditingDirection && !isFeedbackMode && historyEntries.length > 0 && (
              <div className="flex items-center gap-2 flex-shrink-0">
                {/* Version Indicator */}
                <div className="flex items-center gap-1 text-sm text-on-surface-variant">
                  <Clock className="w-3 h-3" />
                  <span>
                    Version {currentHistoryIndex + 1} of {historyEntries.length}
                  </span>
                  {historyEntries[currentHistoryIndex] && (
                    <span className="text-xs ml-1">
                      ({historyEntries[currentHistoryIndex].source === 'original'
                        ? <span className="text-green-600 dark:text-green-400">Original</span>
                        : historyEntries[currentHistoryIndex].source === 'custom_kw_research' 
                        ? <span className="text-cyan-600 dark:text-cyan-400">KW Research</span> 
                        : historyEntries[currentHistoryIndex].source === 'feedback' 
                        ? 'Feedback' 
                        : historyEntries[currentHistoryIndex].source === 'edit' 
                        ? 'Manual Edit'
                        : historyEntries[currentHistoryIndex].source === 'improve'
                        ? 'Improved'
                        : historyEntries[currentHistoryIndex].source === 'saved_idea'
                        ? 'Saved Idea'
                        : historyEntries[currentHistoryIndex].source === 'more_ideas'
                        ? 'Generated Idea'
                        : (historyEntries[currentHistoryIndex].source === 'n8n_revision' || historyEntries[currentHistoryIndex].source === 'n8n')
                        ? <span className="text-orange-600 dark:text-orange-400">AI Revision</span>
                        : historyEntries[currentHistoryIndex].source === 'brand_guidelines'
                        ? <span className="text-purple-600 dark:text-purple-400">Brand Update</span>
                        : historyEntries[currentHistoryIndex].source === 'translation'
                        ? <span className="text-blue-600 dark:text-blue-400">Translation</span>
                        : new Date(historyEntries[currentHistoryIndex].createdAt).toLocaleDateString()})
                    </span>
                  )}
                </div>
                
                {/* Navigation Arrows */}
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => navigateHistory('prev')}
                    disabled={currentHistoryIndex <= 0 || isLoadingHistory}
                    className="min-h-[44px] min-w-[44px] h-11 w-11 md:h-7 md:w-7 md:min-h-0 md:min-w-0 flex items-center justify-center rounded-md text-on-surface-variant hover:text-foreground hover:bg-surface-low/10 disabled:opacity-30 disabled:cursor-not-allowed transition-colors touch-manipulation"
                    title="Previous version"
                  >
                    <ChevronLeft className="w-5 h-5 md:w-4 md:h-4" />
                  </button>
                  <button
                    onClick={() => navigateHistory('next')}
                    disabled={currentHistoryIndex >= historyEntries.length - 1 || isLoadingHistory}
                    className="min-h-[44px] min-w-[44px] h-11 w-11 md:h-7 md:w-7 md:min-h-0 md:min-w-0 flex items-center justify-center rounded-md text-on-surface-variant hover:text-foreground hover:bg-surface-low/10 disabled:opacity-30 disabled:cursor-not-allowed transition-colors touch-manipulation"
                    title="Next version"
                  >
                    <ChevronRight className="w-5 h-5 md:w-4 md:h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
          
          {/* Preview Mode Banner */}
          {isPreviewMode && (
            <div className="mb-4 p-3 bg-blue-600/20 border border-blue-500/30 rounded-lg">
              <div className="flex items-center justify-between">
                <p className="text-sm text-blue-600 dark:text-blue-300">
                  Previewing version {currentHistoryIndex + 1} from {new Date(historyEntries[currentHistoryIndex]?.createdAt).toLocaleString()}
                </p>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={applyHistoryVersion}
                    disabled={isApplyingVersion}
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    {isApplyingVersion ? (
                      <>
                        <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                        Applying...
                      </>
                    ) : (
                      <>
                        <Check className="w-3 h-3 mr-1" />
                        Apply This Version
                      </>
                    )}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={cancelPreview}
                    disabled={isApplyingVersion}
                  >
                    <X className="w-3 h-3 mr-1" />
                    Cancel
                  </Button>
                </div>
              </div>
            </div>
          )}
          
          <div className="ml-0 sm:ml-14 mb-4 sm:mb-6">
            <div className="keplo-btn-group-responsive">
            {/* Generate Ideas button */}
            {!isSharedView && ['hero', 'listing_image', 'aplus_module'].some(t => element.elementType.includes(t)) && !isEditingDirection && !isFeedbackMode && !isDemoBrief && (
              <Button
                variant="outline"
                onClick={() => setIsFeedbackPromptOpen(true)}
                className="keplo-btn-responsive bg-green-600 hover:bg-green-700 text-white border-green-600 hover:border-green-700"
                disabled={isDemoBrief}
              >
                <RefreshCw className="w-3 h-3 mr-1" />
                Generate Ideas
              </Button>
            )}
            {!isSharedView && !isEditingDirection && !isFeedbackMode && !isDemoBrief && element.aiImageDirection && (
              <div className="flex flex-col items-start gap-1">
                <Button
                  variant="outline"
                  onClick={handleImproveDirection}
                  disabled={isImproving || !hasGeneratedImages}
                  className="keplo-btn-responsive border-surface-bright/40 bg-transparent hover:bg-surface-low/10 text-on-surface font-semibold"
                  title={!hasGeneratedImages ? 'No generated images available to improve' : undefined}
                >
                  <Wand2 className="w-3 h-3 mr-1" />
                  {isImproving ? 'Improving...' : 'Improve Recent Image'}
                </Button>
                {!hasGeneratedImages && (
                  <p className="text-xs text-muted-foreground/70 ml-1 max-w-[260px]">
                    Improve works on your latest generated image. Please generate at least one image first.
                  </p>
                )}
              </div>
            )}
            {/* AI Club check REMOVED - Everyone can use these features now */}
            {!isSharedView && !isEditingDirection && !isFeedbackMode && !isDemoBrief && (
              <Button
                variant="outline"
                onClick={() => setIsFeedbackMode(true)}
                className="keplo-btn-responsive"
                disabled={isDemoBrief}
              >
                <Edit3 className="w-3 h-3 mr-1" />
                Give Feedback
              </Button>
            )}
            {!isSharedView && !isEditingDirection && !isFeedbackMode && !isDemoBrief && (
              <Button
                variant="outline"
                onClick={() => {
                  try {
                    setEditedDirection(element?.aiImageDirection || '');
                    setIsEditingDirection(true);
                  } catch (error) {
                    console.error('Error starting direction edit:', error);
                  }
                }}
                className="keplo-btn-responsive"
                disabled={isDemoBrief}
              >
                <Edit3 className="w-3 h-3 mr-1" />
                Edit
              </Button>
            )}

            </div>
          </div>
          
          {/* Feedback Mode UI */}
          {isFeedbackMode && (
            <div className="mt-4 space-y-3 p-4 bg-keplo-body border border-blue-500/30 rounded-lg">
              <h5 className="text-foreground font-medium text-sm">Provide Feedback on This Direction</h5>
              <p className="text-on-surface text-xs">Tell us what you'd like to change or improve about this creative direction.</p>
              <textarea
                value={feedbackInput}
                onChange={(e) => setFeedbackInput(e.target.value)}
                className="w-full p-3 bg-surface-base border border-keplo-border-light rounded-lg text-foreground resize-none h-24 text-sm"
                placeholder="e.g., 'Make it more modern and minimal' or 'Focus more on sustainability'"
              />
              <div className="keplo-btn-group-responsive">
                <Button
                  onClick={handleProcessFeedback}
                  disabled={isProcessingFeedback}
                  className="keplo-btn-responsive bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {isProcessingFeedback ? (
                    <>
                      <div className="w-3 h-3 mr-1 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <Check className="w-3 h-3 mr-1" />
                      Apply Feedback
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  onClick={handleCancelFeedback}
                  className="keplo-btn-responsive"
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
          
          {!isFeedbackMode && isEditingDirection ? (
            <div className="space-y-6">
              <Textarea
                value={editedDirection || ''}
                onChange={(e) => {
                  try {
                    setEditedDirection(e.target.value);
                  } catch (error) {
                    console.error('Error updating direction:', error);
                  }
                }}
                className="keplo-input text-sm min-h-[300px] bg-surface-base border-surface-bright/40 text-foreground p-4 leading-relaxed"
                placeholder="Enter creative direction..."
              />
              <div className="keplo-btn-group-responsive">
                <Button
                variant="accent"
                  onClick={handleSaveDirection}
                  className="keplo-btn-responsive"
                >
                  <Save className="w-3 h-3 mr-1" />
                  Save
                </Button>
                <Button
                  onClick={handleCancelDirection}
                  className="keplo-btn-responsive"
                >
                  <X className="w-3 h-3 mr-1" />
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="text-sm text-foreground bg-surface-high/50 dark:bg-black/30 border border-surface-bright/30 rounded p-4 whitespace-pre-wrap">
                {(() => {
                  try {
                    const directionToShow = isPreviewMode ? previewDirection : element.aiImageDirection;
                    
                    if (typeof directionToShow === 'string' && directionToShow.trim()) {
                      return renderStructuredDirection(directionToShow);
                    } else if (typeof directionToShow === 'object' && directionToShow) {
                      return JSON.stringify(directionToShow, null, 2);
                    } else {
                      if (element.elementType.includes('hero') && !isSharedView && !isDemoBrief) {
                        return (
                          <div className="text-center py-6">
                            <div className="w-16 h-16 mx-auto mb-4 bg-surface-low/10 rounded-full flex items-center justify-center">
                              <RefreshCw className="w-8 h-8 text-on-surface-variant" />
                            </div>
                            <p className="text-on-surface font-medium mb-2">No Creative Direction Yet</p>
                            <p className="text-on-surface-variant text-sm mb-4">Click "Generate Ideas" above to create your first creative direction for this hero image.</p>
                          </div>
                        );
                      }
                      return 'No creative direction available';
                    }
                  } catch (error) {
                    console.error('Error rendering creative direction:', error);
                    return 'Error displaying creative direction';
                  }
                })()}
              </div>
              {latestVersionKeywords && Array.isArray(latestVersionKeywords) && latestVersionKeywords.length > 0 && (
                <div className="mt-2">
                  <button
                    onClick={() => setIsKeywordsExpanded(!isKeywordsExpanded)}
                    className="flex items-center gap-1.5 text-xs text-on-surface-variant hover:text-on-surface transition-colors"
                  >
                    <span>📊</span>
                    <span>Based on {latestVersionKeywords.length} keywords</span>
                    {isKeywordsExpanded ? (
                      <ChevronDown className="w-3 h-3" />
                    ) : (
                      <ChevronRight className="w-3 h-3" />
                    )}
                  </button>
                  {isKeywordsExpanded && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {latestVersionKeywords.map((kw: any, idx: number) => {
                        const volume = kw.searchVolume || kw.volume || 0;
                        const relevance = kw.relevanceScore || kw.relevance || 0;
                        const formatVolume = (v: number) => {
                          if (v >= 1000) return `${(v / 1000).toFixed(1)}K/mo`;
                          return `${v}/mo`;
                        };
                        const dotColor = relevance >= 8 ? 'bg-green-400' : relevance >= 5 ? 'bg-keplo-accent' : 'bg-surface-bright';
                        return (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1 px-2 py-0.5 bg-black/40 border border-surface-bright/20 rounded text-xs text-on-surface"
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
                            {kw.keyword || kw.term} {volume > 0 && <span className="text-muted-foreground">({formatVolume(volume)})</span>}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Saved Ideas Section - visible for all element types, not shared views or demo briefs */}
        {!isSharedView && !isDemoBrief && (
          <SavedIdeasPanel elementId={element.id} />
        )}

        {/* Comments Section - Only visible in shared views */}
        {isSharedView && brief && (
          <div className="mt-6">
            <SharedBriefComments 
              briefId={brief.id} 
              elementId={element.id}
              elementTitle={element.title}
            />
          </div>
        )}

        {/* Hero Image Generation Section */}
        {!isSharedView && element.elementType === 'hero' && brief && (
          <HeroImageGeneratorV5
            element={generatorElementProp}
            brief={generatorBriefProp}
            mainImageUrl={brief.customProductImageUrl || brief.productImageUrl}
            customImages={generatorCustomImages}
            externalTrigger={effectiveTrigger}
            isDemoBrief={isDemoBrief}
            selectedModel={selectedModel}
            generateWithText={generateWithText}
            generationCooldown={generationCooldown}
          />
        )}

        {/* Enhanced Generated Images Display */}
        {element.images && Array.isArray(element.images) && element.images.length > 0 && (
          <div className="bg-gradient-to-br from-black/40 to-gray-900/40 border border-surface-bright/30 rounded-xl p-6 md:p-8 backdrop-blur-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-gradient-to-br from-gray-700/40 to-gray-800/40 rounded-xl flex items-center justify-center mr-4 border border-surface-bright/30">
                  <Sparkles className="w-6 h-6 text-on-surface" />
                </div>
                <div>
                  <h4 className="text-lg font-semibold text-foreground">Generated Images</h4>
                  <p className="text-sm text-on-surface-variant mt-1">{element.images.length} professional design{element.images.length !== 1 ? 's' : ''} created</p>
                </div>
              </div>
              <Badge variant="outline" className="bg-surface-low/5 text-on-surface border-surface-bright/40 px-3 py-1.5 text-sm font-medium">
                {element.elementType === 'hero' ? '🎯 Hero Images' : 
                 element.elementType === 'listing_image' ? '📸 Listing Images' : 
                 '✨ A+ Content Images'}
              </Badge>
            </div>
            
            {/* 2x2 responsive image grid */}
            <div className="bg-black/20 border border-surface-bright/30 rounded-lg p-3 md:p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
                {(() => {
                  const allImages = Array.isArray(element.images) ? element.images : [];
                  const imageDetails = bulkImageLoader?.getImageDetailsForElement?.(element.id) || [];
                  const displayOrder = getDisplayOrder(allImages.length);
                  return displayOrder.map((originalIndex, displayPosition) => {
                    const imageUrl = allImages[originalIndex];
                    if (!imageUrl) return null;
                    const detail = imageDetails.find(d => d.fullUrl === imageUrl);
                    const displayName = getImageDisplayName(originalIndex);
                    const fileSafeName = displayName.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_]/g, '');
                    const starredClass = getStarredBorderClass(elementAnnotations, imageUrl);
                    return (
                  <div key={originalIndex} className="group relative">
                    <div className={`relative bg-gradient-to-br from-gray-800/50 to-gray-900/50 rounded-xl overflow-hidden border border-surface-bright/50 hover:border-surface-bright/60 transition-all duration-300 hover:shadow-xl hover:shadow-black/30 transform hover:-translate-y-1 ${starredClass}`}>
                      <div className="relative p-2 md:p-3">
                        <ImageAnnotationStar elementId={element.id} imageUrl={imageUrl} annotations={elementAnnotations} onToggleStar={toggleStar} readOnly={isSharedView} />
                        <OptimizedImage
                          src={imageUrl}
                          alt={`${element.title} ${displayName}`}
                          className="w-full h-auto max-h-96 object-contain cursor-pointer transition-all duration-300 group-hover:scale-105 rounded-lg"
                          containerClassName="w-full"
                          thumbnailSrc={detail?.thumbnailUrl}
                          blurPlaceholder={detail?.blurPlaceholder}
                          onClick={() => {
                            if (onZoomImage) {
                              onZoomImage(imageUrl);
                            }
                          }}
                          lazy={displayPosition >= 2}
                          priority={displayPosition < 2 ? 'high' : 'medium'}
                        />
                        
                        <div className="absolute inset-0 bg-black/20 md:bg-black/0 md:group-hover:bg-surface-high/50 dark:bg-black/30 transition-all duration-300 flex items-end sm:items-center justify-center md:backdrop-blur-0 md:group-hover:backdrop-blur-sm rounded-xl pointer-events-none">
                          <div className="opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-300 flex gap-2 p-2 pointer-events-auto">
                            <Button
                              onClick={(e) => {
                                e.stopPropagation();
                                if (onZoomImage) {
                                  onZoomImage(imageUrl);
                                }
                              }}
                              size="sm"
                              variant="outline"
                              className="min-h-[44px] min-w-[44px] h-11 w-11 md:h-10 md:w-10 md:min-h-0 md:min-w-0 p-0 bg-black/90 text-white border-surface-bright/50 hover:bg-surface-high hover:text-on-surface hover:border-white shadow-lg backdrop-blur-sm touch-manipulation"
                              title="View full size"
                            >
                              <ZoomIn className="w-4 h-4" />
                            </Button>
                            {!isSharedView && hasEditorAccess && (
                              <Button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingImageUrl(imageUrl);
                                  setEditingElementId(element.id);
                                }}
                                size="sm"
                                variant="outline"
                                className="min-h-[44px] min-w-[44px] h-11 w-11 md:h-10 md:w-10 md:min-h-0 md:min-w-0 p-0 bg-black/90 text-white border-surface-bright/50 hover:bg-surface-high hover:text-on-surface hover:border-white shadow-lg backdrop-blur-sm touch-manipulation"
                                title="Edit image"
                              >
                                <Pencil className="w-4 h-4" />
                              </Button>
                            )}
                            <Button
                              onClick={(e) => {
                                e.stopPropagation();
                                const link = document.createElement('a');
                                link.href = imageUrl;
                                link.download = `${getElementFileSafeTitle(element, positionInGroup)}_${fileSafeName}.png`;
                                document.body.appendChild(link);
                                link.click();
                                document.body.removeChild(link);
                              }}
                              size="sm"
                              variant="outline"
                              className="min-h-[44px] min-w-[44px] h-11 w-11 md:h-10 md:w-10 md:min-h-0 md:min-w-0 p-0 bg-black/90 text-white border-surface-bright/50 hover:bg-surface-high hover:text-on-surface hover:border-white shadow-lg backdrop-blur-sm touch-manipulation"
                              title="Download image"
                            >
                              <Download className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="mt-2 px-1">
                      <div className="flex items-center justify-center gap-1">
                        {!isSharedView && hasEditorAccess && (
                          <div className="flex flex-col mr-1">
                            <button
                              onClick={() => moveImage(displayPosition, 'up')}
                              disabled={displayPosition === 0}
                              className="p-0.5 text-on-surface-variant hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                              title="Move up"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() => moveImage(displayPosition, 'down')}
                              disabled={displayPosition === displayOrder.length - 1}
                              className="p-0.5 text-on-surface-variant hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                              title="Move down"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                        {editingImageName === originalIndex ? (
                          <input
                            type="text"
                            value={editingNameValue}
                            onChange={(e) => setEditingNameValue(e.target.value)}
                            onBlur={finishRenamingImage}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') finishRenamingImage();
                              if (e.key === 'Escape') { setEditingImageName(null); setEditingNameValue(''); }
                            }}
                            autoFocus
                            className="text-sm font-medium text-on-surface bg-transparent border-b border-white/50 outline-none text-center w-full max-w-[150px]"
                          />
                        ) : (
                          <p
                            className={`text-sm font-medium text-on-surface truncate ${!isSharedView && hasEditorAccess ? 'cursor-pointer hover:underline' : ''}`}
                            onClick={() => { if (!isSharedView && hasEditorAccess) startRenamingImage(originalIndex); }}
                            title={!isSharedView && hasEditorAccess ? 'Click to rename' : undefined}
                          >
                            {displayName}
                          </p>
                        )}
                        {element.editedImages && element.editedImages[imageUrl] && (
                          <Badge variant="outline" className="text-xs bg-green-500/10 text-green-400 border-green-500/30 px-1.5 py-0.5">
                            <Pencil className="w-3 h-3 mr-0.5" />
                            Edited
                          </Badge>
                        )}
                      </div>
                    </div>
                    <ImageAnnotationNote elementId={element.id} imageUrl={imageUrl} annotations={elementAnnotations} onSaveComment={saveComment} readOnly={isSharedView} />
                  </div>
                    );
                  });
                })()}
              </div>
              

            </div>
          </div>
        )}

        {/* Listing Image Generation Section */}
        {!isSharedView && element.elementType === 'listing_image' && brief && (
          <ListingImageGeneratorV5
            element={generatorElementProp}
            brief={generatorBriefProp}
            mainImageUrl={brief.customProductImageUrl || brief.productImageUrl}
            customImages={generatorCustomImages}
            externalTrigger={effectiveTrigger}
            isDemoBrief={isDemoBrief}
            selectedModel={selectedModel}
            generateWithText={generateWithText}
            onUpdateElement={onUpdateElement}
            generationCooldown={generationCooldown}
          />
        )}

        {/* A+ Content Image Generation Section */}
        {!isSharedView && element.elementType === 'aplus_module' && brief && (
          <AplusImageGeneratorV5
            element={generatorElementProp}
            brief={generatorBriefProp}
            mainImageUrl={brief.customProductImageUrl || brief.productImageUrl}
            customImages={generatorCustomImages}
            externalTrigger={effectiveTrigger}
            isDemoBrief={isDemoBrief}
            selectedModel={selectedModel}
            generateWithText={generateWithText}
            generationCooldown={generationCooldown}
          />
        )}

        {/* Admin Read-Only Image Display - Only for elements without interactive generators */}
        {!isSharedView && user?.isAdmin && !['hero', 'listing_image', 'aplus_module'].includes(element.elementType) && (
          <AdminImageDisplay element={element} onZoomImage={onZoomImage} bulkImageLoader={bulkImageLoader} />
        )}

      </div>
      
      {/* Feedback Prompt Dialog - shown before Generate Ideas */}
      {!isSharedView && ['hero', 'listing_image', 'aplus_module'].some(t => element.elementType.includes(t)) && (
        <FeedbackPromptDialog
          isOpen={isFeedbackPromptOpen}
          onClose={() => setIsFeedbackPromptOpen(false)}
          elementId={element.id}
          briefId={element.briefId}
          elementType={element.elementType}
          generatedImages={elementImagesQuery.data?.images}
          onProceed={(feedback: string, referenceImageUrl?: string) => {
            setIsFeedbackPromptOpen(false);
            setPendingFeedback(feedback);
            setPendingReferenceImageUrl(referenceImageUrl || '');
            setIsMoreIdeasDialogOpen(true);
          }}
        />
      )}

      {/* More Ideas Dialog for Hero Images, Listing Images & A+ Modules */}
      {!isSharedView && ['hero', 'listing_image', 'aplus_module'].some(t => element.elementType.includes(t)) && (
        <MoreIdeasDialog
          isOpen={isMoreIdeasDialogOpen}
          onClose={() => {
            setIsMoreIdeasDialogOpen(false);
            setPendingFeedback('');
            setPendingReferenceImageUrl('');
          }}
          elementId={element.id}
          briefId={element.briefId}
          elementType={element.elementType}
          onNewDirectionGenerated={handleNewDirectionGenerated}
          onGenerateImages={handleGenerateImagesFromDialog}
          onGenerateMultipleIdeas={handleGenerateMultipleIdeas}
          selectedModel={selectedModel}
          currentDirection={element.aiImageDirection || ''}
          initialFeedback={pendingFeedback}
          initialReferenceImageUrl={pendingReferenceImageUrl || undefined}
          generationCooldown={generationCooldown}
        />
      )}
    </div>
  );
}

// Custom hook for checking image editor access
function useImageEditorAccess() {
  const { data, isLoading } = useQuery({
    queryKey: ['/api/images/editor/access'],
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    gcTime: 10 * 60 * 1000, // Keep in cache for 10 minutes (gcTime in React Query v5)
  });

  return {
    hasAccess: (data as any)?.hasAccess || false,
    isLoading,
    accessData: data
  };
}

function SortableElementCard({ element, sortableId, children }: { element: ExtendedBriefElement; sortableId: string; children: (dragHandleProps: React.HTMLAttributes<HTMLButtonElement>) => React.ReactNode }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: sortableId });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    position: 'relative' as const,
    zIndex: isDragging ? 50 : 'auto',
  };

  return (
    <div ref={setNodeRef} style={style} className="h-full">
      {children({ ...attributes, ...listeners } as React.HTMLAttributes<HTMLButtonElement>)}
    </div>
  );
}

export function DesignBriefDashboard({ briefId, isSharedView = false, autoGenerate = false }: DesignBriefDashboardProps) {
  const [location, setLocation] = useLocation();
  const [brief, setBrief] = useState<ExtendedDesignBrief | null>(null);
  const [elements, setElements] = useState<ExtendedBriefElement[]>([]);
  const [sharedImageAnnotations, setSharedImageAnnotations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [generateWithText, setGenerateWithText] = useState(true); // New state for text preference
  const [commentPanelOpen, setCommentPanelOpen] = useState(false);
  const [selectedCommentElementId, setSelectedCommentElementId] = useState<number | undefined>();
  const queryClient = useQueryClient();
  const { subscribe } = useWebSocket();
  const { addToQueue, forceProcess } = useWebSocketQueue(500); // 500ms delay for batching updates
  
  // Image editor state
  const [editingImageUrl, setEditingImageUrl] = useState<string | null>(null);
  const [editingElementId, setEditingElementId] = useState<number | null>(null);
  const { hasAccess: hasEditorAccess, isLoading: isEditorAccessLoading } = useImageEditorAccess();
  
  // Convert briefId to number for consistent usage
  const numericBriefId = typeof briefId === 'string' ? parseInt(briefId, 10) : briefId;
  
  // Handler to open comment panel
  const handleOpenCommentPanel = (elementId?: number) => {
    setSelectedCommentElementId(elementId);
    setCommentPanelOpen(true);
  };

  const fetchBriefData = useCallback(async (forceRefresh = false) => {
    try {
      const endpoint = isSharedView 
        ? `/api/shared-brief/${briefId}` 
        : `/api/design-briefs/${numericBriefId}`;
      
      const fetchUrl = forceRefresh 
        ? `${endpoint}?_refresh=${Date.now()}` 
        : endpoint;
      
      const response = await fetch(fetchUrl, {
        credentials: 'include',
        headers: forceRefresh ? { 'Cache-Control': 'no-cache' } : {}
      });

      if (!response.ok) {
        throw new Error('Failed to fetch brief data');
      }

      const data = await response.json();
      console.log('📊 BRIEF DATA DEBUG:', { 
        briefId: data.brief?.id, 
        analysisId: data.brief?.analysisId,
        hasAnalysisId: !!data.brief?.analysisId,
        elementsCount: data.elements?.length || 0,
        briefData: data.brief,
        elementsData: data.elements,
        forceRefresh
      });
      console.log('🔍 ADMIN ACCESS DEBUG - Elements received:', data.elements);
      console.log('🔍 ADMIN ACCESS DEBUG - Brief received:', data.brief);
      setBrief(data.brief);
      setElements(data.elements || []);
      setAnalysisSummary(data.analysisSummary ?? null);
      if (data.imageAnnotations) {
        setSharedImageAnnotations(data.imageAnnotations);
      }
    } catch (error) {
      console.error('Error fetching brief:', error);
      errorToast({
        title: "Error",
        description: "Failed to load design brief"
      });
    } finally {
      setLoading(false);
    }
  }, [isSharedView, briefId, numericBriefId]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = useCallback(async (event: DragEndEvent, groupType: 'listing_image' | 'aplus_module') => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const group = elements
      .filter(el => el.elementType === groupType)
      .sort((a, b) => a.elementIndex - b.elementIndex);

    const oldIndex = group.findIndex(el => `sortable-${el.id}` === active.id);
    const newIndex = group.findIndex(el => `sortable-${el.id}` === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = arrayMove(group, oldIndex, newIndex);

    const baseIndex = groupType === 'listing_image' ? 1 : 7;
    const reorders = reordered.map((el, i) => ({ id: el.id, elementIndex: baseIndex + i }));

    setElements(prev => {
      const others = prev.filter(el => el.elementType !== groupType);
      const updated = reordered.map((el, i) => ({ ...el, elementIndex: baseIndex + i }));
      return [...others, ...updated];
    });

    try {
      await apiRequest('PATCH', '/api/brief-elements/reorder', { reorders });
    } catch (error) {
      console.error('Failed to persist reorder:', error);
      fetchBriefData();
    }
  }, [elements, setElements]);

  // Initialize bulk image loader for performance optimization
  const bulkImageLoader = useBulkImageLoader({
    briefId: numericBriefId,
    enabled: numericBriefId > 0 && !isSharedView,
    staleTime: 30000, // Cache for 30 seconds
  });
  
  // Preload all images for the brief with progressive loading
  const allImageUrls = useMemo(() => {
    return bulkImageLoader.getAllImages();
  }, [bulkImageLoader.imageCache]);
  
  const { preloadedImages, isAllLoaded, loadedCount, loadingCount } = useImagePreloader(allImageUrls, {
    priority: 'medium',
    lazy: true,
    batchSize: 6 // Load 6 images concurrently
  });

  // Remove all generate image state management
  const [isSummaryOpen, setIsSummaryOpen] = useState(false);
  const [analysisSummary, setAnalysisSummary] = useState<SummaryData | null>(null);
  const [insightsExpanded, setInsightsExpanded] = useState(false);

  const insightsPreviewTokens = useMemo(() => {
    if (!analysisSummary) return [];
    const hasNonEmptyContent = (obj: Record<string, unknown> | undefined) =>
      obj && Object.values(obj).some((v) => Array.isArray(v) ? v.length > 0 : !!v);
    return [
      hasNonEmptyContent(analysisSummary.why_people_buy as Record<string, unknown> | undefined) ? 'Why people buy' : null,
      hasNonEmptyContent(analysisSummary.how_they_use as Record<string, unknown> | undefined) ? 'How they use' : null,
      analysisSummary.content_priorities?.length ? `${analysisSummary.content_priorities.length} priorities` : null,
      analysisSummary.how_to_wow?.length ? `${analysisSummary.how_to_wow.length} wow strategies` : null,
    ].filter(Boolean) as string[];
  }, [analysisSummary]);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);
  
  // Track selected custom image for AI generation

  
  // Generation cooldown - prevents race conditions when direction/ideas are being updated
  const [generationCooldown, setGenerationCooldown] = useState(false);
  const cooldownTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const triggerGenerationCooldown = useCallback(() => {
    setGenerationCooldown(true);
    if (cooldownTimerRef.current) {
      clearTimeout(cooldownTimerRef.current);
    }
    cooldownTimerRef.current = setTimeout(() => {
      setGenerationCooldown(false);
      cooldownTimerRef.current = null;
    }, 2000);
  }, []);

  // Generate All functionality state
  const [isGeneratingAll, setIsGeneratingAll] = useState(false);
  const [generateAllProgress, setGenerateAllProgress] = useState<{
    total: number;
    completed: number;
    current: string;
  }>({ total: 0, completed: 0, current: '' });
  
  // Trigger state for external generation (passed to all ElementFeedbackCard components)
  const [generateAllTrigger, setGenerateAllTrigger] = useState<{ batchSize: number; timestamp: number } | undefined>(undefined);
  
  // Model selection state
  const [selectedModel, setSelectedModel] = useState<'gpt-image' | 'nano-banana'>('nano-banana');
  
  // Full Content generation state
  const [isGeneratingFullContent, setIsGeneratingFullContent] = useState(false);
  const [fullContentProgress, setFullContentProgress] = useState<{
    totalElements: number;
    completedCount: number;
    currentMessage: string;
    trackingId: string | null;
  }>({ totalElements: 0, completedCount: 0, currentMessage: '', trackingId: null });
  
  // Revision loading stage state
  const [showRevisionLoadingStage, setShowRevisionLoadingStage] = useState(false);
  
  // Brand guidelines modal state
  const [showBrandGuidelines, setShowBrandGuidelines] = useState(false);
  
  // Translate brief modal state
  const [showTranslateModal, setShowTranslateModal] = useState(false);
  
  // Custom KW Research modal state
  const [showCustomKwResearch, setShowCustomKwResearch] = useState(false);
  
  // Track if auto-generate has been triggered (prevent re-triggering)
  const autoGenerateTriggered = useRef(false);
  
  // Settings popup state (scroll-triggered, one-time per brief)
  const [showSettingsPopup, setShowSettingsPopup] = useState(false);
  const settingsBarRef = useRef<HTMLDivElement>(null);
  const settingsPopupShownRef = useRef(false);
  
  // Revision loading stage handlers
  const handleRevisionLoadingStageChange = (isVisible: boolean) => {
    setShowRevisionLoadingStage(isVisible);
  };

  const handleRevisionLoadingComplete = () => {
    setShowRevisionLoadingStage(false);
    toast({
      title: "Revision Processing Complete! 🎉",
      description: "Your content revision has been processed and applied to the design brief.",
    });
    // Refresh the brief data to show updated content
    fetchBriefData();
  };

  const handleRevisionLoadingError = (error: string) => {
    setShowRevisionLoadingStage(false);
    errorToast({
      title: "Revision Processing Failed",
      description: error || "There was an error processing your revision. Please try again."
    });
  };
  
  // Image loading status display
  const getImageLoadingStatus = () => {
    if (bulkImageLoader.isLoading) {
      return `Loading images... (${loadedCount}/${allImageUrls.length})`;
    }
    if (isAllLoaded) {
      return `${allImageUrls.length} images loaded`;
    }
    return `${loadedCount}/${allImageUrls.length} images loaded`;
  };

  // Fetch user data for AI Club status
  const { data: user } = useQuery<any>({
    queryKey: ['/api/auth/user'],
    retry: false
  });

  console.log('Design Brief Dashboard user data:', user);

  useEffect(() => {
    fetchBriefData();
    // Reset auto-generate trigger when brief changes (allows new brief to trigger)
    autoGenerateTriggered.current = false;
  }, [numericBriefId]);

  // Auto-generate images when brief is first created (autoGenerate=true from URL)
  // Only triggers for AI Club members or admins
  useEffect(() => {
    let timeoutId: NodeJS.Timeout | null = null;
    
    console.log('🔍 Auto-generate effect check:', {
      autoGenerate,
      hasBrief: !!brief,
      isSharedView,
      loading,
      alreadyTriggered: autoGenerateTriggered.current,
      isAiClubMember: user?.isAiClubMember,
      isAdmin: user?.isAdmin
    });
    
    // Only trigger once when: autoGenerate is true, brief is loaded, not shared view, not already triggered,
    // AND user is AI Club member or admin
    const canAutoGenerate = user?.isAiClubMember || user?.isAdmin;
    
    if (autoGenerate && brief && !isSharedView && !loading && !autoGenerateTriggered.current && canAutoGenerate) {
      autoGenerateTriggered.current = true;
      
      // Clean up URL by removing the autoGenerate parameter (SSR safe)
      if (typeof window !== 'undefined') {
        const cleanUrl = location.split('?')[0];
        window.history.replaceState({}, '', cleanUrl);
      }
      
      // Small delay to ensure all elements are rendered before triggering
      timeoutId = setTimeout(() => {
        console.log('🚀 Auto-triggering Generate All for new brief');
        // Set the trigger state to start bulk generation (batch size 3 for first run)
        setGenerateAllTrigger({ batchSize: 3, timestamp: Date.now() });
        setIsGeneratingAll(true);
        
        toast({
          title: "Generating Images",
          description: "Your first batch of images is being generated automatically."
        });
      }, 1000);
    }
    
    // Cleanup: always clear timeout on unmount or dependency change
    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [autoGenerate, brief, isSharedView, loading, location, user]);

  // WebSocket real-time updates for both image generation and revision completion
  useEffect(() => {
    if (isSharedView) return; // No WebSocket updates for shared views
    
    const unsubscribe = subscribe(`brief-${numericBriefId}`, (message) => {
      // Handle image generation updates using queue to batch multiple updates
      if (message.type === 'image_generation_update' && message.briefId === numericBriefId) {
        // Add update to queue - will be processed after delay to batch multiple updates
        addToQueue(`image-${message.elementId}`, message, (updates) => {
          // Process all pending updates together
          const updateArray = Array.from(updates.values());
          
          // Show single toast for multiple updates
          const completedCount = updateArray.filter(u => u.status === 'completed').length;
          const failedCount = updateArray.filter(u => u.status === 'failed').length;
          
          // Removed toast notification for image generation as requested by user
          
          if (failedCount > 0) {
            errorToast({
              title: failedCount > 1 ? `${failedCount} Generation Failures` : "Image Generation Failed",
              description: failedCount > 1
                ? `Failed to generate ${failedCount} images. Please try again.`
                : "There was an issue generating the image. Please try again."
            });
          }
          
          // Invalidate queries once for all updates - including bulk image loader
          queryClient.invalidateQueries({ queryKey: [`/api/design-briefs/${numericBriefId}`] });
          queryClient.invalidateQueries({ queryKey: [`/api/design-briefs/${numericBriefId}/all-images`] });
          
          // Force bulk image loader to refetch immediately
          console.log('🔄 Forcing bulk image refetch after WebSocket image update');
          bulkImageLoader.refetch();
          fetchBriefData();
        });
      }
      
      // Handle creative direction updates from N8N
      if (message.type === 'creative_direction_update' && message.briefId === numericBriefId) {
        console.log('✨ Creative direction update detected via WebSocket:', message);
        
        // Apply optimistic update to the elements immediately
        setElements(prevElements => 
          prevElements.map(element => {
            if (element.id === message.elementId) {
              console.log(`📝 Updating element ${element.id} creative direction in UI`);
              return {
                ...element,
                aiImageDirection: message.newDirection || element.aiImageDirection,
                aiImagePrompt: message.newDirection || element.aiImagePrompt
              };
            }
            return element;
          })
        );
        
        // Also update the query cache for consistency
        queryClient.setQueryData([`/api/design-briefs/${numericBriefId}`], (oldData: any) => {
          if (!oldData || !Array.isArray(oldData.elements)) return oldData;
          
          const updatedData = { ...oldData };
          updatedData.elements = oldData.elements.map((element: any) => {
            if (element.id === message.elementId) {
              return {
                ...element,
                aiImageDirection: message.newDirection || element.aiImageDirection,
                aiImagePrompt: message.newDirection || element.aiImagePrompt
              };
            }
            return element;
          });
          
          return updatedData;
        });
        
        // Refresh data from server to ensure consistency
        fetchBriefData(true);
        
        // Show toast notification
        toast({
          title: "Creative Direction Updated! ✨",
          description: "The creative direction has been updated successfully.",
        });
      }
      
      // Handle revision completion updates using queue
      if (message.type === 'revision_update' && message.briefId === numericBriefId) {
        console.log('📝 Revision update received in dashboard:', message);
        
        if (message.status === 'completed') {
          // Add to queue to batch with other updates
          addToQueue(`revision-${message.revisionId || Date.now()}`, message, (updates) => {
            
            // Apply optimistic update if we have element updates
            if (message.updatedElements && Array.isArray(message.updatedElements)) {
              console.log('🚀 Applying optimistic updates for elements:', message.updatedElements);
              
              // Update the query cache with new data immediately
              queryClient.setQueryData([`/api/design-briefs/${numericBriefId}`], (oldData: any) => {
                if (!oldData || !Array.isArray(oldData.elements)) return oldData;
                
                // Create a new object with updated elements
                const updatedData = { ...oldData };
                updatedData.elements = oldData.elements.map((element: any) => {
                  // Find if this element was updated
                  const update = message.updatedElements.find((u: any) => u.id === element.id);
                  if (update && update.newDirection) {
                    // Apply the update immediately
                    return {
                      ...element,
                      aiImageDirection: update.newDirection,
                      aiImagePrompt: update.newDirection
                    };
                  }
                  return element;
                });
                
                console.log('✅ Optimistic update applied to cache');
                return updatedData;
              });
            }
            
            // Force invalidate all brief-related queries and refresh
            queryClient.invalidateQueries({ queryKey: [`/api/design-briefs/${numericBriefId}`] });
            queryClient.invalidateQueries({ queryKey: ['/api/design-briefs'] });
            
            // Force immediate refresh with cache busting
            fetchBriefData(true);
            
            const updateArray = Array.from(updates.values());
            const count = updateArray.length;
            toast({
              title: count > 1 ? `${count} Revisions Complete! 🎉` : "Revision Complete! 🎉",
              description: count > 1 
                ? `Successfully processed ${count} revisions`
                : message.message || `Content revision has been processed and applied to your design brief.`,
            });
          });
        } else if (message.status === 'failed') {
          errorToast({
            title: "Revision Processing Failed",
            description: message.message || "There was an error processing your revision. Please try again."
          });
        }
      }
    });

    return unsubscribe;
  }, [subscribe, numericBriefId, isSharedView, queryClient, addToQueue]);


  // WebSocket listener for revision loading stage updates
  useEffect(() => {
    if (isSharedView) return; // No WebSocket updates for shared views
    
    const unsubscribe = subscribe(`revision-${numericBriefId}`, (message) => {
      if (message.type === 'revision_update' && message.briefId === numericBriefId) {
        console.log('📨 Received revision update:', message);
        
        if (message.status === 'completed') {
          handleRevisionLoadingComplete();
          
          // Apply optimistic update if we have element updates
          if (message.updatedElements && Array.isArray(message.updatedElements)) {
            console.log('🚀 Applying optimistic updates from revision listener:', message.updatedElements);
            
            // Update the query cache with new data immediately
            queryClient.setQueryData([`/api/design-briefs/${numericBriefId}`], (oldData: any) => {
              if (!oldData || !Array.isArray(oldData.elements)) return oldData;
              
              // Create a new object with updated elements
              const updatedData = { ...oldData };
              updatedData.elements = oldData.elements.map((element: any) => {
                // Find if this element was updated
                const update = message.updatedElements.find((u: any) => u.id === element.id);
                if (update && update.newDirection) {
                  // Apply the update immediately
                  return {
                    ...element,
                    aiImageDirection: update.newDirection,
                    aiImagePrompt: update.newDirection
                  };
                }
                return element;
              });
              
              console.log('✅ Optimistic update applied from revision listener');
              return updatedData;
            });
          }
          
          // Invalidate React Query cache and force refresh
          queryClient.invalidateQueries({ queryKey: [`/api/design-briefs/${numericBriefId}`] });
          queryClient.invalidateQueries({ queryKey: ['/api/design-briefs'] });
          
          // Single refresh after optimistic update
          fetchBriefData(true);
        } else if (message.status === 'failed') {
          handleRevisionLoadingError(message.error || 'Processing failed');
        }
      }
    });

    return unsubscribe;
  }, [subscribe, numericBriefId, isSharedView, queryClient]);

  // WebSocket listener for full content generation progress
  useEffect(() => {
    if (!numericBriefId || isSharedView) return;
    
    const unsubscribe = subscribe(`full-content-${numericBriefId}`, (message) => {
      if (message.briefId !== numericBriefId) return;
      
      if (message.type === 'full_content_progress') {
        setFullContentProgress(prev => ({
          ...prev,
          totalElements: message.totalElements,
          completedCount: message.completedCount,
          currentMessage: message.message || '',
        }));
      } else if (message.type === 'full_content_element_done') {
        setFullContentProgress(prev => ({
          ...prev,
          completedCount: message.completedCount,
          currentMessage: `Completed ${message.elementLabel}`,
        }));
        fetchBriefData();
      } else if (message.type === 'full_content_element_error') {
        setFullContentProgress(prev => ({
          ...prev,
          currentMessage: `Failed: ${message.elementLabel}`,
        }));
      } else if (message.type === 'full_content_complete') {
        setIsGeneratingFullContent(false);
        setFullContentProgress({ totalElements: 0, completedCount: 0, currentMessage: '', trackingId: null });
        if (fullContentTimeoutRef.current) {
          clearTimeout(fullContentTimeoutRef.current);
          fullContentTimeoutRef.current = null;
        }
        fetchBriefData();
        queryClient.invalidateQueries({ queryKey: [`/api/design-briefs/${numericBriefId}`] });
        queryClient.invalidateQueries({ queryKey: [`/api/design-briefs/${numericBriefId}/all-images`] });
        bulkImageLoader.refetch();
        toast({
          title: "Full Content Generated",
          description: message.message || 'All elements have been generated!',
        });
      }
    });
    
    return unsubscribe;
  }, [subscribe, numericBriefId, isSharedView, queryClient, fetchBriefData, bulkImageLoader]);

  // IntersectionObserver for settings bar scroll-triggered popup
  useEffect(() => {
    if (isSharedView || !numericBriefId) return;
    
    const dismissedKey = `settings-popup-dismissed-${numericBriefId}`;
    try {
      if (typeof window !== 'undefined' && localStorage.getItem(dismissedKey)) return;
    } catch (e) {}
    if (settingsPopupShownRef.current) return;

    const observerCleanupRef = { current: null as (() => void) | null };

    const timeoutId = setTimeout(() => {
      if (!settingsBarRef.current) return;

      const observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          let alreadyDismissed = false;
          try {
            if (typeof window !== 'undefined') alreadyDismissed = !!localStorage.getItem(dismissedKey);
          } catch (e) {}
          if (!entry.isIntersecting && !settingsPopupShownRef.current && !alreadyDismissed) {
            settingsPopupShownRef.current = true;
            setShowSettingsPopup(true);
          }
        },
        { threshold: 0 }
      );

      observer.observe(settingsBarRef.current!);

      observerCleanupRef.current = () => observer.disconnect();
    }, 500);

    return () => {
      clearTimeout(timeoutId);
      if (observerCleanupRef.current) observerCleanupRef.current();
    };
  }, [isSharedView, numericBriefId, elements]);









  const generateImage = (elementId: number) => {
    console.log(`Generate image button clicked for element ${elementId}`);
    // Removed all logic - ready for new instructions
  };

  const getElementsByType = (type: string) => {
    if (!Array.isArray(elements)) return [];
    return elements.filter(el => el.elementType === type).sort((a, b) => a.elementIndex - b.elementIndex);
  };

  const updateElement = useCallback(async (elementId: number, updates: Partial<BriefElement>) => {
    try {
      console.log(`🔄 SAVE DEBUG: Attempting to update element ${elementId}`, {
        updates,
        user: user ? {
          id: user.id,
          email: user.email,
          isAiClubMember: user.isAiClubMember
        } : 'No user data'
      });

      const response = await fetch(`/api/brief-elements/${elementId}`, {
        method: 'PUT',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(updates)
      });

      console.log(`📡 SAVE DEBUG: Response status ${response.status} for element ${elementId}`);

      if (response.ok) {
        const responseData = await response.json();
        console.log(`✅ SAVE DEBUG: Successfully updated element ${elementId}`, responseData);
        
        setElements(prev => prev.map(el => 
          el.id === elementId ? { ...el, ...updates } : el
        ));
        
        toast({
          title: "Updated",
          description: "Element updated successfully"
        });
      } else {
        const errorData = await response.text();
        console.error(`❌ SAVE DEBUG: Update failed for element ${elementId}:`, {
          status: response.status,
          statusText: response.statusText,
          error: errorData
        });
        
        let errorMessage = "Failed to update element";
        try {
          const parsedError = JSON.parse(errorData);
          errorMessage = parsedError.message || errorMessage;
        } catch {
          errorMessage = errorData || errorMessage;
        }
        
        throw new Error(`${response.status}: ${errorMessage}`);
      }
    } catch (error) {
      console.error(`🚨 SAVE DEBUG: Exception during element update:`, error);
      
      errorToast({
        title: "Save Failed",
        description: error instanceof Error ? error.message : "Failed to update element"
      });
    }
  }, [user]);

  const copyBriefId = () => {
    navigator.clipboard.writeText(`Brief #${briefId}`);
    toast({
      title: "Copied",
      description: "Brief ID copied to clipboard"
    });
  };

  const getAmazonUrl = (asin: string, marketplace: string) => {
    const marketplaceUrls: Record<string, string> = {
      'us': 'amazon.com',
      'uk': 'amazon.co.uk',
      'de': 'amazon.de',
      'fr': 'amazon.fr',
      'es': 'amazon.es',
      'it': 'amazon.it',
      'ca': 'amazon.ca',
      'au': 'amazon.com.au',
      'australia': 'amazon.com.au',
      'jp': 'amazon.co.jp',
      'in': 'amazon.in',
      'mx': 'amazon.com.mx'
    };
    
    const domain = marketplaceUrls[marketplace.toLowerCase()] || 'amazon.com';
    return `https://www.${domain}/dp/${asin}`;
  };

  const openAmazonProduct = () => {
    if (brief?.asin && brief?.marketplace) {
      const url = getAmazonUrl(brief.asin, brief.marketplace);
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const handleGenerateAll = async () => {
    if (!brief || isGeneratingAll || generationCooldown) return;

    // Check AI Club membership - redirect non-members to Stan Store
    if (!user?.isAiClubMember && !user?.isAdmin) {
      window.open('https://stan.store/keplo/p/amazon-ai-club', '_blank');
      toast({
        title: "Conversion Club Exclusive",
        description: "Bulk image generation is available for Conversion Club members. Join now to unlock this feature!",
      });
      return;
    }

    const heroElements = getElementsByType('hero');
    const listingElements = getElementsByType('listing_image');
    const aplusElements = getElementsByType('aplus_module');
    
    const allElements = [...heroElements, ...listingElements, ...aplusElements];
    const totalElements = allElements.length;
    const imagesPerElement = 3;
    const totalImages = totalElements * imagesPerElement;

    if (totalElements === 0) {
      errorToast({
        title: "No Elements",
        description: "No image elements found to generate."
      });
      return;
    }

    setIsGeneratingAll(true);
    setGenerateAllProgress({
      total: totalImages,
      completed: 0,
      current: 'Starting bulk generation...'
    });

    toast({
      title: "Bulk Generation Started",
      description: `Generating ${totalImages} images (3 per element) across ${totalElements} elements. This will take several minutes.`,
    });

    // Trigger all generators at once using externalTrigger mechanism
    // Each generator (hero, listing, A+) will receive this trigger and start generating 3 images
    setGenerateAllTrigger({
      batchSize: imagesPerElement,
      timestamp: Date.now()
    });
    
    console.log(`🚀 Generate All: Triggering ${totalElements} element generators with batch size ${imagesPerElement}`);
    
    // Reset the trigger after a short delay to prevent re-triggering
    setTimeout(() => {
      setGenerateAllTrigger(undefined);
    }, 1000);
    
    // Keep generating state for 60 seconds to allow images to appear
    setTimeout(() => {
      setIsGeneratingAll(false);
      setGenerateAllProgress({ total: 0, completed: 0, current: '' });
    }, 60000);
  };
  
  const fullContentTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  
  useEffect(() => {
    return () => {
      if (fullContentTimeoutRef.current) {
        clearTimeout(fullContentTimeoutRef.current);
      }
    };
  }, []);
  
  const handleGenerateFullContent = async () => {
    if (!brief || isGeneratingFullContent || isGeneratingAll || generationCooldown) return;
    
    if (fullContentTimeoutRef.current) {
      clearTimeout(fullContentTimeoutRef.current);
      fullContentTimeoutRef.current = null;
    }
    
    setIsGeneratingFullContent(true);
    setFullContentProgress({
      totalElements: 0,
      completedCount: 0,
      currentMessage: 'Starting full content generation...',
      trackingId: null,
    });
    
    try {
      const response = await fetch(`/api/design-briefs/${numericBriefId}/generate-full-content`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
        throw new Error(errorData.message || 'Failed to start generation');
      }
      
      const data = await response.json();
      setFullContentProgress(prev => ({
        ...prev,
        totalElements: data.totalElements || 0,
        trackingId: data.trackingId || null,
        currentMessage: data.message || 'Processing...',
      }));
      
      fullContentTimeoutRef.current = setTimeout(() => {
        setIsGeneratingFullContent(prev => {
          if (prev) {
            setFullContentProgress({ totalElements: 0, completedCount: 0, currentMessage: '', trackingId: null });
            toast({
              title: "Generation Timeout",
              description: "Full content generation took longer than expected. Images may still be generating in the background.",
            });
          }
          return false;
        });
        fullContentTimeoutRef.current = null;
      }, 10 * 60 * 1000);
      
    } catch (err: any) {
      console.error('Full content generation error:', err);
      setIsGeneratingFullContent(false);
      setFullContentProgress({ totalElements: 0, completedCount: 0, currentMessage: '', trackingId: null });
      errorToast({
        title: "Generation Failed",
        description: err.message || "Failed to start full content generation",
      });
    }
  };

  // Refs to hold latest function references - avoids stale closure issues
  const bulkRefetchRef = useRef(bulkImageLoader.refetch);
  const fetchBriefDataRef = useRef(fetchBriefData);
  
  // Keep refs up to date
  useEffect(() => {
    bulkRefetchRef.current = bulkImageLoader.refetch;
    fetchBriefDataRef.current = fetchBriefData;
  });
  
  const kwProcessingRef = useRef(false);
  useEffect(() => {
    if (!numericBriefId || showCustomKwResearch) return;

    let intervalId: ReturnType<typeof setInterval> | null = null;

    const checkKwStatus = async () => {
      try {
        const res = await fetch(`/api/design-briefs/${numericBriefId}/custom-kw-research`, { credentials: 'include' });
        if (!res.ok) return;
        const data = await res.json();
        const requests = Array.isArray(data) ? data : data.requests || [];
        const hasActive = requests.some((r: any) => r.status === 'processing' || r.status === 'pending');
        const latestCompleted = requests[0]?.status === 'completed';

        if (hasActive) {
          kwProcessingRef.current = true;
          if (!intervalId) {
            intervalId = setInterval(checkKwStatus, 5000);
          }
        } else if (kwProcessingRef.current && !hasActive) {
          kwProcessingRef.current = false;
          if (latestCompleted) {
            fetchBriefDataRef.current(true);
            toast({ title: 'Keyword Research Complete', description: 'Your directions have been updated.' });
          }
          if (intervalId) {
            clearInterval(intervalId);
            intervalId = null;
          }
        }
      } catch {}
    };

    checkKwStatus();

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [numericBriefId, showCustomKwResearch]);

  // Aggressive polling effect when generating - properly cleaned up on unmount
  useEffect(() => {
    if (!isGeneratingAll) return;
    
    console.log('🔄 Starting aggressive image polling during generation...');
    
    // Poll every 5 seconds during generation
    const pollInterval = setInterval(() => {
      console.log('🔄 Polling for new images...');
      queryClient.invalidateQueries({ queryKey: [`/api/design-briefs/${numericBriefId}/all-images`] });
      bulkRefetchRef.current();
    }, 5000);
    
    return () => {
      console.log('🔄 Stopping image polling, performing final refetch...');
      clearInterval(pollInterval);
      // Final aggressive refetch when generation ends - uses latest refs
      queryClient.invalidateQueries({ queryKey: [`/api/design-briefs/${numericBriefId}/all-images`] });
      bulkRefetchRef.current();
      fetchBriefDataRef.current(true);
    };
  }, [isGeneratingAll, numericBriefId, queryClient]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  if (!brief) {
    return (
      <div className="text-center py-8">
        <p className="text-muted-foreground">Design brief not found</p>
      </div>
    );
  }

  const heroElements = getElementsByType('hero');
  const listingElements = getElementsByType('listing_image');
  const aplusElements = getElementsByType('aplus_module');

  return (
    <div className="keplo-bg-gradient min-h-screen w-full">
      <div className="w-full keplo-bg-primary px-6 py-8">

        {/* Demo Brief Indicator */}
        {(brief?.isDemoBrief === true || brief?.id === 645) && (
          <div className="mb-6 bg-gradient-to-br from-purple-900/30 via-purple-800/20 to-pink-900/20 border border-purple-500/40 rounded-2xl overflow-hidden">
            <div className="bg-gradient-to-r from-purple-600/20 to-pink-600/20 px-6 py-3 border-b border-purple-500/30">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="bg-purple-500/20 p-1.5 rounded-lg">
                    <Eye className="w-4 h-4 text-purple-600 dark:text-purple-300" />
                  </div>
                  <div>
                    <p className="text-on-surface font-semibold text-sm">Demo Brief</p>
                    <p className="text-purple-600 dark:text-purple-300 text-xs">Preview Mode</p>
                  </div>
                </div>
                <span className="text-xs text-purple-600 dark:text-purple-300 bg-purple-100 dark:bg-purple-900/30 px-3 py-1 rounded-full">
                  Full Access Unlocks All Features
                </span>
              </div>
            </div>
            
            <div className="px-6 py-4">
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                <div className="bg-surface-base/40 rounded-lg px-3 py-2/50">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-on-surface-variant" />
                    <p className="text-foreground text-xs font-medium">AI Images</p>
                  </div>
                </div>
                <div className="bg-surface-base/40 rounded-lg px-3 py-2/50">
                  <div className="flex items-center gap-2">
                    <Settings className="w-3.5 h-3.5 text-blue-400" />
                    <p className="text-foreground text-xs font-medium">Edit Briefs</p>
                  </div>
                </div>
                <div className="bg-surface-base/40 rounded-lg px-3 py-2/50">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-3.5 h-3.5 text-purple-400" />
                    <p className="text-foreground text-xs font-medium">AI Chat</p>
                  </div>
                </div>
                <div className="bg-surface-base/40 rounded-lg px-3 py-2/50">
                  <div className="flex items-center gap-2">
                    <RefreshCw className="w-3.5 h-3.5 text-green-400" />
                    <p className="text-foreground text-xs font-medium">Revisions</p>
                  </div>
                </div>
                <div className="bg-surface-base/40 rounded-lg px-3 py-2/50">
                  <div className="flex items-center gap-2">
                    <Users className="w-3.5 h-3.5 text-orange-400" />
                    <p className="text-foreground text-xs font-medium">Team Share</p>
                  </div>
                </div>
                <div className="bg-surface-base/40 rounded-lg px-3 py-2/50">
                  <div className="flex items-center gap-2">
                    <Zap className="w-3.5 h-3.5 text-on-surface-variant" />
                    <p className="text-foreground text-xs font-medium">Bulk Gen</p>
                  </div>
                </div>
                <div className="bg-surface-base/40 rounded-lg px-3 py-2/50">
                  <div className="flex items-center gap-2">
                    <Edit className="w-3.5 h-3.5 text-pink-400" />
                    <p className="text-foreground text-xs font-medium">Edit Images</p>
                  </div>
                </div>
                <div className="bg-surface-base/40 rounded-lg px-3 py-2/50">
                  <div className="flex items-center gap-2">
                    <Download className="w-3.5 h-3.5 text-cyan-400" />
                    <p className="text-foreground text-xs font-medium">Export HD</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Mobile-optimized Header */}
        <div className="keplo-card mb-8 md:mb-12">
          <div className="p-4 md:p-8">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6 md:mb-8">
              <div className="keplo-btn-group-responsive">
                <Button
                  onClick={() => setLocation('/')}
                  variant="outline"
                  size="sm"
                  className="keplo-btn-responsive min-h-[44px]"
                >
                  <Home className="w-4 h-4 mr-2" />
                  Dashboard
                </Button>
                {brief.analysisId && (
                  <Button
                    onClick={() => window.open(
                      isSharedView 
                        ? `/shared-analysis/${brief.analysisId}` 
                        : `/analysis/${brief.analysisId}`, 
                      '_blank'
                    )}
                    variant="outline"
                    size="sm"
                    className="keplo-btn-responsive min-h-[44px]"
                  >
                    <FileText className="w-4 h-4 mr-2" />
                    Analysis
                  </Button>
                )}
              </div>
              
              {!isSharedView && brief && !brief.isDemoBrief && brief.id !== 645 && (
                <div className="keplo-btn-group-responsive">
                  <Button
                    onClick={handleGenerateFullContent}
                    disabled={isGeneratingFullContent || isGeneratingAll || generationCooldown}
                    size="sm"
                    className="keplo-btn-responsive min-h-[44px]"
                    style={{
                      background: isGeneratingFullContent ? 'var(--surface-high)' : 'var(--keplo-accent)',
                      color: isGeneratingFullContent ? 'var(--on-surface-variant)' : 'var(--surface-base)',
                      border: 'none',
                    }}
                  >
                    {isGeneratingFullContent ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Zap className="w-4 h-4 mr-2" />
                        Generate Full Content
                      </>
                    )}
                  </Button>
                  <ContentRevisionModal 
                    briefId={numericBriefId as number} 
                    onLoadingStageChange={handleRevisionLoadingStageChange}
                  />
                  <DesignBriefShareButton briefId={numericBriefId as number} />
                  {user?.isAdmin && (
                    <PushToUserModal briefId={numericBriefId as number} />
                  )}
                  <Button
                    onClick={() => setShowBrandGuidelines(true)}
                    variant="outline"
                    size="sm"
                    className="keplo-btn-responsive min-h-[44px]"
                  >
                    <Palette className="w-4 h-4 mr-2" />
                    Brand Guidelines
                  </Button>
                  {/* Comment Notification Badge */}
                  <CommentNotification
                    briefId={numericBriefId}
                    onOpenPanel={() => handleOpenCommentPanel()}
                  />
                </div>
              )}
              
              {isSharedView && (
                <div className="keplo-btn-group-responsive">
                  <a
                    href="https://keplo.com"
                    className="keplo-btn-responsive flex items-center gap-2 text-surface-base min-h-[44px] touch-manipulation rounded-lg font-medium text-sm px-4 py-2"
                    style={{ background: 'var(--keplo-accent)', color: 'var(--surface-base)' }}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Sparkles className="w-4 h-4" />
                    Try Keplo
                  </a>
                  <span
                    className="px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-2 keplo-btn-responsive min-h-[44px]"
                    style={{
                      background: 'var(--surface-high)',
                      color: 'var(--on-surface-variant)',
                      border: '1px solid var(--surface-bright)',
                    }}
                  >
                    <Eye className="w-3.5 h-3.5" style={{ color: 'var(--keplo-accent)' }} />
                    <span>Shared View</span>
                  </span>
                </div>
              )}
            </div>
            <div className="flex flex-col lg:flex-row items-start gap-6 lg:gap-8">
              {(brief.productImageUrl || brief.customProductImageUrl) && (
                <div className="shrink-0 mx-auto lg:mx-0">
                  {/* Enhanced Product Image Container - Now 250px max */}
                  <div className="relative group">
                    {/* Main product image - increased to 250px */}
                    <div className="w-[200px] sm:w-[225px] md:w-[250px] max-w-[250px]">
                      <div className="aspect-square relative rounded-xl overflow-hidden border-2 border-surface-bright/40 shadow-2xl bg-black/20">
                        <img
                          src={brief.customProductImageUrl || brief.productImageUrl}
                          alt={brief.productTitle}
                          className="w-full h-full object-contain hover:scale-105 transition-transform duration-300"
                        />
                        
                        {/* Enhanced prominent edit overlay - visible on touch devices */}
                        {!isSharedView && brief && !brief.isDemoBrief && brief.id !== 645 && (
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all duration-300 flex items-center justify-center">
                            <div className="text-white text-center transform translate-y-0 sm:translate-y-2 sm:group-hover:translate-y-0 transition-transform duration-300">
                              <div className="bg-surface-low text-on-surface rounded-full p-4 mb-3 mx-auto w-fit hover:bg-surface-high transition-colors cursor-pointer shadow-lg">
                                <Camera className="w-8 h-8" />
                              </div>
                              <span className="font-semibold text-base hidden sm:block">Click to Replace</span>
                              <p className="text-xs text-on-surface mt-1 hidden sm:block">Update product image</p>
                            </div>
                          </div>
                        )}
                      </div>
                      
                      {/* Scaled custom image indicator badge */}
                      {brief.customProductImageUrl && (
                        <div className="absolute -top-3 -right-3 bg-gradient-to-br from-green-400 to-green-600 rounded-full p-2.5 shadow-xl border-2 border-white">
                          <Check className="w-6 h-6 text-white" />
                        </div>
                      )}
                    </div>
                    
                    {/* ProductImageReplacer button - more prominent positioning */}
                    {!isSharedView && brief && !brief.isDemoBrief && brief.id !== 645 && (
                      <div className="mt-4 flex justify-center lg:justify-start">
                        <ProductImageReplacer
                          briefId={numericBriefId}
                          originalImageUrl={brief.productImageUrl}
                          customImageUrl={brief.customProductImageUrl}
                          onUpdate={async (url) => {
                            // Update the local state immediately
                            setBrief(prev => prev ? { ...prev, customProductImageUrl: url } : null);
                            // Refetch data to sync with backend
                            await fetchBriefData();
                            toast({
                              title: url ? "Product Image Updated" : "Reverted to Original",
                              description: url ? "Your custom product image has been set" : "Using original product image",
                            });
                          }}
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}
              
              {/* Product details section - better organized with visual hierarchy */}
              <div className="flex-1 lg:pt-4 text-center lg:text-left">
                <h1 className="text-lg md:text-xl lg:text-2xl text-foreground mb-4 font-semibold">
                  {(brief.isDemoBrief || brief.id === 645) && "DEMO - "}{brief.productTitle}
                </h1>
                <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-6">
                  <button
                    onClick={openAmazonProduct}
                    className="keplo-tag keplo-tag-active hover:keplo-tag-hover cursor-pointer transition-colors min-h-[44px] touch-manipulation"
                    title={`View ${brief.asin} on Amazon ${brief.marketplace?.toUpperCase()}`}
                  >
                    ASIN: {brief.asin}
                  </button>
                  {briefId && !isSharedView && (
                    <div className="flex items-center space-x-3">
                      <span className="text-xs text-on-surface-variant">Brief ID:</span>
                      <button
                        onClick={copyBriefId}
                        className="flex items-center space-x-2 text-xs text-on-surface-variant hover:text-on-surface transition-colors bg-black/20 px-3 py-2 rounded-lg border border-surface-bright/30 min-h-[44px] touch-manipulation"
                      >
                        <span>{briefId}</span>
                        <Copy className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                  {(brief as any).pushedFromEmail && (
                    <span
                      className="text-xs font-medium px-3 py-2 rounded-lg flex items-center gap-2 min-h-[44px]"
                      style={{
                        background: 'rgba(59, 130, 246, 0.15)',
                        border: '1px solid rgba(59, 130, 246, 0.3)',
                        color: 'rgb(147, 197, 253)',
                      }}
                    >
                      <Send className="w-3.5 h-3.5" />
                      Shared by {(brief as any).pushedFromEmail}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {(brief as any).productSummary && (
          <div className="keplo-card mb-4 p-4 md:p-5">
            <div className="flex items-start gap-3">
              <div className="keplo-insights-icon-pill shrink-0 mt-0.5">
                <Sparkles className="w-4 h-4" style={{ color: 'var(--keplo-accent)' }} />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-on-surface mb-1">Product Summary</h3>
                <p className="text-sm text-on-surface-variant leading-relaxed">{(brief as any).productSummary}</p>
              </div>
            </div>
          </div>
        )}

        {analysisSummary && (
          <div className="keplo-card keplo-card-insights mb-6">
            <Collapsible open={insightsExpanded} onOpenChange={setInsightsExpanded}>
              <CollapsibleTrigger className="w-full">
                <div className="flex items-center justify-between p-4 md:p-6 cursor-pointer select-none">
                  <div className="flex items-center gap-3">
                    <div className="keplo-insights-icon-pill">
                      <Lightbulb className="w-5 h-5" style={{ color: 'var(--keplo-accent)' }} />
                    </div>
                    <div className="text-left min-w-0">
                      <h3 className="text-base font-semibold text-on-surface">Research Insights</h3>
                      {!insightsExpanded && insightsPreviewTokens.length > 0 && (
                        <div className="keplo-insights-preview">
                          {insightsPreviewTokens.map((item, i, arr) => (
                            <span key={i}>
                              {item}
                              {i < arr.length - 1 && <span className="separator">·</span>}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  {insightsExpanded ? (
                    <ChevronDown className="w-5 h-5 text-on-surface-variant" />
                  ) : (
                    <ChevronRight className="w-5 h-5 text-on-surface-variant" />
                  )}
                </div>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <div className="px-4 pb-4 md:px-6 md:pb-6">
                  <SummarySection data={analysisSummary} />
                </div>
              </CollapsibleContent>
            </Collapsible>
          </div>
        )}

        {/* Custom Image Upload Section */}
        {!isSharedView && brief && !brief.isDemoBrief && brief.id !== 645 && (
          <CustomImageUpload
            briefId={numericBriefId as number}
            customImages={Array.isArray(brief.customImages) ? brief.customImages : []}
            onImagesUpdate={async (updatedImages) => {
              // Update the local state immediately
              setBrief(prev => prev ? { ...prev, customImages: updatedImages } : null);
              // Force refetch to ensure all components get updated data
              await queryClient.invalidateQueries({ queryKey: [`/api/briefs/${numericBriefId}`] });
              await queryClient.refetchQueries({ queryKey: [`/api/briefs/${numericBriefId}`] });
            }}
          />
        )}

        {/* Show custom images in shared view if they exist */}
        {isSharedView && brief && Array.isArray(brief.customImages) && brief.customImages.length > 0 && (
          <CustomImageUpload
            briefId={numericBriefId as number}
            customImages={Array.isArray(brief.customImages) ? brief.customImages : []}
            onImagesUpdate={() => {}}
            isSharedView={true}
          />
        )}

      {/* Model Selector - Only show if not in shared view and there are image elements */}
      {!isSharedView && (heroElements.length > 0 || listingElements.length > 0 || aplusElements.length > 0) && (
        <div className="w-full keplo-bg-primary px-4 sm:px-6 py-4 sm:py-5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4 w-full sm:w-auto">
              <h3 className="text-base font-semibold text-on-surface">AI Model</h3>
              <div className="flex items-center bg-surface-base rounded-lg p-1 gap-1 w-full sm:w-auto">
                <button
                  onClick={() => setSelectedModel('gpt-image')}
                  className={`px-4 py-2 min-h-[44px] rounded-md text-sm font-medium transition-all duration-200 touch-manipulation flex-1 sm:flex-none ${
                    selectedModel === 'gpt-image'
                      ? 'bg-surface-high text-on-surface shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {selectedModel === 'gpt-image' && <span className="text-keplo-accent mr-1.5">✓</span>}GPT Image
                </button>
                <button
                  onClick={() => setSelectedModel('nano-banana')}
                  className={`px-4 py-2 min-h-[44px] rounded-md text-sm font-medium transition-all duration-200 touch-manipulation flex-1 sm:flex-none ${
                    selectedModel === 'nano-banana'
                      ? 'bg-surface-high text-on-surface shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {selectedModel === 'nano-banana' && <span className="text-keplo-accent mr-1.5">✓</span>}Nano Banana 2
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Hero Images */}
      {heroElements.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg md:text-xl font-bold text-foreground">Hero Images</h2>
          <div className="grid gap-4">
            {heroElements.map((element) => (
              <ElementErrorBoundary key={`eb-${element.id}`} elementTitle={element.title}>
                <ElementFeedbackCard
                  key={element.id}
                  element={element}
                  onUpdateElement={updateElement}
                  isSharedView={isSharedView}
                  brief={brief}
                  fetchBriefData={fetchBriefData}
                  onZoomImage={setZoomedImage}
                  selectedModel={selectedModel}
                  generateWithText={generateWithText}
                  onOpenCommentPanel={handleOpenCommentPanel}
                  hasEditorAccess={hasEditorAccess}
                  setEditingImageUrl={setEditingImageUrl}
                  setEditingElementId={setEditingElementId}
                  externalGenerateTrigger={generateAllTrigger}
                  bulkImageLoader={bulkImageLoader}
                  generationCooldown={generationCooldown}
                  onTriggerCooldown={triggerGenerationCooldown}
                  sharedAnnotations={sharedImageAnnotations}
                />
              </ElementErrorBoundary>
            ))}
          </div>
        </div>
      )}


      {/* Image Generation Text Toggle */}
      {(listingElements.length > 0 || aplusElements.length > 0) && (
        <div ref={settingsBarRef} className="mt-8 mb-8 bg-surface-low rounded-xl p-6 shadow-[0_4px_24px_rgba(0,0,0,0.3)]">
          <div className="flex items-center gap-3 mb-5">
            <div className="bg-surface-high p-2.5 rounded-lg">
              <Settings className="w-5 h-5 text-keplo-accent" />
            </div>
            <span className="text-on-surface font-semibold text-lg">Image Generation Settings</span>
          </div>

          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 sm:gap-3">
            <div className="hidden flex items-center bg-surface-base rounded-lg p-1 gap-1">
              <button
                onClick={() => setGenerateWithText(false)}
                className={`px-4 py-2.5 rounded-md text-sm font-medium transition-all duration-200 ${
                  !generateWithText
                    ? 'bg-surface-high text-on-surface shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {!generateWithText && <span className="text-keplo-accent mr-1.5">✓</span>}Without Text
              </button>
              <button
                onClick={() => setGenerateWithText(true)}
                className={`px-4 py-2.5 rounded-md text-sm font-medium transition-all duration-200 ${
                  generateWithText
                    ? 'bg-surface-high text-on-surface shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {generateWithText && <span className="text-keplo-accent mr-1.5">✓</span>}With Text
              </button>
            </div>

            <div className="w-px h-8 bg-surface-bright/30 hidden" />

            <Button
              onClick={() => setShowBrandGuidelines(true)}
              variant="ghost"
              size="sm"
              className="h-auto min-h-[44px] px-4 py-2.5 text-sm font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-high transition-all duration-200 touch-manipulation justify-start sm:justify-center"
            >
              <Palette className="w-4 h-4 mr-2 text-purple-400" />
              Brand Guidelines
            </Button>
            <Button
              onClick={() => setShowTranslateModal(true)}
              variant="ghost"
              size="sm"
              className="h-auto min-h-[44px] px-4 py-2.5 text-sm font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-high transition-all duration-200 touch-manipulation justify-start sm:justify-center"
            >
              <Languages className="w-4 h-4 mr-2 text-emerald-400" />
              Translate
            </Button>
            <Button
              onClick={() => setShowCustomKwResearch(true)}
              variant="ghost"
              size="sm"
              className="h-auto min-h-[44px] px-4 py-2.5 text-sm font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-high transition-all duration-200 touch-manipulation justify-start sm:justify-center"
            >
              <Search className="w-4 h-4 mr-2 text-cyan-400" />
              Custom KW Research
            </Button>
          </div>
        </div>
      )}

      {/* Listing Images */}
      {listingElements.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg md:text-xl font-bold text-foreground">Listing Images</h2>
          {!isSharedView ? (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={(e) => handleDragEnd(e, 'listing_image')}>
              <SortableContext items={listingElements.map(el => `sortable-${el.id}`)} strategy={rectSortingStrategy}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {listingElements.map((element, index) => (
                    <SortableElementCard key={element.id} element={element} sortableId={`sortable-${element.id}`}>
                      {(dragHandleProps) => (
                        <ElementErrorBoundary elementTitle={element.title}>
                          <ElementFeedbackCard
                            element={element}
                            onUpdateElement={updateElement}
                            isSharedView={isSharedView}
                            brief={brief}
                            fetchBriefData={fetchBriefData}
                            onZoomImage={setZoomedImage}
                            selectedModel={selectedModel}
                            generateWithText={generateWithText}
                            onOpenCommentPanel={handleOpenCommentPanel}
                            hasEditorAccess={hasEditorAccess}
                            setEditingImageUrl={setEditingImageUrl}
                            setEditingElementId={setEditingElementId}
                            externalGenerateTrigger={generateAllTrigger}
                            bulkImageLoader={bulkImageLoader}
                            positionInGroup={index}
                            dragHandleProps={dragHandleProps}
                            generationCooldown={generationCooldown}
                            onTriggerCooldown={triggerGenerationCooldown}
                            sharedAnnotations={sharedImageAnnotations}
                          />
                        </ElementErrorBoundary>
                      )}
                    </SortableElementCard>
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {listingElements.map((element, index) => (
                <ElementErrorBoundary key={`eb-${element.id}`} elementTitle={element.title}>
                  <ElementFeedbackCard
                    key={element.id}
                    element={element}
                    onUpdateElement={updateElement}
                    isSharedView={isSharedView}
                    brief={brief}
                    fetchBriefData={fetchBriefData}
                    onZoomImage={setZoomedImage}
                    selectedModel={selectedModel}
                    generateWithText={generateWithText}
                    onOpenCommentPanel={handleOpenCommentPanel}
                    hasEditorAccess={hasEditorAccess}
                    setEditingImageUrl={setEditingImageUrl}
                    setEditingElementId={setEditingElementId}
                    externalGenerateTrigger={generateAllTrigger}
                    bulkImageLoader={bulkImageLoader}
                    positionInGroup={index}
                    generationCooldown={generationCooldown}
                    onTriggerCooldown={triggerGenerationCooldown}
                    sharedAnnotations={sharedImageAnnotations}
                  />
                </ElementErrorBoundary>
              ))}
            </div>
          )}
        </div>
      )}

      {/* A+ Content Modules */}
      {aplusElements.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg md:text-xl font-bold text-foreground">A+ Content Modules</h2>
          {!isSharedView ? (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={(e) => handleDragEnd(e, 'aplus_module')}>
              <SortableContext items={aplusElements.map(el => `sortable-${el.id}`)} strategy={verticalListSortingStrategy}>
                <div className="grid gap-6">
                  {aplusElements.map((element, index) => (
                    <SortableElementCard key={element.id} element={element} sortableId={`sortable-${element.id}`}>
                      {(dragHandleProps) => (
                        <ElementErrorBoundary elementTitle={element.title}>
                          <ElementFeedbackCard
                            element={element}
                            onUpdateElement={updateElement}
                            isSharedView={isSharedView}
                            brief={brief}
                            fetchBriefData={fetchBriefData}
                            onZoomImage={setZoomedImage}
                            selectedModel={selectedModel}
                            generateWithText={generateWithText}
                            onOpenCommentPanel={handleOpenCommentPanel}
                            hasEditorAccess={hasEditorAccess}
                            setEditingImageUrl={setEditingImageUrl}
                            setEditingElementId={setEditingElementId}
                            externalGenerateTrigger={generateAllTrigger}
                            bulkImageLoader={bulkImageLoader}
                            positionInGroup={index}
                            dragHandleProps={dragHandleProps}
                            generationCooldown={generationCooldown}
                            onTriggerCooldown={triggerGenerationCooldown}
                            sharedAnnotations={sharedImageAnnotations}
                          />
                        </ElementErrorBoundary>
                      )}
                    </SortableElementCard>
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          ) : (
            <div className="grid gap-6">
              {aplusElements.map((element, index) => (
                <ElementErrorBoundary key={`eb-${element.id}`} elementTitle={element.title}>
                  <ElementFeedbackCard
                    key={element.id}
                    element={element}
                    onUpdateElement={updateElement}
                    isSharedView={isSharedView}
                    brief={brief}
                    fetchBriefData={fetchBriefData}
                    onZoomImage={setZoomedImage}
                    selectedModel={selectedModel}
                    generateWithText={generateWithText}
                    onOpenCommentPanel={handleOpenCommentPanel}
                    hasEditorAccess={hasEditorAccess}
                    setEditingImageUrl={setEditingImageUrl}
                    setEditingElementId={setEditingElementId}
                    externalGenerateTrigger={generateAllTrigger}
                    bulkImageLoader={bulkImageLoader}
                    positionInGroup={index}
                    generationCooldown={generationCooldown}
                    onTriggerCooldown={triggerGenerationCooldown}
                    sharedAnnotations={sharedImageAnnotations}
                  />
                </ElementErrorBoundary>
              ))}
            </div>
          )}
        </div>
      )}



      {/* Revision Loading Stage */}
      {isGeneratingFullContent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
          <div className="bg-card border border-surface-bright/40 rounded-2xl p-8 max-w-lg w-full mx-4 shadow-2xl text-center">
            <div className="flex justify-center mb-6">
              <div className="relative">
                <div className="w-16 h-16 rounded-full flex items-center justify-center" style={{ background: 'var(--keplo-accent)' }}>
                  <Zap className="w-8 h-8 text-white" />
                </div>
                <div className="absolute inset-0 rounded-full animate-ping opacity-20" style={{ background: 'var(--keplo-accent)' }} />
              </div>
            </div>
            <h3 className="text-foreground font-bold text-xl mb-2">Generating Full Content</h3>
            <p className="text-on-surface-variant text-sm mb-6">
              AI is generating creative directions and images for all elements in your brief. This typically takes 3–5 minutes.
            </p>
            {fullContentProgress.totalElements > 0 && (
              <div className="mb-4">
                <div className="w-full bg-surface-high rounded-full h-2 mb-3">
                  <div
                    className="h-2 rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.max(5, (fullContentProgress.completedCount / fullContentProgress.totalElements) * 100)}%`,
                      background: 'var(--keplo-accent)',
                    }}
                  />
                </div>
                <p className="text-on-surface-variant text-xs">
                  {fullContentProgress.completedCount} / {fullContentProgress.totalElements} elements
                </p>
              </div>
            )}
            <div className="flex items-center justify-center gap-2 text-sm text-on-surface-variant">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{fullContentProgress.currentMessage || 'Initializing...'}</span>
            </div>
          </div>
        </div>
      )}

      {showRevisionLoadingStage && (
        <RevisionLoadingStage
          briefId={numericBriefId}
          onComplete={handleRevisionLoadingComplete}
          onError={handleRevisionLoadingError}
        />
      )}


      {/* Settings Review Popup - scroll-triggered, one-time per brief */}
      {showSettingsPopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-card border border-surface-bright/40 rounded-2xl p-8 max-w-md w-full mx-4 shadow-2xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-surface-low/10 p-2 rounded-lg">
                <Settings className="w-6 h-6 text-on-surface" />
              </div>
              <h3 className="text-foreground font-bold text-xl">Brand Guidelines Applied</h3>
            </div>
            <p className="text-on-surface text-sm leading-relaxed mb-6">
              We've automatically extracted <span className="text-on-surface font-medium">brand guidelines</span> from your product images — including colours, fonts, style, and photography direction. You can adjust these along with <span className="text-on-surface font-medium">text overlay</span> and <span className="text-on-surface font-medium">translation settings</span> before generating images.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                onClick={() => {
                  setShowSettingsPopup(false);
                  try {
                    if (typeof window !== 'undefined') localStorage.setItem(`settings-popup-dismissed-${numericBriefId}`, 'true');
                  } catch (e) {}
                  settingsBarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }}
                className="flex-1 bg-surface-low hover:bg-surface-high text-on-surface font-bold"
              >
                <Settings className="w-4 h-4 mr-2" />
                Adjust Guidelines
              </Button>
              <Button
                onClick={() => {
                  setShowSettingsPopup(false);
                  try {
                    if (typeof window !== 'undefined') localStorage.setItem(`settings-popup-dismissed-${numericBriefId}`, 'true');
                  } catch (e) {}
                }}
                variant="outline"
                className="flex-1 border-surface-bright/40 text-on-surface hover:text-foreground hover:border-surface-bright hover:bg-surface-low/5"
              >
                Got it
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Zoom Modal for Images */}
      {zoomedImage && (
        <Dialog open={!!zoomedImage} onOpenChange={() => setZoomedImage(null)}>
          <DialogContent className="w-[95vw] max-w-6xl max-h-[95vh] p-3 sm:p-6 bg-black/95 border-surface-bright/40">
            <div className="relative">
              <Button
                onClick={() => setZoomedImage(null)}
                className="absolute top-2 right-2 z-10 bg-black/70 hover:bg-black/90 text-white border-surface-bright hover:border-surface-bright"
                size="sm"
                variant="outline"
              >
                <X className="w-4 h-4" />
              </Button>
              <OptimizedImage
                src={zoomedImage}
                alt="Zoomed Design"
                className="w-full h-auto max-h-[85vh] object-contain rounded-lg"
                containerClassName="w-full"
                lazy={false}
                priority="high"
              />
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Image Editor Modal */}
      {editingImageUrl && (
        <ImageEditor
          isOpen={!!editingImageUrl}
          imageUrl={editingImageUrl}
          onClose={() => {
            setEditingImageUrl(null);
            setEditingElementId(null);
          }}
          onSave={async (editedImageUrl: string) => {
            try {
              // Update the image in the element
              if (editingElementId) {
                const response = await apiRequest('POST', `/api/brief-elements/${editingElementId}/update-image`, {
                  imageUrl: editedImageUrl,
                  isEdited: true
                });

                if (response.ok) {
                  toast({
                    title: "Image Updated",
                    description: "Your edited image has been saved successfully.",
                  });
                  
                  // Refresh the brief data to show updated image
                  fetchBriefData();
                  
                  // Refresh the bulk image loader for this element if available
                  if (bulkImageLoader && bulkImageLoader.refreshElement) {
                    bulkImageLoader.refreshElement(editingElementId);
                  }
                  
                  // Invalidate React Query cache
                  queryClient.invalidateQueries({
                    queryKey: [`/api/brief-elements/${editingElementId}/images`]
                  });
                } else {
                  throw new Error('Failed to update image');
                }
              }
              
              setEditingImageUrl(null);
              setEditingElementId(null);
            } catch (error) {
              console.error('Error saving edited image:', error);
              errorToast({
                title: "Save Failed",
                description: "Failed to save the edited image. Please try again."
              });
            }
          }}
        />
      )}
      
      {/* Brand Guidelines Modal */}
      {!isSharedView && brief && (
        <BrandGuidelinesModal
          isOpen={showBrandGuidelines}
          onClose={() => setShowBrandGuidelines(false)}
          briefId={brief.id}
          onSave={() => {
            fetchBriefData();
          }}
        />
      )}
      
      {/* Translate Brief Modal */}
      {!isSharedView && brief && (
        <TranslateBriefModal
          isOpen={showTranslateModal}
          onClose={() => setShowTranslateModal(false)}
          briefId={brief.id}
          onTranslated={() => {
            fetchBriefData();
          }}
          currentMarketplace={brief.marketplace}
        />
      )}
      
      {/* Custom KW Research Modal */}
      {!isSharedView && brief && (
        <CustomKwResearchModal
          isOpen={showCustomKwResearch}
          onClose={() => setShowCustomKwResearch(false)}
          briefId={brief.id}
          onComplete={() => {
            fetchBriefData(true);
            setShowCustomKwResearch(false);
          }}
        />
      )}
      
      {/* Comment Management Panel - Only visible for brief owners */}
      {!isSharedView && (
        <CommentManagementPanel
          briefId={numericBriefId}
          open={commentPanelOpen}
          onOpenChange={setCommentPanelOpen}
          selectedElementId={selectedCommentElementId}
        />
      )}
      </div>
    </div>
  );
}

class DashboardErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: Error | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Dashboard render error caught by boundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-background flex items-center justify-center p-8">
          <div className="max-w-lg w-full bg-gradient-to-br from-red-900/20 to-gray-900/40 border border-red-400/30 rounded-xl p-8 backdrop-blur-sm text-center">
            <div className="w-16 h-16 mx-auto mb-4 bg-red-400/20 rounded-full flex items-center justify-center">
              <span className="text-red-400 text-2xl">⚠</span>
            </div>
            <h2 className="text-xl font-bold text-foreground mb-2">Something went wrong</h2>
            <p className="text-on-surface-variant text-sm mb-6">
              This design brief couldn't be displayed. Please try refreshing the page.
            </p>
            <button
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.reload();
              }}
              className="px-6 py-3 bg-surface-low text-on-surface font-bold rounded-lg hover:bg-surface-high transition-colors"
            >
              Refresh Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// Export the optimized dashboard as default
export default function DesignBriefDashboardV2() {
  const [location] = useLocation();
  const briefId = location.split('/').pop()?.split('?')[0] || '0';
  const numericBriefId = parseInt(briefId);
  
  // Track which brief has been auto-generated to prevent re-triggering
  const consumedBriefId = useRef<number | null>(null);
  
  // Compute autoGenerate SYNCHRONOUSLY during render
  // This ensures the correct value is available immediately, preventing timing issues
  // Reading history.state and ref is safe during render (no mutations yet)
  const autoGenerate = useMemo(() => {
    if (typeof window === 'undefined') return false;
    
    // Already consumed for this brief
    if (consumedBriefId.current === numericBriefId) {
      console.log('🔍 DesignBriefDashboardV2: Already consumed for brief', numericBriefId);
      return false;
    }
    
    const historyState = window.history.state;
    console.log('🔍 DesignBriefDashboardV2: Checking history state:', historyState, 'for brief', numericBriefId);
    
    // Only return true if history state explicitly matches current brief
    const shouldAutoGenerate = historyState?.autoGenerate === true && historyState?.briefId === numericBriefId;
    console.log('🔍 DesignBriefDashboardV2: shouldAutoGenerate =', shouldAutoGenerate);
    return shouldAutoGenerate;
  }, [numericBriefId]); // Only depend on briefId - history state is read fresh each time
  
  // Effect to CONSUME the flag after triggering (mutations happen post-render)
  useEffect(() => {
    if (autoGenerate && typeof window !== 'undefined') {
      console.log('✅ DesignBriefDashboardV2: Consuming autoGenerate flag for brief', numericBriefId);
      
      // Mark as consumed so subsequent renders return false
      consumedBriefId.current = numericBriefId;
      
      // Clear navigation state to prevent re-triggering on refresh
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [autoGenerate, numericBriefId]);
  
  return (
    <DashboardErrorBoundary>
      <DesignBriefDashboard briefId={numericBriefId} isSharedView={false} autoGenerate={autoGenerate} />
    </DashboardErrorBoundary>
  );
}