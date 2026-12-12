import { Suspense } from 'react';
import { setRequestLocale } from 'next-intl/server';
import { navConfig, NavItem } from '@/lib/nav-config';

export const instant = false;

function getAllHrefs(items: NavItem[]): string[] {
  const hrefs: string[] = [];
  for (const item of items) {
    if (item.href && item.href !== '/') {
      hrefs.push(item.href);
    }
    if (item.children) {
      hrefs.push(...getAllHrefs(item.children));
    }
  }
  return hrefs;
}

export function generateStaticParams() {
  const allHrefs = getAllHrefs(navConfig);
  const params: { slug: string[] }[] = [];
  const seen = new Set<string>();

  for (const href of allHrefs) {
    const segments = href.split('/').filter(Boolean);
    if (segments.length === 0) continue;
    const key = segments.join('/');
    if (seen.has(key)) continue;
    seen.add(key);
    params.push({ slug: segments });
  }

  return params;
}

async function SlugLoader({
  params,
}: {
  params: Promise<{ locale: string; slug: string[] }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  return <PlaceholderContent slug={slug} locale={locale} />;
}

function PlaceholderContent({ slug, locale }: { slug: string[]; locale: string }) {
  const labels: Record<string, { title: string; desc: string; hint: string }> = {
    fa: {
      title: 'این صفحه در حال آماده‌سازی است',
      desc: 'در فاز بعدی، لیست فایل‌های این بخش با شماره و برچسب نمایش داده می‌شود.',
      hint: 'مسیر:',
    },
    en: {
      title: 'This page is under construction',
      desc: 'In the next phase, the file list with numbers and labels will be shown.',
      hint: 'Path:',
    },
    ar: {
      title: 'هذه الصفحة قيد الإنشاء',
      desc: 'في المرحلة التالية، سيتم عرض قائمة الملفات مع الأرقام والعلامات.',
      hint: 'المسار:',
    },
  };
  const label = labels[locale] || labels.fa;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{label.title}</h1>
      <p className="mt-2 text-slate-600 dark:text-slate-400">{label.desc}</p>
      <p className="mt-4 text-sm text-slate-500 dark:text-slate-500">
        {label.hint}{' '}
        <span
          className="inline-block rounded bg-slate-100 px-3 py-1 font-mono text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300"
          dir="ltr"
        >
          /{slug.join('/')}
        </span>
      </p>
    </div>
  );
}

export default function SlugPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string[] }>;
}) {
  return (
    <Suspense fallback={<div className="p-8 text-slate-500">...</div>}>
      <SlugLoader params={params} />
    </Suspense>
  );
}