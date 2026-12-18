'use client';

import { useState } from 'react';
import {
  BookOpen, ListChecks, Languages, Palette, FolderOpen, FileText, MessageSquare,
  Search, GitBranch, GitCompare, Quote, StickyNote, Share2, Database, Settings,
  ZoomIn, Key, CheckCircle2, Sparkles, Network, Clock, AlertTriangle, Lightbulb, Route, Wand2, Headphones, Zap,
} from 'lucide-react';

const FEATURES = {
  fa: [
    { icon: Languages, title: 'سه‌زبانه', desc: 'فارسی، English، العربية — با RTL/LTR خودکار و فونت مخصوص هر زبان.' },
    { icon: Palette, title: 'تم‌های متنوع', desc: 'تیره (پیش‌فرض)، روشن، و ۶ رنگ اصلی قابل انتخاب (آبی، بنفش، سبز، کهربایی، صورتی، فیروزه‌ای).' },
    { icon: ZoomIn, title: 'زوم سراسری', desc: 'کنترل زوم (۷۰٪ تا ۱۵۰٪) در هدر — همه صفحات و پنجره‌ها.' },
    { icon: FolderOpen, title: 'کتابخانه سازمان‌یافته', desc: '۴ دسته اصلی و ۸۰+ زیرشاخه بر اساس شماره‌گذاری استاد (مثل 1-4-5-1-1).' },
    { icon: FileText, title: 'پیش‌نمایش فایل', desc: 'نمایش فایل‌های Word در پنجره تمام‌صفحه با ۵ تب: گفتگو، یادداشت، نقشه ذهنی، رهگیری، مقایسه.' },
    { icon: Search, title: 'جستجوی پیشرفته', desc: 'معنایی، کلیدواژه، هیبرید با pagination (۲۰ نتیجه/صفحه) و خروجی Word.' },
    { icon: GitBranch, title: 'رهگیری مفهوم', desc: 'جستجوی مفهوم در چند فایل با درصد مشابهت، گروه‌بندی بر اساس نویسنده، نمودار فراوانی، مفاهیم مرتبط.' },
    { icon: Database, title: 'چت با منابع (RAG هوشمند) ⭐', desc: 'پاسخ فقط بر اساس منابع داشبورد. تشخیص خودکار نوع سؤال (تعریف/ادله/نظر نویسنده/مقایسه/شرایط/عمومی) + حلقه بازیابی هوشمند. سه حالت: سریع، متعادل، کامل. نیاز به کلید DeepSeek.' },
    { icon: MessageSquare, title: 'دستیار AI در فایل', desc: 'چت با متن فایل با DeepSeek — streaming. نیاز به کلید.' },
    { icon: Sparkles, title: 'نقشه ذهنی (Infinite Canvas) ⭐', desc: 'استخراج خودکار مفاهیم با DeepSeek. ۳ چیدمان (درختی/دایره‌ای/شبکه‌ای)، جستجو در گره‌ها، فیلتر بر اساس نوع، ذخیره/بازیابی چیدمان، خروجی PNG و SVG. نیاز به کلید.' },
    { icon: GitCompare, title: 'مقایسه دو فایل', desc: 'Split View با اسکرول همگام، رهگیری مشترک با هایلایت همزمان.' },
    { icon: Quote, title: 'ارجاعات شناور', desc: 'خودکار: هر جا [1-4-5-1-1] بود → chip آبی. دستی: انتخاب متن + راست‌کلیک. Hover → popover.' },
    { icon: StickyNote, title: 'یادداشت‌ها', desc: 'در IndexedDB (پایدار). با quote + متن + تاریخ.' },
    { icon: Share2, title: 'اشتراک‌گذاری', desc: 'Web Share، WhatsApp، Telegram، Eitaa، Email، QR، کپی ارجاع با ۳ قالب (حوزوی/APA/Chicago).' },
    { icon: BookOpen, title: 'تاریخ سه‌گانه', desc: 'شمسی، قمری، میلادی در هدر با رنگ‌بندی.' },
    { icon: Network, title: 'گراف دانش (Knowledge Graph) ⭐', desc: 'کشف روابط معنادار بین مفاهیم در همه منابع — هم‌رخدادی کلیدواژه‌ها — لوکال، بدون کلید API' },
    { icon: Headphones, title: 'کارگاه خروجی ⭐', desc: 'از منابع، پادکست صوتی (TTS — لوکال)، فلش‌کارت و خلاصه مطالعاتی بساز' },
    { icon: Zap, title: 'حالت لوکال (بدون کلید) ⭐', desc: 'RAG استخراجی + نقشه ذهنی کلیدواژه‌ای — بدون نیاز به کلید API' },
    { icon: GitBranch, title: 'گراف استنادی ⭐', desc: 'کشف روابط استنادی بین فایل‌ها — کدام فایل به کدام فایل ارجاع می‌دهد' },
    { icon: Database, title: 'کش معنایی ⭐', desc: 'ذخیره پاسخ‌های RAG در IndexedDB — پرسش‌های تکراری سریع‌تر' },
    { icon: AlertTriangle, title: 'کشف تناقض ⭐', desc: 'تشخیص خودکار تناقض بین فایل‌ها بر اساس قطبیت، وجه و تعریف متفاوت — یال‌های قرمز در گراف استنادی' },
    { icon: Lightbulb, title: 'شکاف‌های پژوهشی ⭐', desc: 'استخراج خودکار محدودیت‌ها، مسائل باز و پیشنهادهای پژوهشی از متن — برای پیدا کردن موضوع تحقیق جدید' },
    { icon: Zap, title: 'جستجوی RRF سه‌سیگنالی ⭐', desc: 'ترکیب هوشمند سه سیگنال (کلیدواژه + مفهوم گراف دانش + Personalized PageRank) — دقت بالاتر در RAG' },
  ],
  en: [
    { icon: Languages, title: 'Trilingual', desc: 'Persian, English, Arabic with auto RTL/LTR.' },
    { icon: Palette, title: 'Multiple Themes', desc: 'Dark (default), light, and 6 accent colors.' },
    { icon: ZoomIn, title: 'Global Zoom', desc: 'Zoom control (70%–150%) in header.' },
    { icon: FolderOpen, title: 'Organized Library', desc: '4 main categories and 80+ subcategories per supervisor numbering.' },
    { icon: FileText, title: 'File Preview', desc: 'Word files in full-screen modal with 5 tabs.' },
    { icon: Search, title: 'Advanced Search', desc: 'Semantic, keyword, hybrid with pagination and Word export.' },
    { icon: GitBranch, title: 'Concept Trace', desc: 'Search concept across multiple files with similarity %, grouping by author, frequency chart, related concepts.' },
    { icon: Database, title: 'Chat with Sources (Smart RAG) ⭐', desc: 'Answers only from dashboard resources. Auto question-type detection (definition/evidence/author/comparison/conditions/general) + intelligent retrieval loop. 3 modes: quick, balanced, full. Needs DeepSeek key.' },
    { icon: MessageSquare, title: 'AI Assistant in File', desc: 'Chat with file text via DeepSeek — streaming. Needs key.' },
    { icon: Sparkles, title: 'Mind Map (Infinite Canvas) ⭐', desc: 'Auto concept extraction with DeepSeek. 3 layouts (tree/radial/grid), search in nodes, filter by type, save/load layout, PNG & SVG export. Needs key.' },
    { icon: GitCompare, title: 'Compare Files', desc: 'Split View with synced scroll, shared trace.' },
    { icon: Quote, title: 'Hover Citations', desc: 'Auto: [1-4-5-1-1] → blue chip. Manual: select text + right-click. Hover → popover.' },
    { icon: StickyNote, title: 'Notes', desc: 'In IndexedDB (persistent).' },
    { icon: Share2, title: 'Sharing', desc: 'Web Share, WhatsApp, Telegram, Eitaa, Email, QR, citation copy (3 formats).' },
    { icon: BookOpen, title: 'Triple Date', desc: 'Shamsi, Qamari, Miladi in header.' },
    { icon: Network, title: 'Knowledge Graph ⭐', desc: 'Discover meaningful relationships between concepts across all resources — local, no API key' },
    { icon: Headphones, title: 'Output Studio ⭐', desc: 'Generate podcast (TTS — local), flashcards, and study summary from sources' },
    { icon: Zap, title: 'Local Mode (No Key) ⭐', desc: 'Extractive RAG + keyword mind map — no API key needed' },
    { icon: GitBranch, title: 'Citation Graph ⭐', desc: 'Discover citation relationships between files' },
    { icon: Database, title: 'Semantic Cache ⭐', desc: 'Store RAG responses in IndexedDB — faster repeated queries' },
    { icon: AlertTriangle, title: 'Contradiction Detection ⭐', desc: 'Auto-detect conflicts between files based on polarity, modality and definition — red edges in Citation Graph' },
    { icon: Lightbulb, title: 'Research Gaps ⭐', desc: 'Auto-extract limitations, open problems, and research suggestions from text — to find new research topics' },
    { icon: Zap, title: '3-Signal RRF Search ⭐', desc: 'Smart fusion of 3 signals (keyword + KG concept + Personalized PageRank) — higher RAG accuracy' },
  ],
  ar: [
    { icon: Languages, title: 'ثلاثي اللغة', desc: 'الفارسية، الإنجليزية، العربية — دعم RTL/LTR تلقائي.' },
    { icon: Palette, title: 'ثيمات متعددة', desc: 'داكن (افتراضي)، فاتح، و6 ألوان رئيسية.' },
    { icon: ZoomIn, title: 'تكبير شامل', desc: 'التحكم في التكبير (70%–150%) في الرأس.' },
    { icon: FolderOpen, title: 'مكتبة منظمة', desc: '4 فئات رئيسية و80+ فرعية.' },
    { icon: FileText, title: 'معاينة الملف', desc: 'ملفات Word في نافذة كاملة مع 5 تبويبات.' },
    { icon: Search, title: 'بحث متقدم', desc: 'دلالي، كلمات مفتاحية، وهجين.' },
    { icon: GitBranch, title: 'تتبع المفهوم', desc: 'البحث عبر ملفات متعددة مع نسبة التشابه.' },
    { icon: Database, title: 'المحادثة مع المصادر (RAG ذكي) ⭐', desc: 'إجابات فقط من مصادر اللوحة. كشف نوع السؤال تلقائياً + حلقة استرجاع ذكية. يحتاج مفتاح DeepSeek.' },
    { icon: MessageSquare, title: 'مساعد AI في الملف', desc: 'محادثة مع نص الملف عبر DeepSeek.' },
    { icon: Sparkles, title: 'خريطة ذهنية (Infinite Canvas) ⭐', desc: 'استخراج تلقائي للمفاهيم. 3 تخطيطات، بحث في العقد، تصفية حسب النوع، حفظ/تحميل، PNG & SVG.' },
    { icon: GitCompare, title: 'مقارنة ملفين', desc: 'Split View مع تمرير متزامن.' },
    { icon: Quote, title: 'استشهادات عائمة', desc: 'تلقائي ويدوي.' },
    { icon: StickyNote, title: 'ملاحظات', desc: 'في IndexedDB.' },
    { icon: Share2, title: 'مشاركة', desc: 'Web Share, WhatsApp, Telegram, Eitaa, Email, QR.' },
    { icon: BookOpen, title: 'تاريخ ثلاثي', desc: 'شمسی، قمری، میلادی.' },
    { icon: Network, title: 'خريطة المعرفة ⭐', desc: 'اكتشف العلاقات بين المفاهيم في جميع الموارد — محلي، بدون مفتاح' },
    { icon: Headphones, title: 'ورشة الإخراج ⭐', desc: 'أنشئ بودكاست (TTS — محلي)، بطاقات، وملخص دراسة' },
    { icon: Zap, title: 'الوضع المحلي (بدون مفتاح) ⭐', desc: 'RAG استخراجي + خريطة بالكلمات — بدون مفتاح API' },
    { icon: GitBranch, title: 'خريطة الاستشهادات ⭐', desc: 'اكتشف علاقات الاستشهاد بين الملفات' },
    { icon: Database, title: 'التخزين المؤقت الدلالي ⭐', desc: 'حفظ استجابات RAG في IndexedDB' },
    { icon: AlertTriangle, title: 'كشف التناقض ⭐', desc: 'كشف تلقائي للتناقضات بين الملفات بناءً على القطبية والوجه والتعريف — حواف حمراء في خريطة الاستشهادات' },
    { icon: Lightbulb, title: 'الفجوات البحثية ⭐', desc: 'استخراج تلقائي للقيود والمشاكل المفتوحة والاقتراحات البحثية من النص' },
    { icon: Zap, title: 'بحث RRF ثلاثي الإشارات ⭐', desc: 'دمج ذكي لثلاث إشارات (كلمة مفتاحية + مفهوم من الخريطة + PPR) — دقة أعلى في RAG' },
  ],
};

