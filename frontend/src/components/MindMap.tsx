'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  Handle,
  Position,
  MarkerType,
  type Node,
  type Edge,
  type NodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  Sparkles,
  Download,
  Loader2,
  RotateCcw,
  AlertCircle,
  Key,
  Info,
  Clock,
  Zap,
  Gauge,
  Rocket,
  Search,
  Save,
  Upload,
  Filter,
  Image as ImageIcon,
} from 'lucide-react';
import {
  extractMindMap,
  type MindMapData,
  type MindMapNodeType,
  type ExtractMode,
  type ExtractProgress,
} from '@/lib/mindmap';
import { extractLocalMindMap } from '@/lib/local-mindmap';
import { applyLayout, type LayoutMode } from '@/lib/mindmap-layouts';
import { saveLayout, loadLayout } from '@/lib/mindmap-storage';
import { getApiKey } from '@/lib/deepseek';

const TYPE_COLORS: Record<MindMapNodeType, string> = {
  concept: 'bg-blue-500 border-blue-700',
  definition: 'bg-emerald-500 border-emerald-700',
  evidence: 'bg-amber-500 border-amber-700',
  example: 'bg-purple-500 border-purple-700',
  reference: 'bg-red-500 border-red-700',
};

const TYPE_HEX: Record<MindMapNodeType, string> = {
  concept: '#3b82f6',
  definition: '#10b981',
  evidence: '#f59e0b',
  example: '#8b5cf6',
  reference: '#ef4444',
};

const TYPE_LABELS_FA: Record<MindMapNodeType, string> = {
  concept: 'مفهوم',
  definition: 'تعریف',
  evidence: 'دلیل',
  example: 'مثال',
  reference: 'ارجاع',
};

const MODE_LABELS = {
  fa: {
    quick: { name: 'سریع', desc: '۱۰ بخش', time: '~۱ دقیقه', icon: Zap },
    balanced: { name: 'متعادل', desc: '۲۰ بخش', time: '~۲ دقیقه', icon: Gauge },
    full: { name: 'کامل', desc: 'همه بخش‌ها', time: '~۵-۱۰ دقیقه', icon: Rocket },
  },
  en: {
    quick: { name: 'Quick', desc: '10 chunks', time: '~1 min', icon: Zap },
    balanced: { name: 'Balanced', desc: '20 chunks', time: '~2 min', icon: Gauge },
    full: { name: 'Full', desc: 'All chunks', time: '~5-10 min', icon: Rocket },
  },
  ar: {
    quick: { name: 'سريع', desc: '10 أجزاء', time: '~1 دقيقة', icon: Zap },
    balanced: { name: 'متوازن', desc: '20 جزءاً', time: '~2 دقيقة', icon: Gauge },
    full: { name: 'كامل', desc: 'جميع الأجزاء', time: '~5-10 دقيقة', icon: Rocket },
  },
};

const LAYOUT_LABELS = {
  fa: { tree: 'درختی', radial: 'دایره‌ای', grid: 'شبکه‌ای' },
  en: { tree: 'Tree', radial: 'Radial', grid: 'Grid' },
  ar: { tree: 'شجري', radial: 'دائري', grid: 'شبكي' },
};

