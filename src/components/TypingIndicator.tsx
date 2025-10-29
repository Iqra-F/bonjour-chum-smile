import { useEffect, useState } from 'react';

export const TypingIndicator = () => {
  const [dots, setDots] = useState(1);

  useEffect(() => {
    const interval = setInterval(() => {
      setDots(prev => (prev % 3) + 1);
    }, 400);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex items-start gap-2 mb-3 animate-fade-in">
      <div className="px-4 py-3 bg-white rounded-2xl rounded-bl-sm shadow-sm max-w-[80%]">
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5">
            <span className="w-2.5 h-2.5 bg-emerald-400 rounded-full animate-[bounce_1s_ease-in-out_infinite]"></span>
            <span className="w-2.5 h-2.5 bg-emerald-400 rounded-full animate-[bounce_1s_ease-in-out_0.15s_infinite]"></span>
            <span className="w-2.5 h-2.5 bg-emerald-400 rounded-full animate-[bounce_1s_ease-in-out_0.3s_infinite]"></span>
          </div>
          <span className="text-xs text-slate-500 ml-1">
            AI is typing{'.'.repeat(dots)}
          </span>
        </div>
      </div>
    </div>
  );
};
