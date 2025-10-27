import { useState, useEffect } from 'react';
import { MessageCircle } from 'lucide-react';
import { ChatWindow } from './ChatWindow';
import { FormOverlay } from './FormOverlay';
import { useWebSocket } from '../hooks/useWebSocket';
import { useMessages } from '../hooks/useMessages';
import { useSession } from '../hooks/useSession';

const WEBSOCKET_URL = 'http://localhost:5000';
const INACTIVITY_TIMEOUT = 2 * 60 * 1000;

export const ChatWidget = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [contactId, setContactId] = useState<string | null>(null);
  const [showPrompt, setShowPrompt] = useState(true);

  const { sessionActive, startSession, updateActivity } = useSession();
  const { messages, addMessage, addMessageToDOM, loadMessages, clearMessages } = useMessages(contactId);

  const { isConnected, sendMessage } = useWebSocket({
    url: WEBSOCKET_URL,
    contactId,
    onMessage: async (data) => {
      console.log('📩 Received message via WebSocket:', data);
      
      // ⚠️ CRITICAL: Skip user's own messages (already displayed optimistically)
      if (data.sender === 'user') {
        console.log('⚠️ Skipping own message from WebSocket');
        return;
      }
      
      const sender = data.sender === 'client' ? 'dentist' : data.sender;
      
      // Display and save bot messages
      if (sender === 'bot') {
        console.log('💾 Saving bot message to Supabase');
        await addMessage(data.message, sender, data.timestamp);
      } else {
        // Just display dentist messages (already saved by server)
        console.log('👨‍⚕️ Displaying dentist message (server already saved)');
        addMessageToDOM(data.message, sender, data.timestamp);
      }
    },
    onMessageSent: () => {
      console.log('✅ Message sent confirmation');
    },
    onMessageError: (data) => {
      console.error('❌ Message error:', data);
    }
  });

  useEffect(() => {
    const storedContactId = localStorage.getItem('ghl_contact_id');
    const emailVerified = localStorage.getItem('email_verified');
    
    if (storedContactId && emailVerified) {
      setContactId(storedContactId);
    }
  }, []);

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
      loadMessages();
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
    setContactId(newContactId);
    setShowForm(false);
    startSession();
    loadMessages();
    sessionStorage.setItem('chat_session_active', 'true');
    sessionStorage.setItem('session_active', 'true');
    sessionStorage.setItem('last_activity', Date.now().toString());
  };

  const handleClose = () => {
    setIsOpen(false);
    if (!contactId) {
      setTimeout(() => setShowPrompt(true), 500);
    }
  };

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
        className="w-[90px] h-[90px] rounded-full bg-gradient-to-br from-emerald-200 to-emerald-400 border-none cursor-pointer flex items-center justify-center shadow-lg hover:translate-y-[-5px] hover:scale-110 transition-all relative overflow-hidden"
      >
        <MessageCircle className="w-9 h-9 text-[#112359] relative z-10" />
      </button>

      {isOpen && !showForm && (
        <ChatWindow
          messages={messages}
          onSendMessage={sendMessage}
          onClose={handleClose}
          isConnected={isConnected}
          addMessage={addMessage}
          updateActivity={updateActivity}
        />
      )}

      {isOpen && showForm && (
        <FormOverlay
          onComplete={handleFormComplete}
          onClose={handleClose}
        />
      )}
    </div>
  );
};
