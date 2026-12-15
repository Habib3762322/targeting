export type CitationFormat = 'hawza' | 'apa' | 'chicago';

export type CitationData = {
  label: string;
  number: string;
  path: string;
  fileName: string;
  year?: string;
  page?: number;
  authorFa?: string;
  authorLat?: string;
  book?: string;
};

const AUTHOR_MAP: Record<string, { fa: string; lat: string; book: string }> = {
  'habibi-tabar': { fa: 'حبیبی‌تبار، محمدحسین', lat: 'Habibi-Tabar, M.', book: 'درس خارج فقه القضاء' },
  'alidoust': { fa: 'علیدوست، ابوالقاسم', lat: 'Alidoust, A.', book: 'درس خارج فقه القضاء' },
  'shahidi': { fa: 'شهیدی، مرتضی', lat: 'Shahidi, M.', book: 'درس خارج فقه القضاء' },
  'akhund': { fa: 'آخوند خراسانی، محمدکاظم', lat: 'Akhund Khorasani, M.', book: 'کفایة الاصول' },
  'ansari': { fa: 'انصاری، مرتضی', lat: 'Ansari, M.', book: 'المکاسب' },
  'khoei': { fa: 'خویی، ابوالقاسم', lat: 'Khoei, A.', book: 'مصباح الفقاهة' },
  'khomeini': { fa: 'خمینی، روح‌الله', lat: 'Khomeini, R.', book: 'تحریر الوسیلة' },
  'borujerdi': { fa: 'بروجردی، حسین', lat: 'Borujerdi, H.', book: 'تقریبات' },
  'javadi': { fa: 'جوادی آملی، عبدالله', lat: 'Javadi Amoli, A.', book: 'تفسیر تسنیم' },
  'montazeri': { fa: 'منتظری، حسینعلی', lat: 'Montazeri, H.', book: 'دراسات فی ولایة الفقیه' },
  'thesis': { fa: 'حبیبی‌تبار، محمدحسین', lat: 'Habibi-Tabar, M.', book: 'رساله دکتری' },
  'qisas': { fa: 'حبیبی‌تبار، محمدحسین', lat: 'Habibi-Tabar, M.', book: 'مقاله قصاص' },
  'diyat': { fa: 'حبیبی‌تبار، محمدحسین', lat: 'Habibi-Tabar, M.', book: 'مقاله دیات' },
};

export function deriveAuthor(path: string): { fa: string; lat: string; book: string } {
  const last = path.split('/').pop() || '';
  return AUTHOR_MAP[last] || { fa: 'ناشناخته', lat: 'Unknown', book: last };
}

export function formatCitation(format: CitationFormat, data: CitationData): string {
  const author =
    data.authorFa && data.authorLat
      ? { fa: data.authorFa, lat: data.authorLat, book: data.book || data.label }
      : deriveAuthor(data.path);
  const page = data.page ? `${data.page}` : '—';
  const year = data.year || new Date().getFullYear().toString();
  const bookTitle = data.book || author.book || data.label;

  switch (format) {
    case 'apa':
      return `${author.lat} (${year}). ${bookTitle} (p. ${page}).`;
    case 'chicago':
      return `${author.lat} ${bookTitle}. ${year}, p. ${page}.`;
    case 'hawza':
    default:
      return `${author.fa}. ${data.label}${data.number ? ` (کد: ${data.number})` : ''}، ص ${page}.`;
  }
}

export function getPreferredFormat(): CitationFormat {
  if (typeof window === 'undefined') return 'hawza';
  try {
    return (localStorage.getItem('citation_format') as CitationFormat) || 'hawza';
  } catch {
    return 'hawza';
  }
}

export function setPreferredFormat(format: CitationFormat): void {
  try {
    localStorage.setItem('citation_format', format);
  } catch {}
}