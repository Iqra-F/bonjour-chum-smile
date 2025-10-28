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

  // Save user and bot messages directly to Supabase
  if ((sender === 'user' || sender === 'bot') && contactId) {
    const email = localStorage.getItem('user_email');
    if (!email) {
      console.warn('⚠️ No email found');
      return;
    }

    try {
      console.log('🔐 Setting RLS context for:', contactId, email);
      const contextSet = await setUserContext(contactId, email);
      if (!contextSet) {
        console.error('❌ RLS context failed');
        return;
      }

      // Wait for RLS to propagate
      await new Promise((resolve) => setTimeout(resolve, 150));

      console.log(`💾 Saving ${sender} message directly to Supabase`);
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
        console.error(`❌ Failed to save ${sender} message:`, error);
        console.error('Error details:', JSON.stringify(error, null, 2));
      } else {
        console.log(`✅ ${sender} message saved successfully`);
      }
    } catch (error) {
      console.error(`❌ Error saving ${sender} message:`, error);
    }
  }
}, [addMessageToDOM, contactId]);

 const loadMessages = useCallback(async () => {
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

    console.log('🔐 Setting RLS context for loading:', contactId, email);
    const contextSet = await setUserContext(contactId, email);
    
    if (!contextSet) {
      console.error('❌ RLS context failed for loading');
      setIsLoading(false);
      return;
    }
    
    await new Promise(resolve => setTimeout(resolve, 150));

    console.log('📚 Loading messages for contactId:', contactId);
    const { data, error } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('contact_id', contactId)
      .order('created_at', { ascending: false })
      .range(0, 24);

    if (error) {
      console.error('❌ Load error:', error);
      console.error('Error details:', JSON.stringify(error, null, 2));
      setIsLoading(false);
      return;
    }

    if (data && data.length > 0) {
      console.log(`✅ Loaded ${data.length} messages`);
      const loadedMessages: Message[] = data.reverse().map(msg => ({
        id: msg.id,
        content: msg.message,
        sender: msg.sender === 'client' ? 'dentist' : msg.sender,
        timestamp: msg.created_at,
        sessionId: msg.session_id
      }));

      setMessages(loadedMessages);
      processedIdsRef.current.clear();
      processingRef.current.clear();
    } else {
      console.log('ℹ️ No messages found in DB for:', contactId);
    }
  } catch (error) {
    console.error('❌ Exception loading messages:', error);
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
