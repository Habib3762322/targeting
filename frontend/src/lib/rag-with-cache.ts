import {
  askRag as askRagBase,
  type RagMode,
  type RagAnswer,
} from './rag-engine';
import { getCached, setCached } from './semantic-cache';

export type AskRagOptions = {
  useCache?: boolean;
};

export async function askRag(
  query: string,
  mode: RagMode,
  history: Array<{ role: 'user' | 'assistant'; content: string }>,
  onChunk: (fullText: string) => void,
  options: AskRagOptions = {}
): Promise<RagAnswer & { fromCache?: boolean }> {
  const { useCache = true } = options;

  // فقط وقتی history خالی است از کش استفاده می‌کنیم
  // (پاسخ‌های وابسته به context قبلی نباید cache شوند)
  const canUseCache = useCache && history.length === 0;

  if (canUseCache) {
    const cached = await getCached(query, mode);
    if (cached) {
      // شبیه‌سازی streaming از روی کش
      const text = cached.answer;
      const chunkSize = 20;
      for (let i = 0; i < text.length; i += chunkSize) {
        onChunk(text.slice(0, i + chunkSize));
        await new Promise((r) => setTimeout(r, 12));
      }
      onChunk(text);

      return {
        text,
        sources: cached.sources || [],
        mode,
        chunksAnalyzed: cached.chunksAnalyzed || 0,
        durationMs: 5, // از کش
        analysis: cached.analysis || {
          type: 'general',
          entities: [],
          keywords: [],
          originalQuery: query,
          typeLabel: 'عمومی',
        },
        retrievalLoop: cached.retrievalLoop || 1,
        fromCache: true,
      };
    }
  }

  // اجرای واقعی
  const result = await askRagBase(query, mode, history, onChunk);

  // ذخیره در کش (فقط برای پرسش‌های بدون context)
  if (canUseCache) {
    try {
      await setCached(
        query,
        mode,
        result.text,
        result.sources,
        result.analysis,
        result.retrievalLoop,
        result.chunksAnalyzed,
        result.durationMs
      );
    } catch {
      // silent
    }
  }

  return { ...result, fromCache: false };
}