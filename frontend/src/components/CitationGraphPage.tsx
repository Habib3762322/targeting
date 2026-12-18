'use client';

import { useState, useMemo, useEffect } from 'react';
import {
  Network, Loader2, RefreshCw, AlertCircle, Clock, List,
  GitBranch, ArrowRight, ExternalLink, Search, Info, FileText,
  AlertTriangle, X, ArrowLeftRight, Eye,
} from 'lucide-react';
import {
  ReactFlow, Background, Controls,
  useNodesState, useEdgesState, Handle, Position,
  MarkerType, type Node, type Edge, type NodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  buildCitationGraph,
  type CitationGraph,
  type CitationGraphEdge,
  type BuildProgress,
  type ConflictType,
} from '@/lib/citation-graph';

const UI = {
  fa: {
    title: 'گراف استنادی',
    subtitle: 'کشف روابط استنادی و تناقض‌ها بین فایل‌ها',
    build: 'ساخت گراف استنادی',
    rebuilding: 'در حال بازسازی…',
    extracting: 'در حال اسکن استنادات…',
    noData: 'هنوز گرافی ساخته نشده',
    noDataHint: 'برای کشف استنادات و تناقض‌ها، روی دکمه بالا کلیک کنید',
    listView: 'لیست',
    graphView: 'گراف',
    citations: 'استناد',
    conflicts: 'تناقض',
    files: 'فایل',
    inbound: 'ورودی',
    outbound: 'خروجی',
    buildTime: 'زمان ساخت',
    seconds: 'ثانیه',
    noResults: 'یافت نشد',
    search: 'جستجوی فایل...',
    selectNode: 'روی یک گره کلیک کنید تا جزئیات را ببینید',
    outEdges: 'به این فایل‌ها استناد می‌دهد',
    inEdges: 'این فایل‌ها به این فایل استناد می‌دهند',
    noEdges: 'بدون استناد',
    examples: 'نمونه‌های استناد',
    error: 'خطا',
    hint: 'گراف از الگوی [شماره] در متن ساخته می‌شود؛ یال‌های قرمز = تناقض',
    conflictBadge: 'تناقض',
    conflictOut: 'تناقض با',
    conflictIn: 'تناقض از',
    conflictPanel: 'جزئیات تناقض',
    sourceSide: 'این فایل می‌گوید',
    targetSide: 'فایل مقصد می‌گوید',
    conflictType: 'نوع تناقض',
    polarity: 'قطبیت (واژه‌های متضاد)',
    modality: 'وجه (قوی در برابر ضعیف)',
    definition: 'تعریف متفاوت',
    matchedPair: 'واژه‌های متضاد',
    matchedMarkers: 'نشانگرها',
    strongMarker: 'نشانگر قوی',
    weakMarker: 'نشانگر ضعیف',
    close: 'بستن',
    clickEdge: 'روی یال‌های قرمز کلیک کنید تا جزئیات تناقض را ببینید',
    onlyConflicts: 'فقط تناقض‌ها',
    conflictHeat: 'گرمای تناقض',
    noConflicts: 'تناقضی یافت نشد',
    legend: 'راهنما',
    legendNormal: 'استناد عادی',
    legendConflict: 'استناد همراه با تناقض',
    legendHighConflict: 'گره با تناقض زیاد',
  },
  en: {
    title: 'Citation Graph',
    subtitle: 'Discover citation relationships and contradictions between files',
    build: 'Build Citation Graph',
    rebuilding: 'Rebuilding…',
    extracting: 'Scanning citations…',
    noData: 'No graph built yet',
    noDataHint: 'Click the button above to discover citations and contradictions',
    listView: 'List',
    graphView: 'Graph',
    citations: 'citations',
    conflicts: 'conflicts',
    files: 'files',
    inbound: 'In',
    outbound: 'Out',
    buildTime: 'Build time',
    seconds: 's',
    noResults: 'Not found',
    search: 'Search file...',
    selectNode: 'Click a node to see details',
    outEdges: 'Cites these files',
    inEdges: 'Cited by these files',
    noEdges: 'No citations',
    examples: 'Citation examples',
    error: 'Error',
    hint: 'Graph built from [number] patterns; red edges = contradiction',
    conflictBadge: 'Conflict',
    conflictOut: 'Conflicts with',
    conflictIn: 'Conflicts from',
    conflictPanel: 'Contradiction Details',
    sourceSide: 'This file says',
    targetSide: 'Target file says',
    conflictType: 'Conflict type',
    polarity: 'Polarity (opposite terms)',
    modality: 'Modality (strong vs weak)',
    definition: 'Different definition',
    matchedPair: 'Opposite terms',
    matchedMarkers: 'Markers',
    strongMarker: 'Strong marker',
    weakMarker: 'Weak marker',
    close: 'Close',
    clickEdge: 'Click red edges to see contradiction details',
    onlyConflicts: 'Only conflicts',
    conflictHeat: 'Conflict heat',
    noConflicts: 'No conflicts found',
    legend: 'Legend',
    legendNormal: 'Normal citation',
    legendConflict: 'Citation with contradiction',
    legendHighConflict: 'Node with many conflicts',
  },
  ar: {
    title: 'خريطة الاستشهادات',
    subtitle: 'اكتشف علاقات الاستشهاد والتناقضات بين الملفات',
    build: 'بناء خريطة الاستشهادات',
    rebuilding: 'جارٍ إعادة البناء…',
    extracting: 'جارٍ فحص الاستشهادات…',
    noData: 'لم يتم بناء خريطة بعد',
    noDataHint: 'انقر على الزر أعلاه',
    listView: 'قائمة',
    graphView: 'رسم',
    citations: 'استشهاد',
    conflicts: 'تناقض',
    files: 'ملف',
    inbound: 'وارد',
    outbound: 'صادر',
    buildTime: 'وقت البناء',
    seconds: 'ثانية',
    noResults: 'لا نتائج',
    search: 'ابحث عن ملف...',
    selectNode: 'انقر على عقدة لعرض التفاصيل',
    outEdges: 'يستشهد بهذه الملفات',
    inEdges: 'يُستشهد به من هذه الملفات',
    noEdges: 'بدون استشهاد',
    examples: 'أمثلة',
    error: 'خطأ',
    hint: 'الخريطة مبنية على أنماط [رقم]؛ الحواف الحمراء = تناقض',
    conflictBadge: 'تناقض',
    conflictOut: 'يتناقض مع',
    conflictIn: 'تناقض من',
    conflictPanel: 'تفاصيل التناقض',
    sourceSide: 'هذا الملف يقول',
    targetSide: 'الملف الهدف يقول',
    conflictType: 'نوع التناقض',
    polarity: 'قطبية (كلمات متضادة)',
    modality: 'الوجه (قوي مقابل ضعيف)',
    definition: 'تعريف مختلف',
    matchedPair: 'الكلمات المتضادة',
    matchedMarkers: 'العلامات',
    strongMarker: 'علامة قوية',
    weakMarker: 'علامة ضعيفة',
    close: 'إغلاق',
    clickEdge: 'انقر على الحواف الحمراء لرؤية التفاصيل',
    onlyConflicts: 'التناقضات فقط',
    conflictHeat: 'حرارة التناقض',
    noConflicts: 'لا تناقضات',
    legend: 'الأسطورة',
    legendNormal: 'استشهاد عادي',
    legendConflict: 'استشهاد مع تناقض',
    legendHighConflict: 'عقدة بتناقضات كثيرة',
  },
};

