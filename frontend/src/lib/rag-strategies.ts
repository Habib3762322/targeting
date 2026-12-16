import type { Chunk } from './rag-engine';

export type QuestionType =
  | 'definition'
  | 'evidence'
  | 'author'
  | 'comparison'
  | 'conditions'
  | 'general';

export type QuestionAnalysis = {
  type: QuestionType;
  entities: string[];
  keywords: string[];
  originalQuery: string;
  typeLabel: string;
};

const KNOWN_AUTHORS = [
  'حبیبی‌تبار', 'حبیبی تبار', 'حبیبی',
  'علیدوست',
  'شهیدی',
  'شیخ انصاری', 'انصاری',
  'خویی', 'خوئی',
  'خمینی',
  'جوادی آملی', 'جوادی',
  'بروجردی',
  'منتظری',
  'آخوند', 'خراسانی',
  'طباطبایی',
  'مکارم',
];

const STOPWORDS = new Set([
  'از', 'به', 'که', 'در', 'و', 'یا', 'با', 'را', 'این', 'آن',
  'است', 'نیست', 'شد', 'شود', 'میشود', 'می‌شود', 'برای', 'تا',
  'یک', 'دو', 'سه', 'دارد', 'کند', 'کرد', 'شد', 'باشد', 'بود',
  'چیست', 'چیه', 'کدام', 'چگونه', 'چرا', 'آیا', 'چه', 'کی',
  'تعریف', 'معنای', 'معنی', 'دلیل', 'ادله', 'نظر', 'قول', 'مذهب',
  'دیدگاه', 'شرایط', 'شروط', 'تفاوت', 'فرق', 'مقایسه', 'میان',
  'بین', 'های', 'هایی', 'ها', 'ترین', 'تر', 'من', 'ما', 'شما',
  'خود', 'هم', 'همه', 'هر', 'اگر', 'اما', 'ولی', 'نیز', 'همچنین',
]);

export function analyzeQuestion(query: string): QuestionAnalysis {
  const normalized = query.trim();

  let type: QuestionType = 'general';

  // ترتیب مهم است: comparison اول، بعد evidence، بعد conditions، بعد definition، بعد author
  if (/(تفاوت|مقایسه|فرق|در مقابل|اختلاف|شباهت|میان\s|بین\s)/.test(normalized)) {
    type = 'comparison';
  } else if (/(ادله|دلیل|دلایل|مستند|مدرک|آیه|روایت|اجماع|سند)/.test(normalized)) {
    type = 'evidence';
  } else if (/(شرایط|شروط|الزامات|مقدمات|لازم|اعتبار|معتبر)/.test(normalized)) {
    type = 'conditions';
  } else if (/(چیست|چیه|تعریف|معنای|معنی|به چه معنا|معناش|عبارت است|مراد)/.test(normalized)) {
    type = 'definition';
  } else if (/(نظر|قول|مذهب|دیدگاه|عقیده|فتوای|رأی)/.test(normalized)) {
    type = 'author';
  }

  // استخراج کلمات کلیدی
  const rawWords = normalized
    .split(/[\s،.؟?؛;:()\u200c]+/)
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w));

  // حذف ارقام خالص و شماره‌ها
  const filtered = rawWords.filter((w) => !/^\d+[-–]?/.test(w) || /[آ-ی]/.test(w));

  const keywords = [...new Set(filtered)].slice(0, 6);

  // استخراج نام نویسندگان
  const entities: string[] = [];
  for (const author of KNOWN_AUTHORS) {
    if (normalized.includes(author)) {
      if (!entities.some((e) => e.includes(author) || author.includes(e))) {
        entities.push(author);
      }
    }
  }

  const typeLabelMap: Record<QuestionType, string> = {
    definition: 'تعریف',
    evidence: 'ادله',
    author: 'نظر نویسنده',
    comparison: 'مقایسه',
    conditions: 'شرایط',
    general: 'عمومی',
  };

  return {
    type,
    entities,
    keywords,
    originalQuery: normalized,
    typeLabel: typeLabelMap[type],
  };
}

