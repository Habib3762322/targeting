#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
apply_f6b_changes.py — اعمال خودکار تغییرات F6-B (نمای زمانی)
مسیر: D:\targeting\scripts\apply_f6b_changes.py

تغییرات:
  1. KnowledgeGraphPage.tsx: افزودن tab «نمای زمانی» + TimelineView
  2. GuidePage.tsx: افزودن بخش «۱۷. نمای زمانی»

استفاده:
  python scripts\\apply_f6b_changes.py --dry-run
  python scripts\\apply_f6b_changes.py
"""
import sys
import shutil
from pathlib import Path

if hasattr(sys.stdout, 'reconfigure'):
    try: sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    except Exception: pass

ROOT = Path(r"D:\targeting")
SRC = ROOT / "frontend" / "src"
KG_PAGE = SRC / "components" / "KnowledgeGraphPage.tsx"
GUIDE_PAGE = SRC / "components" / "GuidePage.tsx"

DRY_RUN = "--dry-run" in sys.argv
BACKUP_SUFFIX = ".bak.f6b"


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


# =========================================================
# گام ۱: KnowledgeGraphPage — import
# =========================================================
def step_1_kg_import():
    print("\n📁 گام ۱: KnowledgeGraphPage — imports")
    ok1 = apply_change(
        KG_PAGE,
        "} from '@/lib/kg-engine';",
        "} from '@/lib/kg-engine';\n"
        "import {\n"
        "  buildTimelineData, aggregateTimelineWindows, suggestWindowSize,\n"
        "  type TimelineData,\n"
        "} from '@/lib/timeline-data';\n"
        "import TimelineView from './TimelineView';",
        "import TimelineView + timeline-data",
        already="import TimelineView from './TimelineView'",
    )
    return ok1


# =========================================================
# گام ۲: KnowledgeGraphPage — view type
# =========================================================
def step_2_kg_view_type():
    print("\n📁 گام ۲: KnowledgeGraphPage — view type")
    return apply_change(
        KG_PAGE,
        "const [view, setView] = useState<'list' | 'graph'>('list');",
        "const [view, setView] = useState<'list' | 'graph' | 'timeline'>('list');",
        "view type (+timeline)",
        already="'timeline'>('list')",
    )


# =========================================================
# گام ۳: KnowledgeGraphPage — state timeline
# =========================================================
def step_3_kg_state():
    print("\n📁 گام ۳: KnowledgeGraphPage — state timeline")
    return apply_change(
        KG_PAGE,
        "const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);\n  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);",
        "const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);\n"
        "  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);\n"
        "  const [timelineData, setTimelineData] = useState<TimelineData | null>(null);\n"
        "  const [timelineLoading, setTimelineLoading] = useState(false);",
        "state timelineData + timelineLoading",
        already="const [timelineData, setTimelineData]",
    )


# =========================================================
# گام ۴: KnowledgeGraphPage — buildTimeline function
# =========================================================
def step_4_kg_build_timeline():
    print("\n📁 گام ۴: KnowledgeGraphPage — buildTimeline")
    return apply_change(
        KG_PAGE,
        "  const handleExportJson = () => {",
        "  const buildTimeline = async () => {\n"
        "    if (!graph || timelineLoading) return;\n"
        "    setTimelineLoading(true);\n"
        "    try {\n"
        "      const windowSize = suggestWindowSize(graph.totalChunks || 100);\n"
        "      const raw = await buildTimelineData(graph);\n"
        "      const aggregated = aggregateTimelineWindows(raw, windowSize);\n"
        "      setTimelineData(aggregated);\n"
        "    } catch (e: any) {\n"
        "      alert('خطا در ساخت نمای زمانی: ' + (e.message || 'ناشناخته'));\n"
        "    } finally {\n"
        "      setTimelineLoading(false);\n"
        "    }\n"
        "  };\n\n"
        "  const handleExportJson = () => {",
        "buildTimeline function",
        already="const buildTimeline = async",
    )


# =========================================================
# گام ۵: KnowledgeGraphPage — toolbar button (نمای زمانی)
# =========================================================
def step_5_kg_view_button():
    print("\n📁 گام ۵: KnowledgeGraphPage — دکمه نمای زمانی")
    return apply_change(
        KG_PAGE,
        "          <button\n"
        "            onClick={() => setView('graph')}\n"
        "            className={`flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium transition ${\n"
        "              view === 'graph'\n"
        "                ? 'bg-purple-600 text-white'\n"
        "                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700'\n"
        "            }`}\n"
        "          >\n"
        "            <Network size={12} /> {t.graphView}\n"
        "          </button>\n"
        "        </div>",
        "          <button\n"
        "            onClick={() => setView('graph')}\n"
        "            className={`flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium transition ${\n"
        "              view === 'graph'\n"
        "                ? 'bg-purple-600 text-white'\n"
        "                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700'\n"
        "            }`}\n"
        "          >\n"
        "            <Network size={12} /> {t.graphView}\n"
        "          </button>\n"
        "          <button\n"
        "            onClick={() => {\n"
        "              setView('timeline');\n"
        "              if (!timelineData && !timelineLoading) buildTimeline();\n"
        "            }}\n"
        "            className={`flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium transition ${\n"
        "              view === 'timeline'\n"
        "                ? 'bg-purple-600 text-white'\n"
        "                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700'\n"
        "            }`}\n"
        "          >\n"
        "            <Clock size={12} /> {'نمای زمانی'}\n"
        "          </button>\n"
        "        </div>",
        "دکمه نمای زمانی",
        already="Clock size={12} /> {'نمای زمانی'}",
    )


# =========================================================
# گام ۶: KnowledgeGraphPage — render TimelineView
# =========================================================
def step_6_kg_render_timeline():
    print("\n📁 گام ۶: KnowledgeGraphPage — رندر TimelineView")
    return apply_change(
        KG_PAGE,
        "          ) : (\n"
        "            <div\n"
        "              className=\"overflow-hidden rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-950\"\n"
        "              style={{ height: 600 }}\n"
        "            >\n"
        "              <ReactFlow",
        "          ) : view === 'timeline' ? (\n"
        "            <div className=\"rounded-lg border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-900\" style={{ minHeight: 600 }}>\n"
        "              {timelineLoading ? (\n"
        "                <div className=\"flex h-96 flex-col items-center justify-center gap-3 text-center\">\n"
        "                  <Loader2 size={32} className=\"animate-spin text-purple-500\" />\n"
        "                  <p className=\"text-sm text-slate-600 dark:text-slate-400\">در حال ساخت نمای زمانی…</p>\n"
        "                </div>\n"
        "              ) : timelineData ? (\n"
        "                <TimelineView data={timelineData} locale={locale} />\n"
        "              ) : (\n"
        "                <div className=\"flex h-96 flex-col items-center justify-center gap-3 text-center\">\n"
        "                  <Clock size={40} className=\"text-slate-300\" />\n"
        "                  <p className=\"text-sm text-slate-500\">برای ساخت نمای زمانی، دکمه «نمای زمانی» را دوباره کلیک کنید</p>\n"
        "                </div>\n"
        "              )}\n"
        "            </div>\n"
        "          ) : (\n"
        "            <div\n"
        "              className=\"overflow-hidden rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-950\"\n"
        "              style={{ height: 600 }}\n"
        "            >\n"
        "              <ReactFlow",
        "رندر TimelineView",
        already="TimelineView data={timelineData}",
    )


# =========================================================
# گام ۷: GuidePage — بخش ۱۷
# =========================================================
def step_7_guide():
    print("\n📁 گام ۷: GuidePage — بخش «۱۷. نمای زمانی»")
    ok_fa = apply_change(
        GUIDE_PAGE,
        "      'کلیک روی «باز کردن فایل» → پرش مستقیم به محل شکاف',\n    ]},\n  ],\n  en: [",
        "      'کلیک روی «باز کردن فایل» → پرش مستقیم به محل شکاف',\n    ]},\n"
        "    { icon: Clock, title: '۱۷. نمای زمانی ⭐', steps: [\n"
        "      'در گراف دانش، روی دکمه «نمای زمانی» کلیک کنید',\n"
        "      'محور X: پیشرفت در منابع (chunk index)',\n"
        "      'محور Y: ۱۵ مفهوم برتر',\n"
        "      'حباب = فراوانی مفهوم در آن chunk (اندازه = تعداد)',\n"
        "      'خطوط عمودی زرد = مرز بین فایل‌ها',\n"
        "      'کلیک روی حباب → متن chunk + دکمه «باز کردن فایل»',\n"
        "      'پنجره‌بندی خودکار برای فایل‌های بزرگ (chunkهای زیاد)',\n"
        "    ]},\n"
        "  ],\n  en: [",
        "GUIDE.fa",
        already="'۱۷. نمای زمانی",
    )
    ok_en = apply_change(
        GUIDE_PAGE,
        "      'Click \"Open file\" → jump directly to gap location',\n    ]},\n  ],\n  ar: [",
        "      'Click \"Open file\" → jump directly to gap location',\n    ]},\n"
        "    { icon: Clock, title: '17. Timeline View ⭐', steps: [\n"
        "      'In Knowledge Graph, click the \"Timeline\" button',\n"
        "      'X-axis: progression in sources (chunk index)',\n"
        "      'Y-axis: top 15 concepts',\n"
        "      'Bubble = concept frequency in that chunk (size = count)',\n"
        "      'Yellow vertical lines = file boundaries',\n"
        "      'Click bubble → chunk text + \"Open file\" button',\n"
        "      'Auto-windowing for large files (many chunks)',\n"
        "    ]},\n"
        "  ],\n  ar: [",
        "GUIDE.en",
        already="'17. Timeline View",
    )
    ok_ar = apply_change(
        GUIDE_PAGE,
        "      'انقر «فتح الملف» → الانتقال المباشر إلى موقع الفجوة',\n    ]},\n  ],\n};\n\nexport default function GuidePage",
        "      'انقر «فتح الملف» → الانتقال المباشر إلى موقع الفجوة',\n    ]},\n"
        "    { icon: Clock, title: '17. العرض الزمني ⭐', steps: [\n"
        "      'في خريطة المعرفة، انقر على زر «العرض الزمني»',\n"
        "      'المحور X: التقدم في المصادر',\n"
        "      'المحور Y: أعلى 15 مفهوماً',\n"
        "      'فقاعة = تكرار المفهوم في ذلك الجزء',\n"
        "      'خطوط عمودية صفراء = حدود الملفات',\n"
        "      'انقر فقاعة → نص الجزء + زر «فتح الملف»',\n"
        "      'نوافذ تلقائية للملفات الكبيرة',\n"
        "    ]},\n"
        "  ],\n};\n\nexport default function GuidePage",
        "GUIDE.ar",
        already="'17. العرض الزمني",
    )
    return ok_fa and ok_en and ok_ar


def main():
    print("=" * 60)
    print("🔧 اعمال تغییرات F6-B (نمای زمانی)")
    if DRY_RUN:
        print("   حالت: DRY-RUN")
    print("=" * 60)

    if not KG_PAGE.exists():
        print(f"\n❌ پیدا نشد: {KG_PAGE}")
        return 1

    results = []
    for name, fn in [
        ("گام ۱ — import",           step_1_kg_import),
        ("گام ۲ — view type",        step_2_kg_view_type),
        ("گام ۳ — state",            step_3_kg_state),
        ("گام ۴ — buildTimeline",    step_4_kg_build_timeline),
        ("گام ۵ — دکمه",             step_5_kg_view_button),
        ("گام ۶ — رندر",             step_6_kg_render_timeline),
        ("گام ۷ — Guide",            step_7_guide),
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