import { useEffect, useRef, useState, useLayoutEffect } from 'react';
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
  const containerRef = useRef<HTMLDivElement>(null);
  const prevLengthRef = useRef(messages.length);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [scrollState, setScrollState] = useState<{
    scrollHeight: number;
    scrollTop: number;
  } | null>(null);

  // Initial scroll to bottom on first load
  useEffect(() => {
    if (isInitialLoad && messages.length > 0) {
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'instant' });
        setIsInitialLoad(false);
      }, 0);
    }
  }, [messages.length, isInitialLoad]);

  // Capture scroll position BEFORE loading more
  const handleLoadMore = () => {
    if (containerRef.current && onLoadMore) {
      setScrollState({
        scrollHeight: containerRef.current.scrollHeight,
        scrollTop: containerRef.current.scrollTop
      });
      onLoadMore();
    }
  };

  // Restore scroll position AFTER new messages are loaded
  useLayoutEffect(() => {
    if (isInitialLoad) return;

    const messagesAdded = messages.length > prevLengthRef.current;
    
    if (messagesAdded && scrollState && containerRef.current) {
      // This was a "load more" action
      const newScrollHeight = containerRef.current.scrollHeight;
      const heightDifference = newScrollHeight - scrollState.scrollHeight;
      containerRef.current.scrollTop = scrollState.scrollTop + heightDifference;
      
      // Clear scroll state
      setScrollState(null);
    } else if (messagesAdded && !scrollState) {
      // This is a new message (not from load more)
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }

    prevLengthRef.current = messages.length;
  }, [messages, scrollState, isInitialLoad]);

  return (
    <div ref={containerRef} className="flex-1 overflow-y-auto">
      {hasMore && onLoadMore && !isLoadingMore && (
        <div className="flex justify-center py-3 mb-2">
          <button
            onClick={handleLoadMore}
            className="px-5 py-2.5 text-sm font-medium text-emerald-600 bg-white hover:bg-emerald-50 border border-emerald-200 rounded-lg transition-all shadow-sm hover:shadow"
          >
            Load earlier messages
          </button>
        </div>
      )}
      {isLoadingMore && (
        <div className="flex justify-center py-3 mb-2">
          <div className="px-5 py-2.5 text-sm text-gray-500">
            Loading...
          </div>
        </div>
      )}
      {messages.map((message) => (
        <MessageItem key={message.id} message={message} />
      ))}
      <div ref={messagesEndRef} />
    </div>
  );
};