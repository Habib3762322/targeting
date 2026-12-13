'use client';

import { Sun, Moon } from 'lucide-react';
import { useEffect, useState } from 'react';

export default function ThemeToggle() {
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem('theme') : null;
    const dark = saved !== 'light';
    setIsDark(dark);
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', dark);
    }
  }, []);

  const toggle = () => {
    const newDark = !isDark;
    setIsDark(newDark);
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', newDark);
    }
    try {
      localStorage.setItem('theme', newDark ? 'dark' : 'light');
    } catch {}
  };

  return (
    <button
      onClick={toggle}
      type="button"
      title={isDark ? 'حالت روشن' : 'حالت تیره'}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 shadow-sm transition-all hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-700"
    >
      {isDark ? <Sun size={16} className="text-amber-500" /> : <Moon size={16} className="text-blue-500" />}
    </button>
  );
}