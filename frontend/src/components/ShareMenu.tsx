'use client';

import { useState, useRef, useEffect } from 'react';
import { Share2, Link2, MessageCircle, Send, Mail, QrCode, Quote, Check } from 'lucide-react';
import {
  shareWhatsApp,
  shareTelegram,
  shareEitaa,
  shareNative,
  shareEmail,
  copyToClipboard,
  generateQRCode,
  buildFileUrl,
} from '@/lib/share';
import {
  formatCitation,
  getPreferredFormat,
  setPreferredFormat,
  type CitationFormat,
  type CitationData,
} from '@/lib/citations';

const labels = {
  fa: {
    trigger: 'اشتراک',
    title: 'اشتراک‌گذاری',
    native: 'سیستم',
    copyLink: 'کپی لینک',
    copied: '✓ کپی شد',
    whatsapp: 'واتس‌اپ',
    telegram: 'تلگرام',
    eitaa: 'ایتا',
    email: 'ایمیل',
    qr: 'QR',
    citation: 'کپی ارجاع',
    citationCopied: '✓ ارجاع کپی شد',
    formatHawza: 'حوزوی',
    formatApa: 'APA',
    formatChicago: 'Chicago',
    close: 'بستن',
    scanQr: 'با دوربین موبایل اسکن کنید',
  },
  en: {
    trigger: 'Share',
    title: 'Share',
    native: 'System',
    copyLink: 'Copy link',
    copied: '✓ Copied',
    whatsapp: 'WhatsApp',
    telegram: 'Telegram',
    eitaa: 'Eitaa',
    email: 'Email',
    qr: 'QR',
    citation: 'Copy citation',
    citationCopied: '✓ Copied',
    formatHawza: 'Hawza',
    formatApa: 'APA',
    formatChicago: 'Chicago',
    close: 'Close',
    scanQr: 'Scan with mobile camera',
  },
  ar: {
    trigger: 'مشاركة',
    title: 'مشاركة',
    native: 'النظام',
    copyLink: 'نسخ الرابط',
    copied: '✓ تم النسخ',
    whatsapp: 'واتساب',
    telegram: 'تلغرام',
    eitaa: 'إيتا',
    email: 'بريد',
    qr: 'QR',
    citation: 'نسخ الاستشهاد',
    citationCopied: '✓ تم النسخ',
    formatHawza: 'حوزوي',
    formatApa: 'APA',
    formatChicago: 'Chicago',
    close: 'إغلاق',
    scanQr: 'امسح بكاميرا الجوال',
  },
};

export type ShareContext = {
  locale: string;
  path: string;
  fileNumber: string;
  fileLabel: string;
  fileName: string;
  page?: number;
  highlight?: string;
};

