'use client';

import { useEffect, useState, useRef } from 'react';
import { loadManifest, formatBytes, type ManifestFile, type Manifest } from '@/lib/manifest';
import { chatWithDeepSeek, getApiKey } from '@/lib/deepseek';
import {
  X,
  Download,
  Printer,
  Camera,
  MessageSquare,
  Map,
  GitBranch,
  GitCompare,
  StickyNote,
  Quote,
  ChevronUp,
  ChevronDown,
  Search,
} from 'lucide-react';
import NotesPanel from './NotesPanel';
import ShareMenu from './ShareMenu';
import FilePickerModal, { type PickedFile } from './FilePickerModal';
import SplitView from './SplitView';
import CitationPopover, { type ActiveCitation } from './CitationPopover';
import { processHtml } from '@/lib/citation-patterns';
import { getCitationsForFile, addCitation, type Citation } from '@/lib/citations-db';

type Tab = 'chat' | 'notes' | 'map' | 'trace' | 'compare';
type ChatMsg = { role: 'user' | 'ai'; text: string };

const labels = {
  fa: {
    close: 'بستن',
    download: 'دانلود',
    print: 'چاپ',
    screenshot: 'اسکرین‌شات',
    loading: 'در حال بارگذاری…',
    converting: 'در حال تبدیل فایل…',
    error: 'خطا',
    notFound: 'فایل پیدا نشد',
    tabs: { chat: 'گفتگو', notes: 'یادداشت', map: 'نقشه', trace: 'رهگیری', compare: 'مقایسه' },
    chatPlaceholder: 'سوال خود را از متن بپرسید...',
    chatNeedKey: 'برای فعال‌سازی، کلید DeepSeek را در تنظیمات وارد کنید',
    chatThinking: 'در حال فکر کردن…',
    tracePlaceholder: 'مفهوم یا کلمه در این فایل...',
    traceResults: 'نتیجه',
    traceNoResults: 'موردی یافت نشد',
    traceHint: 'با دکمه‌های ▲/▼ بین occurrences جابجا شوید',
    traceEmpty: 'یک کلمه یا مفهوم برای جستجو تایپ کنید',
    tracePrev: 'قبلی',
    traceNext: 'بعدی',
    mapPlaceholder: 'نقشه ذهنی از مفاهیم',
    mapNeedKey: 'برای ساخت نقشه ذهنی، اتصال DeepSeek لازم است',
    comparePlaceholder: 'مقایسه با فایل دیگر',
    compareNeedPick: 'دو فایل را کنار هم مقایسه کنید',
    compareButton: 'شروع مقایسه',
    compareTooltip: 'مقایسه',
    addNote: 'یادداشت',
    addCitation: 'افزودن ارجاع',
    copyCitation: 'کپی ارجاع',
    citationCopied: '✓ ارجاع کپی شد',
    citationAdded: '✓ ارجاع اضافه شد',
    screenshotDone: '✓ دانلود شد',
    citations: 'ارجاع',
  },
  en: {
    close: 'Close',
    download: 'Download',
    print: 'Print',
    screenshot: 'Screenshot',
    loading: 'Loading…',
    converting: 'Converting…',
    error: 'Error',
    notFound: 'File not found',
    tabs: { chat: 'Chat', notes: 'Notes', map: 'Mind Map', trace: 'Trace', compare: 'Compare' },
    chatPlaceholder: 'Ask the text...',
    chatNeedKey: 'Set DeepSeek API key in Settings',
    chatThinking: 'Thinking…',
    tracePlaceholder: 'Search in this file...',
    traceResults: 'results',
    traceNoResults: 'No results',
    traceHint: 'Use ▲/▼ to navigate between occurrences',
    traceEmpty: 'Type a word or concept to search',
    tracePrev: 'Previous',
    traceNext: 'Next',
    mapPlaceholder: 'Mind map',
    mapNeedKey: 'Connect DeepSeek to build map',
    comparePlaceholder: 'Compare with another file',
    compareNeedPick: 'Compare two files side by side',
    compareButton: 'Start compare',
    compareTooltip: 'Compare',
    addNote: 'Note',
    addCitation: 'Add citation',
    copyCitation: 'Copy citation',
    citationCopied: '✓ Citation copied',
    citationAdded: '✓ Citation added',
    screenshotDone: '✓ Downloaded',
    citations: 'citations',
  },
  ar: {
    close: 'إغلاق',
    download: 'تحميل',
    print: 'طباعة',
    screenshot: 'لقطة',
    loading: 'جارٍ التحميل…',
    converting: 'جارٍ التحويل…',
    error: 'خطأ',
    notFound: 'الملف غير موجود',
    tabs: { chat: 'محادثة', notes: 'ملاحظات', map: 'خريطة', trace: 'تتبع', compare: 'مقارنة' },
    chatPlaceholder: 'اسأل النص...',
    chatNeedKey: 'أدخل مفتاح DeepSeek في الإعدادات',
    chatThinking: 'يفكر…',
    tracePlaceholder: 'ابحث في هذا الملف...',
    traceResults: 'نتيجة',
    traceNoResults: 'لا نتائج',
    traceHint: 'استخدم ▲/▼ للتنقل بين المواضع',
    traceEmpty: 'اكتب كلمة أو مفهوماً للبحث',
    tracePrev: 'السابق',
    traceNext: 'التالي',
    mapPlaceholder: 'خريطة ذهنية',
    mapNeedKey: 'اتصل بـ DeepSeek',
    comparePlaceholder: 'مقارنة مع ملف آخر',
    compareNeedPick: 'قارن ملفين جنباً إلى جنب',
    compareButton: 'بدء المقارنة',
    compareTooltip: 'مقارنة',
    addNote: 'ملاحظة',
    addCitation: 'إضافة استشهاد',
    copyCitation: 'نسخ الاستشهاد',
    citationCopied: '✓ تم النسخ',
    citationAdded: '✓ تمت الإضافة',
    screenshotDone: '✓ تم التنزيل',
    citations: 'استشهاد',
  },
};

