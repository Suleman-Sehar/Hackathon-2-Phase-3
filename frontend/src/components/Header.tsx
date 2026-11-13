'use client';

import { useRouter, usePathname } from 'next/navigation';
import { useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { CheckSquare, LogOut, Menu, MessageSquare, Plus, User, X } from 'lucide-react';
import ThemeToggle from './ui/ThemeToggle';

interface HeaderProps {
  onAddTask?: () => void;
}

export default function Header({ onAddTask }: HeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isOnChatPage = pathname === '/chat';
  const isOnTasksPage = pathname === '/tasks';

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      const response = await fetch('/api/auth/signout', { method: 'POST' });
      if (response.ok) toast.success('Signed out');
      else toast.error('Error signing out');
      router.push('/signin');
    } catch {
      toast.error('Error signing out');
      setIsLoggingOut(false);
    }
  };

  const navLink = (href: string, active: boolean, label: string, icon: React.ReactNode) => (
    <Link
      href={href}
      onClick={() => setMobileOpen(false)}
      className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
        active
          ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
      }`}
    >
      {icon}
      {label}
    </Link>
  );

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--card)]/90 backdrop-blur">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] text-slate-600 transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 sm:hidden dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              onClick={() => setMobileOpen((v) => !v)}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <CheckSquare className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-semibold leading-tight">TaskFlow</p>
              <p className="hidden text-xs text-[var(--muted)] sm:block">Stay organized, get things done</p>
            </div>
          </div>

          <nav className="hidden items-center gap-2 sm:flex" aria-label="Primary">
            {navLink('/tasks', isOnTasksPage, 'Tasks', <CheckSquare className="h-4 w-4" />)}
            {navLink('/chat', isOnChatPage, 'Chat', <MessageSquare className="h-4 w-4" />)}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            {onAddTask && (
              <button
                onClick={onAddTask}
                className="hidden items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 sm:inline-flex"
                aria-label="Add new task"
              >
                <Plus className="h-4 w-4" />
                Add Task
              </button>
            )}
            <div className="relative">
              <button
                onClick={() => setShowMenu((v) => !v)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--card)] text-slate-600 transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label="User menu"
                aria-expanded={showMenu}
              >
                <User className="h-4 w-4" />
              </button>
              {showMenu && (
                <div className="absolute right-0 mt-2 w-44 rounded-xl border border-[var(--border)] bg-[var(--card)] p-1 shadow-lg">
                  <button
                    onClick={handleLogout}
                    disabled={isLoggingOut}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-slate-200 dark:hover:bg-slate-800"
                    aria-label="Sign out"
                  >
                    <LogOut className="h-4 w-4" />
                    {isLoggingOut ? 'Signing out...' : 'Sign out'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-[var(--border)] py-3 sm:hidden">
            <nav className="flex flex-col gap-2" aria-label="Mobile">
              {navLink('/tasks', isOnTasksPage, 'Tasks', <CheckSquare className="h-4 w-4" />)}
              {navLink('/chat', isOnChatPage, 'Chat', <MessageSquare className="h-4 w-4" />)}
              {onAddTask && (
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    onAddTask();
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <Plus className="h-4 w-4" />
                  Add Task
                </button>
              )}
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}

