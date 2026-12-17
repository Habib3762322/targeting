#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
apply_kg_changes.py — اعمال خودکار تغییرات فاز F4 (Knowledge Graph)
مسیر: D:\targeting\scripts\apply_kg_changes.py

این اسکریپت ۵ فایل را ویرایش می‌کند:
  1. frontend/src/lib/nav-config.ts       (افزودن knowledgeGraph به search)
  2. frontend/src/components/SlugContent.tsx (افزودن import + routing)
  3. frontend/messages/{fa,en,ar}.json    (افزودن کلید knowledgeGraph)
  4. frontend/src/components/GuidePage.tsx (افزودن کارت + بخش راهنما)
  5. بررسی import Network در GuidePage

نکات:
  - Idempotent: اگر تغییر از قبل اعمال شده باشد، skip می‌کند
  - Backup: قبل از هر تغییر، نسخه .bak ذخیره می‌کند
  - --dry-run: فقط گزارش می‌دهد، چیزی تغییر نمی‌دهد

استفاده:
  python scripts\\apply_kg_changes.py --dry-run      # بررسی فقط
  python scripts\\apply_kg_changes.py                 # اعمال واقعی
"""
import sys
import shutil
import re
from pathlib import Path

# ===== تنظیمات console برای UTF-8 =====
if hasattr(sys.stdout, 'reconfigure'):
    try:
        sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    except Exception:
        pass

# ===== مسیرها =====
ROOT = Path(r"D:\targeting")
FRONTEND = ROOT / "frontend"
SRC = FRONTEND / "src"

NAV_CONFIG    = SRC / "lib" / "nav-config.ts"
SLUG_CONTENT  = SRC / "components" / "SlugContent.tsx"
GUIDE_PAGE    = SRC / "components" / "GuidePage.tsx"
MESSAGES_FA   = FRONTEND / "messages" / "fa.json"
MESSAGES_EN   = FRONTEND / "messages" / "en.json"
MESSAGES_AR   = FRONTEND / "messages" / "ar.json"

DRY_RUN = "--dry-run" in sys.argv
BACKUP_SUFFIX = ".bak"


def backup_if_not_exists(path: Path):
    """اگر فایل .bak از قبل نیست، بساز"""
    if not path.exists():
        return
    bak = path.with_suffix(path.suffix + BACKUP_SUFFIX)
    if not bak.exists():
        shutil.copy2(path, bak)
        print(f"    📦 backup ساخته شد: {bak.name}")


def apply_change(
    path: Path,
    old: str,
    new: str,
    label: str,
    already_check: str = None,
) -> bool:
    """
    اعمال یک تغییر idempotent.
    - اگر already_check در محتوا بود → از قبل اعمال شده → skip
    - اگر old در محتوا نبود → خطا
    - در غیر این صورت old → new
    """
    if not path.exists():
        print(f"    ❌ فایل پیدا نشد: {path}")
        return False

    content = path.read_text(encoding="utf-8")

    if already_check and already_check in content:
        print(f"    ⏭️  {label} — از قبل اعمال شده")
        return True

    if old not in content:
        print(f"    ❌ {label}: الگو پیدا نشد در {path.name}")
        print(f"       الگو: {repr(old[:80])}...")
        return False

    if DRY_RUN:
        print(f"    🟡 [dry-run] {label} — آماده اعمال")
        return True

    backup_if_not_exists(path)
    new_content = content.replace(old, new, 1)
    path.write_text(new_content, encoding="utf-8")
    print(f"    ✅ {label} — اعمال شد")
    return True


# =========================================================
# گام ۱: nav-config.ts
# =========================================================
def step_1_nav_config() -> bool:
    print("\n📁 گام ۱: nav-config.ts")
    old = (
        "      { key: 'traceSearch', href: '/search/trace' },\n"
        "    ],\n"
        "  },\n"
        "  {\n"
        "    key: 'chat',"
    )
    new = (
        "      { key: 'traceSearch', href: '/search/trace' },\n"
        "      { key: 'knowledgeGraph', href: '/search/knowledge-graph' },\n"
        "    ],\n"
        "  },\n"
        "  {\n"
        "    key: 'chat',"
    )
    return apply_change(
        NAV_CONFIG, old, new,
        label="افزودن knowledgeGraph به search.children",
        already_check="'knowledgeGraph'",
    )


# =========================================================
# گام ۲: SlugContent.tsx
# =========================================================
def step_2_slug_content() -> bool:
    print("\n📁 گام ۲: SlugContent.tsx")

    # ۲-الف: import
    ok1 = apply_change(
        SLUG_CONTENT,
        "import RagChat from './RagChat';",
        "import RagChat from './RagChat';\nimport KnowledgeGraphPage from './KnowledgeGraphPage';",
        label="افزودن import KnowledgeGraphPage",
        already_check="import KnowledgeGraphPage",
    )

    # ۲-ب: routing block
    ok2 = apply_change(
        SLUG_CONTENT,
        "  if (slug[0] === 'search' && slug[1] === 'trace') {\n"
        "    return <TracePage locale={locale} />;\n"
        "  }",
        "  if (slug[0] === 'search' && slug[1] === 'trace') {\n"
        "    return <TracePage locale={locale} />;\n"
        "  }\n"
        "\n"
        "  if (slug[0] === 'search' && slug[1] === 'knowledge-graph') {\n"
        "    return <KnowledgeGraphPage locale={locale} />;\n"
        "  }",
        label="افزودن بلاک routing",
        already_check="knowledge-graph",
    )

    return ok1 and ok2


# =========================================================
# گام ۳: فایل‌های ترجمه JSON
# =========================================================
def step_3_messages() -> bool:
    print("\n📁 گام ۳: فایل‌های ترجمه")
    ok_fa = apply_change(
        MESSAGES_FA,
        '"traceSearch": "رهگیری مفهوم",',
        '"traceSearch": "رهگیری مفهوم",\n    "knowledgeGraph": "گراف دانش",',
        label="fa.json: knowledgeGraph",
        already_check='"knowledgeGraph":',
    )
    ok_en = apply_change(
        MESSAGES_EN,
        '"traceSearch": "Concept Trace",',
        '"traceSearch": "Concept Trace",\n    "knowledgeGraph": "Knowledge Graph",',
        label="en.json: knowledgeGraph",
        already_check='"knowledgeGraph":',
    )
    ok_ar = apply_change(
        MESSAGES_AR,
        '"traceSearch": "تتبع المفهوم",',
        '"traceSearch": "تتبع المفهوم",\n    "knowledgeGraph": "خريطة المعرفة",',
        label="ar.json: knowledgeGraph",
        already_check='"knowledgeGraph":',
    )
    return ok_fa and ok_en and ok_ar


# =========================================================
# گام ۴: GuidePage — کارت‌های قابلیت (FEATURES)
# =========================================================
def step_4_guide_features() -> bool:
    print("\n📁 گام ۴: GuidePage.tsx — کارت‌های FEATURES")

    ok_fa = apply_change(
        GUIDE_PAGE,
        "    { icon: BookOpen, title: 'تاریخ سه‌گانه', desc: 'شمسی، قمری، میلادی در هدر با رنگ‌بندی.' },\n  ],",
        "    { icon: BookOpen, title: 'تاریخ سه‌گانه', desc: 'شمسی، قمری، میلادی در هدر با رنگ‌بندی.' },\n    { icon: Network, title: 'گراف دانش (Knowledge Graph) ⭐', desc: 'کشف روابط معنادار بین مفاهیم در همه منابع — هم‌رخدادی کلیدواژه‌ها — لوکال، بدون کلید API' },\n  ],",
        label="FEATURES.fa: کارت گراف دانش",
        already_check="گراف دانش (Knowledge Graph)",
    )
    ok_en = apply_change(
        GUIDE_PAGE,
        "    { icon: BookOpen, title: 'Triple Date', desc: 'Shamsi, Qamari, Miladi in header.' },\n  ],",
        "    { icon: BookOpen, title: 'Triple Date', desc: 'Shamsi, Qamari, Miladi in header.' },\n    { icon: Network, title: 'Knowledge Graph ⭐', desc: 'Discover meaningful relationships between concepts across all resources — local, no API key' },\n  ],",
        label="FEATURES.en: کارت گراف دانش",
        already_check="'Knowledge Graph ⭐'",
    )
    ok_ar = apply_change(
        GUIDE_PAGE,
        "    { icon: BookOpen, title: 'تاريخ ثلاثي', desc: 'شمسی، قمری، میلادی.' },\n  ],",
        "    { icon: BookOpen, title: 'تاريخ ثلاثي', desc: 'شمسی، قمری، میلادی.' },\n    { icon: Network, title: 'خريطة المعرفة ⭐', desc: 'اكتشف العلاقات بين المفاهيم في جميع الموارد — محلي، بدون مفتاح' },\n  ],",
        label="FEATURES.ar: کارت گراف دانش",
        already_check="'خريطة المعرفة ⭐'",
    )
    return ok_fa and ok_en and ok_ar


# =========================================================
# گام ۵: GuidePage — بخش‌های راهنما (GUIDE)
# =========================================================
def step_5_guide_sections() -> bool:
    print("\n📁 گام ۵: GuidePage.tsx — بخش‌های GUIDE")

    # fa
    ok_fa = apply_change(
        GUIDE_PAGE,
        "    { icon: Share2, title: '۱۰. اشتراک‌گذاری', steps: [\n"
        "      'هر جا دکمه «اشتراک» دیدید کلیک کنید',\n"
        "      'WhatsApp، Telegram، Eitaa، Email، QR Code',\n"
        "      '«کپی ارجاع» با ۳ قالب: حوزوی، APA، Chicago',\n"
        "      'Web Share API در موبایل (share native)',\n"
        "    ]},\n"
        "  ],",
        "    { icon: Share2, title: '۱۰. اشتراک‌گذاری', steps: [\n"
        "      'هر جا دکمه «اشتراک» دیدید کلیک کنید',\n"
        "      'WhatsApp، Telegram، Eitaa، Email، QR Code',\n"
        "      '«کپی ارجاع» با ۳ قالب: حوزوی، APA، Chicago',\n"
        "      'Web Share API در موبایل (share native)',\n"
        "    ]},\n"
        "    { icon: Network, title: '۱۱. گراف دانش ⭐', steps: [\n"
        "      'سایدبار: جستجو → گراف دانش',\n"
        "      'کلیک روی «ساخت گراف دانش»',\n"
        "      'سیستم همه chunks را پردازش می‌کند (چند ثانیه تا چند دقیقه)',\n"
        "      'مفاهیم پرتکرار + روابط هم‌رخدادی آن‌ها ساخته می‌شود',\n"
        "      'نمای «لیست»: جدول مفاهیم با فراوانی و فایل‌های غالب',\n"
        "      'نمای «گراف»: نمودار شبکه‌ای — با drag و zoom',\n"
        "      'کلیک روی هر مفهوم → جزئیات در پنل سمت چپ',\n"
        "      'مشاهده فایل‌های حاوی مفهوم + مفاهیم مرتبط',\n"
        "      'فیلتر بر اساس فایل + جستجوی مفهوم',\n"
        "      'خروجی JSON از گراف',\n"
        "    ]},\n"
        "  ],",
        label="GUIDE.fa: بخش ۱۱",
        already_check="'۱۱. گراف دانش",
    )

    # en
    ok_en = apply_change(
        GUIDE_PAGE,
        "    { icon: Share2, title: '10. Sharing', steps: [\n"
        "      'Click \"Share\" wherever seen',\n"
        "      'WhatsApp, Telegram, Eitaa, Email, QR Code',\n"
        "      '\"Copy citation\" with 3 formats',\n"
        "      'Web Share API on mobile',\n"
        "    ]},\n"
        "  ],",
        "    { icon: Share2, title: '10. Sharing', steps: [\n"
        "      'Click \"Share\" wherever seen',\n"
        "      'WhatsApp, Telegram, Eitaa, Email, QR Code',\n"
        "      '\"Copy citation\" with 3 formats',\n"
        "      'Web Share API on mobile',\n"
        "    ]},\n"
        "    { icon: Network, title: '11. Knowledge Graph ⭐', steps: [\n"
        "      'Sidebar → Search → Knowledge Graph',\n"
        "      'Click \"Build Knowledge Graph\"',\n"
        "      'System processes all chunks (seconds to minutes)',\n"
        "      'Top concepts + co-occurrence relationships built',\n"
        "      'List view: table of concepts with frequency and dominant file',\n"
        "      'Graph view: network diagram — with drag and zoom',\n"
        "      'Click any concept → details in side panel',\n"
        "      'See files containing concept + related concepts',\n"
        "      'Filter by file + search concept',\n"
        "      'Export JSON of graph',\n"
        "    ]},\n"
        "  ],",
        label="GUIDE.en: بخش ۱۱",
        already_check="'11. Knowledge Graph",
    )

    # ar
    ok_ar = apply_change(
        GUIDE_PAGE,
        "    { icon: Share2, title: '10. مشاركة', steps: ['WhatsApp, Telegram, Eitaa, Email, QR', '3 تنسيقات استشهاد'] },\n  ],",
        "    { icon: Share2, title: '10. مشاركة', steps: ['WhatsApp, Telegram, Eitaa, Email, QR', '3 تنسيقات استشهاد'] },\n"
        "    { icon: Network, title: '11. خريطة المعرفة ⭐', steps: [\n"
        "      'البحث → خريطة المعرفة',\n"
        "      'انقر «بناء خريطة المعرفة»',\n"
        "      'يعالج النظام جميع الأجزاء',\n"
        "      'المفاهيم + العلاقات',\n"
        "      'عرض القائمة + الرسم البياني',\n"
        "      'انقر على مفهوم → التفاصيل',\n"
        "      'تصفية حسب الملف + بحث',\n"
        "      'تصدير JSON',\n"
        "    ]},\n"
        "  ],",
        label="GUIDE.ar: بخش ۱۱",
        already_check="'11. خريطة المعرفة",
    )

    return ok_fa and ok_en and ok_ar


# =========================================================
# گام ۶: بررسی import Network در GuidePage
# =========================================================
def step_6_check_network_import() -> bool:
    print("\n📁 گام ۶: بررسی import Network در GuidePage.tsx")

    if not GUIDE_PAGE.exists():
        print(f"    ❌ فایل پیدا نشد: {GUIDE_PAGE}")
        return False

    content = GUIDE_PAGE.read_text(encoding="utf-8")
    idx_from = content.find("from 'lucide-react'")
    if idx_from == -1:
        print("    ❌ import از lucide-react پیدا نشد")
        return False

    start = max(0, idx_from - 800)
    import_block = content[start:idx_from]

    if "Network" in import_block:
        print("    ✅ Network از قبل import شده")
        return True

    # تلاش برای افزودن خودکار
    # پیدا کردن یک آیکون شناخته‌شده در import که Network را بعد از آن اضافه کنیم
    anchor_options = ["Sparkles,", "Settings,", "Database,"]
    for anchor in anchor_options:
        if anchor in import_block:
            if DRY_RUN:
                print(f"    🟡 [dry-run] Network باید بعد از '{anchor}' اضافه شود")
                return True
            backup_if_not_exists(GUIDE_PAGE)
            new_content = content.replace(anchor, anchor + " Network,", 1)
            GUIDE_PAGE.write_text(new_content, encoding="utf-8")
            print(f"    ✅ Network بعد از '{anchor}' اضافه شد")
            return True

    print("    ⚠️  Network در import نیست — لطفاً دستی اضافه کن:")
    print(f"       فایل: {GUIDE_PAGE}")
    print("       در import از lucide-react، بعد از Sparkles (یا هر آیکون دیگر)، Network را اضافه کن")
    return False


# =========================================================
# main
# =========================================================
def main():
    print("=" * 60)
    print("🔧 اعمال تغییرات فاز F4 (Knowledge Graph)")
    if DRY_RUN:
        print("   حالت: DRY-RUN (فقط بررسی — تغییری اعمال نمی‌شود)")
    print("=" * 60)

    if not ROOT.exists():
        print(f"\n❌ ریشه پروژه پیدا نشد: {ROOT}")
        return 1

    # بررسی وجود فایل‌های ضروری
    required = [NAV_CONFIG, SLUG_CONTENT, GUIDE_PAGE, MESSAGES_FA, MESSAGES_EN, MESSAGES_AR]
    missing = [p for p in required if not p.exists()]
    if missing:
        print("\n❌ فایل‌های ضروری پیدا نشدند:")
        for p in missing:
            print(f"   - {p}")
        return 1

    results = []
    try:
        results.append(("گام ۱ — nav-config",    step_1_nav_config()))
    except Exception as e:
        print(f"    ❌ خطای غیرمنتظره: {e}")
        results.append(("گام ۱ — nav-config", False))

    try:
        results.append(("گام ۲ — SlugContent",   step_2_slug_content()))
    except Exception as e:
        print(f"    ❌ خطای غیرمنتظره: {e}")
        results.append(("گام ۲ — SlugContent", False))

    try:
        results.append(("گام ۳ — Messages JSON", step_3_messages()))
    except Exception as e:
        print(f"    ❌ خطای غیرمنتظره: {e}")
        results.append(("گام ۳ — Messages JSON", False))

    try:
        results.append(("گام ۴ — Guide FEATURES", step_4_guide_features()))
    except Exception as e:
        print(f"    ❌ خطای غیرمنتظره: {e}")
        results.append(("گام ۴ — Guide FEATURES", False))

    try:
        results.append(("گام ۵ — Guide GUIDE",    step_5_guide_sections()))
    except Exception as e:
        print(f"    ❌ خطای غیرمنتظره: {e}")
        results.append(("گام ۵ — Guide GUIDE", False))

    try:
        results.append(("گام ۶ — Network import", step_6_check_network_import()))
    except Exception as e:
        print(f"    ❌ خطای غیرمنتظره: {e}")
        results.append(("گام ۶ — Network import", False))

    # ===== خلاصه =====
    print("\n" + "=" * 60)
    print("📊 خلاصه:")
    print("=" * 60)
    for name, ok in results:
        print(f"  {'✅' if ok else '❌'} {name}")

    ok_count = sum(1 for _, ok in results if ok)
    total = len(results)
    print(f"\n  نتیجه: {ok_count} / {total} موفق")

    if DRY_RUN:
        print("\n💡 این dry-run بود. برای اعمال واقعی، بدون --dry-run اجرا کن:")
        print("   python scripts\\apply_kg_changes.py")
    elif ok_count == total:
        print("\n✅ همه تغییرات اعمال شد!")
        print("\n🔍 گام بعدی — تست لوکال:")
        print("   cd /d D:\\targeting\\frontend")
        print("   rmdir /s /q .next")
        print("   rmdir /s /q out")
        print("   npm run build")
        print("   cd out")
        print("   npx serve -l 5000")
    else:
        print("\n⚠️  برخی تغییرات اعمال نشد — خروجی بالا را بررسی کن")

    return 0 if ok_count == total else 1


if __name__ == "__main__":
    sys.exit(main())