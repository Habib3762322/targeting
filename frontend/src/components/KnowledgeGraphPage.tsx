'use client';

import { useState, useMemo, useCallback, useEffect } from 'react';
import {
  Network, Loader2, Search, FileText, ExternalLink, Info,
  RefreshCw, List, AlertCircle, Clock, X, Link2,
  Users, BookOpen, GitBranch,
} from 'lucide-react';
import {
  ReactFlow, Background, Controls,
  useNodesState, useEdgesState, Handle, Position,
  MarkerType, type Node, type Edge, type NodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  buildKnowledgeGraph, searchConcepts, getConnectedConcepts,
  type KnowledgeGraph, type KGConcept, type KGEdge, type BuildProgress,
} from '@/lib/kg-engine';
import {
  buildTimelineData, aggregateTimelineWindows, suggestWindowSize,
  type TimelineData,
} from '@/lib/timeline-data';
import TimelineView from './TimelineView';

const UI = {
  fa: {
    title: 'گراف دانش',
    subtitle: 'کشف روابط معنادار بین مفاهیم در همه منابع داشبورد',
    build: 'ساخت گراف دانش',
    rebuilding: 'در حال بازسازی…',
    extracting: 'در حال استخراج…',
    hint: 'این قابلیت کاملاً لوکال است — بدون نیاز به کلید API',
    noData: 'هنوز گرافی ساخته نشده',
    noDataHint: 'برای کشف روابط بین مفاهیم در همه فایل‌ها، روی دکمه بالا کلیک کنید',
    listView: 'لیست',
    graphView: 'گراف',
    search: 'جستجوی مفهوم...',
    allFiles: 'همه فایل‌ها',
    concepts: 'مفهوم',
    edges: 'رابطه',
    files: 'فایل',
    buildTime: 'زمان ساخت',
    seconds: 'ثانیه',
    concept: 'مفهوم',
    count: 'فراوانی',
    filesCount: 'فایل‌ها',
    topFile: 'فایل غالب',
    selectConcept: 'یک مفهوم انتخاب کنید تا جزئیات ببینید',
    occurrencesIn: 'حضور در فایل‌ها',
    relatedConcepts: 'مفاهیم مرتبط',
    openFile: 'باز کردن',
    noResults: 'مفهومی یافت نشد',
    exportJson: 'JSON',
    exportDone: '✓ دانلود شد',
    error: 'خطا',
  },
  en: {
    title: 'Knowledge Graph',
    subtitle: 'Discover meaningful relationships between concepts across all resources',
    build: 'Build Knowledge Graph',
    rebuilding: 'Rebuilding…',
    extracting: 'Extracting…',
    hint: 'This feature is fully local — no API key needed',
    noData: 'No graph built yet',
    noDataHint: 'Click the button above to discover relationships across all files',
    listView: 'List',
    graphView: 'Graph',
    search: 'Search concept...',
    allFiles: 'All files',
    concepts: 'concepts',
    edges: 'edges',
    files: 'files',
    buildTime: 'Build time',
    seconds: 's',
    concept: 'Concept',
    count: 'Count',
    filesCount: 'Files',
    topFile: 'Dominant file',
    selectConcept: 'Select a concept to see details',
    occurrencesIn: 'Occurrences in files',
    relatedConcepts: 'Related concepts',
    openFile: 'Open',
    noResults: 'No concepts found',
    exportJson: 'JSON',
    exportDone: '✓ Downloaded',
    error: 'Error',
  },
  ar: {
    title: 'خريطة المعرفة',
    subtitle: 'اكتشف العلاقات بين المفاهيم في جميع الموارد',
    build: 'بناء خريطة المعرفة',
    rebuilding: 'جارٍ إعادة البناء…',
    extracting: 'جارٍ الاستخراج…',
    hint: 'هذه الميزة محلية بالكامل — بدون مفتاح API',
    noData: 'لم يتم بناء خريطة بعد',
    noDataHint: 'انقر على الزر أعلاه لاكتشاف العلاقات',
    listView: 'قائمة',
    graphView: 'رسم',
    search: 'ابحث عن مفهوم...',
    allFiles: 'جميع الملفات',
    concepts: 'مفهوم',
    edges: 'علاقة',
    files: 'ملف',
    buildTime: 'وقت البناء',
    seconds: 'ثانية',
    concept: 'مفهوم',
    count: 'العدد',
    filesCount: 'الملفات',
    topFile: 'الملف الغالب',
    selectConcept: 'اختر مفهوماً لعرض التفاصيل',
    occurrencesIn: 'الظهور في الملفات',
    relatedConcepts: 'مفاهيم ذات صلة',
    openFile: 'فتح',
    noResults: 'لا مفاهيم',
    exportJson: 'JSON',
    exportDone: '✓ تم التنزيل',
    error: 'خطأ',
  },
};

