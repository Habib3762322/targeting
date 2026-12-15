export function buildFileUrl(
  locale: string,
  path: string,
  fileName: string,
  options?: { page?: number; highlight?: string }
): string {
  const base =
    typeof window !== 'undefined' ? window.location.origin : 'https://targeting.r2sh.ir';
  const url = new URL(`${base}/${locale}/${path}/`);
  if (fileName) url.searchParams.set('file', fileName);
  if (options?.page) url.searchParams.set('page', String(options.page));
  if (options?.highlight) url.searchParams.set('highlight', options.highlight);
  return url.toString();
}

export function shareWhatsApp(text: string): void {
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
}

export function shareTelegram(url: string, text: string): void {
  const u = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
  window.open(u, '_blank', 'noopener,noreferrer');
}

/** ایتا share URL ندارد؛ متن کپی و وب‌اپ ایتا باز می‌شود */
export async function shareEitaa(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch {}
  window.open('https://web.eitaa.com/', '_blank', 'noopener,noreferrer');
}

export async function shareNative(title: string, text: string, url: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.share) {
    try {
      await navigator.share({ title, text, url });
      return true;
    } catch (e: any) {
      if (e?.name === 'AbortError') return true;
    }
  }
  return false;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function shareEmail(subject: string, body: string): void {
  window.location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export async function generateQRCode(url: string): Promise<string | null> {
  try {
    const QRCode = (await import('qrcode')).default as any;
    return await QRCode.toDataURL(url, {
      margin: 1,
      width: 240,
      color: { dark: '#0f172a', light: '#ffffff' },
    });
  } catch {
    return null;
  }
}