#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
apply_f3_f4_changes.py — اعمال خودکار تغییرات F3 (Output Studio) + Graph RAG
مسیر: D:\targeting\scripts\apply_f3_f4_changes.py

فایل‌های تغییر یافته (۴ تا ۱۱):
  ۴.  frontend/src/lib/nav-config.ts          (افزودن outputStudio)
  ۵.  frontend/src/components/SlugContent.tsx (افزودن import + routing)
  ۶-۸. frontend/messages/{fa,en,ar}.json      (افزودن کلید outputStudio)
  ۹.  frontend/src/components/GuidePage.tsx   (۲ feature + ۲ guide)
  ۱۰. frontend/src/lib/rag-engine.ts          (Graph RAG)
  ۱۱. GuidePage.tsx imports                   (Headphones, Zap)

نکات:
  - Idempotent: اگر تغییر از قبل اعمال شده باشد، skip می‌کند
  - Backup با پسوند .bak.f3 (جدا از .bak قبلی)
  - --dry-run: فقط گزارش، هیچ تغییری

استفاده:
  python scripts\\apply_f3_f4_changes.py --dry-run
  python scripts\\apply_f3_f4_changes.py
"""
import sys
import shutil
from pathlib import Path

# ===== UTF-8 console =====
if hasattr(sys.stdout, 'reconfigure'):
    try:
        sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    except Exception:
        pass

# ===== مسیرها =====
ROOT = Path(r"D:\targeting")
FRONTEND = ROOT / "frontend"
SRC = FRONTEND / "src"

NAV_CONFIG   = SRC / "lib" / "nav-config.ts"
SLUG_CONTENT = SRC / "components" / "SlugContent.tsx"
GUIDE_PAGE   = SRC / "components" / "GuidePage.tsx"
RAG_ENGINE   = SRC / "lib" / "rag-engine.ts"
MESSAGES_FA  = FRONTEND / "messages" / "fa.json"
MESSAGES_EN  = FRONTEND / "messages" / "en.json"
MESSAGES_AR  = FRONTEND / "messages" / "ar.json"

DRY_RUN = "--dry-run" in sys.argv
BACKUP_SUFFIX = ".bak.f3"


def backup_if_not_exists(path: Path):
    if not path.exists():
        return
    bak = path.with_suffix(path.suffix + BACKUP_SUFFIX)
    if not bak.exists():
        shutil.copy2(path, bak)
        print(f"    📦 backup ساخته شد: {bak.name}")


def apply_change(path: Path, old: str, new: str, label: str, already_check: str = None) -> bool:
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
# گام ۱ (فایل ۴): nav-config.ts
# =========================================================
def step_1_nav_config() -> bool:
    print("\n📁 گام ۱ (فایل ۴): nav-config.ts")
    old = (
        "      { key: 'knowledgeGraph', href: '/search/knowledge-graph' },\n"
        "    ],\n"
        "  },\n"
        "  {\n"
        "    key: 'chat',"
    )
    new = (
        "      { key: 'knowledgeGraph', href: '/search/knowledge-graph' },\n"
        "      { key: 'outputStudio', href: '/search/output-studio' },\n"
        "    ],\n"
        "  },\n"
        "  {\n"
        "    key: 'chat',"
    )
    return apply_change(
        NAV_CONFIG, old, new,
        label="افزودن outputStudio به search",
        already_check="'outputStudio'",
    )


# =========================================================
# گام ۲ (فایل ۵): SlugContent.tsx
# =========================================================
def step_2_slug_content() -> bool:
    print("\n📁 گام ۲ (فایل ۵): SlugContent.tsx")

    ok1 = apply_change(
        SLUG_CONTENT,
        "import KnowledgeGraphPage from './KnowledgeGraphPage';",
        "import KnowledgeGraphPage from './KnowledgeGraphPage';\nimport OutputStudio from './OutputStudio';",
        label="افزودن import OutputStudio",
        already_check="import OutputStudio",
    )

    ok2 = apply_change(
        SLUG_CONTENT,
        "  if (slug[0] === 'search' && slug[1] === 'knowledge-graph') {\n"
        "    return <KnowledgeGraphPage locale={locale} />;\n"
        "  }",
        "  if (slug[0] === 'search' && slug[1] === 'knowledge-graph') {\n"
        "    return <KnowledgeGraphPage locale={locale} />;\n"
        "  }\n"
        "\n"
        "  if (slug[0] === 'search' && slug[1] === 'output-studio') {\n"
        "    return <OutputStudio locale={locale} />;\n"
        "  }",
        label="افزودن بلاک routing",
        already_check="'output-studio'",
    )

    return ok1 and ok2


# =========================================================
# گام ۳ (فایل‌های ۶-۸): messages JSON
# =========================================================
def step_3_messages() -> bool:
    print("\n📁 گام ۳ (فایل‌های ۶-۸): messages/{fa,en,ar}.json")

    ok_fa = apply_change(
        MESSAGES_FA,
        '"knowledgeGraph": "گراف دانش",',
        '"knowledgeGraph": "گراف دانش",\n    "outputStudio": "کارگاه خروجی",',
        label="fa.json",
        already_check='"outputStudio":',
    )
    ok_en = apply_change(
        MESSAGES_EN,
        '"knowledgeGraph": "Knowledge Graph",',
        '"knowledgeGraph": "Knowledge Graph",\n    "outputStudio": "Output Studio",',
        label="en.json",
        already_check='"outputStudio":',
    )
    ok_ar = apply_change(
        MESSAGES_AR,
        '"knowledgeGraph": "خريطة المعرفة",',
        '"knowledgeGraph": "خريطة المعرفة",\n    "outputStudio": "ورشة الإخراج",',
        label="ar.json",
        already_check='"outputStudio":',
    )
    return ok_fa and ok_en and ok_ar


# =========================================================
# گام ۴ (فایل ۹ - بخش الف): GuidePage FEATURES
# =========================================================
def step_4_guide_features() -> bool:
    print("\n📁 گام ۴ (فایل ۹ - الف): GuidePage FEATURES")

    ok_fa = apply_change(
        GUIDE_PAGE,
        "    { icon: Network, title: 'گراف دانش (Knowledge Graph) ⭐', desc: 'کشف روابط معنادار بین مفاهیم در همه منابع — هم‌رخدادی کلیدواژه‌ها — لوکال، بدون کلید API' },\n  ],\n  en: [",
        "    { icon: Network, title: 'گراف دانش (Knowledge Graph) ⭐', desc: 'کشف روابط معنادار بین مفاهیم در همه منابع — هم‌رخدادی کلیدواژه‌ها — لوکال، بدون کلید API' },\n"
        "    { icon: Headphones, title: 'کارگاه خروجی ⭐', desc: 'از منابع، پادکست صوتی (TTS — لوکال)، فلش‌کارت و خلاصه مطالعاتی بساز' },\n"
        "    { icon: Zap, title: 'حالت لوکال (بدون کلید) ⭐', desc: 'RAG استخراجی + نقشه ذهنی کلیدواژه‌ای — بدون نیاز به کلید API' },\n"
        "  ],\n  en: [",
        label="FEATURES.fa",
        already_check="کارگاه خروجی ⭐",
    )

    ok_en = apply_change(
        GUIDE_PAGE,
        "    { icon: Network, title: 'Knowledge Graph ⭐', desc: 'Discover meaningful relationships between concepts across all resources — local, no API key' },\n  ],\n  ar: [",
        "    { icon: Network, title: 'Knowledge Graph ⭐', desc: 'Discover meaningful relationships between concepts across all resources — local, no API key' },\n"
        "    { icon: Headphones, title: 'Output Studio ⭐', desc: 'Generate podcast (TTS — local), flashcards, and study summary from sources' },\n"
        "    { icon: Zap, title: 'Local Mode (No Key) ⭐', desc: 'Extractive RAG + keyword mind map — no API key needed' },\n"
        "  ],\n  ar: [",
        label="FEATURES.en",
        already_check="'Output Studio ⭐'",
    )

    ok_ar = apply_change(
        GUIDE_PAGE,
        "    { icon: Network, title: 'خريطة المعرفة ⭐', desc: 'اكتشف العلاقات بين المفاهيم في جميع الموارد — محلي، بدون مفتاح' },\n  ],\n};\n\nconst GUIDE = {",
        "    { icon: Network, title: 'خريطة المعرفة ⭐', desc: 'اكتشف العلاقات بين المفاهيم في جميع الموارد — محلي، بدون مفتاح' },\n"
        "    { icon: Headphones, title: 'ورشة الإخراج ⭐', desc: 'أنشئ بودكاست (TTS — محلي)، بطاقات، وملخص دراسة' },\n"
        "    { icon: Zap, title: 'الوضع المحلي (بدون مفتاح) ⭐', desc: 'RAG استخراجي + خريطة بالكلمات — بدون مفتاح API' },\n"
        "  ],\n};\n\nconst GUIDE = {",
        label="FEATURES.ar",
        already_check="'ورشة الإخراج ⭐'",
    )

    return ok_fa and ok_en and ok_ar


# =========================================================
# گام ۵ (فایل ۹ - بخش ب): GuidePage GUIDE
# =========================================================
def step_5_guide_sections() -> bool:
    print("\n📁 گام ۵ (فایل ۹ - ب): GuidePage GUIDE")

    ok_fa = apply_change(
        GUIDE_PAGE,
        "      'خروجی JSON از گراف',\n    ]},\n  ],\n  en: [",
        "      'خروجی JSON از گراف',\n    ]},\n"
        "    { icon: Headphones, title: '۱۲. کارگاه خروجی ⭐', steps: [\n"
        "      'سایدبار: جستجو → کارگاه خروجی',\n"
        "      'روی «انتخاب فایل‌ها» → یک یا چند فایل',\n"
        "      'موضوع (اختیاری) و فیلتر کلمه کلیدی را وارد کنید',\n"
        "      'تب «پادکست»: خلاصه صوتی با TTS — دکمه «پخش»',\n"
        "      'تب «فلش‌کارت»: پرسش و پاسخ استخراج‌شده خودکار',\n"
        "      'تب «خلاصه مطالعاتی»: نکات کلیدی به صورت فهرست',\n"
        "      'خروجی Word یا JSON از هر سه',\n"
        "    ]},\n"
        "    { icon: Zap, title: '۱۳. حالت لوکال (بدون کلید) ⭐', steps: [\n"
        "      'در چت با منابع یا نقشه ذهنی، اگر کلید DeepSeek ندارید',\n"
        "      'Modal انتخاب حالت: «AI (DeepSeek)» یا «لوکال»',\n"
        "      'حالت لوکال: RAG استخراجی (متن اصلی، بدون توهم) + نقشه ذهنی کلیدواژه‌ای',\n"
        "      'گزینه «به خاطر بسپار» — انتخاب شما حفظ می‌شود',\n"
        "      'تغییر حالت با کلیک روی دکمه «AI/لوکال» در toolbar',\n"
        "      'در هر سه حالت سریع/متعادل/کامل',\n"
        "    ]},\n"
        "  ],\n  en: [",
        label="GUIDE.fa",
        already_check="'۱۲. کارگاه خروجی",
    )

    ok_en = apply_change(
        GUIDE_PAGE,
        "      'Export JSON of graph',\n    ]},\n  ],\n  ar: [",
        "      'Export JSON of graph',\n    ]},\n"
        "    { icon: Headphones, title: '12. Output Studio ⭐', steps: [\n"
        "      'Sidebar → Search → Output Studio',\n"
        "      'Click \"Pick files\" → one or more',\n"
        "      'Topic (optional) and keyword filter',\n"
        "      'Podcast tab: audio summary with TTS — Play button',\n"
        "      'Flashcards tab: auto-extracted Q&A',\n"
        "      'Study Summary tab: key points list',\n"
        "      'Export Word or JSON for each',\n"
        "    ]},\n"
        "    { icon: Zap, title: '13. Local Mode (No Key) ⭐', steps: [\n"
        "      'In Chat with Sources or Mind Map without DeepSeek key',\n"
        "      'Mode choice modal: \"AI (DeepSeek)\" or \"Local\"',\n"
        "      'Local mode: extractive RAG (original text, no hallucination) + keyword mind map',\n"
        "      '\"Remember\" checkbox — persists your choice',\n"
        "      'Switch modes via \"AI/Local\" toggle in toolbar',\n"
        "      'All three speeds available in both modes',\n"
        "    ]},\n"
        "  ],\n  ar: [",
        label="GUIDE.en",
        already_check="'12. Output Studio",
    )

    ok_ar = apply_change(
        GUIDE_PAGE,
        "      'تصدير JSON',\n    ]},\n  ],\n};\n\nexport default function GuidePage",
        "      'تصدير JSON',\n    ]},\n"
        "    { icon: Headphones, title: '12. ورشة الإخراج ⭐', steps: [\n"
        "      'البحث → ورشة الإخراج',\n"
        "      'اختر الملفات',\n"
        "      'الموضوع (اختياري) + تصفية',\n"
        "      'تبويب بودكاست: ملخص صوتي بـ TTS',\n"
        "      'تبويب بطاقات: أسئلة وأجوبة تلقائية',\n"
        "      'تبويب ملخص: النقاط الرئيسية',\n"
        "      'تصدير Word أو JSON',\n"
        "    ]},\n"
        "    { icon: Zap, title: '13. الوضع المحلي (بدون مفتاح) ⭐', steps: [\n"
        "      'في المحادثة أو الخريطة بدون مفتاح',\n"
        "      'نافذة اختيار الوضع: «AI» أو «محلي»',\n"
        "      'الوضع المحلي: RAG استخراجي + خريطة بالكلمات',\n"
        "      'خيار «تذكر» — يحفظ اختيارك',\n"
        "      'تبديل الوضع عبر زر «AI/محلي»',\n"
        "    ]},\n"
        "  ],\n};\n\nexport default function GuidePage",
        label="GUIDE.ar",
        already_check="'12. ورشة الإخراج",
    )

    return ok_fa and ok_en and ok_ar


# =========================================================
# گام ۶ (فایل ۱۱): GuidePage imports
# =========================================================
def step_6_guide_imports() -> bool:
    print("\n📁 گام ۶ (فایل ۱۱): GuidePage imports — Headphones, Zap")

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

    needs_headphones = "Headphones" not in import_block
    needs_zap = "Zap" not in import_block

    if not needs_headphones and not needs_zap:
        print("    ✅ Headphones و Zap از قبل import شده‌اند")
        return True

    additions = []
    if needs_headphones:
        additions.append("Headphones")
    if needs_zap:
        additions.append("Zap")

    anchor = "Wand2,"
    if anchor not in import_block:
        print("    ⚠️  anchor 'Wand2,' پیدا نشد — لطفاً دستی اضافه کن:")
        print(f"       فایل: {GUIDE_PAGE}")
        print(f"       آیکون‌ها: {', '.join(additions)}")
        return False

    if DRY_RUN:
        print(f"    🟡 [dry-run] افزودن {', '.join(additions)} بعد از '{anchor}'")
        return True

    backup_if_not_exists(GUIDE_PAGE)
    new_content = content.replace(
        "Wand2,",
        f"Wand2, {', '.join(additions)},",
        1,
    )
    GUIDE_PAGE.write_text(new_content, encoding="utf-8")
    print(f"    ✅ {', '.join(additions)} اضافه شد")
    return True


# =========================================================
# گام ۷ (فایل ۱۰): rag-engine.ts — Graph RAG
# =========================================================
def step_7_rag_engine() -> bool:
    print("\n📁 گام ۷ (فایل ۱۰): rag-engine.ts — Graph RAG")

    # ۱) import type
    ok1 = apply_change(
        RAG_ENGINE,
        "} from './rag-strategies';",
        "} from './rag-strategies';\n\nimport type { KnowledgeGraph } from './kg-engine';",
        label="import type KnowledgeGraph",
        already_check="import type { KnowledgeGraph }",
    )

    # ۲) cache
    ok2 = apply_change(
        RAG_ENGINE,
        "let chunksCache: ChunksIndex | null = null;\nlet fuseCache: Fuse<Chunk> | null = null;",
        "let chunksCache: ChunksIndex | null = null;\n"
        "let fuseCache: Fuse<Chunk> | null = null;\n\n"
        "// Graph RAG cache\n"
        "let kgCache: KnowledgeGraph | null = null;\n"
        "let kgCacheTime = 0;\n"
        "const KG_CACHE_TTL = 5 * 60 * 1000;",
        label="افزودن kgCache",
        already_check="kgCache:",
    )

    # ۳) invalidateCache — reset kgCache
    ok3 = apply_change(
        RAG_ENGINE,
        "export function invalidateCache() {\n  chunksCache = null;\n  fuseCache = null;\n}",
        "export function invalidateCache() {\n  chunksCache = null;\n  fuseCache = null;\n  kgCache = null;\n  kgCacheTime = 0;\n}",
        label="به‌روزرسانی invalidateCache",
        already_check="kgCache = null;\n  kgCacheTime = 0;\n}",
    )

    # ۴) expandQueryWithKG + getCachedKG
    ok4 = apply_change(
        RAG_ENGINE,
        "export function invalidateCache() {\n"
        "  chunksCache = null;\n"
        "  fuseCache = null;\n"
        "  kgCache = null;\n"
        "  kgCacheTime = 0;\n"
        "}",
        "export function invalidateCache() {\n"
        "  chunksCache = null;\n"
        "  fuseCache = null;\n"
        "  kgCache = null;\n"
        "  kgCacheTime = 0;\n"
        "}\n\n"
        "async function getCachedKG(): Promise<KnowledgeGraph | null> {\n"
        "  const now = Date.now();\n"
        "  if (kgCache && now - kgCacheTime < KG_CACHE_TTL) return kgCache;\n"
        "  try {\n"
        "    const { buildKnowledgeGraph } = await import('./kg-engine');\n"
        "    kgCache = await buildKnowledgeGraph();\n"
        "    kgCacheTime = now;\n"
        "    return kgCache;\n"
        "  } catch {\n"
        "    return null;\n"
        "  }\n"
        "}\n\n"
        "async function expandQueryWithKG(query: string): Promise<string[]> {\n"
        "  try {\n"
        "    const kg = await getCachedKG();\n"
        "    if (!kg) return [];\n"
        "    const qLower = query.toLowerCase();\n"
        "    const matched = kg.concepts.filter(\n"
        "      (c) => qLower.includes(c.label.toLowerCase()) || c.label.toLowerCase().includes(qLower)\n"
        "    );\n"
        "    if (matched.length === 0) return [];\n"
        "    const relatedTerms: string[] = [];\n"
        "    const matchedIds = new Set(matched.map((m) => m.id));\n"
        "    for (const edge of kg.edges) {\n"
        "      if (matchedIds.has(edge.source) && !matchedIds.has(edge.target)) {\n"
        "        const c = kg.concepts.find((x) => x.id === edge.target);\n"
        "        if (c) relatedTerms.push(c.label);\n"
        "      } else if (matchedIds.has(edge.target) && !matchedIds.has(edge.source)) {\n"
        "        const c = kg.concepts.find((x) => x.id === edge.source);\n"
        "        if (c) relatedTerms.push(c.label);\n"
        "      }\n"
        "    }\n"
        "    return [...new Set(relatedTerms)].slice(0, 3);\n"
        "  } catch {\n"
        "    return [];\n"
        "  }\n"
        "}",
        label="افزودن getCachedKG + expandQueryWithKG",
        already_check="expandQueryWithKG",
    )

    # ۵) Graph RAG call inside askRag
    ok5 = apply_change(
        RAG_ENGINE,
        "  // ===== مرحله ۲: جستجوی اولیه =====\n"
        "  let searchResults = fuse.search(query).slice(0, topK);\n"
        "  let retrievalLoop = 1;\n"
        "\n"
        "  // ===== مرحله ۳: حلقه بازیابی — اگر نتیجه کم بود =====",
        "  // ===== مرحله ۲: جستجوی اولیه =====\n"
        "  let searchResults = fuse.search(query).slice(0, topK);\n"
        "  let retrievalLoop = 1;\n"
        "\n"
        "  // ===== Graph RAG: گسترش پرسش با مفاهیم مرتبط از گراف دانش =====\n"
        "  const kgRelated = await expandQueryWithKG(query);\n"
        "  if (kgRelated.length > 0 && searchResults.length < topK) {\n"
        "    const seenKG = new Set(searchResults.map((r) => r.item.id));\n"
        "    for (const relatedTerm of kgRelated) {\n"
        "      const more = fuse.search(relatedTerm).slice(0, 3);\n"
        "      for (const r of more) {\n"
        "        if (!seenKG.has(r.item.id) && searchResults.length < topK) {\n"
        "          searchResults.push(r);\n"
        "          seenKG.add(r.item.id);\n"
        "        }\n"
        "      }\n"
        "    }\n"
        "  }\n"
        "\n"
        "  // ===== مرحله ۳: حلقه بازیابی — اگر نتیجه کم بود =====",
        label="افزودن فراخوانی Graph RAG در askRag",
        already_check="const kgRelated = await expandQueryWithKG",
    )

    return ok1 and ok2 and ok3 and ok4 and ok5


# =========================================================
# main
# =========================================================
def main():
    print("=" * 60)
    print("🔧 اعمال تغییرات F3 (Output Studio) + Graph RAG")
    if DRY_RUN:
        print("   حالت: DRY-RUN (فقط بررسی)")
    print("=" * 60)

    if not ROOT.exists():
        print(f"\n❌ ریشه پروژه پیدا نشد: {ROOT}")
        return 1

    required = [NAV_CONFIG, SLUG_CONTENT, GUIDE_PAGE, RAG_ENGINE, MESSAGES_FA, MESSAGES_EN, MESSAGES_AR]
    missing = [p for p in required if not p.exists()]
    if missing:
        print("\n❌ فایل‌های ضروری پیدا نشدند:")
        for p in missing:
            print(f"   - {p}")
        return 1

    results = []

    for name, fn in [
        ("گام ۱ — nav-config",             step_1_nav_config),
        ("گام ۲ — SlugContent",            step_2_slug_content),
        ("گام ۳ — Messages JSON",          step_3_messages),
        ("گام ۴ — Guide FEATURES",         step_4_guide_features),
        ("گام ۵ — Guide GUIDE",            step_5_guide_sections),
        ("گام ۶ — Guide imports",          step_6_guide_imports),
        ("گام ۷ — rag-engine (Graph RAG)", step_7_rag_engine),
    ]:
        try:
            results.append((name, fn()))
        except Exception as e:
            print(f"    ❌ خطای غیرمنتظره: {e}")
            results.append((name, False))

    print("\n" + "=" * 60)
    print("📊 خلاصه:")
    print("=" * 60)
    for name, ok in results:
        print(f"  {'✅' if ok else '❌'} {name}")

    ok_count = sum(1 for _, ok in results if ok)
    total = len(results)
    print(f"\n  نتیجه: {ok_count} / {total} موفق")

    if DRY_RUN:
        print("\n💡 dry-run بود. برای اعمال واقعی بدون --dry-run اجرا کن:")
        print("   python scripts\\apply_f3_f4_changes.py")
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