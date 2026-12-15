'use client';

import { useEffect, useMemo, useState } from 'react';
import Fuse from 'fuse.js';
import { loadManifest, formatBytes, type ManifestFile } from '@/lib/manifest';
import { ChevronLeft, ChevronRight, FileDown, Search, X } from 'lucide-react';
import ShareMenu from './ShareMenu';

type SearchItem = { path: string; folderLabel: string; file: ManifestFile };

const PER_PAGE = 20;

const labels = {
  fa: {
    title: 'جستجو',
    placeholder: 'شماره، برچسب یا نام فایل را جستجو کنید…',
    results: 'نتیجه',
    noResults: 'نتیجه‌ای یافت نشد',
    semantic: 'جستجوی معنایی',
    keyword: 'جستجوی کلیدواژه',
    hybrid: 'جستجوی هیبرید',
    page: 'صفحه',
    of: 'از',
    exportWord: 'گزارش Word',
    exporting: 'در حال ساخت…',
    clear: 'پاک کردن',
    semanticHint: 'جستجوی تقریبی با تحمل خطا (شبیه معنایی)',
    keywordHint: 'جستجوی دقیق بر اساس شماره و برچسب',
    hybridHint: 'ترکیب جستجوی دقیق و تقریبی (پیشنهادی)',
  },
  en: {
    title: 'Search',
    placeholder: 'Search by number, label or filename…',
    results: 'results',
    noResults: 'No results',
    semantic: 'Semantic Search',
    keyword: 'Keyword Search',
    hybrid: 'Hybrid Search',
    page: 'Page',
    of: 'of',
    exportWord: 'Word report',
    exporting: 'Building…',
    clear: 'Clear',
    semanticHint: 'Approximate search with error tolerance',
    keywordHint: 'Exact search by number and label',
    hybridHint: 'Combined exact and approximate (recommended)',
  },
  ar: {
    title: 'البحث',
    placeholder: 'ابحث بالرقم أو العلامة أو الاسم…',
    results: 'نتيجة',
    noResults: 'لا نتائج',
    semantic: 'البحث الدلالي',
    keyword: 'البحث بالكلمات',
    hybrid: 'البحث الهجين',
    page: 'صفحة',
    of: 'من',
    exportWord: 'تقرير Word',
    exporting: 'جارٍ البناء…',
    clear: 'مسح',
    semanticHint: 'بحث تقريبي',
    keywordHint: 'بحث دقيق',
    hybridHint: 'بحث مختلط',
  },
};

