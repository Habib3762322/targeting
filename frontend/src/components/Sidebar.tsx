'use client';

import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/routing';
import { navConfig, NavItem } from '@/lib/nav-config';
import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';

function NavNode({ item, level = 0 }: { item: NavItem; level?: number }) {
  const t = useTranslations('nav');
  const pathname = usePathname();
  const [open, setOpen] = useState(level === 0);
  const hasChildren = !!item.children?.length;
  const isActive = pathname === item.href;

  return (
    <div>
      <div
        className={`flex items-center justify-between rounded-md px-3 py-2 text-sm transition ${
          isActive
            ? 'bg-blue-600 text-white'
            : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
        }`}
        style={{ paddingInlineStart: `${12 + level * 12}px` }}
      >
        <Link href={item.href} className="flex-1">
          {t(item.key)}
        </Link>
        {hasChildren && (
          <button onClick={() => setOpen(!open)} aria-label="toggle">
            {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </button>
        )}
      </div>
      {hasChildren && open && (
        <div className="mt-1 space-y-1">
          {item.children!.map((child) => (
            <NavNode key={child.key} item={child} level={level + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function Sidebar() {
  const t = useTranslations('app');

  return (
    <aside className="flex h-screen w-72 flex-col border-e border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900">
      <div className="border-b border-slate-200 p-4 dark:border-slate-800">
        <h1 className="text-lg font-bold text-slate-900 dark:text-white">
          {t('title')}
        </h1>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {navConfig.map((item) => (
          <NavNode key={item.key} item={item} />
        ))}
      </nav>
    </aside>
  );
}