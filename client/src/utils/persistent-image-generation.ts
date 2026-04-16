/**
 * Persistent Image Generation Manager
 * Handles session persistence, rate limiting, and completion detection for image generation
 * Solves tab switching and image disappearing issues
 */

interface PersistentGenerationState {
  elementId: number;
  elementType: 'hero' | 'listing' | 'aplus';
  isGenerating: boolean;
  startTime: number;
  batchSize: number;
  initialImageCount: number; // Track starting image count
  expectedImages: number; // Keep for backward compatibility
  lastImageCount: number;
  lastCheckTime: number;
}

interface ElementMetadata {
  [key: string]: any;
  triggerGeneration?: boolean;
  imageCount?: number;
  triggerSource?: string;
  timestamp?: number;
  updatedAiDirection?: string;
}

const STORAGE_PREFIX = 'keplo-persistent-gen-';
const CHECK_INTERVAL = 10000; // 10 seconds to reduce rate limiting
const MAX_GENERATION_TIME = 300000; // 5 minutes timeout

class PersistentImageGenerationManager {
  private activeStates = new Map<string, PersistentGenerationState>();
  private checkInterval: NodeJS.Timeout | null = null;
  private subscribers = new Map<string, Set<(state: PersistentGenerationState | null) => void>>();
  private elementMetadata = new Map<number, ElementMetadata>();

  constructor() {
    // Load all persisted states on startup
    this.loadPersistedStates();
    
    // Start periodic checking
    this.startPeriodicCheck();
    
    // Cleanup on page unload
    if (typeof window !== 'undefined') {
      window.addEventListener('beforeunload', () => {
        this.stopPeriodicCheck();
      });
    }
  }

