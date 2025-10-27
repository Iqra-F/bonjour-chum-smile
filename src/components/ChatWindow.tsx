import { useState, useRef, useEffect } from 'react';
import { X, Send } from 'lucide-react';
import { MessageList } from './MessageList';
import { Message } from '../types/chat';

interface ChatWindowProps {
  messages: Message[];
  onSendMessage: (content: string) => void;
  onClose: () => void;
  isConnected: boolean;
  addMessage: (content: string, sender: 'user' | 'bot' | 'dentist') => Promise<void>;
  updateActivity: () => void;
}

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
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

const handleSend = async () => {
  const message = inputValue.trim();
  if (!message || isSending) return;

  updateActivity();
  setIsSending(true);
  setInputValue('');

  console.log('📤 User sending message:', message);
  
  // ✅ Display message optimistically (just DOM, no save!)
  const timestamp = new Date().toISOString();
  await addMessage(message, 'user', timestamp);
  
  // ✅ Emit to WebSocket (server will save to DB)
  console.log('📡 Emitting message via WebSocket');
  onSendMessage(message);
  
  setIsSending(false);
};

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFocus = () => {
    updateActivity();
  };

  const handleInput = () => {
    updateActivity();
  };

  return (
    <div className="absolute bottom-20 right-0 w-[530px] max-w-[calc(100vw-40px)] h-[550px] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-white/20 animate-slideUp">
      <div className="bg-gradient-to-br from-emerald-200 to-emerald-400 text-[#112359] px-5 py-3 flex items-center justify-between relative overflow-hidden">
        <div className="relative z-10">
          <div className="text-base font-semibold mb-0.5">OmniDent AI</div>
          <div className="text-xs opacity-90">We're here to help!</div>
        </div>
        <button
          onClick={onClose}
          className="bg-transparent border-none text-[#112359] cursor-pointer text-2xl p-1 rounded hover:bg-[#112359]/10 transition-colors relative z-10"
        >
          <X className="w-6 h-6" />
        </button>
      </div>

      <MessageList messages={messages} />

      <div className="p-5 border-t border-slate-200 bg-white">
        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={handleFocus}
            onInput={handleInput}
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
