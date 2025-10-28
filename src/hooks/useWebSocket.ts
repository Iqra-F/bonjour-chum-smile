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
  
  // ✅ Store callbacks in refs to avoid re-creating socket
  const onMessageRef = useRef(onMessage);
  const onMessageSentRef = useRef(onMessageSent);
  const onMessageErrorRef = useRef(onMessageError);

  // ✅ Update refs when callbacks change
  useEffect(() => {
    onMessageRef.current = onMessage;
    onMessageSentRef.current = onMessageSent;
    onMessageErrorRef.current = onMessageError;
  }, [onMessage, onMessageSent, onMessageError]);

  useEffect(() => {
    if (!contactId) {
      console.log('⚠️ No contactId, skipping WebSocket connection');
      return;
    }

    console.log('🔌 Initializing WebSocket connection to:', url);
    
    const socket = io(url, {
      auth: { contactId },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5
    });

    socket.on('connect', () => {
      console.log('✅ WebSocket connected, socket ID:', socket.id);
      setIsConnected(true);
    });

    socket.on('disconnect', (reason) => {
      console.log('🔌 WebSocket disconnected:', reason);
      setIsConnected(false);
    });

    socket.on('connect_error', (error) => {
      console.error('❌ Connection error:', error.message);
      setIsConnected(false);
    });

    socket.on('new_message', (data) => {
      console.log('📩 Received new_message:', data);
      
      // Skip user's own messages
      if (data.sender === 'user') {
        console.log('⚠️ Skipping own message');
        return;
      }
      
      onMessageRef.current(data);
    });

    socket.on('message_sent', (data) => {
      console.log('✅ Received message_sent confirmation');
      onMessageSentRef.current(data);
    });
    
    socket.on('message_error', (data) => {
      console.error('❌ Received message_error:', data);
      onMessageErrorRef.current(data);
    });

    socketRef.current = socket;

    return () => {
      console.log('🧹 Cleaning up WebSocket connection');
      socket.disconnect();
      socketRef.current = null;
    };
  }, [url, contactId]); // ✅ Only url and contactId as dependencies

  const sendMessage = useCallback((content: string) => {
    if (!socketRef.current) {
      console.error('❌ Socket ref is null');
      return;
    }
    
    if (!isConnected) {
      console.error('❌ WebSocket not connected, state:', isConnected);
      return;
    }

    console.log('📤 Emitting send_message:', content);
    socketRef.current.emit('send_message', { content });
  }, [isConnected]);

  return {
    isConnected,
    sendMessage,
    socket: socketRef.current
  };
};