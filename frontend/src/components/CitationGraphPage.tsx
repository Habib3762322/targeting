'use client';

import { useState, useMemo, useEffect } from 'react';
import {
  Network, Loader2, RefreshCw, AlertCircle, Clock, List,
  GitBranch, ArrowRight, ExternalLink, Search, Info, FileText,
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
  type BuildProgress,
} from '@/lib/citation-graph';

const UI = {
  fa: {
    title: 'گراف استنادی',
    subtitle: 'کشف روابط استنادی بین فایل‌ها (کدام فایل به کدام فایل ارجاع می‌دهد؟)',
    build: 'ساخت گراف استنادی',
    rebuilding: 'در حال بازسازی…',
    extracting: 'در حال اسکن استنادات…',
    noData: 'هنوز گرافی ساخته نشده',
    noDataHint: 'برای کشف استنادات بین فایل‌ها، روی دکمه بالا کلیک کنید',
    listView: 'لیست',
    graphView: 'گراف',
    citations: 'استناد',
    files: 'فایل',
    inbound: 'ورودی',
    outbound: 'خروجی',
    buildTime: 'زمان ساخت',
    seconds: 'ثانیه',
    noResults: 'یافت نشد',
    search: 'جستجوی فایل...',
    selectNode: 'روی یک گره کلیک کنید تا استنادات آن را ببینید',
    outEdges: 'به این فایل‌ها استناد می‌دهد',
    inEdges: 'این فایل‌ها به این فایل استناد می‌دهند',
    noEdges: 'بدون استناد',
    examples: 'نمونه‌های استناد',
    error: 'خطا',
    hint: 'این گراف از الگوی استناد [شماره] در متن فایل‌ها ساخته می‌شود',
  },
  en: {
    title: 'Citation Graph',
    subtitle: 'Discover citation relationships between files (which file cites which?)',
    build: 'Build Citation Graph',
    rebuilding: 'Rebuilding…',
    extracting: 'Scanning citations…',
    noData: 'No graph built yet',
    noDataHint: 'Click the button above to discover citations between files',
    listView: 'List',
    graphView: 'Graph',
    citations: 'citations',
    files: 'files',
    inbound: 'In',
    outbound: 'Out',
    buildTime: 'Build time',
    seconds: 's',
    noResults: 'Not found',
    search: 'Search file...',
    selectNode: 'Click a node to see its citations',
    outEdges: 'Cites these files',
    inEdges: 'Cited by these files',
    noEdges: 'No citations',
    examples: 'Citation examples',
    error: 'Error',
    hint: 'This graph is built from [number] citation patterns in file text',
  },
  ar: {
    title: 'خريطة الاستشهادات',
    subtitle: 'اكتشف علاقات الاستشهاد بين الملفات',
    build: 'بناء خريطة الاستشهادات',
    rebuilding: 'جارٍ إعادة البناء…',
    extracting: 'جارٍ فحص الاستشهادات…',
    noData: 'لم يتم بناء خريطة بعد',
    noDataHint: 'انقر على الزر أعلاه',
    listView: 'قائمة',
    graphView: 'رسم',
    citations: 'استشهاد',
    files: 'ملف',
    inbound: 'وارد',
    outbound: 'صادر',
    buildTime: 'وقت البناء',
    seconds: 'ثانية',
    noResults: 'لا نتائج',
    search: 'ابحث عن ملف...',
    selectNode: 'انقر على عقدة لعرض استشهاداتها',
    outEdges: 'يستشهد بهذه الملفات',
    inEdges: 'يُستشهد بها من هذه الملفات',
    noEdges: 'بدون استشهاد',
    examples: 'أمثلة',
    error: 'خطأ',
    hint: 'هذه الخريطة مبنية على أنماط [رقم] في نص الملفات',
  },
};

function FileNode({ data }: NodeProps) {
  const label = String((data as any).label || '');
  const fileNumber = String((data as any).fileNumber || '');
  const inDeg = Number((data as any).inDegree || 0);
  const outDeg = Number((data as any).outDegree || 0);
  const isSelected = Boolean((data as any).isSelected);
  const isHighImpact = inDeg >= 3;

  return (
    <div
      className={`cursor-pointer rounded-lg border-2 px-2.5 py-1.5 text-xs font-medium shadow-md transition-all ${
        isSelected
          ? 'border-amber-400 bg-amber-500 text-white shadow-amber-500/50'
          : isHighImpact
          ? 'border-purple-500 bg-purple-100 text-purple-900 dark:bg-purple-950 dark:text-purple-100'
          : 'border-blue-400 bg-blue-50 text-blue-900 dark:bg-blue-950 dark:text-blue-100'
      }`}
      style={{ minWidth: 120, maxWidth: 200 }}
      title={`${label} (in:${inDeg} / out:${outDeg})`}
    >
      <Handle type="target" position={Position.Top} className="!h-2 !w-2 !bg-white/60" />
      <div className="mb-0.5 font-mono text-[9px] opacity-80">{fileNumber}</div>
      <div className="leading-snug">
        {label.length > 25 ? label.slice(0, 25) + '…' : label}
      </div>
      <div className="mt-1 flex items-center justify-between gap-1 text-[9px] opacity-90">
        <span>↓{inDeg}</span>
        <span>↑{outDeg}</span>
      </div>
      <Handle type="source" position={Position.Bottom} className="!h-2 !w-2 !bg-white/60" />
    </div>
  );
}

const NODE_TYPES = { file: FileNode };

// Layout ساده — دایره‌ای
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

