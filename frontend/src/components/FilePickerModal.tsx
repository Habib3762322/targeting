'use client';

import { useEffect, useMemo, useState } from 'react';
import { loadManifest, formatBytes, type Manifest } from '@/lib/manifest';
import { Search, X, Check, FolderOpen, FileText, ChevronDown, ChevronLeft } from 'lucide-react';

const labels = {
  fa: {
    title: 'انتخاب فایل‌ها',
    subtitle: 'یک یا چند فایل را برای رهگیری مفهوم انتخاب کنید',
    searchPlaceholder: 'جستجوی نام یا برچسب فایل...',
    selected: 'انتخاب‌شده',
    files: 'فایل',
    clearAll: 'پاک کردن',
    selectAll: 'انتخاب همه',
    apply: 'اعمال',
    cancel: 'لغو',
    noResults: 'فایلی یافت نشد',
  },
  en: {
    title: 'Select files',
    subtitle: 'Pick one or more files for concept tracing',
    searchPlaceholder: 'Search file name or label...',
    selected: 'selected',
    files: 'files',
    clearAll: 'Clear all',
    selectAll: 'Select all',
    apply: 'Apply',
    cancel: 'Cancel',
    noResults: 'No files found',
  },
  ar: {
    title: 'اختيار الملفات',
    subtitle: 'اختر ملفاً أو أكثر لتتبع المفهوم',
    searchPlaceholder: 'ابحث...',
    selected: 'محدد',
    files: 'ملف',
    clearAll: 'مسح',
    selectAll: 'تحديد الكل',
    apply: 'تطبيق',
    cancel: 'إلغاء',
    noResults: 'لا ملفات',
  },
};

export type PickedFile = {
  path: string;
  folderLabel: string;
  number: string;
  label: string;
  fileName: string;
  sizeBytes: number;
  url: string;
};

