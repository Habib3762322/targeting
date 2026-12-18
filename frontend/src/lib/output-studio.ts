import { tokenize, isStopword } from './stopwords';

export type Flashcard = {
  id: string;
  question: string;
  answer: string;
  sourceFile: string;
  sourceFileNumber: string;
  sourcePath: string;
};

export type StudySummary = {
  title: string;
  points: string[];
  sources: string[];
};

// ===== استخراج فلش‌کارت از chunks =====

export function extractFlashcards(
  chunksText: string[],
  fileNumber: string,
  fileLabel: string,
  filePath: string,
  maxCards = 20
): Flashcard[] {
  const cards: Flashcard[] = [];
  const seen = new Set<string>();

  for (const text of chunksText) {
    // الگوی «X عبارت است از Y» یا «X: Y» یا «X (تعریف) Y»
    const patterns: Array<{ regex: RegExp; build: (m: RegExpMatchArray) => { q: string; a: string } }> = [
      {
        regex: /([آ-یa-zA-Z\s]{4,40}?)\s*(?:عبارت است از|عبارتند از|عبارة عن|هو)\s*([^.؟?]{20,200})/g,
        build: (m) => ({
          q: `${m[1].trim()} چیست؟`,
          a: m[2].trim(),
        }),
      },
      {
        regex: /([آ-یa-zA-Z\s]{3,30}?)\s*[:：]\s*([^.؟?]{20,200})/g,
        build: (m) => ({
          q: `${m[1].trim()} چه تعریفی دارد؟`,
          a: m[2].trim(),
        }),
      },
    ];

    for (const { regex, build } of patterns) {
      let match: RegExpExecArray | null;
      while ((match = regex.exec(text)) !== null && cards.length < maxCards) {
        const { q, a } = build(match);
        if (q.length < 10 || a.length < 15) continue;
        const key = q.slice(0, 40);
        if (seen.has(key)) continue;
        seen.add(key);

        cards.push({
          id: `fc-${cards.length}-${Date.now()}`,
          question: q,
          answer: a,
          sourceFile: fileLabel,
          sourceFileNumber: fileNumber,
          sourcePath: filePath,
        });
      }
    }
  }

  return cards.slice(0, maxCards);
}

// ===== خلاصه مطالعاتی =====

export function extractStudySummary(
  chunksText: string[],
  title: string
): StudySummary {
  // جمع همه جملات، مرتب‌سازی بر اساس فراوانی کلمات کلیدی
  const allSentences: Array<{ text: string; score: number }> = [];

  for (const text of chunksText) {
    const sentences = text
      .replace(/\s+/g, ' ')
      .split(/[.!؟?؛;\n]+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 40 && s.length <= 350);

    for (const s of sentences) {
      const tokens = tokenize(s);
      // طول جمله + تنوع کلمات
      const score = Math.min(tokens.length, 20);
      allSentences.push({ text: s, score });
    }
  }

  // حذف تکراری‌ها
  const seen = new Set<string>();
  const unique: Array<{ text: string; score: number }> = [];
  for (const s of allSentences) {
    const key = s.text.slice(0, 60);
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(s);
  }

  // مرتب‌سازی و انتخاب ۱۰ مورد برتر
  unique.sort((a, b) => b.score - a.score);
  const top = unique.slice(0, 10);

  // منابع یکتا
  const sources = [...new Set(chunksText.map((t) => t.slice(0, 60)))].slice(0, 3);

  return {
    title,
    points: top.map((s) => s.text),
    sources,
  };
}

// ===== خلاصه مطالعاتی به Word =====

export function summaryToWordHtml(summary: StudySummary): string {
  return `
<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
<head><meta charset="utf-8"><title>${summary.title}</title>
<style>
  body { font-family: Tahoma, Arial; direction: rtl; line-height: 1.8; color: #0f172a; }
  h1 { color: #1e40af; border-bottom: 3px solid #3b82f6; padding-bottom: 10px; }
  ol { padding-inline-start: 20px; }
  li { margin: 10px 0; padding: 8px 12px; background: #f8fafc; border-inline-start: 4px solid #3b82f6; }
  .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #e2e8f0; color: #94a3b8; font-size: 11px; text-align: center; }
</style></head>
<body>
<h1>📚 خلاصه مطالعاتی: ${summary.title}</h1>
<p style="color: #64748b; font-size: 13px;">${summary.points.length} نکته کلیدی</p>
<ol>
${summary.points.map((p) => `<li>${p}</li>`).join('')}
</ol>
<div class="footer">تولید شده توسط داشبورد «هدفمندی فقه و قضا» · targeting.r2sh.ir</div>
</body></html>`;
}

export function flashcardsToWordHtml(cards: Flashcard[], title: string): string {
  return `
<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
<head><meta charset="utf-8"><title>فلش‌کارت‌ها</title>
<style>
  body { font-family: Tahoma, Arial; direction: rtl; line-height: 1.8; color: #0f172a; }
  h1 { color: #1e40af; border-bottom: 3px solid #3b82f6; padding-bottom: 10px; }
  .card { border: 1px solid #cbd5e1; padding: 12px 16px; margin: 12px 0; background: #f8fafc; border-inline-start: 4px solid #10b981; }
  .q { font-weight: bold; color: #0f172a; margin-bottom: 6px; font-size: 14px; }
  .a { color: #334155; font-size: 13px; }
  .src { color: #94a3b8; font-size: 10px; margin-top: 6px; }
  .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #e2e8f0; color: #94a3b8; font-size: 11px; text-align: center; }
</style></head>
<body>
<h1>🎴 فلش‌کارت‌ها: ${title}</h1>
<p style="color: #64748b; font-size: 13px;">${cards.length} کارت</p>
${cards
  .map(
    (c, i) => `
<div class="card">
  <div class="q">${i + 1}. ${c.question}</div>
  <div class="a">${c.answer}</div>
  <div class="src">منبع: [${c.sourceFileNumber}] ${c.sourceFile}</div>
</div>`
  )
  .join('')}
<div class="footer">تولید شده توسط داشبورد «هدفمندی فقه و قضا» · targeting.r2sh.ir</div>
</body></html>`;
}