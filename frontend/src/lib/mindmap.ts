import { chatWithDeepSeek } from './deepseek';

export type MindMapNodeType = 'concept' | 'definition' | 'evidence' | 'example' | 'reference';

export type MindMapNode = {
  id: string;
  label: string;
  type: MindMapNodeType;
};

export type MindMapEdge = {
  source: string;
  target: string;
  label: string;
};

export type ExtractMode = 'quick' | 'balanced' | 'full';

export type ExtractProgress = {
  phase: 'preparing' | 'extracting' | 'merging';
  current: number;
  total: number;
  message?: string;
  estimatedSecondsLeft?: number;
};

export type ExtractStats = {
  totalChars: number;
  totalChunks: number;
  processedChunks: number;
  wasSampled: boolean;
  durationMs: number;
};

export type MindMapData = {
  nodes: MindMapNode[];
  edges: MindMapEdge[];
  truncated?: boolean;
  stats?: ExtractStats;
};

const CHUNK_SIZE = 25000;
const CONCURRENCY = 3;

const MODE_MAX_CHUNKS: Record<ExtractMode, number> = {
  quick: 10,
  balanced: 20,
  full: 999, // practically no limit
};

const SYSTEM_PROMPT = `شما یک متخصص استخراج مفاهیم از متون فقهی و حقوقی هستید.

وظیفه: از متن داده شده، مفاهیم کلیدی را استخراج کرده و روابط معنادار بین آنها را مشخص کنید.

خروجی باید **فقط** یک JSON معتبر باشد، بدون هیچ توضیح اضافه، بدون markdown:
{
  "nodes": [
    { "id": "n1", "label": "شرط بلوغ", "type": "concept" }
  ],
  "edges": [
    { "source": "n1", "target": "n2", "label": "شرط است برای" }
  ]
}

انواع گره (type):
- concept: مفاهیم اصلی
- definition: تعریف‌ها
- evidence: ادله و شواهد
- example: مثال‌ها
- reference: ارجاعات به منابع

قواعد:
- حداکثر ۸ گره و ۱۲ یال از این بخش
- فقط مفاهیم اصلی و روابط معنادار
- label یال‌ها کوتاه (۲-۴ کلمه)
- id گره‌ها ساده (n1, n2, ...)
- JSON را با { شروع و با } تمام کن`;

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

function normalizeLabel(s: string): string {
  let out = s.trim();
  // Normalize Arabic/Persian variants
  out = out.replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/ة/g, 'ه');
  // Digits
  for (let i = 0; i < 10; i++) {
    out = out.replace(new RegExp(PERSIAN_DIGITS[i], 'g'), String(i));
    out = out.replace(new RegExp(ARABIC_DIGITS[i], 'g'), String(i));
  }
  // Remove diacritics
  out = out.replace(/[\u064B-\u065F\u0670]/g, '');
  // Normalize ZWNJ to space
  out = out.replace(/\u200c/g, ' ');
  // Remove punctuation
  out = out.replace(/[،.,؛;:!?()\[\]{}"'«»\-\u2010-\u2015]/g, ' ');
  // Collapse spaces
  out = out.replace(/\s+/g, ' ').trim().toLowerCase();
  return out;
}

function extractJson(text: string): any {
  let cleaned = text.trim();
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
  cleaned = cleaned.replace(/^<[^>]+>\s*/i, '').replace(/\s*<\/[^>]+>$/i, '');
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1 || end < start) {
    throw new Error('پاسخ AI شامل JSON معتبر نیست');
  }
  return JSON.parse(cleaned.slice(start, end + 1));
}

