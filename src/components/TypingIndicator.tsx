export const TypingIndicator = () => {
  return (
    <div className="flex items-start gap-2 mb-3 animate-fade-in">
      <div className="px-4 py-3 bg-emerald-100/80 rounded-2xl rounded-bl-sm shadow-sm">
        <div className="flex gap-1.5">
          <span className="w-2 h-2 bg-emerald-500 rounded-full animate-[bounce_1s_ease-in-out_infinite]"></span>
          <span className="w-2 h-2 bg-emerald-500 rounded-full animate-[bounce_1s_ease-in-out_0.2s_infinite]"></span>
          <span className="w-2 h-2 bg-emerald-500 rounded-full animate-[bounce_1s_ease-in-out_0.4s_infinite]"></span>
        </div>
      </div>
    </div>
  );
};
