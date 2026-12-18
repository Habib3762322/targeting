#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
apply_f5_changes.py — اعمال خودکار تغییرات فاز F5
مسیر: D:\targeting\scripts\apply_f5_changes.py

تغییرات:
  1. nav-config.ts: افزودن citationGraph به search
  2. SlugContent.tsx: افزودن import + routing
  3. messages/{fa,en,ar}.json: افزودن citationGraph
  4. GuidePage.tsx: افزودن feature + guide (۲ بخش)
  5. RagChat.tsx: تغییر import از rag-engine به rag-with-cache
  6. rag-engine.ts: افزودن RRF در Graph RAG

استفاده:
  python scripts\\apply_f5_changes.py --dry-run
  python scripts\\apply_f5_changes.py
"""
import sys
import shutil
from pathlib import Path

if hasattr(sys.stdout, 'reconfigure'):
    try: sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    except Exception: pass

ROOT = Path(r"D:\targeting")
FRONTEND = ROOT / "frontend"
SRC = FRONTEND / "src"

NAV_CONFIG   = SRC / "lib" / "nav-config.ts"
SLUG_CONTENT = SRC / "components" / "SlugContent.tsx"
GUIDE_PAGE   = SRC / "components" / "GuidePage.tsx"
RAG_ENGINE   = SRC / "lib" / "rag-engine.ts"
RAG_CHAT     = SRC / "components" / "RagChat.tsx"
MESSAGES_FA  = FRONTEND / "messages" / "fa.json"
MESSAGES_EN  = FRONTEND / "messages" / "en.json"
MESSAGES_AR  = FRONTEND / "messages" / "ar.json"

DRY_RUN = "--dry-run" in sys.argv
BACKUP_SUFFIX = ".bak.f5"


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


def step_1_nav():
    print("\n📁 گام ۱: nav-config.ts")
    return apply_change(
        NAV_CONFIG,
        "      { key: 'outputStudio', href: '/search/output-studio' },\n    ],\n  },\n  {\n    key: 'chat',",
        "      { key: 'outputStudio', href: '/search/output-studio' },\n      { key: 'citationGraph', href: '/search/citation-graph' },\n    ],\n  },\n  {\n    key: 'chat',",
        "افزودن citationGraph",
        already="'citationGraph'",
    )


def step_2_slug():
    print("\n📁 گام ۲: SlugContent.tsx")
    ok1 = apply_change(
        SLUG_CONTENT,
        "import OutputStudio from './OutputStudio';",
        "import OutputStudio from './OutputStudio';\nimport CitationGraphPage from './CitationGraphPage';",
        "import CitationGraphPage",
        already="import CitationGraphPage",
    )
    ok2 = apply_change(
        SLUG_CONTENT,
        "  if (slug[0] === 'search' && slug[1] === 'output-studio') {\n    return <OutputStudio locale={locale} />;\n  }",
        "  if (slug[0] === 'search' && slug[1] === 'output-studio') {\n    return <OutputStudio locale={locale} />;\n  }\n\n  if (slug[0] === 'search' && slug[1] === 'citation-graph') {\n    return <CitationGraphPage locale={locale} />;\n  }",
        "routing citation-graph",
        already="'citation-graph'",
    )
    return ok1 and ok2


def step_3_messages():
    print("\n📁 گام ۳: messages/*.json")
    ok_fa = apply_change(MESSAGES_FA,
        '"outputStudio": "کارگاه خروجی",',
        '"outputStudio": "کارگاه خروجی",\n    "citationGraph": "گراف استنادی",',
        "fa.json", already='"citationGraph":')
    ok_en = apply_change(MESSAGES_EN,
        '"outputStudio": "Output Studio",',
        '"outputStudio": "Output Studio",\n    "citationGraph": "Citation Graph",',
        "en.json", already='"citationGraph":')
    ok_ar = apply_change(MESSAGES_AR,
        '"outputStudio": "ورشة الإخراج",',
        '"outputStudio": "ورشة الإخراج",\n    "citationGraph": "خريطة الاستشهادات",',
        "ar.json", already='"citationGraph":')
    return ok_fa and ok_en and ok_ar


def step_4_guide_features():
    print("\n📁 گام ۴: GuidePage FEATURES")
    ok_fa = apply_change(GUIDE_PAGE,
        "    { icon: Zap, title: 'حالت لوکال (بدون کلید) ⭐', desc: 'RAG استخراجی + نقشه ذهنی کلیدواژه‌ای — بدون نیاز به کلید API' },\n  ],\n  en: [",
        "    { icon: Zap, title: 'حالت لوکال (بدون کلید) ⭐', desc: 'RAG استخراجی + نقشه ذهنی کلیدواژه‌ای — بدون نیاز به کلید API' },\n"
        "    { icon: GitBranch, title: 'گراف استنادی ⭐', desc: 'کشف روابط استنادی بین فایل‌ها — کدام فایل به کدام فایل ارجاع می‌دهد' },\n"
        "    { icon: Database, title: 'کش معنایی ⭐', desc: 'ذخیره پاسخ‌های RAG در IndexedDB — پرسش‌های تکراری سریع‌تر' },\n"
        "  ],\n  en: [",
        "FEATURES.fa", already="گراف استنادی ⭐")
    ok_en = apply_change(GUIDE_PAGE,
        "    { icon: Zap, title: 'Local Mode (No Key) ⭐', desc: 'Extractive RAG + keyword mind map — no API key needed' },\n  ],\n  ar: [",
        "    { icon: Zap, title: 'Local Mode (No Key) ⭐', desc: 'Extractive RAG + keyword mind map — no API key needed' },\n"
        "    { icon: GitBranch, title: 'Citation Graph ⭐', desc: 'Discover citation relationships between files' },\n"
        "    { icon: Database, title: 'Semantic Cache ⭐', desc: 'Store RAG responses in IndexedDB — faster repeated queries' },\n"
        "  ],\n  ar: [",
        "FEATURES.en", already="'Citation Graph ⭐'")
    ok_ar = apply_change(GUIDE_PAGE,
        "    { icon: Zap, title: 'الوضع المحلي (بدون مفتاح) ⭐', desc: 'RAG استخراجي + خريطة بالكلمات — بدون مفتاح API' },\n  ],\n};\n\nconst GUIDE = {",
        "    { icon: Zap, title: 'الوضع المحلي (بدون مفتاح) ⭐', desc: 'RAG استخراجي + خريطة بالكلمات — بدون مفتاح API' },\n"
        "    { icon: GitBranch, title: 'خريطة الاستشهادات ⭐', desc: 'اكتشف علاقات الاستشهاد بين الملفات' },\n"
        "    { icon: Database, title: 'التخزين المؤقت الدلالي ⭐', desc: 'حفظ استجابات RAG في IndexedDB' },\n"
        "  ],\n};\n\nconst GUIDE = {",
        "FEATURES.ar", already="'خريطة الاستشهادات ⭐'")
    return ok_fa and ok_en and ok_ar


def step_5_guide_sections():
    print("\n📁 گام ۵: GuidePage GUIDE")
    ok_fa = apply_change(GUIDE_PAGE,
        "      'در هر سه حالت سریع/متعادل/کامل',\n    ]},\n  ],\n  en: [",
        "      'در هر سه حالت سریع/متعادل/کامل',\n    ]},\n"
        "    { icon: GitBranch, title: '۱۴. گراف استنادی ⭐', steps: [\n"
        "      'سایدبار: جستجو → گراف استنادی',\n"
        "      'کلیک روی «ساخت گراف استنادی»',\n"
        "      'سیستم الگوی [شماره] را در همه chunks اسکن می‌کند',\n"
        "      'گراف روابط: کدام فایل به کدام فایل ارجاع می‌دهد',\n"
        "      'نمای «لیست»: جدول فایل‌ها با درجه ورودی/خروجی',\n"
        "      'نمای «گراف»: نمایش شبکه‌ای روابط',\n"
        "      'کلیک روی گره → استنادات صادر/وارد + نمونه‌های متن',\n"
        "      'کش معنایی: پاسخ‌های RAG در IndexedDB — پرسش‌های تکراری سریع‌تر',\n"
        "    ]},\n"
        "  ],\n  en: [",
        "GUIDE.fa", already="'۱۴. گراف استنادی")
    ok_en = apply_change(GUIDE_PAGE,
        "      'All three speeds available in both modes',\n    ]},\n  ],\n  ar: [",
        "      'All three speeds available in both modes',\n    ]},\n"
        "    { icon: GitBranch, title: '14. Citation Graph ⭐', steps: [\n"
        "      'Sidebar → Search → Citation Graph',\n"
        "      'Click \"Build Citation Graph\"',\n"
        "      'Scans all chunks for [number] patterns',\n"
        "      'Graph of relationships: which file cites which',\n"
        "      'List view: table of files with in/out degree',\n"
        "      'Graph view: network visualization',\n"
        "      'Click node → outgoing/incoming citations + text examples',\n"
        "      'Semantic Cache: RAG answers stored in IndexedDB',\n"
        "    ]},\n"
        "  ],\n  ar: [",
        "GUIDE.en", already="'14. Citation Graph")
    ok_ar = apply_change(GUIDE_PAGE,
        "      'تبديل الوضع عبر زر «AI/محلي»',\n    ]},\n  ],\n};\n\nexport default function GuidePage",
        "      'تبديل الوضع عبر زر «AI/محلي»',\n    ]},\n"
        "    { icon: GitBranch, title: '14. خريطة الاستشهادات ⭐', steps: [\n"
        "      'البحث → خريطة الاستشهادات',\n"
        "      'انقر «بناء خريطة الاستشهادات»',\n"
        "      'فحص جميع الأجزاء للأنماط [رقم]',\n"
        "      'الرسم البياني: أي ملف يستشهد بأي ملف',\n"
        "      'عرض القائمة + الرسم',\n"
        "      'انقر على عقدة → استشهادات صادرة/واردة',\n"
        "      'التخزين المؤقت الدلالي: حفظ إجابات RAG',\n"
        "    ]},\n"
        "  ],\n};\n\nexport default function GuidePage",
        "GUIDE.ar", already="'14. خريطة الاستشهادات")
    return ok_fa and ok_en and ok_ar


def step_6_rag_chat_import():
    print("\n📁 گام ۶: RagChat.tsx — import از rag-with-cache")
    # ماژول rag-with-cache هم askRag و هم getRagStats رو re-export می‌کنه
    return apply_change(
        RAG_CHAT,
        "import { askRag, getRagStats, type RagMode } from '@/lib/rag-engine';",
        "import { askRag } from '@/lib/rag-with-cache';\nimport { getRagStats, type RagMode } from '@/lib/rag-engine';",
        "import از rag-with-cache",
        already="from '@/lib/rag-with-cache'",
    )


def main():
    print("=" * 60)
    print("🔧 اعمال تغییرات فاز F5 (Citation Graph + Semantic Cache)")
    if DRY_RUN:
        print("   حالت: DRY-RUN")
    print("=" * 60)

    if not ROOT.exists():
        print(f"❌ ریشه پیدا نشد: {ROOT}")
        return 1

    results = []
    for name, fn in [
        ("گام ۱ — nav-config",        step_1_nav),
        ("گام ۲ — SlugContent",       step_2_slug),
        ("گام ۳ — messages",          step_3_messages),
        ("گام ۴ — Guide FEATURES",    step_4_guide_features),
        ("گام ۵ — Guide GUIDE",       step_5_guide_sections),
        ("گام ۶ — RagChat import",    step_6_rag_chat_import),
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