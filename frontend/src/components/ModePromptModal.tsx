'use client';

import { useState } from 'react';
import { Sparkles, Zap, Key, Settings, Play, X, Check } from 'lucide-react';

const UI = {
  fa: {
    title: 'انتخاب حالت استفاده',
    subtitle: 'این قابلیت دو حالت دارد — انتخاب با شماست',
    aiTitle: 'حالت AI (DeepSeek)',
    aiDesc: 'پاسخ روان و تحلیل عمیق — نیاز به کلید API',
    aiFeat1: 'پاسخ متنی روان و ترکیب‌شده',
    aiFeat2: 'تحلیل عمیق مفاهیم',
    aiFeat3: 'نیاز به کلید DeepSeek',
    localTitle: 'حالت لوکال (بدون کلید)',
    localDesc: 'فقط از منابع شما استفاده می‌کند — استخراجی، بدون تولید',
    localFeat1: 'متن اصلی از منابع (بدون توهم)',
    localFeat2: 'سریع، رایگان، آفلاین',
    localFeat3: 'بدون نیاز به کلید',
    goSettings: 'رفتن به تنظیمات (کلید)',
    continueLocal: 'ادامه در حالت لوکال',
    remember: 'این انتخاب را به خاطر بسپار',
    close: 'بستن',
  },
  en: {
    title: 'Choose Mode',
    subtitle: 'This feature has two modes — your choice',
    aiTitle: 'AI Mode (DeepSeek)',
    aiDesc: 'Fluent answers and deep analysis — needs API key',
    aiFeat1: 'Fluent composed text',
    aiFeat2: 'Deep concept analysis',
    aiFeat3: 'Needs DeepSeek key',
    localTitle: 'Local Mode (No Key)',
    localDesc: 'Uses only your resources — extractive, no generation',
    localFeat1: 'Original text from sources (no hallucination)',
    localFeat2: 'Fast, free, offline',
    localFeat3: 'No key needed',
    goSettings: 'Go to Settings (Key)',
    continueLocal: 'Continue in Local Mode',
    remember: 'Remember this choice',
    close: 'Close',
  },
  ar: {
    title: 'اختيار الوضع',
    subtitle: 'هذه الميزة لها وضعان — الاختيار لك',
    aiTitle: 'وضع AI (DeepSeek)',
    aiDesc: 'إجابات طليقة وتحليل عميق — يحتاج مفتاح API',
    aiFeat1: 'نص منسق طليق',
    aiFeat2: 'تحليل عميق للمفاهيم',
    aiFeat3: 'يحتاج مفتاح DeepSeek',
    localTitle: 'الوضع المحلي (بدون مفتاح)',
    localDesc: 'يستخدم مصادرك فقط — استخراجي',
    localFeat1: 'النص الأصلي من المصادر (بدون هلوسة)',
    localFeat2: 'سريع، مجاني، بدون إنترنت',
    localFeat3: 'بدون مفتاح',
    goSettings: 'الإعدادات (المفتاح)',
    continueLocal: 'متابعة في الوضع المحلي',
    remember: 'تذكر هذا الاختيار',
    close: 'إغلاق',
  },
};

export type ModeChoice = 'ai' | 'local';

export default function ModePromptModal({
  locale,
  featureName,
  onChoose,
  onClose,
}: {
  locale: string;
  featureName: string;
  onChoose: (mode: ModeChoice, remember: boolean) => void;
  onClose: () => void;
}) {
  const t = UI[locale as keyof typeof UI] || UI.fa;
  const [remember, setRemember] = useState(false);

  const handleAi = () => {
    window.location.href = `/${locale}/settings/`;
  };

  const handleLocal = () => {
    onChoose('local', remember);
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/80 p-3 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-slate-900">
        {/* Header */}
        <div className="relative border-b border-slate-200 bg-gradient-to-l from-blue-50 to-purple-50 p-5 dark:border-slate-800 dark:from-blue-950/50 dark:to-purple-950/50">
          <button
            onClick={onClose}
            className="absolute end-3 top-3 rounded-md p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X size={18} />
          </button>
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
            <Sparkles size={20} className="text-purple-500" />
            {t.title}
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{t.subtitle}</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-500">
            {featureName} — این قابلیت دو حالت دارد
          </p>
        </div>

        {/* Body */}
        <div className="grid gap-4 p-5 md:grid-cols-2">
          {/* AI Card */}
          <div className="rounded-xl border-2 border-purple-200 bg-purple-50/50 p-4 dark:border-purple-800 dark:bg-purple-950/20">
            <div className="mb-2 flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-purple-500 text-white">
                <Sparkles size={16} />
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">{t.aiTitle}</h3>
            </div>
            <p className="mb-3 text-xs text-slate-600 dark:text-slate-400">{t.aiDesc}</p>
            <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
              <li className="flex items-start gap-1.5">
                <Check size={12} className="mt-0.5 shrink-0 text-purple-500" />
                <span>{t.aiFeat1}</span>
              </li>
              <li className="flex items-start gap-1.5">
                <Check size={12} className="mt-0.5 shrink-0 text-purple-500" />
                <span>{t.aiFeat2}</span>
              </li>
              <li className="flex items-start gap-1.5">
                <Key size={12} className="mt-0.5 shrink-0 text-amber-500" />
                <span>{t.aiFeat3}</span>
              </li>
            </ul>
            <button
              onClick={handleAi}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg bg-purple-600 px-3 py-2 text-xs font-medium text-white hover:bg-purple-700"
            >
              <Settings size={12} /> {t.goSettings}
            </button>
          </div>

          {/* Local Card */}
          <div className="rounded-xl border-2 border-emerald-200 bg-emerald-50/50 p-4 dark:border-emerald-800 dark:bg-emerald-950/20">
            <div className="mb-2 flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500 text-white">
                <Zap size={16} />
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">{t.localTitle}</h3>
            </div>
            <p className="mb-3 text-xs text-slate-600 dark:text-slate-400">{t.localDesc}</p>
            <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
              <li className="flex items-start gap-1.5">
                <Check size={12} className="mt-0.5 shrink-0 text-emerald-500" />
                <span>{t.localFeat1}</span>
              </li>
              <li className="flex items-start gap-1.5">
                <Check size={12} className="mt-0.5 shrink-0 text-emerald-500" />
                <span>{t.localFeat2}</span>
              </li>
              <li className="flex items-start gap-1.5">
                <Check size={12} className="mt-0.5 shrink-0 text-emerald-500" />
                <span>{t.localFeat3}</span>
              </li>
            </ul>
            <button
              onClick={handleLocal}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-medium text-white hover:bg-emerald-700"
            >
              <Play size={12} /> {t.continueLocal}
            </button>
          </div>
        </div>

        {/* Remember checkbox */}
        <div className="border-t border-slate-200 bg-slate-50 px-5 py-3 dark:border-slate-800 dark:bg-slate-950">
          <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="h-3.5 w-3.5"
            />
            <span>{t.remember}</span>
          </label>
        </div>
      </div>
    </div>
  );
}