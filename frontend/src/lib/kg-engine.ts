import { tokenize } from './stopwords';
import { loadChunks, type Chunk } from './rag-engine';

export type KGConceptFile = {
  fileNumber: string;
  fileLabel: string;
  filePath: string;
  count: number;
};

export type KGConcept = {
  id: string;
  label: string;
  totalCount: number;
  files: KGConceptFile[];
  dominantFile: string;
};

export type KGEdge = {
  id: string;
  source: string;
  target: string;
  weight: number;
  files: string[];
};

export type KnowledgeGraph = {
  concepts: KGConcept[];
  edges: KGEdge[];
  totalFiles: number;
  totalChunks: number;
  builtAt: number;
  durationMs: number;
};

export type BuildProgress = {
  phase: 'tokenizing' | 'concepts' | 'edges' | 'finalizing';
  current: number;
  total: number;
  message: string;
};

export type BuildOptions = {
  minConceptFiles?: number;
  minConceptCount?: number;
  maxConcepts?: number;
  maxEdges?: number;
  topPerChunk?: number;
};

export async function buildKnowledgeGraph(
  onProgress?: (p: BuildProgress) => void,
  options: BuildOptions = {}
): Promise<KnowledgeGraph> {
  const {
    minConceptFiles = 1,
    minConceptCount = 3,
    maxConcepts = 100,
    maxEdges = 200,
    topPerChunk = 8,
  } = options;

  const startTime = performance.now();
  const index = await loadChunks();

  if (index.chunks.length === 0) {
    throw new Error('هیچ فایلی پردازش نشده. ابتدا build_chunks.py را اجرا کن.');
  }

  onProgress?.({
    phase: 'tokenizing',
    current: 0,
    total: index.chunks.length,
    message: 'آماده‌سازی chunks...',
  });

  // ===== Stage 1: tokenize + top concepts per chunk =====
  type ChunkConcept = { term: string; count: number };
  const chunkConcepts: Array<{ chunk: Chunk; concepts: ChunkConcept[] }> = [];

  const globalConceptMap = new Map<
    string,
    {
      count: number;
      files: Map<string, KGConceptFile>;
    }
  >();

  for (let i = 0; i < index.chunks.length; i++) {
    const chunk = index.chunks[i];
    const tokens = tokenize(chunk.text);

    const localCounts = new Map<string, number>();
    for (const tok of tokens) {
      if (tok.length < 3) continue;
      localCounts.set(tok, (localCounts.get(tok) || 0) + 1);
    }

    const topLocal = Array.from(localCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, topPerChunk);

    chunkConcepts.push({
      chunk,
      concepts: topLocal.map(([term, count]) => ({ term, count })),
    });

    for (const [term, count] of topLocal) {
      let g = globalConceptMap.get(term);
      if (!g) {
        g = { count: 0, files: new Map() };
        globalConceptMap.set(term, g);
      }
      g.count += count;

      const existing = g.files.get(chunk.fileNumber);
      if (existing) {
        existing.count += count;
      } else {
        g.files.set(chunk.fileNumber, {
          fileNumber: chunk.fileNumber,
          fileLabel: chunk.fileLabel,
          filePath: chunk.filePath,
          count,
        });
      }
    }

    if (i % 20 === 0 || i === index.chunks.length - 1) {
      onProgress?.({
        phase: 'concepts',
        current: i + 1,
        total: index.chunks.length,
        message: `پردازش chunk ${i + 1} از ${index.chunks.length}`,
      });
    }
  }

  // ===== Stage 2: filter concepts =====
  onProgress?.({
    phase: 'concepts',
    current: index.chunks.length,
    total: index.chunks.length,
    message: 'ساخت مفاهیم نهایی...',
  });

  const filteredConcepts = Array.from(globalConceptMap.entries())
    .filter(([, g]) => g.count >= minConceptCount && g.files.size >= minConceptFiles)
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, maxConcepts);

  const concepts: KGConcept[] = filteredConcepts.map(([term, g]) => {
    const files = Array.from(g.files.values()).sort((a, b) => b.count - a.count);
    return {
      id: term,
      label: term,
      totalCount: g.count,
      files,
      dominantFile: files[0]?.fileNumber || '',
    };
  });

  const validConceptIds = new Set(concepts.map((c) => c.id));

  // ===== Stage 3: co-occurrence edges =====
  onProgress?.({
    phase: 'edges',
    current: 0,
    total: chunkConcepts.length,
    message: 'ساخت روابط هم‌رخدادی...',
  });

  const edgeWeightMap = new Map<string, { weight: number; files: Set<string> }>();

  for (let i = 0; i < chunkConcepts.length; i++) {
    const cc = chunkConcepts[i];
    const validConcepts = cc.concepts.filter((c) => validConceptIds.has(c.term));

    for (let a = 0; a < validConcepts.length; a++) {
      for (let b = a + 1; b < validConcepts.length; b++) {
        const [s, t] = [validConcepts[a].term, validConcepts[b].term].sort();
        const key = `${s}|||${t}`;
        let edge = edgeWeightMap.get(key);
        if (!edge) {
          edge = { weight: 0, files: new Set() };
          edgeWeightMap.set(key, edge);
        }
        edge.weight += 1;
        edge.files.add(cc.chunk.fileNumber);
      }
    }

    if (i % 50 === 0 || i === chunkConcepts.length - 1) {
      onProgress?.({
        phase: 'edges',
        current: i + 1,
        total: chunkConcepts.length,
        message: `پردازش روابط ${i + 1} از ${chunkConcepts.length}`,
      });
    }
  }

  // ===== Stage 4: finalize =====
  onProgress?.({
    phase: 'finalizing',
    current: 0,
    total: 1,
    message: 'نهایی‌سازی گراف...',
  });

  const edges: KGEdge[] = Array.from(edgeWeightMap.entries())
    .filter(([, e]) => e.weight >= 2)
    .sort((a, b) => b[1].weight - a[1].weight)
    .slice(0, maxEdges)
    .map(([key, e]) => {
      const [source, target] = key.split('|||');
      return {
        id: `${source}__${target}`,
        source,
        target,
        weight: e.weight,
        files: Array.from(e.files),
      };
    });

  const durationMs = Math.round(performance.now() - startTime);

  return {
    concepts,
    edges,
    totalFiles: index.totalFiles,
    totalChunks: index.totalChunks,
    builtAt: Date.now(),
    durationMs,
  };
}

export function searchConcepts(graph: KnowledgeGraph, query: string): KGConcept[] {
  if (!query.trim()) return graph.concepts;
  const q = query.toLowerCase();
  return graph.concepts.filter(
    (c) => c.label.toLowerCase().includes(q) || c.id.includes(q)
  );
}

export function getConceptFiles(
  graph: KnowledgeGraph,
  conceptId: string
): KGConceptFile[] {
  const c = graph.concepts.find((x) => x.id === conceptId);
  return c ? c.files : [];
}

export function getConnectedConcepts(
  graph: KnowledgeGraph,
  conceptId: string
): Array<{ concept: KGConcept; weight: number }> {
  const results: Array<{ concept: KGConcept; weight: number }> = [];
  const seen = new Set<string>();

  for (const edge of graph.edges) {
    let neighborId: string | null = null;
    if (edge.source === conceptId) neighborId = edge.target;
    else if (edge.target === conceptId) neighborId = edge.source;

    if (neighborId && !seen.has(neighborId)) {
      seen.add(neighborId);
      const c = graph.concepts.find((x) => x.id === neighborId);
      if (c) results.push({ concept: c, weight: edge.weight });
    }
  }

  return results.sort((a, b) => b.weight - a.weight);
}