export default function SearchPage({
  locale,
  mode,
}: {
  locale: string;
  mode: 'semantic' | 'keyword' | 'hybrid';
}) {
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<SearchItem[]>([]);
  const [ready, setReady] = useState(false);
  const [page, setPage] = useState(0);
  const [exporting, setExporting] = useState(false);
  const t = labels[locale as keyof typeof labels] || labels.fa;

  useEffect(() => {
    loadManifest().then((m) => {
      const all: SearchItem[] = [];
      for (const [path, folder] of Object.entries(m)) {
        for (const file of folder.files) {
          all.push({ path, folderLabel: folder.label, file });
        }
      }
      setItems(all);
      setReady(true);
    });
  }, []);

  const fuse = useMemo(() => {
    if (!ready) return null;
    return new Fuse(items, {
      keys: [
        { name: 'file.number', weight: 2 },
        { name: 'file.label', weight: 2 },
        { name: 'file.fileName', weight: 1 },
        { name: 'folderLabel', weight: 1 },
        { name: 'path', weight: 0.5 },
      ],
      threshold: mode === 'keyword' ? 0.1 : 0.4,
      includeScore: true,
      ignoreLocation: true,
    });
  }, [items, ready, mode]);

  const results = useMemo(() => {
    if (!query.trim() || !fuse) return [];
    return fuse.search(query);
  }, [query, fuse]);

  useEffect(() => {
    setPage(0);
  }, [query]);

  const totalPages = Math.max(1, Math.ceil(results.length / PER_PAGE));
  const safePage = Math.min(page, totalPages - 1);
  const pagedResults = results.slice(safePage * PER_PAGE, (safePage + 1) * PER_PAGE);

  const hint =
    mode === 'keyword' ? t.keywordHint : mode === 'semantic' ? t.semanticHint : t.hybridHint;

  const handleExportWord = async () => {
    if (results.length === 0) return;
    setExporting(true);
    try {
      const date = new Date().toLocaleDateString('fa-IR');
      const html = `
<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
<head>
<meta charset="utf-8">
<title>گزارش جستجو</title>
<style>
  body { font-family: Tahoma, Arial, sans-serif; direction: rtl; line-height: 1.8; color: #0f172a; }
  h1 { color: #1e40af; border-bottom: 3px solid #3b82f6; padding-bottom: 10px; margin-bottom: 20px; }
  .meta { color: #64748b; font-size: 13px; margin-bottom: 20px; }
  .result { border: 1px solid #cbd5e1; border-left: 4px solid #3b82f6; padding: 12px 16px; margin: 10px 0; background: #f8fafc; }
  .number { background: #dbeafe; color: #1e40af; padding: 2px 8px; border-radius: 3px; font-family: Consolas, monospace; font-size: 12px; font-weight: bold; }
  .label { font-weight: bold; color: #0f172a; font-size: 15px; margin-inline-start: 8px; }
  .path { color: #64748b; font-size: 12px; margin-top: 6px; font-family: Consolas, monospace; direction: ltr; text-align: right; }
  .file-info { color: #475569; font-size: 12px; margin-top: 4px; }
  .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #e2e8f0; color: #94a3b8; font-size: 11px; text-align: center; }
</style>
</head>
<body>
<h1>📋 گزارش جستجو: "${query.replace(/"/g, '&quot;')}"</h1>
<div class="meta">
  <strong>حالت:</strong> ${t[mode]} &nbsp;·&nbsp;
  <strong>تاریخ:</strong> ${date} &nbsp;·&nbsp;
  <strong>تعداد نتایج:</strong> ${results.length}
</div>
${results
  .map(
    ({ item }, i) => `
<div class="result">
  <div>
    <span class="number">${item.file.number || i + 1}</span>
    <span class="label">${item.file.label}</span>
  </div>
  <div class="file-info">${item.folderLabel} · ${formatBytes(item.file.sizeBytes)} · ${item.file.type.toUpperCase()}</div>
  <div class="path">${item.file.fileName}</div>
</div>`
  )
  .join('')}
<div class="footer">
  این گزارش توسط داشبورد «هدفمندی فقه و قضا» تولید شده است · targeting.r2sh.ir
</div>
</body>
</html>`;
      const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `search-report-${Date.now()}.doc`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t[mode]}</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{hint}</p>
        </div>
      </div>

      <div className="relative mt-4">
        <Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.placeholder}
          autoFocus
          className="w-full rounded-lg border border-slate-300 bg-white py-3 pe-10 ps-10 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />
        {query && (
          <button
            onClick={() => setQuery('')}
            title={t.clear}
            className="absolute end-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {query && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
          <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
            {results.length} {t.results}
          </span>
          <div className="flex items-center gap-2">
            {results.length > 0 && (
              <button
                onClick={handleExportWord}
                disabled={exporting}
                className="flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
              >
                <FileDown size={13} />
                {exporting ? t.exporting : t.exportWord}
              </button>
            )}
            {totalPages > 1 && (
              <div className="flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-1 py-0.5 dark:border-slate-700 dark:bg-slate-800">
                <button
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={safePage === 0}
                  className="rounded p-1 text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30 dark:text-slate-300 dark:hover:bg-slate-700"
                  title={t.page + ' ' + t.of}
                >
                  <ChevronRight size={14} />
                </button>
                <span className="min-w-[60px] text-center text-xs font-medium text-slate-700 dark:text-slate-300">
                  {safePage + 1} / {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  disabled={safePage >= totalPages - 1}
                  className="rounded p-1 text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30 dark:text-slate-300 dark:hover:bg-slate-700"
                  title={t.page + ' ' + t.of}
                >
                  <ChevronLeft size={14} />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {query && results.length === 0 && (
        <div className="mt-6 rounded-lg border border-slate-200 bg-white p-6 text-center text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          {t.noResults}
        </div>
      )}

      <ul className="mt-4 space-y-2">
        {pagedResults.map(({ item }) => (
          <li
            key={item.path + item.file.number}
            className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm transition hover:border-blue-400 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-600"
          >
            <a
              href={`/${locale}/${item.path}/?file=${encodeURIComponent(item.file.number)}`}
              className="block"
            >
              <div className="flex items-center gap-2">
                <span className="shrink-0 rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {item.file.number}
                </span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {item.file.label}
                </span>
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {item.folderLabel} · {formatBytes(item.file.sizeBytes)}
              </div>
            </a>
            <div className="mt-2 flex justify-end">
              <ShareMenu
                context={{
                  locale,
                  path: item.path,
                  fileNumber: item.file.number,
                  fileLabel: item.file.label,
                  fileName: item.file.fileName,
                }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}