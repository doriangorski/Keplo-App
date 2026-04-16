import { useRef, useCallback } from 'react';

interface UpdateQueue {
  timer: NodeJS.Timeout | null;
  pending: Map<string, any>;
}

/**
 * Hook to manage WebSocket update queuing and debouncing
 * Prevents race conditions when multiple updates arrive rapidly
 */
export function useWebSocketQueue(delay: number = 500) {
  const queue = useRef<UpdateQueue>({
    timer: null,
    pending: new Map()
  });

  const processQueue = useCallback((callback: (updates: Map<string, any>) => void) => {
    if (queue.current.pending.size > 0) {
      // Process all pending updates at once
      const updates = new Map(queue.current.pending);
      queue.current.pending.clear();
      callback(updates);
    }
  }, []);

  const addToQueue = useCallback((key: string, update: any, callback: (updates: Map<string, any>) => void) => {
    // Add update to pending queue
    queue.current.pending.set(key, update);
    
    // Clear existing timer
    if (queue.current.timer) {
      clearTimeout(queue.current.timer);
    }
    
    // Set new timer to process queue after delay
    queue.current.timer = setTimeout(() => {
      processQueue(callback);
      queue.current.timer = null;
    }, delay);
  }, [delay, processQueue]);

  const forceProcess = useCallback((callback: (updates: Map<string, any>) => void) => {
    if (queue.current.timer) {
      clearTimeout(queue.current.timer);
      queue.current.timer = null;
    }
    processQueue(callback);
  }, [processQueue]);

  return {
    addToQueue,
    forceProcess,
    hasPending: () => queue.current.pending.size > 0
  };
}