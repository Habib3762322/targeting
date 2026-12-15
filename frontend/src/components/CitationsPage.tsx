'use client';

import { useEffect, useState } from 'react';
import { getAllCitations, deleteCitation, type Citation } from '@/lib/citations-db';
import { ExternalLink, Trash2, FileText, FileDown, Quote, Layers } from 'lucide-react';

const UI_LABELS = {
  fa: {
    title: 'ارجاعات',
    subtitle: 'مدیریت ارجاعات دستی ایجادشده',
    empty: 'هنوز ارجاعی ایجاد نشده',
    emptyHint: 'در فایل‌ها، متن را انتخاب کنید و از منوی راست‌کلیک «افزودن ارجاع» را بزنید',
    from: 'منبع',
    to: 'ارجاع به',
    delete: 'حذف',
    confirmDelete: 'این ارجاع حذف شود؟',
    exportWord: 'خروجی Word',
    total: 'کل',
    files: 'فایل مبدأ',
    manual: 'دستی',
  },
  en: {
    title: 'Citations',
    subtitle: 'Manage created manual citations',
    empty: 'No citations yet',
    emptyHint: 'Select text in a file and use right-click → "Add citation"',
    from: 'Source',
    to: 'Cites',
    delete: 'Delete',
    confirmDelete: 'Delete this citation?',
    exportWord: 'Export Word',
    total: 'total',
    files: 'source files',
    manual: 'manual',
  },
  ar: {
    title: 'الاستشهادات',
    subtitle: 'إدارة الاستشهادات اليدوية',
    empty: 'لا توجد استشهادات بعد',
    emptyHint: 'حدد نصاً واستخدم «إضافة استشهاد»',
    from: 'المصدر',
    to: 'يشير إلى',
    delete: 'حذف',
    confirmDelete: 'حذف هذا الاستشهاد؟',
    exportWord: 'تصدير Word',
    total: 'المجموع',
    files: 'ملفات المصدر',
    manual: 'يدوي',
  },
};

