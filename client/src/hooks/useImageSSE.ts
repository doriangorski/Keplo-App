import { useEffect, useRef, useCallback } from 'react';

interface SSECallbacks {
  onImageReceived?: (data: { elementId: number; imageUrl: string; receivedCount: number; expectedCount: number; batchId: string | null }) => void;
  onBatchComplete?: (data: { elementId: number; totalImages: number; batchId: string | null }) => void;
}

export function useImageSSE(elementId: number, enabled: boolean, callbacks: SSECallbacks) {
  const eventSourceRef = useRef<EventSource | null>(null);
  const callbacksRef = useRef(callbacks);
  callbacksRef.current = callbacks;

  const flushPendingNotifications = useCallback(async () => {
    try {
      const res = await fetch(`/api/brief-elements/${elementId}/pending-notifications`);
      if (!res.ok) return;
      const data = await res.json();
      if (data.notifications && data.notifications.length > 0) {
        console.log(`📬 SSE: Flushing ${data.notifications.length} queued notifications for element ${elementId}`);
        for (const msg of data.notifications) {
          if (msg.type === 'image_received') {
            callbacksRef.current.onImageReceived?.(msg);
          } else if (msg.type === 'batch_complete') {
            callbacksRef.current.onBatchComplete?.(msg);
          }
        }
      }
    } catch {}
  }, [elementId]);

  const connect = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }

    try {
      const es = new EventSource(`/api/sse/brief-elements/${elementId}/images`);
      eventSourceRef.current = es;

      es.addEventListener('connected', () => {
        flushPendingNotifications();
      });

      es.addEventListener('image_received', (event) => {
        try {
          const data = JSON.parse(event.data);
          console.log(`📡 SSE: image_received for element ${elementId}`);
          callbacksRef.current.onImageReceived?.(data);
        } catch (err) {
          console.warn('SSE: Failed to parse image_received event', err);
        }
      });

      es.addEventListener('batch_complete', (event) => {
        try {
          const data = JSON.parse(event.data);
          console.log(`📡 SSE: batch_complete for element ${elementId}`);
          callbacksRef.current.onBatchComplete?.(data);
        } catch (err) {
          console.warn('SSE: Failed to parse batch_complete event', err);
        }
      });

      es.onerror = () => {
        console.log(`📡 SSE: Connection error for element ${elementId}, will auto-reconnect`);
      };
    } catch (err) {
      console.warn('SSE: Failed to create EventSource', err);
    }
  }, [elementId, flushPendingNotifications]);

  useEffect(() => {
    if (!enabled) return;

    connect();

    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
    };
  }, [elementId, enabled, connect]);
}
