#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""ساخت manifest.json و کپی فایل‌ها به public/files/"""
import json
import shutil
from pathlib import Path
import sys

ROOT = Path(__file__).parent.parent
DATA = ROOT / "data-sources"
PUBLIC = ROOT / "frontend" / "public"
FILES_OUT = PUBLIC / "files"
MANIFEST_OUT = PUBLIC / "manifest.json"

def main():
    if not DATA.exists():
        print(f"❌ پوشه data-sources پیدا نشد: {DATA}")
        return 1

    if FILES_OUT.exists():
        shutil.rmtree(FILES_OUT)
    FILES_OUT.mkdir(parents=True, exist_ok=True)

    manifest = {}
    total_files = 0

    # جستجوی تمام فایل‌های _meta.json در پوشه data-sources
    for meta_path in DATA.rglob("_meta.json"):
        try:
            with open(meta_path, encoding="utf-8") as f:
                meta = json.load(f)
        except Exception as e:
            print(f"⚠️  خطا در خواندن {meta_path}: {e}")
            continue

        folder = meta_path.parent
        rel = folder.relative_to(DATA).as_posix()

        files = []
        for entry in meta.get("files", []):
            src = folder / entry["fileName"]
            if not src.exists():
                print(f"⚠️  فایل پیدا نشد: {src}")
                continue

            dest_dir = FILES_OUT / rel
            dest_dir.mkdir(parents=True, exist_ok=True)
            dest = dest_dir / entry["fileName"]
            shutil.copy2(src, dest)

            files.append({
                "number": entry.get("number", ""),
                "fileName": entry["fileName"],
                "label": entry.get("label", entry["fileName"]),
                "type": entry.get("type", "docx"),
                "language": entry.get("language", "fa"),
                "sizeBytes": entry.get("sizeBytes", dest.stat().st_size),
                "addedAt": entry.get("addedAt", ""),
                "url": f"/files/{rel}/{entry['fileName']}",
                "folderPath": f"sources/{rel}",  # 👈 اصلاح شد
            })
            total_files += 1

        manifest[f"sources/{rel}"] = {  # 👈 اصلاح شد
            "folder": meta.get("folder", rel),
            "label": meta.get("label", rel),
            "files": files,
        }

    MANIFEST_OUT.parent.mkdir(parents=True, exist_ok=True)
    with open(MANIFEST_OUT, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)

    print(f"✅ Manifest: {MANIFEST_OUT}")
    print(f"✅ پوشه‌های ایندکس‌شده: {len(manifest)}")
    print(f"✅ فایل‌های کپی‌شده: {total_files}")
    return 0

if __name__ == "__main__":
    sys.exit(main())