const UI_LABELS = {
  fa: {
    extract: 'استخراج نقشه ذهنی',
    extracting: 'در حال استخراج…',
    retry: 'تلاش مجدد',
    reset: 'پاک کردن',
    exportPng: 'PNG',
    exportSvg: 'SVG',
    needKey: 'کلید DeepSeek را در تنظیمات وارد کنید',
    needKeyBtn: 'رفتن به تنظیمات',
    error: 'خطا در استخراج',
    hint: 'روی هر مفهوم کلیک کنید تا در متن فایل هایلایت شود',
    emptyTitle: 'نقشه ذهنی مفاهیم',
    emptyDesc: 'مفاهیم اصلی این فایل را به‌صورت گراف بصری استخراج کنید',
    nodes: 'گره',
    edges: 'یال',
    exportDone: '✓ دانلود شد',
    chooseMode: 'حالت استخراج:',
    sampled: 'نمونه‌گیری‌شده',
    fullFile: 'همه بخش‌ها',
    chunks: 'بخش',
    of: 'از',
    eta: 'زمان باقی‌مانده',
    seconds: 'ثانیه',
    merging: 'در حال ادغام…',
    preparing: 'آماده‌سازی…',
    search: 'جستجو در گره‌ها...',
    saveLayout: 'ذخیره چیدمان',
    loadLayout: 'بازیابی چیدمان',
    layoutSaved: '✓ ذخیره شد',
    layoutLoaded: '✓ بازیابی شد',
    noSavedLayout: 'چیدمان ذخیره‌شده‌ای وجود ندارد',
    layout: 'چیدمان',
    filter: 'فیلتر',
    clear: 'پاک',
    // Local mode
    twoModesTitle: 'این قابلیت دو حالت دارد',
    aiCardTitle: 'AI (DeepSeek)',
    aiCardDesc: 'مفاهیم با DeepSeek',
    localCardTitle: 'لوکال',
    localCardDesc: 'استخراج کلیدواژه‌ای',
    startLocal: 'شروع لوکال',
    localActive: 'حالت لوکال فعال — استخراج کلیدواژه‌ای',
    extractingLocal: 'در حال استخراج کلیدواژه‌ای…',
    switchToLocal: 'تغییر به لوکال',
    switchToAi: 'تغییر به AI',
  },
  en: {
    extract: 'Extract Mind Map',
    extracting: 'Extracting…',
    retry: 'Retry',
    reset: 'Clear',
    exportPng: 'PNG',
    exportSvg: 'SVG',
    needKey: 'Set DeepSeek API key in Settings',
    needKeyBtn: 'Go to Settings',
    error: 'Extraction error',
    hint: 'Click any concept to highlight in text',
    emptyTitle: 'Concept Mind Map',
    emptyDesc: 'Extract main concepts as a visual graph',
    nodes: 'nodes',
    edges: 'edges',
    exportDone: '✓ Downloaded',
    chooseMode: 'Extraction mode:',
    sampled: 'sampled',
    fullFile: 'full file',
    chunks: 'chunks',
    of: 'of',
    eta: 'ETA',
    seconds: 's',
    merging: 'Merging…',
    preparing: 'Preparing…',
    search: 'Search nodes...',
    saveLayout: 'Save layout',
    loadLayout: 'Load layout',
    layoutSaved: '✓ Saved',
    layoutLoaded: '✓ Loaded',
    noSavedLayout: 'No saved layout',
    layout: 'Layout',
    filter: 'Filter',
    clear: 'Clear',
    twoModesTitle: 'This feature has two modes',
    aiCardTitle: 'AI (DeepSeek)',
    aiCardDesc: 'Concepts via DeepSeek',
    localCardTitle: 'Local',
    localCardDesc: 'Keyword extraction',
    startLocal: 'Start Local',
    localActive: 'Local mode active — keyword extraction',
    extractingLocal: 'Extracting keywords…',
    switchToLocal: 'Switch to Local',
    switchToAi: 'Switch to AI',
  },
  ar: {
    extract: 'استخراج الخريطة',
    extracting: 'جارٍ الاستخراج…',
    retry: 'إعادة',
    reset: 'مسح',
    exportPng: 'PNG',
    exportSvg: 'SVG',
    needKey: 'أدخل مفتاح DeepSeek',
    needKeyBtn: 'الإعدادات',
    error: 'خطأ',
    hint: 'انقر على أي مفهوم لتظليله في النص',
    emptyTitle: 'خريطة المفاهيم',
    emptyDesc: 'استخرج المفاهيم الرئيسية كرسم بياني',
    nodes: 'عقد',
    edges: 'حواف',
    exportDone: '✓ تم التنزيل',
    chooseMode: 'وضع الاستخراج:',
    sampled: 'مأخوذة من عينات',
    fullFile: 'الملف كاملاً',
    chunks: 'جزء',
    of: 'من',
    eta: 'الوقت المتبقي',
    seconds: 'ثانية',
    merging: 'جارٍ الدمج…',
    preparing: 'تحضير…',
    search: 'ابحث في العقد...',
    saveLayout: 'حفظ التخطيط',
    loadLayout: 'تحميل التخطيط',
    layoutSaved: '✓ تم الحفظ',
    layoutLoaded: '✓ تم التحميل',
    noSavedLayout: 'لا يوجد تخطيط محفوظ',
    layout: 'تخطيط',
    filter: 'تصفية',
    clear: 'مسح',
    twoModesTitle: 'هذه الميزة لها وضعان',
    aiCardTitle: 'AI (DeepSeek)',
    aiCardDesc: 'المفاهيم بـ DeepSeek',
    localCardTitle: 'محلي',
    localCardDesc: 'استخراج بالكلمات',
    startLocal: 'ابدأ محلي',
    localActive: 'الوضع المحلي نشط',
    extractingLocal: 'جارٍ استخراج الكلمات…',
    switchToLocal: 'تبديل إلى المحلي',
    switchToAi: 'تبديل إلى AI',
  },
};