// ===== Force-directed layout (deterministic — no Math.random) =====
function forceLayout(
  concepts: KGConcept[],
  edges: KGEdge[]
): Map<string, { x: number; y: number }> {
  const positions = new Map<string, { x: number; y: number }>();
  const velocities = new Map<string, { vx: number; vy: number }>();

  // Deterministic initial positions on a circle
  concepts.forEach((c, i) => {
    const angle = (2 * Math.PI * i) / Math.max(concepts.length, 1);
    const r = 250;
    positions.set(c.id, {
      x: 500 + r * Math.cos(angle),
      y: 400 + r * Math.sin(angle),
    });
    velocities.set(c.id, { vx: 0, vy: 0 });
  });

  const iterations = 80;
  const ids = concepts.map((c) => c.id);

  for (let iter = 0; iter < iterations; iter++) {
    // Repulsion between all pairs
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const p1 = positions.get(ids[i])!;
        const p2 = positions.get(ids[j])!;
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const force = 2000 / (dist * dist);
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;
        const v1 = velocities.get(ids[i])!;
        const v2 = velocities.get(ids[j])!;
        v1.vx -= fx;
        v1.vy -= fy;
        v2.vx += fx;
        v2.vy += fy;
      }
    }

    // Attraction along edges
    for (const edge of edges) {
      const p1 = positions.get(edge.source);
      const p2 = positions.get(edge.target);
      if (!p1 || !p2) continue;
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      const force = dist * 0.008;
      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;
      const v1 = velocities.get(edge.source)!;
      const v2 = velocities.get(edge.target)!;
      v1.vx += fx;
      v1.vy += fy;
      v2.vx -= fx;
      v2.vy -= fy;
    }

    // Apply + damping
    for (const c of concepts) {
      const p = positions.get(c.id)!;
      const v = velocities.get(c.id)!;
      v.vx *= 0.75;
      v.vy *= 0.75;
      p.x += v.vx;
      p.y += v.vy;
      p.x = Math.max(60, Math.min(1400, p.x));
      p.y = Math.max(60, Math.min(900, p.y));
    }
  }

  return positions;
}

