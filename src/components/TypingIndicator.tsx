import { Bot } from 'lucide-react';

export const TypingIndicator = () => {
  return (
    <div className="flex items-center gap-2">
      {/* Bot Avatar */}
      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-300 to-emerald-500 flex items-center justify-center flex-shrink-0">
        <Bot className="w-4 h-4 text-[#112359]" />
      </div>

      {/* Message Content with Typing Dots */}
      <div className="bg-emerald-200 p-4 rounded-3xl max-w-fit shadow-[0_2px_8px_rgba(0,0,0,0.1)]">
        <div className="flex gap-1">
          <span className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-typing"></span>
          <span className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-typing [animation-delay:0.2s]"></span>
          <span className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-typing [animation-delay:0.4s]"></span>
        </div>
      </div>
    </div>
  );
};