'use client';

import { useState, useMemo, useEffect } from 'react';
import {
  Headphones, FileText, Layers, Play, Square, Loader2, FileDown,
  Download, Sparkles, Info, FolderOpen, RotateCcw, ChevronRight,
} from 'lucide-react';
import { loadChunks, type Chunk } from '@/lib/rag-engine';
import { tokenize } from '@/lib/stopwords';
import {
  buildLocalPodcast, playPodcast, stopSpeaking, isSupported,
  type PodcastScript,
} from '@/lib/podcast-tts';
import {
  extractFlashcards, extractStudySummary, summaryToWordHtml, flashcardsToWordHtml,
  type Flashcard, type StudySummary,
} from '@/lib/output-studio';
import FilePickerModal, { type PickedFile } from './FilePickerModal';

type Tab = 'podcast' | 'flashcards' | 'summary';

const UI = {
  fa: {
    title: 'کارگاه خروجی',
    subtitle: 'از منابع، پادکست، فلش‌کارت و خلاصه مطالعاتی بساز',
    tabPodcast: 'پادکست',
    tabFlashcards: 'فلش‌کارت',
    tabSummary: 'خلاصه مطالعاتی',
    pickFiles: 'انتخاب فایل‌ها',
    noFiles: 'ابتدا فایل‌ها را انتخاب کنید',
    topic: 'موضوع (اختیاری)',
    topicPlaceholder: 'مثلاً: شرط بلوغ، قضاء...',
    generate: 'تولید',
    generating: 'در حال ساخت…',
    play: 'پخش',
    stop: 'توقف',
    downloadWord: 'Word',
    downloadJson: 'JSON',
    lines: 'خط',
    cards: 'کارت',
    points: 'نکته',
    empty: 'هنوز چیزی تولید نشده',
    emptyHint: 'فایل‌ها را انتخاب کنید و روی «تولید» بزنید',
    podcastTitle: 'پادکست صوتی',
    podcastDesc: 'خلاصه صوتی موضوع از منابع منتخب (TTS — لوکال، بدون API)',
    flashcardsDesc: 'استخراج خودکار پرسش و پاسخ از منابع',
    summaryDesc: 'نکات کلیدی از منابع به صورت فهرست',
    notSupported: 'مرورگر شما از TTS پشتیبانی نمی‌کند',
    fileFilter: 'فیلتر بر اساس کلمه کلیدی (اختیاری)',
    fileFilterPlaceholder: 'مثلاً: بلوغ',
    fileCount: (n: number) => `${n} فایل انتخاب شده`,
    removeFile: 'حذف',
    noChunksInSelection: 'در فایل‌های انتخابی، بخشی یافت نشد',
  },
  en: {
    title: 'Output Studio',
    subtitle: 'Generate podcast, flashcards, and study summary from sources',
    tabPodcast: 'Podcast',
    tabFlashcards: 'Flashcards',
    tabSummary: 'Study Summary',
    pickFiles: 'Pick files',
    noFiles: 'First select files',
    topic: 'Topic (optional)',
    topicPlaceholder: 'e.g., puberty condition, qada...',
    generate: 'Generate',
    generating: 'Generating…',
    play: 'Play',
    stop: 'Stop',
    downloadWord: 'Word',
    downloadJson: 'JSON',
    lines: 'lines',
    cards: 'cards',
    points: 'points',
    empty: 'Nothing generated yet',
    emptyHint: 'Pick files and click "Generate"',
    podcastTitle: 'Audio Podcast',
    podcastDesc: 'Audio summary from selected sources (TTS — local, no API)',
    flashcardsDesc: 'Auto-extract Q&A from sources',
    summaryDesc: 'Key points from sources as a list',
    notSupported: 'Your browser does not support TTS',
    fileFilter: 'Keyword filter (optional)',
    fileFilterPlaceholder: 'e.g., puberty',
    fileCount: (n: number) => `${n} files selected`,
    removeFile: 'Remove',
    noChunksInSelection: 'No matching chunks in selected files',
  },
  ar: {
    title: 'ورشة الإخراج',
    subtitle: 'أنشئ بودكاست، بطاقات تعليمية، وملخص دراسة من المصادر',
    tabPodcast: 'بودكاست',
    tabFlashcards: 'بطاقات',
    tabSummary: 'ملخص',
    pickFiles: 'اختر الملفات',
    noFiles: 'اختر الملفات أولاً',
    topic: 'الموضوع (اختياري)',
    topicPlaceholder: 'مثلاً: شرط البلوغ، القضاء...',
    generate: 'إنشاء',
    generating: 'جارٍ الإنشاء…',
    play: 'تشغيل',
    stop: 'إيقاف',
    downloadWord: 'Word',
    downloadJson: 'JSON',
    lines: 'سطر',
    cards: 'بطاقة',
    points: 'نقطة',
    empty: 'لم يتم إنشاء شيء بعد',
    emptyHint: 'اختر الملفات واضغط «إنشاء»',
    podcastTitle: 'بودكاست صوتي',
    podcastDesc: 'ملخص صوتي من المصادر المحددة (TTS — محلي)',
    flashcardsDesc: 'استخراج أسئلة وأجوبة تلقائياً',
    summaryDesc: 'نقاط رئيسية من المصادر',
    notSupported: 'متصفحك لا يدعم TTS',
    fileFilter: 'تصفية بكلمة مفتاحية (اختياري)',
    fileFilterPlaceholder: 'مثلاً: البلوغ',
    fileCount: (n: number) => `${n} ملف محدد`,
    removeFile: 'حذف',
    noChunksInSelection: 'لم يتم العثور على أجزاء مطابقة',
  },
};

