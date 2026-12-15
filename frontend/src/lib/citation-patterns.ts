import type { Citation } from './citations-db';
import type { Manifest } from './manifest';

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

function toLatinDigits(s: string): string {
  let out = s;
  for (let i = 0; i < 10; i++) {
    out = out.replace(new RegExp(PERSIAN_DIGITS[i], 'g'), String(i));
    out = out.replace(new RegExp(ARABIC_DIGITS[i], 'g'), String(i));
  }
  return out;
}

export type PatternMatch = {
  match: string;
  number: string;
  start: number;
  end: number;
  bracketStyle: string;
};

const NUM_CLASS = '[0-9۰-۹]';
const NUM_PATTERN = `${NUM_CLASS}+(?:-${NUM_CLASS}+)+`;

export function findCitationPatterns(
  text: string,
  validNumbers: Set<string>
): PatternMatch[] {
  const matches: PatternMatch[] = [];

  const bracketRegexes: Array<{ re: RegExp; style: string }> = [
    { re: new RegExp(`\\[(${NUM_PATTERN})\\]`, 'g'), style: '[]' },
    { re: new RegExp(`\\{(${NUM_PATTERN})\\}`, 'g'), style: '{}' },
    { re: new RegExp(`\\((${NUM_PATTERN})\\)`, 'g'), style: '()' },
    { re: new RegExp(`«(${NUM_PATTERN})»`, 'g'), style: '«»' },
  ];

  for (const { re, style } of bracketRegexes) {
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      const number = toLatinDigits(m[1]);
      if (validNumbers.has(number)) {
        matches.push({
          match: m[0],
          number,
          start: m.index,
          end: m.index + m[0].length,
          bracketStyle: style,
        });
      }
    }
  }

  // bare numbers (not inside brackets)
  const bareRe = new RegExp(
    `(?<![0-9۰-۹\\[\\{\\(])(${NUM_PATTERN})(?![0-9۰-۹\\]\\}\\)])`,
    'g'
  );
  let m: RegExpExecArray | null;
  while ((m = bareRe.exec(text)) !== null) {
    if (matches.some((mm) => m!.index >= mm.start && m!.index < mm.end)) continue;
    const number = toLatinDigits(m[1]);
    if (validNumbers.has(number)) {
      matches.push({
        match: m[0],
        number,
        start: m.index,
        end: m.index + m[0].length,
        bracketStyle: '',
      });
    }
  }

  matches.sort((a, b) => a.start - b.start);
  return matches;
}

// ===== DOM-based injection =====

type Range = { start: number; end: number; type: 'citation' | 'trace'; data: any };

const SKIP_TAGS = new Set(['CODE', 'PRE', 'SCRIPT', 'STYLE']);

function shouldSkipNode(el: Element): boolean {
  if (SKIP_TAGS.has(el.tagName)) return true;
  if (el.classList && el.classList.contains('citation-chip')) return true;
  return false;
}

