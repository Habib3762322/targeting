'use client';

import { useEffect, useState } from 'react';
import { loadManifest, formatBytes, type ManifestFolder } from '@/lib/manifest';
import ShareMenu from './ShareMenu';

const labels = {
  fa: {
    notFound: 'هیچ فایلی در این بخش ثبت نشده است.',
    files: 'فایل',
    preview: 'پیش‌نمایش',
    download: 'دانلود',
    copyLink: 'کپی لینک',
    copied: '✓ کپی شد',
    wordDoc: 'سند Word',
  },
  en: {
    notFound: 'No files registered.',
    files: 'files',
    preview: 'Preview',
    download: 'Download',
    copyLink: 'Copy link',
    copied: '✓ Copied',
    wordDoc: 'Word Document',
  },
  ar: {
    notFound: 'لا توجد ملفات.',
    files: 'ملف',
    preview: 'معاينة',
    download: 'تحميل',
    copyLink: 'نسخ الرابط',
    copied: '✓ تم النسخ',
    wordDoc: 'مستند Word',
  },
};

function DocIcon({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
    </svg>
  );
}

export default function FileList({
  path,
  locale,
  onPreview,
}: {
  path: string;
  locale: string;
  onPreview: (fileId: string) => void;
}) {
  const [folder, setFolder] = useState<ManifestFolder | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState<string | null>(null);
  const t = labels[locale as keyof typeof labels] || labels.fa;

  useEffect(() => {
    loadManifest().then((m) => {
      setFolder(m[path] || null);
      setLoading(false);
    });
  }, [path]);

  const handleCopy = async (fileNumber: string) => {
    const url = new URL(window.location.href);
    url.searchParams.set('file', fileNumber);
    try {
      await navigator.clipboard.writeText(url.toString());
      setCopied(fileNumber);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      alert(url.toString());
    }
  };

  if (loading) return <div className="p-8 text-center text-slate-500">…</div>;

  if (!folder || folder.files.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-slate-900">
        <p className="text-slate-600 dark:text-slate-400">{t.notFound}</p>
        <p
          className="mt-3 inline-block rounded bg-slate-100 px-3 py-1 font-mono text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-400"
          dir="ltr"
        >
          /{path}
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <span className="inline-block rounded bg-blue-100 px-2.5 py-1 font-mono text-xs font-medium text-blue-700 dark:bg-blue-900 dark:text-blue-300">
          {folder.folder}
        </span>
        <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{folder.label}</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {folder.files.length} {t.files}
        </p>
      </div>

      <ul className="grid gap-4 md:grid-cols-2">
        {folder.files.map((f) => (
          <li
            key={f.number + f.fileName}
            className="group relative overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-all hover:border-blue-400 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-600"
          >
            <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-gradient-to-br from-blue-500/10 to-transparent" />
            <div className="relative p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-600 dark:bg-blue-900 dark:text-blue-300">
                  <DocIcon />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {f.number}
                    </span>
                    <span className="rounded bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-900 dark:text-blue-300">
                      {f.type.toUpperCase()}
                    </span>
                  </div>
                  <h3 className="mt-2 text-base font-semibold leading-snug text-slate-900 dark:text-white">
                    {f.label}
                  </h3>
                  <p
                    className="mt-1 truncate font-mono text-xs text-slate-500 dark:text-slate-400"
                    dir="ltr"
                    title={f.fileName}
                  >
                    {f.fileName}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                <span>{t.wordDoc}</span>
                <span>•</span>
                <span>{formatBytes(f.sizeBytes)}</span>
                <span>•</span>
                <span>{f.language.toUpperCase()}</span>
                {f.addedAt && (
                  <>
                    <span>•</span>
                    <span>{f.addedAt}</span>
                  </>
                )}
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  onClick={() => onPreview(f.number)}
                  className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                  {t.preview}
                </button>
                <a
                  href={f.url}
                  download
                  className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" y1="15" x2="12" y2="3" />
                  </svg>
                  {t.download}
                </a>
                <button
                  onClick={() => handleCopy(f.number)}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {copied === f.number ? t.copied : t.copyLink}
                </button>
                <ShareMenu
                  context={{
                    locale,
                    path,
                    fileNumber: f.number,
                    fileLabel: f.label,
                    fileName: f.fileName,
                  }}
                />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}