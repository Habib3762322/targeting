import Fuse from 'fuse.js';
import { chatWithDeepSeek } from './deepseek';

export type RagMode = 'quick' | 'balanced' | 'full';

export type Chunk = {
  id: string;
  fileNumber: string;
  fileLabel: string;
  filePath: string;
  fileName: string;
  chunkIndex: number;
  text: string;
  charCount: number;
};

export type ChunksIndex = {
  chunks: Chunk[];
  totalFiles: number;
  totalChunks: number;
  chunkSize: number;
};

export type RagSource = {
  fileNumber: string;
  fileLabel: string;
  filePath: string;
  fileName: string;
  chunksUsed: number;
  topChunk: string;
  score: number;
};

export type RagAnswer = {
  text: string;
  sources: RagSource[];
  mode: RagMode;
  chunksAnalyzed: number;
  durationMs: number;
};

const MODE_TOPK: Record<RagMode, number> = {
  quick: 6,
  balanced: 12,
  full: 20,
};

let chunksCache: ChunksIndex | null = null;
let fuseCache: Fuse<Chunk> | null = null;

export async function loadChunks(): Promise<ChunksIndex> {
  if (chunksCache) return chunksCache;
  try {
    const res = await fetch('/chunks.json', { cache: 'force-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    chunksCache = data;
    return data;
  } catch (e) {
    console.error('Failed to load chunks:', e);
    return { chunks: [], totalFiles: 0, totalChunks: 0, chunkSize: 500 };
  }
}

function getFuse(): Fuse<Chunk> | null {
  if (fuseCache) return fuseCache;
  if (!chunksCache || chunksCache.chunks.length === 0) return null;
  fuseCache = new Fuse(chunksCache.chunks, {
    keys: [
      { name: 'text', weight: 3 },
      { name: 'fileLabel', weight: 1 },
    ],
    threshold: 0.4,
    includeScore: true,
    ignoreLocation: true,
    minMatchCharLength: 3,
  });
  return fuseCache;
}

export function invalidateCache() {
  chunksCache = null;
  fuseCache = null;
}

function buildSystemPrompt(context: string): string {
  return `شما یک دستیار پژوهشی متخصص فقه و حقوق هستید.

وظیفه: فقط و فقط بر اساس منابع زیر به سؤال کاربر پاسخ دهید.

**قواعد بسیار مهم:**
1. اگر پاسخ در منابع زیر نبود، صریحاً بگویید: «در منابع موجود پاسخ پیدا نشد» — هرگز از دانش عمومی خود استفاده نکنید.
2. هر جا از یک منبع استفاده کردید، به آن با شکل [شماره-شماره] ارجاع دهید. مثال: [1-4-5-1-1]
3. پاسخ را به فارسی معیار و روان بنویسید.
4. ساختار پاسخ را واضح و منظم نگه دارید.
5. اگر چند منبع مختلف به موضوع پرداخته‌اند، دیدگاه‌ها را مقایسه کنید.

=== منابع ===
${context}
=== پایان منابع ===`;
}

function buildContext(chunks: Chunk[]): string {
  return chunks
    .map(
      (c, i) =>
        `[${c.fileNumber} — بخش ${c.chunkIndex + 1} از «${c.fileLabel}»]\n${c.text}`
    )
    .join('\n\n---\n\n');
}

function groupSources(scoredChunks: Array<{ item: Chunk; score?: number }>): RagSource[] {
  const map = new Map<string, RagSource>();
  for (const r of scoredChunks) {
    const key = r.item.fileNumber;
    const score = 1 - (r.score ?? 0);
    const existing = map.get(key);
    if (existing) {
      existing.chunksUsed += 1;
      if (score > existing.score) {
        existing.score = score;
        existing.topChunk = r.item.text.slice(0, 180);
      }
    } else {
      map.set(key, {
        fileNumber: r.item.fileNumber,
        fileLabel: r.item.fileLabel,
        filePath: r.item.filePath,
        fileName: r.item.fileName,
        chunksUsed: 1,
        topChunk: r.item.text.slice(0, 180),
        score,
      });
    }
  }
  return Array.from(map.values()).sort((a, b) => b.score - a.score);
}

export async function askRag(
  query: string,
  mode: RagMode,
  history: Array<{ role: 'user' | 'assistant'; content: string }>,
  onChunk: (fullText: string) => void
): Promise<RagAnswer> {
  const startTime = performance.now();

  if (!chunksCache) await loadChunks();
  const index = chunksCache!;

  if (index.chunks.length === 0) {
    throw new Error(
      'هیچ فایلی برای RAG پردازش نشده. ابتدا باید scripts/build_chunks.py اجرا شود.'
    );
  }

  const fuse = getFuse();
  if (!fuse) throw new Error('Fuse.js قابل راه‌اندازی نیست');

  const topK = MODE_TOPK[mode];
  const searchResults = fuse.search(query).slice(0, topK);

  if (searchResults.length === 0) {
    return {
      text: 'در منابع موجود پاسخ پیدا نشد.',
      sources: [],
      mode,
      chunksAnalyzed: 0,
      durationMs: Math.round(performance.now() - startTime),
    };
  }

  const context = buildContext(searchResults.map((r) => r.item));
  const systemPrompt = buildSystemPrompt(context);

  const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
    { role: 'system', content: systemPrompt },
    ...history.slice(-6),
    { role: 'user', content: query },
  ];

  let fullText = '';
  await chatWithDeepSeek(messages, (chunk) => {
    fullText = chunk;
    onChunk(chunk);
  });

  const sources = groupSources(searchResults);

  return {
    text: fullText,
    sources,
    mode,
    chunksAnalyzed: searchResults.length,
    durationMs: Math.round(performance.now() - startTime),
  };
}

export async function getRagStats(): Promise<{
  totalFiles: number;
  totalChunks: number;
  ready: boolean;
}> {
  const index = await loadChunks();
  return {
    totalFiles: index.totalFiles,
    totalChunks: index.totalChunks,
    ready: index.chunks.length > 0,
  };
}