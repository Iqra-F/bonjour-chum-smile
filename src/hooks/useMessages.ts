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

  // ✅ CRITICAL: Use FRESH contact_id from localStorage, NOT stale prop
  const freshContactId = localStorage.getItem('ghl_contact_id');
  const email = localStorage.getItem('user_email');

  // Save user AND bot messages
  if ((sender === 'user' || sender === 'bot') && freshContactId && email) {
    try {
      console.log('🔐 Setting RLS context for:', freshContactId, email);
      
      // ✅ Set context with FRESH contactId
      const contextSet = await setUserContext(freshContactId, email);
      
      if (!contextSet) {
        console.error('❌ Failed to set RLS context, cannot save message');
        return;
      }
      
      // ✅ Wait for RLS to propagate
      await new Promise(resolve => setTimeout(resolve, 100));

      console.log(`💾 Saving ${sender} message to Supabase`);
      const { data, error } = await supabase
        .from('chat_messages')
        .insert({
          contact_id: freshContactId, // ✅ Use FRESH contactId
          user_email: email,
          session_id: sessionStorage.getItem('current_session_id'),
          message: content,
          sender: sender,
          channel: 'webchat',
          created_at: messageTimestamp
        })
        .select();

      if (error) {
        console.error(`❌ Failed to save ${sender} message:`, error);
        console.error('Error details:', JSON.stringify(error, null, 2));
      } else {
        console.log(`✅ ${sender} message saved successfully:`, data);
      }
    } catch (error) {
      console.error(`❌ Error saving ${sender} message:`, error);
    }
  }
}, [addMessageToDOM]);

 const loadMessages = useCallback(async () => {
  // ✅ CRITICAL: Use FRESH contact_id from localStorage, NOT stale prop
  const freshContactId = localStorage.getItem('ghl_contact_id');
  const email = localStorage.getItem('user_email');
  
  if (!freshContactId) {
    console.warn('⚠️ No contactId, cannot load messages');
    return;
  }

  setIsLoading(true);
  try {
    if (!email) {
      console.warn('⚠️ No email found, cannot load messages');
      setIsLoading(false);
      return;
    }

    console.log('🔐 Setting RLS context for loading messages:', freshContactId, email);
    console.log('📊 Stored contact_id in localStorage:', freshContactId);
    
    // ✅ Set context with FRESH contactId
    const contextSet = await setUserContext(freshContactId, email);
    
    if (!contextSet) {
      console.error('❌ Failed to set RLS context for loading');
      setIsLoading(false);
      return;
    }
    
    // ✅ Wait for RLS to propagate
    await new Promise(resolve => setTimeout(resolve, 150));

    console.log('📚 Loading messages from Supabase for:', freshContactId);
    const { data, error } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('contact_id', freshContactId) // ✅ Use FRESH contactId
      .order('created_at', { ascending: false })
      .range(0, 24);

    if (error) {
      console.error('❌ Failed to load messages:', error);
      console.error('Error details:', JSON.stringify(error, null, 2));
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
      
      // ✅ Clear duplicate tracking when loading fresh
      processedIdsRef.current.clear();
      processingRef.current.clear();
    } else {
      console.log('ℹ️ No messages found for contactId:', contactId);
      console.log('💡 Check if messages exist in DB for this contact_id');
    }
  } catch (error) {
    console.error('❌ Error loading messages:', error);
  } finally {
    setIsLoading(false);
  }
}, []); // ✅ Remove contactId dependency - use fresh value from localStorage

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
