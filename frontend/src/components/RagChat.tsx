'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Send, Plus, Trash2, MessageSquare, Loader2, Database, AlertCircle,
  FileText, ExternalLink, Sparkles, BookOpen, Scale, User, GitCompare,
  ListChecks, Tag, Zap, Key, Settings,
} from 'lucide-react';
import { askRag } from '@/lib/rag-with-cache';
import { getRagStats, type RagMode } from '@/lib/rag-engine';
import { askLocalRag, type LocalSentence } from '@/lib/local-rag';
import {
  listConversations, createConversation, saveConversation,
  deleteConversation, newMessage,
  type RagConversation, type RagMessage,
} from '@/lib/rag-history';
import { getApiKey } from '@/lib/deepseek';
import ModePromptModal, { type ModeChoice } from './ModePromptModal';

const RAG_MODE_KEY = 'rag_mode';
const RAG_PREF_KEY = 'rag_mode_preference';

const TYPE_ICONS: Record<string, any> = {
  تعریف: BookOpen, ادله: Scale, 'نظر نویسنده': User,
  مقایسه: GitCompare, شرایط: ListChecks, عمومی: Tag,
};

const UI = {
  fa: {
    title: 'چت با منابع',
    subtitle: 'دستیار فقط بر اساس منابع داشبورد پاسخ می‌دهد',
    newChat: 'گفتگوی جدید',
    conversations: 'گفتگوها',
    empty: 'هنوز گفتگویی نداری',
    emptyHint: 'روی «گفتگوی جدید» کلیک کن یا سؤالت را بپرس',
    placeholder: 'سؤالت را از منابع بپرس...',
    thinking: 'در حال جستجو در منابع…',
    sources: 'منابع استفاده‌شده',
    you: 'شما',
    ai: 'دستیار',
    needKey: 'برای فعال‌سازی حالت AI، کلید DeepSeek را در تنظیمات وارد کنید',
    needKeyBtn: 'رفتن به تنظیمات',
    noChunks: 'هنوز هیچ فایلی برای RAG پردازش نشده',
    noChunksHint: 'اسکریپت scripts/build_chunks.py باید اجرا شود',
    stats: (f: number, c: number) => `${f} فایل · ${c} بخش ایندکس‌شده`,
    modes: { quick: 'سریع', balanced: 'متعادل', full: 'کامل' },
    deleteConfirm: 'این گفتگو حذف شود؟',
    detectedType: 'نوع سؤال:',
    retrievalLoop: (n: number) => (n > 1 ? `${n} دور بازیابی` : '۱ دور بازیابی'),
    // Local mode
    aiMode: 'حالت AI',
    localMode: 'حالت لوکال',
    localResponseHeader: (n: number, dur: number) =>
      `📚 ${n} جمله مرتبط از منابع (حالت لوکال · ${(dur / 1000).toFixed(2)} ثانیه)`,
    localNoResults: 'در منابع موجود پاسخ پیدا نشد.',
    localModeActive: 'حالت لوکال فعال است — بدون استفاده از AI',
    localToggleTip: 'تغییر حالت بین AI و لوکال',
    switchToAi: 'تغییر به AI',
    switchToLocal: 'تغییر به لوکال',
    localModeDescription: 'فقط متن اصلی از منابع (بدون تولید AI)',
  },
  en: {
    title: 'Chat with Sources',
    subtitle: 'Assistant answers only from dashboard resources',
    newChat: 'New chat',
    conversations: 'Conversations',
    empty: 'No conversations yet',
    emptyHint: 'Click "New chat" or ask',
    placeholder: 'Ask from sources...',
    thinking: 'Searching sources…',
    sources: 'Sources used',
    you: 'You',
    ai: 'Assistant',
    needKey: 'Set DeepSeek API key in Settings to enable AI mode',
    needKeyBtn: 'Go to Settings',
    noChunks: 'No files processed for RAG yet',
    noChunksHint: 'Run scripts/build_chunks.py first',
    stats: (f: number, c: number) => `${f} files · ${c} chunks indexed`,
    modes: { quick: 'Quick', balanced: 'Balanced', full: 'Full' },
    deleteConfirm: 'Delete this conversation?',
    detectedType: 'Question type:',
    retrievalLoop: (n: number) => (n > 1 ? `${n} loops` : '1 loop'),
    aiMode: 'AI mode',
    localMode: 'Local mode',
    localResponseHeader: (n: number, dur: number) =>
      `📚 ${n} relevant sentences from sources (Local mode · ${(dur / 1000).toFixed(2)}s)`,
    localNoResults: 'No answer found in sources.',
    localModeActive: 'Local mode active — no AI used',
    localToggleTip: 'Switch between AI and Local mode',
    switchToAi: 'Switch to AI',
    switchToLocal: 'Switch to Local',
    localModeDescription: 'Only original text from sources (no AI generation)',
  },
  ar: {
    title: 'المحادثة مع المصادر',
    subtitle: 'المساعد يجيب فقط من مصادر اللوحة',
    newChat: 'محادثة جديدة',
    conversations: 'المحادثات',
    empty: 'لا توجد محادثات',
    emptyHint: 'انقر «محادثة جديدة» أو اسأل',
    placeholder: 'اسأل من المصادر...',
    thinking: 'يبحث في المصادر…',
    sources: 'المصادر المستخدمة',
    you: 'أنت',
    ai: 'المساعد',
    needKey: 'أدخل مفتاح DeepSeek في الإعدادات لتفعيل وضع AI',
    needKeyBtn: 'الإعدادات',
    noChunks: 'لا توجد ملفات معالجة للـ RAG',
    noChunksHint: 'قم بتشغيل scripts/build_chunks.py',
    stats: (f: number, c: number) => `${f} ملف · ${c} جزء مفهرس`,
    modes: { quick: 'سريع', balanced: 'متوازن', full: 'كامل' },
    deleteConfirm: 'حذف هذه المحادثة؟',
    detectedType: 'نوع السؤال:',
    retrievalLoop: (n: number) => (n > 1 ? `${n} دورات استرجاع` : 'دورة واحدة'),
    aiMode: 'وضع AI',
    localMode: 'الوضع المحلي',
    localResponseHeader: (n: number, dur: number) =>
      `📚 ${n} جملة مرتبطة من المصادر (الوضع المحلي · ${(dur / 1000).toFixed(2)} ث)`,
    localNoResults: 'لم يتم العثور على إجابة في المصادر.',
    localModeActive: 'الوضع المحلي نشط — بدون AI',
    localToggleTip: 'التبديل بين AI والمحلي',
    switchToAi: 'تبديل إلى AI',
    switchToLocal: 'تبديل إلى المحلي',
    localModeDescription: 'النص الأصلي فقط من المصادر (بدون توليد AI)',
  },
};