function smartChunk(text: string, chunkSize: number, maxChunks: number): string[] {
  if (text.length <= chunkSize) return [text];

  // Split by paragraphs (double newline or single with blank line)
  const paragraphs = text.split(/\n{2,}/);
  const chunks: string[] = [];
  let current = '';

  for (const p of paragraphs) {
    if (current.length + p.length > chunkSize && current.length > 0) {
      chunks.push(current);
      current = p;
    } else {
      current += (current ? '\n\n' : '') + p;
    }
  }
  if (current.trim()) chunks.push(current);

  // Sample if too many chunks
  if (chunks.length > maxChunks) {
    const sampled: string[] = [];
    const step = chunks.length / maxChunks;
    for (let i = 0; i < maxChunks; i++) {
      const idx = Math.min(chunks.length - 1, Math.floor(i * step));
      sampled.push(chunks[idx]);
    }
    return sampled;
  }

  return chunks;
}

async function extractFromChunk(
  chunk: string,
  chunkIndex: number,
  totalChunks: number
): Promise<MindMapData> {
  const messages = [
    { role: 'system' as const, content: SYSTEM_PROMPT },
    {
      role: 'user' as const,
      content: `بخش ${chunkIndex + 1} از ${totalChunks}:\n\n${chunk}\n\n---\n\nJSON را برگردانید.`,
    },
  ];

  const response = await chatWithDeepSeek(messages);
  const parsed = extractJson(response);

  const validTypes: MindMapNodeType[] = [
    'concept',
    'definition',
    'evidence',
    'example',
    'reference',
  ];

  const nodes: MindMapNode[] = (parsed.nodes || [])
    .filter((n: any) => n && n.id && n.label)
    .map((n: any) => ({
      id: String(n.id),
      label: String(n.label).slice(0, 80),
      type: validTypes.includes(n.type) ? n.type : 'concept',
    }));

  const nodeIds = new Set(nodes.map((n) => n.id));
  const edges: MindMapEdge[] = (parsed.edges || [])
    .filter(
      (e: any) =>
        e &&
        e.source &&
        e.target &&
        nodeIds.has(String(e.source)) &&
        nodeIds.has(String(e.target))
    )
    .map((e: any) => ({
      source: String(e.source),
      target: String(e.target),
      label: String(e.label || '').slice(0, 40),
    }));

  return { nodes, edges };
}

async function runWithConcurrency<T, R>(
  items: T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let i = 0;
  const workerCount = Math.min(limit, items.length);
  const workers = Array.from({ length: workerCount }, async () => {
    while (true) {
      const idx = i++;
      if (idx >= items.length) break;
      try {
        results[idx] = await fn(items[idx], idx);
      } catch (e) {
        console.warn(`Chunk ${idx} failed:`, e);
        results[idx] = undefined as any;
      }
    }
  });
  await Promise.all(workers);
  return results;
}

function mergeResults(results: MindMapData[]): MindMapData {
  const nodeMap = new Map<
    string,
    { node: MindMapNode; count: number; typeVotes: Record<string, number> }
  >();
  const edgeMap = new Map<
    string,
    { sourceLabel: string; targetLabel: string; label: string; count: number }
  >();

  for (const r of results) {
    if (!r) continue;

    // Build id → normalized label map for this chunk
    const idToLabel = new Map<string, string>();
    for (const n of r.nodes) {
      const norm = normalizeLabel(n.label);
      if (!norm) continue;
      idToLabel.set(n.id, norm);

      const existing = nodeMap.get(norm);
      if (existing) {
        existing.count++;
        existing.typeVotes[n.type] = (existing.typeVotes[n.type] || 0) + 1;
      } else {
        nodeMap.set(norm, {
          node: n,
          count: 1,
          typeVotes: { [n.type]: 1 },
        });
      }
    }

    // Edges: normalize using labels
    for (const e of r.edges) {
      const srcLabel = idToLabel.get(e.source);
      const tgtLabel = idToLabel.get(e.target);
      if (!srcLabel || !tgtLabel || srcLabel === tgtLabel) continue;

      const key = `${srcLabel}|${tgtLabel}`;
      const existing = edgeMap.get(key);
      if (existing) {
        existing.count++;
      } else {
        edgeMap.set(key, {
          sourceLabel: srcLabel,
          targetLabel: tgtLabel,
          label: e.label,
          count: 1,
        });
      }
    }
  }

  // Keep top 30 nodes by frequency
  const sortedNodes = Array.from(nodeMap.entries())
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 30);

  const labelToId = new Map<string, string>();
  const finalNodes: MindMapNode[] = sortedNodes.map(([label, data], i) => {
    const newId = `n${i + 1}`;
    labelToId.set(label, newId);
    const bestType = Object.entries(data.typeVotes).sort((a, b) => b[1] - a[1])[0][0];
    return {
      id: newId,
      label: data.node.label,
      type: bestType as MindMapNodeType,
    };
  });

  // Rebuild edges between kept nodes
  const finalEdges: MindMapEdge[] = [];
  for (const [, edgeData] of edgeMap) {
    const srcId = labelToId.get(edgeData.sourceLabel);
    const tgtId = labelToId.get(edgeData.targetLabel);
    if (!srcId || !tgtId) continue;
    finalEdges.push({
      source: srcId,
      target: tgtId,
      label: edgeData.label,
    });
  }

  return {
    nodes: finalNodes,
    edges: finalEdges.slice(0, 50),
  };
}

