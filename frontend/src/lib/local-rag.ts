import Fuse from 'fuse.js';
import { loadChunks, type Chunk } from './rag-engine';
import { tokenize } from './stopwords';

export type LocalSentence = {
  text: string;
  chunkId: string;
  fileNumber: string;
  fileLabel: string;
  filePath: string;
  chunkIndex: number;
  score: number;
  matchedTerms: string[];
};

export type LocalRagResult = {
  query: string;
  sentences: LocalSentence[];
  totalChunks: number;
  durationMs: number;
};

let fuseCache: Fuse<Chunk> | null = null;

function getFuse(chunks: Chunk[]): Fuse<Chunk> {
  if (fuseCache) return fuseCache;
  fuseCache = new Fuse(chunks, {
    keys: [
      { name: 'text', weight: 3 },
      { name: 'fileLabel', weight: 1 },
    ],
    threshold: 0.45,
    includeScore: true,
    ignoreLocation: true,
    minMatchCharLength: 3,
  });
  return fuseCache;
}

export function invalidateLocalRagCache() {
  fuseCache = null;
}

function splitSentences(text: string): string[] {
  return text
    .split(/[.!؟?؛;\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 25);
}

function scoreSentence(sentence: string, queryTerms: string[]): {
  score: number;
  matched: string[];
} {
  const normalized = sentence.toLowerCase();
  const tokens = new Set(tokenize(sentence));
  const matched: string[] = [];
  let score = 0;

  for (const term of queryTerms) {
    const termLower = term.toLowerCase();
    // whole-word match (better)
    if (tokens.has(termLower) || normalized.includes(termLower)) {
      score += 1;
      matched.push(term);
    }
    // partial match (less weight)
    else if (termLower.length >= 4) {
      for (const tok of Array.from(tokens)) {
        if (tok.includes(termLower) || termLower.includes(tok)) {
          score += 0.5;
          matched.push(term);
          break;
        }
      }
    }
  }

  // bonus for shorter sentences (more focused)
  if (sentence.length < 200) score += 0.2;
  if (sentence.length < 100) score += 0.2;

  return { score, matched: [...new Set(matched)] };
}

export async function askLocalRag(
  query: string,
  mode: 'quick' | 'balanced' | 'full' = 'balanced'
): Promise<LocalRagResult> {
  const startTime = performance.now();
  const index = await loadChunks();

  if (index.chunks.length === 0) {
    throw new Error('هیچ فایلی پردازش نشده. ابتدا build_chunks.py را اجرا کن.');
  }

  const fuse = getFuse(index.chunks);
  const topK = mode === 'quick' ? 4 : mode === 'balanced' ? 8 : 15;

  // Stage 1: find top chunks
  const chunkResults = fuse.search(query).slice(0, topK);

  if (chunkResults.length === 0) {
    return {
      query,
      sentences: [],
      totalChunks: index.chunks.length,
      durationMs: Math.round(performance.now() - startTime),
    };
  }

  // Stage 2: extract sentences and score
  const queryTerms = tokenize(query);
  const allSentences: LocalSentence[] = [];

  for (const r of chunkResults) {
    const chunk = r.item;
    const chunkScore = 1 - (r.score ?? 0);
    const sentences = splitSentences(chunk.text);

    for (const sent of sentences) {
      const { score, matched } = scoreSentence(sent, queryTerms);
      if (score > 0) {
        allSentences.push({
          text: sent,
          chunkId: chunk.id,
          fileNumber: chunk.fileNumber,
          fileLabel: chunk.fileLabel,
          filePath: chunk.filePath,
          chunkIndex: chunk.chunkIndex,
          score: score + chunkScore * 0.5, // weight by chunk relevance
          matchedTerms: matched,
        });
      }
    }
  }

  // Stage 3: sort by score, remove near-duplicates
  allSentences.sort((a, b) => b.score - a.score);

  const seen = new Set<string>();
  const unique: LocalSentence[] = [];
  for (const s of allSentences) {
    const key = s.text.slice(0, 80).toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(s);
    if (unique.length >= 15) break;
  }

  return {
    query,
    sentences: unique,
    totalChunks: index.chunks.length,
    durationMs: Math.round(performance.now() - startTime),
  };
}