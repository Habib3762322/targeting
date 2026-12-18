'use client';

import { useState, useMemo, useEffect } from 'react';
import {
  Headphones, FileText, Layers, Play, Square, Loader2, FileDown,
  Download, Sparkles, Info, FolderOpen, RotateCcw, ChevronRight,
  Search as SearchIcon, AlertTriangle, Lightbulb, HelpCircle, AlertCircle,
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
import {
  extractResearchGaps, gapsToWordHtml,
  type GapAnalysis, type GapType,
} from '@/lib/research-gaps';
import FilePickerModal, { type PickedFile } from './FilePickerModal';

type Tab = 'podcast' | 'flashcards' | 'summary' | 'gaps';

const UI = {
  fa: {
    title: 'کارگاه خروجی',
    subtitle: 'از منابع، پادکست، فلش‌کارت، خلاصه مطالعاتی و شکاف‌های پژوهشی بساز',
    tabPodcast: 'پادکست',
    tabFlashcards: 'فلش‌کارت',
    tabSummary: 'خلاصه',
    tabGaps: 'شکاف پژوهشی',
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
    gaps: 'شکاف',
    empty: 'هنوز چیزی تولید نشده',
    emptyHint: 'فایل‌ها را انتخاب کنید و روی «تولید» بزنید',
    podcastDesc: 'خلاصه صوتی موضوع (TTS — لوکال، بدون API)',
    flashcardsDesc: 'استخراج خودکار پرسش و پاسخ از منابع',
    summaryDesc: 'نکات کلیدی به صورت فهرست',
    gapsDesc: 'استخراج محدودیت‌ها، مسائل باز و پیشنهادهای پژوهشی از متن',
    notSupported: 'مرورگر شما از TTS پشتیبانی نمی‌کند',
    fileFilter: 'فیلتر بر اساس کلمه کلیدی (اختیاری)',
    fileFilterPlaceholder: 'مثلاً: بلوغ',
    fileCount: (n: number) => `${n} فایل انتخاب شده`,
    noChunksInSelection: 'در فایل‌های انتخابی، بخشی یافت نشد',
    // Gaps
    gapTypeFilter: 'نوع شکاف:',
    gapAll: 'همه',
    gapLimitation: 'محدودیت‌ها',
    gapOpenProblem: 'مسائل باز',
    gapSuggestion: 'پیشنهادها',
    gapSearch: 'جستجو در شکاف‌ها...',
    gapMarker: 'نشانگر',
    gapSource: 'منبع',
    gapScanning: 'در حال اسکن شکاف‌ها…',
    gapNoResults: 'شکافی یافت نشد',
    gapFound: (n: number, files: number) => `${n} شکاف در ${files} فایل`,
    gapOpenFile: 'باز کردن فایل',
    gapType: 'نوع',
    gapDownloadJson: 'JSON',
    gapEmpty: 'برای استخراج شکاف‌های پژوهشی، روی «تولید» بزنید',
    gapEmptyHint: 'شکاف‌ها بر اساس الگوهای محدودیت، مسئله باز و پیشنهاد در متن استخراج می‌شوند',
  },
  en: {
    title: 'Output Studio',
    subtitle: 'Generate podcast, flashcards, study summary, and research gaps',
    tabPodcast: 'Podcast',
    tabFlashcards: 'Flashcards',
    tabSummary: 'Summary',
    tabGaps: 'Research Gaps',
    pickFiles: 'Pick files',
    noFiles: 'First select files',
    topic: 'Topic (optional)',
    topicPlaceholder: 'e.g., puberty condition...',
    generate: 'Generate',
    generating: 'Generating…',
    play: 'Play',
    stop: 'Stop',
    downloadWord: 'Word',
    downloadJson: 'JSON',
    lines: 'lines',
    cards: 'cards',
    points: 'points',
    gaps: 'gaps',
    empty: 'Nothing generated yet',
    emptyHint: 'Pick files and click "Generate"',
    podcastDesc: 'Audio summary (TTS — local, no API)',
    flashcardsDesc: 'Auto-extract Q&A from sources',
    summaryDesc: 'Key points as a list',
    gapsDesc: 'Extract limitations, open problems, and research suggestions',
    notSupported: 'Your browser does not support TTS',
    fileFilter: 'Keyword filter (optional)',
    fileFilterPlaceholder: 'e.g., puberty',
    fileCount: (n: number) => `${n} files selected`,
    noChunksInSelection: 'No matching chunks in selected files',
    gapTypeFilter: 'Gap type:',
    gapAll: 'All',
    gapLimitation: 'Limitations',
    gapOpenProblem: 'Open Problems',
    gapSuggestion: 'Suggestions',
    gapSearch: 'Search in gaps...',
    gapMarker: 'Marker',
    gapSource: 'Source',
    gapScanning: 'Scanning gaps…',
    gapNoResults: 'No gaps found',
    gapFound: (n: number, files: number) => `${n} gaps in ${files} files`,
    gapOpenFile: 'Open file',
    gapType: 'Type',
    gapDownloadJson: 'JSON',
    gapEmpty: 'Click "Generate" to extract research gaps',
    gapEmptyHint: 'Gaps extracted from limitation, open problem, and suggestion patterns',
  },
  ar: {
    title: 'ورشة الإخراج',
    subtitle: 'أنشئ بودكاست، بطاقات، ملخص، وفجوات بحثية',
    tabPodcast: 'بودكاست',
    tabFlashcards: 'بطاقات',
    tabSummary: 'ملخص',
    tabGaps: 'فجوات بحثية',
    pickFiles: 'اختر الملفات',
    noFiles: 'اختر الملفات أولاً',
    topic: 'الموضوع (اختياري)',
    topicPlaceholder: 'مثلاً: شرط البلوغ...',
    generate: 'إنشاء',
    generating: 'جارٍ الإنشاء…',
    play: 'تشغيل',
    stop: 'إيقاف',
    downloadWord: 'Word',
    downloadJson: 'JSON',
    lines: 'سطر',
    cards: 'بطاقة',
    points: 'نقطة',
    gaps: 'فجوة',
    empty: 'لم يتم إنشاء شيء بعد',
    emptyHint: 'اختر الملفات واضغط «إنشاء»',
    podcastDesc: 'ملخص صوتي (TTS — محلي)',
    flashcardsDesc: 'استخراج أسئلة وأجوبة تلقائياً',
    summaryDesc: 'نقاط رئيسية',
    gapsDesc: 'استخراج القيود والمشاكل المفتوحة والاقتراحات',
    notSupported: 'متصفحك لا يدعم TTS',
    fileFilter: 'تصفية بكلمة مفتاحية (اختياري)',
    fileFilterPlaceholder: 'مثلاً: البلوغ',
    fileCount: (n: number) => `${n} ملف محدد`,
    noChunksInSelection: 'لم يتم العثور على أجزاء مطابقة',
    gapTypeFilter: 'نوع الفجوة:',
    gapAll: 'الكل',
    gapLimitation: 'القيود',
    gapOpenProblem: 'المشاكل المفتوحة',
    gapSuggestion: 'الاقتراحات',
    gapSearch: 'ابحث في الفجوات...',
    gapMarker: 'علامة',
    gapSource: 'مصدر',
    gapScanning: 'جارٍ فحص الفجوات…',
    gapNoResults: 'لا فجوات',
    gapFound: (n: number, files: number) => `${n} فجوة في ${files} ملف`,
    gapOpenFile: 'فتح الملف',
    gapType: 'نوع',
    gapDownloadJson: 'JSON',
    gapEmpty: 'انقر «إنشاء» لاستخراج الفجوات',
    gapEmptyHint: 'الفجوات مبنية على أنماط القيود والمشاكل المفتوحة والاقتراحات',
  },
};

const GAP_TYPE_COLORS: Record<GapType, {
  bg: string;
  border: string;
  text: string;
  badge: string;
  icon: any;
}> = {
  limitation: {
    bg: 'bg-red-50 dark:bg-red-950/30',
    border: 'border-red-400',
    text: 'text-red-700 dark:text-red-300',
    badge: 'bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300',
    icon: AlertTriangle,
  },
  open_problem: {
    bg: 'bg-amber-50 dark:bg-amber-950/30',
    border: 'border-amber-400',
    text: 'text-amber-700 dark:text-amber-300',
    badge: 'bg-amber-100 dark:bg-amber-900 text-amber-700 dark:text-amber-300',
    icon: HelpCircle,
  },
  suggestion: {
    bg: 'bg-emerald-50 dark:bg-emerald-950/30',
    border: 'border-emerald-400',
    text: 'text-emerald-700 dark:text-emerald-300',
    badge: 'bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-300',
    icon: Lightbulb,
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

  // Podcast
  const [podcast, setPodcast] = useState<PodcastScript | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentLine, setCurrentLine] = useState(-1);

  // Flashcards
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);

  // Summary
  const [summary, setSummary] = useState<StudySummary | null>(null);

  // Gaps
  const [gapAnalysis, setGapAnalysis] = useState<GapAnalysis | null>(null);
  const [gapTypeFilter, setGapTypeFilter] = useState<GapType | null>(null);
  const [gapSearch, setGapSearch] = useState('');

  useEffect(() => {
    loadChunks().then((idx) => setAllChunks(idx.chunks));
  }, []);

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
    setPodcast(null);
    setFlashcards([]);
    setSummary(null);
    setGapAnalysis(null);
    setError('');
  };

  const handleGenerate = async () => {
    if (filteredChunks.length === 0) {
      setError(t.noChunksInSelection);
      return;
    }
    setLoading(true);
    setError('');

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
      } else if (tab === 'gaps') {
        const fileNumbers = selectedFiles.map((f) => f.number);
        const analysis = await extractResearchGaps(undefined, {
          fileNumbers,
          typeFilter: gapTypeFilter,
          searchText: topic.trim() || undefined,
        });
        setGapAnalysis(analysis);
      }
    } catch (e: any) {
      setError(e.message || 'خطای ناخواسته');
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
    } else if (tab === 'gaps' && gapAnalysis) {
      html = gapsToWordHtml(gapAnalysis);
      filename = `research-gaps-${Date.now()}.doc`;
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
    } else if (tab === 'gaps' && gapAnalysis) {
      data = gapAnalysis;
      filename = `research-gaps-${Date.now()}.json`;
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
    (tab === 'summary' && summary) ||
    (tab === 'gaps' && gapAnalysis);

  // Gaps فیلتر
  const filteredGapGroups = useMemo(() => {
    if (!gapAnalysis) return [];
    return gapAnalysis.groups.map((g) => ({
      ...g,
      gaps: gapSearch.trim()
        ? g.gaps.filter((gap) =>
            gap.text.toLowerCase().includes(gapSearch.toLowerCase()) ||
            gap.marker.toLowerCase().includes(gapSearch.toLowerCase())
          )
        : g.gaps,
    })).filter((g) => g.gaps.length > 0);
  }, [gapAnalysis, gapSearch]);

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
      <div className="mb-4 flex gap-1 overflow-x-auto rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900">
        {([
          { id: 'podcast' as Tab, icon: Headphones, label: t.tabPodcast },
          { id: 'flashcards' as Tab, icon: Layers, label: t.tabFlashcards },
          { id: 'summary' as Tab, icon: FileText, label: t.tabSummary },
          { id: 'gaps' as Tab, icon: AlertTriangle, label: t.tabGaps },
        ]).map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            onClick={() => {
              setTab(id);
              setError('');
            }}
            className={`flex flex-1 shrink-0 items-center justify-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition ${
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

        {/* Gap type filter (only for gaps tab) */}
        {tab === 'gaps' && (
          <div className="mt-3">
            <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
              {t.gapTypeFilter}
            </label>
            <div className="flex flex-wrap gap-1">
              <button
                onClick={() => setGapTypeFilter(null)}
                className={`rounded px-2.5 py-1 text-xs font-medium transition ${
                  gapTypeFilter === null
                    ? 'bg-purple-600 text-white'
                    : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {t.gapAll}
              </button>
              {(['limitation', 'open_problem', 'suggestion'] as GapType[]).map((gt) => {
                const labels = {
                  limitation: t.gapLimitation,
                  open_problem: t.gapOpenProblem,
                  suggestion: t.gapSuggestion,
                };
                const Icon = GAP_TYPE_COLORS[gt].icon;
                return (
                  <button
                    key={gt}
                    onClick={() => setGapTypeFilter(gt)}
                    className={`flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium transition ${
                      gapTypeFilter === gt
                        ? 'bg-purple-600 text-white'
                        : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    <Icon size={10} /> {labels[gt]}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <button
          onClick={handleGenerate}
          disabled={loading || selectedFiles.length === 0}
          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg bg-gradient-to-l from-purple-600 to-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:from-purple-700 hover:to-indigo-700 disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 size={14} className="animate-spin" />{' '}
              {tab === 'gaps' ? t.gapScanning : t.generating}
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
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            {tab === 'gaps' ? t.gapEmpty : t.empty}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {tab === 'gaps' ? t.gapEmptyHint : t.emptyHint}
          </p>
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

      {/* ===== Research Gaps ===== */}
      {tab === 'gaps' && gapAnalysis && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                🔍 {t.gapFound(gapAnalysis.totalGaps, gapAnalysis.totalFiles)}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                زمان: {(gapAnalysis.durationMs / 1000).toFixed(2)} ثانیه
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

          {/* Gap search */}
          <div className="relative mb-3">
            <SearchIcon
              size={12}
              className="absolute start-2 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={gapSearch}
              onChange={(e) => setGapSearch(e.target.value)}
              placeholder={t.gapSearch}
              className="w-full rounded-md border border-slate-300 bg-white py-1.5 pe-3 ps-7 text-xs focus:border-purple-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          {filteredGapGroups.length === 0 && (
            <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-8 text-center dark:border-slate-700 dark:bg-slate-800/40">
              <p className="text-sm text-slate-500 dark:text-slate-400">{t.gapNoResults}</p>
            </div>
          )}

          <div className="space-y-5">
            {filteredGapGroups.map((group) => {
              const colors = GAP_TYPE_COLORS[group.type];
              const Icon = colors.icon;
              return (
                <div key={group.type}>
                  <div className="mb-2 flex items-center gap-2">
                    <Icon size={14} className={colors.text} />
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {group.label}
                    </h3>
                    <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${colors.badge}`}>
                      {group.gaps.length}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {group.gaps.map((gap, i) => (
                      <div
                        key={gap.id}
                        className={`rounded-lg border-s-4 ${colors.border} ${colors.bg} p-3`}
                      >
                        <div className="mb-1.5 flex items-start gap-2">
                          <span
                            className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${colors.badge}`}
                          >
                            {gap.marker}
                          </span>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400">
                            #{i + 1}
                          </span>
                        </div>
                        <p className="mb-2 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                          {gap.text}
                        </p>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                            [{gap.fileNumber}] {gap.fileLabel}
                          </span>
                          <a
                            href={`/${locale}/${gap.filePath}/?file=${encodeURIComponent(
                              gap.fileNumber
                            )}&highlight=${encodeURIComponent(gap.marker)}`}
                            className="flex items-center gap-1 rounded bg-white px-2 py-1 text-[10px] font-medium text-blue-600 hover:bg-blue-50 dark:bg-slate-800 dark:text-blue-400 dark:hover:bg-slate-700"
                          >
                            {t.gapOpenFile} →
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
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