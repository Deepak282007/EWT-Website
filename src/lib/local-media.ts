import { broadcastLocalUpdate } from '@/lib/local-sync';

const DB_NAME = 'ewt_local_media';
const STORE_NAME = 'files';
const URL_PREFIX = 'ewt-media://';
const urlMap = new Map<string, string>();
let hydration: Promise<void> | null = null;

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB unavailable'));
  });
}

export function isLocalMediaUrl(value: string | null | undefined): boolean {
  return typeof value === 'string' && value.startsWith(URL_PREFIX);
}

export function resolveLocalMediaUrl(value: string | null | undefined): string {
  if (!value) return '';
  if (value.startsWith(URL_PREFIX)) return urlMap.get(value.slice(URL_PREFIX.length)) ?? '';
  return value;
}

export async function hydrateLocalMedia(): Promise<void> {
  if (hydration) return hydration;
  hydration = (async () => {
    if (typeof indexedDB === 'undefined') return;
    try {
      const db = await openDatabase();
      const records = await new Promise<Array<{ id: string; blob: Blob }>>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).getAll();
        req.onsuccess = () => resolve(req.result as Array<{ id: string; blob: Blob }>);
        req.onerror = () => reject(req.error);
      });
      db.close();
      for (const record of records) {
        if (record?.id && record.blob && !urlMap.has(record.id)) {
          urlMap.set(record.id, URL.createObjectURL(record.blob));
        }
      }
    } catch {
      // browser storage unavailable; static assets still work
    }
  })();
  return hydration;
}

async function compressImageToDataUrl(file: File): Promise<string> {
  if (typeof createImageBitmap !== 'function') {
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error ?? new Error('Could not read image'));
      reader.readAsDataURL(file);
    });
  }
  const bitmap = await createImageBitmap(file);
  const attempts: Array<[number, number]> = [
    [1400, 0.82],
    [1000, 0.72],
    [720, 0.6],
  ];
  let result = '';
  for (const [maxDim, quality] of attempts) {
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) break;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    result = canvas.toDataURL('image/webp', quality);
    if (result.length <= 1_200_000) break;
  }
  bitmap.close();
  return result;
}

export async function saveLocalMedia(
  file: File,
  folder: 'images' | 'videos' | 'pdfs' = 'images',
): Promise<string> {
  if (folder === 'images') {
    return compressImageToDataUrl(file);
  }
  if (file.size > 25 * 1024 * 1024) {
    throw new Error('File is too large for browser storage (maximum 25 MB).');
  }
  await hydrateLocalMedia();
  const id = `${folder}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const fallbackType = folder === 'pdfs' ? 'application/pdf' : 'video/mp4';
  const blob = new Blob([file], { type: file.type || fallbackType });
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put({ id, blob, name: file.name, createdAt: Date.now() });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Could not save file locally'));
  });
  db.close();
  urlMap.set(id, URL.createObjectURL(blob));
  broadcastLocalUpdate('media-updated');
  return `${URL_PREFIX}${id}`;
}