  // Load all persisted states from sessionStorage
  private loadPersistedStates() {
    if (typeof window === 'undefined') return;

    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i);
      if (key?.startsWith(STORAGE_PREFIX)) {
        try {
          const stored = sessionStorage.getItem(key);
          if (stored) {
            const state: PersistentGenerationState = JSON.parse(stored);
            const stateKey = this.getStateKey(state.elementId, state.elementType);
            this.activeStates.set(stateKey, state);
            console.log(`🔄 Restored generation state: ${state.elementType} ${state.elementId}`);
          }
        } catch (error) {
          console.warn('Failed to restore generation state:', error);
          sessionStorage.removeItem(key);
        }
      }
    }
  }

  // Start generation tracking
  startGeneration(elementId: number, elementType: 'hero' | 'listing' | 'aplus', batchSize: number, currentImageCount: number, force: boolean = false) {
    const stateKey = this.getStateKey(elementId, elementType);
    
    // Validate currentImageCount is a valid number
    if (typeof currentImageCount !== 'number' || currentImageCount < 0) {
      console.warn(`⚠️ Invalid currentImageCount: ${currentImageCount}, defaulting to 0`);
      currentImageCount = 0;
    }
    
    // Log warning if currentImageCount seems unexpectedly low
    if (currentImageCount === 0 && !force) {
      console.warn(`⚠️ Starting generation from 0 images - this may be unexpected. Ensure images are loaded before generation.`);
    }
    
    // If already generating and not forcing, don't restart
    if (!force && this.activeStates.has(stateKey)) {
      console.log(`⚠️ Generation already active for ${elementType} ${elementId}, use force=true to restart`);
      return;
    }
    
    // Directly overwrite any existing state — do NOT call stopGeneration() here
    // because stopGeneration() notifies subscribers with null, causing a brief
    // false→true race that can kill the loading stage in React components.
    // Instead, silently clear old persisted data and overwrite in-place.
    this.activeStates.delete(stateKey);
    this.removePersistedState(stateKey);
    
    const state: PersistentGenerationState = {
      elementId,
      elementType,
      isGenerating: true,
      startTime: Date.now(),
      batchSize,
      initialImageCount: currentImageCount, // Store the initial count
      expectedImages: currentImageCount + batchSize, // Keep for backward compatibility
      lastImageCount: currentImageCount,
      lastCheckTime: Date.now()
    };

    this.activeStates.set(stateKey, state);
    this.persistState(state);
    this.notifySubscribers(stateKey, state);
    
    console.log(`🚀 Started persistent tracking: ${elementType} ${elementId} (${batchSize} new images, starting from ${currentImageCount})`);
  }

  // Stop generation tracking
  stopGeneration(elementId: number, elementType: 'hero' | 'listing' | 'aplus') {
    const stateKey = this.getStateKey(elementId, elementType);
    
    this.activeStates.delete(stateKey);
    this.removePersistedState(stateKey);
    this.notifySubscribers(stateKey, null);
    
    console.log(`✅ Stopped persistent tracking: ${elementType} ${elementId}`);
  }

  // Get current state
  getState(elementId: number, elementType: 'hero' | 'listing' | 'aplus'): PersistentGenerationState | null {
    const stateKey = this.getStateKey(elementId, elementType);
    return this.activeStates.get(stateKey) || null;
  }

  // Subscribe to state changes
  subscribe(elementId: number, elementType: 'hero' | 'listing' | 'aplus', callback: (state: PersistentGenerationState | null) => void) {
    const stateKey = this.getStateKey(elementId, elementType);
    
    if (!this.subscribers.has(stateKey)) {
      this.subscribers.set(stateKey, new Set());
    }
    
    this.subscribers.get(stateKey)!.add(callback);
    
    // Immediately notify with current state
    const currentState = this.activeStates.get(stateKey) || null;
    callback(currentState);
    
    // Return unsubscribe function
    return () => {
      const subs = this.subscribers.get(stateKey);
      if (subs) {
        subs.delete(callback);
        if (subs.size === 0) {
          this.subscribers.delete(stateKey);
        }
      }
    };
  }

  // Update image count and check for completion
  updateImageCount(elementId: number, elementType: 'hero' | 'listing' | 'aplus', currentImageCount: number) {
    const stateKey = this.getStateKey(elementId, elementType);
    const state = this.activeStates.get(stateKey);
    
    if (!state) return false;

    // Update counts
    state.lastImageCount = currentImageCount;
    state.lastCheckTime = Date.now();
    
    const newImagesAdded = currentImageCount - state.initialImageCount;
    
    if (newImagesAdded >= state.batchSize) {
      console.log(`📊 Progress tracking: ${elementType} ${elementId} (${newImagesAdded}/${state.batchSize} new images) - NOT auto-completing, waiting for batch_complete`);
    } else {
      console.log(`⏳ Generation in progress: ${elementType} ${elementId} (${newImagesAdded}/${state.batchSize} new images)`);
    }
    this.persistState(state);
    this.notifySubscribers(stateKey, state);
    return false;
  }

  private checkTimeouts() {
    const now = Date.now();
    const expiredStates: string[] = [];
    const STALE_NO_PROGRESS_THRESHOLD_SINGLE = 180000;
    const STALE_NO_PROGRESS_THRESHOLD_MULTI = 240000;

    this.activeStates.forEach((state, stateKey) => {
      const elapsed = now - state.startTime;
      const staleThreshold = state.batchSize > 1 ? STALE_NO_PROGRESS_THRESHOLD_MULTI : STALE_NO_PROGRESS_THRESHOLD_SINGLE;
      
      if (elapsed > MAX_GENERATION_TIME) {
        console.log(`⏰ Generation timeout: ${state.elementType} ${state.elementId} (${elapsed}ms)`);
        expiredStates.push(stateKey);
      } else if (elapsed > staleThreshold && state.initialImageCount !== undefined) {
        const newImages = state.lastImageCount - state.initialImageCount;
        if (newImages === 0) {
          console.log(`⏰ Generation stale (no progress): ${state.elementType} ${state.elementId} (${Math.floor(elapsed / 1000)}s, 0 new images, threshold: ${staleThreshold / 1000}s)`);
          expiredStates.push(stateKey);
        }
      }
    });

    // Clean up expired states
    expiredStates.forEach(stateKey => {
      const state = this.activeStates.get(stateKey);
      if (state) {
        this.stopGeneration(state.elementId, state.elementType);
      }
    });
  }

  // Periodic check for completions and timeouts
  private startPeriodicCheck() {
    if (this.checkInterval) return;
    
    this.checkInterval = setInterval(() => {
      this.checkTimeouts();
    }, CHECK_INTERVAL);
  }

  private stopPeriodicCheck() {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
  }

  // Helper methods
  private getStateKey(elementId: number, elementType: string): string {
    return `${elementType}_${elementId}`;
  }

  private persistState(state: PersistentGenerationState) {
    const key = STORAGE_PREFIX + this.getStateKey(state.elementId, state.elementType);
    try {
      sessionStorage.setItem(key, JSON.stringify(state));
    } catch (error) {
      console.warn('Failed to persist generation state:', error);
    }
  }

  private removePersistedState(stateKey: string) {
    const key = STORAGE_PREFIX + stateKey;
    try {
      sessionStorage.removeItem(key);
    } catch (error) {
      console.warn('Failed to remove persisted state:', error);
    }
  }

  private notifySubscribers(stateKey: string, state: PersistentGenerationState | null) {
    const subs = this.subscribers.get(stateKey);
    if (subs) {
      subs.forEach(callback => callback(state));
    }
  }

  // Get elapsed time for a generation
  getElapsedTime(elementId: number, elementType: 'hero' | 'listing' | 'aplus'): number {
    const state = this.getState(elementId, elementType);
    if (!state) return 0;
    return Date.now() - state.startTime;
  }

  isGenerating(elementId: number, elementType: 'hero' | 'listing' | 'aplus'): boolean {
    const state = this.getState(elementId, elementType);
    if (!state?.isGenerating) return false;
    const elapsed = Date.now() - state.startTime;
    if (elapsed > MAX_GENERATION_TIME) {
      console.log(`⏰ Auto-expiring stale generation state for ${elementType} ${elementId} (${Math.floor(elapsed / 1000)}s old)`);
      this.stopGeneration(elementId, elementType);
      return false;
    }
    return true;
  }

  // Initialize state for a specific element (used on component mount)
  initializeState(elementId: number, elementType: 'hero' | 'listing' | 'aplus', currentImageCount: number) {
    const state = this.getState(elementId, elementType);
    
    if (state) {
      const elapsedSeconds = Math.floor((Date.now() - state.startTime) / 1000);
      console.log(`🔄 Initializing state for ${elementType} ${elementId}: found existing state (${state.batchSize} batch, started ${elapsedSeconds}s ago)`);
      
      // Handle backward compatibility - if initialImageCount is missing, use legacy check
      if (state.initialImageCount === undefined) {
        console.warn(`⚠️ Legacy state detected for ${elementType} ${elementId}, using backward compatible check`);
        if (currentImageCount >= state.expectedImages) {
          console.log(`✅ State initialization: ${elementType} ${elementId} already complete (legacy: ${currentImageCount}/${state.expectedImages})`);
          this.stopGeneration(elementId, elementType);
          return null;
        }
      } else {
        const newImagesAdded = currentImageCount - state.initialImageCount;
        if (newImagesAdded >= state.batchSize) {
          console.log(`✅ State initialization: ${elementType} ${elementId} already complete (${newImagesAdded} new images added)`);
          this.stopGeneration(elementId, elementType);
          return null;
        }
        
        const elapsed = Date.now() - state.startTime;
        const STALE_THRESHOLD = state.batchSize > 1 ? 240000 : 180000;
        if (elapsed > STALE_THRESHOLD && newImagesAdded === 0) {
          console.log(`⏰ State initialization: ${elementType} ${elementId} stale — ${elapsedSeconds}s elapsed with 0 new images. Clearing so user can retry.`);
          this.stopGeneration(elementId, elementType);
          return null;
        }
      }
      
      return state;
    } else {
      console.log(`📋 No persistent state found for ${elementType} ${elementId}`);
      return null;
    }
  }

  clearStaleOnNavigation() {
    const now = Date.now();
    const staleKeys: string[] = [];

    this.activeStates.forEach((state, stateKey) => {
      const elapsed = now - state.startTime;
      if (elapsed > MAX_GENERATION_TIME) {
        console.log(`🧹 Clearing stale state on navigation: ${state.elementType} ${state.elementId} (${Math.floor(elapsed / 1000)}s old)`);
        staleKeys.push(stateKey);
      }
    });

    staleKeys.forEach(stateKey => {
      const state = this.activeStates.get(stateKey);
      if (state) {
        this.stopGeneration(state.elementId, state.elementType);
      }
    });

    return staleKeys.length;
  }

  getProgress(elementId: number, elementType: 'hero' | 'listing' | 'aplus'): { current: number; expected: number; elapsed: number } | null {
    const state = this.getState(elementId, elementType);
    if (!state) return null;
    
    return {
      current: state.lastImageCount,
      expected: state.expectedImages,
      elapsed: this.getElapsedTime(elementId, elementType)
    };
  }

  // Get metadata for an element (used for inter-component communication)
  getMetadata(elementId: number): ElementMetadata | undefined {
    return this.elementMetadata.get(elementId);
  }

  // Set metadata for an element (used for inter-component communication)
  setMetadata(elementId: number, metadata: ElementMetadata): void {
    this.elementMetadata.set(elementId, metadata);
    console.log(`📝 Set metadata for element ${elementId}:`, metadata);
  }
}

// Export singleton instance
export const persistentImageGeneration = new PersistentImageGenerationManager();