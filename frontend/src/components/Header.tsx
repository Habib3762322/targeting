'use client';

import { useTranslations } from 'next-intl';
import LanguageSwitcher from './LanguageSwitcher';

export default function Header() {
  const t = useTranslations('app');

  return (
    <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3 dark:border-slate-800 dark:bg-slate-950">
      <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">
        {t('title')}
      </h2>
      <div className="flex items-center gap-4">
        <LanguageSwitcher />
        <span className="flex items-center gap-1 text-xs text-green-600">
          <span className="h-2 w-2 rounded-full bg-green-500" />
          {t('connected')}
        </span>
      </div>
    </header>
  );
}