#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
apply_f6d_changes.py — اعمال F6-D (RRF سه‌سیگنالی) + بخش راهنما
مسیر: D:\targeting\scripts\apply_f6d_changes.py
"""
import sys, shutil
from pathlib import Path

if hasattr(sys.stdout, 'reconfigure'):
    try: sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    except Exception: pass

ROOT = Path(r"D:\targeting")
SRC = ROOT / "frontend" / "src"
RAG_ENGINE = SRC / "lib" / "rag-engine.ts"
GUIDE_PAGE = SRC / "components" / "GuidePage.tsx"

DRY_RUN = "--dry-run" in sys.argv
BACKUP_SUFFIX = ".bak.f6d"


def backup(path: Path):
    if not path.exists(): return
    bak = path.with_suffix(path.suffix + BACKUP_SUFFIX)
    if not bak.exists():
        shutil.copy2(path, bak)
        print(f"    📦 backup: {bak.name}")


def apply_change(path, old, new, label, already=None):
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


def step_1_rag():
    print("\n📁 گام ۱: rag-engine.ts — RRF سه‌سیگنالی")
    return apply_change(
        RAG_ENGINE,
        "  // ===== مرحله ۲: جستجوی اولیه =====\n"
        "  let searchResults = fuse.search(query).slice(0, topK);\n"
        "  let retrievalLoop = 1;",
        "  // ===== مرحله ۲: جستجوی اولیه =====\n"
        "  let searchResults = fuse.search(query).slice(0, topK);\n"
        "  let retrievalLoop = 1;\n\n"
        "  // ===== F6-D: RRF سه‌سیگنالی (کلیدواژه + مفهوم + PPR) =====\n"
        "  try {\n"
        "    const kg = await getCachedKG();\n"
        "    if (kg && kg.concepts.length > 0) {\n"
        "      const { searchWithRRF } = await import('./rrf-search');\n"
        "      const rrfResults = await searchWithRRF(query, kg, topK, fuse);\n"
        "      if (rrfResults.length > 0) {\n"
        "        searchResults = rrfResults;\n"
        "      }\n"
        "    }\n"
        "  } catch (e) {\n"
        "    // در صورت خطا، Fuse.js (که از قبل داریم) ادامه می‌دهد\n"
        "  }",
        "RRF در askRag",
        already="searchWithRRF",
    )


def step_2_guide_feature():
    print("\n📁 گام ۲: GuidePage — کارت «RRF سه‌سیگنالی»")
    ok_fa = apply_change(
        GUIDE_PAGE,
        "    { icon: Lightbulb, title: 'شکاف‌های پژوهشی ⭐', desc: 'استخراج خودکار محدودیت‌ها، مسائل باز و پیشنهادهای پژوهشی از متن — برای پیدا کردن موضوع تحقیق جدید' },\n  ],\n  en: [",
        "    { icon: Lightbulb, title: 'شکاف‌های پژوهشی ⭐', desc: 'استخراج خودکار محدودیت‌ها، مسائل باز و پیشنهادهای پژوهشی از متن — برای پیدا کردن موضوع تحقیق جدید' },\n"
        "    { icon: Zap, title: 'جستجوی RRF سه‌سیگنالی ⭐', desc: 'ترکیب هوشمند سه سیگنال (کلیدواژه + مفهوم گراف دانش + Personalized PageRank) — دقت بالاتر در RAG' },\n"
        "  ],\n  en: [",
        "FEATURES.fa",
        already="جستجوی RRF سه‌سیگنالی ⭐",
    )
    ok_en = apply_change(
        GUIDE_PAGE,
        "    { icon: Lightbulb, title: 'Research Gaps ⭐', desc: 'Auto-extract limitations, open problems, and research suggestions from text — to find new research topics' },\n  ],\n  ar: [",
        "    { icon: Lightbulb, title: 'Research Gaps ⭐', desc: 'Auto-extract limitations, open problems, and research suggestions from text — to find new research topics' },\n"
        "    { icon: Zap, title: '3-Signal RRF Search ⭐', desc: 'Smart fusion of 3 signals (keyword + KG concept + Personalized PageRank) — higher RAG accuracy' },\n"
        "  ],\n  ar: [",
        "FEATURES.en",
        already="'3-Signal RRF Search ⭐'",
    )
    ok_ar = apply_change(
        GUIDE_PAGE,
        "    { icon: Lightbulb, title: 'الفجوات البحثية ⭐', desc: 'استخراج تلقائي للقيود والمشاكل المفتوحة والاقتراحات البحثية من النص' },\n  ],\n};\n\nconst GUIDE = {",
        "    { icon: Lightbulb, title: 'الفجوات البحثية ⭐', desc: 'استخراج تلقائي للقيود والمشاكل المفتوحة والاقتراحات البحثية من النص' },\n"
        "    { icon: Zap, title: 'بحث RRF ثلاثي الإشارات ⭐', desc: 'دمج ذكي لثلاث إشارات (كلمة مفتاحية + مفهوم من الخريطة + PPR) — دقة أعلى في RAG' },\n"
        "  ],\n};\n\nconst GUIDE = {",
        "FEATURES.ar",
        already="'بحث RRF ثلاثي الإشارات ⭐'",
    )
    return ok_fa and ok_en and ok_ar


def step_3_guide_section():
    print("\n📁 گام ۳: GuidePage — بخش «۱۸. جستجوی RRF»")
    ok_fa = apply_change(
        GUIDE_PAGE,
        "      'پنجره‌بندی خودکار برای فایل‌های بزرگ (chunkهای زیاد)',\n    ]},\n  ],\n  en: [",
        "      'پنجره‌بندی خودکار برای فایل‌های بزرگ (chunkهای زیاد)',\n    ]},\n"
        "    { icon: Zap, title: '۱۸. جستجوی RRF سه‌سیگنالی ⭐', steps: [\n"
        "      'این قابلیت به‌طور خودکار در چت با منابع فعال است',\n"
        "      'سیگنال ۱: Fuse.js (کلیدواژه) — وزن ۱.۰',\n"
        "      'سیگنال ۲: تطبیق مفهوم در گراف دانش — وزن ۰.۷',\n"
        "      'سیگنال ۳: Personalized PageRank از مفهوم پرسش — وزن ۰.۵',\n"
        "      'RRF: ترکیب رتبه‌ها با فرمول 1/(60+rank)',\n"
        "      'اگر گراف دانش موجود نباشد، به Fuse.js خالص برمی‌گردد',\n"
        "      'نیاز به گراف دانش فعال (یک بار بساز) — بعد از آن خودکار',\n"
        "    ]},\n"
        "  ],\n  en: [",
        "GUIDE.fa",
        already="'۱۸. جستجوی RRF",
    )
    ok_en = apply_change(
        GUIDE_PAGE,
        "      'Auto-windowing for large files (many chunks)',\n    ]},\n  ],\n  ar: [",
        "      'Auto-windowing for large files (many chunks)',\n    ]},\n"
        "    { icon: Zap, title: '18. 3-Signal RRF Search ⭐', steps: [\n"
        "      'This feature is automatically active in Chat with Sources',\n"
        "      'Signal 1: Fuse.js (keyword) — weight 1.0',\n"
        "      'Signal 2: KG concept match — weight 0.7',\n"
        "      'Signal 3: Personalized PageRank from query concept — weight 0.5',\n"
        "      'RRF: fuse ranks with 1/(60+rank)',\n"
        "      'If KG unavailable, falls back to pure Fuse.js',\n"
        "      'Requires KG built once (auto after that)',\n"
        "    ]},\n"
        "  ],\n  ar: [",
        "GUIDE.en",
        already="'18. 3-Signal RRF Search",
    )
    ok_ar = apply_change(
        GUIDE_PAGE,
        "      'نوافذ تلقائية للملفات الكبيرة',\n    ]},\n  ],\n};\n\nexport default function GuidePage",
        "      'نوافذ تلقائية للملفات الكبيرة',\n    ]},\n"
        "    { icon: Zap, title: '18. بحث RRF ثلاثي الإشارات ⭐', steps: [\n"
        "      'هذه الميزة نشطة تلقائياً في المحادثة مع المصادر',\n"
        "      'الإشارة 1: Fuse.js — وزن 1.0',\n"
        "      'الإشارة 2: مطابقة مفهوم في الخريطة — وزن 0.7',\n"
        "      'الإشارة 3: PPR من مفهوم السؤال — وزن 0.5',\n"
        "      'RRF: دمج الرتب بـ 1/(60+rank)',\n"
        "      'عند عدم توفر الخريطة، العودة إلى Fuse.js',\n"
        "      'يتطلب بناء الخريطة مرة واحدة',\n"
        "    ]},\n"
        "  ],\n};\n\nexport default function GuidePage",
        "GUIDE.ar",
        already="'18. بحث RRF ثلاثي الإشارات",
    )
    return ok_fa and ok_en and ok_ar


def main():
    print("=" * 60)
    print("🔧 اعمال تغییرات F6-D (RRF سه‌سیگنالی)")
    if DRY_RUN: print("   حالت: DRY-RUN")
    print("=" * 60)

    results = []
    for name, fn in [
        ("گام ۱ — RRF در rag-engine", step_1_rag),
        ("گام ۲ — Guide FEATURES",     step_2_guide_feature),
        ("گام ۳ — Guide بخش ۱۸",        step_3_guide_section),
    ]:
        try: results.append((name, fn()))
        except Exception as e:
            print(f"    ❌ خطا: {e}")
            results.append((name, False))

    print("\n" + "=" * 60)
    print("📊 خلاصه:")
    for name, ok in results:
        print(f"  {'✅' if ok else '❌'} {name}")
    ok_count = sum(1 for _, ok in results if ok)
    print(f"\n  نتیجه: {ok_count} / {len(results)}")

    if not DRY_RUN and ok_count == len(results):
        print("\n✅ همه اعمال شد!")
        print("\n🔍 تست:")
        print("   cd /d D:\\targeting\\frontend")
        print("   rmdir /s /q .next out")
        print("   npm run build")
        print("   cd out && npx serve -l 5000")
    return 0 if ok_count == len(results) else 1


if __name__ == "__main__":
    sys.exit(main())