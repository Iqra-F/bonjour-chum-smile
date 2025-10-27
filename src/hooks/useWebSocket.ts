import { useEffect, useRef, useState, useCallback } from 'react';
import io, { Socket } from 'socket.io-client';

interface UseWebSocketProps {
  url: string;
  contactId: string | null;
  onMessage: (data: any) => void;
  onMessageSent: (data: any) => void;
  onMessageError: (data: any) => void;
}

export const useWebSocket = ({
  url,
  contactId,
  onMessage,
  onMessageSent,
  onMessageError
}: UseWebSocketProps) => {
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!contactId) return;

    const socket = io(url, {
      auth: { contactId },
      transports: ['websocket', 'polling']
    });

    socket.on('connect', () => {
      console.log('✅ WebSocket connected');
      setIsConnected(true);
    });

    socket.on('disconnect', (reason) => {
      console.log('🔌 WebSocket disconnected:', reason);
      setIsConnected(false);
    });

    socket.on('connect_error', (error) => {
      console.error('❌ Connection error:', error);
      setIsConnected(false);
    });

    socket.on('new_message', (data) => {
      // ⚠️ CRITICAL: Skip user's own messages
      if (data.sender === 'user') {
        console.log('⚠️ Skipping own message from WebSocket');
        return;
      }
      onMessage(data);
    });

    socket.on('message_sent', onMessageSent);
    socket.on('message_error', onMessageError);

    socketRef.current = socket;

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [url, contactId, onMessage, onMessageSent, onMessageError]);

  const sendMessage = useCallback((content: string) => {
    if (!socketRef.current || !isConnected) {
      console.error('WebSocket not connected');
      return;
    }

    socketRef.current.emit('send_message', { content });
  }, [isConnected]);

  return {
    isConnected,
    sendMessage,
    socket: socketRef.current
  };
};
