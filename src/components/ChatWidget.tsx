import { useState, useEffect, useRef } from 'react';
import { MessageCircle } from 'lucide-react';
import { ChatWindow } from './ChatWindow';
import { FormOverlay } from './FormOverlay';
import { useWebSocket } from '../hooks/useWebSocket';
import { useMessages } from '../hooks/useMessages';
import { useSession } from '../hooks/useSession';

// Production WebSocket URL - Build: 2025-11-28T16:00:00Z - Force fresh deploy v3
const WEBSOCKET_URL = 'https://omnidentai-crm.onrender.com';
const INACTIVITY_TIMEOUT = 5 * 60 * 1000; // 5 minutes

// Debug log to verify correct URL is deployed
console.log('🚀 ChatWidget initialized with WebSocket URL:', WEBSOCKET_URL);

export const ChatWidget = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [contactId, setContactId] = useState<string | null>(null);
  const [showPrompt, setShowPrompt] = useState(true);
  const chatWindowRef = useRef<HTMLDivElement>(null);

  const { sessionActive, startSession, updateActivity } = useSession();
  const { messages, addMessage, addMessageToDOM, loadMessages, clearMessages, hasMore, isLoading } = useMessages(contactId);

  const handleLoadMore = () => {
    loadMessages(true);
  };

const { isConnected, sendMessage } = useWebSocket({
  url: WEBSOCKET_URL,
  contactId,
  onMessage: async (data) => {
    console.log('📩 Received message via WebSocket:', data);
    
    // ⚠️ User messages already skipped in useWebSocket hook
    
    const sender = data.sender === 'client' ? 'dentist' : data.sender;
    
    // Only display dentist messages (bot handled by N8N webhook)
    if (sender === 'dentist') {
      console.log('👨‍⚕️ Displaying dentist message from CRM');
      addMessageToDOM(data.message, sender, data.timestamp);
    }
  },
  onMessageSent: () => {
    console.log(' Message sent confirmation (CRM received)');
  },
  onMessageError: (data) => {
    console.error(' Message error:', data);
  }
});
  useEffect(() => {
    const storedContactId = localStorage.getItem('ghl_contact_id');
    const emailVerified = localStorage.getItem('email_verified');
    
    if (storedContactId && emailVerified) {
      setContactId(storedContactId);
    }
  }, []);

// Auto-load messages whenever the widget opens with a known contact
useEffect(() => {
  if (isOpen && !showForm && contactId) {
    console.log('📚 Loading messages on open for contact_id:', contactId);
    loadMessages();
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [isOpen, showForm, contactId]); //  Removed loadMessages from deps

  const toggleChat = () => {
    const lastActivity = sessionStorage.getItem('last_activity');
    const now = Date.now();
    const timeSinceActivity = lastActivity 
      ? now - parseInt(lastActivity)
      : Infinity;

    const verificationTimestamp = localStorage.getItem('verification_timestamp');
    const verificationAge = verificationTimestamp ? (now - parseInt(verificationTimestamp)) : Infinity;
    const maxVerificationAge = 12 * 60 * 60 * 1000;

    if (contactId && timeSinceActivity < INACTIVITY_TIMEOUT) {
      setIsOpen(true);
      setShowForm(false);
      setShowPrompt(false);
      // loadMessages();
      updateActivity();
    } else if (contactId && verificationAge < maxVerificationAge) {
      setIsOpen(true);
      setShowForm(true);
      setShowPrompt(false);
    } else {
      setIsOpen(true);
      setShowForm(true);
      setShowPrompt(false);
    }
  };

  const handleFormComplete = (newContactId: string) => {
    console.log('📋 Form complete with contact_id:', newContactId);
    setContactId(newContactId);
    setShowForm(false);
    startSession();
    sessionStorage.setItem('chat_session_active', 'true');
    sessionStorage.setItem('session_active', 'true');
    sessionStorage.setItem('last_activity', Date.now().toString());
    
    // Wait for contactId state to update before loading
    setTimeout(() => {
      console.log('📚 Attempting to load messages for contact_id:', newContactId);
      loadMessages();
    }, 100);
  };

  const handleClose = () => {
    setIsOpen(false);
    if (!contactId) {
      setTimeout(() => setShowPrompt(true), 500);
    }
  };

  // Close chat when clicking outside
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (chatWindowRef.current && !chatWindowRef.current.contains(event.target as Node)) {
        // Don't close if clicking the toggle button
        const target = event.target as HTMLElement;
        if (target.closest('.chat-toggle-btn')) return;
        
        handleClose();
      }
    };

    // Add delay to prevent immediate closing on open
    const timeoutId = setTimeout(() => {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
    }, 100);

    return () => {
      clearTimeout(timeoutId);
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isOpen, contactId]);

  return (
    <div className="fixed bottom-8 right-8 z-[1000] font-sans">
      {!isOpen && showPrompt && (
        <div
          onClick={toggleChat}
          className="absolute bottom-24 right-12 bg-gradient-to-br from-white to-slate-50 text-[#112359] px-5 py-3 rounded-[25px] text-base font-semibold shadow-lg border-2 border-emerald-200/50 cursor-pointer transition-all hover:translate-y-[-8px] hover:scale-110 hover:shadow-xl hover:border-emerald-300 whitespace-nowrap animate-pulse"
        >
          Message me 💬
        </div>
      )}

      <button
        onClick={toggleChat}
        className="chat-toggle-btn w-[90px] h-[90px] rounded-full bg-gradient-to-br from-emerald-200 to-emerald-400 border-none cursor-pointer flex items-center justify-center shadow-lg hover:translate-y-[-5px] hover:scale-110 transition-all relative overflow-hidden"
      >
        <MessageCircle className="w-9 h-9 text-[#112359] relative z-10" />
      </button>

      <div ref={chatWindowRef}>
        {isOpen && !showForm && (
          <ChatWindow
            messages={messages}
            onSendMessage={sendMessage}
            onClose={handleClose}
            isConnected={isConnected}
            hasMore={hasMore}
            isLoadingMore={isLoading}
            onLoadMore={handleLoadMore}
            addMessage={addMessage}
            updateActivity={updateActivity}
          />
        )}

        {isOpen && showForm && (
          <FormOverlay
            onComplete={handleFormComplete}
            onClose={handleClose}
            clearMessages={clearMessages}
          />
        )}
      </div>
    </div>
  );
};
