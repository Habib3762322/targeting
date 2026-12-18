import type Fuse from 'fuse.js';
import type { FuseResult } from 'fuse.js';
import type { Chunk } from './rag-engine';
import type { KnowledgeGraph } from './kg-engine';
import { reciprocalRankFusion, type RankedItem } from './rrf';
import { runPPR } from './ppr';

export async function searchWithRRF(
  query: string,
  kg: KnowledgeGraph,
  topK: number,
  fuse: Fuse<Chunk>
): Promise<FuseResult<Chunk>[]> {
  const allChunks = (fuse as any)._docs as Chunk[] | undefined;
  const chunks: Chunk[] = Array.isArray(allChunks) ? allChunks : [];

  // ===== سیگنال ۱: Fuse.js (کلیدواژه) =====
  const fuseResults = fuse.search(query).slice(0, topK * 2);
  const sig1: RankedItem[] = fuseResults.map((r) => ({
    id: r.item.id,
    data: r.item,
  }));

  // ===== سیگنال ۲: تطبیق مفهوم در گراف دانش =====
  const qLower = query.toLowerCase();
  const matchedConcepts = kg.concepts.filter((c) => {
    const lbl = c.label.toLowerCase();
    return qLower.includes(lbl) || lbl.includes(qLower);
  });

  const conceptChunkScores = new Map<string, number>();
  for (const concept of matchedConcepts) {
    for (const chunk of chunks) {
      if (chunk.text.includes(concept.label)) {
        const prev = conceptChunkScores.get(chunk.id) || 0;
        conceptChunkScores.set(chunk.id, prev + concept.totalCount);
      }
    }
  }
  const sig2: RankedItem[] = Array.from(conceptChunkScores.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, topK * 2)
    .map(([chunkId]) => {
      const c = chunks.find((x) => x.id === chunkId);
      return { id: chunkId, data: c };
    })
    .filter((x) => x.data) as RankedItem[];

  // ===== سیگنال ۳: PPR از مفاهیم پرسش =====
  const seedIds = matchedConcepts.map((c) => c.id);
  const fileScores =
    seedIds.length > 0 ? runPPR(kg, seedIds) : new Map<string, number>();

  const pprChunkScores = new Map<string, number>();
  for (const chunk of chunks) {
    const s = fileScores.get(chunk.fileNumber) || 0;
    if (s > 0) pprChunkScores.set(chunk.id, s);
  }
  const sig3: RankedItem[] = Array.from(pprChunkScores.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, topK * 2)
    .map(([chunkId]) => {
      const c = chunks.find((x) => x.id === chunkId);
      return { id: chunkId, data: c };
    })
    .filter((x) => x.data) as RankedItem[];

  // ===== RRF =====
  const fused = reciprocalRankFusion(
    [sig1, sig2, sig3],
    [1.0, 0.7, 0.5],
    60
  );

  // ===== تبدیل به FuseResult =====
  const results: FuseResult<Chunk>[] = fused.slice(0, topK).map((r, idx) => ({
    item: r.data as Chunk,
    refIndex: idx,
    score: 1 - r.rrfScore,
  }));

  return results;
}