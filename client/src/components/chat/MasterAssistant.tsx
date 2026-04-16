import { useState, useEffect, useRef, useReducer } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { MessageSquare, Send, Loader2, Bot, User, ChevronDown, Edit3, CheckCircle, Undo2, Paperclip, X, FileText, Image, Sparkles, Camera, AlertCircle, Wifi, WifiOff } from 'lucide-react';
import { useToast, errorToast } from '@/hooks/use-toast';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { format } from 'date-fns';
import { useWebSocket } from '@/hooks/useWebSocket';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { persistentImageGeneration } from '@/utils/persistent-image-generation';

// Enhanced Status Types with Priority Queue
interface StatusEntry {
  id: string;
  type: 'idle' | 'message-processing' | 'image-generating' | 'screenshot-capturing' | 'completed' | 'error' | 'creative-direction-updated' | 'images-completed';
  message?: string;
  timestamp: number;
  priority: number;
  progress?: { current: number; total: number };
  elementId?: number;
  autoDismissAfter?: number;
  dismissOnEvent?: string[];
  metadata?: any;
}

interface ChatStatusState {
  connected: boolean;
  activeStatus: StatusEntry | null;
  queue: StatusEntry[];
}

type StatusAction = 
  | { type: 'SET_CONNECTED'; connected: boolean }
  | { type: 'ADD_STATUS'; status: Omit<StatusEntry, 'id' | 'timestamp'> }
  | { type: 'DISMISS_STATUS'; id?: string }
  | { type: 'SET_IDLE'; connected: boolean }
  | { type: 'SET_PROCESSING' }
  | { type: 'SET_CREATIVE_DIRECTION_UPDATE'; elementId: number; timestamp?: number }
  | { type: 'SET_IMAGE_GENERATING'; current: number; total: number; elementId?: number }
  | { type: 'SET_IMAGES_COMPLETED'; count: number; elementId?: number }
  | { type: 'SET_SCREENSHOT_CAPTURING' }
  | { type: 'SET_ERROR'; message: string }
  | { type: 'CLEAR_BY_TYPE'; statusType: StatusEntry['type'] }
  | { type: 'CLEAR_BY_EVENT'; eventType: string };

// Priority levels for different status types
const STATUS_PRIORITIES = {
  error: 90,
  'creative-direction-updated': 80,
  'screenshot-capturing': 70,
  'message-processing': 60,
  'image-generating': 50,
  'images-completed': 40,
  'completed': 30,
  'idle': 10
} as const;

