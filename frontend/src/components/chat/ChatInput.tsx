'use client';

import { useState, useCallback, KeyboardEvent } from 'react';
import { Send } from 'lucide-react';
import { ChatInputProps, CHAT_CONSTANTS, isValidMessage } from '@/types/chat';

export default function ChatInput({
  onSend,
  disabled,
  loading,
  placeholder = 'Type a message...',
  maxLength = CHAT_CONSTANTS.MAX_MESSAGE_LENGTH,
}: ChatInputProps) {
  const [message, setMessage] = useState('');

  const handleSend = useCallback(() => {
    if (!isValidMessage(message) || disabled || loading) return;
    onSend(message.trim());
    setMessage('');
  }, [message, onSend, disabled, loading]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    },
    [handleSend]
  );

  const isButtonDisabled = disabled || loading || !isValidMessage(message);

  return (
    <div className="border-t border-[var(--border)] bg-[var(--card)] p-4">
      <div className="flex items-end gap-2">
        <label htmlFor="chat-input" className="sr-only">Message</label>
        <textarea
          id="chat-input"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled || loading}
          maxLength={maxLength}
          rows={1}
          className="min-h-[44px] max-h-32 flex-1 resize-none rounded-xl border border-[var(--border)] bg-transparent px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-60"
          aria-label="Chat message"
        />
        <button
          type="button"
          onClick={handleSend}
          disabled={isButtonDisabled}
          className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Send message"
        >
          {loading ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
          ) : (
            <Send className="h-4 w-4" />
          )}
        </button>
      </div>
      <p className="mt-2 text-xs text-[var(--muted)]">Enter to send, Shift+Enter for new line</p>
    </div>
  );
}
