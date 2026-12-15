'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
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
import dagre from '@dagrejs/dagre';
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
} from 'lucide-react';
import {
  extractMindMap,
  type MindMapData,
  type MindMapNodeType,
  type ExtractMode,
  type ExtractProgress,
} from '@/lib/mindmap';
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
    quick: { name: 'سریع', desc: '۱۰ بخش نمونه', time: '~۱ دقیقه', icon: Zap },
    balanced: { name: 'متعادل', desc: '۲۰ بخش نمونه', time: '~۲ دقیقه', icon: Gauge },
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

const UI_LABELS = {
  fa: {
    extract: 'استخراج نقشه ذهنی',
    extracting: 'در حال استخراج با DeepSeek…',
    retry: 'تلاش مجدد',
    reset: 'پاک کردن',
    exportPng: 'خروجی PNG',
    needKey: 'برای استخراج نقشه ذهنی، کلید DeepSeek را در تنظیمات وارد کنید',
    needKeyBtn: 'رفتن به تنظیمات',
    error: 'خطا در استخراج',
    hint: 'روی هر مفهوم کلیک کنید تا در متن فایل هایلایت شود',
    emptyTitle: 'نقشه ذهنی مفاهیم',
    emptyDesc: 'مفاهیم اصلی این فایل را به‌صورت گراف بصری استخراج کنید',
    nodes: 'گره',
    edges: 'یال',
    exportDone: '✓ دانلود شد',
    chooseMode: 'حالت استخراج را انتخاب کنید:',
    sampled: 'نمونه‌گیری‌شده',
    fullFile: 'همه بخش‌ها',
    chars: 'کاراکتر',
    chunks: 'بخش',
    of: 'از',
    eta: 'زمان باقی‌مانده',
    seconds: 'ثانیه',
    merging: 'در حال ادغام…',
    preparing: 'آماده‌سازی…',
  },
  en: {
    extract: 'Extract Mind Map',
    extracting: 'Extracting with DeepSeek…',
    retry: 'Retry',
    reset: 'Clear',
    exportPng: 'Export PNG',
    needKey: 'Set DeepSeek API key in Settings',
    needKeyBtn: 'Go to Settings',
    error: 'Extraction error',
    hint: 'Click any concept to highlight in text',
    emptyTitle: 'Concept Mind Map',
    emptyDesc: 'Extract main concepts as a visual graph',
    nodes: 'nodes',
    edges: 'edges',
    exportDone: '✓ Downloaded',
    chooseMode: 'Choose extraction mode:',
    sampled: 'sampled',
    fullFile: 'full file',
    chars: 'chars',
    chunks: 'chunks',
    of: 'of',
    eta: 'ETA',
    seconds: 's',
    merging: 'Merging…',
    preparing: 'Preparing…',
  },
  ar: {
    extract: 'استخراج الخريطة الذهنية',
    extracting: 'جارٍ الاستخراج بـ DeepSeek…',
    retry: 'إعادة المحاولة',
    reset: 'مسح',
    exportPng: 'تصدير PNG',
    needKey: 'أدخل مفتاح DeepSeek في الإعدادات',
    needKeyBtn: 'الإعدادات',
    error: 'خطأ في الاستخراج',
    hint: 'انقر على أي مفهوم لتظليله في النص',
    emptyTitle: 'خريطة المفاهيم',
    emptyDesc: 'استخرج المفاهيم الرئيسية كرسم بياني بصري',
    nodes: 'عقد',
    edges: 'حواف',
    exportDone: '✓ تم التنزيل',
    chooseMode: 'اختر وضع الاستخراج:',
    sampled: 'مأخوذة من عينات',
    fullFile: 'الملف كاملاً',
    chars: 'حرف',
    chunks: 'جزء',
    of: 'من',
    eta: 'الوقت المتبقي',
    seconds: 'ثانية',
    merging: 'جارٍ الدمج…',
    preparing: 'تحضير…',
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
const NODE_WIDTH = 180;
const NODE_HEIGHT = 64;

function layoutGraph(data: MindMapData): { nodes: Node[]; edges: Edge[] } {
  const g = new dagre.graphlib.Graph();
  g.setGraph({ rankdir: 'TB', nodesep: 50, ranksep: 70, marginx: 30, marginy: 30 });
  g.setDefaultEdgeLabel(() => ({}));

  for (const node of data.nodes) {
    g.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  }
  for (const edge of data.edges) {
    g.setEdge(edge.source, edge.target);
  }
  dagre.layout(g);

  const nodes: Node[] = data.nodes.map((n) => {
    const pos = g.node(n.id);
    return {
      id: n.id,
      type: 'concept',
      position: {
        x: pos ? pos.x - NODE_WIDTH / 2 : Math.random() * 400,
        y: pos ? pos.y - NODE_HEIGHT / 2 : Math.random() * 400,
      },
      data: { label: n.label, type: n.type },
    };
  });

  const edges: Edge[] = data.edges.map((e, i) => ({
    id: `e${i}`,
    source: e.source,
    target: e.target,
    label: e.label,
    type: 'smoothstep',
    markerEnd: { type: MarkerType.ArrowClosed, color: '#64748b' },
    style: { stroke: '#64748b', strokeWidth: 1.5 },
    labelStyle: { fontSize: 10, fill: '#94a3b8', fontWeight: 600 },
    labelBgStyle: { fill: '#1e293b', fillOpacity: 0.9 },
    labelBgPadding: [6, 3] as [number, number],
    labelBgBorderRadius: 4,
  }));

  return { nodes, edges };
}

export default function MindMap({
  rawHtml,
  locale,
  onNodeClick,
}: {
  rawHtml: string;
  locale: string;
  onNodeClick?: (label: string) => void;
}) {
  const t = UI_LABELS[locale as keyof typeof UI_LABELS] || UI_LABELS.fa;
  const modeLabels = MODE_LABELS[locale as keyof typeof MODE_LABELS] || MODE_LABELS.fa;

  const [data, setData] = useState<MindMapData | null>(null);
  const [mode, setMode] = useState<ExtractMode>('full');
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<ExtractProgress | null>(null);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const flowRef = useRef<HTMLDivElement>(null);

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

  const handleExtract = useCallback(async () => {
    if (!plainText || loading) return;
    setLoading(true);
    setError('');
    setProgress(null);
    try {
      const result = await extractMindMap(plainText, mode, (p) => setProgress(p));
      setData(result);
      const { nodes: ln, edges: le } = layoutGraph(result);

      const withHandlers = ln.map((n) => ({
        ...n,
        data: {
          ...(n.data as any),
          onSelect: () => {
            const label = (n.data as any).label as string;
            onNodeClick?.(label);
          },
        },
      }));
      setNodes(withHandlers);
      setEdges(le);
    } catch (e: any) {
      setError(e.message || 'خطای ناشناخته');
    } finally {
      setLoading(false);
      setProgress(null);
    }
  }, [plainText, loading, mode, onNodeClick, setNodes, setEdges]);

  const handleReset = () => {
    setData(null);
    setError('');
    setProgress(null);
    setNodes([]);
    setEdges([]);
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
      alert('Export failed: ' + e.message);
    }
  };

  const hasKey = typeof window !== 'undefined' && !!getApiKey();

  // ===== No key =====
  if (!hasKey && !data) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-amber-300 bg-amber-50 p-6 text-center dark:border-amber-800 dark:bg-amber-950/40">
        <Key size={28} className="text-amber-500" />
        <p className="text-sm font-semibold text-amber-800 dark:text-amber-200">{t.needKey}</p>
        <a
          href={`/${locale}/settings/`}
          className="mt-2 rounded-md bg-amber-600 px-4 py-2 text-xs font-medium text-white hover:bg-amber-700"
        >
          {t.needKeyBtn} →
        </a>
      </div>
    );
  }

  // ===== Loading =====
  if (loading) {
    const pct = progress && progress.total > 0 ? (progress.current / progress.total) * 100 : 0;
    const isMerging = progress?.phase === 'merging';
    const isPreparing = progress?.phase === 'preparing';

    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
        {isMerging ? (
          <Sparkles size={32} className="animate-pulse text-purple-500" />
        ) : (
          <Loader2 size={32} className="animate-spin text-purple-500" />
        )}

        <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
          {isPreparing ? t.preparing : isMerging ? t.merging : t.extracting}
        </p>

        {progress && progress.total > 1 && (
          <>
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
                    <Clock size={10} />
                    {t.eta}: ~{progress.estimatedSecondsLeft} {t.seconds}
                  </p>
                )}
            </div>
          </>
        )}

        {progress && progress.total <= 1 && progress.message && (
          <p className="text-xs text-slate-500 dark:text-slate-400">{progress.message}</p>
        )}

        <p className="max-w-xs text-[11px] text-slate-400 dark:text-slate-500">
          ممکن است چند دقیقه طول بکشد — لطفاً صبر کنید
        </p>
      </div>
    );
  }

  // ===== Error =====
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

  // ===== Empty (no extraction yet) — with mode selector =====
  if (!data) {
    const sizeK = Math.round(plainText.length / 1000);
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center dark:border-slate-700 dark:bg-slate-900">
        <Sparkles size={32} className="text-purple-500" />
        <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{t.emptyTitle}</p>
        <p className="max-w-xs text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          {t.emptyDesc}
        </p>
        <p className="text-[11px] text-slate-400">
          ({sizeK.toLocaleString('fa-IR')} {t.chars})
        </p>

        {/* Mode selector */}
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

        <button
          onClick={handleExtract}
          disabled={!plainText}
          className="mt-2 flex items-center gap-2 rounded-lg bg-gradient-to-l from-purple-600 to-indigo-600 px-6 py-2.5 text-sm font-medium text-white shadow-lg transition hover:from-purple-700 hover:to-indigo-700 disabled:opacity-50"
        >
          <Sparkles size={14} /> {t.extract}
        </button>
      </div>
    );
  }

  // ===== Success — Show Graph =====
  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <Sparkles size={12} className="text-purple-500" />
          <span className="font-bold text-slate-900 dark:text-white">
            {data.nodes.length} {t.nodes}
          </span>
          <span className="text-slate-400">·</span>
          <span className="font-medium text-slate-600 dark:text-slate-400">
            {data.edges.length} {t.edges}
          </span>
          {data.stats && (
            <>
              <span className="text-slate-400">·</span>
              <span className="text-[10px] text-slate-500">
                {data.stats.wasSampled ? t.sampled : t.fullFile} ({data.stats.processedChunks}/{data.stats.totalChunks} {t.chunks})
              </span>
            </>
          )}
        </div>
        <div className="flex gap-1">
          <button
            onClick={handleExportPng}
            className="flex items-center gap-1 rounded-md bg-blue-600 px-2 py-1 text-[10px] font-medium text-white hover:bg-blue-700"
            title={t.exportPng}
          >
            <Download size={10} /> {t.exportPng}
          </button>
          <button
            onClick={handleReset}
            className="flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-[10px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-300"
            title={t.reset}
          >
            <RotateCcw size={10} /> {t.reset}
          </button>
        </div>
      </div>

      {/* Hint */}
      <div className="mb-2 flex items-center gap-1.5 rounded-md bg-purple-50 px-2 py-1 text-[10px] text-purple-700 dark:bg-purple-950/40 dark:text-purple-300">
        <Info size={10} />
        {t.hint}
      </div>

      {/* Sampled warning */}
      {data?.truncated && data.stats && (
        <div className="mb-2 rounded-md bg-amber-50 px-2 py-1 text-[10px] text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
          ⚠ {t.sampled}: {data.stats.processedChunks} {t.of} {data.stats.totalChunks} {t.chunks}
        </div>
      )}

      {/* Graph */}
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
          minZoom={0.3}
          maxZoom={2}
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