export default function CitationGraphPage({ locale }: { locale: string }) {
  const t = UI[locale as keyof typeof UI] || UI.fa;

  const [graph, setGraph] = useState<CitationGraph | null>(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<BuildProgress | null>(null);
  const [error, setError] = useState('');
  const [view, setView] = useState<'list' | 'graph'>('graph');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedNode, setSelectedNode] = useState<string | null>(null);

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
    } catch (e: any) {
      setError(e.message || 'خطای ناشناخته');
    } finally {
      setLoading(false);
      setProgress(null);
    }
  };

  const filteredNodes = useMemo(() => {
    if (!graph) return [];
    if (!searchQuery.trim()) return graph.nodes;
    const q = searchQuery.toLowerCase();
    return graph.nodes.filter(
      (n) => n.label.toLowerCase().includes(q) || n.fileNumber.toLowerCase().includes(q)
    );
  }, [graph, searchQuery]);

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
          isSelected: n.id === selectedNode,
        },
      }))
    );

    const visibleEdges = graph.edges.filter(
      (e) => visibleIds.has(e.source) && visibleIds.has(e.target)
    );

    setEdges(
      visibleEdges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        type: 'smoothstep',
        label: e.weight > 1 ? `${e.weight}×` : '',
        style: {
          stroke: '#3b82f6',
          strokeWidth: Math.min(4, 1 + e.weight / 2),
          opacity: 0.7,
        },
        labelStyle: { fontSize: 9, fill: '#94a3b8' },
        labelBgStyle: { fill: '#1e293b', fillOpacity: 0.9 },
        markerEnd: { type: MarkerType.ArrowClosed, color: '#3b82f6' },
      }))
    );
  }, [view, graph, filteredNodes, selectedNode, setNodes, setEdges]);

  // Selected node details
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

  // Loading
  if (loading) {
    const pct = progress && progress.total > 0 ? (progress.current / progress.total) * 100 : 0;
    return (
      <div className="mx-auto max-w-4xl p-6">
        <div className="flex flex-col items-center justify-center gap-4 py-12 text-center">
          <Loader2 size={40} className="animate-spin text-blue-500" />
          <p className="text-base font-bold text-slate-800 dark:text-slate-200">{t.extracting}</p>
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
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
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
                    </tr>
                  </thead>
                  <tbody>
                    {filteredNodes.map((n) => (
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
                      </tr>
                    ))}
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
                onNodeClick={(_, n) => setSelectedNode(n.id)}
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
          {nodeDetails ? (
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
                <div className="mt-2 flex gap-2 text-xs">
                  <span className="rounded bg-amber-100 px-2 py-0.5 font-medium text-amber-700 dark:bg-amber-900 dark:text-amber-300">
                    ↑ {nodeDetails.node.outDegree} {t.outbound}
                  </span>
                  <span className="rounded bg-purple-100 px-2 py-0.5 font-medium text-purple-700 dark:bg-purple-900 dark:text-purple-300">
                    ↓ {nodeDetails.node.inDegree} {t.inbound}
                  </span>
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
                    {nodeDetails.outEdges.map((e) => (
                      <a
                        key={e.id}
                        href={`/${locale}/sources/`}
                        onClick={(ev) => {
                          ev.preventDefault();
                          setSelectedNode(e.target);
                        }}
                        className="block rounded-md border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs transition hover:border-amber-400 hover:bg-amber-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-amber-600 dark:hover:bg-amber-950/40"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="rounded bg-blue-100 px-1.5 py-0.5 font-mono text-[10px] text-blue-700 dark:bg-blue-900 dark:text-blue-300">
                            {e.target}
                          </span>
                          <span className="flex-1 truncate text-slate-700 dark:text-slate-300">
                            {getNodeLabel(e.target)}
                          </span>
                          <span className="rounded bg-amber-100 px-1.5 text-[10px] font-bold text-amber-700 dark:bg-amber-900 dark:text-amber-300">
                            {e.weight}×
                          </span>
                        </div>
                        {e.examples.length > 0 && (
                          <p className="mt-1 truncate text-[10px] italic text-slate-500 dark:text-slate-400">
                            «{e.examples[0].slice(0, 80)}»
                          </p>
                        )}
                      </a>
                    ))}
                  </div>
                )}
              </div>

              {/* In-edges */}
              <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                <h4 className="mb-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                  <ArrowRight size={11} className="inline me-1 text-purple-500 rotate-180" /> {t.inEdges}
                </h4>
                {nodeDetails.inEdges.length === 0 ? (
                  <p className="text-xs text-slate-400">{t.noEdges}</p>
                ) : (
                  <div className="space-y-1.5">
                    {nodeDetails.inEdges.map((e) => (
                      <button
                        key={e.id}
                        onClick={() => setSelectedNode(e.source)}
                        className="block w-full rounded-md border border-slate-200 bg-slate-50 px-2 py-1.5 text-start text-xs transition hover:border-purple-400 hover:bg-purple-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-purple-600 dark:hover:bg-purple-950/40"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="rounded bg-blue-100 px-1.5 py-0.5 font-mono text-[10px] text-blue-700 dark:bg-blue-900 dark:text-blue-300">
                            {e.source}
                          </span>
                          <span className="flex-1 truncate text-slate-700 dark:text-slate-300">
                            {getNodeLabel(e.source)}
                          </span>
                          <span className="rounded bg-purple-100 px-1.5 text-[10px] font-bold text-purple-700 dark:bg-purple-900 dark:text-purple-300">
                            {e.weight}×
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-center dark:border-slate-700 dark:bg-slate-900">
              <Info size={20} className="mx-auto mb-2 text-slate-400" />
              <p className="text-xs text-slate-500 dark:text-slate-400">{t.selectNode}</p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}