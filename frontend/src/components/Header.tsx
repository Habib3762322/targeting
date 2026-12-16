'use client';

import { useTranslations } from 'next-intl';
import LanguageDropdown from './LanguageDropdown';
import ThemeCustomizer from './ThemeCustomizer';
import DateBox from './DateBox';
import ZoomControls from './ZoomControls';

export default function Header() {
  const t = useTranslations('app');

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-2.5 shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <div className="flex items-center gap-3">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">{t('title')}</h2>
        <span className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
          {t('connected')}
        </span>
      </div>

      <DateBox />

      <div className="flex items-center gap-2">
        <ZoomControls />
        <ThemeCustomizer />
        <LanguageDropdown />
      </div>
    </header>
  );
}