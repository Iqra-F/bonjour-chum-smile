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
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const prevLengthRef = useRef(messages.length);
  const prevScrollHeightRef = useRef(0);

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;

    // If loading more (messages prepended), maintain scroll position
    if (messages.length > prevLengthRef.current && prevScrollHeightRef.current > 0) {
      const newScrollHeight = container.scrollHeight;
      const heightDifference = newScrollHeight - prevScrollHeightRef.current;
      
      // Only adjust scroll if we're loading older messages (prepending)
      if (heightDifference > 0 && isLoadingMore) {
        container.scrollTop = heightDifference;
        prevScrollHeightRef.current = 0;
      } else if (!isLoadingMore) {
        // New message added (not from "load more"), scroll to bottom
        scrollToBottom();
      }
    } else if (messages.length > prevLengthRef.current && !isLoadingMore) {
      // New message added normally, scroll to bottom
      scrollToBottom();
    }
    
    prevLengthRef.current = messages.length;
  }, [messages, isLoadingMore]);

  const handleLoadMore = () => {
    if (messagesContainerRef.current) {
      prevScrollHeightRef.current = messagesContainerRef.current.scrollHeight;
    }
    onLoadMore?.();
  };

  return (
    <div ref={messagesContainerRef}>
      {hasMore && onLoadMore && messages.length >= 25 && (
        <div className="flex justify-center py-3 mb-2">
          <button
            onClick={handleLoadMore}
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
    </div>
  );
};