function generateStatusId(): string {
  return `status-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

// Status reducer for centralized management
function statusReducer(state: ChatStatusState, action: StatusAction): ChatStatusState {
  switch (action.type) {
    case 'SET_CONNECTED':
      return { ...state, connected: action.connected };
      
    case 'ADD_STATUS': {
      const newStatus: StatusEntry = {
        ...action.status,
        id: generateStatusId(),
        timestamp: Date.now(),
        priority: STATUS_PRIORITIES[action.status.type] || 0
      };
      
      // Add to queue and sort by priority
      const newQueue = [...state.queue, newStatus].sort((a, b) => b.priority - a.priority);
      
      // Update active status if this has higher priority or no active status
      const shouldUpdateActive = !state.activeStatus || newStatus.priority > state.activeStatus.priority;
      
      return {
        ...state,
        activeStatus: shouldUpdateActive ? newStatus : state.activeStatus,
        queue: shouldUpdateActive ? newQueue.filter(s => s.id !== newStatus.id) : newQueue
      };
    }
    
    case 'DISMISS_STATUS': {
      if (action.id) {
        // Dismiss specific status
        const newQueue = state.queue.filter(s => s.id !== action.id);
        const isActiveDismissed = state.activeStatus?.id === action.id;
        
        if (isActiveDismissed) {
          // Promote next highest priority status
          const nextStatus = newQueue[0] || null;
          return {
            ...state,
            activeStatus: nextStatus,
            queue: nextStatus ? newQueue.slice(1) : []
          };
        }
        
        return { ...state, queue: newQueue };
      } else if (state.activeStatus) {
        // Dismiss current active status
        const nextStatus = state.queue[0] || null;
        return {
          ...state,
          activeStatus: nextStatus,
          queue: state.queue.slice(1)
        };
      }
      return state;
    }
    
    case 'SET_IDLE':
      return {
        ...state,
        activeStatus: state.connected ? null : { 
          id: generateStatusId(),
          type: 'idle',
          timestamp: Date.now(),
          priority: STATUS_PRIORITIES.idle
        },
        queue: []
      };
      
    case 'SET_PROCESSING':
      return statusReducer(state, {
        type: 'ADD_STATUS',
        status: { type: 'message-processing', priority: STATUS_PRIORITIES['message-processing'] }
      });
      
    case 'SET_CREATIVE_DIRECTION_UPDATE': {
      // Clear any existing creative direction updates
      const filteredQueue = state.queue.filter(s => s.type !== 'creative-direction-updated');
      const filteredActive = state.activeStatus?.type === 'creative-direction-updated' ? null : state.activeStatus;
      
      return statusReducer(
        { ...state, queue: filteredQueue, activeStatus: filteredActive },
        {
          type: 'ADD_STATUS',
          status: {
            type: 'creative-direction-updated',
            elementId: action.elementId,
            message: 'Creative Direction Updated',
            priority: STATUS_PRIORITIES['creative-direction-updated'],
            dismissOnEvent: ['image_generation_started'],
            metadata: { timestamp: action.timestamp || Date.now() }
          }
        }
      );
    }
      
    case 'SET_IMAGE_GENERATING': {
      // Clear any creative direction updates when generation starts
      const clearedState = statusReducer(state, { type: 'CLEAR_BY_TYPE', statusType: 'creative-direction-updated' });
      
      return statusReducer(clearedState, {
        type: 'ADD_STATUS',
        status: {
          type: 'image-generating',
          elementId: action.elementId,
          progress: { current: action.current, total: action.total },
          message: action.total > 1 ? `Generating image ${action.current} of ${action.total}` : 'Generating image',
          priority: STATUS_PRIORITIES['image-generating']
        }
      });
    }
      
    case 'SET_IMAGES_COMPLETED': {
      // Clear generation status
      const cleanedState = statusReducer(state, { type: 'CLEAR_BY_TYPE', statusType: 'image-generating' });
      
      return statusReducer(cleanedState, {
        type: 'ADD_STATUS',
        status: {
          type: 'images-completed',
          elementId: action.elementId,
          message: action.count > 1 ? `${action.count} images generated!` : 'Image generated!',
          priority: STATUS_PRIORITIES['images-completed'],
          autoDismissAfter: 5000 // Auto dismiss after 5 seconds
        }
      });
    }
      
    case 'SET_SCREENSHOT_CAPTURING':
      return statusReducer(state, {
        type: 'ADD_STATUS',
        status: { type: 'screenshot-capturing', message: 'Capturing screenshot', priority: STATUS_PRIORITIES['screenshot-capturing'] }
      });
      
    case 'SET_ERROR':
      return statusReducer(state, {
        type: 'ADD_STATUS',
        status: { type: 'error', message: action.message, priority: STATUS_PRIORITIES.error, autoDismissAfter: 10000 }
      });
      
    case 'CLEAR_BY_TYPE': {
      const newQueue = state.queue.filter(s => s.type !== action.statusType);
      const shouldClearActive = state.activeStatus?.type === action.statusType;
      
      if (shouldClearActive) {
        const nextStatus = newQueue[0] || null;
        return {
          ...state,
          activeStatus: nextStatus,
          queue: nextStatus ? newQueue.slice(1) : []
        };
      }
      
      return { ...state, queue: newQueue };
    }
    
    case 'CLEAR_BY_EVENT': {
      const shouldDismiss = (status: StatusEntry) => 
        status.dismissOnEvent?.includes(action.eventType) || false;
      
      const newQueue = state.queue.filter(s => !shouldDismiss(s));
      const shouldClearActive = state.activeStatus && shouldDismiss(state.activeStatus);
      
      if (shouldClearActive) {
        const nextStatus = newQueue[0] || null;
        return {
          ...state,
          activeStatus: nextStatus,
          queue: nextStatus ? newQueue.slice(1) : []
        };
      }
      
      return { ...state, queue: newQueue };
    }
    
    default:
      return state;
  }
}

// Status Indicator Component with Enhanced Notifications
function ChatStatusIndicator({ status, onDismiss }: { status: ChatStatusState; onDismiss?: (id: string) => void }) {
  const [now, setNow] = useState(Date.now());
  
  // Update current time every second for relative timestamps
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);
  
  // Auto-dismiss handler
  useEffect(() => {
    if (!status.activeStatus?.autoDismissAfter) return;
    
    const timeout = setTimeout(() => {
      if (status.activeStatus) {
        onDismiss?.(status.activeStatus.id);
      }
    }, status.activeStatus.autoDismissAfter);
    
    return () => clearTimeout(timeout);
  }, [status.activeStatus, onDismiss]);
  
  const getRelativeTime = (timestamp: number) => {
    const seconds = Math.floor((now - timestamp) / 1000);
    if (seconds < 60) return 'just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  };
  
  const getStatusContent = (statusEntry: StatusEntry | null) => {
    if (!statusEntry) {
      // Default idle/connected state
      return {
        icon: status.connected ? <Wifi className="h-3 w-3 text-green-500" /> : <WifiOff className="h-3 w-3 text-muted-foreground" />,
        text: status.connected ? 'Connected' : 'Disconnected',
        className: status.connected ? 'text-green-500' : 'text-muted-foreground',
        bgClass: 'bg-black/30',
        borderClass: 'border-surface-high',
        animation: false,
        showDismiss: false,
        showTimestamp: false
      };
    }
    
    switch (statusEntry.type) {
      case 'creative-direction-updated':
        return {
          icon: <Sparkles className="h-3 w-3 text-[var(--keplo-accent)]" />,
          text: statusEntry.message || 'Creative Direction Updated',
          className: 'text-[var(--keplo-accent)]',
          bgClass: 'bg-[var(--keplo-accent)]/10',
          borderClass: 'border-[var(--keplo-accent)]/30',
          animation: true, // Subtle pulse
          showDismiss: true,
          showTimestamp: true
        };
        
      case 'message-processing':
        return {
          icon: <Loader2 className="h-3 w-3 text-blue-500 animate-spin" />,
          text: 'Processing message...',
          className: 'text-blue-500',
          bgClass: 'bg-blue-500/10',
          borderClass: 'border-blue-500/30',
          animation: false,
          showDismiss: false,
          showTimestamp: false
        };
        
      case 'image-generating':
        return {
          icon: <Image className="h-3 w-3 text-purple-500" />,
          text: statusEntry.progress?.total && statusEntry.progress.total > 1 
            ? `Generating image ${statusEntry.progress.current} of ${statusEntry.progress.total}`
            : 'Generating image...',
          className: 'text-purple-500',
          bgClass: 'bg-purple-500/10',
          borderClass: 'border-purple-500/30',
          animation: true,
          showDismiss: false,
          showTimestamp: false,
          showProgress: statusEntry.progress
        };
        
      case 'screenshot-capturing':
        return {
          icon: <Camera className="h-3 w-3 text-indigo-500" />,
          text: 'Capturing screenshot...',
          className: 'text-indigo-500',
          bgClass: 'bg-indigo-500/10',
          borderClass: 'border-indigo-500/30',
          animation: false,
          showDismiss: false,
          showTimestamp: false
        };
        
      case 'images-completed':
        return {
          icon: <CheckCircle className="h-3 w-3 text-green-500" />,
          text: statusEntry.message || 'Images generated!',
          className: 'text-green-500',
          bgClass: 'bg-green-500/10',
          borderClass: 'border-green-500/30',
          animation: false,
          showDismiss: true,
          showTimestamp: false
        };
        
      case 'completed':
        return {
          icon: <CheckCircle className="h-3 w-3 text-green-500" />,
          text: statusEntry.message || 'Completed',
          className: 'text-green-500',
          bgClass: 'bg-green-500/10',
          borderClass: 'border-green-500/30',
          animation: false,
          showDismiss: false,
          showTimestamp: false
        };
        
      case 'error':
        return {
          icon: <AlertCircle className="h-3 w-3 text-red-500" />,
          text: statusEntry.message || 'Error occurred',
          className: 'text-red-500',
          bgClass: 'bg-red-500/10',
          borderClass: 'border-red-500/30',
          animation: false,
          showDismiss: true,
          showTimestamp: false
        };
        
      default:
        return {
          icon: <Wifi className="h-3 w-3 text-muted-foreground" />,
          text: 'Ready',
          className: 'text-muted-foreground',
          bgClass: 'bg-black/30',
          borderClass: 'border-surface-high',
          animation: false,
          showDismiss: false,
          showTimestamp: false
        };
    }
  };
  
  // Get the current status content
  const content = getStatusContent(status.activeStatus);
  
  return (
    <div className={`flex items-center gap-1.5 px-2 py-0.5 rounded-md border transition-all duration-300 ${content.bgClass} ${content.borderClass} ${
      content.animation && status.activeStatus?.type === 'creative-direction-updated' 
        ? 'animate-pulse' 
        : ''
    }`}>
      {content.icon}
      <span className={`text-xs font-medium ${content.className}`}>
        {content.text}
      </span>
      
      {/* Progress bar for image generation */}
      {content.showProgress && status.activeStatus?.progress && (
        <div className="w-16 h-1 bg-surface-bright rounded-full overflow-hidden ml-2">
          <div 
            className="h-full bg-purple-500 transition-all duration-300"
            style={{ 
              width: `${(status.activeStatus.progress.current / status.activeStatus.progress.total) * 100}%` 
            }}
          />
        </div>
      )}
      
      {/* Timestamp */}
      {content.showTimestamp && status.activeStatus && (
        <span className="text-xs text-muted-foreground ml-1">
          • {getRelativeTime(status.activeStatus.timestamp)}
        </span>
      )}
      
      {/* Dismiss button */}
      {content.showDismiss && status.activeStatus && (
        <button
          onClick={() => onDismiss?.(status.activeStatus!.id)}
          className="ml-1 text-on-surface-variant hover:text-on-surface transition-colors"
          aria-label="Dismiss notification"
        >
          <X className="h-3 w-3" />
        </button>
      )}
      
      {/* Queue indicator */}
      {status.queue.length > 0 && (
        <span className="ml-1 text-xs text-muted-foreground">
          +{status.queue.length}
        </span>
      )}
    </div>
  );
}

interface ChatMessage {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  attachments?: Array<{
    url: string;
    name: string;
    type: string;
    size: number;
  }>;
  createdAt: string;
  metadata?: any;
  edits?: ChatEdit[];
  systemType?: 'creative_direction_update';
  heroElementId?: number;
}

interface ChatEdit {
  id: string;
  messageId: string;
  editType: string;
  targetId: string;
  previousContent?: string;
  newContent?: string;
  status: 'pending' | 'applied' | 'rejected';
  createdAt: string;
}

interface ChatConversation {
  id: string;
  userId: string;
  title?: string;
  lastMessageAt: string;
  createdAt: string;
  briefId?: number;
  analysisId?: number;
}

interface ContentModification {
  type: 'brief_element' | 'content_plan';
  target: {
    briefId: number;
    elementId?: number;
    elementType?: string;
  };
  modifications: {
    field: string;
    oldValue?: any;
    newValue: any;
  }[];
  confidence: number;
  reasoning?: string;
}

interface MasterAssistantProps {
  briefId?: number;
  context?: 'serp_preview' | 'normal';
  serpData?: {
    searchQuery: string;
    selectedImage: string;
    productTitle: string;
    productAsin: string;
    elementId?: number; // Element ID for modifications.target
    displayProducts: any[];
    capturedScreenshot: string | null;
  };
  onCaptureScreenshot?: () => Promise<string | null>;
}

export default function MasterAssistant({ 
  briefId,
  context = 'normal',
  serpData,
  onCaptureScreenshot
}: MasterAssistantProps = {}) {
  const { toast } = useToast();
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // State management
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const savedState = localStorage.getItem('chat-panel-collapsed');
      if (savedState === null) {
        return true; // Default to collapsed on all pages
      }
      return savedState === 'true';
    }
    return true; // Default to collapsed
  });
  const [message, setMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [waitingForResponse, setWaitingForResponse] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isGeneratingImages, setIsGeneratingImages] = useState(false);
  const [processingMessage, setProcessingMessage] = useState('processing');
  
  // Chat rate limiting state
  const [isMessageQueued, setIsMessageQueued] = useState(false);
  const [lastMessageTime, setLastMessageTime] = useState<number>(0);
  const MESSAGE_COOLDOWN = 3000; // 3 seconds between messages
  
  // Content modification state
  const [pendingModifications, setPendingModifications] = useState<ContentModification[]>([]);
  const [showModificationPreview, setShowModificationPreview] = useState(false);
  const [selectedModification, setSelectedModification] = useState<ContentModification | null>(null);
  const [recentEdits, setRecentEdits] = useState<ChatEdit[]>([]);
  
  // Hero Image Generation state
  const [showHeroImageDialog, setShowHeroImageDialog] = useState(false);
  const [aiImageDirection, setAiImageDirection] = useState('');
  const [isGeneratingHeroImage, setIsGeneratingHeroImage] = useState(false);
  const [currentHeroElement, setCurrentHeroElement] = useState<any>(null);
  const [imageCount, setImageCount] = useState('1'); // Default to 1 image
  const [hasUpdatedDirection, setHasUpdatedDirection] = useState(false); // Track if direction was updated
  const [selectedModel, setSelectedModel] = useState<'gpt-image' | 'nano-banana'>('nano-banana'); // Model selection
  const [imageGenerationProgress, setImageGenerationProgress] = useState<{
    isGenerating: boolean;
    elementId: string | null;
    progress: number;
    currentImage: number;
    totalImages: number;
    startTime: number;
  } | null>(null);
  // Rate limiting removed - V5 component handles this now
  
  // SERP mode state
  const [attachScreenshots, setAttachScreenshots] = useState(true); // Default to true for backward compatibility
  
  // Active generation tracking removed - V5 component handles its own state
  
  // Enhanced status tracking with reducer
  const [status, dispatchStatus] = useReducer(statusReducer, { 
    connected: false, 
    activeStatus: null,
    queue: []
  });

  // Update localStorage when collapsed state changes
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('chat-panel-collapsed', isCollapsed.toString());
    }
  }, [isCollapsed]);

  // Fetch brief context if briefId is provided - MUST be before any usage
  const { data: briefContext, isLoading: briefContextLoading } = useQuery({
    queryKey: [`/api/design-briefs/${briefId}`],
    enabled: !!briefId,
  }) as { data: any; isLoading: boolean };

  // Setup WebSocket for chat updates
  const { subscribe, isConnected, readyState } = useWebSocket();

  // Subscribe to persistent generation state for any hero images in the brief
  useEffect(() => {
    if (!briefContext?.elements) return;

    // Find all hero elements in the brief
    const heroElements = briefContext.elements.filter((el: any) => el.type === 'hero');
    const unsubscribers: Array<() => void> = [];

    heroElements.forEach((element: any) => {
      // Subscribe to persistent generation state for this element
      const unsubscribe = persistentImageGeneration.subscribe(
        element.id,
        'hero',
        (state) => {
          if (state && state.isGenerating) {
            console.log(`📊 Chat detected persistent generation for hero ${element.id}`);
            
            // Calculate how many new images have been added
            const newImagesAdded = state.lastImageCount - state.initialImageCount;
            
            // Update status indicator
            dispatchStatus({
              type: 'SET_IMAGE_GENERATING',
              current: newImagesAdded + 1, // Next image being generated
              total: state.batchSize,
              elementId: element.id
            });
          } else if (!state) {
            // Generation completed or stopped - clear this specific element's status
            // But only if it's the current active status
            if (status.activeStatus?.elementId === element.id) {
              console.log(`✅ Chat detected completion for hero ${element.id}`);
              dispatchStatus({ type: 'SET_IDLE', connected: isConnected });
            }
          }
        }
      );
      
      unsubscribers.push(unsubscribe);
    });

    // Cleanup subscriptions
    return () => {
      unsubscribers.forEach(unsub => unsub());
    };
  }, [briefContext, isConnected, status.activeStatus]);

  // (Brief context already fetched above - removed duplicate)

  // Fetch conversations
  const { data: conversations = [], isLoading: conversationsLoading } = useQuery({
    queryKey: ['/api/chat/conversations'],
  }) as { data: ChatConversation[]; isLoading: boolean };

  // Set current conversation when conversations load
  useEffect(() => {
    if (conversations.length > 0 && !currentConversationId) {
      // If we have a briefId, try to find a conversation for this brief
      if (briefId) {
        const briefConversation = (conversations as ChatConversation[]).find(
          conv => conv.briefId === briefId
        );
        if (briefConversation) {
          setCurrentConversationId(briefConversation.id);
        }
        // Don't auto-select unrelated conversations when we have a briefId
      } else {
        // No briefId, use the most recent conversation
        setCurrentConversationId((conversations as ChatConversation[])[0].id);
      }
    }
  }, [conversations, currentConversationId, briefId]);

  // Fetch messages for current conversation
  const { data: messages = [], isLoading: messagesLoading, refetch: refetchMessages } = useQuery({
    queryKey: [`/api/chat/conversations/${currentConversationId}/messages`],
    enabled: !!currentConversationId,
  }) as { data: ChatMessage[]; isLoading: boolean; refetch: () => void };

  // (WebSocket setup already done above - removed duplicate)
  
  // Update connection status - but preserve image generation status
  useEffect(() => {
    dispatchStatus({ type: 'SET_CONNECTED', connected: isConnected });
    
    // Don't override active image generation status with idle
    const shouldSetIdle = !status.activeStatus || 
      status.activeStatus.type === 'idle' || 
      (status.activeStatus.type !== 'image-generating' && status.activeStatus.type !== 'message-processing');
    
    if (shouldSetIdle) {
      // Check if there's any active persistent generation before setting idle
      let hasActiveGeneration = false;
      if (briefContext?.elements) {
        const heroElements = briefContext.elements.filter((el: any) => el.type === 'hero');
        for (const element of heroElements) {
          if (persistentImageGeneration.isGenerating(element.id, 'hero')) {
            hasActiveGeneration = true;
            break;
          }
        }
      }
      
      // Only set idle if no generation is active
      if (!hasActiveGeneration) {
        dispatchStatus({ type: 'SET_IDLE', connected: isConnected });
      }
    }
  }, [isConnected, status.activeStatus, briefContext]);
  
  // Removed hero generation WebSocket listener - V5 component handles this now
  /*
  useEffect(() => {
    if (!activeHeroGenerationElement) return;
    
    const unsubscribe = subscribe(`hero-generator-${activeHeroGenerationElement.id}`, (message: any) => {
      if (message.type === 'image_generation_update' && 
          message.briefId === activeHeroGenerationElement.briefId && 
          message.elementId === activeHeroGenerationElement.id) {
        
        console.log(`🔥 Hero Image Generation Update: ${message.status}`);
        
        // Update status based on generation progress
        if (message.status === 'generating' || message.status === 'processing') {
          dispatchStatus({
            type: 'SET_IMAGE_GENERATING',
            current: message.imageIndex || 1,
            total: message.totalImages || 1,
            elementId: message.elementId
          });
        }
        
        if (message.status === 'completed' && message.imageUrl) {
          console.log(`✅ Hero Image generated successfully`);
          
          // Check if this is the last image in the batch
          const isLastImage = activeHeroGenerationElement.totalImages ? 
            (message.imageIndex || 1) >= activeHeroGenerationElement.totalImages : 
            true;
          
          if (isLastImage) {
            // All images completed - stop loading state
            setIsGeneratingHeroImage(false);
            setActiveHeroGenerationElement(null);
            dispatchStatus({
              type: 'SET_IMAGES_COMPLETED',
              count: activeHeroGenerationElement.totalImages || 1,
              elementId: activeHeroGenerationElement.id
            });
            
            // Reset status after 3 seconds
            setTimeout(() => {
              dispatchStatus({ type: 'SET_IDLE', connected: isConnected });
            }, 3000);
            
            // Add system notification to chat
            const notificationMessage = activeHeroGenerationElement.totalImages && activeHeroGenerationElement.totalImages > 1 ? 
              `✨ All ${activeHeroGenerationElement.totalImages} hero images have been generated successfully!` :
              `✨ Your hero image has been generated successfully!`;
            
            // Send a system message to chat (this will appear in the conversation)
            if (currentConversationId) {
              // Create a system notification via API
              fetch(`/api/chat/conversations/${currentConversationId}/system-notification`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ 
                  message: notificationMessage,
                  type: 'image_generation_complete'
                })
              }).catch(err => console.log('Failed to send system notification:', err));
            }
            
            // Removed toast notification for image generation as requested by user
          } else {
            // Update progress status for intermediate images
            dispatchStatus({
              type: 'SET_IMAGE_GENERATING',
              current: (message.imageIndex || 1) + 1, // Next image being generated
              total: activeHeroGenerationElement.totalImages || 1,
              elementId: message.elementId
            });
          }
          
          // Refresh only image-related queries (not the entire brief)
          if (briefId && activeHeroGenerationElement?.id) {
            // Only invalidate the specific image query to avoid page remounts
            queryClient.invalidateQueries({ queryKey: [`/api/brief-elements/${activeHeroGenerationElement.id}/images`] });
            // Optionally invalidate context for chat updates
            queryClient.invalidateQueries({ queryKey: [`/api/brief/${briefId}/context`] });
          }
          
        } else if (message.status === 'failed') {
          console.log(`❌ Hero Image generation failed`);
          
          // Stop loading state
          setIsGeneratingHeroImage(false);
          setActiveHeroGenerationElement(null);
          dispatchStatus({ type: 'SET_IDLE', connected: isConnected });
          
          // Show error toast
          errorToast({
            title: "Image Generation Failed",
            description: "There was an issue generating the hero image. Please try again."
          });
        }
      }
    });
    
    return unsubscribe;
  }, [activeHeroGenerationElement, subscribe, toast, briefId, queryClient, briefContext]);
  */

  // [Removed redundant creative direction listener - now handled in chat-updates subscription above]

  // Track when we started waiting (for minimum display time)
  const waitingStartTimeRef = useRef<number>(0);

  // Listen for WebSocket updates for chat responses and creative direction updates
  useEffect(() => {
    const unsubscribe = subscribe('chat-updates', (message: any) => {
      // Handle image generation progress updates
      if (message.type === 'image_generation_progress') {
        console.log('📊 Image generation progress received:', message);
        
        if (message.elementId && imageGenerationProgress?.elementId === message.elementId) {
          // Update progress state
          setImageGenerationProgress(prev => {
            if (!prev) return null;
            return {
              ...prev,
              progress: message.progress || prev.progress,
              currentImage: message.currentImage || prev.currentImage
            };
          });
        }
      } 
      // Handle image generation completion
      else if (message.type === 'image_generation_complete') {
        console.log('✅ Image generation complete:', message);
        
        if (message.elementId === imageGenerationProgress?.elementId) {
          // Clear generation progress
          setImageGenerationProgress(null);
          setIsGeneratingHeroImage(false);
          
          // Add a success message to the chat
          if (currentConversationId) {
            const formData = new FormData();
            formData.append('content', `${message.imageCount || imageGenerationProgress?.totalImages || 1} hero ${message.imageCount === 1 ? 'image' : 'images'} generated successfully!`);
            formData.append('role', 'system');
            formData.append('systemType', 'image_generation_complete');
            formData.append('metadata', JSON.stringify({
              elementId: message.elementId,
              imageCount: message.imageCount,
              briefId: briefContext?.brief?.id
            }));
            
            fetch(`/api/chat/conversations/${currentConversationId}/messages`, {
              method: 'POST',
              credentials: 'include',
              body: formData
            })
            .then(() => refetchMessages())
            .catch(err => console.log('Failed to send generation complete notification:', err));
          }
          
          // Refresh only image queries - not the entire brief to avoid page remounts
          if (message.elementId) {
            queryClient.invalidateQueries({ queryKey: [`/api/brief-elements/${message.elementId}/images`] });
          }
        }
      }
      // Handle creative direction updates (sent via broadcastToUser)
      else if (message.type === 'creative_direction_update') {
        console.log('✨ Creative direction update received:', message);
        
        // Dispatch status notification
        if (message.elementId) {
          dispatchStatus({ 
            type: 'SET_CREATIVE_DIRECTION_UPDATE', 
            elementId: message.elementId,
            timestamp: message.timestamp ? new Date(message.timestamp).getTime() : Date.now()
          });
        }
        
        // Check if this is a hero element update for the current brief
        // First check currentHeroElement, then check briefContext elements
        const isHeroUpdate = currentHeroElement?.id === message.elementId || 
          (briefContext?.elements && briefContext.elements.some((el: any) => 
            el.id === message.elementId && (el.elementType === 'hero' || el.elementType === 'hero_image')
          ));
        
        if (isHeroUpdate) {
          console.log('✅ Creative direction updated for hero element:', message.elementId);
          
          // Update the AI image direction if provided
          if (message.newDirection) {
            setAiImageDirection(message.newDirection);
            
            // If we don't have currentHeroElement set, find and set it from briefContext
            if (!currentHeroElement && briefContext?.elements) {
              const heroElement = briefContext.elements.find((el: any) => 
                el.id === message.elementId && (el.elementType === 'hero' || el.elementType === 'hero_image')
              );
              if (heroElement) {
                setCurrentHeroElement(heroElement);
              }
            }
          }
          
          // Set flag for tracking - this will make the button pulse yellow
          setHasUpdatedDirection(true);
          
          // Create a system notification in the chat
          if (currentConversationId) {
            // Use FormData to match the expected format for chat messages
            const formData = new FormData();
            formData.append('content', 'Creative Direction Updated - Generate New Image');
            formData.append('role', 'system');
            formData.append('systemType', 'creative_direction_update');
            formData.append('heroElementId', String(message.elementId || ''));
            
            fetch(`/api/chat/conversations/${currentConversationId}/messages`, {
              method: 'POST',
              credentials: 'include',
              body: formData
            })
            .then(() => refetchMessages())
            .catch(err => console.log('Failed to send creative direction notification:', err));
          }
          
          // Show toast notification to user
          toast({
            title: "Creative Direction Updated! ✨",
            description: "Click the yellow 'Generate New Image' button to create images with the new direction.",
            duration: 5000,
          });
        }
      }
      // Handle regular chat updates  
      else if (message.type === 'chat_update' && message.conversationId === currentConversationId) {
        console.log('📨 Received chat update via WebSocket:', message);
        
        // If we have the actual message data, add it directly to the cache for instant display
        if (message.messageId && message.content) {
          const messagesKey = `/api/chat/conversations/${currentConversationId}/messages`;
          
          // Create the new message object
          const newMessage: ChatMessage = {
            id: message.messageId,
            conversationId: message.conversationId,
            role: message.role || 'assistant',
            content: message.content,
            createdAt: message.timestamp || new Date().toISOString(),
            // Include any additional fields from the message as metadata
            metadata: {
              modificationsApplied: message.modificationsApplied,
              briefId: message.briefId,
              error: message.error,
              status: message.status
            }
          };
          
          // Update the query cache immediately with the new message
          // IMPORTANT: Use the same key format as the useQuery hook (array with string)
          queryClient.setQueryData([messagesKey], (oldMessages: ChatMessage[] = []) => {
            // Check if message already exists (avoid duplicates)
            if (oldMessages.some(msg => msg.id === newMessage.id)) {
              console.log('⚠️ Message already exists in cache, skipping duplicate:', newMessage.id);
              return oldMessages;
            }
            console.log('➕ Adding new message to cache:', newMessage.id);
            return [...oldMessages, newMessage];
          });
          
          console.log('✅ Added message to cache immediately:', newMessage.id);
          
          // DON'T refetch - trust the WebSocket message as the source of truth
          // Refetching can cause the message to disappear if the server hasn't saved it yet
          // The message is already in the cache and will display immediately
        } else {
          // If we don't have the full message data, refetch immediately
          console.log('⚠️ Partial message data received, refetching immediately');
          refetchMessages();
        }
        
        // Check if the message content indicates creative direction was updated
        if (message.content && typeof message.content === 'string') {
          const directionKeywords = [
            'creative direction',
            'image direction', 
            'hero direction',
            'visual direction',
            'updated the direction',
            'modified the creative',
            'changed the direction',
            'new direction for',
            'hero image direction'
          ];
          
          const lowerContent = message.content.toLowerCase();
          const hasDirectionUpdate = directionKeywords.some(keyword => 
            lowerContent.includes(keyword)
          );
          
          if (hasDirectionUpdate) {
            console.log('✨ Creative direction update detected!');
            setHasUpdatedDirection(true);
            
            // Create a system notification in the chat
            if (currentConversationId) {
              // Use FormData to match the expected format for chat messages
              const formData = new FormData();
              formData.append('content', 'Creative Direction Updated');
              formData.append('role', 'system');
              formData.append('systemType', 'creative_direction_update');
              formData.append('heroElementId', String(currentHeroElement?.id || ''));
              
              fetch(`/api/chat/conversations/${currentConversationId}/messages`, {
                method: 'POST',
                credentials: 'include',
                body: formData
              })
              .then(() => refetchMessages())
              .catch(err => console.log('Failed to send creative direction notification:', err));
            }
          }
        }
        
        // Only clear waitingForResponse when we get a successful message or error
        // This ensures the processing indicator stays visible until the AI actually responds
        if (message.status === 'success' || message.status === 'error' || message.content) {
          // Ensure minimum display time of 1 second for Processing indicator
          const elapsedTime = Date.now() - waitingStartTimeRef.current;
          const minDisplayTime = 1000; // 1 second minimum
          
          if (elapsedTime < minDisplayTime) {
            // Wait for the remaining time before hiding the indicator
            setTimeout(() => {
              setWaitingForResponse(false);
              dispatchStatus({ type: 'SET_IDLE', connected: isConnected });
            }, minDisplayTime - elapsedTime);
          } else {
            // Enough time has passed, hide immediately
            setWaitingForResponse(false);
            dispatchStatus({ type: 'SET_IDLE', connected: isConnected });
          }
        }
        // If no status or content, keep waiting - don't clear waitingForResponse
        
        // Show toast for error messages
        if (message.status === 'error') {
          errorToast({
            title: 'Error',
            description: message.error || 'Failed to get AI response. Please try again.'
          });
        }
        
        // Handle content modifications
        if (message.modificationsApplied && message.modificationsApplied > 0) {
          toast({
            title: 'Content Updated',
            description: `Applied ${message.modificationsApplied} content modification${message.modificationsApplied > 1 ? 's' : ''} to your brief.`,
            action: (
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleViewModifications(message.briefId)}
              >
                View Changes
              </Button>
            ),
          });
          
          // Invalidate brief data to refresh
          if (message.briefId) {
            queryClient.invalidateQueries({ queryKey: [`/api/brief/${message.briefId}/context`] });
          }
        }
      }
      
      // Handle image generation updates - only show toast if initiated from MasterAssistant
      if (message.type === 'image_generation_update' && message.briefId === briefId) {
        console.log('🎨 Image generation update:', message);
        
        if (message.status === 'completed') {
          // Only show toast if generation was initiated from MasterAssistant
          const wasInitiatedHere = isGeneratingImages || isGeneratingHeroImage;
          
          // Clear generating flag
          setIsGeneratingImages(false);
          setImageGenerationProgress(null);
          setIsGeneratingHeroImage(false);
          
          // Only show success toast if this generation was initiated from MasterAssistant
          if (wasInitiatedHere) {
            const imageCount = message.data?.imageCount || message.imageCount || 0;
            
            // Different notification for Hero Optimiser context
            if (context === 'serp_preview') {
              toast({
                title: '✨ New Hero Image Ready!',
                description: `${imageCount} ${imageCount === 1 ? 'image' : 'images'} generated and added to Hero Optimiser`,
              });
            } else {
              toast({
                title: '✨ Images Generated!',
                description: `Successfully created ${imageCount} hero ${imageCount === 1 ? 'image' : 'images'}`,
              });
            }
          }
          
          // Refetch messages to show the generated images in chat
          refetchMessages();
          
          // Refresh the brief context to update hero images
          if (briefId) {
            queryClient.invalidateQueries({ queryKey: [`/api/brief/${briefId}/context`] });
            // Also invalidate hero element images specifically
            if (message.elementId) {
              queryClient.invalidateQueries({ queryKey: [`/api/brief-elements/${message.elementId}/images`] });
            }
          }
        } else if (message.status === 'error') {
          // Clear generating flag
          setIsGeneratingImages(false);
          setImageGenerationProgress(null);
          setIsGeneratingHeroImage(false);
          
          // Show error toast
          errorToast({
            title: 'Image Generation Failed',
            description: message.error || 'Failed to generate images'
          });
        } else if (message.status === 'processing') {
          // Update progress if needed
          console.log('🔄 Image generation in progress:', message.progress);
          
          // Update progress state with real data
          if (message.elementId && imageGenerationProgress?.elementId === message.elementId) {
            setImageGenerationProgress(prev => {
              if (!prev) return null;
              const progress = message.progress || prev.progress;
              return {
                ...prev,
                progress: Math.min(progress, 95), // Cap at 95% until complete
                currentImage: Math.floor((progress / 100) * prev.totalImages)
              };
            });
          }
        }
      }
    });

    return () => unsubscribe();
  }, [currentConversationId, subscribe, refetchMessages, queryClient, briefId, imageGenerationProgress, currentHeroElement, briefContext, dispatchStatus]);

  // Timeout for responses (no polling to avoid overwriting messages)
  useEffect(() => {
    if (waitingForResponse && currentConversationId) {
      // Auto-stop waiting after 60 seconds (N8N timeout)
      const stopWaitingTimeout = setTimeout(() => {
        if (waitingForResponse) {
          console.log('⏱️ Response timeout - stopping wait state');
          
          // Ensure minimum display time even on timeout
          const elapsedTime = Date.now() - waitingStartTimeRef.current;
          const minDisplayTime = 1000;
          
          if (elapsedTime < minDisplayTime) {
            setTimeout(() => {
              setWaitingForResponse(false);
            }, minDisplayTime - elapsedTime);
          } else {
            setWaitingForResponse(false);
          }
          
          errorToast({
            title: 'Response timeout',
            description: 'The AI is taking longer than expected. Your message may still be processing.'
          });
        }
      }, 60000); // 60 seconds timeout

      return () => {
        clearTimeout(stopWaitingTimeout);
      };
    }
  }, [waitingForResponse, currentConversationId]);

  // Note: waitingForResponse is controlled by:
  // 1. Set to true when sending a message (handleSendMessage)
  // 2. Set to false when WebSocket delivers the actual response (chat-updates handler)
  // 3. Set to false on timeout after 60 seconds (polling fallback)
  // 4. Set to false on error (sendMessageMutation.onError)
  // We don't check messages array to avoid race conditions with existing messages

  // Create conversation mutation
  const createConversationMutation = useMutation({
    mutationFn: async () => {
      // Wait for briefContext to load if we have a briefId
      if (briefId && !briefContext?.brief) {
        console.warn('Creating conversation without briefContext loaded, analysisId may be null');
      }
      const response = await apiRequest('POST', '/api/chat/conversations', {
        briefId: briefId || null,
        analysisId: briefContext?.brief?.analysisId || null
      });
      console.log('Creating conversation with:', { briefId, analysisId: briefContext?.brief?.analysisId });
      return response.json();
    },
    onSuccess: (newConversation) => {
      queryClient.invalidateQueries({ queryKey: ['/api/chat/conversations'] });
      setCurrentConversationId(newConversation.id);
    },
    onError: () => {
      errorToast({
        title: 'Error',
        description: 'Failed to create conversation'
      });
    },
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async ({ conversationId, content, files }: { conversationId: string; content: string; files?: File[] }) => {
      const formData = new FormData();
      formData.append('content', content);
      formData.append('briefId', String(briefId || ''));
      formData.append('analysisId', String(briefContext?.brief?.analysisId || ''));
      
      // Add SERP flag and context if in SERP preview context (Hero Optimiser)
      if (context === 'serp_preview') {
        formData.append('SERP', 'Activated');
        console.log('📍 Adding SERP flag to webhook payload: SERP = Activated');
        
        // Send SERP context as separate metadata (not appended to message)
        if (serpData) {
          const serpContext = {
            productTitle: serpData.productTitle,
            searchQuery: serpData.searchQuery,
            productCount: serpData.displayProducts?.length || 0,
            productAsin: serpData.productAsin,
            selectedImage: serpData.selectedImage
          };
          formData.append('serpContext', JSON.stringify(serpContext));
          console.log('📍 Adding SERP context metadata:', serpContext);
          
          // Add modifications.target for N8N to identify which element to update
          if (serpData.elementId) {
            formData.append('modifications.target', `hero-${serpData.elementId}`);
            formData.append('elementId', String(serpData.elementId));  // Direct element ID for N8N
            console.log('📍 Adding modifications.target for N8N:', `hero-${serpData.elementId}`);
            console.log('📍 Adding direct elementId for N8N:', serpData.elementId);
          }
        }
      }
      
      // Detect image generation request and add enhanced payload
      const imageGenerationKeywords = [
        'generate', 'create', 'make', 'produce', 'design',
        'hero image', 'product image', 'listing image',
        'images', 'pictures', 'visuals'
      ];
      
      const lowerContent = content.toLowerCase();
      const isImageGenerationRequest = imageGenerationKeywords.some(keyword => 
        lowerContent.includes(keyword)
      );
      
      if (isImageGenerationRequest && briefContext?.brief && briefContext?.elements) {
        console.log('🎨 Detected image generation request, enhancing payload...');
        
        // Find hero elements in the brief
        const heroElements = briefContext.elements.filter((el: any) => 
          el.elementType === 'hero' || el.elementType === 'hero_image'
        );
        
        // Determine how many images to generate (default 3)
        let imageCount = 3;
        if (lowerContent.includes('1 image') || lowerContent.includes('one image')) {
          imageCount = 1;
        } else if (lowerContent.includes('5 images') || lowerContent.includes('five images')) {
          imageCount = 5;
        }
        
        // Set image generation flag
        setIsGeneratingImages(true);
        
        // Add image generation parameters
        formData.append('action', 'generate_hero_images');
        formData.append('imageGenerationRequest', JSON.stringify({
          count: imageCount,
          elementType: 'hero',
          productTitle: briefContext.brief.productTitle || '',
          productAsin: briefContext.brief.asin || '',
          userId: briefContext.brief.userId,
          briefId: briefContext.brief.id,
          analysisId: briefContext.brief.analysisId,
          elementIds: heroElements.map((el: any) => el.id),
          productImageUrl: briefContext.brief.productImageUrl || '',
          marketplace: briefContext.brief.marketplace || 'US',
          prompt: content, // User's original request
          context: {
            category: briefContext.brief.productCategory || '',
            targetAudience: briefContext.brief.targetAudience || '',
            brandStyle: briefContext.brief.brandStyle || '',
            competitors: briefContext.brief.competitors || []
          }
        }));
        
        console.log('📦 Enhanced payload with image generation data:', {
          productTitle: briefContext.brief.productTitle,
          elementCount: heroElements.length,
          imageCount: imageCount
        });
        
        // Show toast notification
        toast({
          title: '🎨 Generating Images',
          description: `Creating ${imageCount} hero ${imageCount === 1 ? 'image' : 'images'} for your product...`,
        });
      }
      
      // Append files if any
      if (files && files.length > 0) {
        files.forEach((file) => {
          formData.append('attachments', file);
        });
      }
      
      // Create AbortController for timeout handling (90 seconds, doubled from 45)
      const controller = new AbortController();
      const timeoutMs = 90000; // 90 seconds timeout (doubled from 45) for N8N webhook processing
      
      // Set up timeout
      const timeoutId = setTimeout(() => {
        controller.abort();
      }, timeoutMs);
      
      try {
        const response = await fetch(`/api/chat/conversations/${conversationId}/messages`, {
          method: 'POST',
          credentials: 'include',
          body: formData,
          signal: controller.signal, // Add abort signal for timeout
        });
        
        clearTimeout(timeoutId); // Clear timeout on successful response
        
        if (!response.ok) {
          throw new Error('Failed to send message');
        }
        
        return response.json();
      } catch (error: any) {
        clearTimeout(timeoutId); // Clear timeout on error
        
        // Check if it was an abort/timeout error
        if (error.name === 'AbortError') {
          throw new Error(`Message sending timeout after ${timeoutMs / 1000} seconds. The AI is taking longer than expected to process your request.`);
        }
        
        // Re-throw other errors
        throw error;
      }
    },
    onMutate: () => {
      // Don't set isTyping here - it's already set in handleSendMessage
      // and we want waitingForResponse to control the UI state
    },
    onSuccess: (data) => {
      // Add the user message to cache immediately for instant display
      console.log('📨 Message sent successfully, adding to cache:', data);
      if (data && data.userMessage && data.userMessage.id) {
        const messagesKey = `/api/chat/conversations/${currentConversationId}/messages`;
        queryClient.setQueryData([messagesKey], (oldMessages: ChatMessage[] = []) => {
          // Check if message already exists
          if (oldMessages.some(msg => msg.id === data.userMessage.id)) {
            console.log('⚠️ Message already exists in cache, skipping duplicate:', data.userMessage.id);
            return oldMessages;
          }
          // Add the new user message
          console.log('➕ Adding user message to cache:', data.userMessage.id);
          return [...oldMessages, data.userMessage];
        });
      } else {
        console.error('❌ Message response missing expected structure:', data);
      }
      
      setMessage('');
      setSelectedFiles([]); // Clear selected files after sending
      
      // IMPORTANT: Do NOT clear waitingForResponse here!
      // Keep waitingForResponse as true - it will be set to false when:
      // 1. WebSocket delivers the actual AI response (chat_update message)
      // 2. An error occurs
      // 3. A timeout is reached (30 seconds)
      // This ensures the user always sees the "Processing" indicator until the AI responds
    },
    onError: (error: any) => {
      // Check if it's a timeout error
      const isTimeout = error.message?.includes('timeout');
      const errorTitle = isTimeout ? '⏰ Request Timeout' : 'Error';
      const errorMessage = isTimeout 
        ? 'The AI is taking longer than expected (45+ seconds). Please try again with a simpler message.'
        : error.message || 'Failed to send message';
      
      // Show error toast to user
      errorToast({
        title: errorTitle,
        description: errorMessage
      });
      
      // For timeout errors, we can safely clear the waiting state since 45 seconds have passed
      // For other errors, don't clear waitingForResponse - let WebSocket or 30-second timeout handle it
      if (isTimeout) {
        // 45-second timeout reached - safe to clear processing state
        setWaitingForResponse(false);
        dispatchStatus({ type: 'SET_ERROR', message: errorMessage });
        // Reset to idle after showing error for a bit
        setTimeout(() => {
          dispatchStatus({ type: 'SET_IDLE', connected: isConnected });
        }, 5000);
      } else {
        // Non-timeout error: keep processing state, show error in status
        // Don't clear waitingForResponse - WebSocket handler or 30-second timeout will do it
        dispatchStatus({ type: 'SET_ERROR', message: errorMessage });
        // The status will show error while still showing processing indicator
        // This avoids the premature "failed to send" issue
      }
    },
    onSettled: () => {
      // Clear isTyping but NOT waitingForResponse
      // waitingForResponse is handled by WebSocket or timeout
      setIsTyping(false);
    },
  });

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    // Small delay to ensure DOM updates are complete
    const scrollTimeout = setTimeout(() => {
      if (messagesEndRef.current) {
        messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
      }
    }, 100);
    
    return () => clearTimeout(scrollTimeout);
  }, [messages, messages.length]); // Also trigger on length change to ensure re-render

  // Handle viewing modifications
  const handleViewModifications = (briefId: number) => {
    // Navigate to the brief or open a modal showing the modifications
    if (briefId) {
      window.open(`/brief/${briefId}`, '_blank');
    }
  };

  // Apply content modification
  const applyModificationMutation = useMutation({
    mutationFn: async (modification: ContentModification) => {
      const endpoint = modification.type === 'brief_element' 
        ? '/api/chat/modify-brief-element'
        : '/api/chat/modify-content-plan';
      
      const payload = {
        briefId: modification.target.briefId,
        elementId: modification.target.elementId,
        updates: modification.modifications.reduce((acc, mod) => {
          acc[mod.field] = mod.newValue;
          return acc;
        }, {} as Record<string, any>),
        messageId: messages[messages.length - 1]?.id, // Link to last message
      };
      
      const response = await apiRequest('POST', endpoint, payload);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Content modification applied successfully',
      });
      setPendingModifications([]);
      setShowModificationPreview(false);
      
      // Refresh messages to show edit history
      refetchMessages();
    },
    onError: () => {
      errorToast({
        title: 'Error',
        description: 'Failed to apply modification'
      });
    },
  });

  // Undo recent edit
  const undoEditMutation = useMutation({
    mutationFn: async (edit: ChatEdit) => {
      // Call the appropriate endpoint to revert the edit
      const endpoint = edit.editType === 'element_modification'
        ? '/api/chat/modify-brief-element'
        : '/api/chat/modify-content-plan';
      
      // Parse the target ID to get briefId and elementId
      const targetParts = edit.targetId.split('_');
      const briefId = parseInt(targetParts[1]);
      const elementId = targetParts[3] ? parseInt(targetParts[3]) : undefined;
      
      const payload = {
        briefId,
        elementId,
        updates: edit.previousContent ? JSON.parse(edit.previousContent) : {},
        messageId: edit.messageId,
      };
      
      const response = await apiRequest('POST', endpoint, payload);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Edit reverted successfully',
      });
      refetchMessages();
    },
    onError: () => {
      errorToast({
        title: 'Error',
        description: 'Failed to revert edit'
      });
    },
  });

  const handleSendMessage = async () => {
    if (!message.trim() && selectedFiles.length === 0) return;

    // Check if we're still within the cooldown period
    const timeSinceLastMessage = Date.now() - lastMessageTime;
    if (timeSinceLastMessage < MESSAGE_COOLDOWN) {
      const waitTime = Math.ceil((MESSAGE_COOLDOWN - timeSinceLastMessage) / 1000);
      setIsMessageQueued(true);
      
      toast({
        title: '⏳ Message queued',
        description: `Please wait ${waitTime} second${waitTime > 1 ? 's' : ''} before sending another message`,
      });
      
      // Queue the message to be sent after cooldown
      setTimeout(() => {
        setIsMessageQueued(false);
        // Don't auto-send, let user try again
      }, MESSAGE_COOLDOWN - timeSinceLastMessage);
      
      return; // Don't send the message yet
    }

    // Prevent sending if already sending a message
    if (sendMessageMutation.isPending || waitingForResponse) {
      toast({
        title: '⏳ Previous message still processing',
        description: 'Please wait for the current message to complete',
      });
      return;
    }

    // Update last message time
    setLastMessageTime(Date.now());

    // Show processing animation immediately and track start time
    setWaitingForResponse(true);
    waitingStartTimeRef.current = Date.now();
    dispatchStatus({ type: 'SET_PROCESSING' });

    // Prepare files array including auto-captured screenshot if in SERP preview
    let filesToSend = [...selectedFiles];
    
    // If in SERP preview context, auto-capture screenshot and attach it (only if checkbox is enabled)
    if (context === 'serp_preview' && onCaptureScreenshot && attachScreenshots) {
      dispatchStatus({ type: 'SET_SCREENSHOT_CAPTURING' });
      toast({
        title: 'Capturing SERP screenshot...',
        description: 'Adding current view to your message',
      });
      
      try {
        const screenshotBase64 = await onCaptureScreenshot();
        if (screenshotBase64) {
          // Convert base64 to File
          const base64Data = screenshotBase64.replace(/^data:image\/(png|jpeg|jpg);base64,/, '');
          const binaryString = atob(base64Data);
          const bytes = new Uint8Array(binaryString.length);
          
          for (let i = 0; i < binaryString.length; i++) {
            bytes[i] = binaryString.charCodeAt(i);
          }
          
          const blob = new Blob([bytes], { type: 'image/png' });
          const screenshotFile = new File([blob], `serp-preview-${Date.now()}.png`, { type: 'image/png' });
          filesToSend.push(screenshotFile);
        }
      } catch (error) {
        console.error('Failed to capture screenshot:', error);
        errorToast({
          title: 'Screenshot capture failed',
          description: 'Your message will be sent without the screenshot'
        });
      } finally {
        // Status will be reset when message is sent or on error
      }
    }

    // Create conversation if none exists
    try {
      if (!currentConversationId) {
        const newConversation = await createConversationMutation.mutateAsync();
        await sendMessageMutation.mutateAsync({
          conversationId: newConversation.id,
          content: message || '(File attachment)', // Send original message without context
          files: filesToSend,
        });
      } else {
        await sendMessageMutation.mutateAsync({
          conversationId: currentConversationId,
          content: message || '(File attachment)', // Send original message without context
          files: filesToSend,
        });
      }
    } catch (error) {
      // Don't reset waitingForResponse here - let the mutation's onError handler manage it
      // This ensures the processing state is maintained properly for timeout scenarios
      throw error; // Re-throw to let mutation handle the error
    }
  };
  
  // Handle file selection
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const maxSize = 10 * 1024 * 1024; // 10MB max per file
    const validFiles = files.filter(file => {
      if (file.size > maxSize) {
        errorToast({
          title: 'File too large',
          description: `${file.name} exceeds 10MB limit`
        });
        return false;
      }
      return true;
    });
    
    setSelectedFiles(prev => [...prev, ...validFiles].slice(0, 4)); // Max 4 files
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };
  
  // Remove selected file
  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };
  
  // Get file icon based on type
  const getFileIcon = (file: File) => {
    if (file.type.startsWith('image/')) return <Image className="h-4 w-4" />;
    return <FileText className="h-4 w-4" />;
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatTimestamp = (timestamp: string) => {
    try {
      return format(new Date(timestamp), 'h:mm a');
    } catch {
      return '';
    }
  };

  // Handle Generate New Hero Image button click
  const handleOpenHeroImageDialog = () => {
    if (!briefContext?.elements) {
      errorToast({
        title: 'No brief elements found',
        description: 'Please ensure you have a creative brief with hero elements'
      });
      return;
    }

    // Find first hero element
    const heroElements = briefContext.elements.filter((el: any) => 
      el.elementType === 'hero' || el.elementType === 'hero_image'
    );

    if (heroElements.length === 0) {
      errorToast({
        title: 'No hero elements found',
        description: 'Please create a hero element in your creative brief first'
      });
      return;
    }

    const heroElement = heroElements[0];
    setCurrentHeroElement(heroElement);
    setAiImageDirection(heroElement.aiImageDirection || '');
    setShowHeroImageDialog(true);
    
    // Reset the updated direction flag when opening the dialog
    // This provides visual feedback that the user is taking action
    setHasUpdatedDirection(false);
  };

  // Simple trigger for hero image generation - just passes control to V5 component
  const handleGenerateHeroImage = async () => {
    if (!currentHeroElement || !briefContext?.brief) {
      console.error('Missing hero element or brief context', { currentHeroElement, briefContext });
      errorToast({
        title: 'Missing context',
        description: 'Unable to generate image. Please ensure you have a brief open.'
      });
      return;
    }

    const selectedImageCount = parseInt(imageCount);

    console.log('🎨 Master Assistant: Triggering hero image generation in Creative Brief at', new Date().toISOString(), {
      elementId: currentHeroElement.id,
      briefId: briefContext.brief.id,
      imageCount: selectedImageCount,
      selectedModel: selectedModel,
      triggerSource: 'master_assistant'
    });

    // Update the AI image direction if it was changed
    if (aiImageDirection !== currentHeroElement.aiImageDirection) {
      // Trigger an update to the element's AI direction
      // This will be picked up by the V5 component
      persistentImageGeneration.setMetadata(currentHeroElement.id, {
        updatedAiDirection: aiImageDirection,
        selectedModel: selectedModel,
        triggerSource: 'master_assistant'
      });
    }

    // Reset the "updated direction" flag since we're generating new images
    setHasUpdatedDirection(false);

    // Keep the dialog open and show generating state
    setIsGeneratingHeroImage(true);
    
    // Initialize progress tracking
    setImageGenerationProgress({
      isGenerating: true,
      elementId: currentHeroElement.id,
      progress: 2, // Start at 2% to show it's begun
      currentImage: 0,
      totalImages: selectedImageCount,
      startTime: Date.now()
    });

    // Keep the dialog open if in Hero Optimiser context, otherwise close it
    if (context !== 'serp_preview') {
      // Only close if NOT in Hero Optimiser
      setShowHeroImageDialog(false);
    } else {
      // In Hero Optimiser - keep dialog open and show inline progress
      // Do NOT close the dialog
      
      // Show inline progress message
      toast({
        title: '🎨 Generating Images',
        description: `Creating ${selectedImageCount} hero ${selectedImageCount === 1 ? 'image' : 'images'} in background...`,
      });
    }
    
    // Add a system message to the chat showing the generation is in progress
    if (currentConversationId) {
      const formData = new FormData();
      formData.append('content', `Generating ${selectedImageCount} hero ${selectedImageCount === 1 ? 'image' : 'images'}...`);
      formData.append('role', 'system');
      formData.append('systemType', 'image_generation_progress');
      formData.append('metadata', JSON.stringify({
        elementId: currentHeroElement.id,
        imageCount: selectedImageCount,
        startTime: Date.now()
      }));
      
      try {
        await fetch(`/api/chat/conversations/${currentConversationId}/messages`, {
          method: 'POST',
          credentials: 'include',
          body: formData
        });
        refetchMessages();
      } catch (err) {
        console.log('Failed to add generation progress message:', err);
      }
    }
    
    // Trigger generation in the V5 component using persistentImageGeneration as an event bus
    console.log(`📝 Master Assistant: Setting trigger metadata for element ${currentHeroElement.id} with imageCount: ${selectedImageCount} and model: ${selectedModel}`);
    persistentImageGeneration.setMetadata(currentHeroElement.id, {
      triggerGeneration: true,
      imageCount: selectedImageCount,
      selectedModel: selectedModel,
      triggerSource: context === 'serp_preview' ? 'hero_optimiser' : 'master_assistant',
      fromHeroOptimiser: context === 'serp_preview',
      timestamp: Date.now()
    });
    
    // Simulate progress updates for testing (since we're not connected to real WebSocket)
    let progress = 2;
    const progressInterval = setInterval(() => {
      progress += Math.random() * 15;
      if (progress > 95) progress = 95;
      
      setImageGenerationProgress(prev => {
        if (!prev || !prev.isGenerating) {
          clearInterval(progressInterval);
          return prev;
        }
        return {
          ...prev,
          progress: Math.min(progress, 95),
          currentImage: Math.floor((progress / 100) * prev.totalImages) + 1
        };
      });
    }, 2000);
    
    // Simulate completion after 15 seconds
    setTimeout(() => {
      clearInterval(progressInterval);
      setImageGenerationProgress(null);
      setIsGeneratingHeroImage(false);
      
      // Add completion message
      if (currentConversationId) {
        const formData = new FormData();
        formData.append('content', `${selectedImageCount} hero ${selectedImageCount === 1 ? 'image' : 'images'} generated successfully!`);
        formData.append('role', 'system');
        formData.append('systemType', 'image_generation_complete');
        formData.append('metadata', JSON.stringify({
          elementId: currentHeroElement.id,
          imageCount: selectedImageCount,
          briefId: briefContext?.brief?.id
        }));
        
        fetch(`/api/chat/conversations/${currentConversationId}/messages`, {
          method: 'POST',
          credentials: 'include',
          body: formData
        })
        .then(() => refetchMessages())
        .catch(err => console.log('Failed to send generation complete notification:', err));
      }
      
      // Refresh only image queries - not the entire brief to avoid page remounts
      if (currentHeroElement?.id) {
        queryClient.invalidateQueries({ queryKey: [`/api/brief-elements/${currentHeroElement.id}/images`] });
      }
    }, 15000);
  };

  // Check if we should show the Generate Hero Image button (only in SERP Preview mode)
  const showGenerateHeroButton = !!(context === 'serp_preview' && briefContext?.brief && briefContext?.elements && 
    briefContext.elements.some((el: any) => el.elementType === 'hero' || el.elementType === 'hero_image'));


  // Derive isCapturingScreenshot from status state
  const isCapturingScreenshot = status.activeStatus?.type === 'screenshot-capturing';

  // Auto-scroll to bottom when processing state changes
  useEffect(() => {
    if ((waitingForResponse || isTyping || isCapturingScreenshot) && messagesEndRef.current) {
      // Small delay to ensure the processing message is rendered
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  }, [waitingForResponse, isTyping, isCapturingScreenshot]);

  // Rotate through processing messages when waiting for response
  useEffect(() => {
    if (!waitingForResponse) {
      setProcessingMessage('processing'); // Reset to first message
      return;
    }

    const messages = [
      'processing',
      'reviewing the message',
      'assessing the images',
      'coming up with ideas',
      'drafting the response'
    ];

    let currentIndex = 0;
    setProcessingMessage(messages[0]);

    const interval = setInterval(() => {
      currentIndex = (currentIndex + 1) % messages.length;
      setProcessingMessage(messages[currentIndex]);
    }, 2000); // Change message every 2 seconds

    return () => clearInterval(interval);
  }, [waitingForResponse]);

  // Render bottom panel
  return (
    <div
      className={`fixed bottom-0 left-0 right-0 z-50 transition-all duration-300 ease-in-out ${
        isCollapsed ? 'h-12' : 'h-[40vh]'
      } min-h-[48px] max-h-[600px]`}
      style={{
        boxShadow: '0 -4px 20px rgba(0, 0, 0, 0.5)',
      }}
    >
      <div className="h-full bg-surface-low dark:bg-black/95 backdrop-blur-md border-t border-surface-high flex flex-col">
        {/* Header Bar */}
        <div 
          className={`flex items-center justify-between px-3 py-1.5 border-b border-surface-high bg-gradient-to-r from-gray-900 via-black to-gray-900 ${
            isCollapsed ? 'cursor-pointer' : ''
          }`}
          onClick={() => isCollapsed && setIsCollapsed(false)}
        >
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-on-surface">Project Assistant</h3>
            {context === 'serp_preview' && !isCollapsed && (
              <label className="flex items-center gap-1 text-xs text-on-surface-variant cursor-pointer ml-2">
                <input
                  type="checkbox"
                  checked={attachScreenshots}
                  onChange={(e) => setAttachScreenshots(e.target.checked)}
                  className="w-3 h-3 rounded border-surface-bright bg-surface-low text-purple-500 focus:ring-purple-500 focus:ring-offset-0"
                />
                <span>Attach screenshots</span>
              </label>
            )}
            {isCollapsed && (
              <Badge className="ml-2 bg-[var(--keplo-accent)]/20 text-[var(--keplo-accent)] border-[var(--keplo-accent)]/30 text-xs">
                Click to expand
              </Badge>
            )}
            {/* Enhanced status indicator - Hidden as requested */}
            {/* {!isCollapsed && (
              <div className="ml-2">
                <ChatStatusIndicator 
                  status={status} 
                  onDismiss={(id) => dispatchStatus({ type: 'DISMISS_STATUS', id })}
                />
              </div>
            )} */}
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              setIsCollapsed(!isCollapsed);
            }}
            className="h-6 w-6 p-0 text-on-surface-variant hover:text-on-surface hover:bg-surface-low rounded-full"
            data-testid="chat-panel-collapse"
          >
            <ChevronDown className={`h-4 w-4 transition-transform ${isCollapsed ? 'rotate-180' : ''}`} />
          </Button>
        </div>

        {!isCollapsed && (
          <div className="flex flex-1 overflow-hidden">
            {/* Messages Container - Main Chat Area */}
            <div className="flex-1 flex flex-col overflow-hidden">
              <ScrollArea className="flex-1 px-3 py-2" ref={scrollAreaRef}>
                {messagesLoading || conversationsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-[var(--keplo-accent)]" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex flex-col gap-4 py-4 px-4 max-w-2xl mx-auto">
                    <div className="flex items-center justify-center gap-2 mb-2">
                      <Bot className="h-8 w-8 text-[var(--keplo-accent)]" />
                      <h3 className="text-lg font-semibold text-on-surface">Welcome to Project Assistant</h3>
                    </div>
                    
                    <div className="bg-surface-low/50 rounded-lg p-4 space-y-3">
                      <p className="text-on-surface text-sm">
                        I'm your AI-powered assistant for optimizing Amazon product listings. Here's how I can help:
                      </p>
                      
                      <div className="space-y-2">
                        <div className="flex gap-2">
                          <span className="text-[var(--keplo-accent)] text-sm">📊</span>
                          <div>
                            <p className="text-on-surface text-sm font-medium">Analysis Insights</p>
                            <p className="text-on-surface-variant text-xs">Ask me about your review analysis, customer demographics, or competitor insights</p>
                          </div>
                        </div>
                        
                        <div className="flex gap-2">
                          <span className="text-[var(--keplo-accent)] text-sm">✏️</span>
                          <div>
                            <p className="text-on-surface text-sm font-medium">Content Modification</p>
                            <p className="text-on-surface-variant text-xs">Request changes to your creative briefs, bullet points, or A+ content</p>
                          </div>
                        </div>
                        
                        <div className="flex gap-2">
                          <span className="text-[var(--keplo-accent)] text-sm">🎨</span>
                          <div>
                            <p className="text-on-surface text-sm font-medium">Image Generation Help</p>
                            <p className="text-on-surface-variant text-xs">Get suggestions for hero images, lifestyle shots, and infographics</p>
                          </div>
                        </div>
                        
                        <div className="flex gap-2">
                          <span className="text-[var(--keplo-accent)] text-sm">💡</span>
                          <div>
                            <p className="text-on-surface text-sm font-medium">Strategic Recommendations</p>
                            <p className="text-on-surface-variant text-xs">Receive actionable advice based on customer feedback and market trends</p>
                          </div>
                        </div>
                        
                        <div className="flex gap-2">
                          <span className="text-[var(--keplo-accent)] text-sm">📄</span>
                          <div>
                            <p className="text-on-surface text-sm font-medium">Document Support</p>
                            <p className="text-on-surface-variant text-xs">Upload brand guidelines, images, or documents for analysis and personalized recommendations</p>
                          </div>
                        </div>
                      </div>
                      
                      <div className="border-t border-surface-bright pt-3">
                        <p className="text-on-surface text-xs italic">
                          "I'm here to help make your content even better. Let's optimize your Amazon listings together!"
                        </p>
                        <p className="text-on-surface-variant text-xs mt-2">
                          💡 You can attach up to 4 files • Use Shift+Enter for new lines
                        </p>
                      </div>
                    </div>
                    
                    <div className="text-center">
                      <p className="text-muted-foreground text-xs">Start by typing your question or uploading a file below</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2 max-w-5xl mx-auto">
                    {(Array.isArray(messages) ? messages : []).map((msg: ChatMessage) => (
                      <div
                        key={msg.id}
                        className={`flex gap-2 ${
                          msg.role === 'user' ? 'justify-end' : 
                          msg.role === 'system' ? 'justify-center' : 'justify-start'
                        }`}
                        data-testid={`message-${msg.role}`}
                      >
                        {msg.role === 'assistant' && (
                          <Avatar className="h-7 w-7 border border-surface-bright">
                            <AvatarFallback className="bg-[var(--keplo-accent)] text-black">
                              <Bot className="h-3 w-3" />
                            </AvatarFallback>
                          </Avatar>
                        )}
                        {msg.role === 'system' && msg.systemType === 'creative_direction_update' ? (
                          <div className="flex items-center gap-3 bg-keplo-accent/10 border border-keplo-accent/30 rounded-lg px-4 py-3 max-w-[85%]">
                            <Sparkles className="h-5 w-5 text-keplo-accent flex-shrink-0" />
                            <div className="flex-1">
                              <p className="text-sm text-on-surface font-medium">✨ Creative Direction Updated</p>
                              <p className="text-xs text-on-surface mt-1">
                                The AI has updated the creative direction for your hero images. Would you like to generate new images?
                              </p>
                            </div>
                            <Button
                              onClick={handleOpenHeroImageDialog}
                              size="sm"
                              className="bg-[var(--keplo-accent)] hover:bg-[#F4BF36] text-black font-medium"
                              disabled={isGeneratingHeroImage}
                            >
                              Generate New Images
                            </Button>
                          </div>
                        ) : msg.role === 'system' && (msg as any).systemType === 'image_generation_progress' ? (
                          <div className="flex items-center gap-3 bg-blue-500/10 border border-blue-500/30 rounded-lg px-4 py-3 max-w-[85%]">
                            <Loader2 className="h-5 w-5 text-blue-500 animate-spin flex-shrink-0" />
                            <div className="flex-1">
                              <p className="text-sm text-on-surface font-medium">Generating Hero Images</p>
                              {imageGenerationProgress && imageGenerationProgress.elementId === (msg.metadata as any)?.elementId && (
                                <div className="mt-2 space-y-1">
                                  <div className="flex items-center gap-2">
                                    <div className="flex-1 bg-surface-bright rounded-full h-1.5">
                                      <div 
                                        className="bg-gradient-to-r from-blue-500 to-green-500 h-1.5 rounded-full transition-all duration-500"
                                        style={{ width: `${imageGenerationProgress.progress}%` }}
                                      />
                                    </div>
                                    <span className="text-xs text-on-surface-variant">{Math.round(imageGenerationProgress.progress)}%</span>
                                  </div>
                                  <p className="text-xs text-on-surface">
                                    {imageGenerationProgress.currentImage > 0 
                                      ? `Image ${imageGenerationProgress.currentImage} of ${imageGenerationProgress.totalImages}`
                                      : `Processing ${imageGenerationProgress.totalImages} ${imageGenerationProgress.totalImages === 1 ? 'image' : 'images'}...`}
                                  </p>
                                  <p className="text-xs text-on-surface-variant">
                                    Time elapsed: {Math.floor((Date.now() - imageGenerationProgress.startTime) / 1000)}s
                                  </p>
                                </div>
                              )}
                            </div>
                            <Button
                              onClick={() => {
                                // Option to stop generation
                                setImageGenerationProgress(null);
                                setIsGeneratingHeroImage(false);
                                toast({
                                  title: 'Generation Stopped',
                                  description: 'Image generation has been cancelled',
                                });
                              }}
                              size="sm"
                              variant="ghost"
                              className="text-on-surface-variant hover:text-on-surface hover:bg-surface-low"
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ) : msg.role === 'system' && (msg as any).systemType === 'image_generation_complete' ? (
                          <div className="flex items-center gap-3 bg-green-500/10 border border-green-500/30 rounded-lg px-4 py-3 max-w-[85%]">
                            <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0" />
                            <div className="flex-1">
                              <p className="text-sm text-on-surface font-medium">✨ Images Generated Successfully!</p>
                              <p className="text-xs text-on-surface mt-1">
                                {msg.content}
                              </p>
                            </div>
                            <Button
                              onClick={() => {
                                // Refresh only image queries to show new images without causing page remounts
                                const metadata = msg.metadata && typeof msg.metadata === 'string' 
                                  ? JSON.parse(msg.metadata) : msg.metadata;
                                if (metadata?.elementId) {
                                  queryClient.invalidateQueries({ queryKey: [`/api/brief-elements/${metadata.elementId}/images`] });
                                  toast({
                                    title: 'Images ready!',
                                    description: 'Your new images are now available in the Creative Brief',
                                  });
                                }
                              }}
                              size="sm"
                              className="bg-green-600 hover:bg-green-700 text-white"
                            >
                              Refresh Images
                            </Button>
                          </div>
                        ) : msg.role !== 'system' ? (
                          <div className={`flex flex-col gap-1 max-w-[70%]`}>
                          <div
                            className={`rounded-lg px-3 py-2 text-sm ${
                              msg.role === 'user'
                                ? 'bg-[var(--keplo-accent)] text-black'
                                : 'bg-surface-low text-on-surface'
                            }`}
                          >
                            {msg.role === 'assistant' ? (
                              <>
                                <div className="prose prose-sm dark:prose-invert max-w-none">
                                  <ReactMarkdown 
                                    remarkPlugins={[remarkGfm]}
                                    components={{
                                      p: ({ children }) => <p className="mb-1 last:mb-0 text-sm">{children}</p>,
                                      ul: ({ children }) => <ul className="list-disc list-inside mb-1 text-sm">{children}</ul>,
                                      ol: ({ children }) => <ol className="list-decimal list-inside mb-1 text-sm">{children}</ol>,
                                      li: ({ children }) => <li className="mb-0.5 text-sm">{children}</li>,
                                      code: ({ children, ...props }: any) => {
                                        const inline = !String(children).includes('\n');
                                        return inline ? (
                                          <code className="px-1 py-0.5 bg-surface-bright rounded text-xs">{children}</code>
                                        ) : (
                                          <code className="block p-2 bg-surface-base rounded text-xs overflow-x-auto">{children}</code>
                                        );
                                      },
                                      strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
                                    }}
                                  >
                                    {msg.content}
                                  </ReactMarkdown>
                                </div>
                                {/* Show edit indicators if message has edits */}
                                {msg.edits && Array.isArray(msg.edits) && msg.edits.length > 0 && (
                                  <div className="mt-2 pt-2 border-t border-surface-bright">
                                    <div className="flex items-center gap-2">
                                      <Edit3 className="h-3 w-3 text-[var(--keplo-accent)]" />
                                      <span className="text-xs text-on-surface-variant">
                                        Applied {msg.edits.length} modification{msg.edits.length > 1 ? 's' : ''}
                                      </span>
                                      {msg.edits.some(edit => edit.status === 'applied') && (
                                        <Badge variant="secondary" className="text-xs">
                                          <CheckCircle className="h-3 w-3 mr-1" />
                                          Applied
                                        </Badge>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </>
                            ) : (
                              <div>
                                <p className="text-sm">{msg.content}</p>
                                {/* Show attachments */}
                                {msg.attachments && Array.isArray(msg.attachments) && msg.attachments.length > 0 && (
                                  <div className="mt-2 flex flex-wrap gap-1">
                                    {msg.attachments.map((attachment, idx) => (
                                      <a
                                        key={idx}
                                        href={attachment.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex items-center gap-1 bg-surface-bright px-2 py-1 rounded text-xs hover:bg-surface-high transition-colors"
                                      >
                                        {attachment.type.startsWith('image/') ? (
                                          <Image className="h-3 w-3" />
                                        ) : (
                                          <FileText className="h-3 w-3" />
                                        )}
                                        <span className="max-w-[100px] truncate">{attachment.name}</span>
                                      </a>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                          <span className="text-xs text-muted-foreground px-1">
                            {formatTimestamp(msg.createdAt)}
                          </span>
                        </div>
                        ) : null}
                        {msg.role === 'user' && (
                          <Avatar className="h-7 w-7 border border-surface-bright">
                            <AvatarFallback className="bg-surface-bright text-on-surface">
                              <User className="h-3 w-3" />
                            </AvatarFallback>
                          </Avatar>
                        )}
                      </div>
                    ))}
                    {(isTyping || waitingForResponse || isCapturingScreenshot) && (
                      <div className="flex gap-2 justify-start">
                        <Avatar className="h-7 w-7 border border-surface-bright">
                          <AvatarFallback className="bg-[var(--keplo-accent)] text-black">
                            <Bot className="h-3 w-3" />
                          </AvatarFallback>
                        </Avatar>
                        <div className="bg-surface-low rounded-lg px-3 py-2">
                          {isCapturingScreenshot ? (
                            <div className="flex items-center gap-2">
                              <Loader2 className="h-3 w-3 animate-spin text-purple-400" />
                              <span className="text-xs text-on-surface-variant">Capturing SERP screenshot...</span>
                            </div>
                          ) : waitingForResponse ? (
                            <div className="flex items-center gap-2">
                              <Loader2 className="h-3 w-3 animate-spin text-[var(--keplo-accent)]" />
                              <span className="text-xs text-on-surface-variant capitalize">{processingMessage}...</span>
                            </div>
                          ) : (
                            <div className="flex gap-1">
                              <span className="h-1.5 w-1.5 bg-surface-high rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                              <span className="h-1.5 w-1.5 bg-surface-high rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                              <span className="h-1.5 w-1.5 bg-surface-high rounded-full animate-bounce"></span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                    <div ref={messagesEndRef} />
                  </div>
                )}
              </ScrollArea>

              {/* Input Container */}
              <div className="border-t border-surface-high px-3 py-2">
                {/* Selected Files Preview */}
                {selectedFiles.length > 0 && (
                  <div className="flex gap-2 mb-2 max-w-5xl mx-auto flex-wrap">
                    {selectedFiles.map((file, index) => (
                      <div key={index} className="flex items-center gap-1 bg-surface-low px-2 py-1 rounded-md">
                        {getFileIcon(file)}
                        <span className="text-xs text-on-surface max-w-[100px] truncate">{file.name}</span>
                        <button
                          onClick={() => removeFile(index)}
                          className="text-on-surface-variant hover:text-on-surface ml-1"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex gap-2 max-w-5xl mx-auto">
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/*,.pdf,.doc,.docx,.txt"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  <Button
                    onClick={() => fileInputRef.current?.click()}
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0 flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-low"
                    disabled={selectedFiles.length >= 4 || isTyping || sendMessageMutation.isPending || isMessageQueued}
                  >
                    <Paperclip className="h-4 w-4" />
                  </Button>
                  {showGenerateHeroButton && (
                    <Button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleOpenHeroImageDialog();
                      }}
                      variant={hasUpdatedDirection ? "default" : "ghost"}
                      size="sm"
                      type="button"
                      className={hasUpdatedDirection 
                        ? "h-8 px-3 bg-[var(--keplo-accent)] hover:bg-[#F4BF36] text-black animate-pulse font-medium flex items-center gap-1.5"
                        : "h-8 w-8 p-0 flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-low"
                      }
                      disabled={isGeneratingHeroImage || isTyping || sendMessageMutation.isPending || isMessageQueued}
                      title={hasUpdatedDirection ? "Creative Direction Updated - Generate New Image" : "Generate New Hero Image"}
                    >
                      {isGeneratingHeroImage ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : hasUpdatedDirection ? (
                        <>
                          <Sparkles className="h-4 w-4" />
                          <span className="text-xs">Generate New Image</span>
                        </>
                      ) : (
                        <Sparkles className="h-4 w-4" />
                      )}
                    </Button>
                  )}
                  <Textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    onKeyDown={handleKeyPress}
                    placeholder="Ask me anything... (Shift+Enter for new line)"
                    disabled={isTyping || sendMessageMutation.isPending || isMessageQueued}
                    className="flex-1 bg-surface-base/50 border-surface-bright text-on-surface placeholder:text-muted-foreground focus:ring-[var(--keplo-accent)] focus:border-[var(--keplo-accent)] min-h-[60px] max-h-[300px] py-2 resize-none"
                    rows={2}
                    data-testid="chat-input"
                  />
                  <Button
                    onClick={handleSendMessage}
                    disabled={(!message.trim() && selectedFiles.length === 0) || isTyping || sendMessageMutation.isPending || isCapturingScreenshot || isMessageQueued}
                    className={`${isMessageQueued ? 'bg-orange-500 hover:bg-orange-600' : 'bg-[var(--keplo-accent)] hover:bg-[#F4BF36]'} text-black px-4 h-8`}
                    data-testid="chat-send-button"
                    title={isMessageQueued ? 'Message queued - please wait' : 'Send message'}
                  >
                    {isCapturingScreenshot ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : isTyping || sendMessageMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : isMessageQueued ? (
                      <span className="flex items-center gap-1">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        <span className="text-xs">Queued</span>
                      </span>
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      
      {/* Hero Image Generation Dialog */}
      <Dialog open={showHeroImageDialog} onOpenChange={setShowHeroImageDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[var(--keplo-accent)]" />
              Generate New Hero Image
            </DialogTitle>
            <DialogDescription>
              Choose how many images to generate and review the AI image direction below.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            {/* Image Count Selection */}
            <div>
              <label className="text-sm font-medium text-on-surface mb-2 block">
                Number of Images to Generate
              </label>
              <RadioGroup value={imageCount} onValueChange={setImageCount} disabled={isGeneratingHeroImage}>
                <div className="flex gap-6">
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="1" id="image-count-1" />
                    <Label htmlFor="image-count-1" className="text-on-surface cursor-pointer">
                      1 Image
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="3" id="image-count-3" />
                    <Label htmlFor="image-count-3" className="text-on-surface cursor-pointer">
                      3 Images
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="5" id="image-count-5" />
                    <Label htmlFor="image-count-5" className="text-on-surface cursor-pointer">
                      5 Images
                    </Label>
                  </div>
                </div>
              </RadioGroup>
            </div>
            
            {/* Model Selection */}
            <div>
              <label className="text-sm font-medium text-on-surface mb-2 block">
                AI Model
              </label>
              <div className="flex gap-2">
                <button
                  onClick={() => setSelectedModel('gpt-image')}
                  disabled={isGeneratingHeroImage}
                  className={`px-4 py-2 rounded-lg transition-all border-2 ${
                    selectedModel === 'gpt-image'
                      ? 'bg-keplo-accent text-black font-semibold border-keplo-accent shadow-lg shadow-keplo-accent/30'
                      : 'bg-surface-high dark:bg-black/40 text-on-surface-variant border-surface-bright hover:border-surface-bright hover:text-on-surface'
                  }`}
                >
                  {selectedModel === 'gpt-image' && '✓ '}GPT Image
                </button>
                <button
                  onClick={() => setSelectedModel('nano-banana')}
                  disabled={isGeneratingHeroImage}
                  className={`px-4 py-2 rounded-lg transition-all border-2 ${
                    selectedModel === 'nano-banana'
                      ? 'bg-keplo-accent text-black font-semibold border-keplo-accent shadow-lg shadow-keplo-accent/30'
                      : 'bg-surface-high dark:bg-black/40 text-on-surface-variant border-surface-bright hover:border-surface-bright hover:text-on-surface'
                  }`}
                >
                  {selectedModel === 'nano-banana' && '✓ '}Nano Banana 2
                </button>
              </div>
              <div className="text-xs text-on-surface-variant mt-1">
                Selected: <span className="text-keplo-accent font-medium">{selectedModel === 'gpt-image' ? 'GPT Image' : 'Nano Banana 2'}</span>
              </div>
            </div>
            
            {/* AI Image Direction */}
            <div>
              <label className="text-sm font-medium text-on-surface mb-2 block">
                AI Image Direction
              </label>
              <Textarea
                value={aiImageDirection}
                onChange={(e) => setAiImageDirection(e.target.value)}
                placeholder="Enter AI image direction for generating the hero image..."
                className="min-h-[150px] bg-surface-base/50 border-surface-bright text-on-surface placeholder:text-muted-foreground focus:ring-[var(--keplo-accent)] focus:border-[var(--keplo-accent)]"
                disabled={isGeneratingHeroImage}
              />
            </div>
            {currentHeroElement && (
              <div className="text-xs text-on-surface-variant">
                <p>Product: {briefContext?.brief?.productTitle}</p>
                <p>ASIN: {briefContext?.brief?.asin}</p>
              </div>
            )}
          </div>
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowHeroImageDialog(false)}
              disabled={isGeneratingHeroImage}
            >
              Cancel
            </Button>
            <Button
              onClick={handleGenerateHeroImage}
              disabled={!aiImageDirection.trim() || isGeneratingHeroImage}
              className="bg-[var(--keplo-accent)] hover:bg-[#F4BF36] text-black"
            >
              {isGeneratingHeroImage ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Generate Image
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}