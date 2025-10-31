import { Message } from '../types/chat';
import { Bot, User } from 'lucide-react';
import { marked } from 'marked';

interface MessageItemProps {
  message: Message;
}

const formatTimestamp = (timestamp: string) => {
  const date = new Date(timestamp);
  const now = new Date();
  const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / 60000);

  if (diffInMinutes < 1) return 'Just now';
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
  if (diffInMinutes < 1440) {
    const hours = Math.floor(diffInMinutes / 60);
    return `${hours}h ago`;
  }
  return date.toLocaleDateString();
};

// Configure marked to be safe
marked.setOptions({
  breaks: true,
  gfm: true,
});

const parseMarkdown = (content: string): string => {
  try {
    return marked.parse(content) as string;
  } catch (error) {
    console.error('Error parsing markdown:', error);
    return content;
  }
};

export const MessageItem = ({ message }: MessageItemProps) => {
  const timeStr = formatTimestamp(message.timestamp);

  if (message.sender === 'user') {
    return (
      <div className="mb-4 flex justify-end animate-messageSlide">
        <div className="bg-gradient-to-br from-emerald-100 to-emerald-200 text-[#112359] px-4 py-3 rounded-[18px] max-w-[80%] shadow-sm border border-black/5 break-words overflow-wrap-anywhere">
          <div className="prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: parseMarkdown(message.content) }} />
          <div className="text-[11px] text-slate-600 mt-1 opacity-70 text-right">{timeStr}</div>
        </div>
      </div>
    );
  }

  if (message.sender === 'bot') {
    return (
      <div className="mb-4 flex items-start gap-2 animate-messageSlide">
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-300 to-emerald-500 flex items-center justify-center flex-shrink-0">
          <Bot className="w-4 h-4 text-[#112359]" />
        </div>
        <div className="bg-[#b8f5e8] text-[#112359] px-4 py-3 rounded-[18px] max-w-[80%] shadow-sm border border-black/5 break-words overflow-wrap-anywhere">
          <div className="prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: parseMarkdown(message.content) }} />
          <div className="text-[11px] text-slate-600 mt-1 opacity-70">{timeStr}</div>
        </div>
      </div>
    );
  }

  if (message.sender === 'dentist') {
    return (
      <div className="mb-4 flex items-start gap-2 animate-messageSlide">
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center flex-shrink-0">
          <User className="w-[18px] h-[18px] text-white" />
        </div>
        <div className="bg-blue-100 text-[#112359] px-4 py-3 rounded-[18px] max-w-[80%] shadow-sm border border-blue-200/20 break-words overflow-wrap-anywhere">
          <div className="prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: parseMarkdown(message.content) }} />
          <div className="text-[11px] text-slate-600 mt-1 opacity-70">{timeStr}</div>
        </div>
      </div>
    );
  }

  return null;
};
