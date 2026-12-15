'use client';

import { useEffect, useRef, useState, useMemo } from 'react';
import {
  X,
  Printer,
  Camera,
  RotateCw,
  Search,
  ChevronUp,
  ChevronDown,
  FolderOpen,
  Trash2,
} from 'lucide-react';
import FilePickerModal, { type PickedFile } from './FilePickerModal';
import ShareMenu from './ShareMenu';

const labels = {
  fa: {
    title: 'مقایسه دو فایل',
    close: 'بستن',
    pickSecond: 'انتخاب فایل دوم',
    syncScroll: 'همگام‌سازی اسکرول',
    searchPlaceholder: 'جستجوی مشترک در هر دو فایل...',
    results: 'مورد',
    noResults: 'موردی یافت نشد',
    loading: 'در حال بارگذاری…',
    error: 'خطا',
    changeFile: 'تغییر فایل',
    remove: 'حذف',
    print: 'چاپ',
    screenshot: 'اسکرین‌شات',
    screenshotDone: '✓ دانلود شد',
  },
  en: {
    title: 'Compare Two Files',
    close: 'Close',
    pickSecond: 'Pick second file',
    syncScroll: 'Sync scroll',
    searchPlaceholder: 'Shared search in both files...',
    results: 'results',
    noResults: 'No results',
    loading: 'Loading…',
    error: 'Error',
    changeFile: 'Change file',
    remove: 'Remove',
    print: 'Print',
    screenshot: 'Screenshot',
    screenshotDone: '✓ Downloaded',
  },
  ar: {
    title: 'مقارنة ملفين',
    close: 'إغلاق',
    pickSecond: 'اختر الملف الثاني',
    syncScroll: 'مزامنة التمرير',
    searchPlaceholder: 'بحث مشترك في كلا الملفين...',
    results: 'نتيجة',
    noResults: 'لا نتائج',
    loading: 'جارٍ التحميل…',
    error: 'خطأ',
    changeFile: 'تغيير الملف',
    remove: 'حذف',
    print: 'طباعة',
    screenshot: 'لقطة',
    screenshotDone: '✓ تم التنزيل',
  },
};

type DocState = {
  file: PickedFile;
  html: string;
  loading: boolean;
  error: string;
};

