'use client';

import { useState, useMemo, useRef, useEffect } from 'react';
import {
  Info, X, ExternalLink, FileText, ChevronRight, Search,
  ZoomIn, ZoomOut, Maximize2, Minimize2,
} from 'lucide-react';
import type { TimelineData, TimelineConcept } from '@/lib/timeline-data';
import type { MindMapNodeType } from '@/lib/mindmap';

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

const UI = {
  fa: {
    chunkAxis: 'بخش',
    conceptAxis: 'مفهوم',
    searchConcepts: 'جستجوی مفهوم...',
    zoomIn: 'بزرگ‌تر',
    zoomOut: 'کوچک‌تر',
    reset: 'بازنشانی',
    clickCell: 'روی هر حباب کلیک کنید تا متن chunk را ببینید',
    legend: 'راهنما',
    totalHits: 'مجموع',
    file: 'فایل',
    chunk: 'بخش',
    count: 'تعداد',
    snippet: 'متن chunk',
    openFile: 'باز کردن فایل',
    close: 'بستن',
    windowLabel: 'پنجره',
    chunksUnit: 'chunk',
  },
  en: {
    chunkAxis: 'Chunk',
    conceptAxis: 'Concept',
    searchConcepts: 'Search concept...',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    reset: 'Reset',
    clickCell: 'Click any bubble to see the chunk text',
    legend: 'Legend',
    totalHits: 'Total',
    file: 'File',
    chunk: 'Chunk',
    count: 'Count',
    snippet: 'Chunk text',
    openFile: 'Open file',
    close: 'Close',
    windowLabel: 'Window',
    chunksUnit: 'chunks',
  },
  ar: {
    chunkAxis: 'الجزء',
    conceptAxis: 'المفهوم',
    searchConcepts: 'ابحث...',
    zoomIn: 'تكبير',
    zoomOut: 'تصغير',
    reset: 'إعادة',
    clickCell: 'انقر على أي فقاعة لعرض النص',
    legend: 'الأسطورة',
    totalHits: 'المجموع',
    file: 'ملف',
    chunk: 'جزء',
    count: 'العدد',
    snippet: 'النص',
    openFile: 'فتح',
    close: 'إغلاق',
    windowLabel: 'نافذة',
    chunksUnit: 'أجزاء',
  },
};

type SelectedCell = {
  concept: TimelineConcept;
  cell: TimelineConcept['cells'][0];
};

