'use client';

import { useState, useEffect, useCallback } from 'react';
import Header from '@/components/Header';
import TaskListClient from '@/components/TaskList';
import TaskFormModal from '@/components/TaskFormModal';
import StatsCard from '@/components/StatsCard';
import { fetchTasks } from '@/lib/api';
import { CheckCircle2, Clock, ListTodo, AlertCircle } from 'lucide-react';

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

export default function TasksPage() {
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [tasks, setTasks] = useState<Task[]>([]);

  const loadTasks = useCallback(async () => {
    try {
      const response = await fetchTasks();
      if (response.data) {
        setTasks(response.data);
      }
    } catch (error) {
      console.error('Failed to load tasks', error);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadTasks();
  }, [loadTasks]);

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((task) => task.completed).length;
  const activeTasks = totalTasks - completedTasks;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const overdueTasks = tasks.filter((task) => {
    if (!task.due_date || task.completed) return false;
    const dueDate = new Date(task.due_date);
    dueDate.setHours(0, 0, 0, 0);
    return dueDate < today;
  }).length;

  const handleTaskCreated = () => {
    setShowTaskForm(false);
    loadTasks();
  };

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <Header onAddTask={() => setShowTaskForm(true)} />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8" role="main">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold tracking-tight">Tasks</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">Manage and track your work</p>
        </div>

        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatsCard label="Total Tasks" value={totalTasks} icon={<ListTodo className="h-5 w-5" />} />
          <StatsCard label="Completed" value={completedTasks} icon={<CheckCircle2 className="h-5 w-5" />} />
          <StatsCard label="Active" value={activeTasks} icon={<Clock className="h-5 w-5" />} />
          <StatsCard label="Overdue" value={overdueTasks} icon={<AlertCircle className="h-5 w-5" />} />
        </div>

        <TaskListClient key={tasks.length} />
      </main>

      {showTaskForm && (
        <TaskFormModal
          onClose={() => setShowTaskForm(false)}
          onTaskCreated={handleTaskCreated}
        />
      )}
    </div>
  );
}