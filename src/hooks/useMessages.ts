import { useState, useCallback, useRef } from 'react';
import { Message } from '../types/chat';
import { supabase, setUserContext } from '../lib/supabase';

export const useMessages = (contactId: string | null) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [offset, setOffset] = useState(0);
  const processedIdsRef = useRef<Set<string>>(new Set());
  const processingRef = useRef<Map<string, boolean>>(new Map());
  const MESSAGES_PER_PAGE = 25;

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

  // ✅ Save both user and bot messages to Supabase
  if ((sender === 'user' || sender === 'bot') && contactId) {
    const email = localStorage.getItem('user_email');
    if (!email) {
      console.warn('⚠️ No email found');
      return;
    }

    try {
      console.log(`🔐 Setting RLS context for ${sender}...`);
      const contextSet = await setUserContext(contactId, email);
      
      if (!contextSet) {
        console.error('❌ RLS context failed');
        return;
      }

      // ✅ CRITICAL: Increase wait time for RLS propagation
      await new Promise((resolve) => setTimeout(resolve, 400)); // Changed from 150ms

      console.log(`💾 Saving ${sender} message to Supabase...`);
      
      // ✅ Add retry mechanism
      let attempts = 0;
      let saved = false;
      let lastError = null;

      while (attempts < 3 && !saved) {
        attempts++;
        
        const { data, error } = await supabase
          .from('chat_messages')
          .insert({
            contact_id: contactId,
            user_email: email,
            session_id: sessionStorage.getItem('current_session_id'),
            message: content,
            sender: sender,
            channel: 'webchat',
            created_at: messageTimestamp,
          })
          .select();

        if (error) {
          lastError = error;
          console.warn(`⚠️ Save attempt ${attempts} failed:`, error.message);
          
          if (attempts < 3) {
            // Wait and retry with fresh RLS context
            console.log(`🔄 Retrying in 200ms...`);
            await new Promise((resolve) => setTimeout(resolve, 200));
            await setUserContext(contactId, email);
            await new Promise((resolve) => setTimeout(resolve, 200));
          }
        } else {
          saved = true;
          console.log(`✅ ${sender} message saved successfully on attempt ${attempts}`);
        }
      }

      if (!saved && lastError) {
        console.error(`❌ Failed to save ${sender} message after 3 attempts:`, lastError);
      }
      
    } catch (error) {
      console.error(`❌ Error saving ${sender} message:`, error);
    }
  }
}, [addMessageToDOM, contactId]);

 const loadMessages = useCallback(async (loadMore = false) => {
  if (!contactId) {
    console.error('❌ No contactId provided to loadMessages');
    return;
  }

  setIsLoading(true);
  
  try {
    const email = localStorage.getItem('user_email');
    if (!email) {
      console.error('❌ No email in localStorage');
      setIsLoading(false);
      return;
    }

    const currentOffset = loadMore ? offset : 0;
    console.log('=== LOAD MESSAGES DEBUG ===');
    console.log('Load more:', loadMore);
    console.log('Offset:', currentOffset);
    console.log('Hook contactId:', contactId);
    
    console.log('🔐 Setting RLS context for loading...');
    const contextSet = await setUserContext(contactId, email);
    
    if (!contextSet) {
      console.error('❌ RLS context failed for loading');
      setIsLoading(false);
      return;
    }
    
    await new Promise(resolve => setTimeout(resolve, 150));

    console.log('📚 Querying Supabase...');
    
    const { data, error } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('contact_id', contactId)
      .order('created_at', { ascending: false })
      .range(currentOffset, currentOffset + MESSAGES_PER_PAGE - 1);

    if (error) {
      console.error('❌ Supabase query FAILED:', error);
      setIsLoading(false);
      return;
    }

    if (data) {
      console.log(`✅ Loaded ${data.length} messages from DB`);
      
      // Reverse to show in chronological order (oldest to newest)
      const loadedMessages: Message[] = data.reverse().map(msg => ({
        id: msg.id,
        content: msg.message,
        sender: msg.sender === 'client' ? 'dentist' : msg.sender,
        timestamp: msg.created_at,
        sessionId: msg.session_id
      }));

      if (loadMore) {
        // Prepend older messages to the top
        setMessages(prev => [...loadedMessages, ...prev]);
      } else {
        // Initial load - show most recent messages
        setMessages(loadedMessages);
        processedIdsRef.current.clear();
        processingRef.current.clear();
      }
      
      setOffset(currentOffset + data.length);
      setHasMore(data.length === MESSAGES_PER_PAGE);
    }
  } catch (error) {
    console.error('❌ Exception loading messages:', error);
  } finally {
    setIsLoading(false);
  }
}, [contactId, offset, MESSAGES_PER_PAGE]);

  const clearMessages = useCallback(() => {
    setMessages([]);
    setOffset(0);
    setHasMore(true);
    processedIdsRef.current.clear();
    processingRef.current.clear();
  }, []);

  return {
    messages,
    isLoading,
    hasMore,
    addMessage,
    addMessageToDOM,
    loadMessages,
    clearMessages
  };
};