const TAB_ICONS = {
  chat: MessageSquare,
  notes: StickyNote,
  map: Map,
  trace: GitBranch,
  compare: GitCompare,
};

export default function FileViewer({
  path,
  fileId,
  locale,
  onClose,
}: {
  path: string;
  fileId: string;
  locale: string;
  onClose: () => void;
}) {
  // ===== Stateهای پایه =====
  const [file, setFile] = useState<ManifestFile | null>(null);
  const [rawHtml, setRawHtml] = useState('');
  const [stage, setStage] = useState<'loading' | 'converting' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<Tab>('chat');
  const [traceQuery, setTraceQuery] = useState('');
  const [currentMatch, setCurrentMatch] = useState(0);
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<ChatMsg[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState('');
  const [selectedText, setSelectedText] = useState('');
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; text: string } | null>(null);
  const [toast, setToast] = useState('');
  const [showComparePicker, setShowComparePicker] = useState(false);
  const [comparePair, setComparePair] = useState<{ left: PickedFile; right: PickedFile } | null>(null);

  // ===== Stateهای جدید فاز ۶ =====
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [manualCitations, setManualCitations] = useState<Citation[]>([]);
  const [displayHtml, setDisplayHtml] = useState('');
  const [traceCountState, setTraceCountState] = useState(0);
  const [citationCount, setCitationCount] = useState(0);
  const [activeCitation, setActiveCitation] = useState<ActiveCitation | null>(null);
  const [showCitationPicker, setShowCitationPicker] = useState(false);
  const [pendingCitationText, setPendingCitationText] = useState('');

  // ===== Refs =====
  const contentRef = useRef<HTMLDivElement>(null);
  const hideTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const t = labels[locale as keyof typeof labels] || labels.fa;

  // ===== useEffect 1: بارگذاری manifest =====
  useEffect(() => {
    loadManifest().then(setManifest);
  }, []);
// 🆕 خواندن highlight از URL (برای پرش از TracePage)
useEffect(() => {
  const params = new URLSearchParams(window.location.search);
  const highlight = params.get('highlight');
  if (highlight) {
    setTraceQuery(highlight);
    setActiveTab('trace');
  }
}, []);

  // ===== useEffect 2: بارگذاری فایل =====
  useEffect(() => {
    let cancelled = false;
    setStage('loading');
    setRawHtml('');
    setError('');
    setChatMessages([]);

    (async () => {
      const loadedManifest = await loadManifest();
      const found = loadedManifest[path]?.files.find(
        (f) => f.number === fileId || f.fileName === fileId
      );
      if (!found) {
        if (!cancelled) {
          setError(t.notFound);
          setStage('error');
        }
        return;
      }
      if (!cancelled) setFile(found);
      setStage('converting');

      try {
        const res = await fetch(found.url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const arrayBuffer = await res.arrayBuffer();
        const mammoth: any = await import('mammoth');
        const mod = mammoth.default || mammoth;
        const result = await mod.convertToHtml({ arrayBuffer });
        if (!cancelled) {
          setRawHtml(result.value || '');
          setStage('ready');
        }
      } catch (e: any) {
        if (!cancelled) {
          setError(`${t.error}: ${e.message}`);
          setStage('error');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [path, fileId]);

  // ===== useEffect 3: بارگذاری manual citations =====
  useEffect(() => {
    if (!file) return;
    getCitationsForFile(file.number).then(setManualCitations);
  }, [file]);

  // ===== useEffect 4: Escape handler =====
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (comparePair) return;
        if (showComparePicker) return;
        if (showCitationPicker) return;
        if (activeCitation) {
          setActiveCitation(null);
          return;
        }
        if (contextMenu) {
          setContextMenu(null);
          return;
        }
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose, contextMenu, comparePair, showComparePicker, showCitationPicker, activeCitation]);

  // ===== useEffect 5: reset currentMatch =====
  useEffect(() => {
    setCurrentMatch(0);
  }, [traceQuery]);

  // ===== useEffect 6: scroll to active match =====
  useEffect(() => {
    if (!traceQuery.trim()) return;
    const marks = contentRef.current?.querySelectorAll('mark.trace-match');
    if (!marks || marks.length === 0) return;

    const safeIndex = Math.min(currentMatch, marks.length - 1);

    marks.forEach((m, i) => {
      const el = m as HTMLElement;
      if (i === safeIndex) {
        el.style.backgroundColor = '#f97316';
        el.style.color = '#ffffff';
        el.style.fontWeight = 'bold';
        el.style.borderRadius = '4px';
        el.style.padding = '0 2px';
      } else {
        el.style.backgroundColor = '';
        el.style.color = '';
        el.style.fontWeight = '';
        el.style.padding = '';
      }
    });

    marks[safeIndex]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, [currentMatch, traceQuery, displayHtml]);

  // ===== useEffect 7: پردازش HTML (جایگزین useMemo قدیمی) =====
  useEffect(() => {
    if (!rawHtml || !manifest) {
      setDisplayHtml(rawHtml);
      setTraceCountState(0);
      setCitationCount(0);
      return;
    }
    const result = processHtml(rawHtml, manifest, manualCitations, traceQuery, locale);
    setDisplayHtml(result.html);
    setTraceCountState(result.traceCount);
    setCitationCount(result.citationCount);
  }, [rawHtml, manifest, manualCitations, traceQuery, locale]);

  // ===== useEffect 8: hover روی citation chips =====
  useEffect(() => {
    const container = contentRef.current;
    if (!container) return;

    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const chip = target.closest('.citation-chip') as HTMLElement | null;
      if (!chip) return;

      const rect = chip.getBoundingClientRect();
      if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);

      setActiveCitation({
        id: chip.dataset.citationId || '',
        kind: (chip.dataset.citationKind as 'auto' | 'manual') || 'auto',
        number: chip.dataset.citationNumber || '',
        label: chip.dataset.citationLabel || '',
        folderLabel: chip.dataset.citationFolder || '',
        url: chip.dataset.citationUrl || '',
        fileName: chip.dataset.citationFilename || '',
        x: Math.min(rect.left, window.innerWidth - 360),
        y: rect.bottom + 8,
      });
    };

    const handleMouseOut = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const chip = target.closest('.citation-chip');
      if (!chip) return;
      if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);
      hideTimeoutRef.current = setTimeout(() => setActiveCitation(null), 250);
    };

    container.addEventListener('mouseover', handleMouseOver);
    container.addEventListener('mouseout', handleMouseOut);

    return () => {
      container.removeEventListener('mouseover', handleMouseOver);
      container.removeEventListener('mouseout', handleMouseOut);
    };
  }, [displayHtml]);

  // ===== Text Selection Handler =====
  const handleTextSelect = () => {
    setTimeout(() => {
      const sel = window.getSelection();
      const text = sel?.toString().trim();
      if (text && text.length > 3 && text.length < 2000) {
        const range = sel!.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        setContextMenu({
          x: Math.min(Math.max(rect.left + rect.width / 2, 100), window.innerWidth - 100),
          y: rect.top - 8,
          text,
        });
      } else {
        setContextMenu(null);
      }
    }, 10);
  };

  // ===== Chat Handler =====
  const handleChatSend = async () => {
    if (!chatInput.trim() || chatLoading) return;
    if (!getApiKey()) {
      setChatMessages((prev) => [
        ...prev,
        { role: 'user', text: chatInput },
        { role: 'ai', text: t.chatNeedKey },
      ]);
      setChatInput('');
      return;
    }
    const userMsg = chatInput.trim();
    setChatInput('');
    setChatError('');
    const newMessages: ChatMsg[] = [...chatMessages, { role: 'user', text: userMsg }];
    setChatMessages(newMessages);
    setChatLoading(true);

    try {
      const plainText = rawHtml
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .slice(0, 12000);
      const systemPrompt = `شما یک دستیار پژوهشی متخصص فقه و حقوق هستید. بر اساس متن زیر به سوالات پاسخ دهید. اگر پاسخ در متن نیست، صادقانه بگویید.\n\n=== متن سند ===\n${plainText}\n=== پایان متن ===`;

      const apiMessages = [
        { role: 'system' as const, content: systemPrompt },
        ...newMessages.map((m) => ({
          role: m.role === 'user' ? ('user' as const) : ('assistant' as const),
          content: m.text,
        })),
      ];

      let fullText = '';
      let firstChunk = true;

      await chatWithDeepSeek(apiMessages, (chunk) => {
        fullText = chunk;
        setChatMessages((prev) => {
          if (firstChunk) {
            firstChunk = false;
            return [...prev, { role: 'ai', text: chunk }];
          }
          return [...prev.slice(0, -1), { role: 'ai', text: chunk }];
        });
      });

      if (!fullText) {
        const response = await chatWithDeepSeek(apiMessages);
        setChatMessages((prev) => [...prev, { role: 'ai', text: response }]);
      }
    } catch (e: any) {
      setChatError(e.message);
      setChatMessages((prev) => [...prev, { role: 'ai', text: `⚠ ${e.message}` }]);
    } finally {
      setChatLoading(false);
    }
  };

  // ===== Screenshot =====
  const handleScreenshot = async () => {
    if (!contentRef.current) return;
    try {
      const html2canvas = (await import('html2canvas')).default;
      const canvas = await html2canvas(contentRef.current, {
        backgroundColor: '#ffffff',
        scale: 1.5,
      });
      const link = document.createElement('a');
      link.download = `${file?.number || 'preview'}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      setToast(t.screenshotDone);
      setTimeout(() => setToast(''), 2000);
    } catch (e: any) {
      alert('Screenshot failed: ' + e.message);
    }
  };

  // ===== Context Menu Handlers =====
  const handleContextAddNote = () => {
    if (!contextMenu) return;
    setSelectedText(contextMenu.text);
    setActiveTab('notes');
    setContextMenu(null);
  };

  const handleContextCopyCitation = () => {
    if (!contextMenu || !file) return;
    const citation = `${file.label} (کد: ${file.number})`;
    navigator.clipboard.writeText(citation).catch(() => {});
    setToast(t.citationCopied);
    setTimeout(() => setToast(''), 2000);
    setContextMenu(null);
  };

  const handleContextAddCitation = () => {
    if (!contextMenu) return;
    setPendingCitationText(contextMenu.text);
    setShowCitationPicker(true);
    setContextMenu(null);
  };

  // ===== Citation Picker Handler =====
  const handleCitationPick = async (files: PickedFile[]) => {
    if (files.length === 0 || !file) {
      setShowCitationPicker(false);
      return;
    }
    const target = files[0];
    setShowCitationPicker(false);

    await addCitation({
      type: 'manual',
      sourceFileId: file.number,
      sourceFilePath: path,
      sourceText: pendingCitationText,
      targetFileNumber: target.number,
      targetFilePath: target.path,
      targetLabel: target.label,
      targetFileName: target.fileName,
      targetUrl: target.url,
    });

    const updated = await getCitationsForFile(file.number);
    setManualCitations(updated);
    setPendingCitationText('');
    setToast(t.citationAdded);
    setTimeout(() => setToast(''), 2000);
  };

  // ===== Compare Handlers =====
  const openComparePicker = () => setShowComparePicker(true);

  const handleComparePick = async (files: PickedFile[]) => {
    if (files.length === 0 || !file) {
      setShowComparePicker(false);
      return;
    }
    const loadedManifest = await loadManifest();
    const folder = loadedManifest[path];
    const leftFile: PickedFile = {
      path,
      folderLabel: folder?.label || file.label,
      number: file.number,
      label: file.label,
      fileName: file.fileName,
      sizeBytes: file.sizeBytes,
      url: file.url,
    };
    setComparePair({ left: leftFile, right: files[0] });
    setShowComparePicker(false);
  };

  // ===== Render =====
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-2 backdrop-blur-sm sm:p-4 print:static print:bg-white print:p-0 print:backdrop-blur-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex h-full max-h-[96vh] w-full max-w-[1600px] flex-col overflow-hidden rounded-xl bg-white shadow-2xl dark:bg-slate-900 print:max-h-none print:max-w-none print:rounded-none print:shadow-none">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-950 print:hidden">
          <button
            onClick={onClose}
            className="flex items-center gap-1 rounded-md bg-slate-200 px-2.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <X size={14} /> {t.close}
          </button>
          <div className="flex min-w-0 flex-1 flex-col px-2">
            {file && (
              <>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-blue-100 px-2 py-0.5 font-mono text-xs font-medium text-blue-700 dark:bg-blue-900 dark:text-blue-300">
                    {file.number}
                  </span>
                  <span className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {file.label}
                  </span>
                  {citationCount > 0 && (
                    <span className="rounded bg-purple-100 px-1.5 py-0.5 text-[10px] font-medium text-purple-700 dark:bg-purple-900 dark:text-purple-300">
                      🔗 {citationCount} {t.citations}
                    </span>
                  )}
                </div>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                  {formatBytes(file.sizeBytes)} · {file.type.toUpperCase()}
                </p>
              </>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => window.print()}
              title={t.print}
              className="rounded-md border border-slate-300 bg-white p-2 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Printer size={14} />
            </button>
            <button
              onClick={handleScreenshot}
              title={t.screenshot}
              className="rounded-md border border-slate-300 bg-white p-2 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Camera size={14} />
            </button>
            {file && (
              <a
                href={file.url}
                download
                title={t.download}
                className="rounded-md bg-blue-600 p-2 text-white hover:bg-blue-700"
              >
                <Download size={14} />
              </a>
            )}
            {file && (
              <button
                onClick={openComparePicker}
                title={t.compareTooltip}
                className="rounded-md border border-slate-300 bg-white p-2 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <GitCompare size={14} />
              </button>
            )}
            {file && (
              <ShareMenu
                context={{
                  locale,
                  path,
                  fileNumber: file.number,
                  fileLabel: file.label,
                  fileName: file.fileName,
                  highlight: traceQuery || undefined,
                }}
              />
            )}
          </div>
        </div>

        {toast && (
          <div className="absolute left-1/2 top-16 z-10 -translate-x-1/2 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white shadow-lg print:hidden">
            {toast}
          </div>
        )}

        <div className="flex flex-1 overflow-hidden">
          {/* Document */}
          <div className="flex-1 overflow-y-auto bg-white dark:bg-slate-900">
            {stage === 'loading' && (
              <div className="flex h-full items-center justify-center p-8 text-slate-500">
                {t.loading}
              </div>
            )}
            {stage === 'converting' && (
              <div className="flex h-full flex-col items-center justify-center gap-3 p-8">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
                <p className="text-sm text-slate-600 dark:text-slate-400">{t.converting}</p>
              </div>
            )}
            {stage === 'error' && (
              <div className="m-6 rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-800 dark:bg-red-950">
                <p className="font-semibold text-red-700 dark:text-red-300">{error}</p>
              </div>
            )}
            {stage === 'ready' && (
              <div
                ref={contentRef}
                onMouseUp={handleTextSelect}
                onTouchEnd={handleTextSelect}
                className="prose prose-slate mx-auto max-w-3xl p-6 selection:bg-yellow-200 dark:prose-invert dark:selection:bg-yellow-700/50 sm:p-10"
                dir={locale === 'en' ? 'ltr' : 'rtl'}
                dangerouslySetInnerHTML={{ __html: displayHtml }}
              />
            )}
          </div>

          {/* Tabs panel */}
          <div className="flex w-[400px] shrink-0 flex-col border-e border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950 print:hidden">
            <div className="flex border-b border-slate-200 dark:border-slate-800">
              {(['chat', 'notes', 'map', 'trace', 'compare'] as Tab[]).map((tab) => {
                const Icon = TAB_ICONS[tab];
                const active = activeTab === tab;
                return (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`flex flex-1 flex-col items-center gap-1 px-1 py-2 text-[10px] font-medium transition ${
                      active
                        ? 'border-b-2 border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300'
                        : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900'
                    }`}
                  >
                    <Icon size={14} />
                    <span>{t.tabs[tab]}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex-1 overflow-y-auto p-3">
              {/* CHAT */}
              {activeTab === 'chat' && (
                <div className="flex h-full flex-col">
                  <div className="flex-1 space-y-2 overflow-y-auto">
                    {chatMessages.length === 0 && (
                      <div className="rounded-lg border border-dashed border-slate-300 bg-white p-3 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
                        {getApiKey() ? t.chatPlaceholder : t.chatNeedKey}
                      </div>
                    )}
                    {chatMessages.map((msg, i) => (
                      <div
                        key={i}
                        className={`rounded-lg p-2.5 text-xs ${
                          msg.role === 'user'
                            ? 'bg-blue-600 text-white'
                            : 'bg-white text-slate-700 dark:bg-slate-900 dark:text-slate-300'
                        }`}
                        dir="rtl"
                      >
                        {msg.text}
                      </div>
                    ))}
                    {chatLoading && (
                      <div className="text-center text-xs text-slate-400">
                        {t.chatThinking}
                      </div>
                    )}
                  </div>
                  {chatError && (
                    <div className="mt-1 rounded bg-red-50 px-2 py-1 text-[10px] text-red-700 dark:bg-red-950 dark:text-red-300">
                      {chatError}
                    </div>
                  )}
                  <div className="mt-2 flex gap-1.5">
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleChatSend()}
                      placeholder={t.chatPlaceholder}
                      disabled={chatLoading}
                      className="flex-1 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs focus:border-blue-500 focus:outline-none disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                    <button
                      onClick={handleChatSend}
                      disabled={chatLoading || !chatInput.trim()}
                      className="rounded-md bg-blue-600 px-2 py-1.5 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      ↑
                    </button>
                  </div>
                </div>
              )}

              {/* NOTES */}
              {activeTab === 'notes' && file && (
                <NotesPanel
                  fileId={file.number}
                  folderPath={path}
                  selectedText={selectedText}
                  locale={locale}
                />
              )}

              {/* MAP */}
              {activeTab === 'map' && (
  <MindMapDynamic
    rawHtml={rawHtml}
    locale={locale}
    onNodeClick={setTraceQuery}
    fileId={file?.number || ''}
  />
)}

              {/* TRACE */}
              {activeTab === 'trace' && (
                <div className="flex h-full flex-col">
                  <div className="relative">
                    <Search
                      size={12}
                      className="absolute start-2 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="text"
                      value={traceQuery}
                      onChange={(e) => setTraceQuery(e.target.value)}
                      placeholder={t.tracePlaceholder}
                      className="w-full rounded-md border border-slate-300 bg-white py-1.5 pe-2 ps-7 text-xs focus:border-purple-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>

                  {traceQuery && (
                    <>
                      {traceCountState > 0 ? (
                        <>
                          <div className="mt-2 flex items-center justify-between rounded-md border border-purple-300 bg-purple-50 px-2 py-1.5 dark:border-purple-800 dark:bg-purple-950/50">
                            <span className="text-xs font-medium text-purple-700 dark:text-purple-300">
                              {traceCountState} {t.traceResults}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => setCurrentMatch((m) => Math.max(0, m - 1))}
                                disabled={currentMatch === 0}
                                className="rounded p-1 text-purple-700 transition hover:bg-purple-100 disabled:cursor-not-allowed disabled:opacity-30 dark:text-purple-300 dark:hover:bg-purple-900"
                                title={t.tracePrev}
                              >
                                <ChevronUp size={14} />
                              </button>
                              <span className="min-w-[42px] text-center text-xs font-bold text-purple-700 dark:text-purple-300">
                                {Math.min(currentMatch, traceCountState - 1) + 1} / {traceCountState}
                              </span>
                              <button
                                onClick={() =>
                                  setCurrentMatch((m) => Math.min(traceCountState - 1, m + 1))
                                }
                                disabled={currentMatch >= traceCountState - 1}
                                className="rounded p-1 text-purple-700 transition hover:bg-purple-100 disabled:cursor-not-allowed disabled:opacity-30 dark:text-purple-300 dark:hover:bg-purple-900"
                                title={t.traceNext}
                              >
                                <ChevronDown size={14} />
                              </button>
                            </div>
                          </div>
                          <div className="mt-3 rounded-md bg-slate-100 px-2.5 py-2 text-center text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                            ✨ {t.traceHint}
                          </div>
                        </>
                      ) : (
                        <div className="mt-2 rounded-md bg-slate-100 px-2.5 py-1.5 text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                          {t.traceNoResults}
                        </div>
                      )}
                    </>
                  )}

                  {!traceQuery && (
                    <div className="mt-4 flex flex-1 items-center justify-center text-xs text-slate-400">
                      {t.traceEmpty}
                    </div>
                  )}
                </div>
              )}

              {/* COMPARE */}
              {activeTab === 'compare' && (
                <div className="flex h-full flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center dark:border-slate-700 dark:bg-slate-900">
                  <GitCompare size={32} className="text-pink-500" />
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {t.comparePlaceholder}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.compareNeedPick}
                  </p>
                  <button
                    onClick={openComparePicker}
                    disabled={!file}
                    className="mt-2 flex items-center gap-1.5 rounded-lg bg-pink-600 px-4 py-2 text-sm font-medium text-white hover:bg-pink-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <GitCompare size={14} /> {t.compareButton}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Context Menu */}
        {contextMenu && (
          <div
            className="fixed z-[60] flex gap-1 rounded-lg bg-slate-900 p-1 shadow-2xl dark:bg-slate-800"
            style={{
              left: contextMenu.x,
              top: contextMenu.y,
              transform: 'translate(-50%, -100%)',
            }}
          >
            <button
              onClick={handleContextAddNote}
              className="flex items-center gap-1 rounded px-2 py-1.5 text-xs text-white hover:bg-slate-700"
            >
              <StickyNote size={12} /> {t.addNote}
            </button>
            <button
              onClick={handleContextAddCitation}
              className="flex items-center gap-1 rounded px-2 py-1.5 text-xs text-white hover:bg-slate-700"
            >
              <Quote size={12} /> {t.addCitation}
            </button>
            <button
              onClick={handleContextCopyCitation}
              className="flex items-center gap-1 rounded px-2 py-1.5 text-xs text-white hover:bg-slate-700"
            >
              <Quote size={12} /> {t.copyCitation}
            </button>
          </div>
        )}

        {/* Citation Popover */}
        {activeCitation && (
          <CitationPopover
            citation={activeCitation}
            onClose={() => setActiveCitation(null)}
            onHoverChange={(hovering) => {
              if (hovering) {
                if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);
              } else {
                if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);
                hideTimeoutRef.current = setTimeout(() => setActiveCitation(null), 250);
              }
            }}
            locale={locale}
          />
        )}

        {/* Citation Picker */}
        {showCitationPicker && (
          <FilePickerModal
            locale={locale}
            initialSelected={[]}
            onApply={handleCitationPick}
            onClose={() => setShowCitationPicker(false)}
            singleSelect
          />
        )}

        {/* Compare Picker */}
        {showComparePicker && (
          <FilePickerModal
            locale={locale}
            initialSelected={[]}
            onApply={handleComparePick}
            onClose={() => setShowComparePicker(false)}
            singleSelect
          />
        )}

        {/* SplitView */}
        {comparePair && (
          <SplitView
            locale={locale}
            initialLeft={comparePair.left}
            initialRight={comparePair.right}
            onClose={() => setComparePair(null)}
          />
        )}
      </div>
    </div>
  );
}

// ===== Dynamic import برای MindMap (چون ReactFlow نیاز به client دارد) =====
import dynamic from 'next/dynamic';
const MindMapDynamic = dynamic(() => import('./MindMap'), { ssr: false });