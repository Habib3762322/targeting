import { loadChunks, type Chunk } from './rag-engine';
import { loadManifest } from './manifest';

export type EdgeRelation = 'cites' | 'contradicts';
export type ConflictType = 'polarity' | 'modality' | 'definition';

export type ConflictExample = {
  sourceSnippet: string;
  targetSnippet: string;
  conflictType: ConflictType;
  matchedPair?: [string, string];
  matchedMarkers?: { strong: string; weak: string };
};

export type CitationGraphNode = {
  id: string;
  label: string;
  fileNumber: string;
  filePath: string;
  inDegree: number;
  outDegree: number;
  totalCitations: number;
  conflictIn: number;
  conflictOut: number;
};

export type CitationGraphEdge = {
  id: string;
  source: string;
  target: string;
  relation: EdgeRelation;
  weight: number;
  examples: string[];
  conflictCount?: number;
  conflictExamples?: ConflictExample[];
};

export type CitationGraph = {
  nodes: CitationGraphNode[];
  edges: CitationGraphEdge[];
  totalFiles: number;
  totalCitations: number;
  totalConflicts: number;
  builtAt: number;
  durationMs: number;
};

export type BuildProgress = {
  phase: 'loading' | 'scanning' | 'conflicts' | 'building' | 'finalizing';
  current: number;
  total: number;
  message: string;
};

// ===== الگوهای تشخیص تناقض =====

const OPPOSITE_PAIRS: Array<[string, string]> = [
  ['شرط تکلیف', 'شرط وضع'],
  ['شرط تکلیفی', 'شرط وضعی'],
  ['واجب', 'حرام'],
  ['وجوب', 'حرمت'],
  ['صحیح', 'باطل'],
  ['جایز', 'غیر جایز'],
  ['معتبر', 'غیر معتبر'],
  ['لازم', 'غیر لازم'],
  ['مشروع', 'غیر مشروع'],
  ['حلال', 'حرام'],
  ['ثابت', 'منفی'],
  ['اثبات', 'نفی'],
  ['استحباب', 'کراهت'],
  ['مستحب', 'مکروه'],
  ['احتیاط واجب', 'احتیاط مستحب'],
  ['وجوب تعیینی', 'وجوب تخییری'],
  ['عین', 'دین'],
  ['صحیح‌المذهب', 'فاسدالمذهب'],
];

const STRONG_MARKERS = [
  'قطعاً', 'قطعا', 'بدون شک', 'بدون تردید', 'اجماعاً', 'اجماعا',
  'مسلم', 'واضح', 'بدیهی', 'ضروری', 'مسلّم', 'بالضرورة', 'بالضرورة',
  'لا شک', 'لا ریب', 'لا خلاف', 'مما لا خلاف فیه', 'مما لا کلام فیه',
];

const WEAK_MARKERS = [
  'لا یخلو من إشکال', 'لا يخلو من إشكال', 'لایخلو من اشکال',
  'محل تأمل', 'محل تامل', 'محل نظر', 'محل اشکال',
  'ضعیف', 'مردود', 'غیر معتبر', 'غیر قابل اعتماد',
  'قابل مناقشه', 'قابل بحث', 'محل گفتگو',
  'یبقی هنا', 'یبقی الکلام', 'فیه نظر', 'فیه تأمل',
];

