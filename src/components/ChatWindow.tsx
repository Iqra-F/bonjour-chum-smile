// ChatWindow.tsx

import { useState, useRef, useEffect } from 'react';
import { X, Send, ArrowUp } from 'lucide-react';
import { MessageList } from './MessageList';
import { TypingIndicator } from './TypingIndicator';
import { Message } from '../types/chat';

interface ChatWindowProps {
  messages: Message[];
  onSendMessage: (content: string) => void;
  onClose: () => void;
  isConnected: boolean;
  hasMore: boolean;
  isLoadingMore: boolean;
  onLoadMore: () => void;
  addMessage: (content: string, sender: 'user' | 'bot' | 'dentist', timestamp?: string) => Promise<void>;
  updateActivity: () => void;
}

//  NEW: Check if bot should respond
const checkBotStatus = async (contactId: string): Promise<boolean> => {
  try {
    console.log('🔍 Checking bot status for contact:', contactId);
    
    const response = await fetch(
      `https://omnidentai-crm.onrender.com/api/conversation-control/should-respond/${contactId}`,
      {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' }
      }
    );

    if (!response.ok) {
      console.error(' Bot status check failed:', response.status);
      return true; // Default to allowing bot on error
    }

    const data = await response.json();
    console.log('🤖 Bot status response:', data);
    
    return data.shouldBotRespond === true;
    
  } catch (error) {
    console.error(' Error checking bot status:', error);
    return true; // Default to allowing bot on error
  }
};

const triggerBotResponse = async (message: string, contactId: string) => {
  try {
    const userName = localStorage.getItem('user_name') || 'User';
    const userEmail = localStorage.getItem('user_email') || '';
    
    console.log('🤖 Triggering bot response via N8N');
    
    const response = await fetch('https://n8n.3dsmilesolutions.ai/webhook/omnidentai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: message,
        contact_id: contactId,
        session_id: sessionStorage.getItem('current_session_id'),
        name: userName,
        email: userEmail,
        channel: 'webchat',
        timestamp: new Date().toISOString()
      })
    });

    if (!response.ok) {
      console.error(' Bot webhook failed:', response.status);
      return null;
    }

    const data = await response.json();
    console.log('🔍 Raw N8N response:', data);
    return data;
    
  } catch (error) {
    console.error(' Error triggering bot:', error);
    return null;
  }
};

