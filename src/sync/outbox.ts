import type { SyncOp } from './types';

const DB_NAME = 'anantha-sync';
const STORE_NAME = 'outbox';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'opId' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Could not open sync outbox'));
  });
}

export async function loadOutbox(): Promise<SyncOp[]> {
  try {
    const db = await openDatabase();
    const result = await new Promise<SyncOp[]>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const request = transaction.objectStore(STORE_NAME).getAll();
      request.onsuccess = () => resolve((request.result as SyncOp[]) ?? []);
      request.onerror = () => reject(request.error);
    });
    db.close();
    return result.sort((a, b) => (a.opId < b.opId ? -1 : 1));
  } catch {
    return [];
  }
}

export async function putOutboxOp(op: SyncOp): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      transaction.objectStore(STORE_NAME).put(op);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    db.close();
  } catch {
    // Outbox persistence is best-effort; the op is still retried this session.
  }
}

export async function removeOutboxOps(opIds: string[]): Promise<void> {
  if (opIds.length === 0) return;
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      for (const opId of opIds) store.delete(opId);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    db.close();
  } catch {
    // ignore
  }
}
