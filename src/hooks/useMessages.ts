import { useState, useCallback, useRef } from 'react';
import { Message } from '../types/chat';
import { supabase, setUserContext } from '../lib/supabase';

export const useMessages = (contactId: string | null) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const processedIdsRef = useRef<Set<string>>(new Set());
  const processingRef = useRef<Map<string, boolean>>(new Map());

  const addMessageToDOM = useCallback((
    content: string,
    sender: 'user' | 'bot' | 'dentist',
    timestamp: string
  ) => {
    const messageKey = `${sender}-${content}-${timestamp}`;

    if (processedIdsRef.current.has(messageKey)) {
      console.log('⚠️ Duplicate message detected, skipping');
      return;
    }

    if (processingRef.current.get(messageKey)) {
      console.log('⚠️ Message currently processing, skipping');
      return;
    }

    processingRef.current.set(messageKey, true);

    const newMessage: Message = {
      id: `${Date.now()}-${Math.random()}`,
      content,
      sender,
      timestamp,
      sessionId: sessionStorage.getItem('current_session_id') || ''
    };

    setMessages((prev) => [...prev, newMessage]);
    processedIdsRef.current.add(messageKey);
    processingRef.current.delete(messageKey);
  }, []);

  const addMessage = useCallback(async (
    content: string,
    sender: 'user' | 'bot' | 'dentist',
    timestamp?: string
  ) => {
    const messageTimestamp = timestamp || new Date().toISOString();
    addMessageToDOM(content, sender, messageTimestamp);

    const message = {
      content,
      sender,
      timestamp: messageTimestamp,
      sessionId: sessionStorage.getItem('current_session_id') || ''
    };

    // ⚠️ CRITICAL: Only save bot messages (user/dentist saved by server)
    if (sender === 'bot' && contactId) {
      const email = localStorage.getItem('user_email');
      if (!email) {
        console.warn('⚠️ No email found, cannot save bot message');
        return;
      }

      try {
        console.log('🔐 Setting RLS context for:', contactId, email);
        await setUserContext(contactId, email);
        await new Promise(resolve => setTimeout(resolve, 50));

        console.log('💾 Saving bot message to Supabase');
        const { error } = await supabase
          .from('chat_messages')
          .insert({
            contact_id: contactId,
            user_email: email,
            session_id: sessionStorage.getItem('current_session_id'),
            message: content,
            sender: sender,
            channel: 'webchat',
            created_at: messageTimestamp
          });

        if (error) {
          console.error('❌ Failed to save bot message:', error);
        } else {
          console.log('✅ Bot message saved successfully');
        }
      } catch (error) {
        console.error('❌ Error saving bot message:', error);
      }
    }
  }, [contactId, addMessageToDOM]);

  const loadMessages = useCallback(async () => {
    if (!contactId) return;

    setIsLoading(true);
    try {
      const email = localStorage.getItem('user_email');
      if (!email) {
        console.warn('⚠️ No email found, cannot load messages');
        setIsLoading(false);
        return;
      }

      console.log('🔐 Setting RLS context for loading messages:', contactId, email);
      await setUserContext(contactId, email);

      console.log('📚 Loading messages from Supabase');
      const { data, error } = await supabase
        .from('chat_messages')
        .select('*')
        .eq('contact_id', contactId)
        .order('created_at', { ascending: false })
        .range(0, 24);

      if (error) {
        console.error('❌ Failed to load messages:', error);
        throw error;
      }

      if (data && data.length > 0) {
        console.log(`✅ Loaded ${data.length} messages`);
        const recentMessages = data.reverse();
        const loadedMessages: Message[] = recentMessages.map(msg => ({
          id: msg.id,
          content: msg.message,
          sender: msg.sender === 'client' ? 'dentist' : msg.sender,
          timestamp: msg.created_at,
          sessionId: msg.session_id
        }));

        setMessages(loadedMessages);
      } else {
        console.log('ℹ️ No messages found');
      }
    } catch (error) {
      console.error('❌ Error loading messages:', error);
    } finally {
      setIsLoading(false);
    }
  }, [contactId]);

  const clearMessages = useCallback(() => {
    setMessages([]);
    processedIdsRef.current.clear();
    processingRef.current.clear();
  }, []);

  return {
    messages,
    isLoading,
    addMessage,
    addMessageToDOM,
    loadMessages,
    clearMessages
  };
};
