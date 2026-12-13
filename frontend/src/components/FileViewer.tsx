'use client';

import { useEffect, useState, useRef, useMemo } from 'react';
import { loadManifest, formatBytes, type ManifestFile } from '@/lib/manifest';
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
    tabs: {
      chat: 'گفتگو',
      notes: 'یادداشت',
      map: 'نقشه',
      trace: 'رهگیری',
      compare: 'مقایسه',
    },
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
    compareNeedPick: 'در فاز بعدی: انتخاب فایل از داشبورد',
    addNote: 'یادداشت',
    copyCitation: 'کپی ارجاع',
    citationCopied: '✓ ارجاع کپی شد',
    screenshotDone: '✓ دانلود شد',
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
    tabs: {
      chat: 'Chat',
      notes: 'Notes',
      map: 'Mind Map',
      trace: 'Trace',
      compare: 'Compare',
    },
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
    compareNeedPick: 'Next phase: pick file from dashboard',
    addNote: 'Note',
    copyCitation: 'Copy citation',
    citationCopied: '✓ Citation copied',
    screenshotDone: '✓ Downloaded',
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
    tabs: {
      chat: 'محادثة',
      notes: 'ملاحظات',
      map: 'خريطة',
      trace: 'تتبع',
      compare: 'مقارنة',
    },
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
    comparePlaceholder: 'مقارنة',
    compareNeedPick: 'المرحلة القادمة',
    addNote: 'ملاحظة',
    copyCitation: 'نسخ الاستشهاد',
    citationCopied: '✓ تم النسخ',
    screenshotDone: '✓ تم التنزيل',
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
  const contentRef = useRef<HTMLDivElement>(null);
  const t = labels[locale as keyof typeof labels] || labels.fa;

  useEffect(() => {
    let cancelled = false;
    setStage('loading');
    setRawHtml('');
    setError('');
    setChatMessages([]);

    (async () => {
      const manifest = await loadManifest();
      const found = manifest[path]?.files.find(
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

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (contextMenu) setContextMenu(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose, contextMenu]);

  // Reset currentMatch when traceQuery changes
  useEffect(() => {
    setCurrentMatch(0);
  }, [traceQuery]);

  // Scroll to active match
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
  }, [currentMatch, traceQuery]);

  const { displayHtml, traceCount } = useMemo(() => {
    if (!traceQuery.trim() || !rawHtml) return { displayHtml: rawHtml, traceCount: 0 };
    const escaped = traceQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escaped})`, 'gi');
    const count = (rawHtml.match(regex) || []).length;
    return {
      displayHtml: rawHtml.replace(
        regex,
        '<mark class="trace-match bg-yellow-300 dark:bg-yellow-600 px-0.5 rounded">$1</mark>'
      ),
      traceCount: count,
    };
  }, [rawHtml, traceQuery]);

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
                <div className="flex h-full flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center dark:border-slate-700 dark:bg-slate-900">
                  <Map size={32} className="text-purple-500" />
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {t.mapPlaceholder}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{t.mapNeedKey}</p>
                </div>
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
                      {traceCount > 0 ? (
                        <>
                          <div className="mt-2 flex items-center justify-between rounded-md border border-purple-300 bg-purple-50 px-2 py-1.5 dark:border-purple-800 dark:bg-purple-950/50">
                            <span className="text-xs font-medium text-purple-700 dark:text-purple-300">
                              {traceCount} {t.traceResults}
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
                                {Math.min(currentMatch, traceCount - 1) + 1} / {traceCount}
                              </span>
                              <button
                                onClick={() =>
                                  setCurrentMatch((m) => Math.min(traceCount - 1, m + 1))
                                }
                                disabled={currentMatch >= traceCount - 1}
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
              onClick={handleContextCopyCitation}
              className="flex items-center gap-1 rounded px-2 py-1.5 text-xs text-white hover:bg-slate-700"
            >
              <Quote size={12} /> {t.copyCitation}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}