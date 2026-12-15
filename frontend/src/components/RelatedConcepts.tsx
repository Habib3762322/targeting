'use client';

import { Tag } from 'lucide-react';

export default function RelatedConcepts({
  concepts,
  onSelect,
  locale,
}: {
  concepts: Array<{ word: string; count: number }>;
  onSelect: (word: string) => void;
  locale: string;
}) {
  const title =
    locale === 'en' ? 'Related concepts' : locale === 'ar' ? 'مفاهيم مرتبطة' : 'مفاهیم مرتبط';

  if (concepts.length === 0) return null;

  return (
    <div>
      <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
        <Tag size={12} className="text-purple-500" />
        {title}
      </h3>
      <div className="flex flex-wrap gap-1.5">
        {concepts.map((c) => (
          <button
            key={c.word}
            onClick={() => onSelect(c.word)}
            className="group flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 transition hover:border-purple-400 hover:bg-purple-50 hover:text-purple-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-purple-600 dark:hover:bg-purple-950 dark:hover:text-purple-300"
          >
            <span>{c.word}</span>
            <span className="rounded-full bg-slate-200 px-1 text-[9px] text-slate-500 group-hover:bg-purple-200 group-hover:text-purple-800 dark:bg-slate-700 dark:text-slate-400">
              {c.count}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}