export function buildRewrittenQueries(analysis: QuestionAnalysis): string[] {
  const { type, originalQuery, keywords, entities } = analysis;
  const rewrites: string[] = [originalQuery];

  const mainKeyword = keywords.slice(0, 2).join(' ');

  if (type === 'definition' && mainKeyword) {
    rewrites.push(`المراد ${mainKeyword}`);
    rewrites.push(`تعریف ${mainKeyword}`);
    rewrites.push(`معنای ${mainKeyword}`);
    rewrites.push(`عبارت است ${mainKeyword}`);
  } else if (type === 'evidence' && mainKeyword) {
    rewrites.push(`ادله ${mainKeyword}`);
    rewrites.push(`آیه ${mainKeyword}`);
    rewrites.push(`روایت ${mainKeyword}`);
    rewrites.push(`اجماع ${mainKeyword}`);
  } else if (type === 'conditions' && mainKeyword) {
    rewrites.push(`شروط ${mainKeyword}`);
    rewrites.push(`شرایط ${mainKeyword}`);
    rewrites.push(`یعتبر ${mainKeyword}`);
    rewrites.push(`معتبر ${mainKeyword}`);
  } else if (type === 'author' && entities.length > 0) {
    const authorStr = entities[0];
    rewrites.push(`${authorStr} ${mainKeyword}`);
    rewrites.push(`${authorStr}`);
  } else if (type === 'comparison' && entities.length >= 2) {
    rewrites.push(entities[0]);
    rewrites.push(entities[1]);
    rewrites.push(`${entities[0]} ${mainKeyword}`);
    rewrites.push(`${entities[1]} ${mainKeyword}`);
  } else if (keywords.length > 0) {
    // general: جستجو با کلمات کلیدی
    rewrites.push(keywords.join(' '));
    if (keywords.length > 1) {
      rewrites.push(keywords[0]);
    }
  }

  return [...new Set(rewrites)].slice(0, 5);
}

export function boostChunksByType(
  chunks: Chunk[],
  analysis: QuestionAnalysis
): Chunk[] {
  if (chunks.length === 0) return chunks;

  const boosted = chunks.map((chunk, idx) => {
    let boost = 0;
    const text = chunk.text;

    if (analysis.type === 'definition') {
      if (/(المراد|المراد منه|هو|هي|عبارت|عبارة عن|تعریف|معناه|معنای|المنظور)/.test(text)) {
        boost += 0.35;
      }
      if (/[:：]\s*\S/.test(text) || /«.*»/.test(text)) {
        boost += 0.1;
      }
    } else if (analysis.type === 'evidence') {
      if (/(آیه|سوره|النساء|المائده|البقره|روایت|صحیحه|خبر|اجماع|قال|علیه السلام|صلی الله|ع\.)/.test(text)) {
        boost += 0.35;
      }
      if (/\[.+\]|«.*»/.test(text)) {
        boost += 0.1;
      }
    } else if (analysis.type === 'conditions') {
      if (/(شرط|شروط|الشرط|الشرائط|الزام|یعتبر|معتبر|لا یجوز|یشترط)/.test(text)) {
        boost += 0.35;
      }
      if (/۱\.|۲\.|۱-|۲-|اولاً|ثانیاً|أولاً|ثانیاً/.test(text)) {
        boost += 0.15;
      }
    } else if (analysis.type === 'author' && analysis.entities.length > 0) {
      const matchesAuthor = analysis.entities.some((e) =>
        chunk.fileLabel.includes(e) || chunk.text.includes(e)
      );
      if (matchesAuthor) boost += 0.5;
    } else if (analysis.type === 'comparison' && analysis.entities.length >= 2) {
      const hasFirst = analysis.entities.some((e) => text.includes(e));
      if (hasFirst) boost += 0.25;
      // اگر هر دو entity در chunk باشند → boost بیشتر
      const hasAll = analysis.entities.every((e) => text.includes(e));
      if (hasAll) boost += 0.35;
    }

    return { chunk, boost, originalIdx: idx };
  });

  // حفظ ترتیب اصلی در صورت boost برابر
  boosted.sort((a, b) => {
    if (Math.abs(b.boost - a.boost) < 0.05) {
      return a.originalIdx - b.originalIdx;
    }
    return b.boost - a.boost;
  });

  return boosted.map((b) => b.chunk);
}