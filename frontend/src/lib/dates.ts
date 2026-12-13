export type DateSet = {
  shamsi: string;
  qamari: string;
  miladi: string;
};

export function getTodayDates(): DateSet {
  const now = new Date();

  let shamsi = '—';
  let qamari = '—';
  let miladi = '—';

  try {
    shamsi = new Intl.DateTimeFormat('fa-IR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(now);
  } catch {}

  try {
    qamari = new Intl.DateTimeFormat('fa-IR-u-ca-islamic', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(now);
  } catch {}

  try {
    miladi = new Intl.DateTimeFormat('fa-IR-u-ca-gregory', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(now);
  } catch {}

  return { shamsi, qamari, miladi };
}