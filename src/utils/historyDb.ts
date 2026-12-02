import type { SavedFoodScan } from "../types/food";

const DB_NAME = "foodsnap_db";
const DB_VERSION = 1;
const STORE_NAME = "scans";
const LOCAL_STORAGE_KEY = "foodsnap_scan_history_v1";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      reject(new Error("IndexedDB unavailable"));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: "id" });
        store.createIndex("analyzedAt", "analyzedAt", { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Failed to open IndexedDB"));
  });
}

function readLocalStorageFallback(): SavedFoodScan[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedFoodScan[]) : [];
  } catch {
    return [];
  }
}

function writeLocalStorageFallback(scans: SavedFoodScan[]): void {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(scans));
  } catch {
    // Ignore storage quota overflow in fallback
  }
}

export async function getAllScans(): Promise<SavedFoodScan[]> {
  try {
    const db = await openDatabase();
    return await new Promise<SavedFoodScan[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as SavedFoodScan[]) ?? [];
        items.sort(
          (a, b) =>
            new Date(b.analyzedAt).getTime() - new Date(a.analyzedAt).getTime(),
        );
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return readLocalStorageFallback().sort(
      (a, b) =>
        new Date(b.analyzedAt).getTime() - new Date(a.analyzedAt).getTime(),
    );
  }
}

export async function saveScan(scan: SavedFoodScan): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(scan);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    const existing = readLocalStorageFallback().filter(
      (item) => item.id !== scan.id,
    );
    writeLocalStorageFallback([scan, ...existing]);
  }
}

export async function deleteScan(id: string): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    const existing = readLocalStorageFallback().filter(
      (item) => item.id !== id,
    );
    writeLocalStorageFallback(existing);
  }
}
