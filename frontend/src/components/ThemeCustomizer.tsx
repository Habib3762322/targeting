'use client';

import { useState, useRef, useEffect } from 'react';
import { Sun, Moon, Palette, Check } from 'lucide-react';

const ACCENTS = [
  { id: 'blue', name: 'آبی', color: '#3b82f6' },
  { id: 'purple', name: 'بنفش', color: '#8b5cf6' },
  { id: 'green', name: 'سبز', color: '#10b981' },
  { id: 'amber', name: 'کهربایی', color: '#f59e0b' },
  { id: 'rose', name: 'صورتی', color: '#f43f5e' },
  { id: 'cyan', name: 'فیروزه‌ای', color: '#06b6d4' },
];

export default function ThemeCustomizer() {
  const [open, setOpen] = useState(false);
  const [isDark, setIsDark] = useState(true);
  const [accent, setAccent] = useState('blue');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    const savedAccent = localStorage.getItem('accent') || 'blue';
    const dark = savedTheme !== 'light';
    setIsDark(dark);
    setAccent(savedAccent);
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.setAttribute('data-accent', savedAccent);
  }, []);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const toggleDark = () => {
    const newDark = !isDark;
    setIsDark(newDark);
    document.documentElement.classList.toggle('dark', newDark);
    try { localStorage.setItem('theme', newDark ? 'dark' : 'light'); } catch {}
  };

  const setAccentColor = (a: string) => {
    setAccent(a);
    document.documentElement.setAttribute('data-accent', a);
    try { localStorage.setItem('accent', a); } catch {}
  };

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-700"
        title="تم و رنگ"
      >
        <Palette size={14} className="text-blue-500" />
        <span className="hidden sm:inline">تم</span>
      </button>

      {open && (
        <div className="absolute end-0 top-full z-50 mt-1.5 w-64 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-800">
          <div className="border-b border-slate-200 p-3 dark:border-slate-700">
            <p className="mb-2 text-xs font-bold text-slate-900 dark:text-white">حالت نمایش</p>
            <button
              onClick={toggleDark}
              className="flex w-full items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
            >
              <span className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
                {isDark ? <Moon size={14} /> : <Sun size={14} />}
                {isDark ? 'حالت تیره' : 'حالت روشن'}
              </span>
              <span className="text-xs text-slate-500">تغییر</span>
            </button>
          </div>

          <div className="p-3">
            <p className="mb-2 text-xs font-bold text-slate-900 dark:text-white">رنگ اصلی</p>
            <div className="grid grid-cols-3 gap-1.5">
              {ACCENTS.map((a) => (
                <button
                  key={a.id}
                  onClick={() => setAccentColor(a.id)}
                  className={`relative flex flex-col items-center gap-1 rounded-md p-2 text-[10px] font-medium transition ${
                    accent === a.id
                      ? 'bg-slate-100 ring-2 ring-slate-400 dark:bg-slate-700 dark:ring-slate-500'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  <span
                    className="h-5 w-5 rounded-full border-2 border-white shadow"
                    style={{ backgroundColor: a.color }}
                  />
                  <span className="text-slate-700 dark:text-slate-300">{a.name}</span>
                  {accent === a.id && (
                    <span className="absolute end-1 top-1 rounded-full bg-slate-800 p-0.5 text-white">
                      <Check size={8} />
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}