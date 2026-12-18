import { loadChunks, type Chunk } from './rag-engine';

export type GapType = 'limitation' | 'open_problem' | 'suggestion';

export type ResearchGap = {
  id: string;
  text: string;
  fileNumber: string;
  fileLabel: string;
  filePath: string;
  fileName: string;
  chunkIndex: number;
  type: GapType;
  marker: string;
  position: number;
  charCount: number;
};

export type GapGroup = {
  type: GapType;
  label: string;
  count: number;
  gaps: ResearchGap[];
};

export type GapAnalysis = {
  query: string;
  groups: GapGroup[];
  totalGaps: number;
  totalFiles: number;
  durationMs: number;
};

export type BuildGapProgress = {
  current: number;
  total: number;
  message: string;
};

// ===== الگوهای تشخیص شکاف =====

type GapPattern = {
  regex: RegExp;
  type: GapType;
  label: string;
};

const GAP_PATTERNS: GapPattern[] = [
  // ===== محدودیت‌ها (limitation) =====
  { regex: /لا\s*یخلو\s+من\s+إشکال/g, type: 'limitation', label: 'لا یخلو من إشکال' },
  { regex: /لا\s*يخلو\s+من\s+إشكال/g, type: 'limitation', label: 'لا يخلو من إشكال' },
  { regex: /لایخلو\s+من\s+اشکال/g, type: 'limitation', label: 'لایخلو من اشکال' },
  { regex: /محل\s+(?:تأمل|تامل)/g, type: 'limitation', label: 'محل تأمل' },
  { regex: /محل\s+(?:اشکال|إشکال)/g, type: 'limitation', label: 'محل اشکال' },
  { regex: /محل\s+(?:نظر|کلام|گفتگو)/g, type: 'limitation', label: 'محل نظر' },
  { regex: /قابل\s+(?:مناقشه|مناقشة|بحث)/g, type: 'limitation', label: 'قابل مناقشه' },
  { regex: /فیه\s+(?:نظر|تأمل|تامل|کلام)/g, type: 'limitation', label: 'فیه نظر' },
  { regex: /ضعیف|مردود/g, type: 'limitation', label: 'ضعیف / مردود' },
  { regex: /مبهم|ملتبس|غامض/g, type: 'limitation', label: 'مبهم' },
  { regex: /مسکوت\s+(?:عنه|عنها)/g, type: 'limitation', label: 'مسکوت عنه' },
  { regex: /نیازمند\s+(?:بررسی|تحقیق|تأمل|تامل)/g, type: 'limitation', label: 'نیازمند بررسی' },
  { regex: /جای\s+(?:بحث|تأمل|تامل|پژوهش)/g, type: 'limitation', label: 'جای بحث' },

  // ===== مسائل باز (open_problem) =====
  { regex: /یبقی\s+هنا/g, type: 'open_problem', label: 'یبقی هنا' },
  { regex: /لم\s+یُبحث\s+(?:بعد|فیه)/g, type: 'open_problem', label: 'لم یبحث بعد' },
  { regex: /من\s+المسائل\s+التی\s+لم\s+تُبحث/g, type: 'open_problem', label: 'من المسائل التی لم تبحث' },
  { regex: /لم\s+یُحرر/g, type: 'open_problem', label: 'لم یحرر' },
  { regex: /لم\s+یُحقق/g, type: 'open_problem', label: 'لم یحقق' },
  { regex: /لایزال\s+(?:محل|مبهم|غامض)/g, type: 'open_problem', label: 'لایزال' },
  { regex: /مسألة\s+لم\s+تُطرح/g, type: 'open_problem', label: 'مسألة لم تطرح' },
  { regex: /هنوز\s+(?:بررسی|تحقیق)\s+نشده/g, type: 'open_problem', label: 'هنوز بررسی نشده' },

  // ===== پیشنهادها (suggestion) =====
  { regex: /التحقیق\s+فی\s+ذلک/g, type: 'suggestion', label: 'التحقیق فی ذلک' },
  { regex: /یُنظر\s+فیه/g, type: 'suggestion', label: 'ینظر فیه' },
  { regex: /الجدیر\s+بالتحقیق/g, type: 'suggestion', label: 'الجدیر بالتحقیق' },
  { regex: /من\s+المهم\s+(?:بحث|دراسة)/g, type: 'suggestion', label: 'من المهم بحث' },
  { regex: /یلزم\s+التحقیق/g, type: 'suggestion', label: 'یلزم التحقیق' },
  { regex: /پیشنهاد\s+می‌شود/g, type: 'suggestion', label: 'پیشنهاد می‌شود' },
  { regex: /می‌توان\s+(?:بررسی|تحقیق)\s+کرد/g, type: 'suggestion', label: 'می‌توان بررسی کرد' },
  { regex: /لازم\s+است\s+(?:بررسی|تحقیق)/g, type: 'suggestion', label: 'لازم است بررسی' },
];

