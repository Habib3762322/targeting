'use client';

import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/routing';
import { navConfig, NavItem } from '@/lib/nav-config';
import { useState } from 'react';
import { ChevronDown, Home, FolderOpen, Search, MessageSquare, Link2, Settings } from 'lucide-react';

type CategoryKey = 'dashboard' | 'sources' | 'search' | 'chat' | 'citations' | 'settings';

const TOP_ICONS: Record<CategoryKey, React.ComponentType<{ size?: number; className?: string }>> = {
  dashboard: Home,
  sources: FolderOpen,
  search: Search,
  chat: MessageSquare,
  citations: Link2,
  settings: Settings,
};

const COLORS: Record<CategoryKey, {
  dot: string;
  active: string;
  activeGlow: string;
  hoverBorder: string;
  hoverBg: string;
  iconColor: string;
}> = {
  dashboard: {
    dot: 'bg-blue-500',
    active: 'from-blue-500 to-blue-600',
    activeGlow: 'shadow-blue-500/40',
    hoverBorder: 'hover:border-blue-400',
    hoverBg: 'hover:bg-blue-50 dark:hover:bg-blue-950/40',
    iconColor: 'text-blue-500',
  },
  sources: {
    dot: 'bg-amber-500',
    active: 'from-amber-500 to-orange-600',
    activeGlow: 'shadow-amber-500/40',
    hoverBorder: 'hover:border-amber-400',
    hoverBg: 'hover:bg-amber-50 dark:hover:bg-amber-950/40',
    iconColor: 'text-amber-500',
  },
  search: {
    dot: 'bg-purple-500',
    active: 'from-purple-500 to-violet-600',
    activeGlow: 'shadow-purple-500/40',
    hoverBorder: 'hover:border-purple-400',
    hoverBg: 'hover:bg-purple-50 dark:hover:bg-purple-950/40',
    iconColor: 'text-purple-500',
  },
  chat: {
    dot: 'bg-emerald-500',
    active: 'from-emerald-500 to-teal-600',
    activeGlow: 'shadow-emerald-500/40',
    hoverBorder: 'hover:border-emerald-400',
    hoverBg: 'hover:bg-emerald-50 dark:hover:bg-emerald-950/40',
    iconColor: 'text-emerald-500',
  },
  citations: {
    dot: 'bg-pink-500',
    active: 'from-pink-500 to-rose-600',
    activeGlow: 'shadow-pink-500/40',
    hoverBorder: 'hover:border-pink-400',
    hoverBg: 'hover:bg-pink-50 dark:hover:bg-pink-950/40',
    iconColor: 'text-pink-500',
  },
  settings: {
    dot: 'bg-slate-400',
    active: 'from-slate-600 to-slate-700',
    activeGlow: 'shadow-slate-500/40',
    hoverBorder: 'hover:border-slate-400',
    hoverBg: 'hover:bg-slate-100 dark:hover:bg-slate-800',
    iconColor: 'text-slate-400',
  },
};

function isActiveOrAncestor(item: NavItem, pathname: string): boolean {
  if (item.href === pathname) return true;
  if (item.href !== '/' && pathname.startsWith(item.href + '/')) return true;
  if (item.children) {
    return item.children.some((child) => isActiveOrAncestor(child, pathname));
  }
  return false;
}

function NavNode({
  item,
  level = 0,
  category,
}: {
  item: NavItem;
  level?: number;
  category?: CategoryKey;
}) {
  const t = useTranslations('nav');
  const pathname = usePathname();
  const [open, setOpen] = useState(() => {
    if (!item.children) return false;
    return isActiveOrAncestor(item, pathname);
  });

  const hasChildren = !!item.children?.length;
  const isActive = item.href === '/' ? pathname === '/' : pathname === item.href;
  const currentCategory: CategoryKey = level === 0 ? (item.key as CategoryKey) : (category || 'dashboard');
  const colors = COLORS[currentCategory];
  const TopIcon = level === 0 ? TOP_ICONS[currentCategory] : null;

  const padding =
    level === 0 ? 'px-3 py-2.5' : level === 1 ? 'px-2.5 py-2' : 'px-2 py-1.5';
  const fontSize =
    level === 0 ? 'text-sm font-semibold' : level === 1 ? 'text-[13px] font-medium' : 'text-xs font-medium';
  const marginStart = level * 10;
  const gap = level === 0 ? 'mt-1.5 space-y-1.5' : 'mt-1 space-y-1';

  return (
    <div>
      <div
        className={`group relative flex items-center gap-2 rounded-lg border transition-all duration-200 ${padding} ${fontSize} ${
          isActive
            ? `border-transparent bg-gradient-to-l ${colors.active} text-white shadow-md ${colors.activeGlow}`
            : `border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800/40 dark:text-slate-200 ${colors.hoverBorder} ${colors.hoverBg} hover:shadow-sm`
        }`}
        style={{ marginInlineStart: `${marginStart}px` }}
      >
        <Link href={item.href} className="flex flex-1 items-center gap-2 overflow-hidden">
          {TopIcon ? (
            <TopIcon
              size={level === 0 ? 16 : 13}
              className={isActive ? 'shrink-0 text-white' : `shrink-0 ${colors.iconColor}`}
            />
          ) : (
            <span
              className={`shrink-0 rounded-full transition ${
                isActive ? 'h-2 w-2 bg-white' : `h-1.5 w-1.5 ${colors.dot}`
              }`}
            />
          )}
          <span className="truncate">{t(item.key)}</span>
        </Link>
        {hasChildren && (
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setOpen(!open);
            }}
            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded transition ${
              isActive
                ? 'hover:bg-white/20'
                : 'hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
            aria-label="toggle"
          >
            <ChevronDown
              size={12}
              className={`transition-transform duration-200 ${open ? '' : '-rotate-90'}`}
            />
          </button>
        )}
      </div>
      {hasChildren && open && (
        <div className={`${gap}`}>
          {item.children!.map((child) => (
            <NavNode
              key={child.key}
              item={child}
              level={level + 1}
              category={currentCategory}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function Sidebar() {
  const t = useTranslations('app');

  return (
    <aside className="flex h-screen w-72 flex-col border-e border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950">
      <div className="border-b border-slate-200 p-4 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 shadow-md shadow-blue-500/30">
            <span className="text-sm font-bold text-white">ه</span>
          </div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">
            {t('title')}
          </h1>
        </div>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {navConfig.map((item) => (
          <NavNode key={item.key} item={item} />
        ))}
      </nav>
    </aside>
  );
}