export function processHtml(
  html: string,
  manifest: Manifest,
  manualCitations: Citation[],
  traceQuery: string,
  locale: string
): { html: string; citationCount: number; traceCount: number } {
  if (typeof DOMParser === 'undefined') {
    return { html, citationCount: 0, traceCount: 0 };
  }

  // Build valid numbers map from manifest
  const validNumbers = new Set<string>();
  const numberToFile = new Map<string, { path: string; file: any; folderLabel: string }>();
  for (const [path, folder] of Object.entries(manifest)) {
    for (const file of folder.files) {
      validNumbers.add(file.number);
      numberToFile.set(file.number, { path, file, folderLabel: folder.label });
    }
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  const textNodes: Text[] = [];
  let node: Node | null;
  while ((node = walker.nextNode())) {
    textNodes.push(node as Text);
  }

  let citationCount = 0;
  let traceCount = 0;

  for (const tn of textNodes) {
    if (!tn.parentNode) continue;

    // Skip if inside excluded tags
    let p: Node | null = tn.parentNode;
    let skip = false;
    while (p) {
      if (p.nodeType === 1 && shouldSkipNode(p as Element)) {
        skip = true;
        break;
      }
      p = p.parentNode;
    }
    if (skip) continue;

    const text = tn.textContent || '';
    if (!text.trim()) continue;

    const ranges: Range[] = [];

    // 1) Auto citations
    const patterns = findCitationPatterns(text, validNumbers);
    for (const pat of patterns) {
      const target = numberToFile.get(pat.number);
      if (!target) continue;
      ranges.push({
        start: pat.start,
        end: pat.end,
        type: 'citation',
        data: {
          kind: 'auto',
          id: `auto-${pat.number}`,
          number: pat.number,
          label: target.file.label,
          folderLabel: target.folderLabel,
          url: `/${locale}/${target.path}/?file=${encodeURIComponent(pat.number)}`,
          fileName: target.file.fileName,
        },
      });
    }

    // 2) Manual citations (first occurrence per citation)
    for (const mc of manualCitations) {
      if (!mc.sourceText || mc.sourceText.length < 2) continue;
      if (!targetExists(mc.targetFileNumber, validNumbers)) continue;
      const idx = text.indexOf(mc.sourceText);
      if (idx === -1) continue;
      const end = idx + mc.sourceText.length;
      if (ranges.some((r) => !(r.end <= idx || r.start >= end))) continue;
      ranges.push({
        start: idx,
        end,
        type: 'citation',
        data: {
          kind: 'manual',
          id: mc.id,
          number: mc.targetFileNumber,
          label: mc.targetLabel,
          folderLabel: mc.targetFilePath,
          url: `/${locale}/${mc.targetFilePath}/?file=${encodeURIComponent(mc.targetFileNumber)}`,
          fileName: mc.targetFileName,
        },
      });
    }

    // 3) Trace matches (skip overlap with citations)
    if (traceQuery.trim()) {
      const escaped = traceQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const traceRe = new RegExp(escaped, 'gi');
      let tm: RegExpExecArray | null;
      while ((tm = traceRe.exec(text)) !== null) {
        const start = tm.index;
        const end = start + tm[0].length;
        if (ranges.some((r) => !(r.end <= start || r.start >= end))) continue;
        ranges.push({ start, end, type: 'trace', data: { text: tm[0] } });
      }
    }

    if (ranges.length === 0) continue;
    ranges.sort((a, b) => a.start - b.start);

    // Build fragment
    const frag = doc.createDocumentFragment();
    let lastIdx = 0;

    for (const r of ranges) {
      if (r.start < lastIdx) continue;
      if (r.start > lastIdx) {
        frag.appendChild(doc.createTextNode(text.slice(lastIdx, r.start)));
      }

      if (r.type === 'citation') {
        const chip = createCitationChip(doc, r.data, text.slice(r.start, r.end));
        frag.appendChild(chip);
        citationCount++;
      } else {
        const mark = doc.createElement('mark');
        mark.className = 'trace-match bg-yellow-300 dark:bg-yellow-600 px-0.5 rounded';
        mark.textContent = r.data.text;
        frag.appendChild(mark);
        traceCount++;
      }

      lastIdx = r.end;
    }

    if (lastIdx < text.length) {
      frag.appendChild(doc.createTextNode(text.slice(lastIdx)));
    }

    tn.parentNode.replaceChild(frag, tn);
  }

  return { html: doc.body.innerHTML, citationCount, traceCount };
}

function targetExists(number: string, validNumbers: Set<string>): boolean {
  return validNumbers.has(number);
}

function createCitationChip(
  doc: Document,
  data: { id: string; number: string; label: string; folderLabel: string; url: string; fileName: string; kind: 'auto' | 'manual' },
  displayText: string
): HTMLSpanElement {
  const span = doc.createElement('span');
  span.className = 'citation-chip';
  span.setAttribute('data-citation-id', data.id);
  span.setAttribute('data-citation-kind', data.kind);
  span.setAttribute('data-citation-number', data.number);
  span.setAttribute('data-citation-label', data.label);
  span.setAttribute('data-citation-folder', data.folderLabel);
  span.setAttribute('data-citation-url', data.url);
  span.setAttribute('data-citation-filename', data.fileName);
  span.textContent = data.kind === 'manual' ? `📎 ${data.number}` : data.number;
  span.title = `${data.label} — برای مشاهده جزئیات، نگه دار`;
  return span;
}