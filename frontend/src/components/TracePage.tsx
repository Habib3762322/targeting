'use client';

import { useEffect, useState, useMemo } from 'react';
import {
  Search,
  FolderOpen,
  X,
  ExternalLink,
  FileDown,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import FilePickerModal, { type PickedFile } from './FilePickerModal';
import BarChart from './BarChart';
import RelatedConcepts from './RelatedConcepts';
import SearchHistoryPanel from './SearchHistoryPanel';
import ShareMenu from './ShareMenu';
import { traceInFiles, type TraceResult, type TraceGroup } from '@/lib/trace-engine';
import { saveSearch } from '@/lib/search-history';
import { getPreferredFormat } from '@/lib/citations';

const labels = {
  fa: {
    title: 'رهگیری مفهوم در چند فایل',
    subtitle: 'جستجوی یک مفهوم در میان فایل‌های منتخب با درصد مشابهت',
    queryPlaceholder: 'مفهوم یا کلیدواژه را وارد کنید (مثلاً: شرط بلوغ)...',
    pickFiles: 'انتخاب فایل‌ها',
    filesSelected: 'فایل انتخاب شد',
    noFiles: 'ابتدا فایل‌ها را انتخاب کنید',
    searchBtn: 'جستجو',
    searching: 'در حال جستجو',
    results: 'نتیجه یافت شد در',
    files: 'فایل',
    noResults: 'هیچ نتیجه‌ای یافت نشد',
    similarity: 'مشابهت',
    occurrence: 'مورد',
    occurrences: 'مورد',
    open: 'باز کردن',
    exportWord: 'گزارش Word',
    exporting: 'در حال ساخت…',
    frequency: 'توزیع فراوانی',
    clearFiles: 'پاک کردن فایل‌ها',
    remove: 'حذف',
    progress: 'در حال پردازش',
    duration: 'زمان',
    seconds: 'ثانیه',
  },
  en: {
    title: 'Concept Trace Across Files',
    subtitle: 'Search a concept across selected files with similarity %',
    queryPlaceholder: 'Enter concept or keyword (e.g., condition of puberty)...',
    pickFiles: 'Pick files',
    filesSelected: 'files selected',
    noFiles: 'First select files',
    searchBtn: 'Search',
    searching: 'Searching',
    results: 'results found in',
    files: 'files',
    noResults: 'No results',
    similarity: 'similarity',
    occurrence: 'occ',
    occurrences: 'occ',
    open: 'Open',
    exportWord: 'Word report',
    exporting: 'Building…',
    frequency: 'Frequency distribution',
    clearFiles: 'Clear files',
    remove: 'Remove',
    progress: 'Processing',
    duration: 'Duration',
    seconds: 'sec',
  },
  ar: {
    title: 'تتبع المفهوم عبر الملفات',
    subtitle: 'ابحث عن مفهوم في الملفات المحددة مع نسبة التشابه',
    queryPlaceholder: 'أدخل المفهوم أو الكلمة المفتاحية...',
    pickFiles: 'اختيار الملفات',
    filesSelected: 'ملف محدد',
    noFiles: 'اختر الملفات أولاً',
    searchBtn: 'بحث',
    searching: 'جارٍ البحث',
    results: 'نتيجة في',
    files: 'ملفات',
    noResults: 'لا نتائج',
    similarity: 'تشابه',
    occurrence: 'مرة',
    occurrences: 'مرات',
    open: 'فتح',
    exportWord: 'تقرير Word',
    exporting: 'جارٍ…',
    frequency: 'توزيع التكرار',
    clearFiles: 'مسح الملفات',
    remove: 'حذف',
    progress: 'جارٍ المعالجة',
    duration: 'المدة',
    seconds: 'ثانية',
  },
};

function simColor(s: number): 'green' | 'amber' | 'red' {
  if (s >= 85) return 'green';
  if (s >= 60) return 'amber';
  return 'red';
}

const SIM_BORDER = {
  green: 'border-emerald-500',
  amber: 'border-amber-500',
  red: 'border-red-500',
};
const SIM_BG = {
  green: 'bg-emerald-500',
  amber: 'bg-amber-500',
  red: 'bg-red-500',
};
const SIM_TEXT = {
  green: 'text-emerald-600 dark:text-emerald-400',
  amber: 'text-amber-600 dark:text-amber-400',
  red: 'text-red-600 dark:text-red-400',
};

export default function TracePage({ locale }: { locale: string }) {
  const t = labels[locale as keyof typeof labels] || labels.fa;
  const [query, setQuery] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<PickedFile[]>([]);
  const [showPicker, setShowPicker] = useState(false);
  const [result, setResult] = useState<TraceResult | null>(null);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<{ loaded: number; total: number; label: string } | null>(null);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
    const [filterAuthor, setFilterAuthor] = useState<string | null>(null);

  const handlePickApply = (files: PickedFile[]) => {
    setSelectedFiles(files);
    setShowPicker(false);
  };

  const handleRemoveFile = (fileNumber: string) => {
    setSelectedFiles(selectedFiles.filter((f) => f.number !== fileNumber));
  };

  const handleClearAll = () => {
    setSelectedFiles([]);
    setResult(null);
  };

  const handleSearch = async (overrideQuery?: string) => {
  const q = (overrideQuery !== undefined ? overrideQuery : query).trim();
  if (!q || selectedFiles.length === 0 || running) return;
  if (overrideQuery !== undefined) setQuery(overrideQuery);
  setFilterAuthor(null);
    setRunning(true);
    setResult(null);
    setProgress({ loaded: 0, total: selectedFiles.length, label: '' });
    setExpandedGroups(new Set());

    try {
      const res = await traceInFiles(q, selectedFiles, (loaded, total, label) => {
        setProgress({ loaded, total, label });
      });
      setResult(res);
      setExpandedGroups(new Set(res.groups.map((g) => g.fileNumber)));
    } catch (e) {
      alert('خطا: ' + (e as Error).message);
    } finally {
      setRunning(false);
      setProgress(null);
    }
  };

  const handleExportWord = async () => {
    if (!result) return;
    const date = new Date().toLocaleDateString('fa-IR');
    const groupsHtml = result.groups
      .map(
        (g) => `
<div class="group">
  <h2>${g.author} — ${g.fileLabel}</h2>
  <div class="meta">کد: ${g.fileNumber} · ${g.totalOccurrences} مورد · مشابهت: ${g.avgSimilarity}%</div>
  ${g.matches
    .slice(0, 5)
    .map(
      (m) => `
  <div class="match">
    <div class="similarity">مشابهت: ${m.similarity}%</div>
    <p>...${m.beforeContext} <mark>${m.snippet}</mark> ${m.afterContext}...</p>
  </div>`
    )
    .join('')}
</div>`
      )
      .join('');

    const html = `
<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
<head><meta charset="utf-8"><title>گزارش رهگیری: ${result.query}</title>
<style>
  body { font-family: Tahoma, Arial, sans-serif; direction: rtl; line-height: 1.8; color: #0f172a; }
  h1 { color: #7c3aed; border-bottom: 3px solid #8b5cf6; padding-bottom: 10px; }
  h2 { color: #1e40af; font-size: 16px; margin-top: 24px; border-bottom: 1px solid #cbd5e1; padding-bottom: 6px; }
  .meta { color: #64748b; font-size: 12px; margin-bottom: 12px; }
  .group { margin: 20px 0; padding: 12px; background: #f8fafc; border-left: 4px solid #8b5cf6; }
  .match { padding: 8px 12px; margin: 8px 0; background: white; border: 1px solid #e2e8f0; }
  .similarity { color: #059669; font-size: 11px; font-weight: bold; margin-bottom: 4px; }
  mark { background: #fde047; padding: 1px 3px; font-weight: bold; }
  .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #e2e8f0; color: #94a3b8; font-size: 11px; text-align: center; }
</style></head>
<body>
<h1>🎯 گزارش رهگیری: "${result.query}"</h1>
<div class="meta">تاریخ: ${date} · ${result.totalMatches} مورد در ${result.totalFiles} فایل · زمان: ${(result.duration / 1000).toFixed(1)} ثانیه</div>
${groupsHtml}
<div class="footer">تولید شده توسط داشبورد «هدفمندی فقه و قضا» · targeting.r2sh.ir</div>
</body></html>`;

    const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `trace-report-${Date.now()}.doc`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleSaveSearch = async () => {
    if (!result) return;
    await saveSearch({
      query: result.query,
      fileNumbers: selectedFiles.map((f) => f.number),
      paths: selectedFiles.map((f) => f.path),
      resultCount: result.totalMatches,
    });
  };

  const handleLoadSearch = async (s: any) => {
    const { loadManifest } = await import('@/lib/manifest');
    const manifest = await loadManifest();
    const files: PickedFile[] = [];
    for (const [path, folder] of Object.entries(manifest)) {
      for (const file of folder.files) {
        if (s.fileNumbers.includes(file.number) && s.paths.includes(path)) {
          files.push({
            path,
            folderLabel: folder.label,
            number: file.number,
            label: file.label,
            fileName: file.fileName,
            sizeBytes: file.sizeBytes,
            url: file.url,
          });
        }
      }
    }
    setSelectedFiles(files);
    setQuery(s.query);
    setResult(null);
  };

  // نمودار
  const barItems = useMemo(() => {
    if (!result) return [];
    const max = Math.max(...result.groups.map((g) => g.totalOccurrences), 1);
    return result.groups.slice(0, 8).map((g) => ({
      label: g.author.split('،')[0],
      value: g.totalOccurrences,
      maxValue: max,
      color: simColor(g.avgSimilarity) as 'green' | 'amber' | 'red',
      suffix: '',
    }));
  }, [result]);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t.title}</h1>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t.subtitle}</p>

      {/* Query + File picker */}
      <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder={t.queryPlaceholder}
              className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pe-3 ps-9 text-sm focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
                    <button
            onClick={() => handleSearch()}
            disabled={!query.trim() || selectedFiles.length === 0 || running}
            className="flex items-center gap-1.5 rounded-lg bg-purple-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-purple-700 disabled:opacity-50"
          >
            {running ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}
            {running ? t.searching : t.searchBtn}
          </button>
        </div>

        {/* Selected files */}
        <div className="mt-3">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {selectedFiles.length} {t.filesSelected}
            </span>
            {selectedFiles.length > 0 && (
              <button
                onClick={handleClearAll}
                className="text-xs text-red-500 hover:underline"
              >
                {t.clearFiles}
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {selectedFiles.map((f) => (
              <div
                key={f.number}
                className="group flex items-center gap-1 rounded-md border border-blue-300 bg-blue-50 px-2 py-1 text-xs dark:border-blue-800 dark:bg-blue-950/40"
              >
                <span className="font-mono text-[10px] text-blue-600 dark:text-blue-400">
                  {f.number}
                </span>
                <span className="max-w-[180px] truncate text-slate-700 dark:text-slate-300">
                  {f.label}
                </span>
                <button
                  onClick={() => handleRemoveFile(f.number)}
                  className="rounded p-0.5 text-slate-400 hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-950"
                  title={t.remove}
                >
                  <X size={10} />
                </button>
              </div>
            ))}
            <button
              onClick={() => setShowPicker(true)}
              className="flex items-center gap-1 rounded-md border-2 border-dashed border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-purple-400 hover:text-purple-600 dark:border-slate-700 dark:text-slate-400"
            >
              <FolderOpen size={11} /> {t.pickFiles}
            </button>
          </div>
          {selectedFiles.length === 0 && (
            <p className="mt-2 rounded bg-amber-50 px-2 py-1 text-[11px] text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
              ⚠ {t.noFiles}
            </p>
          )}
        </div>
      </div>

      {/* Progress */}
      {progress && running && (
        <div className="mt-3 rounded-lg border border-purple-300 bg-purple-50 p-3 dark:border-purple-800 dark:bg-purple-950/40">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-purple-700 dark:text-purple-300">
              {t.progress}: {progress.loaded} / {progress.total}
            </span>
            <span className="truncate text-[10px] text-purple-600 dark:text-purple-400">
              {progress.label}
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-purple-200 dark:bg-purple-900">
            <div
              className="h-full rounded-full bg-purple-600 transition-all duration-300"
              style={{ width: `${(progress.loaded / progress.total) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Results + Sidebar */}
      {result && (
        <div className="mt-4 flex flex-col gap-4 lg:flex-row">
          {/* Main: results */}
          <div className="min-w-0 flex-1">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
              <span className="text-sm font-bold text-slate-800 dark:text-white">
                {result.totalMatches} {t.results} {result.totalFiles} {t.files}
                <span className="ms-2 font-normal text-slate-500">
                  ({t.duration}: {(result.duration / 1000).toFixed(1)} {t.seconds})
                </span>
              </span>
              <button
                onClick={handleExportWord}
                className="flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
              >
                <FileDown size={12} /> {t.exportWord}
              </button>
            </div>

            {result.groups.length === 0 && (
              <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                {t.noResults}
              </div>
            )}

            {filterAuthor && (
  <div className="mb-2 flex items-center gap-2 rounded-md border border-purple-300 bg-purple-50 px-3 py-1.5 text-xs dark:border-purple-700 dark:bg-purple-950/40">
    <span className="font-medium text-purple-700 dark:text-purple-300">فیلتر: {filterAuthor}</span>
    <button
      onClick={() => setFilterAuthor(null)}
      className="ms-auto rounded p-0.5 text-purple-600 hover:bg-purple-200 dark:hover:bg-purple-900"
    >
      ✕
    </button>
  </div>
)}

<div className="space-y-3">
  {result.groups
    .filter((g) => !filterAuthor || g.author.includes(filterAuthor))
    .map((g) => (
                <GroupCard
                  key={g.fileNumber}
                  group={g}
                  locale={locale}
                  t={t}
                  expanded={expandedGroups.has(g.fileNumber)}
                  onToggle={() => {
                    const s = new Set(expandedGroups);
                    s.has(g.fileNumber) ? s.delete(g.fileNumber) : s.add(g.fileNumber);
                    setExpandedGroups(s);
                  }}
                />
              ))}
            </div>
          </div>

          {/* Sidebar */}
          <aside className="w-full space-y-3 lg:w-80 lg:shrink-0">
            {barItems.length > 0 && (
              <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
                <h3 className="mb-2 text-xs font-bold text-slate-900 dark:text-white">
                  📊 {t.frequency}
                </h3>
                <BarChart items={barItems} onItemClick={(item) => setFilterAuthor(item.label)} />
              </div>
            )}
            {result.relatedConcepts.length > 0 && (
              <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
                <RelatedConcepts
  concepts={result.relatedConcepts}
  onSelect={(w) => {
    setQuery(w);
    handleSearch(w);
  }}
  locale={locale}
/>
              </div>
            )}
            <SearchHistoryPanel
              onLoad={handleLoadSearch}
              onSave={handleSaveSearch}
              canSave={!!result && result.totalMatches > 0}
              currentQuery={result?.query || ''}
              locale={locale}
            />
          </aside>
        </div>
      )}

      {showPicker && (
        <FilePickerModal
          locale={locale}
          initialSelected={selectedFiles.map((f) => `${f.path}|${f.number}`)}
          onApply={handlePickApply}
          onClose={() => setShowPicker(false)}
        />
      )}
    </div>
  );
}

function GroupCard({
  group: g,
  locale,
  t,
  expanded,
  onToggle,
}: {
  group: TraceGroup;
  locale: string;
  t: any;
  expanded: boolean;
  onToggle: () => void;
}) {
  const color = simColor(g.avgSimilarity);
  return (
    <div className={`overflow-hidden rounded-lg border ${SIM_BORDER[color]} bg-white shadow-sm dark:bg-slate-900`}>
      <div className={`h-1 ${SIM_BG[color]}`} />
      <button
        onClick={onToggle}
        className="flex w-full items-center gap-2 px-3 py-2.5 text-start hover:bg-slate-50 dark:hover:bg-slate-800/40"
      >
        <span className="flex-1">
          <span className="block text-sm font-bold text-slate-900 dark:text-white">
            {g.author}
          </span>
          <span className="block text-xs text-slate-500 dark:text-slate-400">
            {g.fileLabel} · <span className="font-mono">{g.fileNumber}</span>
          </span>
        </span>
        <span className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-bold ${SIM_TEXT[color]}`}>
          {g.avgSimilarity}% {t.similarity}
        </span>
        <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {g.totalOccurrences} {t.occurrence}
        </span>
      </button>

      {expanded && (
        <div className="space-y-2 border-t border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/40">
          {g.matches.slice(0, 5).map((m, i) => (
            <div
              key={i}
              className="rounded-md border border-slate-200 bg-white p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
            >
              <div className="mb-1 flex items-center justify-between">
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                  #{m.occurrenceIndex}
                </span>
                <span className="text-[10px] text-slate-400">
                  {m.similarity}% {t.similarity}
                </span>
              </div>
              <p className="leading-relaxed text-slate-700 dark:text-slate-300" dir="rtl">
                …{m.beforeContext}{' '}
                <mark className="rounded bg-yellow-300 px-0.5 font-bold dark:bg-yellow-600">
                  {m.snippet}
                </mark>{' '}
                {m.afterContext}…
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <a
  href={`/${locale}/${g.path}/?file=${encodeURIComponent(g.fileNumber)}&highlight=${encodeURIComponent(m.snippet)}`}
  className="flex items-center gap-1 rounded border border-blue-300 bg-blue-50 px-2 py-0.5 text-[10px] font-medium text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300"
>
  <ExternalLink size={10} /> {t.open}
</a>
                <ShareMenu
                  context={{
                    locale,
                    path: g.path,
                    fileNumber: g.fileNumber,
                    fileLabel: g.fileLabel,
                    fileName: g.fileName,
                    highlight: m.snippet,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}