// کش معنایی — ذخیره پرسش‌ها و پاسخ‌ها در IndexedDB
const DB_NAME = 'targeting-rag-cache';
const DB_VERSION = 1;
const STORE = 'queries';
const DEFAULT_TTL = 24 * 60 * 60 * 1000; // ۲۴ ساعت

export type CacheEntry = {
  id: string;
  query: string;
  mode: string;
  answer: string;
  sources: any[];
  analysis: any;
  retrievalLoop: number;
  chunksAnalyzed: number;
  durationMs: number;
  createdAt: number;
  hits: number;
  expiresAt: number;
};

export function normalizeQuery(query: string): string {
  return query
    .trim()
    .toLowerCase()
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/\u200c/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/[،.؛;:!?()\[\]{}"'«»\-\u2010-\u2015]/g, '');
}

export function hashString(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(36);
}

export function makeCacheKey(query: string, mode: string): string {
  const normalized = normalizeQuery(query);
  return hashString(`${normalized}::${mode}`);
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined') return reject(new Error('no window'));
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: 'id' });
        store.createIndex('expiresAt', 'expiresAt', { unique: false });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };
  });
}

export async function getCached(query: string, mode: string): Promise<CacheEntry | null> {
  try {
    const db = await openDB();
    const key = makeCacheKey(query, mode);
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      const store = tx.objectStore(STORE);
      const req = store.get(key);
      req.onsuccess = () => {
        const entry = req.result as CacheEntry | undefined;
        if (!entry) { resolve(null); return; }
        if (entry.expiresAt < Date.now()) {
          store.delete(key);
          resolve(null);
          return;
        }
        entry.hits++;
        store.put(entry);
        resolve(entry);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function setCached(
  query: string,
  mode: string,
  answer: string,
  sources: any[],
  analysis: any,
  retrievalLoop: number,
  chunksAnalyzed: number,
  durationMs: number,
  ttlMs: number = DEFAULT_TTL
): Promise<void> {
  try {
    const db = await openDB();
    const key = makeCacheKey(query, mode);
    const entry: CacheEntry = {
      id: key,
      query: query.trim(),
      mode,
      answer,
      sources,
      analysis,
      retrievalLoop,
      chunksAnalyzed,
      durationMs,
      createdAt: Date.now(),
      hits: 0,
      expiresAt: Date.now() + ttlMs,
    };
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      const req = tx.objectStore(STORE).put(entry);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // silent fail
  }
}

export async function clearCache(): Promise<void> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      const req = tx.objectStore(STORE).clear();
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {}
}

export async function getCacheStats(): Promise<{
  total: number;
  totalHits: number;
  sizeBytes: number;
  hitRate: number;
}> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).getAll();
      req.onsuccess = () => {
        const entries = (req.result || []) as CacheEntry[];
        const total = entries.length;
        const totalHits = entries.reduce((s, e) => s + (e.hits || 0), 0);
        const sizeBytes = new Blob([JSON.stringify(entries)]).size;
        const hitRate = total > 0 ? totalHits / (total + totalHits) : 0;
        resolve({ total, totalHits, sizeBytes, hitRate });
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return { total: 0, totalHits: 0, sizeBytes: 0, hitRate: 0 };
  }
}

export async function cleanupExpired(): Promise<number> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      const store = tx.objectStore(STORE);
      const idx = store.index('expiresAt');
      const now = Date.now();
      const req = idx.openCursor(IDBKeyRange.upperBound(now));
      let count = 0;
      req.onsuccess = () => {
        const cursor = req.result;
        if (cursor) {
          store.delete(cursor.primaryKey);
          count++;
          cursor.continue();
        } else {
          resolve(count);
        }
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return 0;
  }
}