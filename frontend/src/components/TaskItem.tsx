'use client';

import { Check, Pencil, Trash2, Calendar } from 'lucide-react';

interface Task {
  id: number;
  title: string;
  description: string | null;
  completed: boolean;
  priority?: string | null;
  category?: string | null;
  due_date?: string | null;
  created_at: string;
  updated_at: string;
}

interface TaskItemProps {
  task: Task;
  onToggle: (id: number) => void;
  onDelete: (id: number) => void;
  onEdit: (task: Task) => void;
  isLoading?: boolean;
}

export default function TaskItem({ task, onToggle, onDelete, onEdit, isLoading = false }: TaskItemProps) {
  return (
    <div
      className={`group flex items-start gap-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-sm transition hover:shadow-md ${
        isLoading ? 'pointer-events-none opacity-60' : ''
      }`}
      role="listitem"
    >
      <button
        type="button"
        onClick={() => onToggle(task.id)}
        disabled={isLoading}
        aria-label={task.completed ? `Mark "${task.title}" as pending` : `Mark "${task.title}" as completed`}
        className={`mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-md border transition focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 ${
          task.completed
            ? 'border-indigo-600 bg-indigo-600 text-white'
            : 'border-slate-300 hover:border-indigo-500 dark:border-slate-600'
        }`}
      >
        {task.completed && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
      </button>

      <div className="min-w-0 flex-1">
        <h3
          className={`text-sm font-medium leading-6 ${
            task.completed ? 'text-[var(--muted)] line-through' : 'text-[var(--foreground)]'
          }`}
        >
          {task.title}
        </h3>
        {task.description && (
          <p className={`mt-1 text-sm ${task.completed ? 'text-[var(--muted)]/70 line-through' : 'text-[var(--muted)]'}`}>
            {task.description}
          </p>
        )}
        {(task.due_date || task.priority || task.category) && (
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[var(--muted)]">
            {task.due_date && (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 dark:bg-slate-800">
                <Calendar className="h-3 w-3" />
                {new Date(task.due_date).toLocaleDateString()}
              </span>
            )}
            {task.priority && (
              <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                {task.priority}
              </span>
            )}
            {task.category && (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 dark:bg-slate-800">
                {task.category}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
        <button
          type="button"
          onClick={() => onEdit(task)}
          disabled={isLoading}
          aria-label={`Edit task: ${task.title}`}
          className="rounded-lg p-2 text-[var(--muted)] transition hover:bg-slate-100 hover:text-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:hover:bg-slate-800"
        >
          <Pencil className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(task.id)}
          disabled={isLoading}
          aria-label={`Delete task: ${task.title}`}
          className="rounded-lg p-2 text-[var(--muted)] transition hover:bg-red-50 hover:text-red-600 focus:outline-none focus:ring-2 focus:ring-red-500 dark:hover:bg-red-950/30"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