function FileNode({ data }: NodeProps) {
  const label = String((data as any).label || '');
  const fileNumber = String((data as any).fileNumber || '');
  const inDeg = Number((data as any).inDegree || 0);
  const outDeg = Number((data as any).outDegree || 0);
  const conflictTotal = Number((data as any).conflictIn || 0) + Number((data as any).conflictOut || 0);
  const isSelected = Boolean((data as any).isSelected);

  // گرمای تناقض: ۰ = عادی، ۱-۲ = زرد، ۳+ = قرمز
  let borderColor = 'border-blue-400 bg-blue-50 dark:bg-blue-950';
  let textColor = 'text-blue-900 dark:text-blue-100';
  if (conflictTotal >= 3) {
    borderColor = 'border-red-500 bg-red-50 dark:bg-red-950';
    textColor = 'text-red-900 dark:text-red-100';
  } else if (conflictTotal >= 1) {
    borderColor = 'border-amber-500 bg-amber-50 dark:bg-amber-950';
    textColor = 'text-amber-900 dark:text-amber-100';
  }
  if (isSelected) {
    borderColor = 'border-amber-400 bg-amber-500';
    textColor = 'text-white';
  }

  return (
    <div
      className={`cursor-pointer rounded-lg border-2 px-2.5 py-1.5 text-xs font-medium shadow-md transition-all ${borderColor} ${textColor}`}
      style={{ minWidth: 120, maxWidth: 200 }}
      title={`${label} (in:${inDeg} / out:${outDeg}) — تناقض: ${conflictTotal}`}
    >
      <Handle type="target" position={Position.Top} className="!h-2 !w-2 !bg-white/60" />
      <div className="mb-0.5 font-mono text-[9px] opacity-80">{fileNumber}</div>
      <div className="leading-snug">
        {label.length > 25 ? label.slice(0, 25) + '…' : label}
      </div>
      <div className="mt-1 flex items-center justify-between gap-1 text-[9px] opacity-90">
        <span>↓{inDeg}</span>
        {conflictTotal > 0 && (
          <span className="rounded bg-red-500 px-1 text-[8px] font-bold text-white">
            ⚠{conflictTotal}
          </span>
        )}
        <span>↑{outDeg}</span>
      </div>
      <Handle type="source" position={Position.Bottom} className="!h-2 !w-2 !bg-white/60" />
    </div>
  );
}

