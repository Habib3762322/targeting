'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Send,
  Plus,
  Trash2,
  MessageSquare,
  Loader2,
  Database,
  AlertCircle,
  FileText,
  ExternalLink,
  Sparkles,
  BookOpen,
  Scale,
  User,
  GitCompare,
  ListChecks,
  Tag,
} from 'lucide-react';
import { askRag, getRagStats, type RagMode } from '@/lib/rag-engine';
import {
  listConversations,
  createConversation,
  saveConversation,
  deleteConversation,
  newMessage,
  type RagConversation,
  type RagMessage,
} from '@/lib/rag-history';
import { getApiKey } from '@/lib/deepseek';

const RAG_MODE_KEY = 'rag_mode';

const TYPE_ICONS: Record<string, any> = {
  تعریف: BookOpen,
  ادله: Scale,
  'نظر نویسنده': User,
  مقایسه: GitCompare,
  شرایط: ListChecks,
  عمومی: Tag,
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
    thinking: 'در حال جستجو در منابع و تدوین پاسخ...',
    sources: 'منابع استفاده‌شده',
    you: 'شما',
    ai: 'دستیار',
    needKey: 'برای فعال‌سازی، کلید DeepSeek را در تنظیمات وارد کنید',
    needKeyBtn: 'رفتن به تنظیمات',
    noChunks: 'هنوز هیچ فایلی برای RAG پردازش نشده',
    noChunksHint: 'اسکریپت scripts/build_chunks.py باید اجرا شود',
    stats: (f: number, c: number) => `${f} فایل · ${c} بخش ایندکس‌شده`,
    modes: { quick: 'سریع', balanced: 'متعادل', full: 'کامل' },
    deleteConfirm: 'این گفتگو حذف شود؟',
    detectedType: 'نوع سؤال:',
    retrievalLoop: (n: number) => (n > 1 ? `${n} دور بازیابی` : '۱ دور بازیابی'),
  },
  en: {
    title: 'Chat with Sources',
    subtitle: 'Assistant answers only from dashboard resources',
    newChat: 'New chat',
    conversations: 'Conversations',
    empty: 'No conversations yet',
    emptyHint: 'Click "New chat" or just ask',
    placeholder: 'Ask from sources...',
    thinking: 'Searching sources and drafting answer...',
    sources: 'Sources used',
    you: 'You',
    ai: 'Assistant',
    needKey: 'Set DeepSeek API key in Settings',
    needKeyBtn: 'Go to Settings',
    noChunks: 'No files processed for RAG yet',
    noChunksHint: 'Run scripts/build_chunks.py first',
    stats: (f: number, c: number) => `${f} files · ${c} chunks indexed`,
    modes: { quick: 'Quick', balanced: 'Balanced', full: 'Full' },
    deleteConfirm: 'Delete this conversation?',
    detectedType: 'Question type:',
    retrievalLoop: (n: number) => (n > 1 ? `${n} retrieval loops` : '1 retrieval loop'),
  },
  ar: {
    title: 'المحادثة مع المصادر',
    subtitle: 'المساعد يجيب فقط من مصادر لوحة التحكم',
    newChat: 'محادثة جديدة',
    conversations: 'المحادثات',
    empty: 'لا توجد محادثات',
    emptyHint: 'انقر «محادثة جديدة» أو اسأل',
    placeholder: 'اسأل من المصادر...',
    thinking: 'يبحث في المصادر ويصيغ الإجابة...',
    sources: 'المصادر المستخدمة',
    you: 'أنت',
    ai: 'المساعد',
    needKey: 'أدخل مفتاح DeepSeek في الإعدادات',
    needKeyBtn: 'الإعدادات',
    noChunks: 'لا توجد ملفات معالجة للـ RAG',
    noChunksHint: 'قم بتشغيل scripts/build_chunks.py',
    stats: (f: number, c: number) => `${f} ملف · ${c} جزء مفهرس`,
    modes: { quick: 'سريع', balanced: 'متوازن', full: 'كامل' },
    deleteConfirm: 'حذف هذه المحادثة؟',
    detectedType: 'نوع السؤال:',
    retrievalLoop: (n: number) => (n > 1 ? `${n} دورات استرجاع` : 'دورة واحدة'),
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
    totalFiles: number;
    totalChunks: number;
    ready: boolean;
  } | null>(null);
  const [mode, setMode] = useState<RagMode>('balanced');
  const [hasKey, setHasKey] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setHasKey(!!getApiKey());
    const saved = localStorage.getItem(RAG_MODE_KEY) as RagMode;
    if (saved === 'quick' || saved === 'balanced' || saved === 'full') {
      setMode(saved);
    }
    listConversations().then(setConversations);
    getRagStats().then(setStats);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streaming]);

  const changeMode = (m: RagMode) => {
    setMode(m);
    try {
      localStorage.setItem(RAG_MODE_KEY, m);
    } catch {}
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
    if (currentId === id) {
      setCurrentId(null);
      setMessages([]);
    }
  };

  const handleSend = async () => {
    const q = input.trim();
    if (!q || loading) return;

    if (!getApiKey()) {
      setError(t.needKey);
      return;
    }

    setInput('');
    setError('');

    const userMsg = newMessage('user', q);
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setLoading(true);
    setStreaming('');
    setStreamingAnalysis(null);

    try {
      const history = messages.map((m) => ({
        role: m.role === 'user' ? ('user' as const) : ('assistant' as const),
        content: m.content,
      }));

      const answer = await askRag(q, mode, history, (chunk) => {
        setStreaming(chunk);
      });

      // نمایش تحلیل نوع سؤال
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

      let convId = currentId;
      let conv: RagConversation | null = null;
      if (!convId) {
        conv = await createConversation(q);
        convId = conv.id;
        conv.messages = finalMessages;
      } else {
        conv = conversations.find((c) => c.id === convId) || null;
        if (conv) conv.messages = finalMessages;
      }
      if (conv) {
        await saveConversation(conv);
        setCurrentId(convId);
        setConversations(await listConversations());
      }
    } catch (e: any) {
      setError(e.message || 'خطای ناشناخته');
      setStreaming('');
      setStreamingAnalysis(null);
    } finally {
      setLoading(false);
    }
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (stats && !stats.ready) {
    return (
      <div className="mx-auto max-w-3xl p-6">
        <div className="flex flex-col items-center justify-center gap-4 rounded-xl border-2 border-dashed border-red-300 bg-red-50 p-12 text-center dark:border-red-800 dark:bg-red-950/40">
          <Database size={40} className="text-red-500" />
          <p className="text-base font-bold text-red-800 dark:text-red-200">
            {t.noChunks}
          </p>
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
        <div className="flex items-center gap-2">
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

        <div className="flex h-[calc(100vh-220px)] min-h-[500px] flex-1 flex-col rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {!hasKey && (
              <div className="flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                <Sparkles size={14} className="shrink-0" />
                <span className="flex-1">{t.needKey}</span>
                <a
                  href={`/${locale}/settings/`}
                  className="shrink-0 rounded bg-amber-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-amber-700"
                >
                  {t.needKeyBtn} →
                </a>
              </div>
            )}

            {messages.length === 0 && !streaming && (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                <Sparkles size={40} className="text-blue-500" />
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  {t.empty}
                </p>
                <p className="max-w-sm text-xs text-slate-500 dark:text-slate-400">
                  {t.emptyHint}
                </p>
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
                            href={`/${locale}/${s.filePath}/?file=${encodeURIComponent(
                              s.fileNumber
                            )}`}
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
    </div>
  );
}