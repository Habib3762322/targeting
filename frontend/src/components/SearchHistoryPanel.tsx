'use client';

import { useEffect, useState } from 'react';
import { getAllSearches, deleteSearch, type SavedSearch } from '@/lib/search-history';
import { Clock, Trash2, Play, Save } from 'lucide-react';

export default function SearchHistoryPanel({
  onLoad,
  onSave,
  canSave,
  currentQuery,
  locale,
}: {
  onLoad: (search: SavedSearch) => void;
  onSave: () => void;
  canSave: boolean;
  currentQuery: string;
  locale: string;
}) {
  const t =
    locale === 'en'
      ? { title: 'Saved searches', empty: 'No saved searches', save: 'Save current search', load: 'Load', delete: 'Delete' }
      : locale === 'ar'
      ? { title: 'عمليات البحث المحفوظة', empty: 'لا توجد', save: 'حفظ البحث الحالي', load: 'تحميل', delete: 'حذف' }
      : { title: 'جستجوهای ذخیره‌شده', empty: 'هنوز جستجویی ذخیره نشده', save: 'ذخیره جستجوی فعلی', load: 'بازیابی', delete: 'حذف' };

  const [searches, setSearches] = useState<SavedSearch[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    const list = await getAllSearches();
    setSearches(list);
    setLoading(false);
  };

  useEffect(() => {
    refresh();
  }, []);

  const handleDelete = async (id: string) => {
    await deleteSearch(id);
    await refresh();
  };

  const handleSave = async () => {
    onSave();
    await refresh();
  };

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
          <Clock size={12} className="text-blue-500" />
          {t.title}
        </h3>
        <button
          onClick={handleSave}
          disabled={!canSave}
          className="flex items-center gap-1 rounded-md bg-blue-600 px-2 py-1 text-[10px] font-medium text-white hover:bg-blue-700 disabled:opacity-40"
          title={t.save}
        >
          <Save size={10} />
          {t.save}
        </button>
      </div>
      {loading && <p className="py-2 text-center text-[10px] text-slate-400">…</p>}
      {!loading && searches.length === 0 && (
        <p className="py-2 text-center text-[10px] text-slate-400">{t.empty}</p>
      )}
      <div className="max-h-40 space-y-1 overflow-y-auto">
        {searches.map((s) => (
          <div
            key={s.id}
            className="group flex items-center gap-1.5 rounded border border-slate-100 bg-slate-50 px-2 py-1.5 text-[11px] dark:border-slate-800 dark:bg-slate-800/40"
          >
            <button
              onClick={() => onLoad(s)}
              className="flex flex-1 items-center gap-1.5 truncate text-start hover:text-blue-600 dark:hover:text-blue-400"
              title={t.load}
            >
              <Play size={10} className="shrink-0 text-blue-500" />
              <span className="truncate font-medium text-slate-800 dark:text-slate-200">{s.query}</span>
              <span className="shrink-0 rounded bg-slate-200 px-1 text-[9px] text-slate-500 dark:bg-slate-700 dark:text-slate-400">
                {s.resultCount}
              </span>
            </button>
            <button
              onClick={() => handleDelete(s.id)}
              title={t.delete}
              className="rounded p-0.5 text-red-500 opacity-0 hover:bg-red-50 group-hover:opacity-100 dark:hover:bg-red-950"
            >
              <Trash2 size={10} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}