const GUIDE = {
  fa: [
    { icon: Key, title: '۱. تنظیم کلید DeepSeek', steps: [
      'از سایدبار به «تنظیمات» بروید',
      'کلید API از platform.deepseek.com بگیرید',
      'در بخش «کلید API دیپ‌سیک» وارد کنید و «ذخیره و تست» بزنید',
      'کلید فقط در localStorage مرورگر شما می‌ماند — هرگز آپلود نمی‌شود',
    ]},
    { icon: FolderOpen, title: '۲. آپلود فایل جدید', steps: [
      'فایل .docx را در C:\\Users\\habib\\Downloads\\Eitaa Desktop بگذارید',
      'CMD: python scripts\\upload_file.py scan',
      'python scripts\\upload_file.py plan --file "مسیر" --number "1-4-5-1-1" --label "عنوان"',
      'python scripts\\upload_file.py apply --file "مسیر" --number "..." --label "..."',
      'python scripts\\upload_file.py push --number "..."',
      'python scripts\\build_manifest.py و python scripts\\build_chunks.py را بزنید',
    ]},
    { icon: FileText, title: '۳. خواندن فایل', steps: [
      'سایدبار: منابع → کتابخانه → دسته‌بندی',
      'روی کارت فایل → «پیش‌نمایش»',
      'تب «گفتگو»: سؤال از DeepSeek',
      'تب «یادداشت»: نوشتن یادداشت برای متن انتخاب‌شده',
      'تب «رهگیری»: جستجوی کلمه در فایل با ▲/▼',
      'تب «مقایسه»: Split View با فایل دیگر',
    ]},
    { icon: Search, title: '۴. جستجوی ساده', steps: [
      'سایدبار: جستجو → هیبرید (پیشنهادی)',
      'کلمه یا شماره را تایپ کنید',
      'با ◀/▶ بین صفحات جابجا شوید (۲۰ نتیجه/صفحه)',
      'دکمه «گزارش Word» برای دانلود',
    ]},
    { icon: GitBranch, title: '۵. رهگیری مفهوم در چند فایل', steps: [
      'سایدبار: جستجو → رهگیری مفهوم',
      'کلیک روی «انتخاب فایل‌ها» → یک یا چند فایل',
      'مفهوم را تایپ کنید (مثلاً «شرط بلوغ»)',
      'نتایج بر اساس نویسنده گروه‌بندی می‌شوند',
      'کلیک روی گروه → snippets با هایلایت زرد',
      'کلیک روی «باز کردن» → پرش مستقیم به فایل + تب رهگیری + هایلایت نارنجی ⭐',
      'کلیک روی میله نمودار فراوانی → فیلتر بر اساس نویسنده ⭐',
      'کلیک روی مفهوم مرتبط (tag بنفش) → جستجوی خودکار ⭐',
    ]},
    { icon: Database, title: '۶. چت با منابع (RAG هوشمند) ⭐', steps: [
      'سایدبار: گفتگو → چت با منابع',
      'حالت را انتخاب کنید: سریع (۶ بخش)، متعادل (۱۲)، کامل (۲۰)',
      'سؤالتان را بپرسید — مثلاً «شرط بلوغ قاضی چیست؟»',
      'سیستم نوع سؤال را تشخیص می‌دهد: تعریف / ادله / نظر نویسنده / مقایسه / شرایط / عمومی',
      'اگر نتیجه کم بود، حلقه بازیابی خودکار سؤال را بازنویسی می‌کند',
      'پاسخ streaming + ارجاعات [شماره] + کارت‌های منابع زیر پاسخ',
      'کلیک روی هر منبع → فایل باز می‌شود',
      'تاریخچه در IndexedDB (پایدار بعد از رفرش)',
    ]},
    { icon: Sparkles, title: '۷. نقشه ذهنی (Infinite Canvas) ⭐', steps: [
      'فایل → پیش‌نمایش → تب «نقشه»',
      'حالت استخراج را انتخاب کنید (سریع/متعادل/کامل)',
      'کلیک «استخراج نقشه ذهنی» — برای ۶۰۰ صفحه، حالت «کامل» ۵-۱۰ دقیقه',
      'گراف تعاملی با zoom (اسکرول)، drag (کشیدن)، pan (کشیدن بوم)',
      'سه چیدمان: درختی / دایره‌ای / شبکه‌ای — از toolbar بالا',
      'جستجو در گره‌ها: تایپ کن → matching ها هایلایت زرد، بقیه dim',
      'فیلتر بر اساس نوع: مفهوم / تعریف / دلیل / مثال / ارجاع',
      'ذخیره چیدمان (drag کن، بعد Save) → بازیابی بعد از رفرش',
      'خروجی PNG یا SVG از toolbar',
      'کلیک روی گره → هایلایت در متن فایل',
    ]},
    { icon: GitCompare, title: '۸. مقایسه دو فایل', steps: [
      'فایل → پیش‌نمایش → دکمه ⇄ در toolbar (کنار دانلود)',
      'انتخاب فایل دوم → Split View باز می‌شود',
      'دکمه «همگام‌سازی اسکرول» برای اسکرول همزمان',
      'جستجوی مشترک: کلمه در هر دو فایل هایلایت می‌شود',
      'دکمه ▲/▼ بین matchها در هر دو',
    ]},
    { icon: Quote, title: '۹. ارجاعات شناور', steps: [
      'خودکار: هر جا [1-4-5-1-1] در متن بود → chip آبی (کلیک‌پذیر)',
      'hover روی chip → popover با اطلاعات منبع',
      'دستی: متن را انتخاب کنید → راست‌کلیک → «افزودن ارجاع»',
      'انتخاب فایل مقصد → chip بنفش 📎 اضافه می‌شود',
      'سایدبار → ارجاعات → مدیریت همه ارجاعات دستی',
    ]},
    { icon: Share2, title: '۱۰. اشتراک‌گذاری', steps: [
      'هر جا دکمه «اشتراک» دیدید کلیک کنید',
      'WhatsApp، Telegram، Eitaa، Email، QR Code',
      '«کپی ارجاع» با ۳ قالب: حوزوی، APA، Chicago',
      'Web Share API در موبایل (share native)',
    ]},
    { icon: Network, title: '۱۱. گراف دانش ⭐', steps: [
      'سایدبار: جستجو → گراف دانش',
      'کلیک روی «ساخت گراف دانش»',
      'سیستم همه chunks را پردازش می‌کند (چند ثانیه تا چند دقیقه)',
      'مفاهیم پرتکرار + روابط هم‌رخدادی آن‌ها ساخته می‌شود',
      'نمای «لیست»: جدول مفاهیم با فراوانی و فایل‌های غالب',
      'نمای «گراف»: نمودار شبکه‌ای — با drag و zoom',
      'کلیک روی هر مفهوم → جزئیات در پنل سمت چپ',
      'مشاهده فایل‌های حاوی مفهوم + مفاهیم مرتبط',
      'فیلتر بر اساس فایل + جستجوی مفهوم',
      'خروجی JSON از گراف',
    ]},
    { icon: Headphones, title: '۱۲. کارگاه خروجی ⭐', steps: [
      'سایدبار: جستجو → کارگاه خروجی',
      'روی «انتخاب فایل‌ها» → یک یا چند فایل',
      'موضوع (اختیاری) و فیلتر کلمه کلیدی را وارد کنید',
      'تب «پادکست»: خلاصه صوتی با TTS — دکمه «پخش»',
      'تب «فلش‌کارت»: پرسش و پاسخ استخراج‌شده خودکار',
      'تب «خلاصه مطالعاتی»: نکات کلیدی به صورت فهرست',
      'خروجی Word یا JSON از هر سه',
    ]},
    { icon: Zap, title: '۱۳. حالت لوکال (بدون کلید) ⭐', steps: [
      'در چت با منابع یا نقشه ذهنی، اگر کلید DeepSeek ندارید',
      'Modal انتخاب حالت: «AI (DeepSeek)» یا «لوکال»',
      'حالت لوکال: RAG استخراجی (متن اصلی، بدون توهم) + نقشه ذهنی کلیدواژه‌ای',
      'گزینه «به خاطر بسپار» — انتخاب شما حفظ می‌شود',
      'تغییر حالت با کلیک روی دکمه «AI/لوکال» در toolbar',
      'در هر سه حالت سریع/متعادل/کامل',
    ]},
    { icon: GitBranch, title: '۱۴. گراف استنادی ⭐', steps: [
      'سایدبار: جستجو → گراف استنادی',
      'کلیک روی «ساخت گراف استنادی»',
      'سیستم الگوی [شماره] را در همه chunks اسکن می‌کند',
      'گراف روابط: کدام فایل به کدام فایل ارجاع می‌دهد',
      'نمای «لیست»: جدول فایل‌ها با درجه ورودی/خروجی',
      'نمای «گراف»: نمایش شبکه‌ای روابط',
      'کلیک روی گره → استنادات صادر/وارد + نمونه‌های متن',
      'کش معنایی: پاسخ‌های RAG در IndexedDB — پرسش‌های تکراری سریع‌تر',
    ]},
    { icon: AlertTriangle, title: '۱۵. کشف تناقض ⭐', steps: [
      'در گراف استنادی، یال‌های قرمز (خط‌چین) = تناقض',
      'گرمای گره: زرد (۱-۲ تناقض) / قرمز (۳+ تناقض)',
      'کلیک روی یال قرمز → پنل مقایسه با نمونه‌های متن',
      'سه نوع تناقض: قطبیت (واژه‌های متضاد)، وجه (قوی/ضعیف)، تعریف متفاوت',
      'فیلتر «فقط تناقض‌ها» در toolbar برای نمایش فقط گره‌های دارای تناقض',
    ]},
    { icon: Lightbulb, title: '۱۶. شکاف‌های پژوهشی ⭐', steps: [
      'سایدبار: جستجو → کارگاه خروجی → تب «شکاف پژوهشی»',
      'فایل‌ها را انتخاب کنید + نوع شکاف (محدودیت/مسئله باز/پیشنهاد)',
      'کلیک روی «تولید» → اسکن همه chunks',
      'سه دسته: محدودیت‌ها (قرمز)، مسائل باز (کهربایی)، پیشنهادها (سبز)',
      'الگوهای تشخیص: «لا یخلو من إشکال»، «یبقی هنا»، «محل تأمل»، «التحقیق فی...»',
      'جستجو در شکاف‌ها + خروجی Word/JSON',
      'کلیک روی «باز کردن فایل» → پرش مستقیم به محل شکاف',
    ]},
    { icon: Clock, title: '۱۷. نمای زمانی ⭐', steps: [
      'در گراف دانش، روی دکمه «نمای زمانی» کلیک کنید',
      'محور X: پیشرفت در منابع (chunk index)',
      'محور Y: ۱۵ مفهوم برتر',
      'حباب = فراوانی مفهوم در آن chunk (اندازه = تعداد)',
      'خطوط عمودی زرد = مرز بین فایل‌ها',
      'کلیک روی حباب → متن chunk + دکمه «باز کردن فایل»',
      'پنجره‌بندی خودکار برای فایل‌های بزرگ (chunkهای زیاد)',
    ]},
    { icon: Zap, title: '۱۸. جستجوی RRF سه‌سیگنالی ⭐', steps: [
      'این قابلیت به‌طور خودکار در چت با منابع فعال است',
      'سیگنال ۱: Fuse.js (کلیدواژه) — وزن ۱.۰',
      'سیگنال ۲: تطبیق مفهوم در گراف دانش — وزن ۰.۷',
      'سیگنال ۳: Personalized PageRank از مفهوم پرسش — وزن ۰.۵',
      'RRF: ترکیب رتبه‌ها با فرمول 1/(60+rank)',
      'اگر گراف دانش موجود نباشد، به Fuse.js خالص برمی‌گردد',
      'نیاز به گراف دانش فعال (یک بار بساز) — بعد از آن خودکار',
    ]},
  ],
  en: [
    { icon: Key, title: '1. DeepSeek Key Setup', steps: [
      'Sidebar → Settings',
      'Get key from platform.deepseek.com',
      'Enter in "DeepSeek API Key" and click "Save & Test"',
      'Key stays in localStorage — never uploaded',
    ]},
    { icon: FolderOpen, title: '2. Upload New File', steps: [
      'Place .docx in Downloads folder',
      'CMD: python scripts\\upload_file.py scan',
      'plan, apply, push — same as before',
      'Then build_manifest.py and build_chunks.py',
    ]},
    { icon: FileText, title: '3. Reading a File', steps: [
      'Sidebar → Sources → Library → category',
      'Click file card → Preview',
      '5 tabs: chat, notes, trace, compare, map',
    ]},
    { icon: Search, title: '4. Simple Search', steps: [
      'Sidebar → Search → Hybrid',
      'Type keyword or number',
      'Pagination with ◀/▶ (20 per page)',
      '"Word report" button',
    ]},
    { icon: GitBranch, title: '5. Concept Trace Across Files', steps: [
      'Sidebar → Search → Concept Trace',
      'Pick files (one or more)',
      'Type concept (e.g., "puberty condition")',
      'Results grouped by author',
      'Click "Open" → jump to file + trace tab + orange highlight ⭐',
      'Click frequency bar → filter by author ⭐',
      'Click related concept tag → auto-search ⭐',
    ]},
    { icon: Database, title: '6. Chat with Sources (Smart RAG) ⭐', steps: [
      'Sidebar → Chat → Chat with Sources',
      'Choose mode: quick (6 chunks), balanced (12), full (20)',
      'Ask — e.g., "What is the puberty condition?"',
      'System detects question type: definition/evidence/author/comparison/conditions/general',
      'If few results, retrieval loop rewrites query automatically',
      'Streaming answer + citations [number] + source cards below',
      'Click any source → file opens',
      'History in IndexedDB (persists)',
    ]},
    { icon: Sparkles, title: '7. Mind Map (Infinite Canvas) ⭐', steps: [
      'File → Preview → "Map" tab',
      'Choose extraction mode (quick/balanced/full)',
      'Click "Extract Mind Map" — for 600 pages, "full" takes 5-10 min',
      'Interactive graph: zoom, drag, pan',
      'Three layouts: tree/radial/grid from toolbar',
      'Search in nodes: type → matching highlighted yellow, rest dim',
      'Filter by type: concept/definition/evidence/example/reference',
      'Save layout (drag then Save) → restore after refresh',
      'PNG or SVG export from toolbar',
      'Click node → highlight in file text',
    ]},
    { icon: GitCompare, title: '8. Compare Files', steps: [
      'File → Preview → ⇄ button in toolbar',
      'Pick second file → Split View opens',
      'Sync scroll toggle',
      'Shared search: keyword highlighted in both',
      '▲/▼ to navigate matches',
    ]},
    { icon: Quote, title: '9. Hover Citations', steps: [
      'Auto: [1-4-5-1-1] → blue chip',
      'Hover → popover',
      'Manual: select text → right-click → "Add citation"',
      'Pick target → purple chip 📎',
      'Sidebar → Citations → manage all',
    ]},
    { icon: Share2, title: '10. Sharing', steps: [
      'Click "Share" wherever seen',
      'WhatsApp, Telegram, Eitaa, Email, QR Code',
      '"Copy citation" with 3 formats',
      'Web Share API on mobile',
    ]},
    { icon: Network, title: '11. Knowledge Graph ⭐', steps: [
      'Sidebar → Search → Knowledge Graph',
      'Click "Build Knowledge Graph"',
      'System processes all chunks (seconds to minutes)',
      'Top concepts + co-occurrence relationships built',
      'List view: table of concepts with frequency and dominant file',
      'Graph view: network diagram — with drag and zoom',
      'Click any concept → details in side panel',
      'See files containing concept + related concepts',
      'Filter by file + search concept',
      'Export JSON of graph',
    ]},
    { icon: Headphones, title: '12. Output Studio ⭐', steps: [
      'Sidebar → Search → Output Studio',
      'Click "Pick files" → one or more',
      'Topic (optional) and keyword filter',
      'Podcast tab: audio summary with TTS — Play button',
      'Flashcards tab: auto-extracted Q&A',
      'Study Summary tab: key points list',
      'Export Word or JSON for each',
    ]},
    { icon: Zap, title: '13. Local Mode (No Key) ⭐', steps: [
      'In Chat with Sources or Mind Map without DeepSeek key',
      'Mode choice modal: "AI (DeepSeek)" or "Local"',
      'Local mode: extractive RAG (original text, no hallucination) + keyword mind map',
      '"Remember" checkbox — persists your choice',
      'Switch modes via "AI/Local" toggle in toolbar',
      'All three speeds available in both modes',
    ]},
    { icon: GitBranch, title: '14. Citation Graph ⭐', steps: [
      'Sidebar → Search → Citation Graph',
      'Click "Build Citation Graph"',
      'Scans all chunks for [number] patterns',
      'Graph of relationships: which file cites which',
      'List view: table of files with in/out degree',
      'Graph view: network visualization',
      'Click node → outgoing/incoming citations + text examples',
      'Semantic Cache: RAG answers stored in IndexedDB',
    ]},
    { icon: AlertTriangle, title: '15. Contradiction Detection ⭐', steps: [
      'In Citation Graph, red dashed edges = contradiction',
      'Node heat: amber (1-2 conflicts) / red (3+ conflicts)',
      'Click red edge → comparison panel with text examples',
      'Three conflict types: polarity (opposite terms), modality (strong/weak), different definition',
      '"Only conflicts" filter in toolbar shows only conflicted nodes',
    ]},
    { icon: Lightbulb, title: '16. Research Gaps ⭐', steps: [
      'Sidebar → Search → Output Studio → "Research Gaps" tab',
      'Select files + gap type (limitation/open problem/suggestion)',
      'Click "Generate" → scan all chunks',
      'Three categories: Limitations (red), Open Problems (amber), Suggestions (green)',
      'Detection patterns: "لا یخلو من إشکال", "یبقی هنا", "محل تأمل", "التحقیق فی..."',
      'Search within gaps + Word/JSON export',
      'Click "Open file" → jump directly to gap location',
    ]},
    { icon: Clock, title: '17. Timeline View ⭐', steps: [
      'In Knowledge Graph, click the "Timeline" button',
      'X-axis: progression in sources (chunk index)',
      'Y-axis: top 15 concepts',
      'Bubble = concept frequency in that chunk (size = count)',
      'Yellow vertical lines = file boundaries',
      'Click bubble → chunk text + "Open file" button',
      'Auto-windowing for large files (many chunks)',
    ]},
    { icon: Zap, title: '18. 3-Signal RRF Search ⭐', steps: [
      'This feature is automatically active in Chat with Sources',
      'Signal 1: Fuse.js (keyword) — weight 1.0',
      'Signal 2: KG concept match — weight 0.7',
      'Signal 3: Personalized PageRank from query concept — weight 0.5',
      'RRF: fuse ranks with 1/(60+rank)',
      'If KG unavailable, falls back to pure Fuse.js',
      'Requires KG built once (auto after that)',
    ]},
  ],
  ar: [
    { icon: Key, title: '1. إعداد المفتاح', steps: ['الإعدادات', 'platform.deepseek.com', 'أدخل المفتاح', 'في localStorage فقط'] },
    { icon: FolderOpen, title: '2. رفع ملف', steps: ['ضع .docx في مجلد التنزيل', 'upload_file.py scan/plan/apply/push', 'build_manifest.py و build_chunks.py'] },
    { icon: FileText, title: '3. قراءة ملف', steps: ['المصادر → المكتبة → الفئة', 'بطاقة الملف → معاينة', '5 تبويبات'] },
    { icon: Search, title: '4. بحث بسيط', steps: ['البحث → الهجين', 'اكتب كلمة مفتاحية', 'ترقيم الصفحات'] },
    { icon: GitBranch, title: '5. تتبع المفهوم', steps: ['اختر الملفات', 'اكتب المفهوم', 'النتائج مجمعة', 'انقر «فتح» → الملف مع تمييز برتقالي ⭐', 'انقر العمود → تصفية حسب المؤلف ⭐'] },
    { icon: Database, title: '6. المحادثة مع المصادر (RAG ذكي) ⭐', steps: ['اختر الوضع', 'اسأل', 'كشف نوع السؤال تلقائياً', 'حلقة استرجاع ذكية', 'إجابة streaming + مصادر'] },
    { icon: Sparkles, title: '7. خريطة ذهنية ⭐', steps: ['تبويب «خريطة»', 'اختر الوضع', 'استخراج', '3 تخطيطات، بحث، تصفية، حفظ، PNG/SVG'] },
    { icon: GitCompare, title: '8. مقارنة', steps: ['زر ⇄ في toolbar', 'Split View', 'تمرير متزامن'] },
    { icon: Quote, title: '9. استشهادات', steps: ['تلقائي ويدوي', 'hover → popover', 'إدارة في «الاستشهادات»'] },
    { icon: Share2, title: '10. مشاركة', steps: ['WhatsApp, Telegram, Eitaa, Email, QR', '3 تنسيقات استشهاد'] },
    { icon: Network, title: '11. خريطة المعرفة ⭐', steps: [
      'البحث → خريطة المعرفة',
      'انقر «بناء خريطة المعرفة»',
      'يعالج النظام جميع الأجزاء',
      'المفاهيم + العلاقات',
      'عرض القائمة + الرسم البياني',
      'انقر على مفهوم → التفاصيل',
      'تصفية حسب الملف + بحث',
      'تصدير JSON',
    ]},
    { icon: Headphones, title: '12. ورشة الإخراج ⭐', steps: [
      'البحث → ورشة الإخراج',
      'اختر الملفات',
      'الموضوع (اختياري) + تصفية',
      'تبويب بودكاست: ملخص صوتي بـ TTS',
      'تبويب بطاقات: أسئلة وأجوبة تلقائية',
      'تبويب ملخص: النقاط الرئيسية',
      'تصدير Word أو JSON',
    ]},
    { icon: Zap, title: '13. الوضع المحلي (بدون مفتاح) ⭐', steps: [
      'في المحادثة أو الخريطة بدون مفتاح',
      'نافذة اختيار الوضع: «AI» أو «محلي»',
      'الوضع المحلي: RAG استخراجي + خريطة بالكلمات',
      'خيار «تذكر» — يحفظ اختيارك',
      'تبديل الوضع عبر زر «AI/محلي»',
    ]},
    { icon: GitBranch, title: '14. خريطة الاستشهادات ⭐', steps: [
      'البحث → خريطة الاستشهادات',
      'انقر «بناء خريطة الاستشهادات»',
      'فحص جميع الأجزاء للأنماط [رقم]',
      'الرسم البياني: أي ملف يستشهد بأي ملف',
      'عرض القائمة + الرسم',
      'انقر على عقدة → استشهادات صادرة/واردة',
      'التخزين المؤقت الدلالي: حفظ إجابات RAG',
    ]},
    { icon: AlertTriangle, title: '15. كشف التناقض ⭐', steps: [
      'في خريطة الاستشهادات، الحواف الحمراء المتقطعة = تناقض',
      'حرارة العقدة: برتقالي (1-2 تناقض) / أحمر (3+ تناقض)',
      'انقر على حافة حمراء → لوحة مقارنة مع أمثلة نصية',
      'ثلاثة أنواع: القطبية (كلمات متضادة)، الوجه (قوي/ضعيف)، تعريف مختلف',
      'تصفية «التناقضات فقط» في شريط الأدوات',
    ]},
    { icon: Lightbulb, title: '16. الفجوات البحثية ⭐', steps: [
      'ورشة الإخراج → تبويب «فجوات بحثية»',
      'اختر الملفات + نوع الفجوة (قيود/مشكلة مفتوحة/اقتراح)',
      'انقر «إنشاء» → فحص جميع الأجزاء',
      'ثلاث فئات: القيود (أحمر)، المشاكل المفتوحة (برتقالي)، الاقتراحات (أخضر)',
      'أنماط الكشف: «لا یخلو من إشکال»، «یبقی هنا»، «محل تأمل»، «التحقیق فی...»',
      'بحث في الفجوات + تصدير Word/JSON',
      'انقر «فتح الملف» → الانتقال المباشر إلى موقع الفجوة',
    ]},
    { icon: Clock, title: '17. العرض الزمني ⭐', steps: [
      'في خريطة المعرفة، انقر على زر «العرض الزمني»',
      'المحور X: التقدم في المصادر',
      'المحور Y: أعلى 15 مفهوماً',
      'فقاعة = تكرار المفهوم في ذلك الجزء',
      'خطوط عمودية صفراء = حدود الملفات',
      'انقر فقاعة → نص الجزء + زر «فتح الملف»',
      'نوافذ تلقائية للملفات الكبيرة',
    ]},
    { icon: Zap, title: '18. بحث RRF ثلاثي الإشارات ⭐', steps: [
      'هذه الميزة نشطة تلقائياً في المحادثة مع المصادر',
      'الإشارة 1: Fuse.js — وزن 1.0',
      'الإشارة 2: مطابقة مفهوم في الخريطة — وزن 0.7',
      'الإشارة 3: PPR من مفهوم السؤال — وزن 0.5',
      'RRF: دمج الرتب بـ 1/(60+rank)',
      'عند عدم توفر الخريطة، العودة إلى Fuse.js',
      'يتطلب بناء الخريطة مرة واحدة',
    ]},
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
  const tabs = TABS_MAP[locale as keyof typeof TABS_MAP] || TABS_MAP.fa;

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