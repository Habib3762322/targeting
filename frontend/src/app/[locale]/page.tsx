import { Suspense } from 'react';
import { useTranslations } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';

// ۱) خواندن params و ثبت locale در یک کامپوننت async جداگانه
async function LocaleLoader({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale); // ثبت locale برای ترجمه‌های سرور

  return <DashboardContent />;
}

// ۲) محتوای اصلی داشبورد (client-side برای استفاده از useTranslations)
function DashboardContent() {
  const t = useTranslations('nav');
  return (
    <div>
      <h1 className="text-2xl font-bold">{t('dashboard')}</h1>
      <p className="mt-2 text-slate-600 dark:text-slate-400">
        صفحه داشبورد — کارت‌ها و آمار به‌زودی اضافه می‌شوند.
      </p>
    </div>
  );
}

// ۳) صفحه اصلی که LocaleLoader را در Suspense می‌پیچد
export default function DashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  return (
    <Suspense fallback={<div>در حال بارگذاری...</div>}>
      <LocaleLoader params={params} />
    </Suspense>
  );
}