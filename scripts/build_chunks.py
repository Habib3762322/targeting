#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""استخراج chunks از همه فایل‌های .docx برای RAG"""
import json
import sys
from pathlib import Path

try:
    from docx import Document
except ImportError:
    print("❌ python-docx نصب نیست. اجرا کن: pip install python-docx")
    sys.exit(1)

ROOT = Path(__file__).parent.parent
DATA = ROOT / "data-sources"
PUBLIC = ROOT / "frontend" / "public"
CHUNKS_OUT = PUBLIC / "chunks.json"

CHUNK_SIZE = 500       # اندازه هدف هر chunk (کاراکتر)
MIN_CHUNK = 100        # حداقل حجم chunk
MAX_CHUNKS_PER_FILE = 500  # محافظت از فایل‌های خیلی بزرگ


def extract_text_from_docx(path: Path) -> str:
    try:
        doc = Document(str(path))
        parts = []
        for p in doc.paragraphs:
            if p.text.strip():
                parts.append(p.text.strip())
        # جداول
        for table in doc.tables:
            for row in table.rows:
                for cell in row.cells:
                    if cell.text.strip():
                        parts.append(cell.text.strip())
        return "\n\n".join(parts)
    except Exception as e:
        print(f"⚠️  خطا در خواندن {path.name}: {e}")
        return ""


def chunk_text(text: str, size: int = CHUNK_SIZE) -> list[str]:
    if not text or len(text) < MIN_CHUNK:
        return []
    paragraphs = [p.strip() for p in text.split("\n\n") if p.strip()]
    chunks = []
    current = ""
    for p in paragraphs:
        if len(current) + len(p) + 2 > size and current:
            chunks.append(current.strip())
            current = p
        else:
            current = (current + "\n\n" + p) if current else p
    if current.strip():
        chunks.append(current.strip())
    return [c for c in chunks if len(c) >= MIN_CHUNK][:MAX_CHUNKS_PER_FILE]


def main():
    if not DATA.exists():
        print(f"❌ پوشه data-sources پیدا نشد: {DATA}")
        return 1

    chunks_list = []
    files_processed = 0
    files_skipped = 0

    for meta_path in DATA.rglob("_meta.json"):
        try:
            with open(meta_path, encoding="utf-8") as f:
                meta = json.load(f)
        except Exception as e:
            print(f"⚠️  _meta.json خطا: {meta_path}: {e}")
            continue

        folder = meta_path.parent
        rel = folder.relative_to(DATA).as_posix()

        for entry in meta.get("files", []):
            src = folder / entry["fileName"]
            if not src.exists() or src.suffix.lower() != ".docx":
                files_skipped += 1
                continue

            text = extract_text_from_docx(src)
            if not text or len(text) < MIN_CHUNK:
                print(f"⚠️  متن خالی یا خیلی کوتاه: {entry['fileName']}")
                files_skipped += 1
                continue

            file_chunks = chunk_text(text)
            file_number = entry.get("number", "")
            file_label = entry.get("label", entry["fileName"])
            file_path = f"sources/{rel}"

            for idx, ch in enumerate(file_chunks):
                chunks_list.append({
                    "id": f"{file_number}#{idx}",
                    "fileNumber": file_number,
                    "fileLabel": file_label,
                    "filePath": file_path,
                    "fileName": entry["fileName"],
                    "chunkIndex": idx,
                    "text": ch,
                    "charCount": len(ch),
                })

            files_processed += 1
            print(f"  ✅ {entry['fileName']}: {len(file_chunks)} chunks")

    CHUNKS_OUT.parent.mkdir(parents=True, exist_ok=True)
    output = {
        "chunks": chunks_list,
        "totalFiles": files_processed,
        "totalChunks": len(chunks_list),
        "chunkSize": CHUNK_SIZE,
    }
    with open(CHUNKS_OUT, "w", encoding="utf-8") as f:
        json.dump(output, f, ensure_ascii=False, indent=None, separators=(",", ":"))

    size_kb = CHUNKS_OUT.stat().st_size / 1024
    print(f"\n✅ Chunks: {CHUNKS_OUT}")
    print(f"✅ فایل‌های پردازش‌شده: {files_processed}")
    print(f"✅ فایل‌های رد‌شده: {files_skipped}")
    print(f"✅ تعداد chunks: {len(chunks_list)}")
    print(f"✅ حجم: {size_kb:.1f} KB")
    return 0


if __name__ == "__main__":
    sys.exit(main())