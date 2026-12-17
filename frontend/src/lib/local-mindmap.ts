import { tokenize } from './stopwords';
import type { MindMapData, MindMapNode, MindMapEdge, MindMapNodeType } from './mindmap';

type TermStats = {
  term: string;
  count: number;
  type: MindMapNodeType;
  contexts: string[];
};

// الگوهای تعیین نوع از روی متن مجاور
const TYPE_PATTERNS: Array<{ type: MindMapNodeType; regex: RegExp }> = [
  { type: 'definition', regex: /(تعریف|معنای|عبارت است|المراد|معناه|هو\s)/ },
  { type: 'evidence', regex: /(آیه|سوره|روایت|صحیحه|اجماع|قال|علیه السلام|صلی)/ },
  { type: 'reference', regex: /(نظر|قول|مذهب|دیدگاه|شیخ|آخوند|خویی|خمینی|حبیبی|علیدوست|شهیدی)/ },
  { type: 'example', regex: /(مثال|نمونه|مانند|مثل|برای مثال)/ },
];

function detectType(context: string): MindMapNodeType {
  for (const { type, regex } of TYPE_PATTERNS) {
    if (regex.test(context)) return type;
  }
  return 'concept';
}

export function extractLocalMindMap(
  plainText: string,
  maxNodes = 25,
  maxEdges = 40
): MindMapData {
  // 1) tokenize
  const tokens = tokenize(plainText);

  if (tokens.length < 20) {
    throw new Error('متن کافی برای استخراج مفاهیم وجود ندارد');
  }

  // 2) word frequency
  const wordFreq = new Map<string, number>();
  for (const t of tokens) {
    wordFreq.set(t, (wordFreq.get(t) || 0) + 1);
  }

  // 3) bigram frequency (2-word phrases — better for Persian concepts)
  const bigramFreq = new Map<string, number>();
  for (let i = 0; i < tokens.length - 1; i++) {
    const bg = `${tokens[i]} ${tokens[i + 1]}`;
    bigramFreq.set(bg, (bigramFreq.get(bg) || 0) + 1);
  }

  // 4) pick top terms (mix of unigrams and bigrams)
  const topUnigrams = Array.from(wordFreq.entries())
    .filter(([w, c]) => c >= 3 && w.length >= 4)
    .sort((a, b) => b[1] - a[1])
    .slice(0, Math.floor(maxNodes * 0.6));

  const topBigrams = Array.from(bigramFreq.entries())
    .filter(([b, c]) => c >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, Math.floor(maxNodes * 0.4));

  // 5) merge (avoid duplicate concepts where unigram contains bigram)
  const terms = new Map<string, TermStats>();
  for (const [w, c] of topUnigrams) {
    terms.set(w, { term: w, count: c, type: 'concept', contexts: [] });
  }
  for (const [b, c] of topBigrams) {
    // skip if either word is already a top unigram
    const [w1, w2] = b.split(' ');
    if (terms.has(w1) && terms.has(w2)) continue;
    terms.set(b, { term: b, count: c, type: 'concept', contexts: [] });
  }

  // 6) extract context and detect type
  const termList = Array.from(terms.values());
  for (const ts of termList) {
    const regex = new RegExp(ts.term, 'g');
    const matches = Array.from(plainText.matchAll(regex)).slice(0, 3);
    for (const m of matches) {
      if (m.index === undefined) continue;
      const ctx = plainText.slice(
        Math.max(0, m.index - 100),
        Math.min(plainText.length, m.index + ts.term.length + 100)
      );
      ts.contexts.push(ctx);
    }
    if (ts.contexts.length > 0) {
      const combined = ts.contexts.join(' ');
      ts.type = detectType(combined);
    }
  }

  // 7) build nodes
  const nodes: MindMapNode[] = termList.map((t, i) => ({
    id: `ln${i + 1}`,
    label: t.term,
    type: t.type,
  }));

  // 8) co-occurrence edges (within sliding window of 8 tokens)
  const edgeMap = new Map<string, number>();
  const termSet = new Set(termList.map((t) => t.term));

  for (let i = 0; i < tokens.length; i++) {
    const window = tokens.slice(i, i + 8);
    const windowTerms = new Set(
      window.filter((w) => termSet.has(w))
    );

    // bigrams in window
    for (const [bg] of topBigrams) {
      if (window.join(' ').includes(bg)) {
        windowTerms.add(bg);
      }
    }

    const arr = Array.from(windowTerms);
    for (let a = 0; a < arr.length; a++) {
      for (let b = a + 1; b < arr.length; b++) {
        const key = [arr[a], arr[b]].sort().join('|||');
        edgeMap.set(key, (edgeMap.get(key) || 0) + 1);
      }
    }
  }

  // 9) keep top edges
  const sortedEdges = Array.from(edgeMap.entries())
    .filter(([, c]) => c >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxEdges);

  const termToId = new Map<string, string>();
  nodes.forEach((n) => termToId.set(n.label, n.id));

  const edges: MindMapEdge[] = [];
  for (const [key, count] of sortedEdges) {
    const [t1, t2] = key.split('|||');
    const id1 = termToId.get(t1);
    const id2 = termToId.get(t2);
    if (!id1 || !id2) continue;
    edges.push({
      source: id1,
      target: id2,
      label: count >= 5 ? `${count}×` : '',
    });
  }

  return {
    nodes,
    edges,
    stats: {
      totalChars: plainText.length,
      totalChunks: 1,
      processedChunks: 1,
      wasSampled: false,
      durationMs: 0,
    },
  };
}