export async function extractMindMap(
  plainText: string,
  mode: ExtractMode = 'full',
  onProgress?: (progress: ExtractProgress) => void
): Promise<MindMapData> {
  const startTime = performance.now();
  const totalChars = plainText.length;

  if (totalChars < 100) {
    throw new Error('متن کافی برای استخراج وجود ندارد');
  }

  onProgress?.({ phase: 'preparing', current: 0, total: 1, message: 'آماده‌سازی...' });

  const maxChunks = MODE_MAX_CHUNKS[mode];
  const chunks = smartChunk(plainText, CHUNK_SIZE, maxChunks);
  const totalChunksAll = Math.ceil(totalChars / CHUNK_SIZE);
  const wasSampled = totalChunksAll > chunks.length;

  onProgress?.({
    phase: 'extracting',
    current: 0,
    total: chunks.length,
    message: wasSampled
      ? `نمونه‌گیری ${chunks.length} بخش از ${totalChunksAll} بخش فایل`
      : `پردازش ${chunks.length} بخش`,
  });

  let completed = 0;
  const chunkStart = performance.now();

  const chunkResults = await runWithConcurrency(chunks, CONCURRENCY, async (chunk, idx) => {
    try {
      const result = await extractFromChunk(chunk, idx, chunks.length);
      completed++;
      const elapsed = performance.now() - chunkStart;
      const avgPerChunk = completed > 0 ? elapsed / completed : 0;
      const remaining = chunks.length - completed;
      const eta = Math.round((avgPerChunk * remaining) / 1000);

      onProgress?.({
        phase: 'extracting',
        current: completed,
        total: chunks.length,
        message: `بخش ${completed} از ${chunks.length}`,
        estimatedSecondsLeft: remaining > 0 ? eta : 0,
      });
      return result;
    } catch (e) {
      completed++;
      onProgress?.({
        phase: 'extracting',
        current: completed,
        total: chunks.length,
        message: `بخش ${completed} از ${chunks.length} (خطا - ادامه)`,
      });
      return { nodes: [], edges: [] };
    }
  });

  onProgress?.({ phase: 'merging', current: 0, total: 1, message: 'ادغام نتایج...' });

  const merged = mergeResults(chunkResults);

  if (merged.nodes.length === 0) {
    throw new Error('هیچ مفهومی استخراج نشد. متن ممکن است کوتاه یا نامعتبر باشد.');
  }

  const durationMs = Math.round(performance.now() - startTime);

  return {
    nodes: merged.nodes,
    edges: merged.edges,
    truncated: wasSampled,
    stats: {
      totalChars,
      totalChunks: totalChunksAll,
      processedChunks: chunks.length,
      wasSampled,
      durationMs,
    },
  };
}