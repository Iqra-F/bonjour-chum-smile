import { useEffect, useRef } from 'react';
import { MessageItem } from './MessageItem';
import { Message } from '../types/chat';

interface MessageListProps {
  messages: Message[];
  hasMore?: boolean;
  onLoadMore?: () => void;
  isLoadingMore?: boolean;
}

export const MessageList = ({ messages, hasMore, onLoadMore, isLoadingMore }: MessageListProps) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const prevLengthRef = useRef(messages.length);

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  useEffect(() => {
    // Only scroll to bottom when new messages are added, not when loading more
    if (messages.length > prevLengthRef.current) {
      scrollToBottom();
    }
    prevLengthRef.current = messages.length;
  }, [messages]);

  return (
    <>
      {hasMore && onLoadMore && messages.length >= 25 && (
        <div className="flex justify-center py-3 mb-2">
          <button
            onClick={onLoadMore}
            disabled={isLoadingMore}
            className="px-5 py-2.5 text-sm font-medium text-emerald-600 bg-white hover:bg-emerald-50 border border-emerald-200 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-sm hover:shadow"
          >
            {isLoadingMore ? 'Loading previous messages...' : 'Load previous messages'}
          </button>
        </div>
      )}
      {messages.map((message) => (
        <MessageItem key={message.id} message={message} />
      ))}
      <div ref={messagesEndRef} />
    </>
  );
};
