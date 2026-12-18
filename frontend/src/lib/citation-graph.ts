import { loadChunks, type Chunk } from './rag-engine';
import { loadManifest } from './manifest';

export type CitationGraphNode = {
  id: string;
  label: string;
  fileNumber: string;
  filePath: string;
  inDegree: number;
  outDegree: number;
  totalCitations: number;
};

export type CitationGraphEdge = {
  id: string;
  source: string;
  target: string;
  weight: number;
  examples: string[];
};

export type CitationGraph = {
  nodes: CitationGraphNode[];
  edges: CitationGraphEdge[];
  totalFiles: number;
  totalCitations: number;
  builtAt: number;
  durationMs: number;
};

export type BuildProgress = {
  phase: 'loading' | 'scanning' | 'building' | 'finalizing';
  current: number;
  total: number;
  message: string;
};

const NUM_CLASS = '[0-9۰-۹]';
const NUM_PATTERN = `${NUM_CLASS}+(?:-${NUM_CLASS}+)+`;

function toLatinDigits(s: string): string {
  const persian = '۰۱۲۳۴۵۶۷۸۹';
  const arabic = '٠١٢٣٤٥٦٧٨٩';
  let out = s;
  for (let i = 0; i < 10; i++) {
    out = out.replace(new RegExp(persian[i], 'g'), String(i));
    out = out.replace(new RegExp(arabic[i], 'g'), String(i));
  }
  return out;
}

export function findCitationsInText(
  text: string,
  validNumbers: Set<string>
): Array<{ number: string; context: string }> {
  const results: Array<{ number: string; context: string }> = [];
  const seen = new Set<string>();

  const regex = new RegExp(`\\[(${NUM_PATTERN})\\]|\\{(${NUM_PATTERN})\\}`, 'g');
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const num = toLatinDigits(match[1] || match[2] || '');
    if (!validNumbers.has(num)) continue;
    const key = `${num}@${match.index}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const ctxStart = Math.max(0, match.index - 80);
    const ctxEnd = Math.min(text.length, match.index + match[0].length + 80);
    const context = text.slice(ctxStart, ctxEnd).replace(/\s+/g, ' ').trim();

    results.push({ number: num, context });
  }
  return results;
}

export async function buildCitationGraph(
  onProgress?: (p: BuildProgress) => void
): Promise<CitationGraph> {
  const startTime = performance.now();

  onProgress?.({ phase: 'loading', current: 0, total: 1, message: 'بارگذاری منابع...' });

  const manifest = await loadManifest();
  const chunksIdx = await loadChunks();

  if (chunksIdx.chunks.length === 0) {
    throw new Error('هیچ فایلی پردازش نشده. ابتدا build_chunks.py را اجرا کن.');
  }

  const fileMap = new Map<string, { label: string; path: string; fileName: string }>();
  for (const [path, folder] of Object.entries(manifest)) {
    for (const file of folder.files) {
      fileMap.set(file.number, { label: file.label, path, fileName: file.fileName });
    }
  }

  const validNumbers = new Set(fileMap.keys());

  onProgress?.({
    phase: 'scanning',
    current: 0,
    total: chunksIdx.chunks.length,
    message: 'اسکن استنادات...',
  });

  const chunksByFile = new Map<string, Chunk[]>();
  for (const c of chunksIdx.chunks) {
    if (!chunksByFile.has(c.fileNumber)) chunksByFile.set(c.fileNumber, []);
    chunksByFile.get(c.fileNumber)!.push(c);
  }

  const edgeMap = new Map<string, { weight: number; examples: string[] }>();
  const totalCitationsByFile = new Map<string, number>();

  let processed = 0;
  for (const [fileNumber, chunks] of Array.from(chunksByFile.entries())) {
    if (!fileMap.has(fileNumber)) continue;

    for (const chunk of chunks) {
      const citations = findCitationsInText(chunk.text, validNumbers);
      for (const cit of citations) {
        if (cit.number === fileNumber) continue;
        const key = `${fileNumber}=>${cit.number}`;
        let edge = edgeMap.get(key);
        if (!edge) { edge = { weight: 0, examples: [] }; edgeMap.set(key, edge); }
        edge.weight++;
        if (edge.examples.length < 3) edge.examples.push(cit.context.slice(0, 140));
        totalCitationsByFile.set(fileNumber, (totalCitationsByFile.get(fileNumber) || 0) + 1);
      }
    }

    processed++;
    if (processed % 10 === 0 || processed === chunksByFile.size) {
      onProgress?.({
        phase: 'scanning',
        current: processed,
        total: chunksByFile.size,
        message: `پردازش فایل ${processed} از ${chunksByFile.size}`,
      });
    }
  }

  onProgress?.({ phase: 'building', current: 0, total: 1, message: 'ساخت گراف...' });

  const inDeg = new Map<string, number>();
  const outDeg = new Map<string, number>();
  for (const [key, edge] of edgeMap) {
    const [source, target] = key.split('=>');
    outDeg.set(source, (outDeg.get(source) || 0) + edge.weight);
    inDeg.set(target, (inDeg.get(target) || 0) + edge.weight);
  }

  const nodes: CitationGraphNode[] = Array.from(fileMap.entries())
    .filter(([num]) => (inDeg.get(num) || 0) > 0 || (outDeg.get(num) || 0) > 0 || chunksByFile.has(num))
    .map(([num, info]) => ({
      id: num,
      label: info.label,
      fileNumber: num,
      filePath: info.path,
      inDegree: inDeg.get(num) || 0,
      outDegree: outDeg.get(num) || 0,
      totalCitations: totalCitationsByFile.get(num) || 0,
    }));

  const edges: CitationGraphEdge[] = Array.from(edgeMap.entries()).map(([key, edge]) => {
    const [source, target] = key.split('=>');
    return { id: key, source, target, weight: edge.weight, examples: edge.examples };
  });

  const totalCitations = edges.reduce((s, e) => s + e.weight, 0);

  onProgress?.({ phase: 'finalizing', current: 1, total: 1, message: 'نهایی‌سازی...' });

  return {
    nodes,
    edges,
    totalFiles: nodes.length,
    totalCitations,
    builtAt: Date.now(),
    durationMs: Math.round(performance.now() - startTime),
  };
}