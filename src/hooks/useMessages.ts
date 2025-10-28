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

  // ✅ ONLY save bot messages (user messages saved by backend via WebSocket)
  if (sender === 'bot' && contactId) {
    const email = localStorage.getItem('user_email');
    if (!email) {
      console.warn('⚠️ No email found');
      return;
    }

    try {
      console.log('=== SAVE MESSAGE DEBUG ===');
      console.log('Sender:', sender);
      console.log('ContactId:', contactId);
      console.log('Email:', email);
      console.log('Content preview:', content.substring(0, 50));
      console.log('SessionId:', sessionStorage.getItem('current_session_id'));
      
      console.log('🔐 Calling setUserContext...');
      const contextSet = await setUserContext(contactId, email);
      console.log('🔐 setUserContext result:', contextSet);
      
      if (!contextSet) {
        console.error('❌ RLS context failed - setUserContext returned false');
        console.log('=== END SAVE DEBUG ===');
        return;
      }

      console.log('⏳ Waiting 150ms for RLS propagation...');
      await new Promise((resolve) => setTimeout(resolve, 150));

      console.log(`💾 Attempting Supabase insert for ${sender} message...`);
      
      const insertPayload = {
        contact_id: contactId,
        user_email: email,
        session_id: sessionStorage.getItem('current_session_id'),
        message: content,
        sender: sender,
        channel: 'webchat',
        created_at: messageTimestamp,
      };
      
      console.log('Insert payload:', insertPayload);
      
      const { data, error } = await supabase
        .from('chat_messages')
        .insert(insertPayload)
        .select();

      if (error) {
        console.error(`❌ Supabase insert FAILED for ${sender}:`, error);
        console.error('Error code:', error.code);
        console.error('Error message:', error.message);
        console.error('Error hint:', error.hint);
        console.error('Full error:', JSON.stringify(error, null, 2));
      } else {
        console.log(`✅ ${sender} message saved successfully!`);
        console.log('Saved data:', data);
      }
      console.log('=== END SAVE DEBUG ===');
    } catch (error) {
      console.error(`❌ Exception saving ${sender} message:`, error);
      console.log('=== END SAVE DEBUG ===');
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

    console.log('=== LOAD MESSAGES DEBUG ===');
    console.log('Hook contactId:', contactId);
    console.log('localStorage ghl_contact_id:', localStorage.getItem('ghl_contact_id'));
    console.log('localStorage user_email:', email);
    
    console.log('🔐 Setting RLS context for loading...');
    const contextSet = await setUserContext(contactId, email);
    console.log('🔐 setUserContext result:', contextSet);
    
    if (!contextSet) {
      console.error('❌ RLS context failed for loading');
      console.log('=== END LOAD DEBUG ===');
      setIsLoading(false);
      return;
    }
    
    console.log('⏳ Waiting 150ms...');
    await new Promise(resolve => setTimeout(resolve, 150));

    console.log('📚 Querying Supabase...');
    console.log('Query: contact_id =', contactId);
    
    const { data, error } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('contact_id', contactId)
      .order('created_at', { ascending: false })
      .range(0, 24);

    console.log('Query completed');
    console.log('Error:', error);
    console.log('Data count:', data?.length);
    console.log('First 2 messages:', data?.slice(0, 2));

    if (error) {
      console.error('❌ Supabase query FAILED:', error);
      console.error('Error code:', error.code);
      console.error('Error message:', error.message);
      console.error('Error hint:', error.hint);
      console.error('Full error:', JSON.stringify(error, null, 2));
      console.log('=== END LOAD DEBUG ===');
      setIsLoading(false);
      return;
    }

    if (data && data.length > 0) {
      console.log(`✅ Loaded ${data.length} messages from DB`);
      
      const loadedMessages: Message[] = data.reverse().map(msg => ({
        id: msg.id,
        content: msg.message,
        sender: msg.sender === 'client' ? 'dentist' : msg.sender,
        timestamp: msg.created_at,
        sessionId: msg.session_id
      }));

      console.log('Mapped', loadedMessages.length, 'messages to state');
      setMessages(loadedMessages);
      processedIdsRef.current.clear();
      processingRef.current.clear();
    } else {
      console.log('ℹ️ No messages found in DB for contactId:', contactId);
      console.log('💡 Check Supabase chat_messages table manually');
    }
    console.log('=== END LOAD DEBUG ===');
  } catch (error) {
    console.error('❌ Exception loading messages:', error);
    console.log('=== END LOAD DEBUG ===');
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