export default function FilePickerModal({
  locale,
  initialSelected = [],
  onApply,
  onClose,
  singleSelect = false, // 🆕
}: {
  locale: string;
  initialSelected?: string[];
  onApply: (files: PickedFile[]) => void;
  onClose: () => void;
  singleSelect?: boolean; // 🆕
}) {
  const t = labels[locale as keyof typeof labels] || labels.fa;
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set(initialSelected));
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadManifest().then((m) => {
      setManifest(m);
      setExpanded(new Set(Object.keys(m)));
    });
  }, []);

  // 🆕 Escape handler
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const keyOf = (path: string, number: string) => `${path}|${number}`;

  const filtered = useMemo(() => {
    if (!manifest) return [];
    const q = query.trim().toLowerCase();
    return Object.entries(manifest)
      .map(([path, folder]) => ({
        path,
        folderLabel: folder.label,
        files: folder.files.filter((f) => {
          if (!q) return true;
          return (
            f.number.toLowerCase().includes(q) ||
            f.label.toLowerCase().includes(q) ||
            f.fileName.toLowerCase().includes(q) ||
            folder.label.toLowerCase().includes(q)
          );
        }),
      }))
      .filter((g) => g.files.length > 0);
  }, [manifest, query]);

  // 🆕 singleSelect aware toggle
  const toggleFile = (path: string, number: string) => {
    const k = keyOf(path, number);
    if (singleSelect) {
      setSelected(selected.has(k) ? new Set() : new Set([k]));
    } else {
      const s = new Set(selected);
      s.has(k) ? s.delete(k) : s.add(k);
      setSelected(s);
    }
  };

  const toggleFolder = (path: string, files: { number: string }[]) => {
    if (singleSelect) return; // 🆕 در حالت تک‌انتخاب، پوشه‌ای نداریم
    const keys = files.map((f) => keyOf(path, f.number));
    const allSel = keys.every((k) => selected.has(k));
    const s = new Set(selected);
    allSel ? keys.forEach((k) => s.delete(k)) : keys.forEach((k) => s.add(k));
    setSelected(s);
  };

  const selectAll = () => {
    const all: string[] = [];
    for (const g of filtered) for (const f of g.files) all.push(keyOf(g.path, f.number));
    setSelected(new Set(all));
  };

  const toggleExpand = (path: string) => {
    const s = new Set(expanded);
    s.has(path) ? s.delete(path) : s.add(path);
    setExpanded(s);
  };

  const handleApply = () => {
    if (!manifest) return;
    const result: PickedFile[] = [];
    for (const [path, folder] of Object.entries(manifest)) {
      for (const f of folder.files) {
        if (selected.has(keyOf(path, f.number))) {
          result.push({
            path,
            folderLabel: folder.label,
            number: f.number,
            label: f.label,
            fileName: f.fileName,
            sizeBytes: f.sizeBytes,
            url: f.url,
          });
        }
      }
    }
    onApply(result);
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/80 p-3 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl dark:bg-slate-900">
        <div className="flex items-start justify-between border-b border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-950">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">{t.title}</h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{t.subtitle}</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1 text-slate-500 hover:bg-slate-200 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X size={18} />
          </button>
        </div>

        <div className="border-b border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="relative">
            <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pe-3 ps-9 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div className="mt-2 flex gap-1.5">
            {!singleSelect && ( // 🆕
              <button
                onClick={selectAll}
                className="rounded-md border border-blue-300 bg-blue-50 px-2 py-1 text-[11px] font-medium text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300"
              >
                {t.selectAll}
              </button>
            )}
            <button
              onClick={() => setSelected(new Set())}
              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              {t.clearAll}
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {!manifest && <div className="p-8 text-center text-slate-500">…</div>}
          {manifest && filtered.length === 0 && (
            <div className="p-8 text-center text-sm text-slate-500">{t.noResults}</div>
          )}
          {filtered.map((g) => {
            const isExpanded = expanded.has(g.path);
            const allSel = g.files.every((f) => selected.has(keyOf(g.path, f.number)));
            return (
              <div key={g.path} className="mb-1">
                <div className="flex items-center gap-2 rounded-lg bg-slate-100 px-2 py-1.5 dark:bg-slate-800/60">
                  <button
                    onClick={() => toggleExpand(g.path)}
                    className="text-slate-500 hover:text-slate-700 dark:text-slate-400"
                  >
                    {isExpanded ? <ChevronDown size={14} /> : <ChevronLeft size={14} />}
                  </button>
                  {!singleSelect && ( // 🆕
                    <button
                      onClick={() => toggleFolder(g.path, g.files)}
                      className={`flex h-4 w-4 items-center justify-center rounded border ${
                        allSel ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-400'
                      }`}
                    >
                      {allSel && <Check size={10} />}
                    </button>
                  )}
                  <FolderOpen size={13} className="text-amber-500" />
                  <span className="flex-1 truncate text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {g.folderLabel}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    {g.files.length} {t.files}
                  </span>
                </div>
                {isExpanded && (
                  <div className="mt-1 space-y-0.5 ps-6">
                    {g.files.map((f) => {
                      const sel = selected.has(keyOf(g.path, f.number));
                      return (
                        <label
                          key={f.number}
                          className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                        >
                          <input
                            type={singleSelect ? 'radio' : 'checkbox'} // 🆕
                            checked={sel}
                            onChange={() => toggleFile(g.path, f.number)}
                            className="h-3.5 w-3.5"
                          />
                          <FileText size={12} className="shrink-0 text-blue-500" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-xs text-slate-800 dark:text-slate-200">
                              <span className="me-1.5 rounded bg-slate-200 px-1 py-0.5 font-mono text-[9px] text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                                {f.number}
                              </span>
                              {f.label}
                            </span>
                            <span className="block text-[10px] text-slate-500">
                              {formatBytes(f.sizeBytes)}
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-950">
          <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
            {selected.size} {t.selected}
          </span>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {t.cancel}
            </button>
            <button
              onClick={handleApply}
              disabled={selected.size === 0}
              className="rounded-lg bg-blue-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {t.apply} ({selected.size})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}