const NODE_TYPES = { file: FileNode };

function circleLayout(nodes: any[]): Map<string, { x: number; y: number }> {
  const map = new Map<string, { x: number; y: number }>();
  const n = Math.max(nodes.length, 1);
  const radius = Math.min(500, 150 + n * 25);
  nodes.forEach((node, i) => {
    const angle = (2 * Math.PI * i) / n - Math.PI / 2;
    map.set(node.id, {
      x: 600 + radius * Math.cos(angle),
      y: 500 + radius * Math.sin(angle),
    });
  });
  return map;
}

const CONFLICT_TYPE_LABELS: Record<ConflictType, keyof typeof UI.fa> = {
  polarity: 'polarity',
  modality: 'modality',
  definition: 'definition',
};

export default function CitationGraphPage({ locale }: { locale: string }) {
  const t = UI[locale as keyof typeof UI] || UI.fa;

  const [graph, setGraph] = useState<CitationGraph | null>(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<BuildProgress | null>(null);
  const [error, setError] = useState('');
  const [view, setView] = useState<'list' | 'graph'>('graph');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [selectedEdge, setSelectedEdge] = useState<CitationGraphEdge | null>(null);
  const [onlyConflicts, setOnlyConflicts] = useState(false);

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);

  const handleBuild = async () => {
    setLoading(true);
    setError('');
    setProgress(null);
    try {
      const g = await buildCitationGraph((p) => setProgress(p));
      setGraph(g);
      setSelectedNode(null);
      setSelectedEdge(null);
    } catch (e: any) {
      setError(e.message || 'خطای ناشناخته');
    } finally {
      setLoading(false);
      setProgress(null);
    }
  };

  const filteredNodes = useMemo(() => {
    if (!graph) return [];
    let list = graph.nodes;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (n) => n.label.toLowerCase().includes(q) || n.fileNumber.toLowerCase().includes(q)
      );
    }
    if (onlyConflicts) {
      list = list.filter((n) => n.conflictIn + n.conflictOut > 0);
    }
    return list;
  }, [graph, searchQuery, onlyConflicts]);

  // Build graph view
  useEffect(() => {
    if (view !== 'graph' || !graph) return;
    const positions = circleLayout(filteredNodes);
    const visibleIds = new Set(filteredNodes.map((n) => n.id));

    setNodes(
      filteredNodes.map((n) => ({
        id: n.id,
        type: 'file',
        position: positions.get(n.id) || { x: 0, y: 0 },
        data: {
          label: n.label,
          fileNumber: n.fileNumber,
          inDegree: n.inDegree,
          outDegree: n.outDegree,
          conflictIn: n.conflictIn,
          conflictOut: n.conflictOut,
          isSelected: n.id === selectedNode,
        },
      }))
    );

    const visibleEdges = graph.edges.filter(
      (e) => visibleIds.has(e.source) && visibleIds.has(e.target)
    );

    setEdges(
      visibleEdges.map((e) => {
        const isConflict = e.relation === 'contradicts';
        return {
          id: e.id,
          source: e.source,
          target: e.target,
          type: 'smoothstep',
          label: isConflict ? `⚠ ${e.conflictCount || 1}` : (e.weight > 1 ? `${e.weight}×` : ''),
          style: isConflict
            ? {
                stroke: '#ef4444',
                strokeWidth: Math.min(4, 1.5 + (e.conflictCount || 1) / 2),
                strokeDasharray: '6 4',
                opacity: 0.95,
              }
            : {
                stroke: '#3b82f6',
                strokeWidth: Math.min(4, 1 + e.weight / 2),
                opacity: 0.7,
              },
          labelStyle: {
            fontSize: 9,
            fill: isConflict ? '#ef4444' : '#94a3b8',
            fontWeight: isConflict ? 700 : 400,
          },
          labelBgStyle: {
            fill: isConflict ? '#fef2f2' : '#1e293b',
            fillOpacity: 0.95,
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: isConflict ? '#ef4444' : '#3b82f6',
          },
        };
      })
    );
  }, [view, graph, filteredNodes, selectedNode, setNodes, setEdges]);

  // Node details
  const nodeDetails = useMemo(() => {
    if (!graph || !selectedNode) return null;
    const node = graph.nodes.find((n) => n.id === selectedNode);
    if (!node) return null;
    const outEdges = graph.edges.filter((e) => e.source === selectedNode);
    const inEdges = graph.edges.filter((e) => e.target === selectedNode);
    return { node, outEdges, inEdges };
  }, [graph, selectedNode]);

  const getNodeLabel = (id: string) => {
    return graph?.nodes.find((n) => n.id === id)?.label || id;
  };

  const getConflictTypeLabel = (type: ConflictType) => {
    const key = CONFLICT_TYPE_LABELS[type];
    return t[key] as string;
  };

  // Loading
  if (loading) {
    const pct = progress && progress.total > 0 ? (progress.current / progress.total) * 100 : 0;
    return (
      <div className="mx-auto max-w-4xl p-6">
        <div className="flex flex-col items-center justify-center gap-4 py-12 text-center">
          <Loader2 size={40} className="animate-spin text-blue-500" />
          <p className="text-base font-bold text-slate-800 dark:text-slate-200">
            {progress?.phase === 'conflicts' ? 'تشخیص تناقض...' : t.extracting}
          </p>
          {progress && (
            <>
              <p className="text-sm text-slate-600 dark:text-slate-400">{progress.message}</p>
              {progress.total > 1 && (
                <div className="w-full max-w-sm">
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="font-bold text-blue-700 dark:text-blue-300">
                      {progress.current} / {progress.total}
                    </span>
                    <span className="text-slate-500">{Math.round(pct)}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div
                      className="h-full rounded-full bg-gradient-to-l from-blue-600 to-indigo-600 transition-all duration-300"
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

  // Error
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

  // Before build
  if (!graph) {
    return (
      <div className="mx-auto max-w-4xl p-6">
        <div className="mb-6">
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
            <GitBranch size={26} className="text-blue-500" />
            {t.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t.subtitle}</p>
        </div>

        <div className="rounded-2xl border-2 border-dashed border-blue-300 bg-gradient-to-br from-blue-50 to-indigo-50 p-12 text-center dark:border-blue-800 dark:from-blue-950/40 dark:to-indigo-950/40">
          <GitBranch size={48} className="mx-auto mb-4 text-blue-500" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">{t.noData}</h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{t.noDataHint}</p>
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
            <Info size={12} /> {t.hint}
          </div>
          <div className="mt-6">
            <button
              onClick={handleBuild}
              className="mx-auto flex items-center gap-2 rounded-lg bg-gradient-to-l from-blue-600 to-indigo-600 px-6 py-3 text-sm font-medium text-white shadow-lg transition hover:from-blue-700 hover:to-indigo-700"
            >
              <GitBranch size={16} /> {t.build}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // After build
  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
            <GitBranch size={26} className="text-blue-500" />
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
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-5">
        <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 dark:border-blue-800 dark:bg-blue-950/40">
          <div className="flex items-center gap-1.5 text-xs font-medium text-blue-700 dark:text-blue-300">
            <FileText size={12} /> {t.files}
          </div>
          <p className="mt-1 text-2xl font-bold text-blue-900 dark:text-blue-100">
            {graph.nodes.length}
          </p>
        </div>
        <div className="rounded-lg border border-indigo-200 bg-indigo-50 p-3 dark:border-indigo-800 dark:bg-indigo-950/40">
          <div className="flex items-center gap-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300">
            <ArrowRight size={12} /> {t.citations}
          </div>
          <p className="mt-1 text-2xl font-bold text-indigo-900 dark:text-indigo-100">
            {graph.totalCitations}
          </p>
        </div>
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 dark:border-red-800 dark:bg-red-950/40">
          <div className="flex items-center gap-1.5 text-xs font-medium text-red-700 dark:text-red-300">
            <AlertTriangle size={12} /> {t.conflicts}
          </div>
          <p className="mt-1 text-2xl font-bold text-red-900 dark:text-red-100">
            {graph.totalConflicts}
          </p>
        </div>
        <div className="rounded-lg border border-purple-200 bg-purple-50 p-3 dark:border-purple-800 dark:bg-purple-950/40">
          <div className="flex items-center gap-1.5 text-xs font-medium text-purple-700 dark:text-purple-300">
            <GitBranch size={12} /> روابط
          </div>
          <p className="mt-1 text-2xl font-bold text-purple-900 dark:text-purple-100">
            {graph.edges.length}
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
            className="w-full rounded-md border border-slate-300 bg-white py-1.5 pe-3 ps-9 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>
        <button
          onClick={() => setOnlyConflicts(!onlyConflicts)}
          className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
            onlyConflicts
              ? 'bg-red-600 text-white'
              : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
          }`}
        >
          <AlertTriangle size={12} /> {t.onlyConflicts}
        </button>
        <div className="flex items-center gap-1 rounded-md border border-slate-300 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
          <button
            onClick={() => setView('list')}
            className={`flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium transition ${
              view === 'list'
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            <List size={12} /> {t.listView}
          </button>
          <button
            onClick={() => setView('graph')}
            className={`flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium transition ${
              view === 'graph'
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            <Network size={12} /> {t.graphView}
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800/50">
        <span className="font-bold text-slate-700 dark:text-slate-300">{t.legend}:</span>
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-6 bg-blue-500" />
          {t.legendNormal}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-6 border-t-2 border-dashed border-red-500" />
          {t.legendConflict}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded border-2 border-red-500 bg-red-100" />
          {t.legendHighConflict}
        </span>
      </div>

      {/* Content */}
      <div className="flex flex-col gap-4 lg:flex-row">
        <div className="min-w-0 flex-1">
          {filteredNodes.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-700 dark:bg-slate-900">
              <p className="text-sm text-slate-500 dark:text-slate-400">{t.noResults}</p>
            </div>
          ) : view === 'list' ? (
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50 dark:bg-slate-950">
                    <tr className="text-xs font-bold text-slate-600 dark:text-slate-400">
                      <th className="px-3 py-2 text-start">{t.files}</th>
                      <th className="px-3 py-2 text-start">{t.outbound}</th>
                      <th className="px-3 py-2 text-start">{t.inbound}</th>
                      <th className="px-3 py-2 text-start">{t.conflicts}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredNodes.map((n) => {
                      const conflictTotal = n.conflictIn + n.conflictOut;
                      return (
                        <tr
                          key={n.id}
                          onClick={() => setSelectedNode(n.id)}
                          className={`cursor-pointer border-t border-slate-100 text-sm transition dark:border-slate-800 ${
                            selectedNode === n.id
                              ? 'bg-amber-50 dark:bg-amber-950/30'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                          }`}
                        >
                          <td className="px-3 py-2">
                            <div className="flex items-center gap-2">
                              <span className="rounded bg-blue-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-blue-700 dark:bg-blue-900 dark:text-blue-300">
                                {n.fileNumber}
                              </span>
                              <span className="font-medium text-slate-900 dark:text-white">
                                {n.label}
                              </span>
                            </div>
                          </td>
                          <td className="px-3 py-2">
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs font-bold text-amber-700 dark:bg-amber-900 dark:text-amber-300">
                              {n.outDegree}
                            </span>
                          </td>
                          <td className="px-3 py-2">
                            <span className="rounded bg-purple-100 px-1.5 py-0.5 text-xs font-bold text-purple-700 dark:bg-purple-900 dark:text-purple-300">
                              {n.inDegree}
                            </span>
                          </td>
                          <td className="px-3 py-2">
                            {conflictTotal > 0 ? (
                              <span
                                className={`rounded px-1.5 py-0.5 text-xs font-bold ${
                                  conflictTotal >= 3
                                    ? 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300'
                                    : 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300'
                                }`}
                              >
                                ⚠ {conflictTotal}
                              </span>
                            ) : (
                              <span className="text-xs text-slate-400">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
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
                onNodeClick={(_, n) => {
                  setSelectedNode(n.id);
                  setSelectedEdge(null);
                }}
                onEdgeClick={(_, e) => {
                  const origEdge = graph.edges.find((x) => x.id === e.id);
                  if (origEdge?.relation === 'contradicts') {
                    setSelectedEdge(origEdge);
                    setSelectedNode(null);
                  }
                }}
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
        <aside className="w-full shrink-0 space-y-3 lg:w-80">
          {selectedEdge ? (
            <>
              <div className="rounded-lg border border-red-300 bg-red-50 p-3 dark:border-red-800 dark:bg-red-950/40">
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-1.5 text-sm font-bold text-red-800 dark:text-red-200">
                    <AlertTriangle size={14} /> {t.conflictPanel}
                  </h3>
                  <button
                    onClick={() => setSelectedEdge(null)}
                    className="rounded p-0.5 text-red-500 hover:bg-red-100 dark:hover:bg-red-900"
                  >
                    <X size={14} />
                  </button>
                </div>
                <p className="mt-1 text-xs text-red-700 dark:text-red-300">
                  {selectedEdge.source} ← {selectedEdge.target}
                </p>
                <p className="mt-1 text-xs font-medium text-red-700 dark:text-red-300">
                  {selectedEdge.conflictCount} {t.conflicts}
                </p>
              </div>

              {selectedEdge.conflictExamples && selectedEdge.conflictExamples.length > 0 && (
                <>
                  {selectedEdge.conflictExamples.map((ex, i) => (
                    <div
                      key={i}
                      className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <span className="rounded bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700 dark:bg-red-900 dark:text-red-300">
                          {getConflictTypeLabel(ex.conflictType)}
                        </span>
                        <span className="text-[10px] text-slate-400">#{i + 1}</span>
                      </div>

                      {ex.matchedPair && (
                        <div className="mb-2 flex items-center gap-1.5 text-[10px]">
                          <span className="rounded bg-blue-100 px-1.5 py-0.5 font-medium text-blue-700 dark:bg-blue-900 dark:text-blue-300">
                            {ex.matchedPair[0]}
                          </span>
                          <ArrowLeftRight size={10} className="text-slate-400" />
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 font-medium text-amber-700 dark:bg-amber-900 dark:text-amber-300">
                            {ex.matchedPair[1]}
                          </span>
                        </div>
                      )}

                      {ex.matchedMarkers && (
                        <div className="mb-2 space-y-1 text-[10px]">
                          <div>
                            <span className="text-slate-500">{t.strongMarker}:</span>{' '}
                            <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-medium text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300">
                              {ex.matchedMarkers.strong}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-500">{t.weakMarker}:</span>{' '}
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 font-medium text-amber-700 dark:bg-amber-900 dark:text-amber-300">
                              {ex.matchedMarkers.weak}
                            </span>
                          </div>
                        </div>
                      )}

                      <div className="space-y-2">
                        <div className="rounded border-s-4 border-blue-400 bg-blue-50 px-2 py-1.5 text-[11px] dark:bg-blue-950/40">
                          <p className="mb-0.5 text-[9px] font-bold text-blue-700 dark:text-blue-300">
                            {t.sourceSide}:
                          </p>
                          <p className="leading-relaxed text-slate-700 dark:text-slate-300">
                            {ex.sourceSnippet}
                          </p>
                        </div>
                        <div className="rounded border-s-4 border-amber-400 bg-amber-50 px-2 py-1.5 text-[11px] dark:bg-amber-950/40">
                          <p className="mb-0.5 text-[9px] font-bold text-amber-700 dark:text-amber-300">
                            {t.targetSide}:
                          </p>
                          <p className="leading-relaxed text-slate-700 dark:text-slate-300">
                            {ex.targetSnippet}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </>
              )}
            </>
          ) : nodeDetails ? (
            <>
              <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950/40">
                <div className="mb-1 flex items-center gap-2">
                  <span className="rounded bg-blue-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-blue-700 dark:bg-blue-900 dark:text-blue-300">
                    {nodeDetails.node.fileNumber}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {nodeDetails.node.label}
                </h3>
                <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                  <span className="rounded bg-amber-100 px-2 py-0.5 font-medium text-amber-700 dark:bg-amber-900 dark:text-amber-300">
                    ↑ {nodeDetails.node.outDegree} {t.outbound}
                  </span>
                  <span className="rounded bg-purple-100 px-2 py-0.5 font-medium text-purple-700 dark:bg-purple-900 dark:text-purple-300">
                    ↓ {nodeDetails.node.inDegree} {t.inbound}
                  </span>
                  {(nodeDetails.node.conflictIn + nodeDetails.node.conflictOut) > 0 && (
                    <span className="rounded bg-red-100 px-2 py-0.5 font-bold text-red-700 dark:bg-red-900 dark:text-red-300">
                      ⚠ {nodeDetails.node.conflictIn + nodeDetails.node.conflictOut} {t.conflicts}
                    </span>
                  )}
                </div>
              </div>

              {/* Out-edges */}
              <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                <h4 className="mb-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                  <ArrowRight size={11} className="inline me-1 text-amber-500" /> {t.outEdges}
                </h4>
                {nodeDetails.outEdges.length === 0 ? (
                  <p className="text-xs text-slate-400">{t.noEdges}</p>
                ) : (
                  <div className="space-y-1.5">
                    {nodeDetails.outEdges.map((e) => {
                      const isConflict = e.relation === 'contradicts';
                      return (
                        <button
                          key={e.id}
                          onClick={() => setSelectedNode(e.target)}
                          className={`block w-full rounded-md border px-2 py-1.5 text-start text-xs transition ${
                            isConflict
                              ? 'border-red-300 bg-red-50 hover:border-red-500 dark:border-red-800 dark:bg-red-950/40'
                              : 'border-slate-200 bg-slate-50 hover:border-amber-400 hover:bg-amber-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-amber-600 dark:hover:bg-amber-950/40'
                          }`}
                        >
                          <div className="flex items-center gap-1.5">
                            {isConflict && (
                              <AlertTriangle size={10} className="text-red-500" />
                            )}
                            <span className="rounded bg-blue-100 px-1.5 py-0.5 font-mono text-[10px] text-blue-700 dark:bg-blue-900 dark:text-blue-300">
                              {e.target}
                            </span>
                            <span className="flex-1 truncate text-slate-700 dark:text-slate-300">
                              {getNodeLabel(e.target)}
                            </span>
                            <span
                              className={`rounded px-1.5 text-[10px] font-bold ${
                                isConflict
                                  ? 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300'
                                  : 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300'
                              }`}
                            >
                              {isConflict ? `⚠${e.conflictCount}` : `${e.weight}×`}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* In-edges */}
              <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                <h4 className="mb-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                  <ArrowRight size={11} className="inline me-1 text-purple-500 rotate-180" />{' '}
                  {t.inEdges}
                </h4>
                {nodeDetails.inEdges.length === 0 ? (
                  <p className="text-xs text-slate-400">{t.noEdges}</p>
                ) : (
                  <div className="space-y-1.5">
                    {nodeDetails.inEdges.map((e) => {
                      const isConflict = e.relation === 'contradicts';
                      return (
                        <button
                          key={e.id}
                          onClick={() => setSelectedNode(e.source)}
                          className={`block w-full rounded-md border px-2 py-1.5 text-start text-xs transition ${
                            isConflict
                              ? 'border-red-300 bg-red-50 hover:border-red-500 dark:border-red-800 dark:bg-red-950/40'
                              : 'border-slate-200 bg-slate-50 hover:border-purple-400 hover:bg-purple-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-purple-600 dark:hover:bg-purple-950/40'
                          }`}
                        >
                          <div className="flex items-center gap-1.5">
                            {isConflict && (
                              <AlertTriangle size={10} className="text-red-500" />
                            )}
                            <span className="rounded bg-blue-100 px-1.5 py-0.5 font-mono text-[10px] text-blue-700 dark:bg-blue-900 dark:text-blue-300">
                              {e.source}
                            </span>
                            <span className="flex-1 truncate text-slate-700 dark:text-slate-300">
                              {getNodeLabel(e.source)}
                            </span>
                            <span
                              className={`rounded px-1.5 text-[10px] font-bold ${
                                isConflict
                                  ? 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300'
                                  : 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300'
                              }`}
                            >
                              {isConflict ? `⚠${e.conflictCount}` : `${e.weight}×`}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-center dark:border-slate-700 dark:bg-slate-900">
              <Info size={20} className="mx-auto mb-2 text-slate-400" />
              <p className="text-xs text-slate-500 dark:text-slate-400">{t.selectNode}</p>
              <p className="mt-2 text-[10px] text-red-500 dark:text-red-400">
                {t.clickEdge}
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}