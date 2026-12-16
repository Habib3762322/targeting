import type { PickedFile } from '@/components/FilePickerModal';
import { deriveAuthor } from './citations';

export type TraceMatch = {
  snippet: string;
  beforeContext: string;
  afterContext: string;
  similarity: number;
  position: number;
  occurrenceIndex: number;
};

export type TraceGroup = {
  author: string;
  path: string;
  folderLabel: string;
  fileLabel: string;
  fileNumber: string;
  fileName: string;
  fileUrl: string;
  matches: TraceMatch[];
  totalOccurrences: number;
  avgSimilarity: number;
  maxSimilarity: number;
};

export type TraceResult = {
  query: string;
  groups: TraceGroup[];
  totalMatches: number;
  totalFiles: number;
  relatedConcepts: Array<{ word: string; count: number }>;
  duration: number;
};

const STOPWORDS = new Set([
  'از','به','که','در','و','یا','با','را','این','آن','است','نیست','شد','شود','کرد','کند',
  'می','های','هایی','هیچ','اما','اگر','هم','همه','برای','بر','تا','یک','دو','بود','باشد',
  'خود','هر','چه','چی','گونه','همان','همین','دیگر','فقط','نه','بله','السلام','علیه','علی',
  'صلی','الله','ص','ع','رحمه','جل','جلاله','قال','عن','بن','ابن','ابی','ابو','ما','شما',
  'او','ایشان','آنها','اینجا','آنجا','کجا','چگونه','چرا','پس','نیز','نیز','ولی','لیکن',
]);

const textCache = new Map<string, string>();

function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<\/(p|div|h[1-6]|li|tr|blockquote)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function getFileText(url: string): Promise<string> {
  if (textCache.has(url)) return textCache.get(url)!;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const arrayBuffer = await res.arrayBuffer();
  const mammoth: any = await import('mammoth');
  const mod = mammoth.default || mammoth;
  const result = await mod.convertToHtml({ arrayBuffer });
  const text = stripHtml(result.value || '');
  textCache.set(url, text);
  return text;
}

function findOccurrences(text: string, query: string): number[] {
  const positions: number[] = [];
  const lowerText = text.toLowerCase();
  const lowerQuery = query.toLowerCase();
  let idx = 0;
  while (idx < lowerText.length) {
    const found = lowerText.indexOf(lowerQuery, idx);
    if (found === -1) break;
    positions.push(found);
    idx = found + Math.max(1, lowerQuery.length);
    if (positions.length > 150) break;
  }
  return positions;
}

function scoreSimilarity(
  text: string,
  query: string,
  occurrences: number
): number {
  if (occurrences === 0) {
    // چک partial words
    const words = query.toLowerCase().split(/\s+/).filter((w) => w.length >= 2);
    if (words.length === 0) return 0;
    const lowerText = text.toLowerCase();
    const found = words.filter((w) => lowerText.includes(w)).length;
    return Math.round((found / words.length) * 60);
  }
  // exact match
  const base = 70 + Math.min(30, occurrences * 5);
  return Math.min(100, base);
}

function extractRelatedConcepts(
  text: string,
  positions: number[]
): Array<{ word: string; count: number }> {
  const freq = new Map<string, number>();
  for (const pos of positions.slice(0, 20)) {
    const start = Math.max(0, pos - 180);
    const end = Math.min(text.length, pos + 220);
    const ctx = text.slice(start, end);
    const words = ctx
      .split(/[\s،.,؛;:!?()\[\]"'«»\u200c\u200f\u200e]+/)
      .filter(
        (w) =>
          w.length >= 3 &&
          w.length <= 20 &&
          !STOPWORDS.has(w) &&
          !/^\d+$/.test(w)
      );
    for (const w of words) {
      freq.set(w, (freq.get(w) || 0) + 1);
    }
  }
  return Array.from(freq.entries())
    .filter(([, c]) => c >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([word, count]) => ({ word, count }));
}

function makeSnippet(
  text: string,
  pos: number,
  queryLen: number
): { before: string; snippet: string; after: string } {
  const beforeStart = Math.max(0, pos - 100);
  const afterEnd = Math.min(text.length, pos + queryLen + 150);
  const before = text.slice(beforeStart, pos).replace(/\n/g, ' ').trim();
  const middle = text.slice(pos, pos + queryLen);
  const after = text.slice(pos + queryLen, afterEnd).replace(/\n/g, ' ').trim();
  return { before, snippet: middle, after };
}

export async function traceInFiles(
  query: string,
  files: PickedFile[],
  onProgress?: (loaded: number, total: number, currentLabel: string) => void
): Promise<TraceResult> {
  const startTime = performance.now();
  const groups: TraceGroup[] = [];
  const allPositionsByFile: Array<{ text: string; positions: number[] }> = [];

  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    onProgress?.(i, files.length, f.label);
    try {
      const text = await getFileText(f.url);
      const positions = findOccurrences(text, query);
      const similarity = scoreSimilarity(text, query, positions.length);

      if (positions.length === 0 && similarity < 25) continue;

      allPositionsByFile.push({ text, positions });

      const author = deriveAuthor(f.path);
      const matches: TraceMatch[] = positions.slice(0, 100).map((pos, idx) => {
        const { before, snippet, after } = makeSnippet(text, pos, query.length);
        return {
          snippet: snippet,
          beforeContext: before,
          afterContext: after,
          similarity: similarity,
          position: pos,
          occurrenceIndex: idx + 1,
        };
      });

      if (matches.length === 0 && similarity >= 25) {
        // partial word match - show first snippet
        const wordIdx = text.toLowerCase().indexOf(
          query.toLowerCase().split(/\s+/)[0] || ''
        );
        if (wordIdx > 0) {
          const { before, snippet, after } = makeSnippet(
            text,
            wordIdx,
            Math.min(query.length, 50)
          );
          matches.push({
            snippet,
            beforeContext: before,
            afterContext: after,
            similarity,
            position: wordIdx,
            occurrenceIndex: 1,
          });
        }
      }

      groups.push({
        author: author.fa,
        path: f.path,
        folderLabel: f.folderLabel,
        fileLabel: f.label,
        fileNumber: f.number,
        fileName: f.fileName,
        fileUrl: f.url,
        matches,
        totalOccurrences: positions.length,
        avgSimilarity: similarity,
        maxSimilarity: similarity,
      });
    } catch (e) {
      console.warn(`Trace failed for ${f.label}:`, e);
    }
  }
  onProgress?.(files.length, files.length, '');

  // مرتب‌سازی بر اساس تعداد و مشابهت
  groups.sort((a, b) => {
    if (b.totalOccurrences !== a.totalOccurrences) {
      return b.totalOccurrences - a.totalOccurrences;
    }
    return b.avgSimilarity - a.avgSimilarity;
  });

  // استخراج مفاهیم مرتبط از همه positions
  const allPositions: number[] = [];
  const allTexts: string[] = [];
  for (const g of allPositionsByFile) {
    allPositions.push(...g.positions);
    allTexts.push(g.text);
  }
  const relatedConcepts = allTexts.length > 0
    ? extractRelatedConcepts(allTexts.join(' '), allPositions.slice(0, 100))
    : [];

  const totalMatches = groups.reduce((s, g) => s + g.totalOccurrences, 0);
  const duration = Math.round(performance.now() - startTime);

  return {
    query,
    groups,
    totalMatches,
    totalFiles: groups.length,
    relatedConcepts,
    duration,
  };
}

export function clearTraceCache(): void {
  textCache.clear();
}