async function loadDocHtml(file: PickedFile): Promise<string> {
  const res = await fetch(file.url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const arrayBuffer = await res.arrayBuffer();
  const mammoth: any = await import('mammoth');
  const mod = mammoth.default || mammoth;
  const result = await mod.convertToHtml({ arrayBuffer });
  return result.value || '';
}

export default function SplitView({
  locale,
  initialLeft,
  initialRight,
  onClose,
}: {
  locale: string;
  initialLeft: PickedFile;
  initialRight: PickedFile;
  onClose: () => void;
}) {
  const t = labels[locale as keyof typeof labels] || labels.fa;

  const [leftDoc, setLeftDoc] = useState<DocState>({
    file: initialLeft,
    html: '',
    loading: true,
    error: '',
  });
  const [rightDoc, setRightDoc] = useState<DocState>({
    file: initialRight,
    html: '',
    loading: true,
    error: '',
  });

  const [showPicker, setShowPicker] = useState(false);
  const [pickerMode, setPickerMode] = useState<'left' | 'right'>('right');
  const [syncScroll, setSyncScroll] = useState(false);
  const [traceQuery, setTraceQuery] = useState('');
  const [currentMatch, setCurrentMatch] = useState(0);
  const [toast, setToast] = useState('');

  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);

  // بارگذاری اولیه
  useEffect(() => {
    let cancelled = false;
    setLeftDoc({ file: initialLeft, html: '', loading: true, error: '' });
    loadDocHtml(initialLeft)
      .then((html) => {
        if (!cancelled) setLeftDoc({ file: initialLeft, html, loading: false, error: '' });
      })
      .catch((e: any) => {
        if (!cancelled)
          setLeftDoc({ file: initialLeft, html: '', loading: false, error: e.message });
      });
    return () => {
      cancelled = true;
    };
  }, [initialLeft]);

  useEffect(() => {
    let cancelled = false;
    setRightDoc({ file: initialRight, html: '', loading: true, error: '' });
    loadDocHtml(initialRight)
      .then((html) => {
        if (!cancelled) setRightDoc({ file: initialRight, html, loading: false, error: '' });
      })
      .catch((e: any) => {
        if (!cancelled)
          setRightDoc({ file: initialRight, html: '', loading: false, error: e.message });
      });
    return () => {
      cancelled = true;
    };
  }, [initialRight]);

  // Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showPicker) setShowPicker(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showPicker, onClose]);

  // همگام‌سازی اسکرول
  useEffect(() => {
    if (!syncScroll) return;
    const left = leftRef.current;
    const right = rightRef.current;
    if (!left || !right) return;

    let syncing = false;
    const handle = (source: HTMLElement, target: HTMLElement) => {
      if (syncing) return;
      syncing = true;
      const maxSrc = source.scrollHeight - source.clientHeight;
      const maxTgt = target.scrollHeight - target.clientHeight;
      if (maxSrc > 0 && maxTgt > 0) {
        const pct = source.scrollTop / maxSrc;
        target.scrollTop = pct * maxTgt;
      }
      setTimeout(() => {
        syncing = false;
      }, 40);
    };

    const onLeft = () => handle(left, right);
    const onRight = () => handle(right, left);

    left.addEventListener('scroll', onLeft);
    right.addEventListener('scroll', onRight);
    return () => {
      left.removeEventListener('scroll', onLeft);
      right.removeEventListener('scroll', onRight);
    };
  }, [syncScroll]);

  // هایلایت مشترک
  const { leftHtml, rightHtml, matchCount } = useMemo(() => {
    if (!traceQuery.trim()) {
      return { leftHtml: leftDoc.html, rightHtml: rightDoc.html, matchCount: 0 };
    }
    const escaped = traceQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escaped})`, 'gi');
    const leftC = (leftDoc.html.match(regex) || []).length;
    const rightC = (rightDoc.html.match(regex) || []).length;
    const hi =
      '<mark class="split-match bg-yellow-300 dark:bg-yellow-600 px-0.5 rounded">$1</mark>';
    return {
      leftHtml: leftDoc.html.replace(regex, hi),
      rightHtml: rightDoc.html.replace(regex, hi),
      matchCount: leftC + rightC,
    };
  }, [leftDoc.html, rightDoc.html, traceQuery]);

  useEffect(() => {
    setCurrentMatch(0);
  }, [traceQuery]);

  // اسکرول به match فعال
  useEffect(() => {
    if (!traceQuery.trim() || matchCount === 0) return;

    const leftMarks = leftRef.current?.querySelectorAll('mark.split-match');
    const rightMarks = rightRef.current?.querySelectorAll('mark.split-match');
    const allMarks: HTMLElement[] = [
      ...(Array.from(leftMarks || []) as HTMLElement[]),
      ...(Array.from(rightMarks || []) as HTMLElement[]),
    ];

    allMarks.forEach((m, i) => {
      if (i === currentMatch) {
        m.style.backgroundColor = '#f97316';
        m.style.color = '#ffffff';
        m.style.fontWeight = 'bold';
        m.style.padding = '0 2px';
        m.style.borderRadius = '4px';
      } else {
        m.style.backgroundColor = '';
        m.style.color = '';
        m.style.fontWeight = '';
        m.style.padding = '';
        m.style.borderRadius = '';
      }
    });

    allMarks[currentMatch]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [currentMatch, traceQuery, matchCount]);

  const openPicker = (mode: 'left' | 'right') => {
    setPickerMode(mode);
    setShowPicker(true);
  };

  const handlePick = (files: PickedFile[]) => {
    setShowPicker(false);
    if (files.length === 0) return;
    const f = files[0];

    if (pickerMode === 'left') {
      setLeftDoc({ file: f, html: '', loading: true, error: '' });
      loadDocHtml(f)
        .then((html) => setLeftDoc({ file: f, html, loading: false, error: '' }))
        .catch((e: any) => setLeftDoc({ file: f, html: '', loading: false, error: e.message }));
    } else {
      setRightDoc({ file: f, html: '', loading: true, error: '' });
      loadDocHtml(f)
        .then((html) => setRightDoc({ file: f, html, loading: false, error: '' }))
        .catch((e: any) => setRightDoc({ file: f, html: '', loading: false, error: e.message }));
    }
  };

  const handleScreenshot = async () => {
    if (!leftRef.current) return;
    try {
      const html2canvas = (await import('html2canvas')).default;
      const canvas = await html2canvas(leftRef.current, {
        backgroundColor: '#ffffff',
        scale: 1.5,
      });
      const link = document.createElement('a');
      link.download = `comparison-${Date.now()}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      setToast(t.screenshotDone);
      setTimeout(() => setToast(''), 2000);
    } catch (e: any) {
      alert('Screenshot failed: ' + e.message);
    }
  };

  return (
    <div className="fixed inset-0 z-[55] flex flex-col bg-slate-100 dark:bg-slate-950">
      {/* نوار بالا */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-900 print:hidden">
        <button
          onClick={onClose}
          className="flex items-center gap-1 rounded-md bg-slate-200 px-2.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <X size={14} /> {t.close}
        </button>
        <h2 className="flex-1 px-2 text-base font-bold text-slate-900 dark:text-white">
          {t.title}
        </h2>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setSyncScroll(!syncScroll)}
            className={`flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
              syncScroll
                ? 'bg-blue-600 text-white'
                : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            }`}
          >
            <RotateCw size={13} /> {t.syncScroll}
          </button>
          <button
            onClick={() => window.print()}
            title={t.print}
            className="rounded-md border border-slate-300 bg-white p-2 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Printer size={14} />
          </button>
          <button
            onClick={handleScreenshot}
            title={t.screenshot}
            className="rounded-md border border-slate-300 bg-white p-2 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Camera size={14} />
          </button>
        </div>
      </div>

      {/* نوار جستجوی مشترک */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900 print:hidden">
        <div className="relative min-w-[200px] flex-1">
          <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={traceQuery}
            onChange={(e) => setTraceQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pe-3 ps-9 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>
        {traceQuery && (
          <>
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              {matchCount > 0 ? `${matchCount} ${t.results}` : t.noResults}
            </span>
            {matchCount > 1 && (
              <div className="flex items-center gap-1 rounded-md border border-slate-300 bg-white px-1 py-0.5 dark:border-slate-700 dark:bg-slate-800">
                <button
                  onClick={() => setCurrentMatch((m) => Math.max(0, m - 1))}
                  disabled={currentMatch === 0}
                  className="rounded p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  <ChevronUp size={14} />
                </button>
                <span className="min-w-[42px] text-center text-xs font-bold text-slate-700 dark:text-slate-300">
                  {Math.min(currentMatch, matchCount - 1) + 1} / {matchCount}
                </span>
                <button
                  onClick={() => setCurrentMatch((m) => Math.min(matchCount - 1, m + 1))}
                  disabled={currentMatch >= matchCount - 1}
                  className="rounded p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  <ChevronDown size={14} />
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* دو پنل */}
      <div className="flex flex-1 overflow-hidden">
        {/* پنل چپ */}
        <div className="flex flex-1 flex-col border-e border-slate-200 dark:border-slate-800">
          <DocHeader
            doc={leftDoc}
            locale={locale}
            onChangeFile={() => openPicker('left')}
            t={t}
          />
          <div
            ref={leftRef}
            className="flex-1 overflow-y-auto bg-white p-4 dark:bg-slate-900"
          >
            {leftDoc.loading && (
              <div className="p-8 text-center text-slate-500">{t.loading}</div>
            )}
            {leftDoc.error && (
              <div className="m-4 rounded border border-red-200 bg-red-50 p-3 text-red-700">
                {t.error}: {leftDoc.error}
              </div>
            )}
            {!leftDoc.loading && !leftDoc.error && (
              <div
                className="prose prose-slate mx-auto max-w-none dark:prose-invert"
                dir={locale === 'en' ? 'ltr' : 'rtl'}
                dangerouslySetInnerHTML={{ __html: leftHtml }}
              />
            )}
          </div>
        </div>

        {/* پنل راست */}
        <div className="flex flex-1 flex-col">
          <DocHeader
            doc={rightDoc}
            locale={locale}
            onChangeFile={() => openPicker('right')}
            t={t}
          />
          <div
            ref={rightRef}
            className="flex-1 overflow-y-auto bg-white p-4 dark:bg-slate-900"
          >
            {rightDoc.loading && (
              <div className="p-8 text-center text-slate-500">{t.loading}</div>
            )}
            {rightDoc.error && (
              <div className="m-4 rounded border border-red-200 bg-red-50 p-3 text-red-700">
                {t.error}: {rightDoc.error}
              </div>
            )}
            {!rightDoc.loading && !rightDoc.error && (
              <div
                className="prose prose-slate mx-auto max-w-none dark:prose-invert"
                dir={locale === 'en' ? 'ltr' : 'rtl'}
                dangerouslySetInnerHTML={{ __html: rightHtml }}
              />
            )}
          </div>
        </div>
      </div>

      {showPicker && (
        <FilePickerModal
          locale={locale}
          initialSelected={[]}
          onApply={handlePick}
          onClose={() => setShowPicker(false)}
          singleSelect
        />
      )}

      {toast && (
        <div className="fixed left-1/2 top-20 z-10 -translate-x-1/2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}

function DocHeader({
  doc,
  locale,
  onChangeFile,
  t,
}: {
  doc: DocState;
  locale: string;
  onChangeFile: () => void;
  t: any;
}) {
  const f = doc.file;
  return (
    <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="rounded bg-blue-100 px-2 py-0.5 font-mono text-xs font-medium text-blue-700 dark:bg-blue-900 dark:text-blue-300">
            {f.number}
          </span>
          <span className="truncate text-xs font-semibold text-slate-900 dark:text-white">
            {f.label}
          </span>
        </div>
      </div>
      <ShareMenu
        context={{
          locale,
          path: f.path,
          fileNumber: f.number,
          fileLabel: f.label,
          fileName: f.fileName,
        }}
      />
      <button
        onClick={onChangeFile}
        title={t.changeFile}
        className="flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
      >
        <FolderOpen size={11} />
      </button>
    </div>
  );
}