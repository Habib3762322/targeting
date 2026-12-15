const DB_NAME = 'targeting-rag';
const DB_VERSION = 1;
const STORE = 'conversations';

export type RagMessage = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: Array<{
    fileNumber: string;
    fileLabel: string;
    filePath: string;
    chunksUsed: number;
  }>;
  timestamp: number;
};

export type RagConversation = {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: RagMessage[];
};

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
        store.createIndex('updatedAt', 'updatedAt', { unique: false });
      }
    };
  });
}

export async function listConversations(): Promise<RagConversation[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).getAll();
    req.onsuccess = () => {
      const list = (req.result || []) as RagConversation[];
      resolve(list.sort((a, b) => b.updatedAt - a.updatedAt));
    };
    req.onerror = () => reject(req.error);
  });
}

export async function getConversation(id: string): Promise<RagConversation | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).get(id);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

export async function createConversation(title: string): Promise<RagConversation> {
  const db = await openDB();
  const now = Date.now();
  const conv: RagConversation = {
    id: `conv-${now}-${Math.random().toString(36).slice(2, 8)}`,
    title: title.slice(0, 60),
    createdAt: now,
    updatedAt: now,
    messages: [],
  };
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    const req = tx.objectStore(STORE).add(conv);
    req.onsuccess = () => resolve(conv);
    req.onerror = () => reject(req.error);
  });
}

export async function saveConversation(conv: RagConversation): Promise<void> {
  const db = await openDB();
  conv.updatedAt = Date.now();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    const req = tx.objectStore(STORE).put(conv);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function deleteConversation(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    const req = tx.objectStore(STORE).delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export function newMessage(
  role: 'user' | 'assistant',
  content: string,
  sources?: RagMessage['sources']
): RagMessage {
  return {
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    role,
    content,
    sources,
    timestamp: Date.now(),
  };
}