const DEFINITION_PATTERNS: RegExp[] = [
  /عبارت\s*است\s*از\s+([^.؟?\n]{15,200})/g,
  /عبارة\s*عن\s+([^.؟?\n]{15,200})/g,
  /المراد\s+(?:منه\s+|منها\s+|منهم\s+)?([^.؟?\n]{15,200})/g,
  /المعنی\s+([^.؟?\n]{15,200})/g,
  /تعریف\s+([^.؟?\n]{15,200})/g,
];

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
): Array<{ number: string; context: string; index: number }> {
  const results: Array<{ number: string; context: string; index: number }> = [];
  const seen = new Set<string>();

  const regex = new RegExp(`\\[(${NUM_PATTERN})\\]|\\{(${NUM_PATTERN})\\}`, 'g');
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const num = toLatinDigits(match[1] || match[2] || '');
    if (!validNumbers.has(num)) continue;
    const key = `${num}@${match.index}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const ctxStart = Math.max(0, match.index - 200);
    const ctxEnd = Math.min(text.length, match.index + match[0].length + 200);
    const context = text.slice(ctxStart, ctxEnd).replace(/\s+/g, ' ').trim();

    results.push({ number: num, context, index: match.index });
  }
  return results;
}

// ===== تشخیص تناقض =====

function checkPolarity(
  sourceCtx: string,
  targetCtx: string
): { pair: [string, string] } | null {
  for (const [a, b] of OPPOSITE_PAIRS) {
    const srcHasA = sourceCtx.includes(a);
    const srcHasB = sourceCtx.includes(b);
    const tgtHasA = targetCtx.includes(a);
    const tgtHasB = targetCtx.includes(b);

    if (srcHasA && !srcHasB && tgtHasB && !tgtHasA) return { pair: [a, b] };
    if (srcHasB && !srcHasA && tgtHasA && !tgtHasB) return { pair: [b, a] };
  }
  return null;
}

function checkModality(
  sourceCtx: string,
  targetCtx: string
): { strong: string; weak: string } | null {
  const srcStrong = STRONG_MARKERS.find((m) => sourceCtx.includes(m));
  const srcWeak = WEAK_MARKERS.find((m) => sourceCtx.includes(m));
  const tgtStrong = STRONG_MARKERS.find((m) => targetCtx.includes(m));
  const tgtWeak = WEAK_MARKERS.find((m) => targetCtx.includes(m));

  // یک طرف قوی و طرف دیگر ضعیف
  if (srcWeak && tgtStrong && !srcStrong && !tgtWeak) {
    return { strong: tgtStrong, weak: srcWeak };
  }
  if (srcStrong && tgtWeak && !srcWeak && !tgtStrong) {
    return { strong: srcStrong, weak: tgtWeak };
  }
  return null;
}

function checkDefinition(
  sourceCtx: string,
  targetCtx: string
): boolean {
  // هر دو طرف یک مفهوم را تعریف کرده‌اند، ولی محتوای تعریف متفاوت است
  const srcDefs: string[] = [];
  const tgtDefs: string[] = [];

  for (const re of DEFINITION_PATTERNS) {
    re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(sourceCtx)) !== null) {
      srcDefs.push(m[1].trim());
    }
    re.lastIndex = 0;
    while ((m = re.exec(targetCtx)) !== null) {
      tgtDefs.push(m[1].trim());
    }
  }

  if (srcDefs.length === 0 || tgtDefs.length === 0) return false;

  // اگر طول تعریف‌ها خیلی متفاوت باشد → احتمالاً تعریف متفاوت
  const srcLen = srcDefs[0].length;
  const tgtLen = tgtDefs[0].length;
  if (Math.abs(srcLen - tgtLen) > 80) return true;

  // اگر کلمات کلیدی مشترک کمی داشته باشند → تعریف متفاوت
  const srcWords = new Set(srcDefs[0].split(/\s+/).filter((w) => w.length >= 3));
  const tgtWords = new Set(tgtDefs[0].split(/\s+/).filter((w) => w.length >= 3));
  let common = 0;
  for (const w of srcWords) if (tgtWords.has(w)) common++;
  const union = srcWords.size + tgtWords.size - common;
  const jaccard = union > 0 ? common / union : 0;

  return jaccard < 0.15; // اشتراک واژگانی خیلی کم = تعریف متفاوت
}

function detectConflict(
  sourceCtx: string,
  targetCtx: string
): { type: ConflictType; details: any } | null {
  const polarity = checkPolarity(sourceCtx, targetCtx);
  if (polarity) {
    return { type: 'polarity', details: { pair: polarity.pair } };
  }

  const modality = checkModality(sourceCtx, targetCtx);
  if (modality) {
    return { type: 'modality', details: modality };
  }

  if (checkDefinition(sourceCtx, targetCtx)) {
    return { type: 'definition', details: {} };
  }

  return null;
}

function getTargetChunks(
  targetFileNumber: string,
  allChunksByFile: Map<string, Chunk[]>
): Chunk[] {
  return allChunksByFile.get(targetFileNumber) || [];
}

function findConflictingChunk(
  sourceCtx: string,
  targetChunks: Chunk[]
): { chunk: Chunk; conflict: { type: ConflictType; details: any } } | null {
  // بررسی همه chunkهای فایل مقصد
  for (const chunk of targetChunks) {
    const conflict = detectConflict(sourceCtx, chunk.text);
    if (conflict) return { chunk, conflict };
  }
  return null;
}

// ===== ساخت گراف =====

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

  // مرحله ۱: یافتن همه استنادات
  type RawCitation = {
    source: string;
    target: string;
    context: string;
    chunkIndex: number;
  };
  const rawCitations: RawCitation[] = [];
  const totalCitationsByFile = new Map<string, number>();

  let processed = 0;
  for (const [fileNumber, chunks] of Array.from(chunksByFile.entries())) {
    if (!fileMap.has(fileNumber)) continue;

    for (const chunk of chunks) {
      const citations = findCitationsInText(chunk.text, validNumbers);
      for (const cit of citations) {
        if (cit.number === fileNumber) continue;
        rawCitations.push({
          source: fileNumber,
          target: cit.number,
          context: cit.context,
          chunkIndex: chunk.chunkIndex,
        });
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

  // مرحله ۲: تجمیع استنادات به ازای هر جفت (source, target)
  type EdgeData = {
    source: string;
    target: string;
    weight: number;
    examples: string[];
    conflictCount: number;
    conflictExamples: ConflictExample[];
  };
  const edgeMap = new Map<string, EdgeData>();

  for (let i = 0; i < rawCitations.length; i++) {
    const cit = rawCitations[i];
    const key = `${cit.source}=>${cit.target}`;
    let edge = edgeMap.get(key);
    if (!edge) {
      edge = {
        source: cit.source,
        target: cit.target,
        weight: 0,
        examples: [],
        conflictCount: 0,
        conflictExamples: [],
      };
      edgeMap.set(key, edge);
    }
    edge.weight++;
    if (edge.examples.length < 3) edge.examples.push(cit.context.slice(0, 140));
  }

  // مرحله ۳: تشخیص تناقض
  onProgress?.({
    phase: 'conflicts',
    current: 0,
    total: edgeMap.size,
    message: 'تشخیص تناقض...',
  });

  const edgeEntries = Array.from(edgeMap.entries());
  let conflictProcessed = 0;

  for (const [key, edge] of edgeEntries) {
    const targetChunks = getTargetChunks(edge.target, chunksByFile);
    if (targetChunks.length === 0) {
      conflictProcessed++;
      continue;
    }

    // بررسی هر استناد از source به target
    const sourceCitations = rawCitations.filter(
      (c) => c.source === edge.source && c.target === edge.target
    );

    for (const srcCit of sourceCitations) {
      // بررسی همه chunkهای target برای تطبیق
      const conflict = findConflictingChunk(srcCit.context, targetChunks);
      if (conflict) {
        edge.conflictCount++;
        if (edge.conflictExamples.length < 5) {
          edge.conflictExamples.push({
            sourceSnippet: srcCit.context.slice(0, 180),
            targetSnippet: conflict.chunk.text.slice(0, 180),
            conflictType: conflict.conflict.type,
            ...(conflict.conflict.details.pair && {
              matchedPair: conflict.conflict.details.pair,
            }),
            ...(conflict.conflict.details.strong && {
              matchedMarkers: {
                strong: conflict.conflict.details.strong,
                weak: conflict.conflict.details.weak,
              },
            }),
          });
        }
        break; // برای هر استناد، یک تناقض کافی است
      }
    }

    conflictProcessed++;
    if (conflictProcessed % 20 === 0 || conflictProcessed === edgeEntries.length) {
      onProgress?.({
        phase: 'conflicts',
        current: conflictProcessed,
        total: edgeEntries.length,
        message: `تشخیص تناقض در روابط ${conflictProcessed} از ${edgeEntries.length}`,
      });
    }
  }

  // مرحله ۴: ساخت نهایی گره‌ها و یال‌ها
  onProgress?.({ phase: 'building', current: 0, total: 1, message: 'ساخت گراف...' });

  const inDeg = new Map<string, number>();
  const outDeg = new Map<string, number>();
  const conflictIn = new Map<string, number>();
  const conflictOut = new Map<string, number>();

  for (const [, edge] of edgeMap) {
    outDeg.set(edge.source, (outDeg.get(edge.source) || 0) + edge.weight);
    inDeg.set(edge.target, (inDeg.get(edge.target) || 0) + edge.weight);
    if (edge.conflictCount > 0) {
      conflictOut.set(edge.source, (conflictOut.get(edge.source) || 0) + edge.conflictCount);
      conflictIn.set(edge.target, (conflictIn.get(edge.target) || 0) + edge.conflictCount);
    }
  }

  const nodes: CitationGraphNode[] = Array.from(fileMap.entries())
    .filter(
      ([num]) =>
        (inDeg.get(num) || 0) > 0 ||
        (outDeg.get(num) || 0) > 0 ||
        chunksByFile.has(num)
    )
    .map(([num, info]) => ({
      id: num,
      label: info.label,
      fileNumber: num,
      filePath: info.path,
      inDegree: inDeg.get(num) || 0,
      outDegree: outDeg.get(num) || 0,
      totalCitations: totalCitationsByFile.get(num) || 0,
      conflictIn: conflictIn.get(num) || 0,
      conflictOut: conflictOut.get(num) || 0,
    }));

  const edges: CitationGraphEdge[] = Array.from(edgeMap.entries()).map(([key, edge]) => {
    const isConflict = edge.conflictCount > 0;
    return {
      id: key,
      source: edge.source,
      target: edge.target,
      relation: isConflict ? 'contradicts' : 'cites',
      weight: edge.weight,
      examples: edge.examples,
      ...(isConflict && {
        conflictCount: edge.conflictCount,
        conflictExamples: edge.conflictExamples,
      }),
    };
  });

  const totalCitations = edges.reduce((s, e) => s + e.weight, 0);
  const totalConflicts = edges.reduce((s, e) => s + (e.conflictCount || 0), 0);

  onProgress?.({ phase: 'finalizing', current: 1, total: 1, message: 'نهایی‌سازی...' });

  return {
    nodes,
    edges,
    totalFiles: nodes.length,
    totalCitations,
    totalConflicts,
    builtAt: Date.now(),
    durationMs: Math.round(performance.now() - startTime),
  };
}