export default function ShareMenu({ context }: { context: ShareContext }) {
  const t = labels[context.locale as keyof typeof labels] || labels.fa;
  const [open, setOpen] = useState(false);
  const [showQR, setShowQR] = useState(false);
  const [qrData, setQrData] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCitation, setCopiedCitation] = useState(false);
  const [citationFormat, setCitationFormatState] = useState<CitationFormat>('hawza');
  const ref = useRef<HTMLDivElement>(null);

  const url = buildFileUrl(context.locale, context.path, context.fileNumber, {
    page: context.page,
    highlight: context.highlight,
  });
  const shareText = `${context.fileLabel} (${context.fileNumber})\n${url}`;

  useEffect(() => {
    setCitationFormatState(getPreferredFormat());
  }, []);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleNative = async () => {
    const ok = await shareNative(context.fileLabel, context.fileLabel, url);
    if (!ok) await handleCopyLink();
    setOpen(false);
  };

  const handleCopyLink = async () => {
    const ok = await copyToClipboard(url);
    if (ok) {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const handleCopyCitation = async () => {
    const data: CitationData = {
      label: context.fileLabel,
      number: context.fileNumber,
      path: context.path,
      fileName: context.fileName,
      page: context.page,
    };
    const citation = formatCitation(citationFormat, data);
    await copyToClipboard(`${citation}\n${url}`);
    setCopiedCitation(true);
    setTimeout(() => setCopiedCitation(false), 2000);
  };

  const handleFormatChange = (format: CitationFormat) => {
    setCitationFormatState(format);
    setPreferredFormat(format);
  };

  const handleQR = async () => {
    setQrData(null);
    setShowQR(true);
    const data = await generateQRCode(url);
    setQrData(data);
  };

  const hasNativeShare = typeof navigator !== 'undefined' && !!navigator.share;

  return (
    <div ref={ref} className="relative inline-block">
      <button
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
          setOpen(!open);
        }}
        className="flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        title={t.trigger}
      >
        <Share2 size={13} /> {t.trigger}
      </button>

      {open && (
        <div
          className="absolute end-0 top-full z-50 mt-1.5 w-72 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="border-b border-slate-200 px-3 py-2 dark:border-slate-700">
            <p className="text-xs font-bold text-slate-900 dark:text-white">{t.title}</p>
            <p className="mt-0.5 truncate text-[10px] text-slate-500 dark:text-slate-400" dir="ltr">
              {url}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-1 p-2">
            {hasNativeShare && (
              <button onClick={handleNative} className="flex flex-col items-center gap-1 rounded-lg p-2 text-[10px] font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800">
                <Share2 size={18} className="text-blue-600" />
                {t.native}
              </button>
            )}
            <button onClick={handleCopyLink} className="flex flex-col items-center gap-1 rounded-lg p-2 text-[10px] font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800">
              {copiedLink ? <Check size={18} className="text-emerald-600" /> : <Link2 size={18} className="text-slate-600" />}
              {copiedLink ? t.copied : t.copyLink}
            </button>
            <button onClick={() => { shareWhatsApp(shareText); setOpen(false); }} className="flex flex-col items-center gap-1 rounded-lg p-2 text-[10px] font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800">
              <MessageCircle size={18} className="text-[#25D366]" />
              {t.whatsapp}
            </button>
            <button onClick={() => { shareTelegram(url, shareText); setOpen(false); }} className="flex flex-col items-center gap-1 rounded-lg p-2 text-[10px] font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800">
              <Send size={18} className="text-[#0088cc]" />
              {t.telegram}
            </button>
            <button onClick={() => { shareEitaa(shareText); setOpen(false); }} className="flex flex-col items-center gap-1 rounded-lg p-2 text-[10px] font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800">
              <Send size={18} className="text-[#ff8c00]" />
              {t.eitaa}
            </button>
            <button onClick={() => { shareEmail(context.fileLabel, shareText); setOpen(false); }} className="flex flex-col items-center gap-1 rounded-lg p-2 text-[10px] font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800">
              <Mail size={18} className="text-slate-600" />
              {t.email}
            </button>
            <button onClick={handleQR} className="flex flex-col items-center gap-1 rounded-lg p-2 text-[10px] font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800">
              <QrCode size={18} className="text-slate-600" />
              {t.qr}
            </button>
          </div>

          <div className="border-t border-slate-200 p-2 dark:border-slate-700">
            <div className="mb-1.5 flex items-center gap-1">
              <span className="shrink-0 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                {t.citation}:
              </span>
              <div className="flex flex-1 gap-0.5">
                {(['hawza', 'apa', 'chicago'] as CitationFormat[]).map((fmt) => {
                  const labelKey = (`format${fmt.charAt(0).toUpperCase()}${fmt.slice(1)}`) as 'formatHawza' | 'formatApa' | 'formatChicago';
                  return (
                    <button
                      key={fmt}
                      onClick={() => handleFormatChange(fmt)}
                      className={`flex-1 rounded px-1 py-0.5 text-[9px] font-medium transition ${
                        citationFormat === fmt
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                      }`}
                    >
                      {t[labelKey]}
                    </button>
                  );
                })}
              </div>
            </div>
            <button
              onClick={handleCopyCitation}
              className="flex w-full items-center justify-center gap-1.5 rounded-md bg-emerald-600 px-2 py-1.5 text-[11px] font-medium text-white hover:bg-emerald-700"
            >
              <Quote size={11} />
              {copiedCitation ? t.citationCopied : t.citation}
            </button>
          </div>
        </div>
      )}

      {showQR && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/80 p-4"
          onClick={() => setShowQR(false)}
        >
          <div
            className="rounded-xl bg-white p-4 text-center shadow-2xl dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="mb-3 text-sm font-bold text-slate-900 dark:text-white">{t.scanQr}</p>
            {qrData ? (
              <img src={qrData} alt="QR" className="mx-auto rounded-lg" width={240} height={240} />
            ) : (
              <div className="flex h-60 w-60 items-center justify-center rounded-lg bg-slate-100 text-slate-400 dark:bg-slate-800">
                …
              </div>
            )}
            <button
              onClick={() => setShowQR(false)}
              className="mt-3 rounded-md bg-slate-800 px-3 py-1.5 text-xs font-medium text-white dark:bg-slate-700"
            >
              {t.close}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}