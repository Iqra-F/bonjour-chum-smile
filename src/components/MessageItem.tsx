import { Message } from '../types/chat';
import { Bot, User, FileText, Download, Image as ImageIcon } from 'lucide-react';
import { marked } from 'marked';
import DOMPurify from 'dompurify';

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
    const rawHtml = marked.parse(content) as string;
    return DOMPurify.sanitize(rawHtml);
  } catch (error) {
    console.error('Error parsing markdown:', error);
    return DOMPurify.sanitize(content);
  }
};

interface FileAttachment {
  type: 'file';
  filename: string;
  url: string;
  mimeType: string;
  size: number;
}

const isFileAttachment = (content: string): FileAttachment | null => {
  try {
    const parsed = JSON.parse(content);
    if (parsed.type === 'file' && parsed.url && parsed.filename) {
      return parsed as FileAttachment;
    }
  } catch {
    // Not JSON, return null
  }
  return null;
};

const handleDownload = async (url: string, filename: string) => {
  try {
    const response = await fetch(url);
    const blob = await response.blob();
    const blobUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(blobUrl);
  } catch (error) {
    console.error('Download failed:', error);
    window.open(url, '_blank');
  }
};

const FileAttachmentDisplay = ({ file }: { file: FileAttachment }) => {
  const isImage = file.mimeType.startsWith('image/');
  const isPDF = file.mimeType === 'application/pdf';
  
  if (isImage) {
    return (
      <div className="space-y-2">
        <img 
          src={file.url} 
          alt={file.filename}
          className="max-w-full rounded-lg shadow-sm border border-border/50"
          style={{ maxHeight: '300px' }}
        />
        <button
          onClick={() => handleDownload(file.url, file.filename)}
          className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 cursor-pointer"
        >
          <Download className="w-3 h-3" />
          {file.filename}
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={() => handleDownload(file.url, file.filename)}
      className="flex items-center gap-3 p-3 rounded-lg border border-border/50 bg-background/50 hover:bg-background/80 transition-colors w-full text-left"
    >
      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
        {isPDF ? (
          <FileText className="w-5 h-5 text-primary" />
        ) : (
          <FileText className="w-5 h-5 text-primary" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-medium text-sm truncate">{file.filename}</div>
        <div className="text-xs text-muted-foreground">
          {(file.size / 1024).toFixed(1)} KB
        </div>
      </div>
      <Download className="w-4 h-4 text-muted-foreground flex-shrink-0" />
    </button>
  );
};

export const MessageItem = ({ message }: MessageItemProps) => {
  const timeStr = formatTimestamp(message.timestamp);
  const fileAttachment = isFileAttachment(message.content);

  if (message.sender === 'user') {
    return (
      <div className="mb-4 flex justify-end animate-messageSlide">
        <div className="bg-gradient-to-br from-emerald-100 to-emerald-200 text-[#112359] px-4 py-3 rounded-[18px] max-w-[80%] shadow-sm border border-black/5 break-words overflow-wrap-anywhere">
          {fileAttachment ? (
            <FileAttachmentDisplay file={fileAttachment} />
          ) : (
            <div className="prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: parseMarkdown(message.content) }} />
          )}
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
          {fileAttachment ? (
            <FileAttachmentDisplay file={fileAttachment} />
          ) : (
            <div className="prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: parseMarkdown(message.content) }} />
          )}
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
          {fileAttachment ? (
            <FileAttachmentDisplay file={fileAttachment} />
          ) : (
            <div className="prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: parseMarkdown(message.content) }} />
          )}
          <div className="text-[11px] text-slate-600 mt-1 opacity-70">{timeStr}</div>
        </div>
      </div>
    );
  }

  return null;
};