// استخراج جمله کامل حاوی الگو
function extractSentence(text: string, position: number, markerLength: number): string {
  // پیدا کردن شروع جمله (آخرین نقطه/سؤال/خط قبل از position)
  let start = position;
  while (start > 0) {
    const ch = text[start - 1];
    if (ch === '.' || ch === '؟' || ch === '?' || ch === '!' || ch === '؛' || ch === '\n') {
      break;
    }
    start--;
    if (position - start > 400) break; // محدودیت
  }
  // پیدا کردن پایان جمله
  let end = position + markerLength;
  while (end < text.length) {
    const ch = text[end];
    if (ch === '.' || ch === '؟' || ch === '?' || ch === '!' || ch === '؛' || ch === '\n') {
      end++;
      break;
    }
    end++;
    if (end - position > 500) break;
  }
  return text.slice(start, end).replace(/\s+/g, ' ').trim();
}

// ===== استخراج شکاف‌ها =====

export async function extractResearchGaps(
  onProgress?: (p: BuildGapProgress) => void,
  options: {
    fileNumbers?: string[];
    typeFilter?: GapType | null;
    searchText?: string;
  } = {}
): Promise<GapAnalysis> {
  const startTime = performance.now();
  const { fileNumbers, typeFilter = null, searchText } = options;

  const index = await loadChunks();

  if (index.chunks.length === 0) {
    throw new Error('هیچ فایلی پردازش نشده. ابتدا build_chunks.py را اجرا کن.');
  }

  // فیلتر chunks بر اساس فایل
  let chunks = index.chunks;
  if (fileNumbers && fileNumbers.length > 0) {
    const numSet = new Set(fileNumbers);
    chunks = chunks.filter((c) => numSet.has(c.fileNumber));
  }

  const gaps: ResearchGap[] = [];
  const seen = new Set<string>();
  const fileCount = new Set<string>();

  let processed = 0;
  for (const chunk of chunks) {
    processed++;
    if (processed % 50 === 0 || processed === chunks.length) {
      onProgress?.({
        current: processed,
        total: chunks.length,
        message: `اسکن بخش ${processed} از ${chunks.length}`,
      });
    }

    for (const pattern of GAP_PATTERNS) {
      pattern.regex.lastIndex = 0;
      let match: RegExpExecArray | null;
      while ((match = pattern.regex.exec(chunk.text)) !== null) {
        // فیلتر بر اساس نوع
        if (typeFilter && pattern.type !== typeFilter) continue;

        const position = match.index;
        const markerLength = match[0].length;

        // استخراج جمله کامل
        const sentence = extractSentence(chunk.text, position, markerLength);
        if (sentence.length < 20) continue;

        // فیلتر متنی (اختیاری)
        if (searchText && !sentence.toLowerCase().includes(searchText.toLowerCase())) {
          continue;
        }

        // جلوگیری از تکرار (همان جمله در همان chunk)
        const dedupeKey = `${chunk.id}::${sentence.slice(0, 80)}`;
        if (seen.has(dedupeKey)) continue;
        seen.add(dedupeKey);

        gaps.push({
          id: `gap-${chunk.id}-${gaps.length}`,
          text: sentence,
          fileNumber: chunk.fileNumber,
          fileLabel: chunk.fileLabel,
          filePath: chunk.filePath,
          fileName: chunk.fileName,
          chunkIndex: chunk.chunkIndex,
          type: pattern.type,
          marker: pattern.label,
          position: position,
          charCount: sentence.length,
        });

        fileCount.add(chunk.fileNumber);
        if (gaps.length >= 300) break; // سقف محافظتی
      }
      if (gaps.length >= 300) break;
    }
    if (gaps.length >= 300) break;
  }

  // گروه‌بندی بر اساس نوع
  const TYPE_LABELS_FA: Record<GapType, string> = {
    limitation: 'محدودیت‌ها',
    open_problem: 'مسائل باز',
    suggestion: 'پیشنهادها',
  };

  const grouped: Record<GapType, ResearchGap[]> = {
    limitation: [],
    open_problem: [],
    suggestion: [],
  };

  for (const g of gaps) {
    grouped[g.type].push(g);
  }

  const groups: GapGroup[] = (['limitation', 'open_problem', 'suggestion'] as GapType[])
    .filter((t) => grouped[t].length > 0)
    .map((t) => ({
      type: t,
      label: TYPE_LABELS_FA[t],
      count: grouped[t].length,
      gaps: grouped[t].sort((a, b) => {
        // مرتب‌سازی: اول فایل‌های پرتکرار
        const countA = grouped[t].filter((x) => x.fileNumber === a.fileNumber).length;
        const countB = grouped[t].filter((x) => x.fileNumber === b.fileNumber).length;
        return countB - countA;
      }),
    }));

  const durationMs = Math.round(performance.now() - startTime);

  return {
    query: searchText || '',
    groups,
    totalGaps: gaps.length,
    totalFiles: fileCount.size,
    durationMs,
  };
}

