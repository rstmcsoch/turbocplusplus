// Turbo C++ 3.0 installation handling.
//
// Turbo C++ is a copyrighted Borland product: this website never bundles
// or redistributes its binaries. The user imports their own legally
// obtained installation files once; they are validated (must contain
// TC.EXE), stored in this browser's IndexedDB, and mounted
// into the DOSBox virtual filesystem on every boot.

import JSZip from 'jszip';
import { listTcFiles, replaceTcInstallation, getMeta, listFiles } from './db.js';

const EXE_NAMES = ['TC.EXE'];
const MAX_TOTAL_BYTES = 64 * 1024 * 1024; // sanity cap for browser storage
const MAX_ENTRIES = 5000;

export function isSafeDosPath(p) {
  const norm = p.replace(/\\/g, '/');
  if (!norm || norm.startsWith('/') || /^[A-Za-z]:/.test(norm)) return false;
  const parts = norm.split('/');
  return parts.every((seg) => /^[A-Za-z0-9_$#@!%()~.-]+$/.test(seg) && seg !== '.' && seg !== '..');
}

export function validateTcEntries(entries) {
  // entries: [{ path, data: ArrayBuffer }]
  let total = 0;
  const paths = new Set();
  for (const e of entries) {
    if (!isSafeDosPath(e.path)) return { ok: false, reason: `Unsafe path in archive: ${e.path}` };
    const path = e.path.replace(/\\/g, '/').toUpperCase();
    if (paths.has(path)) return { ok: false, reason: `Duplicate DOS path: ${e.path}` };
    if (path === 'WORK' || path.startsWith('WORK/')) return { ok: false, reason: 'The WORK directory is reserved for your source files.' };
    paths.add(path);
    total += e.data.byteLength;
  }
  if (total > MAX_TOTAL_BYTES) return { ok: false, reason: 'Installation is too large for browser storage.' };
  if (entries.length > MAX_ENTRIES) return { ok: false, reason: 'Too many files in the archive.' };

  const upper = entries.map((e) => e.path.toUpperCase());
  let exe = null;
  for (const name of EXE_NAMES) {
    const hit = upper.findIndex((p) => p === name || p.endsWith(`/${name}`));
    if (hit >= 0) {
      exe = entries[hit].path;
      break;
    }
  }
  if (!exe) {
    return {
      ok: false,
      reason: 'No TC.EXE found. Please choose a Turbo C++ 3.0 installation archive or its files.',
    };
  }
  const dir = exe.includes('/') ? exe.slice(0, exe.lastIndexOf('/')) : '';
  return { ok: true, exe, dir, count: entries.length, bytes: total };
}

// Strip archive wrappers (such as a GitHub checkout's prebuilts/turbocpp)
// and put the installed tree under C:\\TC, rather than asking DOS to cd
// through long host directory names. Do not merge multiple installations.
export function normalizeInstallation(entries) {
  const candidates = entries.filter(e => /(?:^|\/)BIN\/TC\.EXE$/i.test(e.path));
  if (candidates.length > 1) throw new Error('More than one BIN/TC.EXE was found. Choose a ZIP containing one installation.');
  if (!candidates.length) return entries;
  const exe = candidates[0].path;
  const prefix = exe.slice(0, -'BIN/TC.EXE'.length);
  return entries
    .filter(e => e.path.toUpperCase().startsWith(prefix.toUpperCase()))
    .map(e => ({ ...e, path: `TC/${e.path.slice(prefix.length)}` }));
}

// Read File[] (or a single ZIP File) into validated entries.
export async function readInstallFiles(fileList, onProgress) {
  const files = [...fileList];
  if (!files.length) throw new Error('No files selected.');
  const entries = [];
  let total = 0;

  for (const file of files) {
    if (/\.zip$/i.test(file.name)) {
      const zip = await JSZip.loadAsync(await file.arrayBuffer());
      const names = Object.keys(zip.files).filter((n) => !zip.files[n].dir);
      if (entries.length + names.length > MAX_ENTRIES) throw new Error('Too many files in the archive.');
      let i = 0;
      for (const name of names) {
        const original = zip.files[name].unsafeOriginalName || name;
        if (!isSafeDosPath(original)) throw new Error(`Unsafe path in archive: ${original}`);
        const data = await zip.files[name].async('arraybuffer');
        entries.push({ path: name.replace(/\\/g, '/'), data });
        total += data.byteLength;
        i += 1;
        if (onProgress) onProgress(i, names.length);
        if (total > MAX_TOTAL_BYTES) throw new Error('Installation is too large for browser storage.');
      }
    } else {
      const data = await file.arrayBuffer();
      entries.push({ path: file.webkitRelativePath || file.name, data });
      total += data.byteLength;
      if (onProgress) onProgress(entries.length, files.length);
    }
  }
  return entries;
}

export async function installTurboCpp(fileList, onProgress) {
  const rawEntries = await readInstallFiles(fileList, onProgress);
  // Validate before trimming wrapper directories, too: nothing outside the
  // chosen tree may smuggle a traversal path into an installation archive.
  for (const e of rawEntries) {
    if (!isSafeDosPath(e.path)) throw new Error(`Unsafe path in archive: ${e.path}`);
  }
  const entries = normalizeInstallation(rawEntries);
  const check = validateTcEntries(entries);
  if (!check.ok) throw new Error(check.reason);
  const info = {
    installedAt: Date.now(),
    exe: check.exe,
    dir: check.dir,
    count: check.count,
    bytes: check.bytes,
  };
  await replaceTcInstallation(entries.map((e) => ({ path: e.path, data: e.data, size: e.data.byteLength })), info);
  return info;
}

export async function getInstallInfo() {
  try {
    return (await getMeta('tcInstalled')) || null;
  } catch {
    return null;
  }
}

export async function removeInstall() {
  await replaceTcInstallation([], null);
}

// Convert a web file name to a DOS 8.3 name (uppercase, truncated).
export function toDos83(name) {
  const clean = String(name || 'UNTITLED.CPP').replace(/[\\/:*?"<>|]/g, '_');
  const dot = clean.lastIndexOf('.');
  let base = dot > 0 ? clean.slice(0, dot) : clean;
  let ext = dot > 0 ? clean.slice(dot + 1) : 'CPP';
  base = base.replace(/[^A-Za-z0-9_$#@!%()\-`~]/g, '_').toUpperCase().slice(0, 8) || 'UNTITLED';
  ext = ext.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 3) || 'CPP';
  return `${base}.${ext}`;
}

// Build initFs entries: Turbo C++ installation + user files in WORK\.
// Returns { initFs, dosMap } where dosMap maps DOS path -> web file id.
export async function buildInitFs() {
  const tc = await listTcFiles();
  const initFs = tc.map((e) => ({ path: e.path, contents: new Uint8Array(e.data) }));
  const files = await listFiles();
  const dosMap = [];
  const used = new Set();
  for (const f of files) {
    let dosName = toDos83(f.name);
    let n = 1;
    while (used.has(dosName)) {
      const dot = dosName.lastIndexOf('.');
      const suffix = String(n);
      const base = toDos83(f.name).split('.')[0].slice(0, Math.max(0, 8 - suffix.length));
      const ext = dosName.slice(dot + 1);
      dosName = `${base}${suffix}.${ext}`;
      n += 1;
    }
    used.add(dosName);
    const dosPath = `WORK/${dosName}`;
    initFs.push({ path: dosPath, contents: new TextEncoder().encode(f.content || '') });
    dosMap.push({ dosPath, fileId: f.id });
  }
  return { initFs, dosMap };
}

export function buildDosboxConf(info, pendingDosPath) {
  const dir = info && info.dir ? info.dir.replace(/\//g, '\\') : '';
  const exe = info && info.exe ? info.exe.split('/').pop() : 'TC.EXE';
  const lines = [
    '[sdl]',
    'fullscreen=false',
    'output=surface',
    '[dosbox]',
    'machine=svga_s3',
    'memsize=16',
    '[cpu]',
    'core=auto',
    'cycles=auto',
    '[autoexec]',
    'mount c .',
    'c:',
  ];
  if (dir) lines.push(`cd \\${dir}`);
  // Open the pending file directly in the IDE when there is one.
  if (pendingDosPath) lines.push(`${exe} \\${pendingDosPath.replace(/\//g, '\\')}`);
  else lines.push(exe);
  return lines.join('\n') + '\n';
}
