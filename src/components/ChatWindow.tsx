import { useState, useRef, useEffect } from 'react';
import { X, Send } from 'lucide-react';
import { MessageList } from './MessageList';
import { TypingIndicator } from './TypingIndicator';
import { Message } from '../types/chat';

interface ChatWindowProps {
  messages: Message[];
  onSendMessage: (content: string) => void;
  onClose: () => void;
  isConnected: boolean;
  addMessage: (content: string, sender: 'user' | 'bot' | 'dentist', timestamp?: string) => Promise<void>;
  updateActivity: () => void;
}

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
      console.error('❌ Bot webhook failed:', response.status);
      return null;
    }

    const data = await response.json();
    console.log('🔍 Raw N8N response:', data);
    return data;
    
  } catch (error) {
    console.error('❌ Error triggering bot:', error);
    return null;
  }
};

export const ChatWindow = ({
  messages,
  onSendMessage,
  onClose,
  isConnected,
  addMessage,
  updateActivity
}: ChatWindowProps) => {
  const [inputValue, setInputValue] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const botAudioRef = useRef<HTMLAudioElement | null>(null);
  const dentistAudioRef = useRef<HTMLAudioElement | null>(null);
  const userAudioRef = useRef<HTMLAudioElement | null>(null);
  const prevMessageCountRef = useRef(messages.length);

  useEffect(() => {
    inputRef.current?.focus();
    
    // Create different notification sounds for each sender type
    // Bot sound - higher pitch
    botAudioRef.current = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBjGH0fPTgjMGHm7A7+OZUQ0PVqzn77BdGAY+l9rx0H0pBSp+zPLZizoIGGS57OihUxELTKXh8LljHgU2jdXy0IAsByttuvDinVIPC1Kn4/C1ZBwGN5HY8sx+KwYof8nw3I49CRdjt+vjoFkRCk2k4PG6ZR0GN4/U8tGBLQYtbsLv45lSEQxPpuPwsF4bBjiP1fLPgisGKm/A7+OVUhEMTqXi8LJfGwc3kNXyz38rBSls0O/nmEoSC06l4O+5Yh0FMIvQ89OFMAYqccTw4pY/DAxOpN/us2IdBTCL0PPThjAHKnHE8OKWMQ4MTqXg77ReHAY0jM/y1IUxBypuxO3mnU0RDEuj4PC0YhwGM43R89OGMAYpcsTw4pAx');
    
    // Dentist sound - medium pitch, double beep
    dentistAudioRef.current = new Audio('data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=');
    
    // User sound - lower pitch, subtle
    userAudioRef.current = new Audio('data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAIlYAAESsAAACABAAZGF0YQAAAAA=');
  }, []);

  // Play notification sound when new message arrives
  useEffect(() => {
    if (messages.length > prevMessageCountRef.current) {
      const lastMessage = messages[messages.length - 1];
      
      if (lastMessage.sender === 'bot') {
        botAudioRef.current?.play().catch(e => console.log('Bot sound notification failed:', e));
      } else if (lastMessage.sender === 'dentist') {
        dentistAudioRef.current?.play().catch(e => console.log('Dentist sound notification failed:', e));
      } else if (lastMessage.sender === 'user') {
        userAudioRef.current?.play().catch(e => console.log('User sound notification failed:', e));
      }
    }
    prevMessageCountRef.current = messages.length;
  }, [messages]);

const handleSend = async () => {
  const message = inputValue.trim();
  if (!message || isSending) return;

  const contactId = localStorage.getItem('ghl_contact_id');
  if (!contactId) {
    console.error('❌ No contact ID found');
    return;
  }

  updateActivity();
  setIsSending(true);
  setInputValue('');

  console.log('📤 User sending message:', message);
  
  // Step 1: Display user message immediately (backend will save via WebSocket)
  await addMessage(message, 'user');
  
  // Step 2: Emit to WebSocket (backend saves user message here)
  if (isConnected) {
    console.log('📡 Emitting via WebSocket');
    onSendMessage(message);
  }
  
  // Step 3: Show typing indicator and get bot response
  setIsTyping(true);
  const botResponse = await triggerBotResponse(message, contactId);
  setIsTyping(false);
  
  if (botResponse) {
    console.log('🔍 Raw bot response:', botResponse);
    
    try {
      let parsedMessages = null;
      
      // ✅ CRITICAL FIX: Parse split_json if it's a string
      if (botResponse.split_json) {
        if (typeof botResponse.split_json === 'string') {
          console.log('🔧 Parsing split_json string...');
          parsedMessages = JSON.parse(botResponse.split_json);
          console.log('✅ Parsed messages:', parsedMessages);
        } else if (typeof botResponse.split_json === 'object') {
          parsedMessages = botResponse.split_json;
        }
      }
      
      // Handle parsed messages
      if (parsedMessages && typeof parsedMessages === 'object' && !Array.isArray(parsedMessages)) {
        const messageValues = Object.values(parsedMessages);
        console.log('📝 Message values:', messageValues);
        
        for (const msg of messageValues) {
          if (msg && typeof msg === 'string' && msg.trim()) {
            console.log('🤖 Adding bot message:', msg);
            await addMessage(msg, 'bot');
            
            // Delay between multiple messages
            if (messageValues.length > 1) {
              await new Promise(resolve => setTimeout(resolve, 800));
            }
          }
        }
      } 
      // Handle single message field
      else if (botResponse.message && typeof botResponse.message === 'string') {
        console.log('🤖 Adding bot message:', botResponse.message);
        await addMessage(botResponse.message, 'bot');
      } 
      // Handle direct string response
      else if (typeof botResponse === 'string') {
        console.log('🤖 Adding bot message:', botResponse);
        await addMessage(botResponse, 'bot');
      } 
      // Unexpected format
      else {
        console.warn('⚠️ Could not parse bot response:', botResponse);
      }
      
    } catch (parseError) {
      console.error('❌ Error parsing bot response:', parseError);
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
    <div className="absolute bottom-20 right-0 w-[530px] max-w-[calc(100vw-40px)] h-[550px] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-white/20 animate-slideUp">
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

      <div className="flex-1 p-5 overflow-y-auto bg-gradient-to-b from-slate-50 to-slate-100">
        <MessageList messages={messages} />
        {isTyping && <TypingIndicator />}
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