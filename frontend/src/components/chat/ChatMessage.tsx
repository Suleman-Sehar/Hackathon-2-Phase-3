'use client';

import { Bot, User, AlertCircle } from 'lucide-react';
import { ChatMessageProps } from '@/types/chat';

export default function ChatMessage({
  role,
  content,
  timestamp,
  pending = false,
  error,
  onRetry,
}: ChatMessageProps) {
  const isUser = role === 'user';
  const formatTime = (date?: Date) =>
    date ? date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : null;

  return (
    <div className={`flex items-end gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser && (
        <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white shadow-sm" aria-hidden="true">
          <Bot className="h-4 w-4" />
        </div>
      )}

      <div className={`max-w-[80%] sm:max-w-[70%] ${isUser ? 'items-end' : 'items-start'} flex flex-col`}>
        <div
          className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm ${
            isUser
              ? 'rounded-br-md bg-indigo-600 text-white'
              : 'rounded-bl-md border border-[var(--border)] bg-slate-50 text-[var(--foreground)] dark:bg-slate-800'
          } ${pending ? 'opacity-70' : ''} ${error ? 'ring-2 ring-red-400' : ''}`}
        >
          <p className="whitespace-pre-wrap break-words">{content}</p>
        </div>

        <div className="mt-1 flex items-center gap-2 px-1 text-[11px] text-[var(--muted)]">
          {timestamp && <span>{formatTime(timestamp)}</span>}
          {pending && <span>Sending...</span>}
        </div>

        {error && (
          <div className="mt-1 flex items-center gap-1 text-xs text-red-600">
            <AlertCircle className="h-3.5 w-3.5" />
            <span>{error}</span>
            {onRetry && (
              <button onClick={onRetry} className="ml-1 font-medium underline hover:no-underline focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded">
                Retry
              </button>
            )}
          </div>
        )}
      </div>

      {isUser && (
        <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200" aria-hidden="true">
          <User className="h-4 w-4" />
        </div>
      )}
    </div>
  );
}
