import { loadChunks, type Chunk } from './rag-engine';
import type { KnowledgeGraph, KGConcept } from './kg-engine';

export type TimelineCell = {
  conceptId: string;
  chunkIndex: number;
  count: number;
  fileNumber: string;
  fileLabel: string;
  filePath: string;
  chunkText: string;
};

export type TimelineConcept = {
  concept: KGConcept;
  totalInWindow: number;
  cells: TimelineCell[];
};

export type TimelineData = {
  concepts: TimelineConcept[];
  totalChunks: number;
  windowSize: number;
  windowsCount: number;
  files: Array<{ fileNumber: string; fileLabel: string; chunkStart: number; chunkEnd: number }>;
  builtAt: number;
};

export type TimelineBuildProgress = {
  current: number;
  total: number;
  message: string;
};

// ===== ساخت ماتریس مفهوم × chunk =====

export async function buildTimelineData(
  graph: KnowledgeGraph,
  onProgress?: (p: TimelineBuildProgress) => void,
  options: {
    maxConcepts?: number;
    minOccurrencesPerConcept?: number;
  } = {}
): Promise<TimelineData> {
  const { maxConcepts = 15, minOccurrencesPerConcept = 2 } = options;

  const chunksIdx = await loadChunks();
  if (chunksIdx.chunks.length === 0) {
    throw new Error('هیچ فایلی پردازش نشده. ابتدا build_chunks.py را اجرا کن.');
  }

  const chunks = chunksIdx.chunks;

  // نقشه chunk id → موقعیت در آرایه
  const chunkPositions = new Map<string, number>();
  chunks.forEach((c, i) => chunkPositions.set(c.id, i));

  // فیلتر مفاهیم بر اساس فراوانی
  const eligibleConcepts = graph.concepts
    .filter((c) => c.totalCount >= minOccurrencesPerConcept)
    .slice(0, maxConcepts);

  if (eligibleConcepts.length === 0) {
    throw new Error('مفهوم کافی برای نمایش در تایم‌لاین نیست. ابتدا گراف دانش را بساز.');
  }

  onProgress?.({
    current: 0,
    total: eligibleConcepts.length,
    message: 'ساخت ماتریس...',
  });

  const timelineConcepts: TimelineConcept[] = [];

  for (let i = 0; i < eligibleConcepts.length; i++) {
    const concept = eligibleConcepts[i];
    const cells: TimelineCell[] = [];
    const regex = new RegExp(
      concept.label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
      'gi'
    );

    for (let pos = 0; pos < chunks.length; pos++) {
      const chunk = chunks[pos];
      regex.lastIndex = 0;
      const matches = chunk.text.match(regex);
      const count = matches ? matches.length : 0;
      if (count > 0) {
        cells.push({
          conceptId: concept.id,
          chunkIndex: pos,
          count,
          fileNumber: chunk.fileNumber,
          fileLabel: chunk.fileLabel,
          filePath: chunk.filePath,
          chunkText: chunk.text.slice(0, 200),
        });
      }
    }

    timelineConcepts.push({
      concept,
      totalInWindow: cells.reduce((s, c) => s + c.count, 0),
      cells,
    });

    if (i % 3 === 0 || i === eligibleConcepts.length - 1) {
      onProgress?.({
        current: i + 1,
        total: eligibleConcepts.length,
        message: `پردازش مفهوم ${i + 1} از ${eligibleConcepts.length}`,
      });
    }
  }

  // مرتب‌سازی مفاهیم بر اساس فراوانی
  timelineConcepts.sort((a, b) => b.totalInWindow - a.totalInWindow);

  // محدوده chunk هر فایل (برای راهنمای پایین نمودار)
  const fileBoundaries = new Map<
    string,
    { fileNumber: string; fileLabel: string; firstChunk: number; lastChunk: number }
  >();
  chunks.forEach((c, i) => {
    let b = fileBoundaries.get(c.fileNumber);
    if (!b) {
      b = {
        fileNumber: c.fileNumber,
        fileLabel: c.fileLabel,
        firstChunk: i,
        lastChunk: i,
      };
      fileBoundaries.set(c.fileNumber, b);
    } else {
      b.lastChunk = i;
    }
  });

  const files = Array.from(fileBoundaries.values()).map((f) => ({
    fileNumber: f.fileNumber,
    fileLabel: f.fileLabel,
    chunkStart: f.firstChunk,
    chunkEnd: f.lastChunk,
  }));

  return {
    concepts: timelineConcepts,
    totalChunks: chunks.length,
    windowSize: 1,
    windowsCount: chunks.length,
    files,
    builtAt: Date.now(),
  };
}

// ===== گروه‌بندی chunkها به پنجره‌های بزرگ‌تر (برای کاهش شلوغی) =====

export function aggregateTimelineWindows(
  data: TimelineData,
  windowSize: number
): TimelineData {
  if (windowSize <= 1) return data;

  const numWindows = Math.ceil(data.totalChunks / windowSize);

  const aggregatedConcepts: TimelineConcept[] = data.concepts.map((tc) => {
    const windowCounts = new Map<number, number>();

    for (const cell of tc.cells) {
      const win = Math.floor(cell.chunkIndex / windowSize);
      windowCounts.set(win, (windowCounts.get(win) || 0) + cell.count);
    }

    const aggregatedCells: TimelineCell[] = Array.from(windowCounts.entries()).map(
      ([win, count]) => {
        // اولین chunk در این پنجره برای متن نمونه
        const firstCell = tc.cells.find(
          (c) => Math.floor(c.chunkIndex / windowSize) === win
        )!;
        return {
          conceptId: tc.concept.id,
          chunkIndex: win * windowSize,
          count,
          fileNumber: firstCell?.fileNumber || '',
          fileLabel: firstCell?.fileLabel || '',
          filePath: firstCell?.filePath || '',
          chunkText: firstCell?.chunkText || '',
        };
      }
    );

    return {
      ...tc,
      cells: aggregatedCells,
    };
  });

  return {
    ...data,
    concepts: aggregatedConcepts,
    windowSize,
    windowsCount: numWindows,
  };
}

// ===== محاسبه windowSize مناسب =====

export function suggestWindowSize(totalChunks: number): number {
  if (totalChunks <= 30) return 1;
  if (totalChunks <= 100) return 2;
  if (totalChunks <= 300) return 5;
  if (totalChunks <= 1000) return 10;
  return 20;
}