export const ChatWindow = ({
  messages,
  onSendMessage,
  onClose,
  isConnected,
  hasMore,
  isLoadingMore,
  onLoadMore,
  addMessage,
  updateActivity
}: ChatWindowProps) => {
  const [inputValue, setInputValue] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const prevMessageCountRef = useRef(messages.length);

  useEffect(() => {
    inputRef.current?.focus();
    audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
  }, []);

  const playNotificationSound = (frequency: number, duration: number = 0.1) => {
    if (!audioContextRef.current) return;
    
    const ctx = audioContextRef.current;
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    oscillator.frequency.value = frequency;
    oscillator.type = 'sine';
    
    gainNode.gain.setValueAtTime(0.3, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);
    
    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + duration);
  };

  useEffect(() => {
    if (messages.length > prevMessageCountRef.current) {
      const lastMessage = messages[messages.length - 1];
      
      if (lastMessage.sender === 'bot') {
        playNotificationSound(800, 0.15);
      } else if (lastMessage.sender === 'dentist') {
        playNotificationSound(600, 0.1);
        setTimeout(() => playNotificationSound(600, 0.1), 150);
      } else if (lastMessage.sender === 'user') {
        playNotificationSound(400, 0.12);
      }
    }
    prevMessageCountRef.current = messages.length;
  }, [messages]);

  const handleSend = async () => {
    const message = inputValue.trim();
    if (!message || isSending) return;

    const contactId = localStorage.getItem('ghl_contact_id');
    if (!contactId) {
      console.error(' No contact ID found');
      return;
    }

    updateActivity();
    setIsSending(true);
    setInputValue('');

    console.log('📤 User sending message:', message);
    
    // Step 1: Display user message immediately
    await addMessage(message, 'user');
    
    // Step 2: Emit to WebSocket (backend saves user message)
    if (isConnected) {
      console.log('📡 Emitting via WebSocket');
      onSendMessage(message);
    }
    
    //  Step 3: CHECK IF BOT SHOULD RESPOND
    console.log('🔍 Checking if bot should respond...');
    const shouldBotRespond = await checkBotStatus(contactId);
    
    if (!shouldBotRespond) {
      console.log('🛑 Bot is paused - dentist will respond manually');
      
      //  Show holding message
      setTimeout(async () => {
        await addMessage(
          "Thank you for your message! A team member will respond to you shortly.",
          'bot'
        );
      }, 500);
      
      setIsSending(false);
      return; //  STOP HERE - Don't call N8N webhook
    }
    
    //  Step 4: Bot is active - proceed with N8N webhook
    console.log('🤖 Bot is active - triggering N8N response...');
    setIsTyping(true);
    const botResponse = await triggerBotResponse(message, contactId);
    setIsTyping(false);
    
    if (botResponse) {
      console.log('🔍 Raw bot response:', botResponse);
      
      try {
        let parsedMessages = null;
        
        if (botResponse.split_json) {
          if (typeof botResponse.split_json === 'string') {
            console.log('🔧 Parsing split_json string...');
            parsedMessages = JSON.parse(botResponse.split_json);
            console.log(' Parsed messages:', parsedMessages);
          } else if (typeof botResponse.split_json === 'object') {
            parsedMessages = botResponse.split_json;
          }
        }
        
        if (parsedMessages && typeof parsedMessages === 'object' && !Array.isArray(parsedMessages)) {
          const messageValues = Object.values(parsedMessages);
          console.log('📝 Message values:', messageValues);
          
          for (const msg of messageValues) {
            if (msg && typeof msg === 'string' && msg.trim()) {
              console.log('🤖 Adding bot message:', msg);
              await addMessage(msg, 'bot');
              
              if (messageValues.length > 1) {
                await new Promise(resolve => setTimeout(resolve, 800));
              }
            }
          }
        } 
        else if (botResponse.message && typeof botResponse.message === 'string') {
          console.log('🤖 Adding bot message:', botResponse.message);
          await addMessage(botResponse.message, 'bot');
        } 
        else if (typeof botResponse === 'string') {
          console.log('🤖 Adding bot message:', botResponse);
          await addMessage(botResponse, 'bot');
        } 
        else {
          console.warn('⚠️ Could not parse bot response:', botResponse);
        }
        
      } catch (parseError) {
        console.error(' Error parsing bot response:', parseError);
        console.log('Failed response:', botResponse);
      }
    }
    
    setIsSending(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="absolute bottom-20 right-0 w-[530px] max-w-[calc(100vw-40px)] h-[550px] max-h-[calc(100vh-140px)] md:max-h-[550px] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-white/20 animate-slideUp">
      <div className="bg-gradient-to-br from-emerald-200 to-emerald-400 text-[#112359] px-5 py-3 flex items-center justify-between relative overflow-hidden">
        <div className="relative z-10">
          <div className="text-base font-semibold">OmniDent AI</div>
        </div>
        <button
          onClick={onClose}
          className="bg-transparent border-none text-[#112359] cursor-pointer text-2xl p-1 rounded hover:bg-[#112359]/10 transition-colors relative z-10"
        >
          <X className="w-6 h-6" />
        </button>
      </div>

      <div ref={messagesContainerRef} className="flex-1 p-5 overflow-y-auto bg-gradient-to-b from-slate-50 to-slate-100 relative">
        <MessageList 
          messages={messages} 
          hasMore={hasMore}
          onLoadMore={onLoadMore}
          isLoadingMore={isLoadingMore}
        />
        {isTyping && <div className="bg-white flex justify-center items-center py-3 px-4 w-fit rounded-2xl"><TypingIndicator /></div>}
      </div>

      <div className="p-5 border-t border-slate-200 bg-white">
        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={updateActivity}
            onInput={updateActivity}
            placeholder="Type your message..."
            className="flex-1 min-h-[40px] max-h-[100px] p-3 bg-slate-100 border border-slate-300 rounded-lg text-sm outline-none transition-all resize-none focus:border-emerald-400 focus:shadow-[0_0_0_2px_rgba(52,211,153,0.1)]"
            rows={1}
          />
          <button
            onClick={handleSend}
            disabled={!inputValue.trim() || isSending}
            className="w-11 h-11 rounded-full bg-gradient-to-br from-emerald-300 to-emerald-500 border-none cursor-pointer flex items-center justify-center transition-all hover:scale-105 hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex-shrink-0"
          >
            <Send className="w-[18px] h-[18px] text-[#112359]" />
          </button>
        </div>
      </div>
    </div>
  );
};