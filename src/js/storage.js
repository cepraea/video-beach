const DB_NAME = 'cepraea_parte1_db';
const DB_VERSION = 1;

export class LocalArchive {
  constructor() {
    this.db = null;
  }

  async init() {
    return new Promise((resolve) => {
      try {
        if (typeof window === 'undefined' || !window.indexedDB) {
          resolve(false);
          return;
        }
        const req = window.indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (evt) => {
          const db = evt.target.result;
          if (!db.objectStoreNames.contains('fontes')) {
            db.createObjectStore('fontes', { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains('intervalos')) {
            db.createObjectStore('intervalos', { keyPath: 'id' });
          }
        };
        req.onsuccess = (evt) => {
          this.db = evt.target.result;
          resolve(true);
        };
        req.onerror = () => resolve(false);
      } catch (e) {
        resolve(false);
      }
    });
  }

  async loadAll() {
    if (!this.db) return this.loadFallback();
    return new Promise((resolve) => {
      try {
        const tx = this.db.transaction(['fontes', 'intervalos'], 'readonly');
        const reqF = tx.objectStore('fontes').getAll();
        const reqI = tx.objectStore('intervalos').getAll();
        tx.oncomplete = () => {
          resolve({
            fontes: reqF.result || [],
            intervalos: reqI.result || []
          });
        };
        tx.onerror = () => resolve(this.loadFallback());
      } catch (e) {
        resolve(this.loadFallback());
      }
    });
  }

  async put(storeName, record) {
    const clean = { ...record };
    delete clean.blobUrl;
    if (!this.db) return clean;
    return new Promise((resolve) => {
      try {
        const tx = this.db.transaction([storeName], 'readwrite');
        tx.objectStore(storeName).put(clean);
        tx.oncomplete = () => resolve(clean);
        tx.onerror = () => resolve(clean);
      } catch (e) {
        resolve(clean);
      }
    });
  }

  async remove(storeName, id) {
    if (!this.db) return;
    return new Promise((resolve) => {
      try {
        const tx = this.db.transaction([storeName], 'readwrite');
        tx.objectStore(storeName).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch (e) {
        resolve();
      }
    });
  }

  async clearAll() {
    this.saveFallback({ fontes: [], intervalos: [] });
    if (!this.db) return;
    return new Promise((resolve) => {
      try {
        const tx = this.db.transaction(['fontes', 'intervalos'], 'readwrite');
        tx.objectStore('fontes').clear();
        tx.objectStore('intervalos').clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch (e) {
        resolve();
      }
    });
  }

  saveFallback(snapshot) {
    try {
      const clean = {
        fontes: (snapshot.fontes || []).map((f) => ({ ...f, blobUrl: undefined })),
        intervalos: snapshot.intervalos || []
      };
      localStorage.setItem(`${DB_NAME}_backup`, JSON.stringify(clean));
    } catch (e) {}
  }

  loadFallback() {
    try {
      const raw = localStorage.getItem(`${DB_NAME}_backup`);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          fontes: parsed.fontes || [],
          intervalos: parsed.intervalos || []
        };
      }
    } catch (e) {}
    return { fontes: [], intervalos: [] };
  }
}
