#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
fix_f6_errors.py — رفع ۳ خطای TypeScript فاز F6
مسیر: D:\targeting\scripts\fix_f6_errors.py

خطاها:
  1. GuidePage.tsx — Clock در import نیست
  2. TimelineView.tsx — tc.concept.type وجود ندارد (KGConcept type ندارد)
  3. timeline-data.ts — tc.conceptId اشتباه است (باید tc.concept.id باشد)

استفاده:
  python scripts\\fix_f6_errors.py --dry-run
  python scripts\\fix_f6_errors.py
"""
import sys
import shutil
from pathlib import Path

if hasattr(sys.stdout, 'reconfigure'):
    try: sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    except Exception: pass

ROOT = Path(r"D:\targeting")
SRC = ROOT / "frontend" / "src"

GUIDE_PAGE   = SRC / "components" / "GuidePage.tsx"
TIMELINE_VIEW = SRC / "components" / "TimelineView.tsx"
TIMELINE_DATA = SRC / "lib" / "timeline-data.ts"

DRY_RUN = "--dry-run" in sys.argv
BACKUP_SUFFIX = ".bak.fix"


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
# خطای ۱: GuidePage — افزودن Clock به import
# =========================================================
def fix_1_guide_clock() -> bool:
    print("\n📁 خطای ۱: GuidePage.tsx — افزودن Clock به import")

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

    if "Clock" in import_block:
        print("    ⏭️  Clock از قبل import شده")
        return True

    # تلاش برای افزودن بعد از Network (یا AlertTriangle)
    for anchor in ["Network,", "AlertTriangle,", "Lightbulb,"]:
        if anchor in import_block:
            if DRY_RUN:
                print(f"    🟡 [dry-run] Clock بعد از '{anchor}' اضافه شود")
                return True
            backup(GUIDE_PAGE)
            new_content = content.replace(anchor, anchor + " Clock,", 1)
            GUIDE_PAGE.write_text(new_content, encoding="utf-8")
            print(f"    ✅ Clock بعد از '{anchor}' اضافه شد")
            return True

    print("    ⚠️  هیچ anchor پیدا نشد — لطفاً دستی Clock را به import اضافه کن")
    return False


# =========================================================
# خطای ۲: TimelineView — جایگزینی tc.concept.type با cast
# =========================================================
def fix_2_timeline_type() -> bool:
    print("\n📁 خطای ۲: TimelineView.tsx — tc.concept.type → cast")

    if not TIMELINE_VIEW.exists():
        print(f"    ❌ پیدا نشد: {TIMELINE_VIEW}")
        return False

    content = TIMELINE_VIEW.read_text(encoding="utf-8")
    original = content

    # همه جا: tc.concept.type → (tc.concept as any).type || 'concept'
    # باید هر سه مورد را با هم عوض کنیم (replace همه)
    old = "tc.concept.type"
    new = "((tc.concept as any).type as MindMapNodeType) || 'concept'"

    if new in content:
        print("    ⏭️  cast از قبل اعمال شده")
        return True

    if old not in content:
        print(f"    ❌ الگو پیدا نشد: {old}")
        return False

    count = content.count(old)
    if DRY_RUN:
        print(f"    🟡 [dry-run] {count} مورد یافت شد — آماده جایگزینی")
        return True

    backup(TIMELINE_VIEW)
    content = content.replace(old, new)
    TIMELINE_VIEW.write_text(content, encoding="utf-8")
    print(f"    ✅ {count} مورد جایگزین شد")

    # بررسی: آیا MindMapNodeType import شده؟
    if "MindMapNodeType" not in content:
        print("    ⚠️  MindMapNodeType در فایل نیست — بگو تا import اضافه کنم")
    else:
        print("    ✅ MindMapNodeType از قبل import شده")

    return True


# =========================================================
# خطای ۳: timeline-data — conceptId → concept.id
# =========================================================
def fix_3_timeline_data() -> bool:
    print("\n📁 خطای ۳: timeline-data.ts — conceptId → concept.id")

    if not TIMELINE_DATA.exists():
        print(f"    ❌ پیدا نشد: {TIMELINE_DATA}")
        return False

    content = TIMELINE_DATA.read_text(encoding="utf-8")

    # فقط در تابع aggregateTimelineWindows این خط اشتباه است
    # باید در بلوک return { conceptId: tc.conceptId, ... }
    old = "conceptId: tc.conceptId,"
    new = "conceptId: tc.concept.id,"

    if new in content:
        print("    ⏭️  اصلاح از قبل اعمال شده")
        return True

    if old not in content:
        print(f"    ❌ الگو پیدا نشد: {old}")
        # تلاش جایگزین: اگر conceptId: tc.conceptId در جای دیگری هم هست
        # بگذار ببینیم چند بار tc.conceptId استفاده شده
        count = content.count("tc.conceptId")
        print(f"    ℹ️  tc.conceptId در {count} مورد یافت شد")
        return False

    if DRY_RUN:
        print("    🟡 [dry-run] conceptId → concept.id")
        return True

    backup(TIMELINE_DATA)
    content = content.replace(old, new)
    TIMELINE_DATA.write_text(content, encoding="utf-8")
    print("    ✅ اصلاح شد")
    return True


def main():
    print("=" * 60)
    print("🔧 رفع ۳ خطای TypeScript فاز F6")
    if DRY_RUN:
        print("   حالت: DRY-RUN")
    print("=" * 60)

    if not ROOT.exists():
        print(f"❌ ریشه پیدا نشد: {ROOT}")
        return 1

    results = []
    for name, fn in [
        ("خطای ۱ — GuidePage Clock",     fix_1_guide_clock),
        ("خطای ۲ — TimelineView type",   fix_2_timeline_type),
        ("خطای ۳ — timeline-data id",    fix_3_timeline_data),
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
        print("\n✅ همه خطاها رفع شد!")
        print("\n🔍 build مجدد:")
        print("   cd /d D:\\targeting\\frontend")
        print("   rmdir /s /q .next out")
        print("   npm run build")
        print("   cd out")
        print("   npx serve -l 5000")
    else:
        print("\n⚠️  برخی خطاها رفع نشد — خروجی بالا را بررسی کن")
    return 0 if ok_count == total else 1


if __name__ == "__main__":
    sys.exit(main())