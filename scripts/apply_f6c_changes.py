#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
apply_f6c_changes.py — افزودن بخش راهنما برای «شکاف‌های پژوهشی» (F6-C)
مسیر: D:\targeting\scripts\apply_f6c_changes.py

استفاده:
  python scripts\\apply_f6c_changes.py --dry-run
  python scripts\\apply_f6c_changes.py
"""
import sys
import shutil
from pathlib import Path

if hasattr(sys.stdout, 'reconfigure'):
    try: sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    except Exception: pass

ROOT = Path(r"D:\targeting")
GUIDE_PAGE = ROOT / "frontend" / "src" / "components" / "GuidePage.tsx"

DRY_RUN = "--dry-run" in sys.argv
BACKUP_SUFFIX = ".bak.f6c"


def backup(path: Path):
    if not path.exists(): return
    bak = path.with_suffix(path.suffix + BACKUP_SUFFIX)
    if not bak.exists():
        shutil.copy2(path, bak)
        print(f"    📦 backup: {bak.name}")


def apply_change(path: Path, old: str, new: str, label: str, already: str = None) -> bool:
    if not path.exists():
        print(f"    ❌ پیدا نشد: {path}")
        return False
    content = path.read_text(encoding="utf-8")
    if already and already in content:
        print(f"    ⏭️  {label} — از قبل")
        return True
    if old not in content:
        print(f"    ❌ {label}: الگو پیدا نشد")
        return False
    if DRY_RUN:
        print(f"    🟡 [dry-run] {label}")
        return True
    backup(path)
    path.write_text(content.replace(old, new, 1), encoding="utf-8")
    print(f"    ✅ {label}")
    return True


def step_1_feature():
    print("\n📁 گام ۱: GuidePage — کارت «شکاف‌های پژوهشی»")
    ok_fa = apply_change(
        GUIDE_PAGE,
        "    { icon: AlertTriangle, title: 'کشف تناقض ⭐', desc: 'تشخیص خودکار تناقض بین فایل‌ها بر اساس قطبیت، وجه و تعریف متفاوت — یال‌های قرمز در گراف استنادی' },\n  ],\n  en: [",
        "    { icon: AlertTriangle, title: 'کشف تناقض ⭐', desc: 'تشخیص خودکار تناقض بین فایل‌ها بر اساس قطبیت، وجه و تعریف متفاوت — یال‌های قرمز در گراف استنادی' },\n"
        "    { icon: Lightbulb, title: 'شکاف‌های پژوهشی ⭐', desc: 'استخراج خودکار محدودیت‌ها، مسائل باز و پیشنهادهای پژوهشی از متن — برای پیدا کردن موضوع تحقیق جدید' },\n"
        "  ],\n  en: [",
        "FEATURES.fa",
        already="شکاف‌های پژوهشی ⭐",
    )
    ok_en = apply_change(
        GUIDE_PAGE,
        "    { icon: AlertTriangle, title: 'Contradiction Detection ⭐', desc: 'Auto-detect conflicts between files based on polarity, modality and definition — red edges in Citation Graph' },\n  ],\n  ar: [",
        "    { icon: AlertTriangle, title: 'Contradiction Detection ⭐', desc: 'Auto-detect conflicts between files based on polarity, modality and definition — red edges in Citation Graph' },\n"
        "    { icon: Lightbulb, title: 'Research Gaps ⭐', desc: 'Auto-extract limitations, open problems, and research suggestions from text — to find new research topics' },\n"
        "  ],\n  ar: [",
        "FEATURES.en",
        already="'Research Gaps ⭐'",
    )
    ok_ar = apply_change(
        GUIDE_PAGE,
        "    { icon: AlertTriangle, title: 'كشف التناقض ⭐', desc: 'كشف تلقائي للتناقضات بين الملفات بناءً على القطبية والوجه والتعريف — حواف حمراء في خريطة الاستشهادات' },\n  ],\n};\n\nconst GUIDE = {",
        "    { icon: AlertTriangle, title: 'كشف التناقض ⭐', desc: 'كشف تلقائي للتناقضات بين الملفات بناءً على القطبية والوجه والتعريف — حواف حمراء في خريطة الاستشهادات' },\n"
        "    { icon: Lightbulb, title: 'الفجوات البحثية ⭐', desc: 'استخراج تلقائي للقيود والمشاكل المفتوحة والاقتراحات البحثية من النص' },\n"
        "  ],\n};\n\nconst GUIDE = {",
        "FEATURES.ar",
        already="'الفجوات البحثية ⭐'",
    )
    return ok_fa and ok_en and ok_ar


def step_2_guide():
    print("\n📁 گام ۲: GuidePage — بخش «۱۶. شکاف‌های پژوهشی»")
    ok_fa = apply_change(
        GUIDE_PAGE,
        "      'فیلتر «فقط تناقض‌ها» در toolbar برای نمایش فقط گره‌های دارای تناقض',\n    ]},\n  ],\n  en: [",
        "      'فیلتر «فقط تناقض‌ها» در toolbar برای نمایش فقط گره‌های دارای تناقض',\n    ]},\n"
        "    { icon: Lightbulb, title: '۱۶. شکاف‌های پژوهشی ⭐', steps: [\n"
        "      'سایدبار: جستجو → کارگاه خروجی → تب «شکاف پژوهشی»',\n"
        "      'فایل‌ها را انتخاب کنید + نوع شکاف (محدودیت/مسئله باز/پیشنهاد)',\n"
        "      'کلیک روی «تولید» → اسکن همه chunks',\n"
        "      'سه دسته: محدودیت‌ها (قرمز)، مسائل باز (کهربایی)، پیشنهادها (سبز)',\n"
        "      'الگوهای تشخیص: «لا یخلو من إشکال»، «یبقی هنا»، «محل تأمل»، «التحقیق فی...»',\n"
        "      'جستجو در شکاف‌ها + خروجی Word/JSON',\n"
        "      'کلیک روی «باز کردن فایل» → پرش مستقیم به محل شکاف',\n"
        "    ]},\n"
        "  ],\n  en: [",
        "GUIDE.fa",
        already="'۱۶. شکاف‌های پژوهشی",
    )
    ok_en = apply_change(
        GUIDE_PAGE,
        "      '\"Only conflicts\" filter in toolbar shows only conflicted nodes',\n    ]},\n  ],\n  ar: [",
        "      '\"Only conflicts\" filter in toolbar shows only conflicted nodes',\n    ]},\n"
        "    { icon: Lightbulb, title: '16. Research Gaps ⭐', steps: [\n"
        "      'Sidebar → Search → Output Studio → \"Research Gaps\" tab',\n"
        "      'Select files + gap type (limitation/open problem/suggestion)',\n"
        "      'Click \"Generate\" → scan all chunks',\n"
        "      'Three categories: Limitations (red), Open Problems (amber), Suggestions (green)',\n"
        "      'Detection patterns: \"لا یخلو من إشکال\", \"یبقی هنا\", \"محل تأمل\", \"التحقیق فی...\"',\n"
        "      'Search within gaps + Word/JSON export',\n"
        "      'Click \"Open file\" → jump directly to gap location',\n"
        "    ]},\n"
        "  ],\n  ar: [",
        "GUIDE.en",
        already="'16. Research Gaps",
    )
    ok_ar = apply_change(
        GUIDE_PAGE,
        "      'تصفية «التناقضات فقط» في شريط الأدوات',\n    ]},\n  ],\n};\n\nexport default function GuidePage",
        "      'تصفية «التناقضات فقط» في شريط الأدوات',\n    ]},\n"
        "    { icon: Lightbulb, title: '16. الفجوات البحثية ⭐', steps: [\n"
        "      'ورشة الإخراج → تبويب «فجوات بحثية»',\n"
        "      'اختر الملفات + نوع الفجوة (قيود/مشكلة مفتوحة/اقتراح)',\n"
        "      'انقر «إنشاء» → فحص جميع الأجزاء',\n"
        "      'ثلاث فئات: القيود (أحمر)، المشاكل المفتوحة (برتقالي)، الاقتراحات (أخضر)',\n"
        "      'أنماط الكشف: «لا یخلو من إشکال»، «یبقی هنا»، «محل تأمل»، «التحقیق فی...»',\n"
        "      'بحث في الفجوات + تصدير Word/JSON',\n"
        "      'انقر «فتح الملف» → الانتقال المباشر إلى موقع الفجوة',\n"
        "    ]},\n"
        "  ],\n};\n\nexport default function GuidePage",
        "GUIDE.ar",
        already="'16. الفجوات البحثية",
    )
    return ok_fa and ok_en and ok_ar


def step_3_import():
    print("\n📁 گام ۳: GuidePage — import آیکون Lightbulb")
    if not GUIDE_PAGE.exists():
        print(f"    ❌ پیدا نشد: {GUIDE_PAGE}")
        return False
    content = GUIDE_PAGE.read_text(encoding="utf-8")
    idx_from = content.find("from 'lucide-react'")
    if idx_from == -1:
        print("    ❌ import پیدا نشد")
        return False
    start = max(0, idx_from - 900)
    import_block = content[start:idx_from]
    if "Lightbulb" in import_block:
        print("    ✅ Lightbulb از قبل import شده")
        return True
    if DRY_RUN:
        print("    🟡 [dry-run] Lightbulb باید اضافه شود")
        return True
    backup(GUIDE_PAGE)
    if "AlertTriangle," in import_block:
        new_content = content.replace("AlertTriangle,", "AlertTriangle, Lightbulb,", 1)
        GUIDE_PAGE.write_text(new_content, encoding="utf-8")
        print("    ✅ Lightbulb اضافه شد")
        return True
    print("    ⚠️  AlertTriangle در import نیست — لطفاً دستی Lightbulb را اضافه کن")
    return False


def main():
    print("=" * 60)
    print("🔧 اعمال تغییرات F6-C (شکاف‌های پژوهشی — بخش راهنما)")
    if DRY_RUN:
        print("   حالت: DRY-RUN")
    print("=" * 60)

    if not GUIDE_PAGE.exists():
        print(f"\n❌ پیدا نشد: {GUIDE_PAGE}")
        return 1

    results = []
    for name, fn in [
        ("گام ۱ — کارت قابلیت",     step_1_feature),
        ("گام ۲ — بخش راهنما",       step_2_guide),
        ("گام ۳ — import Lightbulb", step_3_import),
    ]:
        try:
            results.append((name, fn()))
        except Exception as e:
            print(f"    ❌ خطا: {e}")
            results.append((name, False))

    print("\n" + "=" * 60)
    print("📊 خلاصه:")
    print("=" * 60)
    for name, ok in results:
        print(f"  {'✅' if ok else '❌'} {name}")

    ok_count = sum(1 for _, ok in results if ok)
    total = len(results)
    print(f"\n  نتیجه: {ok_count} / {total}")

    if DRY_RUN:
        print("\n💡 بدون --dry-run اجرا کن")
    elif ok_count == total:
        print("\n✅ همه اعمال شد!")
        print("\n🔍 تست لوکال:")
        print("   cd /d D:\\targeting\\frontend")
        print("   rmdir /s /q .next out")
        print("   npm run build")
        print("   cd out")
        print("   npx serve -l 5000")
    return 0 if ok_count == total else 1


if __name__ == "__main__":
    sys.exit(main())