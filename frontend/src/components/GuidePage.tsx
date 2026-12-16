'use client';

import { useState } from 'react';
import {
  BookOpen, ListChecks, Languages, Palette, FolderOpen, FileText, MessageSquare,
  Search, GitBranch, GitCompare, Quote, StickyNote, Share2, Database, Settings,
  ZoomIn, Key, CheckCircle2, ArrowLeft,
} from 'lucide-react';

const FEATURES = {
  fa: [
    { icon: Languages, title: 'سه‌زبانه', desc: 'فارسی، English، العربية — با پشتیبانی خودکار RTL/LTR و فونت مخصوص هر زبان. تغییر زبان از منوی کشویی هدر.' },
    { icon: Palette, title: 'تم‌های متنوع', desc: 'حالت تیره (پیش‌فرض)، روشن، و ۶ رنگ اصلی قابل انتخاب (آبی، بنفش، سبز، کهربایی، صورتی، فیروزه‌ای).' },
    { icon: ZoomIn, title: 'زوم سراسری', desc: 'کنترل زوم (۷۰٪ تا ۱۵۰٪) در هدر — در همه صفحات و پنجره‌ها اعمال می‌شود.' },
    { icon: FolderOpen, title: 'کتابخانه سازمان‌یافته', desc: '۴ دسته اصلی و ۸۰+ زیرشاخه بر اساس شماره‌گذاری استاد راهنما (مثل 1-4-5-1-1).' },
    { icon: FileText, title: 'پیش‌نمایش فایل', desc: 'نمایش فایل‌های Word در یک پنجره تمام‌صفحه با ۵ تب: گفتگو، یادداشت، نقشه ذهنی، رهگیری، مقایسه.' },
    { icon: Search, title: 'جستجوی پیشرفته', desc: 'جستجوی معنایی، کلیدواژه، و هیبرید با pagination (۲۰ نتیجه در هر صفحه) و خروجی Word.' },
    { icon: GitBranch, title: 'رهگیری مفهوم', desc: 'جستجوی یک مفهوم در چند فایل منتخب با درصد مشابهت، گروه‌بندی بر اساس نویسنده، نمودار فراوانی، و مفاهیم مرتبط.' },
    { icon: MessageSquare, title: 'دستیار AI (نیاز به کلید)', desc: 'چت با متن فایل با DeepSeek — با streaming و ارجاعات. نیاز به کلید API در تنظیمات.' },
    { icon: Database, title: 'چت با منابع (RAG) (نیاز به کلید)', desc: 'پاسخ فقط بر اساس منابع داشبورد — نه دانش عمومی. سه حالت: سریع، متعادل، کامل. ذخیره تاریخچه در IndexedDB.' },
    { icon: CheckCircle2, title: 'نقشه ذهنی (نیاز به کلید)', desc: 'استخراج خودکار مفاهیم و روابط از فایل با DeepSeek. گراف تعاملی با zoom، drag، خروجی PNG.' },
    { icon: GitCompare, title: 'مقایسه دو فایل', desc: 'Split View با دو فایل کنار هم، اسکرول همگام، رهگیری مشترک با هایلایت همزمان.' },
    { icon: Quote, title: 'ارجاعات شناور', desc: 'خودکار: هر جا [1-4-5-1-1] در متن بود → chip آبی. دستی: انتخاب متن + راست‌کلیک → «افزودن ارجاع». Hover → popover.' },
    { icon: StickyNote, title: 'یادداشت‌ها', desc: 'ذخیره در IndexedDB (پایدار بعد از رفرش). با quote + متن + تاریخ.' },
    { icon: Share2, title: 'اشتراک‌گذاری', desc: 'Web Share API (موبایل)، WhatsApp، Telegram، Eitaa، Email، QR Code، کپی ارجاع با ۳ قالب (حوزوی/APA/Chicago).' },
    { icon: BookOpen, title: 'تاریخ سه‌گانه', desc: 'شمسی، قمری، میلادی — در هدر با رنگ‌بندی متفاوت.' },
  ],
  en: [
    { icon: Languages, title: 'Trilingual', desc: 'Persian, English, Arabic — automatic RTL/LTR and per-language fonts. Switch via header dropdown.' },
    { icon: Palette, title: 'Multiple Themes', desc: 'Dark (default), light, and 6 accent colors (blue, purple, green, amber, rose, cyan).' },
    { icon: ZoomIn, title: 'Global Zoom', desc: 'Zoom control (70%–150%) in header — applies to all pages and windows.' },
    { icon: FolderOpen, title: 'Organized Library', desc: '4 main categories and 80+ subcategories based on supervisor numbering (e.g., 1-4-5-1-1).' },
    { icon: FileText, title: 'File Preview', desc: 'Word files in a full-screen modal with 5 tabs: chat, notes, mind map, trace, compare.' },
    { icon: Search, title: 'Advanced Search', desc: 'Semantic, keyword, and hybrid with pagination (20 per page) and Word export.' },
    { icon: GitBranch, title: 'Concept Trace', desc: 'Search a concept across multiple selected files with similarity %, grouping by author, frequency chart, related concepts.' },
    { icon: MessageSquare, title: 'AI Assistant (requires key)', desc: 'Chat with file text via DeepSeek — streaming and citations. Needs API key in settings.' },
    { icon: Database, title: 'Chat with Sources (RAG) (requires key)', desc: 'Answers only from dashboard resources — not general knowledge. 3 modes: quick, balanced, full. History in IndexedDB.' },
    { icon: CheckCircle2, title: 'Mind Map (requires key)', desc: 'Automatic concept and relation extraction via DeepSeek. Interactive graph with zoom, drag, PNG export.' },
    { icon: GitCompare, title: 'Compare Files', desc: 'Split View with two files side by side, synced scroll, shared trace with simultaneous highlight.' },
    { icon: Quote, title: 'Hover Citations', desc: 'Auto: wherever [1-4-5-1-1] appears → blue chip. Manual: select text + right-click → "Add citation". Hover → popover.' },
    { icon: StickyNote, title: 'Notes', desc: 'Stored in IndexedDB (persists after refresh). With quote + text + date.' },
    { icon: Share2, title: 'Sharing', desc: 'Web Share API (mobile), WhatsApp, Telegram, Eitaa, Email, QR Code, citation copy in 3 formats (Hawza/APA/Chicago).' },
    { icon: BookOpen, title: 'Triple Date', desc: 'Shamsi, Qamari, Miladi — in header with distinct colors.' },
  ],
  ar: [
    { icon: Languages, title: 'ثلاثي اللغة', desc: 'الفارسية، الإنجليزية، العربية — دعم RTL/LTR تلقائي.' },
    { icon: Palette, title: 'ثيمات متعددة', desc: 'داكن (افتراضي)، فاتح، و6 ألوان رئيسية.' },
    { icon: ZoomIn, title: 'تكبير شامل', desc: 'التحكم في التكبير (70%–150%) في الرأس.' },
    { icon: FolderOpen, title: 'مكتبة منظمة', desc: '4 فئات رئيسية و80+ فرعية حسب ترقيم المشرف.' },
    { icon: FileText, title: 'معاينة الملف', desc: 'ملفات Word في نافذة كاملة مع 5 تبويبات.' },
    { icon: Search, title: 'بحث متقدم', desc: 'دلالي، كلمات مفتاحية، وهجين مع ترقيم الصفحات وتصدير Word.' },
    { icon: GitBranch, title: 'تتبع المفهوم', desc: 'البحث عبر ملفات متعددة مع نسبة التشابه وتجميع حسب المؤلف.' },
    { icon: MessageSquare, title: 'مساعد AI (يحتاج مفتاح)', desc: 'محادثة مع نص الملف عبر DeepSeek.' },
    { icon: Database, title: 'المحادثة مع المصادر (RAG)', desc: 'إجابات فقط من مصادر اللوحة.' },
    { icon: CheckCircle2, title: 'خريطة ذهنية (يحتاج مفتاح)', desc: 'استخراج تلقائي للمفاهيم بـ DeepSeek.' },
    { icon: GitCompare, title: 'مقارنة ملفين', desc: 'Split View مع تمرير متزامن.' },
    { icon: Quote, title: 'استشهادات عائمة', desc: 'تلقائي ويدوي.' },
    { icon: StickyNote, title: 'ملاحظات', desc: 'في IndexedDB.' },
    { icon: Share2, title: 'مشاركة', desc: 'Web Share, WhatsApp, Telegram, Eitaa, Email, QR.' },
    { icon: BookOpen, title: 'تاريخ ثلاثي', desc: 'شمسی، قمری، میلادی.' },
  ],
};

