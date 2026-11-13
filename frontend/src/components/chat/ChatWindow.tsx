'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { Bot, Sparkles } from 'lucide-react';
import { Message, ChatWindowProps } from '@/types/chat';
import { sendChatMessage } from '@/lib/api';
import { getConversationId, setConversationId } from '@/lib/chat-storage';
import ChatMessage from './ChatMessage';
import ChatInput from './ChatInput';
import ChatLoading from './ChatLoading';

const SUGGESTIONS = [
  'Add a task to buy groceries',
  'Show my tasks',
  'Mark a task as done',
];

export default function ChatWindow({ className = '' }: ChatWindowProps) {
  const router = useRouter();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversationId, setConversationIdState] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const storedId = getConversationId();
    if (storedId) setConversationIdState(storedId);
  }, []);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading, scrollToBottom]);

  const generateMessageId = () => `msg_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

  const handleSendMessage = useCallback(
    async (content: string) => {
      setError(null);
      const userMessageId = generateMessageId();
      const userMessage: Message = {
        id: userMessageId,
        role: 'user',
        content,
        timestamp: new Date(),
        pending: true,
      };

      setMessages((prev) => [...prev, userMessage]);
      setIsLoading(true);

      try {
        const result = await sendChatMessage(content, conversationId);

        if (result.error) {
          if (result.error === 'Unauthorized') {
            toast.error('Session expired. Please sign in again.');
            router.push('/signin');
            return;
          }
          const friendly =
            result.error.toLowerCase().includes('rate') || result.error.toLowerCase().includes('busy')
              ? 'The AI assistant is busy right now. Please try again in a moment.'
              : result.error;
          setError(friendly);
          toast.error(friendly);
          setMessages((prev) =>
            prev.map((msg) => (msg.id === userMessageId ? { ...msg, pending: false, error: friendly } : msg))
          );
          return;
        }

        if (result.data) {
          setMessages((prev) => prev.map((msg) => (msg.id === userMessageId ? { ...msg, pending: false } : msg)));
          const assistantMessage: Message = {
            id: generateMessageId(),
            role: 'assistant',
            content: result.data.response,
            timestamp: new Date(),
            toolCalls: result.data.tool_calls || undefined,
          };
          setMessages((prev) => [...prev, assistantMessage]);
          if (result.data.conversation_id) {
            setConversationIdState(result.data.conversation_id);
            setConversationId(result.data.conversation_id);
          }
        }
      } catch {
        const errorMessage = 'Unable to reach the assistant. Please check your connection and try again.';
        setError(errorMessage);
        toast.error(errorMessage);
        setMessages((prev) =>
          prev.map((msg) => (msg.id === userMessageId ? { ...msg, pending: false, error: errorMessage } : msg))
        );
      } finally {
        setIsLoading(false);
      }
    },
    [conversationId, router]
  );

  const handleRetry = useCallback(
    (messageId: string) => {
      const failedMessage = messages.find((msg) => msg.id === messageId);
      if (failedMessage) {
        setMessages((prev) => prev.filter((msg) => msg.id !== messageId));
        handleSendMessage(failedMessage.content);
      }
    },
    [messages, handleSendMessage]
  );

  return (
    <div className={`flex h-full flex-col bg-[var(--card)] ${className}`}>
      <div className="flex items-center gap-3 border-b border-[var(--border)] px-5 py-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
          <Bot className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-base font-semibold">TaskBot</h2>
          <p className="text-xs text-[var(--muted)]">AI task assistant</p>
        </div>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-6">
        {messages.length === 0 && !isLoading && (
          <div className="flex h-full flex-col items-center justify-center px-4 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300">
              <Sparkles className="h-7 w-7" />
            </div>
            <h3 className="text-lg font-semibold">How can I help?</h3>
            <p className="mt-1 max-w-sm text-sm text-[var(--muted)]">
              Manage your tasks with natural language. Try a suggestion below.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => handleSendMessage(s)}
                  className="rounded-full border border-[var(--border)] bg-[var(--background)] px-3 py-1.5 text-sm text-[var(--foreground)] transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-300"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message) => (
          <ChatMessage
            key={message.id}
            role={message.role}
            content={message.content}
            timestamp={message.timestamp}
            pending={message.pending}
            error={message.error}
            onRetry={message.error && message.id ? () => handleRetry(message.id!) : undefined}
          />
        ))}

        {isLoading && <ChatLoading />}
        <div ref={messagesEndRef} />
      </div>

      {error && !messages.some((m) => m.error) && (
        <div className="mx-4 mb-2 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300" role="alert">
          <span className="flex-1">{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="rounded px-2 py-1 font-medium hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-500 dark:hover:bg-red-900/40"
            aria-label="Dismiss error"
          >
            Dismiss
          </button>
        </div>
      )}

      <ChatInput onSend={handleSendMessage} disabled={isLoading} loading={isLoading} />
    </div>
  );
}