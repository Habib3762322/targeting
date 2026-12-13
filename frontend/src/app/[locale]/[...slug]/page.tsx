import { Suspense } from 'react';
import { setRequestLocale } from 'next-intl/server';
import { navConfig, NavItem } from '@/lib/nav-config';
import SlugContent from '@/components/SlugContent';

function getAllHrefs(items: NavItem[]): string[] {
  const hrefs: string[] = [];
  for (const item of items) {
    if (item.href && item.href !== '/') hrefs.push(item.href);
    if (item.children) hrefs.push(...getAllHrefs(item.children));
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
  return <SlugContent slug={slug} locale={locale} />;
}

export default function SlugPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string[] }>;
}) {
  return (
    <Suspense fallback={<div className="p-8 text-slate-500">…</div>}>
      <SlugLoader params={params} />
    </Suspense>
  );
}