export default function OutputStudio({ locale }: { locale: string }) {
  const t = UI[locale as keyof typeof UI] || UI.fa;

  const [tab, setTab] = useState<Tab>('podcast');
  const [selectedFiles, setSelectedFiles] = useState<PickedFile[]>([]);
  const [showPicker, setShowPicker] = useState(false);
  const [topic, setTopic] = useState('');
  const [fileFilter, setFileFilter] = useState('');
  const [allChunks, setAllChunks] = useState<Chunk[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [podcast, setPodcast] = useState<PodcastScript | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentLine, setCurrentLine] = useState(-1);

  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [summary, setSummary] = useState<StudySummary | null>(null);

  useEffect(() => {
    loadChunks().then((idx) => setAllChunks(idx.chunks));
  }, []);

  // Chunks فیلتر شده
  const filteredChunks = useMemo(() => {
    if (selectedFiles.length === 0) return [];
    const fileNumbers = new Set(selectedFiles.map((f) => f.number));
    let list = allChunks.filter((c) => fileNumbers.has(c.fileNumber));

    if (fileFilter.trim()) {
      const q = fileFilter.trim().toLowerCase();
      list = list.filter((c) => c.text.toLowerCase().includes(q));
    }
    return list;
  }, [allChunks, selectedFiles, fileFilter]);

  const handlePickApply = (files: PickedFile[]) => {
    setSelectedFiles(files);
    setShowPicker(false);
    // Reset outputs
    setPodcast(null);
    setFlashcards([]);
    setSummary(null);
    setError('');
  };

  const handleGenerate = async () => {
    if (filteredChunks.length === 0) {
      setError(t.noChunksInSelection);
      return;
    }
    setLoading(true);
    setError('');

    // اگر topic داده شده، فیلتر اضافی
    let chunks = filteredChunks;
    if (topic.trim()) {
      const topicTokens = tokenize(topic);
      chunks = chunks.filter((c) => {
        const lower = c.text.toLowerCase();
        return topicTokens.some((tk) => lower.includes(tk));
      });
    }

    if (chunks.length === 0) {
      setError(t.noChunksInSelection);
      setLoading(false);
      return;
    }

    const texts = chunks.map((c) => c.text);
    const title = topic.trim() || selectedFiles[0]?.label || 'منابع';

    try {
      if (tab === 'podcast') {
        if (!isSupported()) {
          setError(t.notSupported);
          setLoading(false);
          return;
        }
        const script = buildLocalPodcast(texts, title, locale);
        setPodcast(script);
      } else if (tab === 'flashcards') {
        const first = selectedFiles[0];
        const cards = extractFlashcards(
          texts,
          first?.number || '',
          first?.label || '',
          first?.path || '',
          20
        );
        setFlashcards(cards);
      } else if (tab === 'summary') {
        const sum = extractStudySummary(texts, title);
        setSummary(sum);
      }
    } catch (e: any) {
      setError(e.message || 'خطای ناشناخته');
    } finally {
      setLoading(false);
    }
  };

  const handlePlay = async () => {
    if (!podcast || playing) return;
    setPlaying(true);
    setCurrentLine(-1);
    await playPodcast(
      podcast,
      (i) => setCurrentLine(i),
      () => {
        setPlaying(false);
        setCurrentLine(-1);
      }
    );
  };

  const handleStop = () => {
    stopSpeaking();
    setPlaying(false);
    setCurrentLine(-1);
  };

  const handleDownloadWord = () => {
    let html = '';
    let filename = '';
    if (tab === 'summary' && summary) {
      html = summaryToWordHtml(summary);
      filename = `study-summary-${Date.now()}.doc`;
    } else if (tab === 'flashcards' && flashcards.length > 0) {
      html = flashcardsToWordHtml(flashcards, topic || 'منابع');
      filename = `flashcards-${Date.now()}.doc`;
    } else {
      return;
    }
    const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadJson = () => {
    let data: any = null;
    let filename = '';
    if (tab === 'podcast' && podcast) {
      data = podcast;
      filename = `podcast-script-${Date.now()}.json`;
    } else if (tab === 'flashcards' && flashcards.length > 0) {
      data = { cards: flashcards };
      filename = `flashcards-${Date.now()}.json`;
    } else if (tab === 'summary' && summary) {
      data = summary;
      filename = `study-summary-${Date.now()}.json`;
    } else {
      return;
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  const hasOutput =
    (tab === 'podcast' && podcast) ||
    (tab === 'flashcards' && flashcards.length > 0) ||
    (tab === 'summary' && summary);

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-4">
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
          <Sparkles size={26} className="text-purple-500" />
          {t.title}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t.subtitle}</p>
      </div>

      {/* Tabs */}
      <div className="mb-4 flex gap-1 rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900">
        {([
          { id: 'podcast' as Tab, icon: Headphones, label: t.tabPodcast },
          { id: 'flashcards' as Tab, icon: Layers, label: t.tabFlashcards },
          { id: 'summary' as Tab, icon: FileText, label: t.tabSummary },
        ]).map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            onClick={() => {
              setTab(id);
              setError('');
            }}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition ${
              tab === id
                ? 'bg-purple-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      {/* File Picker + Filters */}
      <div className="mb-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
            {selectedFiles.length > 0 ? t.fileCount(selectedFiles.length) : t.noFiles}
          </span>
          <button
            onClick={() => setShowPicker(true)}
            className="flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
          >
            <FolderOpen size={12} /> {t.pickFiles}
          </button>
        </div>

        {selectedFiles.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-1.5">
            {selectedFiles.map((f) => (
              <div
                key={f.number}
                className="flex items-center gap-1 rounded-md border border-blue-300 bg-blue-50 px-2 py-1 text-xs dark:border-blue-800 dark:bg-blue-950/40"
              >
                <span className="font-mono text-[10px] text-blue-600 dark:text-blue-400">
                  {f.number}
                </span>
                <span className="max-w-[140px] truncate text-slate-700 dark:text-slate-300">
                  {f.label}
                </span>
                <button
                  onClick={() =>
                    setSelectedFiles(selectedFiles.filter((x) => x.number !== f.number))
                  }
                  className="rounded p-0.5 text-slate-400 hover:bg-red-100 hover:text-red-600"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="grid gap-2 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
              {t.topic}
            </label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder={t.topicPlaceholder}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-purple-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
              {t.fileFilter}
            </label>
            <input
              type="text"
              value={fileFilter}
              onChange={(e) => setFileFilter(e.target.value)}
              placeholder={t.fileFilterPlaceholder}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-purple-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </div>

        <button
          onClick={handleGenerate}
          disabled={loading || selectedFiles.length === 0}
          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg bg-gradient-to-l from-purple-600 to-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:from-purple-700 hover:to-indigo-700 disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 size={14} className="animate-spin" /> {t.generating}
            </>
          ) : (
            <>
              <Sparkles size={14} /> {t.generate}
            </>
          )}
        </button>

        {filteredChunks.length > 0 && (
          <p className="mt-2 text-center text-[11px] text-slate-500 dark:text-slate-400">
            {filteredChunks.length} chunks در {selectedFiles.length} فایل
          </p>
        )}
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      {/* ===== Output Area ===== */}
      {!hasOutput && !loading && (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <Sparkles size={40} className="mx-auto mb-3 text-slate-300 dark:text-slate-600" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">{t.empty}</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{t.emptyHint}</p>
        </div>
      )}

      {/* Podcast */}
      {tab === 'podcast' && podcast && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                🎧 {podcast.title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {podcast.lines.length} {t.lines} · ~{Math.round(podcast.duration)}s
              </p>
            </div>
            <div className="flex gap-2">
              {!playing ? (
                <button
                  onClick={handlePlay}
                  className="flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                >
                  <Play size={12} /> {t.play}
                </button>
              ) : (
                <button
                  onClick={handleStop}
                  className="flex items-center gap-1.5 rounded-md bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700"
                >
                  <Square size={12} /> {t.stop}
                </button>
              )}
              <button
                onClick={handleDownloadJson}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Download size={12} className="inline me-1" /> {t.downloadJson}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {podcast.lines.map((line, i) => (
              <div
                key={i}
                className={`flex gap-2 rounded-lg p-2.5 text-sm transition ${
                  currentLine === i
                    ? 'bg-emerald-50 ring-2 ring-emerald-400 dark:bg-emerald-950/40'
                    : 'bg-slate-50 dark:bg-slate-800/40'
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                    line.speaker === 'A'
                      ? 'bg-purple-500 text-white'
                      : 'bg-blue-500 text-white'
                  }`}
                >
                  {line.speaker}
                </span>
                <p className="flex-1 leading-relaxed text-slate-700 dark:text-slate-300">
                  {line.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Flashcards */}
      {tab === 'flashcards' && flashcards.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              🎴 {flashcards.length} {t.cards}
            </h2>
            <div className="flex gap-2">
              <button
                onClick={handleDownloadWord}
                className="flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
              >
                <FileDown size={12} /> {t.downloadWord}
              </button>
              <button
                onClick={handleDownloadJson}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Download size={12} className="inline me-1" /> {t.downloadJson}
              </button>
            </div>
          </div>
          <div className="grid gap-2 md:grid-cols-2">
            {flashcards.map((c, i) => (
              <div
                key={c.id}
                className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/40"
              >
                <div className="mb-1 flex items-center gap-1.5">
                  <span className="rounded bg-purple-100 px-1.5 py-0.5 text-[10px] font-bold text-purple-700 dark:bg-purple-900 dark:text-purple-300">
                    {i + 1}
                  </span>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {c.question}
                  </p>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {c.answer}
                </p>
                <p className="mt-2 font-mono text-[10px] text-slate-400">
                  [{c.sourceFileNumber}] {c.sourceFile}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Summary */}
      {tab === 'summary' && summary && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                📚 {summary.title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {summary.points.length} {t.points}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleDownloadWord}
                className="flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
              >
                <FileDown size={12} /> {t.downloadWord}
              </button>
              <button
                onClick={handleDownloadJson}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Download size={12} className="inline me-1" /> {t.downloadJson}
              </button>
            </div>
          </div>
          <ol className="space-y-2">
            {summary.points.map((p, i) => (
              <li
                key={i}
                className="flex gap-2 rounded-lg border-s-4 border-purple-500 bg-purple-50 px-3 py-2.5 text-sm text-slate-700 dark:bg-purple-950/30 dark:text-slate-300"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-purple-600 text-[10px] font-bold text-white">
                  {i + 1}
                </span>
                <span className="flex-1 leading-relaxed">{p}</span>
              </li>
            ))}
          </ol>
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