export default function RagChat({ locale }: { locale: string }) {
  const t = UI[locale as keyof typeof UI] || UI.fa;

  const [conversations, setConversations] = useState<RagConversation[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [messages, setMessages] = useState<RagMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [streaming, setStreaming] = useState('');
  const [streamingAnalysis, setStreamingAnalysis] = useState<{
    typeLabel: string;
    retrievalLoop: number;
  } | null>(null);
  const [error, setError] = useState('');
  const [stats, setStats] = useState<{
    totalFiles: number; totalChunks: number; ready: boolean;
  } | null>(null);
  const [mode, setMode] = useState<RagMode>('balanced');
  const [hasKey, setHasKey] = useState(false);

  // ===== حالت لوکال =====
  const [localMode, setLocalMode] = useState(false);
  const [showModePrompt, setShowModePrompt] = useState(false);
  const [pendingQuery, setPendingQuery] = useState('');

  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setHasKey(!!getApiKey());
    const saved = localStorage.getItem(RAG_MODE_KEY) as RagMode;
    if (saved === 'quick' || saved === 'balanced' || saved === 'full') setMode(saved);
    const pref = localStorage.getItem(RAG_PREF_KEY);
    if (pref === 'local') setLocalMode(true);
    listConversations().then(setConversations);
    getRagStats().then(setStats);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streaming]);

  const changeMode = (m: RagMode) => {
    setMode(m);
    try { localStorage.setItem(RAG_MODE_KEY, m); } catch {}
  };

  const switchToLocal = () => {
    setLocalMode(true);
    try { localStorage.setItem(RAG_PREF_KEY, 'local'); } catch {}
    setError('');
  };

  const switchToAi = () => {
    if (!getApiKey()) {
      window.location.href = `/${locale}/settings/`;
      return;
    }
    setLocalMode(false);
    try { localStorage.setItem(RAG_PREF_KEY, 'ai'); } catch {}
    setError('');
  };

  const handleNewChat = async () => {
    setCurrentId(null);
    setMessages([]);
    setError('');
    setInput('');
  };

  const loadConversation = async (id: string) => {
    setCurrentId(id);
    const conv = conversations.find((c) => c.id === id);
    if (conv) setMessages(conv.messages);
    setError('');
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t.deleteConfirm)) return;
    await deleteConversation(id);
    setConversations(await listConversations());
    if (currentId === id) { setCurrentId(null); setMessages([]); }
  };

  // ===== ذخیره گفتگو در IndexedDB =====
  const persistConversation = async (firstQuery: string, allMessages: RagMessage[]) => {
    let convId = currentId;
    let conv: RagConversation | null = null;
    if (!convId) {
      conv = await createConversation(firstQuery);
      convId = conv.id;
      conv.messages = allMessages;
    } else {
      conv = conversations.find((c) => c.id === convId) || null;
      if (conv) conv.messages = allMessages;
    }
    if (conv) {
      await saveConversation(conv);
      setCurrentId(convId);
      setConversations(await listConversations());
    }
  };

  // ===== منطق ارسال — لوکال یا AI =====
  const sendQuery = async (q: string) => {
    if (!q || loading) return;

    setInput('');
    setError('');

    const userMsg = newMessage('user', q);
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setLoading(true);
    setStreaming('');
    setStreamingAnalysis(null);

    try {
      // ===== حالت لوکال =====
      if (localMode || !getApiKey()) {
        const result = await askLocalRag(q, mode);

        if (result.sentences.length === 0) {
          const aiMsg = newMessage('assistant', t.localNoResults, []);
          const finalMessages = [...newMessages, aiMsg];
          setMessages(finalMessages);
          await persistConversation(q, finalMessages);
          return;
        }

        // فرمت‌بندی پاسخ لوکال — جملات رتبه‌بندی‌شده
        const lines: string[] = [t.localResponseHeader(result.sentences.length, result.durationMs)];
        result.sentences.slice(0, 10).forEach((s: LocalSentence, i: number) => {
          lines.push('');
          lines.push(`${i + 1}. «${s.text}»`);
          lines.push(`   — [${s.fileNumber}] ${s.fileLabel}`);
        });
        const summary = lines.join('\n');

        // منابع یکتا
        const seen = new Set<string>();
        const sources = result.sentences
          .filter((s) => {
            if (seen.has(s.fileNumber)) return false;
            seen.add(s.fileNumber);
            return true;
          })
          .map((s) => ({
            fileNumber: s.fileNumber,
            fileLabel: s.fileLabel,
            filePath: s.filePath,
            chunksUsed: result.sentences.filter((x) => x.fileNumber === s.fileNumber).length,
          }));

        const aiMsg = newMessage('assistant', summary, sources);
        const finalMessages = [...newMessages, aiMsg];
        setMessages(finalMessages);
        await persistConversation(q, finalMessages);
        return;
      }

      // ===== حالت AI (DeepSeek) =====
      const history = messages.map((m) => ({
        role: m.role === 'user' ? ('user' as const) : ('assistant' as const),
        content: m.content,
      }));

      const answer = await askRag(q, mode, history, (chunk) => { setStreaming(chunk); });

      setStreamingAnalysis({
        typeLabel: answer.analysis.typeLabel,
        retrievalLoop: answer.retrievalLoop,
      });

      const aiMsg = newMessage(
        'assistant',
        answer.text,
        answer.sources.map((s) => ({
          fileNumber: s.fileNumber,
          fileLabel: s.fileLabel,
          filePath: s.filePath,
          chunksUsed: s.chunksUsed,
        }))
      );
      const finalMessages = [...newMessages, aiMsg];
      setMessages(finalMessages);
      setStreaming('');
      await persistConversation(q, finalMessages);
    } catch (e: any) {
      setError(e.message || 'خطای ناشناخته');
      setStreaming('');
      setStreamingAnalysis(null);
    } finally {
      setLoading(false);
    }
  };

  // ===== handleSend اصلی =====
  const handleSend = async () => {
    const q = input.trim();
    if (!q || loading) return;

    // اگر کلید نیست و حالت لوکال هم نیست → نمایش Modal
    if (!getApiKey() && !localMode) {
      setPendingQuery(q);
      setShowModePrompt(true);
      return;
    }

    await sendQuery(q);
  };

  // ===== پردازش انتخاب کاربر در Modal =====
  const handleModalChoice = async (choice: ModeChoice, remember: boolean) => {
    if (remember) {
      try { localStorage.setItem(RAG_PREF_KEY, choice); } catch {}
    }
    if (choice === 'local') {
      setLocalMode(true);
      setShowModePrompt(false);
      const q = pendingQuery;
      setPendingQuery('');
      if (q) await sendQuery(q);
    }
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // ===== حالت بدون chunks =====
  if (stats && !stats.ready) {
    return (
      <div className="mx-auto max-w-3xl p-6">
        <div className="flex flex-col items-center justify-center gap-4 rounded-xl border-2 border-dashed border-red-300 bg-red-50 p-12 text-center dark:border-red-800 dark:bg-red-950/40">
          <Database size={40} className="text-red-500" />
          <p className="text-base font-bold text-red-800 dark:text-red-200">{t.noChunks}</p>
          <p className="text-sm text-red-700 dark:text-red-300">{t.noChunksHint}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t.title}</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t.subtitle}</p>
          {stats && (
            <p className="mt-1 text-xs text-blue-600 dark:text-blue-400">
              <Database size={10} className="inline me-1" />
              {t.stats(stats.totalFiles, stats.totalChunks)}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* حالت AI / لوکال */}
          {hasKey ? (
            <div className="flex items-center gap-0.5 rounded-lg border border-slate-300 bg-white p-0.5 text-[11px] dark:border-slate-700 dark:bg-slate-800">
              <button
                onClick={switchToAi}
                className={`flex items-center gap-1 rounded px-2 py-1 font-medium transition ${
                  !localMode ? 'bg-purple-600 text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
                title={t.aiMode}
              >
                <Sparkles size={10} /> AI
              </button>
              <button
                onClick={switchToLocal}
                className={`flex items-center gap-1 rounded px-2 py-1 font-medium transition ${
                  localMode ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
                title={t.localMode}
              >
                <Zap size={10} /> {t.localMode}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-medium text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
              <Zap size={12} /> {t.localModeActive}
            </div>
          )}

          {/* حالت RAG */}
          <div className="flex items-center gap-1 rounded-lg border border-slate-300 bg-white p-1 dark:border-slate-700 dark:bg-slate-800">
            {(['quick', 'balanced', 'full'] as RagMode[]).map((m) => (
              <button
                key={m}
                onClick={() => changeMode(m)}
                className={`rounded px-2.5 py-1 text-[11px] font-medium transition ${
                  mode === m
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {t.modes[m]}
              </button>
            ))}
          </div>

          <button
            onClick={handleNewChat}
            className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            <Plus size={14} /> {t.newChat}
          </button>
        </div>
      </div>

      <div className="flex gap-3">
        {/* Sidebar */}
        <aside className="hidden w-56 shrink-0 flex-col rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900 lg:flex">
          <h2 className="mb-2 text-xs font-bold text-slate-700 dark:text-slate-300">
            <MessageSquare size={12} className="inline me-1" />
            {t.conversations}
          </h2>
          <div className="flex-1 space-y-1 overflow-y-auto">
            {conversations.length === 0 && (
              <p className="px-2 py-3 text-center text-[11px] text-slate-400">{t.empty}</p>
            )}
            {conversations.map((c) => (
              <div
                key={c.id}
                className={`group flex items-center gap-1 rounded-md px-2 py-1.5 text-xs transition ${
                  currentId === c.id
                    ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200'
                    : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <button
                  onClick={() => loadConversation(c.id)}
                  className="flex-1 truncate text-start"
                  title={c.title}
                >
                  {c.title}
                </button>
                <button
                  onClick={() => handleDelete(c.id)}
                  className="rounded p-0.5 text-red-500 opacity-0 transition hover:bg-red-100 group-hover:opacity-100 dark:hover:bg-red-950"
                >
                  <Trash2 size={10} />
                </button>
              </div>
            ))}
          </div>
        </aside>

        {/* Main chat */}
        <div className="flex h-[calc(100vh-220px)] min-h-[500px] flex-1 flex-col rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {/* پیام بدون کلید و بدون حالت لوکال */}
            {!hasKey && !localMode && (
              <div className="flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                <Sparkles size={14} className="shrink-0" />
                <span className="flex-1">{t.needKey}</span>
                <button
                  onClick={switchToLocal}
                  className="shrink-0 rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-emerald-700"
                >
                  <Zap size={10} className="inline me-1" /> {t.switchToLocal}
                </button>
                <a
                  href={`/${locale}/settings/`}
                  className="shrink-0 rounded bg-amber-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-amber-700"
                >
                  {t.needKeyBtn} →
                </a>
              </div>
            )}

            {/* نشانگر حالت لوکال */}
            {localMode && (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
                <Zap size={14} className="shrink-0" />
                <span className="flex-1">
                  <strong>{t.localModeActive}</strong> — {t.localModeDescription}
                </span>
                {hasKey && (
                  <button
                    onClick={switchToAi}
                    className="shrink-0 rounded bg-purple-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-purple-700"
                  >
                    <Sparkles size={10} className="inline me-1" /> {t.switchToAi}
                  </button>
                )}
              </div>
            )}

            {messages.length === 0 && !streaming && (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                <Sparkles size={40} className="text-blue-500" />
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">{t.empty}</p>
                <p className="max-w-sm text-xs text-slate-500 dark:text-slate-400">{t.emptyHint}</p>
              </div>
            )}

            {messages.map((msg) => (
              <div key={msg.id} className="flex gap-2">
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gradient-to-br from-purple-500 to-indigo-600 text-white'
                  }`}
                >
                  {msg.role === 'user' ? 'ش' : 'AI'}
                </div>
                <div className="min-w-0 flex-1">
                  <div
                    className={`rounded-lg p-3 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-blue-50 text-blue-900 dark:bg-blue-950/50 dark:text-blue-100'
                        : 'bg-slate-50 text-slate-800 dark:bg-slate-800 dark:text-slate-100'
                    }`}
                    style={{ whiteSpace: 'pre-wrap' }}
                    dir={locale === 'en' ? 'ltr' : 'rtl'}
                  >
                    {msg.content}
                  </div>
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="mt-2">
                      <p className="mb-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                        {t.sources}:
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {msg.sources.map((s, i) => (
                          <a
                            key={i}
                            href={`/${locale}/${s.filePath}/?file=${encodeURIComponent(s.fileNumber)}`}
                            className="group flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-1 text-[10px] font-medium text-blue-700 transition hover:border-blue-400 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300 dark:hover:bg-blue-950"
                            title={s.fileLabel}
                          >
                            <FileText size={10} />
                            <span className="font-mono">{s.fileNumber}</span>
                            <span className="max-w-[100px] truncate">{s.fileLabel}</span>
                            <span className="rounded bg-blue-200 px-1 text-[9px] dark:bg-blue-800">
                              {s.chunksUsed}
                            </span>
                            <ExternalLink size={8} className="opacity-60" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && streaming && (
              <div className="flex gap-2">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 text-[10px] font-bold text-white">
                  AI
                </div>
                <div className="min-w-0 flex-1">
                  {streamingAnalysis && (
                    <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-medium text-purple-700 dark:bg-purple-950/50 dark:text-purple-300">
                      {(() => {
                        const Icon = TYPE_ICONS[streamingAnalysis.typeLabel] || Tag;
                        return <Icon size={10} />;
                      })()}
                      {t.detectedType} {streamingAnalysis.typeLabel}
                      {streamingAnalysis.retrievalLoop > 1 && (
                        <span className="text-purple-500">· {t.retrievalLoop(streamingAnalysis.retrievalLoop)}</span>
                      )}
                    </div>
                  )}
                  <div
                    className="rounded-lg bg-slate-50 p-3 text-sm leading-relaxed text-slate-800 dark:bg-slate-800 dark:text-slate-100"
                    style={{ whiteSpace: 'pre-wrap' }}
                    dir={locale === 'en' ? 'ltr' : 'rtl'}
                  >
                    {streaming}
                    <span className="ms-0.5 inline-block h-4 w-0.5 animate-pulse bg-blue-500 align-middle" />
                  </div>
                </div>
              </div>
            )}

            {loading && !streaming && (
              <div className="flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                <Loader2 size={14} className="animate-spin" />
                {t.thinking}
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {error && (
            <div className="mx-4 mb-2 flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300">
              <AlertCircle size={14} />
              {error}
            </div>
          )}

          <div className="border-t border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
            <div className="flex gap-2">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKey}
                placeholder={t.placeholder}
                rows={1}
                disabled={loading}
                className="flex-1 resize-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                style={{ minHeight: 42, maxHeight: 120 }}
              />
              <button
                onClick={handleSend}
                disabled={loading || !input.trim()}
                className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
              </button>
            </div>
            <p className="mt-1.5 text-[10px] text-slate-400 dark:text-slate-500">
              پاسخ‌ها فقط بر اساس {stats?.totalChunks || 0} بخش از {stats?.totalFiles || 0} منبع موجود
            </p>
          </div>
        </div>
      </div>

      {showModePrompt && (
        <ModePromptModal
          locale={locale}
          featureName="چت با منابع"
          onChoose={handleModalChoice}
          onClose={() => setShowModePrompt(false)}
        />
      )}
    </div>
  );
}