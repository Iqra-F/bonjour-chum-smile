import { useEffect, useState } from 'react';

export const TypingIndicator = () => {
  const [dots, setDots] = useState('');

  useEffect(() => {
    const interval = setInterval(() => {
      setDots(prev => {
        if (prev === '...') return '';
        return prev + '.';
      });
    }, 500);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex items-start gap-2 mb-3 animate-fade-in">
      <div className="px-4 py-3 bg-white rounded-2xl rounded-bl-sm shadow-sm max-w-[80%]">
        <div className="flex items-center gap-3">
          <div className="flex gap-1.5">
            <span className="w-2 h-2 bg-emerald-400 rounded-full animate-[bounce_1s_ease-in-out_infinite]"></span>
            <span className="w-2 h-2 bg-emerald-400 rounded-full animate-[bounce_1s_ease-in-out_0.2s_infinite]"></span>
            <span className="w-2 h-2 bg-emerald-400 rounded-full animate-[bounce_1s_ease-in-out_0.4s_infinite]"></span>
          </div>
          <span className="text-sm text-slate-600 font-medium min-w-[100px]">
            AI is typing{dots}
          </span>
        </div>
      </div>
    </div>
  );
};