function ConceptNode({ data }: NodeProps) {
  const label = String((data as any).label || '');
  const count = Number((data as any).count || 0);
  const isSelected = Boolean((data as any).isSelected);
  const isHighlighted = Boolean((data as any).isHighlighted);

  const size = Math.min(70, 36 + count * 2);

  return (
    <div
      className={`flex cursor-pointer flex-col items-center justify-center rounded-full border-2 text-center font-semibold text-white shadow-md transition-all ${
        isSelected
          ? 'border-amber-400 bg-amber-500 shadow-amber-500/50'
          : isHighlighted
          ? 'border-yellow-300 bg-purple-600 shadow-yellow-500/40'
          : 'border-purple-400 bg-purple-500 hover:border-purple-300'
      }`}
      style={{
        width: size,
        height: size,
        padding: 4,
        fontSize: Math.min(11, Math.max(8, size / 6)),
        lineHeight: 1.2,
      }}
      title={`${label} (${count})`}
    >
      <Handle type="target" position={Position.Top} className="!h-1.5 !w-1.5 !bg-white/70" />
      <div style={{ maxWidth: size - 12, overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {label.slice(0, 10)}
        {label.length > 10 ? '…' : ''}
      </div>
      <Handle type="source" position={Position.Bottom} className="!h-1.5 !w-1.5 !bg-white/70" />
    </div>
  );
}

const NODE_TYPES = { concept: ConceptNode };

export default function KnowledgeGraphPage({ locale }: { locale: string }) {
  const t = UI[locale as keyof typeof UI] || UI.fa;

  const [graph, setGraph] = useState<KnowledgeGraph | null>(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<BuildProgress | null>(null);
  const [error, setError] = useState('');

  const [view, setView] = useState<'list' | 'graph' | 'timeline'>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [fileFilter, setFileFilter] = useState('');
  const [selectedConcept, setSelectedConcept] = useState<string | null>(null);
  const [toast, setToast] = useState('');

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [timelineData, setTimelineData] = useState<TimelineData | null>(null);
  const [timelineLoading, setTimelineLoading] = useState(false);

  const handleBuild = async () => {
    setLoading(true);
    setError('');
    setProgress(null);
    try {
      const g = await buildKnowledgeGraph((p) => setProgress(p));
      setGraph(g);
      setSelectedConcept(null);
      setView('list');
    } catch (e: any) {
      setError(e.message || 'خطای ناشناخته');
    } finally {
      setLoading(false);
      setProgress(null);
    }
  };

  const filteredConcepts = useMemo(() => {
    if (!graph) return [];
    let list = searchConcepts(graph, searchQuery);
    if (fileFilter) {
      list = list.filter((c) => c.files.some((f) => f.fileNumber === fileFilter));
    }
    return list;
  }, [graph, searchQuery, fileFilter]);

  const availableFiles = useMemo(() => {
    if (!graph) return [];
    const files = new Map<string, { fileNumber: string; fileLabel: string; count: number }>();
    for (const c of graph.concepts) {
      for (const f of c.files) {
        let x = files.get(f.fileNumber);
        if (!x) {
          x = { fileNumber: f.fileNumber, fileLabel: f.fileLabel, count: 0 };
          files.set(f.fileNumber, x);
        }
        x.count += f.count;
      }
    }
    return Array.from(files.values()).sort((a, b) => b.count - a.count);
  }, [graph]);

  // ===== Build graph view when data/filters change =====
  useEffect(() => {
    if (view !== 'graph' || !graph || filteredConcepts.length === 0) return;

    const visibleIds = new Set(filteredConcepts.map((c) => c.id));
    const visibleEdges = graph.edges.filter(
      (e) => visibleIds.has(e.source) && visibleIds.has(e.target)
    );

    const positions = forceLayout(filteredConcepts, visibleEdges);

    setNodes(
      filteredConcepts.map((c) => ({
        id: c.id,
        type: 'concept',
        position: positions.get(c.id) || { x: 0, y: 0 },
        data: {
          label: c.label,
          count: c.totalCount,
          filesCount: c.files.length,
          isSelected: false,
          isHighlighted:
            searchQuery.trim() !== '' &&
            c.label.toLowerCase().includes(searchQuery.toLowerCase()),
        },
      }))
    );

    setEdges(
      visibleEdges.map((edge) => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        type: 'straight',
        style: {
          stroke: '#8b5cf6',
          strokeWidth: Math.min(4, 1 + edge.weight / 3),
          opacity: 0.4,
        },
        markerEnd: { type: MarkerType.ArrowClosed, color: '#8b5cf6' },
      }))
    );
  }, [view, graph, searchQuery, fileFilter, filteredConcepts, setNodes, setEdges]);

  // ===== Update selection style without rebuilding =====
  useEffect(() => {
    if (view !== 'graph') return;
    setNodes((prev) =>
      prev.map((n) => ({
        ...n,
        data: {
          ...n.data,
          isSelected: n.id === selectedConcept,
        },
      }))
    );
  }, [selectedConcept, view, setNodes]);

  const selectedConceptObj = useMemo(() => {
    if (!selectedConcept || !graph) return null;
    return graph.concepts.find((c) => c.id === selectedConcept) || null;
  }, [selectedConcept, graph]);

  const relatedConcepts = useMemo(() => {
    if (!selectedConcept || !graph) return [];
    return getConnectedConcepts(graph, selectedConcept).slice(0, 10);
  }, [selectedConcept, graph]);

  const buildTimeline = async () => {
    if (!graph || timelineLoading) return;
    setTimelineLoading(true);
    try {
      const windowSize = suggestWindowSize(graph.totalChunks || 100);
      const raw = await buildTimelineData(graph);
      const aggregated = aggregateTimelineWindows(raw, windowSize);
      setTimelineData(aggregated);
    } catch (e: any) {
      alert('خطا در ساخت نمای زمانی: ' + (e.message || 'ناشناخته'));
    } finally {
      setTimelineLoading(false);
    }
  };

  const handleExportJson = () => {
    if (!graph) return;
    const blob = new Blob([JSON.stringify(graph, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `knowledge-graph-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setToast(t.exportDone);
    setTimeout(() => setToast(''), 2000);
  };

  // ===== Loading =====
  if (loading) {
    const pct = progress && progress.total > 0 ? (progress.current / progress.total) * 100 : 0;
    return (
      <div className="mx-auto max-w-4xl p-6">
        <div className="flex flex-col items-center justify-center gap-4 py-12 text-center">
          <Loader2 size={40} className="animate-spin text-purple-500" />
          <p className="text-base font-bold text-slate-800 dark:text-slate-200">
            {t.extracting}
          </p>
          {progress && (
            <>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {progress.message}
              </p>
              {progress.total > 1 && (
                <div className="w-full max-w-sm">
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="font-bold text-purple-700 dark:text-purple-300">
                      {progress.current} / {progress.total}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {Math.round(pct)}%
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div
                      className="h-full rounded-full bg-gradient-to-l from-purple-600 to-indigo-600 transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    );
  }

  // ===== Error =====
  if (error) {
    return (
      <div className="mx-auto max-w-4xl p-6">
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-red-300 bg-red-50 p-12 text-center dark:border-red-800 dark:bg-red-950/40">
          <AlertCircle size={40} className="text-red-500" />
          <p className="text-base font-bold text-red-700 dark:text-red-300">{t.error}</p>
          <p className="max-w-md text-xs text-red-600 dark:text-red-400">{error}</p>
          <button
            onClick={handleBuild}
            className="mt-2 rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
          >
            <RefreshCw size={14} className="inline me-1" /> {t.build}
          </button>
        </div>
      </div>
    );
  }

  // ===== Before build =====
  if (!graph) {
    return (
      <div className="mx-auto max-w-4xl p-6">
        <div className="mb-6">
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
            <Network size={26} className="text-purple-500" />
            {t.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t.subtitle}</p>
        </div>

        <div className="rounded-2xl border-2 border-dashed border-purple-300 bg-gradient-to-br from-purple-50 to-indigo-50 p-12 text-center dark:border-purple-800 dark:from-purple-950/40 dark:to-indigo-950/40">
          <Network size={48} className="mx-auto mb-4 text-purple-500" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">{t.noData}</h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{t.noDataHint}</p>
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
            <Info size={12} /> {t.hint}
          </div>
          <div className="mt-6">
            <button
              onClick={handleBuild}
              className="mx-auto flex items-center gap-2 rounded-lg bg-gradient-to-l from-purple-600 to-indigo-600 px-6 py-3 text-sm font-medium text-white shadow-lg transition hover:from-purple-700 hover:to-indigo-700"
            >
              <Network size={16} /> {t.build}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ===== After build =====
  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
            <Network size={26} className="text-purple-500" />
            {t.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t.subtitle}</p>
        </div>
        <button
          onClick={handleBuild}
          className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <RefreshCw size={14} /> {t.rebuilding}
        </button>
      </div>

      {/* Stats */}
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="rounded-lg border border-purple-200 bg-purple-50 p-3 dark:border-purple-800 dark:bg-purple-950/40">
          <div className="flex items-center gap-1.5 text-xs font-medium text-purple-700 dark:text-purple-300">
            <Network size={12} /> {t.concepts}
          </div>
          <p className="mt-1 text-2xl font-bold text-purple-900 dark:text-purple-100">
            {graph.concepts.length}
          </p>
        </div>
        <div className="rounded-lg border border-indigo-200 bg-indigo-50 p-3 dark:border-indigo-800 dark:bg-indigo-950/40">
          <div className="flex items-center gap-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300">
            <GitBranch size={12} /> {t.edges}
          </div>
          <p className="mt-1 text-2xl font-bold text-indigo-900 dark:text-indigo-100">
            {graph.edges.length}
          </p>
        </div>
        <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 dark:border-blue-800 dark:bg-blue-950/40">
          <div className="flex items-center gap-1.5 text-xs font-medium text-blue-700 dark:text-blue-300">
            <BookOpen size={12} /> {t.files}
          </div>
          <p className="mt-1 text-2xl font-bold text-blue-900 dark:text-blue-100">
            {graph.totalFiles}
          </p>
        </div>
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 dark:border-emerald-800 dark:bg-emerald-950/40">
          <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
            <Clock size={12} /> {t.buildTime}
          </div>
          <p className="mt-1 text-2xl font-bold text-emerald-900 dark:text-emerald-100">
            {(graph.durationMs / 1000).toFixed(1)}
            <span className="text-sm ms-0.5">{t.seconds}</span>
          </p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900">
        <div className="relative min-w-[200px] flex-1">
          <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.search}
            className="w-full rounded-md border border-slate-300 bg-white py-1.5 pe-3 ps-9 text-sm focus:border-purple-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>

        <select
          value={fileFilter}
          onChange={(e) => setFileFilter(e.target.value)}
          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <option value="">{t.allFiles}</option>
          {availableFiles.map((f) => (
            <option key={f.fileNumber} value={f.fileNumber}>
              [{f.fileNumber}] {f.fileLabel.slice(0, 40)}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1 rounded-md border border-slate-300 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
          <button
            onClick={() => setView('list')}
            className={`flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium transition ${
              view === 'list'
                ? 'bg-purple-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            <List size={12} /> {t.listView}
          </button>
          <button
            onClick={() => setView('graph')}
            className={`flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium transition ${
              view === 'graph'
                ? 'bg-purple-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            <Network size={12} /> {t.graphView}
          </button>
          <button
            onClick={() => {
              setView('timeline');
              if (!timelineData && !timelineLoading) buildTimeline();
            }}
            className={`flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium transition ${
              view === 'timeline'
                ? 'bg-purple-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            <Clock size={12} /> {'نمای زمانی'}
          </button>
        </div>

        <button
          onClick={handleExportJson}
          className="rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
        >
          {t.exportJson}
        </button>
      </div>

      {/* Content */}
      <div className="flex flex-col gap-4 lg:flex-row">
        {/* Main */}
        <div className="min-w-0 flex-1">
          {filteredConcepts.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-700 dark:bg-slate-900">
              <p className="text-sm text-slate-500 dark:text-slate-400">{t.noResults}</p>
            </div>
          ) : view === 'list' ? (
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50 dark:bg-slate-950">
                    <tr className="text-xs font-bold text-slate-600 dark:text-slate-400">
                      <th className="px-3 py-2 text-start">{t.concept}</th>
                      <th className="px-3 py-2 text-start">{t.count}</th>
                      <th className="px-3 py-2 text-start">{t.filesCount}</th>
                      <th className="px-3 py-2 text-start">{t.topFile}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredConcepts.map((c, i) => {
                      const isSelected = selectedConcept === c.id;
                      return (
                        <tr
                          key={c.id}
                          onClick={() => setSelectedConcept(c.id)}
                          className={`cursor-pointer border-t border-slate-100 text-sm transition dark:border-slate-800 ${
                            isSelected
                              ? 'bg-amber-50 dark:bg-amber-950/30'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                          }`}
                        >
                          <td className="px-3 py-2">
                            <div className="flex items-center gap-2">
                              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-purple-100 text-[10px] font-bold text-purple-700 dark:bg-purple-900 dark:text-purple-300">
                                {i + 1}
                              </span>
                              <span className="font-medium text-slate-900 dark:text-white">
                                {c.label}
                              </span>
                            </div>
                          </td>
                          <td className="px-3 py-2">
                            <span className="rounded bg-purple-100 px-1.5 py-0.5 text-xs font-bold text-purple-700 dark:bg-purple-900 dark:text-purple-300">
                              {c.totalCount}
                            </span>
                          </td>
                          <td className="px-3 py-2">
                            <span className="text-xs text-slate-600 dark:text-slate-400">
                              {c.files.length}
                            </span>
                          </td>
                          <td className="px-3 py-2">
                            <span className="text-xs text-slate-600 dark:text-slate-400">
                              [{c.files[0]?.fileNumber}]{' '}
                              {c.files[0]?.fileLabel.slice(0, 30)}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : view === 'timeline' ? (
            <div className="rounded-lg border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-900" style={{ minHeight: 600 }}>
              {timelineLoading ? (
                <div className="flex h-96 flex-col items-center justify-center gap-3 text-center">
                  <Loader2 size={32} className="animate-spin text-purple-500" />
                  <p className="text-sm text-slate-600 dark:text-slate-400">در حال ساخت نمای زمانی…</p>
                </div>
              ) : timelineData ? (
                <TimelineView data={timelineData} locale={locale} />
              ) : (
                <div className="flex h-96 flex-col items-center justify-center gap-3 text-center">
                  <Clock size={40} className="text-slate-300" />
                  <p className="text-sm text-slate-500">برای ساخت نمای زمانی، دکمه «نمای زمانی» را دوباره کلیک کنید</p>
                </div>
              )}
            </div>
          ) : (
            <div
              className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-950"
              style={{ height: 600 }}
            >
              <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onNodeClick={(_, n) => setSelectedConcept(n.id)}
                nodeTypes={NODE_TYPES}
                fitView
                fitViewOptions={{ padding: 0.2 }}
                minZoom={0.3}
                maxZoom={2}
                proOptions={{ hideAttribution: true }}
              >
                <Background color="#334155" gap={16} size={1} />
                <Controls className="!bg-white dark:!bg-slate-800 [&_button]:!border-slate-300 dark:[&_button]:!border-slate-600 [&_button]:!bg-white dark:[&_button]:!bg-slate-800 [&_button]:!fill-slate-700 dark:[&_button]:!fill-slate-300" />
              </ReactFlow>
            </div>
          )}
        </div>

        {/* Side panel */}
        <aside className="w-full shrink-0 space-y-3 lg:w-72">
          {selectedConceptObj ? (
            <>
              <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950/40">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {selectedConceptObj.label}
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  {t.count}: <strong>{selectedConceptObj.totalCount}</strong>
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {t.filesCount}: <strong>{selectedConceptObj.files.length}</strong>
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                <h4 className="mb-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                  <FileText size={11} className="inline me-1" /> {t.occurrencesIn}
                </h4>
                <div className="space-y-1.5">
                  {selectedConceptObj.files.map((f) => (
                    <a
                      key={f.fileNumber}
                      href={`/${locale}/${f.filePath}/?file=${encodeURIComponent(f.fileNumber)}`}
                      className="flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs transition hover:border-blue-400 hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-blue-600 dark:hover:bg-blue-950/40"
                    >
                      <span className="rounded bg-blue-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-blue-700 dark:bg-blue-900 dark:text-blue-300">
                        {f.fileNumber}
                      </span>
                      <span className="flex-1 truncate text-slate-700 dark:text-slate-300">
                        {f.fileLabel}
                      </span>
                      <span className="rounded bg-slate-200 px-1 text-[10px] font-bold text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                        {f.count}
                      </span>
                      <ExternalLink size={10} className="text-slate-400" />
                    </a>
                  ))}
                </div>
              </div>

              {relatedConcepts.length > 0 && (
                <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                  <h4 className="mb-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                    <Link2 size={11} className="inline me-1" /> {t.relatedConcepts}
                  </h4>
                  <div className="space-y-1">
                    {relatedConcepts.map(({ concept, weight }) => (
                      <button
                        key={concept.id}
                        onClick={() => setSelectedConcept(concept.id)}
                        className="flex w-full items-center gap-2 rounded-md px-2 py-1 text-xs transition hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <span className="flex-1 truncate text-start text-slate-700 dark:text-slate-300">
                          {concept.label}
                        </span>
                        <span className="rounded bg-purple-100 px-1.5 text-[10px] font-bold text-purple-700 dark:bg-purple-900 dark:text-purple-300">
                          {weight}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-center dark:border-slate-700 dark:bg-slate-900">
              <Info size={20} className="mx-auto mb-2 text-slate-400" />
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.selectConcept}
              </p>
            </div>
          )}
        </aside>
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}