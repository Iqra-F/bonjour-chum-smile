import { ChevronUp } from 'lucide-react';

interface LoadMoreButtonProps {
  onLoadMore: () => void;
  isLoading: boolean;
}

export const LoadMoreButton = ({ onLoadMore, isLoading }: LoadMoreButtonProps) => {
  return (
    <div className="flex justify-center py-2">
      <button
        onClick={onLoadMore}
        disabled={isLoading}
        className="flex items-center gap-2 px-4 py-2 text-sm text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <ChevronUp className="w-4 h-4" />
        {isLoading ? 'Loading...' : 'Load earlier messages'}
      </button>
    </div>
  );
};
