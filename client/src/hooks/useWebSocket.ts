import { useEffect, useRef, useCallback, useState } from 'react';
import { useAuth } from './useAuth';
import WebSocketManager, { type WebSocketMessage } from '../lib/websocket-manager';

// Re-export WebSocketMessage type for backward compatibility
export type { WebSocketMessage };

export function useWebSocket() {
  const { user } = useAuth();
  const [isConnected, setIsConnected] = useState(false);
  const [readyState, setReadyState] = useState<number | undefined>(undefined);
  const wsManager = useRef(WebSocketManager.getInstance());
  const componentId = useRef(`component-${Math.random().toString(36).substr(2, 9)}`);

  // Connect function (mostly for backward compatibility, as connection is auto-managed)
  const connect = useCallback(() => {
    if (!user) {
      console.log('⚠️ Cannot connect WebSocket without user');
      return;
    }

    wsManager.current.connect(user).catch((error) => {
      console.error('Failed to connect WebSocket:', error);
    });
  }, [user]);

  // Disconnect function
  const disconnect = useCallback(() => {
    wsManager.current.disconnect();
  }, []);

  // Subscribe function that automatically adds component ID
  const subscribe = useCallback((id: string, handler: (message: WebSocketMessage) => void) => {
    const subscriptionId = `${componentId.current}-${id}`;
    return wsManager.current.subscribe(subscriptionId, handler);
  }, []);

  // Update connection state periodically
  useEffect(() => {
    const updateState = () => {
      const state = wsManager.current.getConnectionState();
      setIsConnected(state.isConnected);
      setReadyState(state.readyState);
    };

    // Initial state update
    updateState();

    // Set up interval to check connection state
    const interval = setInterval(updateState, 1000);

    return () => {
      clearInterval(interval);
    };
  }, []);

  // Auto-connect when user is available
  useEffect(() => {
    if (user) {
      wsManager.current.connect(user).catch((error) => {
        console.error('Failed to auto-connect WebSocket:', error);
      });
    }

    // No cleanup here - let the WebSocket manager handle connection lifecycle
    // This prevents disconnecting when components unmount, which was causing the flickering
    return () => {
      // Component cleanup - only unsubscribe handlers, don't disconnect
      console.log(`🧹 Component ${componentId.current} unmounting, but keeping WebSocket connection alive`);
    };
  }, [user]);

  return {
    isConnected,
    readyState,
    subscribe,
    connect,
    disconnect
  };
}