const GUIDE = {
  fa: [
    { icon: Key, title: '۱. تنظیم کلید DeepSeek', steps: ['از منوی سایدبار به «تنظیمات» بروید', 'کلید API خود را از platform.deepseek.com بگیرید', 'در بخش «کلید API دیپ‌سیک» وارد کنید', 'روی «ذخیره و تست» کلیک کنید', 'کلید فقط در مرورگر شما (localStorage) ذخیره می‌شود — هرگز آپلود نمی‌شود'] },
    { icon: FolderOpen, title: '۲. آپلود فایل جدید', steps: ['فایل .docx را در پوشه دانلود بگذارید (مثلاً C:\\Users\\habib\\Downloads\\Eitaa Desktop)', 'در CMD: python scripts\\upload_file.py scan', 'سپس: python scripts\\upload_file.py plan --file "مسیر" --number "1-4-5-1-1" --label "عنوان"', 'بعد: python scripts\\upload_file.py apply --file "مسیر" --number "1-4-5-1-1" --label "عنوان"', 'در نهایت: python scripts\\upload_file.py push --number "1-4-5-1-1"'] },
    { icon: FileText, title: '۳. خواندن یک فایل', steps: ['از سایدبار: منابع → کتابخانه → دسته‌بندی', 'روی کارت فایل → دکمه «پیش‌نمایش»', 'تب «گفتگو»: سؤال از DeepSeek', 'تب «یادداشت»: نوشتن یادداشت برای متن انتخاب‌شده', 'تب «رهگیری»: جستجوی کلمه در فایل جاری', 'تب «مقایسه»: مقایسه با فایل دیگر'] },
    { icon: Search, title: '۴. جستجوی ساده', steps: ['سایدبار: جستجو → هیبرید (پیشنهادی)', 'کلمه یا شماره را تایپ کنید', 'نتایج با شماره‌گذاری نمایش داده می‌شوند', 'دکمه «گزارش Word» برای دانلود نتایج', 'با دکمه‌های ◀/▶ بین صفحات جابجا شوید'] },
    { icon: GitBranch, title: '۵. رهگیری مفهوم', steps: ['سایدبار: جستجو → رهگیری مفهوم', 'کلیک روی «انتخاب فایل‌ها» → یک یا چند فایل', 'مفهوم را تایپ کنید (مثلاً «شرط بلوغ»)', 'کلیک «جستجو»', 'نتایج بر اساس نویسنده گروه‌بندی می‌شوند', 'کلیک روی گروه → snippets', 'کلیک روی «باز کردن» → فایل اصلی با هایلایت'] },
    { icon: CheckCircle2, title: '۶. نقشه ذهنی', steps: ['فایل → پیش‌نمایش → تب «نقشه»', 'حالت را انتخاب کنید (سریع/متعادل/کامل)', 'کلیک «استخراج نقشه ذهنی»', 'برای فایل‌های بزرگ ممکن است ۵-۱۰ دقیقه طول بکشد', 'گراف تعاملی با zoom و drag', 'کلیک روی گره → هایلایت در متن'] },
    { icon: Database, title: '۷. چت با منابع (RAG)', steps: ['سایدبار: گفتگو → چت با منابع', 'حالت (سریع/متعادل/کامل) را انتخاب کنید', 'سؤالتان را بپرسید', 'پاسخ streaming + منابع زیر پاسخ', 'کلیک روی هر منبع → فایل باز می‌شود'] },
    { icon: Quote, title: '۸. ارجاعات شناور', steps: ['خودکار: هر جا [1-4-5-1-1] در متن بود → chip آبی', 'hover روی chip → popover با اطلاعات منبع', 'کلیک روی «باز کردن منبع» → فایل باز می‌شود', 'دستی: متن را انتخاب کنید → راست‌کلیک → «افزودن ارجاع»', 'انتخاب فایل مقصد → chip بنفش اضافه می‌شود'] },
    { icon: Share2, title: '۹. اشتراک‌گذاری', steps: ['هر جا دکمه «اشتراک» دیدید کلیک کنید', 'روش را انتخاب کنید: WhatsApp، Telegram، Eitaa، Email', 'QR Code برای اسکن با موبایل', '«کپی ارجاع» با ۳ قالب: حوزوی، APA، Chicago'] },
  ],
  en: [
    { icon: Key, title: '1. DeepSeek Key Setup', steps: ['Sidebar → Settings', 'Get API key from platform.deepseek.com', 'Enter in "DeepSeek API Key"', 'Click "Save & Test"', 'Key stays in localStorage — never uploaded'] },
    { icon: FolderOpen, title: '2. Upload New File', steps: ['Place .docx in Downloads folder', 'Run: python scripts\\upload_file.py scan', 'Then: python scripts\\upload_file.py plan --file "path" --number "1-4-5-1-1" --label "Title"', 'Then: apply, then push'] },
    { icon: FileText, title: '3. Reading a File', steps: ['Sidebar → Sources → Library → category', 'Click file card → Preview button', 'Tab "Chat": ask DeepSeek', 'Tab "Notes": write note for selected text', 'Tab "Trace": search in current file', 'Tab "Compare": compare with another file'] },
    { icon: Search, title: '4. Simple Search', steps: ['Sidebar → Search → Hybrid (recommended)', 'Type keyword or number', 'Results displayed with numbers', '"Word report" button for download', 'Use ◀/▶ for pagination'] },
    { icon: GitBranch, title: '5. Concept Trace', steps: ['Sidebar → Search → Concept Trace', 'Click "Pick files" → one or more', 'Type concept (e.g., "puberty condition")', 'Click "Search"', 'Results grouped by author', 'Click group → snippets', 'Click "Open" → file with highlight'] },
    { icon: CheckCircle2, title: '6. Mind Map', steps: ['File → Preview → "Mind Map" tab', 'Choose mode (quick/balanced/full)', 'Click "Extract Mind Map"', 'Large files: 5-10 minutes', 'Interactive graph with zoom & drag', 'Click node → highlight in text'] },
    { icon: Database, title: '7. Chat with Sources (RAG)', steps: ['Sidebar → Chat → Chat with Sources', 'Choose mode', 'Ask your question', 'Streaming answer + sources below', 'Click any source → file opens'] },
    { icon: Quote, title: '8. Hover Citations', steps: ['Auto: wherever [1-4-5-1-1] appears → blue chip', 'Hover chip → popover', 'Click "Open" → file opens', 'Manual: select text → right-click → "Add citation"', 'Pick target file → purple chip added'] },
    { icon: Share2, title: '9. Sharing', steps: ['Click "Share" button wherever seen', 'Choose: WhatsApp, Telegram, Eitaa, Email', 'QR Code for mobile', '"Copy citation" in 3 formats: Hawza, APA, Chicago'] },
  ],
  ar: [
    { icon: Key, title: '1. إعداد مفتاح DeepSeek', steps: ['الإعدادات', 'احصل على مفتاح من platform.deepseek.com', 'أدخله في الإعدادات', 'اضغط «حفظ واختبار»', 'المفتاح في localStorage فقط'] },
    { icon: FolderOpen, title: '2. رفع ملف جديد', steps: ['ضع .docx في مجلد التنزيل', 'شغّل upload_file.py scan, plan, apply, push'] },
    { icon: FileText, title: '3. قراءة ملف', steps: ['المصادر → المكتبة → الفئة', 'بطاقة الملف → معاينة', '5 تبويبات متاحة'] },
    { icon: Search, title: '4. بحث بسيط', steps: ['البحث → الهجين', 'اكتب كلمة مفتاحية', 'النتائج مع الترقيم'] },
    { icon: GitBranch, title: '5. تتبع المفهوم', steps: ['البحث → تتبع المفهوم', 'اختر الملفات', 'اكتب المفهوم', 'النتائج مجمعة حسب المؤلف'] },
    { icon: CheckCircle2, title: '6. خريطة ذهنية', steps: ['تبويب «خريطة»', 'اختر الوضع', 'اضغط «استخراج»'] },
    { icon: Database, title: '7. المحادثة مع المصادر', steps: ['المحادثة → المحادثة مع المصادر', 'اختر الوضع', 'اسأل'] },
    { icon: Quote, title: '8. الاستشهادات العائمة', steps: ['تلقائي ويدوي'] },
    { icon: Share2, title: '9. مشاركة', steps: ['WhatsApp, Telegram, Eitaa, Email, QR'] },
  ],
};

