'use client';

import { useEffect, useRef } from 'react';
import { ExternalLink, FileText, X, Quote } from 'lucide-react';

export type ActiveCitation = {
  id: string;
  kind: 'auto' | 'manual';
  number: string;
  label: string;
  folderLabel: string;
  url: string;
  fileName: string;
  x: number;
  y: number;
};

const POPOVER_WIDTH = 340;
const POPOVER_MAX_HEIGHT = 280;

export default function CitationPopover({
  citation,
  onClose,
  onHoverChange,
  locale,
}: {
  citation: ActiveCitation;
  onClose: () => void;
  onHoverChange: (hovering: boolean) => void;
  locale: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  // Adjust position to fit viewport
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.right > window.innerWidth - 10) {
      el.style.left = `${window.innerWidth - POPOVER_WIDTH - 10}px`;
    }
    if (rect.bottom > window.innerHeight - 10) {
      el.style.top = `${Math.max(10, citation.y - rect.height - 16)}px`;
    }
  }, [citation]);

  const handleOpen = () => {
    window.open(citation.url, '_blank', 'noopener,noreferrer');
    onClose();
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(citation.url);
    } catch {}
    onClose();
  };

  return (
    <div
      ref={ref}
      className="fixed z-[70]"
      style={{ left: citation.x, top: citation.y }}
      onMouseEnter={() => onHoverChange(true)}
      onMouseLeave={() => onHoverChange(false)}
    >
      <div
        className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        style={{ width: POPOVER_WIDTH, maxHeight: POPOVER_MAX_HEIGHT }}
      >
        {/* Header */}
        <div className="border-b border-slate-200 bg-gradient-to-l from-blue-50 to-indigo-50 p-3 dark:border-slate-700 dark:from-blue-950/50 dark:to-indigo-950/50">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span
                className={`shrink-0 rounded px-2 py-0.5 font-mono text-xs font-bold ${
                  citation.kind === 'manual'
                    ? 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300'
                    : 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300'
                }`}
              >
                {citation.kind === 'manual' ? '📎 ' : ''}
                {citation.number}
              </span>
              <span className="truncate text-xs font-medium text-slate-700 dark:text-slate-300">
                {citation.kind === 'manual' ? 'ارجاع دستی' : 'ارجاع خودکار'}
              </span>
            </div>
            <button
              onClick={onClose}
              className="shrink-0 rounded p-1 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              <X size={14} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-3">
          <div className="mb-2 flex items-start gap-2">
            <FileText size={14} className="mt-0.5 shrink-0 text-blue-500" />
            <div className="min-w-0">
              <p className="text-sm font-bold leading-snug text-slate-900 dark:text-white">
                {citation.label}
              </p>
              <p className="mt-1 truncate font-mono text-[10px] text-slate-500 dark:text-slate-400" dir="ltr">
                {citation.fileName}
              </p>
            </div>
          </div>

          <div className="mt-3 flex gap-2">
            <button
              onClick={handleOpen}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-md bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-700"
            >
              <ExternalLink size={12} /> باز کردن منبع
            </button>
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              title="کپی لینک"
            >
              <Quote size={12} />
            </button>
          </div>

          <p className="mt-2 text-center text-[10px] text-slate-400 dark:text-slate-500">
            با کلیک روی «باز کردن منبع»، در تب جدید باز می‌شود
          </p>
        </div>
      </div>
    </div>
  );
}