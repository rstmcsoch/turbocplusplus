// IndexedDB storage for Turbo C++ Online.
// Primary store for user source files, projects, preferences and the
// user-provided Turbo C++ installation files. No server involved.

const DB_NAME = 'turbocplusplus';
const DB_VERSION = 1;

let dbPromise = null;

function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('files')) {
        const files = db.createObjectStore('files', { keyPath: 'id' });
        files.createIndex('openedAt', 'openedAt');
        files.createIndex('modifiedAt', 'modifiedAt');
      }
      if (!db.objectStoreNames.contains('projects')) {
        db.createObjectStore('projects', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('meta')) {
        db.createObjectStore('meta', { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains('tcFiles')) {
        db.createObjectStore('tcFiles', { keyPath: 'path' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function tx(storeNames, mode, fn) {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const t = db.transaction(storeNames, mode);
        const stores = storeNames.map((n) => t.objectStore(n));
        let result;
        let done;
        try {
          done = fn(stores, (v) => { result = v; });
        } catch (err) {
          t.abort();
          reject(err);
          return;
        }
        t.oncomplete = () => resolve(result);
        t.onerror = () => reject(t.error);
        t.onabort = () => reject(t.error || new Error('IndexedDB transaction aborted'));
        if (done && typeof done.then === 'function') done.then((value) => { result = value; }, reject);
      })
  );
}

function reqToPromise(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function uid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

// ---- files ----
export async function listFiles() {
  return tx(['files'], 'readonly', ([files]) => reqToPromise(files.getAll()));
}

export async function getFile(id) {
  return tx(['files'], 'readonly', ([files]) => reqToPromise(files.get(id)));
}

export async function putFile(record) {
  return tx(['files'], 'readwrite', ([files]) => {
    files.put(record);
  });
}

export async function deleteFileRecord(id) {
  return tx(['files'], 'readwrite', ([files]) => {
    files.delete(id);
  });
}

export async function touchOpened(id) {
  const rec = await getFile(id);
  if (!rec) return null;
  rec.openedAt = Date.now();
  await putFile(rec);
  return rec;
}

// ---- projects ----
export async function listProjects() {
  return tx(['projects'], 'readonly', ([p]) => reqToPromise(p.getAll()));
}

export async function putProject(record) {
  return tx(['projects'], 'readwrite', ([p]) => {
    p.put(record);
  });
}

export async function deleteProject(id) {
  return tx(['projects'], 'readwrite', ([p]) => {
    p.delete(id);
  });
}

// ---- meta ----
export async function getMeta(key) {
  const rec = await tx(['meta'], 'readonly', ([m]) => reqToPromise(m.get(key)));
  return rec ? rec.value : undefined;
}

export async function setMeta(key, value) {
  return tx(['meta'], 'readwrite', ([m]) => {
    m.put({ key, value });
  });
}

// Replace installation and its metadata in one transaction so a quota or
// write failure cannot destroy an existing installation.
export async function replaceTcInstallation(entries, info) {
  return tx(['tcFiles', 'meta'], 'readwrite', ([files, meta]) => {
    files.clear();
    for (const entry of entries) files.put(entry);
    meta.put({ key: 'tcInstalled', value: info });
  });
}

// ---- Turbo C++ installation files (user-provided) ----
export async function listTcFiles() {
  return tx(['tcFiles'], 'readonly', ([s]) => reqToPromise(s.getAll()));
}

export async function putTcFiles(entries) {
  // entries: [{ path, data: ArrayBuffer, size }]
  return tx(['tcFiles'], 'readwrite', ([s]) => {
    for (const e of entries) s.put(e);
  });
}

export async function clearTcFiles() {
  return tx(['tcFiles'], 'readwrite', ([s]) => {
    s.clear();
  });
}

// ---- storage helpers ----
export async function storageEstimate() {
  if (!navigator.storage || !navigator.storage.estimate) return null;
  try {
    return await navigator.storage.estimate();
  } catch {
    return null;
  }
}

export async function requestPersistence() {
  if (!navigator.storage || !navigator.storage.persist) return false;
  try {
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

export async function wipeAll() {
  const db = await openDb();
  db.close();
  dbPromise = null;
  return new Promise((resolve, reject) => {
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = () => resolve(true);
    req.onerror = () => reject(req.error);
  });
}