export default function GuidePage({ locale }: { locale: string }) {
  const [tab, setTab] = useState<'features' | 'guide'>('features');
    const features = FEATURES[locale as keyof typeof FEATURES] || FEATURES.fa;
  const guide = GUIDE[locale as keyof typeof GUIDE] || GUIDE.fa;

  const TABS_MAP = {
    fa: { features: 'قابلیت‌ها', guide: 'راهنما' },
    en: { features: 'Features', guide: 'Guide' },
    ar: { features: 'الميزات', guide: 'الدليل' },
  };
  const tabs =
    TABS_MAP[locale as keyof typeof TABS_MAP] || TABS_MAP.fa;

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-6">
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
          <BookOpen size={24} className="text-teal-500" />
          {locale === 'en' ? 'Guide & Features' : locale === 'ar' ? 'الدليل والميزات' : 'راهنما و قابلیت‌ها'}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {locale === 'en' ? 'Complete guide to dashboard capabilities' : locale === 'ar' ? 'دليل شامل لميزات اللوحة' : 'راهنمای کامل قابلیت‌های داشبورد هدفمندی فقه و قضا'}
        </p>
      </div>

      <div className="mb-6 flex gap-2 border-b border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setTab('features')}
          className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium transition ${
            tab === 'features'
              ? 'border-b-2 border-teal-500 text-teal-600 dark:text-teal-400'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <ListChecks size={14} /> {tabs.features}
        </button>
        <button
          onClick={() => setTab('guide')}
          className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium transition ${
            tab === 'guide'
              ? 'border-b-2 border-teal-500 text-teal-600 dark:text-teal-400'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <BookOpen size={14} /> {tabs.guide}
        </button>
      </div>

      {tab === 'features' && (
        <div className="grid gap-3 md:grid-cols-2">
          {features.map((f, i) => {
            const Icon = f.icon;
            return (
              <div
                key={i}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-teal-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-700"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-100 text-teal-600 dark:bg-teal-900 dark:text-teal-300">
                    <Icon size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{f.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{f.desc}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'guide' && (
        <div className="space-y-4">
          {guide.map((g, i) => {
            const Icon = g.icon;
            return (
              <div
                key={i}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center gap-2 border-b border-slate-200 bg-teal-50 px-4 py-2.5 dark:border-slate-800 dark:bg-teal-950/40">
                  <Icon size={16} className="text-teal-600 dark:text-teal-400" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">{g.title}</h3>
                </div>
                <ol className="space-y-2 p-4">
                  {g.steps.map((step, si) => (
                    <li key={si} className="flex items-start gap-2 text-sm text-slate-700 dark:text-slate-300">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-100 text-[10px] font-bold text-teal-700 dark:bg-teal-900 dark:text-teal-300">
                        {si + 1}
                      </span>
                      <span className="flex-1 leading-relaxed">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}