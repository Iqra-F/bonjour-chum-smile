export const TypingIndicator = () => {
  return (
    <div className="flex items-center gap-2 px-4 py-3 mb-3 max-w-[80%] bg-white rounded-2xl rounded-bl-sm shadow-sm">
      <div className="flex gap-1">
        <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
        <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
        <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></span>
      </div>
      <span className="text-xs text-slate-500">AI is typing...</span>
    </div>
  );
};
