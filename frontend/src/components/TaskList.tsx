'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import toast from 'react-hot-toast';
import { Plus, ListTodo } from 'lucide-react';
import TaskItem from './TaskItem';
import SearchAndFilters from './SearchAndFilters';
import TaskFormModal from './TaskFormModal';
import { fetchTasks, deleteTask, toggleTaskCompletion, createTask } from '@/lib/api';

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

function TaskSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 h-5 w-5 rounded-md bg-slate-200 dark:bg-slate-700" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-2/3 rounded bg-slate-200 dark:bg-slate-700" />
          <div className="h-3 w-1/2 rounded bg-slate-100 dark:bg-slate-800" />
        </div>
      </div>
    </div>
  );
}

export default function TaskListClient() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [loadingStates, setLoadingStates] = useState<Record<number, boolean>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [quickTitle, setQuickTitle] = useState('');
  const [quickLoading, setQuickLoading] = useState(false);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetchTasks();
      if (response.data) setTasks(response.data);
      else toast.error(response.error || 'Failed to load tasks');
    } catch {
      toast.error('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const setTaskLoading = (taskId: number, isLoading: boolean) => {
    setLoadingStates((prev) => ({ ...prev, [taskId]: isLoading }));
  };

  const handleToggle = async (taskId: number) => {
    if (loadingStates[taskId]) return;
    setTaskLoading(taskId, true);
    try {
      const response = await toggleTaskCompletion(taskId);
      if (response.data) {
        const updated = response.data;
        toast.success(updated.completed ? 'Task completed' : 'Task marked as pending');
        setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, completed: updated.completed } : t)));
      } else {
        toast.error(response.error || 'Failed to update task');
      }
    } catch {
      toast.error('Error updating task');
    } finally {
      setTaskLoading(taskId, false);
    }
  };

  const handleDelete = async (taskId: number) => {
    if (loadingStates[taskId]) return;
    if (!confirm('Delete this task? This action cannot be undone.')) return;
    setTaskLoading(taskId, true);
    try {
      const response = await deleteTask(taskId);
      if (response.data || !response.error) {
        toast.success('Task deleted');
        setTasks((prev) => prev.filter((t) => t.id !== taskId));
      } else {
        toast.error(response.error || 'Failed to delete task');
      }
    } catch {
      toast.error('Error deleting task');
    } finally {
      setTaskLoading(taskId, false);
    }
  };

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = quickTitle.trim();
    if (!title) {
      toast.error('Title is required');
      return;
    }
    setQuickLoading(true);
    try {
      const response = await createTask({ title });
      if (response.data) {
        toast.success('Task added');
        setQuickTitle('');
        setTasks((prev) => [response.data as Task, ...prev]);
      } else {
        toast.error(response.error || 'Failed to create task');
      }
    } catch {
      toast.error('Failed to create task');
    } finally {
      setQuickLoading(false);
    }
  };

  const filteredTasks = useMemo(() => {
    let filtered = tasks;
    if (statusFilter === 'pending') filtered = filtered.filter((t) => !t.completed);
    else if (statusFilter === 'completed') filtered = filtered.filter((t) => t.completed);
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (t) => t.title.toLowerCase().includes(q) || (t.description && t.description.toLowerCase().includes(q))
      );
    }
    return [...filtered].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [tasks, statusFilter, searchQuery]);

  return (
    <div className="space-y-5">
      <form onSubmit={handleQuickAdd} className="flex gap-2">
        <label htmlFor="quick-add" className="sr-only">Add a task</label>
        <input
          id="quick-add"
          type="text"
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          placeholder="Add a task..."
          className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-3 text-sm shadow-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
          disabled={quickLoading}
        />
        <button
          type="submit"
          disabled={quickLoading}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-60"
          aria-label="Add task"
        >
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">{quickLoading ? 'Adding...' : 'Add'}</span>
        </button>
      </form>

      <SearchAndFilters
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        statusFilter={statusFilter}
        onStatusChange={setStatusFilter}
      />

      <div className="space-y-3" role="list" aria-label="Task list">
        {loading ? (
          <>
            <TaskSkeleton />
            <TaskSkeleton />
            <TaskSkeleton />
          </>
        ) : filteredTasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border)] bg-[var(--card)] px-6 py-14 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300">
              <ListTodo className="h-7 w-7" />
            </div>
            <h3 className="text-base font-semibold">
              {tasks.length === 0 ? 'No tasks yet' : 'No matching tasks'}
            </h3>
            <p className="mt-1 max-w-sm text-sm text-[var(--muted)]">
              {tasks.length === 0
                ? 'Add your first task above to get started.'
                : 'Try a different filter or search term.'}
            </p>
          </div>
        ) : (
          filteredTasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              onToggle={handleToggle}
              onDelete={handleDelete}
              onEdit={setEditingTask}
              isLoading={loadingStates[task.id] || false}
            />
          ))
        )}
      </div>

      {editingTask && (
        <TaskFormModal
          task={editingTask}
          onClose={() => setEditingTask(null)}
          onTaskCreated={() => {
            setEditingTask(null);
            loadTasks();
          }}
        />
      )}
    </div>
  );
}
