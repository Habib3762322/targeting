import Fuse from 'fuse.js';
import { chatWithDeepSeek } from './deepseek';
import {
  analyzeQuestion,
  buildRewrittenQueries,
  boostChunksByType,
  type QuestionAnalysis,
  type QuestionType,
} from './rag-strategies';

import type { KnowledgeGraph } from './kg-engine';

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
  analysis: QuestionAnalysis;
  retrievalLoop: number;
};

const MODE_TOPK: Record<RagMode, number> = {
  quick: 6,
  balanced: 12,
  full: 20,
};

let chunksCache: ChunksIndex | null = null;
let fuseCache: Fuse<Chunk> | null = null;

// Graph RAG cache
let kgCache: KnowledgeGraph | null = null;
let kgCacheTime = 0;
const KG_CACHE_TTL = 5 * 60 * 1000;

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
  kgCache = null;
  kgCacheTime = 0;
}

async function getCachedKG(): Promise<KnowledgeGraph | null> {
  const now = Date.now();
  if (kgCache && now - kgCacheTime < KG_CACHE_TTL) return kgCache;
  try {
    const { buildKnowledgeGraph } = await import('./kg-engine');
    kgCache = await buildKnowledgeGraph();
    kgCacheTime = now;
    return kgCache;
  } catch {
    return null;
  }
}

async function expandQueryWithKG(query: string): Promise<string[]> {
  try {
    const kg = await getCachedKG();
    if (!kg) return [];
    const qLower = query.toLowerCase();
    const matched = kg.concepts.filter(
      (c) => qLower.includes(c.label.toLowerCase()) || c.label.toLowerCase().includes(qLower)
    );
    if (matched.length === 0) return [];
    const relatedTerms: string[] = [];
    const matchedIds = new Set(matched.map((m) => m.id));
    for (const edge of kg.edges) {
      if (matchedIds.has(edge.source) && !matchedIds.has(edge.target)) {
        const c = kg.concepts.find((x) => x.id === edge.target);
        if (c) relatedTerms.push(c.label);
      } else if (matchedIds.has(edge.target) && !matchedIds.has(edge.source)) {
        const c = kg.concepts.find((x) => x.id === edge.source);
        if (c) relatedTerms.push(c.label);
      }
    }
    return [...new Set(relatedTerms)].slice(0, 3);
  } catch {
    return [];
  }
}

