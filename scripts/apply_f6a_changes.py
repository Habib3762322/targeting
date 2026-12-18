#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
apply_f6a_changes.py — افزودن بخش راهنما برای کشف تناقض (F6-A)
مسیر: D:\targeting\scripts\apply_f6a_changes.py

استفاده:
  python scripts\\apply_f6a_changes.py --dry-run
  python scripts\\apply_f6a_changes.py
"""
import sys
import shutil
from pathlib import Path

if hasattr(sys.stdout, 'reconfigure'):
    try: sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    except Exception: pass

ROOT = Path(r"D:\targeting")
FRONTEND = ROOT / "frontend"
GUIDE_PAGE = FRONTEND / "src" / "components" / "GuidePage.tsx"

DRY_RUN = "--dry-run" in sys.argv
BACKUP_SUFFIX = ".bak.f6a"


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


def step_1_feature_card():
    print("\n📁 گام ۱: GuidePage — کارت جدید «کشف تناقض»")
    # fa
    ok_fa = apply_change(
        GUIDE_PAGE,
        "    { icon: Database, title: 'کش معنایی ⭐', desc: 'ذخیره پاسخ‌های RAG در IndexedDB — پرسش‌های تکراری سریع‌تر' },\n  ],\n  en: [",
        "    { icon: Database, title: 'کش معنایی ⭐', desc: 'ذخیره پاسخ‌های RAG در IndexedDB — پرسش‌های تکراری سریع‌تر' },\n"
        "    { icon: AlertTriangle, title: 'کشف تناقض ⭐', desc: 'تشخیص خودکار تناقض بین فایل‌ها بر اساس قطبیت، وجه و تعریف متفاوت — یال‌های قرمز در گراف استنادی' },\n"
        "  ],\n  en: [",
        "FEATURES.fa",
        already="کشف تناقض ⭐",
    )
    # en
    ok_en = apply_change(
        GUIDE_PAGE,
        "    { icon: Database, title: 'Semantic Cache ⭐', desc: 'Store RAG responses in IndexedDB — faster repeated queries' },\n  ],\n  ar: [",
        "    { icon: Database, title: 'Semantic Cache ⭐', desc: 'Store RAG responses in IndexedDB — faster repeated queries' },\n"
        "    { icon: AlertTriangle, title: 'Contradiction Detection ⭐', desc: 'Auto-detect conflicts between files based on polarity, modality and definition — red edges in Citation Graph' },\n"
        "  ],\n  ar: [",
        "FEATURES.en",
        already="'Contradiction Detection ⭐'",
    )
    # ar
    ok_ar = apply_change(
        GUIDE_PAGE,
        "    { icon: Database, title: 'التخزين المؤقت الدلالي ⭐', desc: 'حفظ استجابات RAG في IndexedDB' },\n  ],\n};\n\nconst GUIDE = {",
        "    { icon: Database, title: 'التخزين المؤقت الدلالي ⭐', desc: 'حفظ استجابات RAG في IndexedDB' },\n"
        "    { icon: AlertTriangle, title: 'كشف التناقض ⭐', desc: 'كشف تلقائي للتناقضات بين الملفات بناءً على القطبية والوجه والتعريف — حواف حمراء في خريطة الاستشهادات' },\n"
        "  ],\n};\n\nconst GUIDE = {",
        "FEATURES.ar",
        already="'كشف التناقض ⭐'",
    )
    return ok_fa and ok_en and ok_ar


def step_2_guide_section():
    print("\n📁 گام ۲: GuidePage — بخش «۱۵. کشف تناقض»")
    # fa
    ok_fa = apply_change(
        GUIDE_PAGE,
        "      'کش معنایی: پاسخ‌های RAG در IndexedDB — پرسش‌های تکراری سریع‌تر',\n    ]},\n  ],\n  en: [",
        "      'کش معنایی: پاسخ‌های RAG در IndexedDB — پرسش‌های تکراری سریع‌تر',\n"
        "    ]},\n"
        "    { icon: AlertTriangle, title: '۱۵. کشف تناقض ⭐', steps: [\n"
        "      'در گراف استنادی، یال‌های قرمز (خط‌چین) = تناقض',\n"
        "      'گرمای گره: زرد (۱-۲ تناقض) / قرمز (۳+ تناقض)',\n"
        "      'کلیک روی یال قرمز → پنل مقایسه با نمونه‌های متن',\n"
        "      'سه نوع تناقض: قطبیت (واژه‌های متضاد)، وجه (قوی/ضعیف)، تعریف متفاوت',\n"
        "      'فیلتر «فقط تناقض‌ها» در toolbar برای نمایش فقط گره‌های دارای تناقض',\n"
        "    ]},\n"
        "  ],\n  en: [",
        "GUIDE.fa",
        already="'۱۵. کشف تناقض",
    )
    # en
    ok_en = apply_change(
        GUIDE_PAGE,
        "      'Semantic Cache: RAG answers stored in IndexedDB',\n    ]},\n  ],\n  ar: [",
        "      'Semantic Cache: RAG answers stored in IndexedDB',\n"
        "    ]},\n"
        "    { icon: AlertTriangle, title: '15. Contradiction Detection ⭐', steps: [\n"
        "      'In Citation Graph, red dashed edges = contradiction',\n"
        "      'Node heat: amber (1-2 conflicts) / red (3+ conflicts)',\n"
        "      'Click red edge → comparison panel with text examples',\n"
        "      'Three conflict types: polarity (opposite terms), modality (strong/weak), different definition',\n"
        "      '\"Only conflicts\" filter in toolbar shows only conflicted nodes',\n"
        "    ]},\n"
        "  ],\n  ar: [",
        "GUIDE.en",
        already="'15. Contradiction Detection",
    )
    # ar
    ok_ar = apply_change(
        GUIDE_PAGE,
        "      'التخزين المؤقت الدلالي: حفظ إجابات RAG',\n    ]},\n  ],\n};\n\nexport default function GuidePage",
        "      'التخزين المؤقت الدلالي: حفظ إجابات RAG',\n"
        "    ]},\n"
        "    { icon: AlertTriangle, title: '15. كشف التناقض ⭐', steps: [\n"
        "      'في خريطة الاستشهادات، الحواف الحمراء المتقطعة = تناقض',\n"
        "      'حرارة العقدة: برتقالي (1-2 تناقض) / أحمر (3+ تناقض)',\n"
        "      'انقر على حافة حمراء → لوحة مقارنة مع أمثلة نصية',\n"
        "      'ثلاثة أنواع: القطبية (كلمات متضادة)، الوجه (قوي/ضعيف)، تعريف مختلف',\n"
        "      'تصفية «التناقضات فقط» في شريط الأدوات',\n"
        "    ]},\n"
        "  ],\n};\n\nexport default function GuidePage",
        "GUIDE.ar",
        already="'15. كشف التناقض",
    )
    return ok_fa and ok_en and ok_ar


def step_3_guide_import():
    print("\n📁 گام ۳: GuidePage — import آیکون AlertTriangle")
    if not GUIDE_PAGE.exists():
        print(f"    ❌ پیدا نشد: {GUIDE_PAGE}")
        return False
    content = GUIDE_PAGE.read_text(encoding="utf-8")
    idx_from = content.find("from 'lucide-react'")
    if idx_from == -1:
        print("    ❌ import از lucide-react پیدا نشد")
        return False
    start = max(0, idx_from - 900)
    import_block = content[start:idx_from]
    if "AlertTriangle" in import_block:
        print("    ✅ AlertTriangle از قبل import شده")
        return True
    if DRY_RUN:
        print("    🟡 [dry-run] AlertTriangle باید اضافه شود")
        return True
    backup(GUIDE_PAGE)
    # اضافه کردن بعد از Network
    if "Network," in import_block:
        new_content = content.replace("Network,", "Network, AlertTriangle,", 1)
        GUIDE_PAGE.write_text(new_content, encoding="utf-8")
        print("    ✅ AlertTriangle اضافه شد")
        return True
    print("    ⚠️  Network در import نیست — لطفاً دستی AlertTriangle را اضافه کن")
    return False


def main():
    print("=" * 60)
    print("🔧 اعمال تغییرات F6-A (کشف تناقض — بخش راهنما)")
    if DRY_RUN:
        print("   حالت: DRY-RUN")
    print("=" * 60)

    if not GUIDE_PAGE.exists():
        print(f"\n❌ فایل پیدا نشد: {GUIDE_PAGE}")
        return 1

    results = []
    for name, fn in [
        ("گام ۱ — کارت قابلیت",       step_1_feature_card),
        ("گام ۲ — بخش راهنما",         step_2_guide_section),
        ("گام ۳ — import AlertTriangle", step_3_guide_import),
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