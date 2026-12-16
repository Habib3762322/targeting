'use client';

export type BarItem = {
  label: string;
  value: number;
  maxValue: number;
  color: 'green' | 'amber' | 'red' | 'blue' | 'purple';
  suffix?: string;
};

const COLOR_MAP = {
  green: 'from-emerald-500 to-emerald-600',
  amber: 'from-amber-500 to-amber-600',
  red: 'from-red-500 to-red-600',
  blue: 'from-blue-500 to-blue-600',
  purple: 'from-purple-500 to-purple-600',
};

export default function BarChart({
  items,
  onItemClick,
}: {
  items: BarItem[];
  onItemClick?: (item: BarItem) => void;
}) {
  if (items.length === 0) return null;

  return (
    <div className="space-y-2.5">
      {items.map((item, i) => {
        const pct = item.maxValue > 0 ? (item.value / item.maxValue) * 100 : 0;
        return (
          <div
            key={i}
            onClick={() => onItemClick?.(item)}
            className={onItemClick ? 'cursor-pointer rounded-md p-1 transition hover:bg-slate-50 dark:hover:bg-slate-800' : ''}
          >
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="truncate font-medium text-slate-700 dark:text-slate-300">{item.label}</span>
              <span className="ms-2 shrink-0 font-mono text-[11px] font-bold text-slate-500 dark:text-slate-400">
                {item.value}{item.suffix || ''}
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className={`h-full rounded-full bg-gradient-to-l ${COLOR_MAP[item.color]} transition-all duration-500`}
                style={{ width: `${Math.max(4, pct)}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}