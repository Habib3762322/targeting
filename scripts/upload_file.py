#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
upload_file.py — آپلود فایل‌های استاد راهنما به پوشه درست + _meta.json + GitHub
"""
import os
import sys
import json
import shutil
import subprocess
import argparse
import re
from pathlib import Path
from datetime import datetime

# ============ تنظیمات ============
SOURCE_DIR = Path(r"C:\Users\habib\Downloads\Eitaa Desktop")
TARGET_ROOT = Path(r"D:\targeting")
DATA_ROOT = TARGET_ROOT / "data-sources"

# ============ نگاشت شماره به پوشه ============
NUMBER_TO_PATH = {
    # کتابخانه → تفسیر
    "1-1-1": "library/tafsir/shia",
    "1-1-2": "library/tafsir/sunni",
    "1-1-3": "library/tafsir/literary",
    "1-1-4": "library/tafsir/research",
    # کتابخانه → ادبیات عرب
    "1-2-1": "library/arabic-lit/sarf",
    "1-2-1-1": "library/arabic-lit/sarf/source-books",
    "1-2-1-2": "library/arabic-lit/sarf/articles",
    "1-2-1-3": "library/arabic-lit/sarf/implementation",
    "1-2-1-3-1": "library/arabic-lit/sarf/implementation/zakki-jafari",
    "1-2-2": "library/arabic-lit/balagha",
    "1-2-2-1": "library/arabic-lit/balagha/philosophy",
    # کتابخانه → فقه الجزاء
    "1-3-1": "library/penal-fiqh/qisas",
    "1-3-2": "library/penal-fiqh/diyat",
    "1-3-3": "library/penal-fiqh/hodud",
    # کتابخانه → فقه القضاء → متون منبع
    "1-4-1-1": "library/qada-fiqh/source-texts/quran",
    "1-4-1-2": "library/qada-fiqh/source-texts/four-books",
    "1-4-1-2-1": "library/qada-fiqh/source-texts/four-books/kafi",
    "1-4-1-2-2": "library/qada-fiqh/source-texts/four-books/man-la-yahduruhu",
    "1-4-1-2-3": "library/qada-fiqh/source-texts/four-books/tahdhib",
    "1-4-1-2-4": "library/qada-fiqh/source-texts/four-books/istibsar",
    "1-4-1-2-5": "library/qada-fiqh/source-texts/four-books/wasail",
    "1-4-1-2-6": "library/qada-fiqh/source-texts/four-books/wafi",
    # کتابخانه → فقه القضاء → متون فقهی
    "1-4-2": "library/qada-fiqh/fiqh-sources",
    "1-4-2-1": "library/qada-fiqh/fiqh-sources/masalik",
    "1-4-2-2": "library/qada-fiqh/fiqh-sources/luma",
    "1-4-2-3": "library/qada-fiqh/fiqh-sources/tabsira",
    "1-4-2-4": "library/qada-fiqh/fiqh-sources/sharayi",
    # کتابخانه → فقه القضاء → مکتب نجف
    "1-4-3": "library/qada-fiqh/najaf-school",
    "1-4-3-1": "library/qada-fiqh/najaf-school/akhund",
    "1-4-3-2": "library/qada-fiqh/najaf-school/ansari",
    "1-4-3-3": "library/qada-fiqh/najaf-school/khoei",
    # کتابخانه → فقه القضاء → مکتب قم
    "1-4-4": "library/qada-fiqh/qom-school",
    "1-4-4-1": "library/qada-fiqh/qom-school/borujerdi",
    "1-4-4-2": "library/qada-fiqh/qom-school/khomeini",
    "1-4-4-3": "library/qada-fiqh/qom-school/javadi",
    "1-4-4-4": "library/qada-fiqh/qom-school/montazeri",
    # کتابخانه → فقه القضاء → پژوهش‌های حوزوی
    "1-4-5": "library/qada-fiqh/hawza-research",
    "1-4-5-1": "library/qada-fiqh/hawza-research/kharij",
    "1-4-5-1-1": "library/qada-fiqh/hawza-research/kharij/habibi-tabar",
    "1-4-5-1-2": "library/qada-fiqh/hawza-research/kharij/alidoust",
    "1-4-5-1-3": "library/qada-fiqh/hawza-research/kharij/shahidi",
    # کتابخانه → فقه القضاء → مقالات
    "1-4-6": "library/qada-fiqh/articles",
    # کتابخانه → فقه القضاء → متون حقوقی
    "1-4-7": "library/qada-fiqh/legal-texts",
    "1-4-7-1": "library/qada-fiqh/legal-texts/quasi-judicial",
    "1-4-7-2": "library/qada-fiqh/legal-texts/civil-procedure",
    "1-4-7-3": "library/qada-fiqh/legal-texts/criminal-procedure",
    "1-4-7-4": "library/qada-fiqh/legal-texts/legal-books",
    # کتابخانه → فقه القضاء → پژوهش‌های حقوقی
    "1-4-8": "library/qada-fiqh/legal-research",
    "1-4-8-1": "library/qada-fiqh/legal-research/quasi-judicial-articles",
    "1-4-8-2": "library/qada-fiqh/legal-research/procedure-articles",
    # کتابخانه → فقه القضاء → فلسفه حقوق
    "1-4-9": "library/qada-fiqh/legal-philosophy",
    # حوزه تخصص
    "2-1": "specialization/thesis",
    "2-2": "specialization/article-thesis",
    "2-3": "specialization/fiqh-qada",
    "2-4": "specialization/qisas",
    "2-5": "specialization/diyat",
    "2-6": "specialization/confiscation",
    "2-7": "specialization/quasi-judicial",
    # ادبیات عرب (تخصصی)
    "3-1": "arabic-lit/zawq-salim",
    "3-2": "arabic-lit/sharh-tasrif",
    "3-3": "arabic-lit/wahi-translation",
    "3-4": "arabic-lit/salsabil",
    # سایر حوزه‌ها
    "4-1": "other-fields/velayat-faqih",
}

PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹'
ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩'

# ============ توابع کمکی ============
def normalize_digits(s: str) -> str:
    for i, c in enumerate(PERSIAN_DIGITS):
        s = s.replace(c, str(i))
    for i, c in enumerate(ARABIC_DIGITS):
        s = s.replace(c, str(i))
    return s

def sanitize_name(text: str) -> str:
    text = text.strip()
    text = re.sub(r'[\\/:*?"<>|]', '', text)
    text = re.sub(r'\s+', '-', text)
    text = re.sub(r'-+', '-', text)
    return text.strip('-')

def find_number_key(number: str):
    number = normalize_digits(number).strip()
    parts = number.split('-')
    for i in range(len(parts), 0, -1):
        candidate = '-'.join(parts[:i])
        if candidate in NUMBER_TO_PATH:
            return candidate
    return None

# ============ دستورات ============
def cmd_scan(args):
    if not SOURCE_DIR.exists():
        print(f"❌ پوشه منبع پیدا نشد: {SOURCE_DIR}")
        return 1
    files = [f for f in SOURCE_DIR.iterdir() if f.is_file() and f.suffix.lower() in ('.docx', '.doc', '.pdf')]
    files.sort(key=lambda x: x.name)
    print(f"\n📂 پوشه منبع: {SOURCE_DIR}")
    print(f"📊 تعداد فایل: {len(files)}\n")
    for i, f in enumerate(files, 1):
        size_kb = f.stat().st_size / 1024
        print(f"  {i:3d}. {f.name}  ({size_kb:.1f} KB)")
    return 0

def cmd_plan(args):
    number = normalize_digits(args.number)
    key = find_number_key(number)
    if not key:
        print(f"❌ شماره {number} در نگاشت نیست!")
        return 1
    if key != number:
        print(f"⚠️  هشدار: شماره {number} به کلید کوتاه‌تر {key} نگاشت شد")
    source_file = Path(args.file)
    if not source_file.exists():
        print(f"❌ فایل منبع پیدا نشد: {source_file}")
        return 1
    dest_rel = NUMBER_TO_PATH[key]
    dest_folder = DATA_ROOT / dest_rel
    safe_label = sanitize_name(args.label)
    dest_file = dest_folder / f"{key}-{safe_label}{source_file.suffix}"
    meta_file = dest_folder / "_meta.json"
    print(f"\n📋 پیش‌نمایش (هیچ تغییری انجام نمی‌شود):")
    print(f"  شماره:        {number}")
    print(f"  برچسب:        {args.label}")
    print(f"  فایل منبع:    {source_file}")
    print(f"  پوشه مقصد:    {dest_folder}")
    print(f"  نام نهایی:    {dest_file.name}")
    print(f"  متادیتا:      {meta_file}")
    print(f"  پوشه وجود دارد؟ {dest_folder.exists()}")
    print(f"  فایل از قبل هست؟ {dest_file.exists()}")
    return 0

def cmd_apply(args):
    number = normalize_digits(args.number)
    key = find_number_key(number)
    if not key:
        print(f"❌ شماره {number} در نگاشت نیست!")
        return 1
    source_file = Path(args.file)
    if not source_file.exists():
        print(f"❌ فایل منبع پیدا نشد: {source_file}")
        return 1
    dest_rel = NUMBER_TO_PATH[key]
    dest_folder = DATA_ROOT / dest_rel
    dest_folder.mkdir(parents=True, exist_ok=True)
    safe_label = sanitize_name(args.label)
    dest_file = dest_folder / f"{key}-{safe_label}{source_file.suffix}"
    if dest_file.exists() and not args.force:
        print(f"⚠️  فایل مقصد از قبل هست: {dest_file}")
        print(f"   برای بازنویسی --force بزن")
        return 1
    shutil.copy2(source_file, dest_file)
    print(f"✅ کپی شد: {source_file.name} → {dest_file.name}")
    meta_file = dest_folder / "_meta.json"
    meta = {}
    if meta_file.exists():
        with open(meta_file, 'r', encoding='utf-8') as f:
            meta = json.load(f)
    meta.setdefault('folder', key)
    meta.setdefault('label', args.label)
    meta.setdefault('files', [])
    entry = {
        'number': number,
        'fileName': dest_file.name,
        'label': args.label,
        'type': source_file.suffix.lstrip('.').lower(),
        'language': args.language or 'fa',
        'addedAt': datetime.now().strftime('%Y-%m-%d'),
        'sizeBytes': dest_file.stat().st_size,
    }
    existing = [i for i, f in enumerate(meta['files']) if f.get('fileName') == dest_file.name]
    if existing:
        meta['files'][existing[0]] = entry
        print(f"🔄 متادیتا به‌روزرسانی شد (entry قبلی جایگزین شد)")
    else:
        meta['files'].append(entry)
        print(f"➕ متادیتا اضافه شد")
    with open(meta_file, 'w', encoding='utf-8') as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)
    print(f"✅ متادیتا: {meta_file}")
    return 0

def cmd_verify(args):
    number = normalize_digits(args.number)
    key = find_number_key(number)
    if not key:
        print(f"❌ شماره {number} در نگاشت نیست!")
        return 1
    dest_rel = NUMBER_TO_PATH[key]
    dest_folder = DATA_ROOT / dest_rel
    print(f"\n🔍 بررسی: {number}")
    print(f"  پوشه:  {dest_folder}")
    print(f"  وجود:  {dest_folder.exists()}")
    if dest_folder.exists():
        files = sorted(dest_folder.iterdir())
        print(f"  فایل‌ها ({len(files)}):")
        for f in files:
            print(f"    - {f.name}  ({f.stat().st_size} bytes)")
        meta_file = dest_folder / "_meta.json"
        if meta_file.exists():
            with open(meta_file, encoding='utf-8') as f:
                meta = json.load(f)
            print(f"  ورودی‌های متادیتا: {len(meta.get('files', []))}")
            for e in meta.get('files', []):
                print(f"    • {e['number']}: {e['label']}  →  {e['fileName']}")
        else:
            print(f"  ⚠️  _meta.json وجود ندارد")
    return 0

def cmd_push(args):
    number = normalize_digits(args.number)
    key = find_number_key(number)
    if not key:
        print(f"❌ شماره {number} در نگاشت نیست!")
        return 1
    dest_rel = NUMBER_TO_PATH[key]
    dest_folder = DATA_ROOT / dest_rel
    if not dest_folder.exists():
        print(f"❌ پوشه وجود ندارد: {dest_folder}")
        return 1

    files_to_add = []
    for f in dest_folder.iterdir():
        if f.is_file() and (f.name.startswith(key + '-') or f.name == '_meta.json'):
            rel = f.relative_to(TARGET_ROOT)
            files_to_add.append(str(rel).replace('\\', '/'))

    if not files_to_add:
        print(f"⚠️  فایلی برای افزودن در {dest_folder} نیست")
        return 1

    print(f"\n📦 فایل‌هایی که به Git اضافه می‌شوند ({len(files_to_add)}):")
    for f in files_to_add:
        print(f"   • {f}")

    # ⚠️ تأیید قبل از git add (که در staging ثبت شود)
    confirm_add = input("\n➕ افزودن به staging؟ (y/N): ").strip().lower()
    if confirm_add != 'y':
        print("❌ لغو شد.")
        return 0

    result = subprocess.run(['git', 'add', '-f'] + files_to_add, cwd=str(TARGET_ROOT), capture_output=True, text=True)
    if result.returncode != 0:
        print(f"❌ git add خطا داد:\n{result.stderr}")
        return 1
    print("✅ git add موفق")

    # ساخت commit
    commit_msg = f"feat(library): add {key} — {args.label or 'supervisor file'}"
    print(f"\n📝 Commit: {commit_msg}")
    confirm_commit = input("ثبت commit؟ (y/N): ").strip().lower()
    if confirm_commit != 'y':
        print("❌ commit لغو شد. فایل‌ها در staging باقی ماندند.")
        print("   برای بازگرداندن: git reset")
        return 0

    result = subprocess.run(['git', 'commit', '-m', commit_msg], cwd=str(TARGET_ROOT), capture_output=True, text=True)
    if result.returncode != 0:
        if 'nothing to commit' in (result.stdout + result.stderr):
            print("ℹ️  چیزی برای commit نیست")
            return 0
        print(f"❌ git commit خطا داد:\n{result.stderr}")
        return 1
    print("✅ commit موفق")

    # ⚠️ تأیید نهایی برای push
    print(f"\n🚀 آماده ارسال به GitHub (origin/main)")
    print(f"   Branch: main")
    print(f"   Commit: {commit_msg}")
    confirm_push = input("\n📤 ارسال به GitHub؟ (y/N): ").strip().lower()
    if confirm_push != 'y':
        print("❌ push لغو شد.")
        print("   فایل‌ها commit شده‌اند. برای push دستی: git push origin main")
        return 0

    result = subprocess.run(['git', 'push', 'origin', 'main'], cwd=str(TARGET_ROOT), capture_output=True, text=True)
    if result.returncode != 0:
        print(f"❌ git push خطا داد:\n{result.stderr}")
        return 1
    print("✅ Push به GitHub موفق")

    # پیشنهاد اجرای build_manifest
    print("\n💡 گام بعدی: manifest را بازسازی کن:")
    print("   python scripts\\build_manifest.py")
    return 0
# ============ main ============
def main():
    parser = argparse.ArgumentParser(description="آپلود فایل‌های استاد راهنما")
    sub = parser.add_subparsers(dest='cmd', required=True)

    sub.add_parser('scan', help='لیست فایل‌های پوشه منبع').set_defaults(func=cmd_scan)

    p = sub.add_parser('plan', help='پیش‌نمایش بدون تغییر')
    p.add_argument('--file', required=True)
    p.add_argument('--number', required=True)
    p.add_argument('--label', required=True)
    p.set_defaults(func=cmd_plan)

    p = sub.add_parser('apply', help='کپی + متادیتا')
    p.add_argument('--file', required=True)
    p.add_argument('--number', required=True)
    p.add_argument('--label', required=True)
    p.add_argument('--language', default='fa')
    p.add_argument('--force', action='store_true')
    p.set_defaults(func=cmd_apply)

    p = sub.add_parser('verify', help='بررسی پوشه مقصد')
    p.add_argument('--number', required=True)
    p.set_defaults(func=cmd_verify)

    p = sub.add_parser('push', help='git add + commit + push')
    p.add_argument('--number', required=True)
    p.add_argument('--label', default='')
    p.set_defaults(func=cmd_push)

    args = parser.parse_args()
    sys.exit(args.func(args) or 0)

if __name__ == '__main__':
    main()