function buildSystemPrompt(
  context: string,
  analysis: QuestionAnalysis
): string {
  const typeInstructions: Record<QuestionType, string> = {
    definition: `نوع سؤال: «تعریف». کاربر به دنبال تعریف یک اصطلاح یا مفهوم است. پاسخ را با تعریف دقیق (از زبان منابع) شروع کنید، سپس توضیح بیشتر بدهید.`,
    evidence: `نوع سؤال: «ادله». کاربر به دنبال ادله و مستندات (آیات، روایات، اجماع) است. پاسخ را با ادله شرعی (به ترتیب: قرآن، سنت، اجماع، عقل) شروع کنید.`,
    author: `نوع سؤال: «نظر نویسنده». کاربر به دنبال دیدگاه یک فقیه یا نویسنده خاص است. نظر آن نویسنده را با ذکر نام او و منابعش بیاورید. اگر چند نویسنده در منابع ذکر شده، تفکیک کنید.`,
    comparison: `نوع سؤال: «مقایسه». کاربر می‌خواهد دو یا چند دیدگاه را مقایسه کند. پاسخ را به صورت مقایسه‌ای ساختارمند بنویسید: ابتدا دیدگاه اول، سپس دیدگاه دوم، سپس نقاط اشتراک و اختلاف.`,
    conditions: `نوع سؤال: «شرایط». کاربر به دنبال شرایط و مقدمات یک حکم یا موضوع است. شرایط را به صورت فهرست شماره‌گذاری شده بیاورید.`,
    general: `نوع سؤال: «عمومی». پاسخ را جامع و ساختارمند ارائه بدهید.`,
  };

  return `شما یک دستیار پژوهشی متخصص فقه و حقوق هستید.

وظیفه: فقط و فقط بر اساس منابع زیر به سؤال کاربر پاسخ دهید.

**قواعد بسیار مهم:**
1. اگر پاسخ در منابع زیر نبود، صریحاً بگویید: «در منابع موجود پاسخ پیدا نشد» — هرگز از دانش عمومی خود استفاده نکنید.
2. هر جا از یک منبع استفاده کردید، به آن با شکل [شماره-شماره] ارجاع دهید. مثال: [1-4-5-1-1]
3. پاسخ را به فارسی معیار و روان بنویسید.
4. ساختار پاسخ را واضح و منظم نگه دارید.
5. اگر چند منبع مختلف به موضوع پرداخته‌اند، دیدگاه‌ها را مقایسه کنید.

**راهنمای نوع سؤال:**
${typeInstructions[analysis.type]}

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

function groupSources(
  scoredChunks: Array<{ item: Chunk; score?: number }>
): RagSource[] {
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

  // ===== مرحله ۱: تحلیل سؤال =====
  const analysis = analyzeQuestion(query);
  const topK = MODE_TOPK[mode];

  // ===== مرحله ۲: جستجوی اولیه =====
  let searchResults = fuse.search(query).slice(0, topK);
  let retrievalLoop = 1;

  // ===== F6-D: RRF سه‌سیگنالی (کلیدواژه + مفهوم + PPR) =====
  try {
    const kg = await getCachedKG();
    if (kg && kg.concepts.length > 0) {
      const { searchWithRRF } = await import('./rrf-search');
      const rrfResults = await searchWithRRF(query, kg, topK, fuse);
      if (rrfResults.length > 0) {
        searchResults = rrfResults;
      }
    }
  } catch (e) {
    // در صورت خطا، Fuse.js (که از قبل داریم) ادامه می‌دهد
  }

  // ===== Graph RAG: گسترش پرسش با مفاهیم مرتبط از گراف دانش =====
  const kgRelated = await expandQueryWithKG(query);
  if (kgRelated.length > 0 && searchResults.length < topK) {
    const seenKG = new Set(searchResults.map((r) => r.item.id));
    for (const relatedTerm of kgRelated) {
      const more = fuse.search(relatedTerm).slice(0, 3);
      for (const r of more) {
        if (!seenKG.has(r.item.id) && searchResults.length < topK) {
          searchResults.push(r);
          seenKG.add(r.item.id);
        }
      }
    }
  }

  // ===== مرحله ۳: حلقه بازیابی — اگر نتیجه کم بود =====
  const isLowQuality =
    searchResults.length < 3 ||
    (searchResults[0]?.score !== undefined && searchResults[0].score > 0.6);

  if (isLowQuality) {
    const rewrites = buildRewrittenQueries(analysis);
    const seen = new Set(searchResults.map((r) => r.item.id));

    for (let i = 1; i < rewrites.length && searchResults.length < topK; i++) {
      retrievalLoop = i + 1;
      const more = fuse
        .search(rewrites[i])
        .slice(0, Math.ceil(topK / 2));

      for (const r of more) {
        if (!seen.has(r.item.id) && searchResults.length < topK) {
          searchResults.push(r);
          seen.add(r.item.id);
        }
      }
    }
  }

  if (searchResults.length === 0) {
    return {
      text: 'در منابع موجود پاسخ پیدا نشد.',
      sources: [],
      mode,
      chunksAnalyzed: 0,
      durationMs: Math.round(performance.now() - startTime),
      analysis,
      retrievalLoop,
    };
  }

  // ===== مرحله ۴: وزن‌دهی هوشمند بر اساس نوع سؤال =====
  const rawChunks = searchResults.map((r) => r.item);
  const boostedChunks = boostChunksByType(rawChunks, analysis);
  const finalChunks = boostedChunks.slice(0, topK);

  // ===== مرحله ۵: ساخت context و prompt =====
  const context = buildContext(finalChunks);
  const systemPrompt = buildSystemPrompt(context, analysis);

  const messages: Array<{
    role: 'system' | 'user' | 'assistant';
    content: string;
  }> = [
    { role: 'system', content: systemPrompt },
    ...history.slice(-6),
    { role: 'user', content: query },
  ];

  // ===== مرحله ۶: پاسخ DeepSeek =====
  let fullText = '';
  await chatWithDeepSeek(messages, (chunk) => {
    fullText = chunk;
    onChunk(chunk);
  });

  // ===== مرحله ۷: منابع استفاده‌شده =====
  // Reorder searchResults بر اساس finalChunks تا sources هم همان ترتیب را داشته باشند
  const chunkScoreMap = new Map<string, number>();
  for (const r of searchResults) {
    chunkScoreMap.set(r.item.id, r.score ?? 0);
  }
  const orderedForSources = finalChunks.map((c) => ({
    item: c,
    score: chunkScoreMap.get(c.id),
  }));

  const sources = groupSources(orderedForSources);

  return {
    text: fullText,
    sources,
    mode,
    chunksAnalyzed: finalChunks.length,
    durationMs: Math.round(performance.now() - startTime),
    analysis,
    retrievalLoop,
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