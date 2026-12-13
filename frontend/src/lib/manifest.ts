export type ManifestFile = {
  number: string;
  fileName: string;
  label: string;
  type: string;
  language: string;
  sizeBytes: number;
  addedAt: string;
  url: string;
  folderPath: string;
};

export type ManifestFolder = {
  folder: string;
  label: string;
  files: ManifestFile[];
};

export type Manifest = Record<string, ManifestFolder>;

let cached: Manifest | null = null;

export async function loadManifest(): Promise<Manifest> {
  if (cached) return cached;
  try {
    const res = await fetch('/manifest.json', { cache: 'no-store' });
    if (!res.ok) return {};
    cached = await res.json();
    return cached!;
  } catch {
    return {};
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}