export default function CitationsPage({ locale }: { locale: string }) {
  const t = UI_LABELS[locale as keyof typeof UI_LABELS] || UI_LABELS.fa;
  const [citations, setCitations] = useState<Citation[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    setCitations(await getAllCitations());
    setLoading(false);
  };

  useEffect(() => {
    refresh();
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm(t.confirmDelete)) return;
    await deleteCitation(id);
    await refresh();
  };

  const handleExportWord = () => {
    const groups: Record<string, Citation[]> = {};
    for (const c of citations) {
      const key = c.sourceFilePath;
      if (!groups[key]) groups[key] = [];
      groups[key].push(c);
    }

    const groupsHtml = Object.entries(groups)
      .map(
        ([path, list]) => `
<div class="group">
  <h2>${list[0].sourceFileId} — ${path}</h2>
  ${list
    .map(
      (c) => `
  <div class="citation">
    <div class="quote">«${c.sourceText.slice(0, 300)}${c.sourceText.length > 300 ? '…' : ''}»</div>
    <div class="target">↪ ${c.targetLabel} <span class="code">(${c.targetFileNumber})</span></div>
  </div>`
    )
    .join('')}
</div>`
      )
      .join('');

    const html = `
<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
<head><meta charset="utf-8"><title>گزارش ارجاعات</title>
<style>
  body { font-family: Tahoma, Arial, sans-serif; direction: rtl; line-height: 1.8; color: #0f172a; }
  h1 { color: #1e40af; border-bottom: 3px solid #3b82f6; padding-bottom: 10px; }
  h2 { color: #1e3a8a; font-size: 15px; margin-top: 24px; border-bottom: 1px solid #cbd5e1; padding-bottom: 6px; }
  .group { margin: 20px 0; }
  .citation { margin: 10px 0; padding: 10px 14px; background: #f8fafc; border-left: 4px solid #6366f1; }
  .quote { font-style: italic; color: #334155; margin-bottom: 6px; }
  .target { color: #1e40af; font-size: 13px; }
  .code { font-family: Consolas, monospace; background: #dbeafe; padding: 1px 6px; border-radius: 3px; font-size: 12px; }
  .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #e2e8f0; color: #94a3b8; font-size: 11px; text-align: center; }
</style></head>
<body>
<h1>📎 گزارش ارجاعات دستی</h1>
<div style="color: #64748b; font-size: 13px; margin-bottom: 20px;">تعداد کل: ${citations.length} ارجاع</div>
${groupsHtml}
<div class="footer">تولید شده توسط داشبورد «هدفمندی فقه و قضا» · targeting.r2sh.ir</div>
</body></html>`;

    const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `citations-report-${Date.now()}.doc`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const grouped = citations.reduce((acc, c) => {
    const key = c.sourceFilePath;
    if (!acc[key]) acc[key] = { label: c.sourceFileId, list: [] as Citation[] };
    acc[key].list.push(c);
    return acc;
  }, {} as Record<string, { label: string; list: Citation[] }>);

  const uniqueSources = Object.keys(grouped).length;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
            <Quote size={24} className="text-purple-500" />
            {t.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t.subtitle}</p>
        </div>
        {citations.length > 0 && (
          <button
            onClick={handleExportWord}
            className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700"
          >
            <FileDown size={14} /> {t.exportWord}
          </button>
        )}
      </div>

      {citations.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900">
            <Quote size={12} className="text-purple-500" />
            <span className="font-bold text-slate-900 dark:text-white">{citations.length}</span>
            <span className="text-slate-500 dark:text-slate-400">{t.total}</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900">
            <Layers size={12} className="text-blue-500" />
            <span className="font-bold text-slate-900 dark:text-white">{uniqueSources}</span>
            <span className="text-slate-500 dark:text-slate-400">{t.files}</span>
          </div>
        </div>
      )}

      {loading && <div className="p-8 text-center text-slate-500">…</div>}

      {!loading && citations.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <Quote size={40} className="mx-auto mb-3 text-slate-300 dark:text-slate-600" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">{t.empty}</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{t.emptyHint}</p>
        </div>
      )}

      {citations.length > 0 && (
        <div className="space-y-4">
          {Object.entries(grouped).map(([path, { label, list }]) => (
            <div
              key={path}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-950">
                <span className="rounded bg-blue-100 px-2 py-0.5 font-mono text-xs font-bold text-blue-700 dark:bg-blue-900 dark:text-blue-300">
                  {label}
                </span>
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">{path}</span>
                <span className="ms-auto rounded bg-purple-100 px-2 py-0.5 text-[10px] font-medium text-purple-700 dark:bg-purple-900 dark:text-purple-300">
                  {list.length} {t.manual}
                </span>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {list.map((c) => (
                  <div key={c.id} className="p-4">
                    <div className="mb-2 rounded-lg border-s-4 border-amber-400 bg-amber-50 px-3 py-2 text-xs italic text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                      «{c.sourceText.slice(0, 200)}
                      {c.sourceText.length > 200 ? '…' : ''}»
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2 text-xs">
                        <span className="text-slate-400">→</span>
                        <span className="rounded bg-blue-100 px-2 py-0.5 font-mono text-[10px] font-medium text-blue-700 dark:bg-blue-900 dark:text-blue-300">
                          {c.targetFileNumber}
                        </span>
                        <span className="truncate font-semibold text-slate-800 dark:text-slate-200">
                          {c.targetLabel}
                        </span>
                      </div>
                      <div className="flex shrink-0 gap-1.5">
                        <a
                          href={`/${locale}/${c.targetFilePath}/?file=${encodeURIComponent(c.targetFileNumber)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 rounded-md bg-blue-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-blue-700"
                        >
                          <ExternalLink size={10} /> باز کردن
                        </a>
                        <button
                          onClick={() => handleDelete(c.id)}
                          className="flex items-center gap-1 rounded-md border border-red-300 bg-white px-2.5 py-1 text-[11px] font-medium text-red-600 hover:bg-red-50 dark:border-red-800 dark:bg-slate-800 dark:text-red-400"
                        >
                          <Trash2 size={10} /> {t.delete}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}