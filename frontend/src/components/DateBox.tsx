'use client';

import { useEffect, useState } from 'react';
import { getTodayDates, type DateSet } from '@/lib/dates';
import { Calendar } from 'lucide-react';

export default function DateBox() {
  const [dates, setDates] = useState<DateSet | null>(null);

  useEffect(() => {
    setDates(getTodayDates());
  }, []);

  return (
    <div className="hidden items-center overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm md:flex dark:border-slate-700 dark:bg-slate-800">
      <div className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold">
        <Calendar size={12} className="text-blue-500" />
        <span className="text-blue-600 dark:text-blue-400">
          {dates?.shamsi || '…'}
        </span>
      </div>
      <div className="h-4 w-px bg-slate-200 dark:bg-slate-700" />
      <div className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold">
        <span className="h-1.5 w-1.5 rounded-full bg-purple-500" />
        <span className="text-purple-600 dark:text-purple-400">
          {dates?.qamari || '…'}
        </span>
      </div>
      <div className="h-4 w-px bg-slate-200 dark:bg-slate-700" />
      <div className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        <span className="text-emerald-600 dark:text-emerald-400">
          {dates?.miladi || '…'}
        </span>
      </div>
    </div>
  );
}