function ConceptNode({ data }: NodeProps) {
  const type = ((data as any).type as MindMapNodeType) || 'concept';
  const onSelect = (data as any).onSelect as (() => void) | undefined;
  const label = String((data as any).label || '');
  return (
    <div
      onClick={onSelect}
      className={`cursor-pointer rounded-lg border-2 px-3 py-2 text-xs font-medium text-white shadow-lg transition-transform hover:scale-105 ${TYPE_COLORS[type]}`}
      style={{ minWidth: 140, maxWidth: 220 }}
    >
      <Handle type="target" position={Position.Top} className="!h-2 !w-2 !bg-white/60" />
      <div className="mb-0.5 text-[9px] uppercase opacity-80">{TYPE_LABELS_FA[type]}</div>
      <div className="leading-snug">{label}</div>
      <Handle type="source" position={Position.Bottom} className="!h-2 !w-2 !bg-white/60" />
    </div>
  );
}

const NODE_TYPES = { concept: ConceptNode };

export default function MindMap({
  rawHtml,
  locale,
  onNodeClick,
  fileId = '',
}: {
  rawHtml: string;
  locale: string;
  onNodeClick?: (label: string) => void;
  fileId?: string;
}) {
  const t = UI_LABELS[locale as keyof typeof UI_LABELS] || UI_LABELS.fa;
  const modeLabels = MODE_LABELS[locale as keyof typeof MODE_LABELS] || MODE_LABELS.fa;
  const layoutLabels = LAYOUT_LABELS[locale as keyof typeof LAYOUT_LABELS] || LAYOUT_LABELS.fa;

  const [data, setData] = useState<MindMapData | null>(null);
  const [mode, setMode] = useState<ExtractMode>('full');
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('tree');
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<MindMapNodeType | null>(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<ExtractProgress | null>(null);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const flowRef = useRef<HTMLDivElement>(null);

  // ===== حالت لوکال =====
  const [localMode, setLocalMode] = useState(false);

  const plainText = useMemo(() => {
    return rawHtml
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/\s+/g, ' ')
      .trim();
  }, [rawHtml]);

  const applyLayoutToCurrent = useCallback(
    (layMode: LayoutMode, d: MindMapData) => {
      const { nodes: ln, edges: le } = applyLayout(d, layMode);
      const withHandlers = ln.map((n) => ({
        ...n,
        data: {
          ...(n.data as any),
          onSelect: () => onNodeClick?.((n.data as any).label),
        },
      }));
      setNodes(withHandlers);
      setEdges(le);
    },
    [onNodeClick, setNodes, setEdges]
  );

  // ===== استخراج — لوکال یا AI =====
  const handleExtract = useCallback(async () => {
    if (!plainText || loading) return;
    setLoading(true);
    setError('');
    setProgress(null);
    try {
      let result: MindMapData;
      if (localMode || !getApiKey()) {
        result = extractLocalMindMap(plainText, 25, 40);
      } else {
        result = await extractMindMap(plainText, mode, (p) => setProgress(p));
      }
      setData(result);
      applyLayoutToCurrent(layoutMode, result);
    } catch (e: any) {
      setError(e.message || 'خطای ناشناخته');
    } finally {
      setLoading(false);
      setProgress(null);
    }
  }, [plainText, loading, mode, layoutMode, localMode, applyLayoutToCurrent]);

  // ===== اعمال مجدد چیدمان با تغییر layoutMode =====
  useEffect(() => {
    if (data && nodes.length > 0) {
      applyLayoutToCurrent(layoutMode, data);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layoutMode]);

  // ===== جستجو + فیلتر نوع =====
  useEffect(() => {
    setNodes((prev) =>
      prev.map((n) => {
        let dimmed = false;
        let highlighted = false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const label = String((n.data as any).label || '');
          if (label.toLowerCase().includes(q)) highlighted = true;
          else dimmed = true;
        }
        if (typeFilter) {
          const matches = (n.data as any).type === typeFilter;
          if (!matches) dimmed = true;
        }
        const style: any = {};
        if (highlighted) {
          style.boxShadow = '0 0 0 3px #f59e0b';
          style.borderRadius = '12px';
        }
        if (dimmed && !highlighted) {
          style.opacity = 0.15;
        }
        return { ...n, style };
      })
    );
  }, [searchQuery, typeFilter, setNodes]);

  const handleReset = () => {
    setData(null);
    setError('');
    setProgress(null);
    setNodes([]);
    setEdges([]);
    setSearchQuery('');
    setTypeFilter(null);
    setLayoutMode('tree');
  };

  const handleSaveLayout = async () => {
    if (!fileId || !data) return;
    const positions: Record<string, { x: number; y: number }> = {};
    nodes.forEach((n) => {
      positions[n.id] = { x: n.position.x, y: n.position.y };
    });
    try {
      await saveLayout({
        fileId,
        mode: layoutMode,
        positions,
        savedAt: Date.now(),
      });
      setToast(t.layoutSaved);
      setTimeout(() => setToast(''), 2000);
    } catch (e: any) {
      alert('خطا در ذخیره: ' + e.message);
    }
  };

  const handleLoadLayout = async () => {
    if (!fileId) return;
    const saved = await loadLayout(fileId);
    if (!saved) {
      alert(t.noSavedLayout);
      return;
    }
    if (saved.mode !== 'custom') {
      setLayoutMode(saved.mode);
    }
    setNodes((prev) =>
      prev.map((n) => ({
        ...n,
        position: saved.positions[n.id] || n.position,
      }))
    );
    setToast(t.layoutLoaded);
    setTimeout(() => setToast(''), 2000);
  };

  const handleExportPng = async () => {
    if (!flowRef.current) return;
    try {
      const { toPng } = await import('html-to-image');
      const flowEl = flowRef.current.querySelector('.react-flow') as HTMLElement;
      if (!flowEl) return;
      const dataUrl = await toPng(flowEl, {
        backgroundColor: '#0f172a',
        pixelRatio: 2,
        cacheBust: true,
      });
      const link = document.createElement('a');
      link.download = `mindmap-${Date.now()}.png`;
      link.href = dataUrl;
      link.click();
      setToast(t.exportDone);
      setTimeout(() => setToast(''), 2000);
    } catch (e: any) {
      alert('Export PNG failed: ' + e.message);
    }
  };

  const handleExportSvg = async () => {
    if (!flowRef.current) return;
    try {
      const { toSvg } = await import('html-to-image');
      const flowEl = flowRef.current.querySelector('.react-flow') as HTMLElement;
      if (!flowEl) return;
      const svgDataUrl = await toSvg(flowEl, {
        backgroundColor: '#0f172a',
        cacheBust: true,
      });
      const link = document.createElement('a');
      link.download = `mindmap-${Date.now()}.svg`;
      link.href = svgDataUrl;
      link.click();
      setToast(t.exportDone);
      setTimeout(() => setToast(''), 2000);
    } catch (e: any) {
      alert('Export SVG failed: ' + e.message);
    }
  };

  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    (data?.nodes || []).forEach((n) => {
      counts[n.type] = (counts[n.type] || 0) + 1;
    });
    return counts;
  }, [data]);

  const hasKey = typeof window !== 'undefined' && !!getApiKey();

  // ===== حالت ۱: بدون کلید و بدون لوکال — نمایش دو کارت =====
  if (!hasKey && !data && !localMode) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 rounded-lg border border-dashed border-amber-300 bg-amber-50 p-6 text-center dark:border-amber-800 dark:bg-amber-950/40">
        <Sparkles size={28} className="text-amber-500" />
        <p className="text-sm font-semibold text-amber-800 dark:text-amber-200">
          {t.twoModesTitle}
        </p>
        <div className="grid w-full max-w-md grid-cols-2 gap-2">
          {/* AI Card */}
          <div className="rounded-lg border-2 border-purple-200 bg-purple-50/50 p-3 text-start dark:border-purple-800 dark:bg-purple-950/20">
            <div className="mb-1 flex items-center gap-1.5">
              <Sparkles size={14} className="text-purple-500" />
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                {t.aiCardTitle}
              </span>
            </div>
            <p className="text-[10px] text-slate-600 dark:text-slate-400">
              {t.aiCardDesc}
            </p>
            <a
              href={`/${locale}/settings/`}
              className="mt-2 inline-block rounded-md bg-purple-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-purple-700"
            >
              {t.needKeyBtn} →
            </a>
          </div>

          {/* Local Card */}
          <div className="rounded-lg border-2 border-emerald-200 bg-emerald-50/50 p-3 text-start dark:border-emerald-800 dark:bg-emerald-950/20">
            <div className="mb-1 flex items-center gap-1.5">
              <Zap size={14} className="text-emerald-500" />
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                {t.localCardTitle}
              </span>
            </div>
            <p className="text-[10px] text-slate-600 dark:text-slate-400">
              {t.localCardDesc}
            </p>
            <button
              onClick={() => setLocalMode(true)}
              className="mt-2 rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-emerald-700"
            >
              <Zap size={10} className="inline me-1" /> {t.startLocal}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ===== حالت ۲: Loading =====
  if (loading) {
    const isLocal = localMode || !getApiKey();
    const pct = progress && progress.total > 0 ? (progress.current / progress.total) * 100 : 0;
    const isMerging = progress?.phase === 'merging';
    const isPreparing = progress?.phase === 'preparing';

    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
        {isLocal ? (
          <Loader2 size={32} className="animate-spin text-emerald-500" />
        ) : isMerging ? (
          <Sparkles size={32} className="animate-pulse text-purple-500" />
        ) : (
          <Loader2 size={32} className="animate-spin text-purple-500" />
        )}

        <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
          {isLocal
            ? t.extractingLocal
            : isPreparing
            ? t.preparing
            : isMerging
            ? t.merging
            : t.extracting}
        </p>

        {!isLocal && progress && progress.total > 1 && (
          <div className="w-full max-w-sm">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-bold text-purple-700 dark:text-purple-300">
                {progress.current} {t.of} {progress.total} {t.chunks}
              </span>
              <span className="text-slate-500 dark:text-slate-400">{Math.round(pct)}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <div
                className="h-full rounded-full bg-gradient-to-l from-purple-600 to-indigo-600 transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
            {progress.message && (
              <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                {progress.message}
              </p>
            )}
            {progress.estimatedSecondsLeft !== undefined &&
              progress.estimatedSecondsLeft > 0 && (
                <p className="mt-1 flex items-center justify-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                  <Clock size={10} /> {t.eta}: ~{progress.estimatedSecondsLeft} {t.seconds}
                </p>
              )}
          </div>
        )}

        {isLocal && (
          <p className="max-w-xs text-[11px] text-slate-500 dark:text-slate-400">
            {locale === 'fa'
              ? 'استخراج کلیدواژه‌ای سریع است — چند ثانیه صبر کنید'
              : locale === 'ar'
              ? 'استخراج الكلمات سريع — انتظر ثوانٍ'
              : 'Keyword extraction is fast — wait a few seconds'}
          </p>
        )}
      </div>
    );
  }

  // ===== حالت ۳: Error =====
  if (error && !data) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 rounded-lg border border-red-300 bg-red-50 p-6 text-center dark:border-red-800 dark:bg-red-950/40">
        <AlertCircle size={32} className="text-red-500" />
        <p className="text-sm font-bold text-red-700 dark:text-red-300">{t.error}</p>
        <p className="max-w-md break-words text-xs text-red-600 dark:text-red-400">{error}</p>
        <div className="mt-3 flex gap-2">
          <button
            onClick={handleExtract}
            className="flex items-center gap-1.5 rounded-md bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700"
          >
            <RotateCcw size={12} /> {t.retry}
          </button>
          <button
            onClick={handleReset}
            className="rounded-md border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-700 dark:bg-slate-800 dark:text-red-300"
          >
            {t.reset}
          </button>
        </div>
      </div>
    );
  }

  // ===== حالت ۴: Empty (بدون استخراج بعد از انتخاب لوکال یا AI) =====
  if (!data) {
    const sizeK = Math.round(plainText.length / 1000);
    const isLocal = localMode || !getApiKey();
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center dark:border-slate-700 dark:bg-slate-900">
        {isLocal ? (
          <Zap size={32} className="text-emerald-500" />
        ) : (
          <Sparkles size={32} className="text-purple-500" />
        )}
        <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{t.emptyTitle}</p>
        <p className="max-w-xs text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          {t.emptyDesc}
        </p>
        <p className="text-[11px] text-slate-400">
          ({sizeK.toLocaleString('fa-IR')} {locale === 'fa' ? 'کاراکتر' : 'chars'})
        </p>

        {/* بنر حالت لوکال */}
        {isLocal && (
          <div className="w-full max-w-md rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
            <Zap size={12} className="inline me-1" />
            {t.localActive}
          </div>
        )}

        {/* انتخاب mode (فقط AI) */}
        {!isLocal && (
          <div className="mt-2 w-full max-w-md">
            <p className="mb-2 text-[11px] font-medium text-slate-600 dark:text-slate-400">
              {t.chooseMode}
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(['quick', 'balanced', 'full'] as ExtractMode[]).map((m) => {
                const cfg = modeLabels[m];
                const Icon = cfg.icon;
                const active = mode === m;
                return (
                  <button
                    key={m}
                    onClick={() => setMode(m)}
                    className={`flex flex-col items-center gap-1 rounded-lg border-2 p-2.5 text-center transition ${
                      active
                        ? 'border-purple-500 bg-purple-50 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-purple-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    <Icon size={18} />
                    <span className="text-xs font-bold">{cfg.name}</span>
                    <span className="text-[10px] opacity-80">{cfg.desc}</span>
                    <span className="text-[9px] opacity-70">{cfg.time}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <button
          onClick={handleExtract}
          disabled={!plainText}
          className={`mt-2 flex items-center gap-2 rounded-lg px-6 py-2.5 text-sm font-medium text-white shadow-lg transition disabled:opacity-50 ${
            isLocal
              ? 'bg-gradient-to-l from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700'
              : 'bg-gradient-to-l from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700'
          }`}
        >
          {isLocal ? <Zap size={14} /> : <Sparkles size={14} />}
          {t.extract}
        </button>

        {/* سوییچ بین AI و لوکال */}
        <button
          onClick={() => setLocalMode(!localMode)}
          className="text-[11px] text-slate-500 underline hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300"
        >
          {isLocal ? t.switchToAi : t.switchToLocal}
        </button>
      </div>
    );
  }

  // ===== حالت ۵: نمایش گراف =====
  const isLocal = localMode || !getApiKey();
  return (
    <div className="flex h-full flex-col">
      {/* Row 1: Stats + Export */}
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {isLocal ? (
            <Zap size={12} className="text-emerald-500" />
          ) : (
            <Sparkles size={12} className="text-purple-500" />
          )}
          <span className="font-bold text-slate-900 dark:text-white">
            {data.nodes.length} {t.nodes}
          </span>
          <span className="text-slate-400">·</span>
          <span className="font-medium text-slate-600 dark:text-slate-400">
            {data.edges.length} {t.edges}
          </span>
          {isLocal && (
            <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[9px] font-medium text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300">
              {t.localCardTitle}
            </span>
          )}
        </div>
        <div className="flex gap-1">
          <button
            onClick={handleExportPng}
            className="flex items-center gap-1 rounded-md bg-blue-600 px-2 py-1 text-[10px] font-medium text-white hover:bg-blue-700"
            title={t.exportPng}
          >
            <Download size={10} /> PNG
          </button>
          <button
            onClick={handleExportSvg}
            className="flex items-center gap-1 rounded-md bg-indigo-600 px-2 py-1 text-[10px] font-medium text-white hover:bg-indigo-700"
            title={t.exportSvg}
          >
            <ImageIcon size={10} /> SVG
          </button>
          <button
            onClick={handleSaveLayout}
            className="flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-1 text-[10px] font-medium text-white hover:bg-emerald-700"
            title={t.saveLayout}
          >
            <Save size={10} />
          </button>
          <button
            onClick={handleLoadLayout}
            className="flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-[10px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-300"
            title={t.loadLayout}
          >
            <Upload size={10} />
          </button>
          <button
            onClick={handleReset}
            className="flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-[10px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-300"
            title={t.reset}
          >
            <RotateCcw size={10} />
          </button>
        </div>
      </div>

      {/* Row 2: Search + Layout + Filter */}
      <div className="mb-2 flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-900">
        <div className="relative min-w-[140px] flex-1">
          <Search size={12} className="absolute start-2 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.search}
            className="w-full rounded-md border border-slate-300 bg-white py-1 pe-2 ps-6 text-[11px] focus:border-purple-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>
        <div className="flex items-center gap-0.5 rounded-md border border-slate-300 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
          {(['tree', 'radial', 'grid'] as LayoutMode[]).map((lm) => (
            <button
              key={lm}
              onClick={() => setLayoutMode(lm)}
              className={`rounded px-2 py-0.5 text-[10px] font-medium transition ${
                layoutMode === lm
                  ? 'bg-purple-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {layoutLabels[lm]}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-0.5">
          <Filter size={10} className="text-slate-400" />
          {(['concept', 'definition', 'evidence', 'example', 'reference'] as MindMapNodeType[])
            .filter((tp) => (typeCounts[tp] || 0) > 0)
            .map((tp) => (
              <button
                key={tp}
                onClick={() => setTypeFilter(typeFilter === tp ? null : tp)}
                className={`rounded px-1.5 py-0.5 text-[9px] font-medium transition ${
                  typeFilter === tp
                    ? 'text-white'
                    : 'text-slate-600 hover:opacity-80 dark:text-slate-300'
                }`}
                style={{
                  backgroundColor: typeFilter === tp ? TYPE_HEX[tp] : `${TYPE_HEX[tp]}22`,
                  color: typeFilter === tp ? '#fff' : TYPE_HEX[tp],
                }}
                title={TYPE_LABELS_FA[tp]}
              >
                {TYPE_LABELS_FA[tp]} {typeCounts[tp]}
              </button>
            ))}
          {typeFilter && (
            <button
              onClick={() => setTypeFilter(null)}
              className="rounded px-1 py-0.5 text-[9px] text-red-600 hover:underline"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {data?.truncated && data.stats && (
        <div className="mb-2 rounded-md bg-amber-50 px-2 py-1 text-[10px] text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
          ⚠ {t.sampled}: {data.stats.processedChunks} {t.of} {data.stats.totalChunks} {t.chunks}
        </div>
      )}

      <div
        ref={flowRef}
        className="relative flex-1 overflow-hidden rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-950"
        style={{ minHeight: 400 }}
      >
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          nodeTypes={NODE_TYPES}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          minZoom={0.2}
          maxZoom={2.5}
          proOptions={{ hideAttribution: true }}
          defaultEdgeOptions={{
            type: 'smoothstep',
            markerEnd: { type: MarkerType.ArrowClosed, color: '#64748b' },
          }}
        >
          <Background color="#334155" gap={16} size={1} />
          <Controls className="!bg-white dark:!bg-slate-800 [&_button]:!border-slate-300 dark:[&_button]:!border-slate-600 [&_button]:!bg-white dark:[&_button]:!bg-slate-800 [&_button]:!fill-slate-700 dark:[&_button]:!fill-slate-300" />
          <MiniMap
            pannable
            zoomable
            nodeColor={(node: any) => {
              const type = (node.data?.type as MindMapNodeType) || 'concept';
              return TYPE_HEX[type] || '#3b82f6';
            }}
            maskColor="rgba(15, 23, 42, 0.6)"
            className="!bg-slate-200 dark:!bg-slate-800"
          />
        </ReactFlow>
      </div>

      {toast && (
        <div className="pointer-events-none absolute bottom-6 left-1/2 z-10 -translate-x-1/2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-medium text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}