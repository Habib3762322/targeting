import { Suspense } from 'react';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { Inter, Vazirmatn } from 'next/font/google';
import { routing } from '@/i18n/routing';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const vazirmatn = Vazirmatn({ subsets: ['arabic'], variable: '--font-vazirmatn' });

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

// این کامپوننت async است و داخل Suspense قرار می‌گیرد
async function LocaleShell({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const messages = await getMessages();
  const dir = locale === 'en' ? 'ltr' : 'rtl';
  const fontClass = locale === 'en' ? inter.variable : vazirmatn.variable;

  return (
    <html lang={locale} dir={dir} className={`${fontClass} h-full antialiased`}>
      <body className="min-h-full bg-slate-100 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <NextIntlClientProvider messages={messages}>
          <div className="flex h-screen overflow-hidden">
            <Sidebar />
            <div className="flex flex-1 flex-col overflow-hidden">
              <Header />
              <main className="flex-1 overflow-y-auto p-6">{children}</main>
            </div>
          </div>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}

// Layout بیرونی همگام است و فقط Suspense را برمی‌گرداند
export default function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  return (
    <Suspense fallback={<div>در حال بارگذاری...</div>}>
      <LocaleShell params={params}>{children}</LocaleShell>
    </Suspense>
  );
}