export default function TimelineView({
  data,
  locale,
}: {
  data: TimelineData;
  locale: string;
}) {
  const t = UI[locale as keyof typeof UI] || UI.fa;

  const [searchQuery, setSearchQuery] = useState('');
  const [zoom, setZoom] = useState(1);
  const [selectedCell, setSelectedCell] = useState<SelectedCell | null>(null);
  const [hoveredCell, setHoveredCell] = useState<{
    concept: TimelineConcept;
    cell: TimelineConcept['cells'][0];
    x: number;
    y: number;
  } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  const filteredConcepts = useMemo(() => {
    if (!searchQuery.trim()) return data.concepts;
    const q = searchQuery.toLowerCase();
    return data.concepts.filter(
      (tc) =>
        tc.concept.label.toLowerCase().includes(q) ||
        tc.concept.id.includes(q)
    );
  }, [data.concepts, searchQuery]);

  // ابعاد SVG
  const svgWidth = 900;
  const svgHeight = 500;
  const margin = { top: 40, right: 30, bottom: 60, left: 180 };
  const chartWidth = svgWidth - margin.left - margin.right;
  const chartHeight = svgHeight - margin.top - margin.bottom;

  const rowHeight = chartHeight / Math.max(filteredConcepts.length, 1);
  const colWidth = chartWidth / Math.max(data.windowsCount, 1);

  // موقعیت X هر پنجره
  const xForChunk = (chunkIdx: number) => {
    const winIdx = Math.floor(chunkIdx / data.windowSize);
    return margin.left + winIdx * colWidth + colWidth / 2;
  };

  // موقعیت Y هر مفهوم
  const yForConcept = (conceptIdx: number) => {
    return margin.top + conceptIdx * rowHeight + rowHeight / 2;
  };

  // اندازه حباب
  const bubbleRadius = (count: number, maxCount: number) => {
    const minR = 3;
    const maxR = Math.min(rowHeight * 0.4, colWidth * 0.3, 20);
    const ratio = maxCount > 0 ? count / maxCount : 0;
    return minR + ratio * (maxR - minR);
  };

  const maxCount = useMemo(() => {
    let m = 0;
    for (const tc of filteredConcepts) {
      for (const cell of tc.cells) {
        if (cell.count > m) m = cell.count;
      }
    }
    return m;
  }, [filteredConcepts]);

  // marks روی X-axis
  const xTicks = useMemo(() => {
    const ticks: Array<{ x: number; label: string }> = [];
    const step = Math.max(1, Math.ceil(data.windowsCount / 10));
    for (let i = 0; i < data.windowsCount; i += step) {
      const chunkIdx = i * data.windowSize;
      ticks.push({
        x: margin.left + i * colWidth + colWidth / 2,
        label: String(chunkIdx + 1),
      });
    }
    return ticks;
  }, [data.windowsCount, data.windowSize, colWidth, margin.left]);

  // مرزهای فایل روی X-axis
  const fileSeparators = useMemo(() => {
    return data.files
      .filter((f, i) => i > 0)
      .map((f) => {
        const winIdx = Math.floor(f.chunkStart / data.windowSize);
        return {
          x: margin.left + winIdx * colWidth,
          label: f.fileLabel,
        };
      });
  }, [data.files, data.windowSize, colWidth, margin.left]);

  return (
    <div className="flex h-full flex-col">
      {/* Toolbar */}
      <div className="mb-2 flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800">
        <div className="relative min-w-[150px] flex-1">
          <Search
            size={12}
            className="absolute start-2 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.searchConcepts}
            className="w-full rounded-md border border-slate-300 bg-white py-1 pe-2 ps-6 text-[11px] focus:border-purple-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>
        <div className="flex items-center gap-0.5 rounded-md border border-slate-300 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900">
          <button
            onClick={() => setZoom(Math.max(0.5, zoom - 0.2))}
            className="rounded p-1 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
            title={t.zoomOut}
          >
            <ZoomOut size={12} />
          </button>
          <button
            onClick={() => setZoom(1)}
            className="min-w-[36px] rounded px-1.5 py-1 text-[10px] font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            onClick={() => setZoom(Math.min(2, zoom + 0.2))}
            className="rounded p-1 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
            title={t.zoomIn}
          >
            <ZoomIn size={12} />
          </button>
        </div>
        <div className="text-[10px] text-slate-500 dark:text-slate-400">
          {data.totalChunks} chunk · {data.windowsCount} {t.windowLabel}
          {data.windowSize > 1 && ` (${data.windowSize} chunk هر پنجره)`}
        </div>
      </div>

      {/* Chart */}
      <div
        ref={containerRef}
        className="relative flex-1 overflow-auto rounded-lg border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-900"
        style={{ minHeight: 400 }}
      >
        {filteredConcepts.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-slate-500">
            {t.searchConcepts}
          </div>
        ) : (
          <svg
            width={svgWidth * zoom}
            height={svgHeight * zoom}
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="block"
          >
            {/* Grid lines (horizontal) */}
            {filteredConcepts.map((_, i) => (
              <line
                key={`row-${i}`}
                x1={margin.left}
                y1={margin.top + i * rowHeight}
                x2={margin.left + chartWidth}
                y2={margin.top + i * rowHeight}
                stroke="#e2e8f0"
                strokeWidth="0.5"
                strokeDasharray="2 2"
                className="dark:stroke-slate-700"
              />
            ))}

            {/* Y-axis labels (concepts) */}
            {filteredConcepts.map((tc, i) => (
              <g key={`label-${tc.concept.id}`}>
                <text
                  x={margin.left - 8}
                  y={margin.top + i * rowHeight + rowHeight / 2 + 4}
                  textAnchor="end"
                  fontSize="11"
                  fontWeight="600"
                  fill={TYPE_HEX[((tc.concept as any).type as MindMapNodeType) || 'concept'] || '#334155'}
                >
                  {tc.concept.label.length > 20
                    ? tc.concept.label.slice(0, 20) + '…'
                    : tc.concept.label}
                </text>
                <text
                  x={margin.left - 8}
                  y={margin.top + i * rowHeight + rowHeight / 2 + 16}
                  textAnchor="end"
                  fontSize="8"
                  fill="#94a3b8"
                >
                  {TYPE_LABELS_FA[((tc.concept as any).type as MindMapNodeType) || 'concept']} · {tc.totalInWindow}
                </text>
              </g>
            ))}

            {/* X-axis line */}
            <line
              x1={margin.left}
              y1={margin.top + chartHeight}
              x2={margin.left + chartWidth}
              y2={margin.top + chartHeight}
              stroke="#64748b"
              strokeWidth="1"
            />

            {/* X-axis ticks */}
            {xTicks.map((tick, i) => (
              <g key={`tick-${i}`}>
                <line
                  x1={tick.x}
                  y1={margin.top + chartHeight}
                  x2={tick.x}
                  y2={margin.top + chartHeight + 6}
                  stroke="#64748b"
                  strokeWidth="1"
                />
                <text
                  x={tick.x}
                  y={margin.top + chartHeight + 18}
                  textAnchor="middle"
                  fontSize="9"
                  fill="#64748b"
                >
                  {tick.label}
                </text>
              </g>
            ))}

            {/* X-axis label */}
            <text
              x={margin.left + chartWidth / 2}
              y={svgHeight - 15}
              textAnchor="middle"
              fontSize="10"
              fontWeight="600"
              fill="#475569"
            >
              {t.chunkAxis} →
            </text>

            {/* File separators */}
            {fileSeparators.map((sep, i) => (
              <g key={`sep-${i}`}>
                <line
                  x1={sep.x}
                  y1={margin.top}
                  x2={sep.x}
                  y2={margin.top + chartHeight}
                  stroke="#f59e0b"
                  strokeWidth="1.5"
                  strokeDasharray="4 3"
                  opacity="0.6"
                />
                <text
                  x={sep.x + 4}
                  y={margin.top - 6}
                  fontSize="8"
                  fontWeight="600"
                  fill="#f59e0b"
                >
                  {sep.label.length > 15 ? sep.label.slice(0, 15) + '…' : sep.label}
                </text>
              </g>
            ))}

            {/* Bubbles (cells) */}
            {filteredConcepts.map((tc, conceptIdx) => (
              <g key={`bubbles-${tc.concept.id}`}>
                {tc.cells.map((cell, ci) => {
                  const cx = xForChunk(cell.chunkIndex);
                  const cy = yForConcept(conceptIdx);
                  const r = bubbleRadius(cell.count, maxCount);
                  const color = TYPE_HEX[((tc.concept as any).type as MindMapNodeType) || 'concept'] || '#3b82f6';
                  const isSelected =
                    selectedCell?.concept.concept.id === tc.concept.id &&
                    selectedCell?.cell.chunkIndex === cell.chunkIndex;
                  return (
                    <g key={ci}>
                      <circle
                        cx={cx}
                        cy={cy}
                        r={r}
                        fill={color}
                        opacity={isSelected ? 1 : 0.6}
                        stroke={isSelected ? '#f59e0b' : 'none'}
                        strokeWidth={isSelected ? 2.5 : 0}
                        className="cursor-pointer transition-opacity"
                        onMouseEnter={(e) => {
                          const rect = (e.target as SVGCircleElement).getBoundingClientRect();
                          setHoveredCell({
                            concept: tc,
                            cell,
                            x: rect.right + 10,
                            y: rect.top,
                          });
                        }}
                        onMouseLeave={() => setHoveredCell(null)}
                        onClick={() => setSelectedCell({ concept: tc, cell })}
                      />
                      {cell.count >= 5 && (
                        <text
                          x={cx}
                          y={cy + 3}
                          textAnchor="middle"
                          fontSize="8"
                          fontWeight="700"
                          fill="#ffffff"
                          pointerEvents="none"
                        >
                          {cell.count}
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            ))}
          </svg>
        )}

        {/* Hover tooltip */}
        {hoveredCell && (
          <div
            className="pointer-events-none fixed z-50 max-w-xs rounded-lg border border-slate-200 bg-white p-2 text-xs shadow-xl dark:border-slate-700 dark:bg-slate-900"
            style={{
              left: Math.min(hoveredCell.x, window.innerWidth - 300),
              top: hoveredCell.y,
            }}
          >
            <p className="font-bold text-slate-900 dark:text-white">
              {hoveredCell.concept.concept.label}
            </p>
            <p className="mt-1 text-[10px] text-slate-500">
              {t.chunk}: {hoveredCell.cell.chunkIndex + 1} · {t.count}: {hoveredCell.cell.count}
            </p>
            <p className="mt-1 text-[10px] text-slate-600 dark:text-slate-400">
              [{hoveredCell.cell.fileNumber}] {hoveredCell.cell.fileLabel}
            </p>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="mt-2 flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-[10px] dark:border-slate-700 dark:bg-slate-800/50">
        <span className="font-bold text-slate-700 dark:text-slate-300">{t.legend}:</span>
        {(Object.keys(TYPE_HEX) as MindMapNodeType[]).map((type) => (
          <span key={type} className="flex items-center gap-1">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: TYPE_HEX[type] }}
            />
            {TYPE_LABELS_FA[type]}
          </span>
        ))}
        <span className="ms-auto text-slate-500 dark:text-slate-400">
          {t.clickCell}
        </span>
      </div>

      {/* Selected cell detail */}
      {selectedCell && (
        <div className="mt-2 rounded-lg border-2 border-amber-300 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950/40">
          <div className="mb-2 flex items-start justify-between gap-2">
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {selectedCell.concept.concept.label}
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                {t.chunk} {selectedCell.cell.chunkIndex + 1} · {t.count}{' '}
                {selectedCell.cell.count} · [{selectedCell.cell.fileNumber}]{' '}
                {selectedCell.cell.fileLabel}
              </p>
            </div>
            <button
              onClick={() => setSelectedCell(null)}
              className="rounded p-0.5 text-slate-500 hover:bg-amber-100 dark:hover:bg-amber-900"
            >
              <X size={14} />
            </button>
          </div>
          <div className="rounded-md bg-white p-2.5 text-xs leading-relaxed text-slate-700 dark:bg-slate-900 dark:text-slate-300">
            {selectedCell.cell.chunkText}
            {selectedCell.cell.chunkText.length >= 200 && '…'}
          </div>
          <a
            href={`/${locale}/${selectedCell.cell.filePath}/?file=${encodeURIComponent(
              selectedCell.cell.fileNumber
            )}&highlight=${encodeURIComponent(selectedCell.concept.concept.label)}`}
            className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
          >
            <ExternalLink size={11} /> {t.openFile}
          </a>
        </div>
      )}
    </div>
  );
}