// ===== خروجی Word =====

export function gapsToWordHtml(analysis: GapAnalysis): string {
  const groupsHtml = analysis.groups
    .map(
      (g) => `
<h2>${g.label} (${g.count} مورد)</h2>
${g.gaps
  .map(
    (gap, i) => `
<div class="gap">
  <div class="num">${i + 1}.</div>
  <div class="content">
    <div class="text">${gap.text}</div>
    <div class="meta">
      <span class="marker">${gap.marker}</span>
      <span class="file">منبع: [${gap.fileNumber}] ${gap.fileLabel}</span>
    </div>
  </div>
</div>`
  )
  .join('')}
`
    )
    .join('');

  return `
<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
<head><meta charset="utf-8"><title>گزارش شکاف‌های پژوهشی</title>
<style>
  body { font-family: Tahoma, Arial; direction: rtl; line-height: 1.8; color: #0f172a; }
  h1 { color: #7c3aed; border-bottom: 3px solid #8b5cf6; padding-bottom: 10px; }
  h2 { color: #6d28d9; font-size: 16px; margin-top: 30px; border-bottom: 1px solid #cbd5e1; padding-bottom: 8px; }
  .gap { display: flex; gap: 10px; padding: 12px; margin: 10px 0; background: #f8fafc; border-inline-start: 4px solid #8b5cf6; }
  .num { font-weight: bold; color: #7c3aed; font-size: 14px; }
  .content { flex: 1; }
  .text { color: #0f172a; font-size: 13px; line-height: 1.7; }
  .meta { margin-top: 6px; font-size: 11px; color: #64748b; }
  .marker { display: inline-block; background: #ede9fe; color: #6d28d9; padding: 2px 8px; border-radius: 4px; font-weight: bold; margin-inline-end: 8px; }
  .file { font-family: Consolas, monospace; }
  .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #e2e8f0; color: #94a3b8; font-size: 11px; text-align: center; }
</style></head>
<body>
<h1>🔍 گزارش شکاف‌های پژوهشی</h1>
<div style="color: #64748b; font-size: 13px; margin-bottom: 20px;">
  ${analysis.totalGaps} شکاف در ${analysis.totalFiles} فایل · زمان: ${(analysis.durationMs / 1000).toFixed(2)} ثانیه
  ${analysis.query ? `· فیلتر: «${analysis.query}»` : ''}
</div>
${groupsHtml}
<div class="footer">تولید شده توسط داشبورد «هدفمندی فقه و قضا» · targeting.r2sh.ir</div>
</body></html>`;
}