'use client';

import { useEffect, useState } from 'react';
import { ZoomIn, ZoomOut } from 'lucide-react';

const ZOOM_KEY = 'global_zoom';
const MIN_ZOOM = 70;
const MAX_ZOOM = 150;
const STEP = 10;

export default function ZoomControls() {
  const [zoom, setZoom] = useState(100);

  useEffect(() => {
    const saved = parseInt(localStorage.getItem(ZOOM_KEY) || '100');
    if (!isNaN(saved) && saved >= MIN_ZOOM && saved <= MAX_ZOOM) {
      setZoom(saved);
      document.body.style.zoom = `${saved}%`;
    }
  }, []);

  const applyZoom = (z: number) => {
    const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z));
    setZoom(clamped);
    document.body.style.zoom = `${clamped}%`;
    try {
      localStorage.setItem(ZOOM_KEY, String(clamped));
    } catch {}
  };

  return (
    <div className="hidden items-center gap-0.5 rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-800 sm:flex">
      <button
        onClick={() => applyZoom(zoom - STEP)}
        disabled={zoom <= MIN_ZOOM}
        className="rounded p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30 dark:text-slate-300 dark:hover:bg-slate-700"
        title="کوچک‌تر"
      >
        <ZoomOut size={14} />
      </button>
      <button
        onClick={() => applyZoom(100)}
        className="min-w-[40px] rounded px-1 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
        title="بازنشانی ۱۰۰٪"
      >
        {zoom}%
      </button>
      <button
        onClick={() => applyZoom(zoom + STEP)}
        disabled={zoom >= MAX_ZOOM}
        className="rounded p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30 dark:text-slate-300 dark:hover:bg-slate-700"
        title="بزرگ‌تر"
      >
        <ZoomIn size={14} />
      </button>
    </div>
  );
}