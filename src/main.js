// Turbo C++ Online — application controller (by DYPOL LABS).
// Single-page app with two states: home screen and Turbo C++ IDE.
// All user data stays in this browser (IndexedDB + OPFS via js-dos).

import './style.css';
import JSZip from 'jszip';
import {
  listFiles, getFile, putFile, deleteFileRecord, touchOpened,
  listProjects, putProject, getMeta, setMeta, storageEstimate,
  requestPersistence, wipeAll, uid,
} from './db.js';
import { detectOs, isTouchDevice, osGuidance, OS_PROFILES } from './device.js';
import { loadTheme, applyTheme, saveTheme } from './theme.js';
import { renderShortcuts } from './shortcuts.js';
import { createVirtualKeyboard, installKeyRouting, focusEmulator } from './keyboard.js';
import { bootEmulator, stopEmulator, injectFiles, readBackFiles } from './emulator.js';
import {
  installTurboCpp, getInstallInfo, removeInstall, buildInitFs, buildDosboxConf, toDos83,
} from './install.js';

const $ = (id) => document.getElementById(id);

const state = {
  os: 'windows',
  theme: 'dark',
  vkbPref: 'off',
  vkbVisible: false,
  props: null,
  dosMap: [],
  pendingOpenId: null,
  booting: false,
  autosaveTimer: null,
  autosaveDirty: false,
  showAllFiles: false,
  vkb: null,
};

// ---------- helpers ----------
let toastTimer = null;
function toast(msg, kind = '') {
  const el = $('toast');
  el.textContent = msg;
  el.dataset.kind = kind;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.hidden = true;
  }, 3600);
}

function confirmDialog(message) {
  return new Promise((resolve) => {
    $('confirm-msg').textContent = message;
    const dlg = $('confirm-dialog');
    const ok = $('confirm-ok');
    const cancel = $('confirm-cancel');
    const done = (v) => {
      dlg.removeEventListener('close', onClose);
      resolve(v);
    };
    const onClose = () => done(dlg.returnValue === 'ok');
    ok.onclick = () => {
      dlg.returnValue = 'ok';
      dlg.close();
    };
    cancel.onclick = () => {
      dlg.returnValue = 'cancel';
      dlg.close();
    };
    dlg.addEventListener('close', onClose);
    dlg.showModal();
  });
}

function promptDialog(title, initial) {
  return new Promise((resolve) => {
    $('file-dialog-title').textContent = title;
    const input = $('file-dialog-input');
    input.value = initial;
    const dlg = $('file-dialog');
    const ok = $('file-dialog-ok');
    const cancel = $('file-dialog-cancel');
    const done = (v) => {
      dlg.removeEventListener('close', onClose);
      resolve(v);
    };
    const onClose = () => done(dlg.returnValue === 'ok' ? input.value.trim() : null);
    ok.onclick = () => {
      dlg.returnValue = 'ok';
      dlg.close();
    };
    cancel.onclick = () => {
      dlg.returnValue = 'cancel';
      dlg.close();
    };
    dlg.addEventListener('close', onClose);
    dlg.showModal();
    setTimeout(() => input.select(), 50);
  });
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function formatBytes(n) {
  if (n == null || isNaN(n)) return 'size unknown';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(ts) {
  if (!ts) return '—';
  const d = new Date(ts);
  return d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

function setState(next) {
  document.body.dataset.state = next;
  $('app-home').hidden = next !== 'home';
  $('app-ide').hidden = next !== 'ide';
  if (next === 'ide') {
    applyVkbVisibility();
    setTimeout(focusEmulator, 300);
  }
}

// ---------- OS profile ----------
async function loadOs() {
  let os = null;
  try {
    os = await getMeta('osProfile');
  } catch {
    os = null;
  }
  if (!OS_PROFILES.includes(os)) os = detectOs();
  state.os = os;
  applyOs();
  try {
    localStorage.setItem('tc-online-os', os);
  } catch {
    /* ignore */
  }
}

function applyOs() {
  document.body.dataset.os = state.os;
  $('os-select').value = state.os;
  $('settings-os').value = state.os;
  $('hero-note').textContent = osGuidance(state.os);
}

async function saveOs(os) {
  state.os = os;
  applyOs();
  try {
    localStorage.setItem('tc-online-os', os);
  } catch {
    /* ignore */
  }
  try {
    await setMeta('osProfile', os);
  } catch {
    /* ignore */
  }
}

// ---------- storage usage ----------
async function refreshStorageUsage() {
  const est = await storageEstimate();
  let text = 'Local storage usage unknown.';
  if (est && typeof est.usage === 'number') {
    text = est.quota
      ? `Using ${formatBytes(est.usage)} of ${formatBytes(est.quota)} local storage.`
      : `Using ${formatBytes(est.usage)} of local storage.`;
  }
  $('storage-usage').textContent = text;
  $('footer-storage').textContent = text;
  const s = $('settings-storage');
  if (s) s.textContent = text;
}

// ---------- recent files ----------
async function renderRecent() {
  const files = await listFiles();
  const q = ($('recent-search').value || '').trim().toLowerCase();
  const sort = $('recent-sort').value;
  let visible = files.filter((f) => !q || f.name.toLowerCase().includes(q));
  visible.sort((a, b) => {
    if (sort === 'name') return a.name.localeCompare(b.name);
    if (sort === 'size') return (b.size || 0) - (a.size || 0);
    if (sort === 'modified') return (b.modifiedAt || 0) - (a.modifiedAt || 0);
    return (b.openedAt || 0) - (a.openedAt || 0);
  });
  if (!state.showAllFiles && !q) visible = visible.slice(0, 6);

  const list = $('recent-list');
  list.innerHTML = '';
  $('recent-empty').hidden = files.length > 0;
  $('recent-count').textContent = files.length
    ? `${files.length} file${files.length === 1 ? '' : 's'} stored locally.`
    : '';
  $('recent-all-toggle').textContent = state.showAllFiles ? 'Show fewer files' : 'Show all files';
  $('recent-all-toggle').setAttribute('aria-expanded', String(state.showAllFiles));

  for (const f of visible) {
    const li = document.createElement('li');
    li.className = 'recent-item';

    const badge = document.createElement('span');
    badge.className = 'file-badge';
    badge.textContent = (f.name.split('.').pop() || 'FILE').toUpperCase().slice(0, 4);
    li.appendChild(badge);

    const meta = document.createElement('div');
    meta.className = 'file-meta';
    const name = document.createElement('div');
    name.className = 'file-name';
    name.textContent = f.name;
    const dates = document.createElement('div');
    dates.className = 'file-dates';
    dates.textContent = `Modified ${formatDate(f.modifiedAt)} · Opened ${formatDate(f.openedAt)} · ${formatBytes(f.size)}`;
    meta.append(name, dates);
    li.appendChild(meta);

    const actions = document.createElement('div');
    actions.className = 'file-actions';
    const openBtn = document.createElement('button');
    openBtn.type = 'button';
    openBtn.className = 'mini-btn';
    openBtn.textContent = 'Open';
    openBtn.onclick = () => openFile(f.id);
    actions.appendChild(openBtn);

    const wrap = document.createElement('div');
    wrap.className = 'menu-wrap';
    const moreBtn = document.createElement('button');
    moreBtn.type = 'button';
    moreBtn.className = 'mini-btn';
    moreBtn.textContent = '⋯';
    moreBtn.setAttribute('aria-label', `More actions for ${f.name}`);
    moreBtn.setAttribute('aria-haspopup', 'menu');
    const pop = document.createElement('div');
    pop.className = 'menu-pop';
    pop.hidden = true;
    pop.setAttribute('role', 'menu');
    const mk = (label, danger, fn) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      if (danger) b.className = 'danger';
      b.onclick = () => {
        pop.hidden = true;
        fn();
      };
      pop.appendChild(b);
    };
    mk('Rename', false, () => renameFile(f.id));
    mk('Duplicate', false, () => duplicateFile(f.id));
    mk('Export / download', false, () => exportFile(f.id));
    mk('Delete', true, () => deleteFile(f.id));
    moreBtn.onclick = (e) => {
      e.stopPropagation();
      document.querySelectorAll('.menu-pop').forEach((p) => {
        if (p !== pop) p.hidden = true;
      });
      pop.hidden = !pop.hidden;
    };
    wrap.append(moreBtn, pop);
    actions.appendChild(wrap);
    li.appendChild(actions);
    list.appendChild(li);
  }
}

document.addEventListener('click', () => {
  document.querySelectorAll('.menu-pop').forEach((p) => {
    p.hidden = true;
  });
});

async function createFile() {
  const now = Date.now();
  const existing = await listFiles();
  let n = existing.length + 1;
  let name = `untitled${n}.cpp`;
  while (existing.some((f) => f.name.toLowerCase() === name.toLowerCase())) {
    n += 1;
    name = `untitled${n}.cpp`;
  }
  const rec = {
    id: uid(),
    name,
    content:
      '#include <iostream.h>\n\nint main() {\n    cout << "Hello, World!";\n    return 0;\n}\n',
    createdAt: now,
    modifiedAt: now,
    openedAt: now,
    size: 0,
    kind: 'source',
  };
  rec.size = new TextEncoder().encode(rec.content).length;
  await putFile(rec);
  await requestPersistence();
  await renderRecent();
  await openFile(rec.id);
}

async function renameFile(id) {
  const f = await getFile(id);
  if (!f) return;
  const next = await promptDialog('Rename file', f.name);
  if (!next || next === f.name) return;
  if (!/^[A-Za-z0-9 _\-.]+\.(cpp|c|h|hpp|prj)$/i.test(next)) {
    toast('Use letters, numbers and one of: .cpp .c .h .hpp .prj', 'err');
    return;
  }
  const all = await listFiles();
  if (all.some((x) => x.id !== id && x.name.toLowerCase() === next.toLowerCase())) {
    toast('A file with that name already exists.', 'err');
    return;
  }
  f.name = next;
  f.modifiedAt = Date.now();
  await putFile(f);
  markDirty();
  await renderRecent();
  toast('Renamed.', 'ok');
}

async function duplicateFile(id) {
  const f = await getFile(id);
  if (!f) return;
  const now = Date.now();
  const dot = f.name.lastIndexOf('.');
  const base = dot > 0 ? f.name.slice(0, dot) : f.name;
  const ext = dot > 0 ? f.name.slice(dot) : '.cpp';
  const all = await listFiles();
  let name = `${base} copy${ext}`;
  let n = 2;
  while (all.some((x) => x.name.toLowerCase() === name.toLowerCase())) {
    name = `${base} copy ${n}${ext}`;
    n += 1;
  }
  await putFile({
    ...f,
    id: uid(),
    name,
    createdAt: now,
    modifiedAt: now,
    openedAt: now,
  });
  await renderRecent();
  toast('Duplicated.', 'ok');
}

async function exportFile(id) {
  const f = await getFile(id);
  if (!f) return;
  downloadBlob(new Blob([f.content], { type: 'text/plain' }), f.name);
  toast('Downloaded.', 'ok');
}

async function deleteFile(id) {
  const f = await getFile(id);
  if (!f) return;
  const ok = await confirmDialog(`Delete "${f.name}" permanently? This cannot be undone.`);
  if (!ok) return;
  await deleteFileRecord(id);
  await renderRecent();
  toast('Deleted.', 'ok');
}

// ---------- import / export ----------
const SOURCE_EXTS = ['.cpp', '.c', '.h', '.hpp', '.prj'];

function isSourceName(name) {
  const lower = name.toLowerCase();
  return SOURCE_EXTS.some((e) => lower.endsWith(e));
}

async function importFiles(fileList) {
  const files = [...fileList];
  if (!files.length) return;
  let added = 0;
  let skipped = 0;
  const injected = [];
  try {
    for (const file of files) {
      if (/\.zip$/i.test(file.name)) {
        const zip = await JSZip.loadAsync(await file.arrayBuffer());
        for (const name of Object.keys(zip.files)) {
          if (zip.files[name].dir) continue;
          const base = name.split('/').pop();
          if (!isSourceName(base)) {
            skipped += 1;
            continue;
          }
          const content = await zip.files[name].async('string');
          const rec = await storeImported(base, content);
          if (rec) {
            added += 1;
            injected.push(rec);
          } else skipped += 1;
        }
      } else if (isSourceName(file.name)) {
        const content = await file.text();
        const rec = await storeImported(file.name, content);
        if (rec) {
          added += 1;
          injected.push(rec);
        } else skipped += 1;
      } else {
        skipped += 1;
      }
    }
  } catch (err) {
    toast(`Import failed: ${err.message}`, 'err');
    return;
  }
  if (added) {
    await requestPersistence();
    markDirty();
    await renderRecent();
    if (state.props) {
      toast(`Imported ${added} file(s) locally. Restart the emulator to load them; save open editor buffers first.`, 'ok');
    } else {
      toast(`Imported ${added} file(s).`, 'ok');
    }
  } else {
    toast('No supported source files found (.cpp, .c, .h, .hpp, .prj).', 'err');
  }
  if (skipped) toast(`Skipped ${skipped} unsupported file(s).`, '');
}

async function storeImported(name, content) {
  const all = await listFiles();
  let final = name;
  if (all.some((x) => x.name.toLowerCase() === final.toLowerCase())) {
    const dot = final.lastIndexOf('.');
    const base = dot > 0 ? final.slice(0, dot) : final;
    const ext = dot > 0 ? final.slice(dot) : '.cpp';
    let n = 2;
    while (all.some((x) => x.name.toLowerCase() === `${base} (${n})${ext}`.toLowerCase())) n += 1;
    final = `${base} (${n})${ext}`;
  }
  const now = Date.now();
  const rec = {
    id: uid(),
    name: final,
    content,
    createdAt: now,
    modifiedAt: now,
    openedAt: now,
    size: new TextEncoder().encode(content).length,
    kind: 'source',
  };
  await putFile(rec);
  return rec;
}

async function exportProjectZip() {
  await syncFromEmulator().catch(() => {});
  const files = await listFiles();
  if (!files.length) {
    toast('Nothing to export yet.', 'err');
    return;
  }
  const zip = new JSZip();
  for (const f of files) zip.file(f.name, f.content);
  const blob = await zip.generateAsync({ type: 'blob' });
  downloadBlob(blob, 'turbocplusplus-project.zip');
  toast('Project exported as ZIP.', 'ok');
}

async function downloadBackup() {
  const files = await listFiles();
  const projects = await listProjects();
  const zip = new JSZip();
  for (const f of files) zip.file(`files/${f.name}`, f.content);
  zip.file('projects.json', JSON.stringify(projects, null, 2));
  zip.file(
    'manifest.json',
    JSON.stringify(
      {
        app: 'Turbo C++ Online',
        by: 'DYPOL LABS',
        exportedAt: new Date().toISOString(),
        note: 'Turbo C++ installation files are not included (copyright). Re-import them after restoring.',
      },
      null,
      2
    )
  );
  const blob = await zip.generateAsync({ type: 'blob' });
  downloadBlob(blob, 'turbocplusplus-backup.zip');
  toast('Backup downloaded.', 'ok');
}

async function restoreBackup(file) {
  if (!file) return;
  try {
    const zip = await JSZip.loadAsync(await file.arrayBuffer());
    let restored = 0;
    for (const name of Object.keys(zip.files)) {
      if (zip.files[name].dir || !name.startsWith('files/')) continue;
      const base = name.split('/').pop();
      if (!isSourceName(base)) continue;
      const content = await zip.files[name].async('string');
      await storeImported(base, content);
      restored += 1;
    }
    if (zip.files['projects.json']) {
      const projects = JSON.parse(await zip.files['projects.json'].async('string'));
      for (const p of projects) await putProject(p);
    }
    await renderRecent();
    toast(restored ? `Restored ${restored} file(s).` : 'Backup contained no source files.', restored ? 'ok' : 'err');
  } catch (err) {
    toast(`Restore failed: ${err.message}`, 'err');
  }
}

// ---------- autosave ----------
function setAutosave(text, kind = '') {
  const el = $('autosave-status');
  el.textContent = text;
  el.dataset.kind = kind;
}

function markDirty() {
  state.autosaveDirty = true;
  setAutosave('Changes pending…', 'warn');
}

async function syncFromEmulator() {
  if (!state.props || !state.dosMap.length) return false;
  setAutosave('Saving…', '');
  const back = await readBackFiles(state.props, state.dosMap);
  let changed = false;
  for (const { fileId, content } of back) {
    const rec = await getFile(fileId);
    if (rec && rec.content !== content) {
      rec.content = content;
      rec.size = new TextEncoder().encode(content).length;
      rec.modifiedAt = Date.now();
      await putFile(rec);
      changed = true;
    }
  }
  state.autosaveDirty = false;
  setAutosave('Disk synced · save editor with F2', 'ok');
  if (changed) await renderRecent();
  return true;
}

function startAutosave() {
  stopAutosave();
  state.autosaveTimer = setInterval(() => {
    if (state.props) {
      syncFromEmulator().catch(() => setAutosave('Save failed', 'err'));
    }
  }, 30000);
}

function stopAutosave() {
  if (state.autosaveTimer) clearInterval(state.autosaveTimer);
  state.autosaveTimer = null;
}

window.addEventListener('beforeunload', () => {
  if (state.props && state.dosMap.length) {
    // Best-effort final sync (IndexedDB writes are async; OPFS keeps the FS too).
    syncFromEmulator().catch(() => {});
  }
});

// ---------- IDE open / boot ----------
function showLoading(step, pct) {
  $('ide-loading').hidden = false;
  $('ide-loading-step').textContent = step;
  $('ide-loading-bar').value = pct;
}

function hideLoading() {
  $('ide-loading').hidden = true;
}

function showError(msg) {
  hideLoading();
  $('install-panel').hidden = true;
  $('ide-error-msg').textContent = msg;
  $('ide-error').hidden = false;
}

function hideError() {
  $('ide-error').hidden = true;
}

async function openFile(id) {
  if (state.props && !(await confirmDialog('Opening another recent file restarts Turbo C++. Save all editor buffers with F2 first. Continue?'))) return;
  const rec = await touchOpened(id);
  if (!rec) return;
  state.pendingOpenId = id;
  await openIde();
}

async function openIde() {
  if (state.booting) return;
  if (!window.isSecureContext) {
    toast('Turbo C++ Online needs a secure context (HTTPS).', 'err');
    return;
  }
  setState('ide');
  hideError();
  const btn = $('open-ide-btn');
  btn.classList.add('loading');
  btn.disabled = true;
  $('open-ide-status').textContent = 'Starting…';
  state.booting = true;
  try {
    if (state.props && !state.pendingOpenId) {
      setTimeout(focusEmulator, 200);
      return;
    }
    if (state.props) {
      await syncFromEmulator();
      await stopEmulator(state.props);
      state.props = null;
    }
    const info = await getInstallInfo();
    if (!info) {
      $('install-panel').hidden = false;
      $('ide-loading').hidden = true;
      $('open-ide-status').textContent = 'Turbo C++ installation required (one-time).';
      return;
    }
    await bootIde(info);
  } catch (err) {
    showError(err.message || String(err));
  } finally {
    state.booting = false;
    btn.classList.remove('loading');
    btn.disabled = false;
    $('open-ide-status').textContent = '';
  }
}

async function bootIde(info) {
  showLoading('Loading emulator core…', 10);
  $('emu-mount').innerHTML = '';
  const { initFs, dosMap } = await buildInitFs();
  state.dosMap = dosMap;
  let pendingDosPath = null;
  if (state.pendingOpenId) {
    const entry = dosMap.find((m) => m.fileId === state.pendingOpenId);
    if (entry) pendingDosPath = entry.dosPath;
  }
  const dosboxConf = buildDosboxConf(info, pendingDosPath);
  state.pendingOpenId = null;
  const props = await bootEmulator({
    mountEl: $('emu-mount'),
    dosboxConf,
    initFs,
    theme: state.theme,
    onStep: showLoading,
  });
  state.props = props;
  hideLoading();
  $('install-panel').hidden = true;
  setAutosave('Disk synced · save editor with F2', 'ok');
  startAutosave();
  setTimeout(focusEmulator, 400);
}

async function saveNow() {
  if (!state.props) return;
  try {
    await syncFromEmulator();
    toast('Disk synced. Press F2 in Turbo C++ to save editor changes first.', 'ok');
  } catch {
    setAutosave('Save failed', 'err');
    toast('Save failed — your emulator session is still preserved in this browser.', 'err');
  }
}

async function exitIde() {
  if (state.booting) return;
  let flushOk = true;
  if (state.props) {
    try {
      await syncFromEmulator();
    } catch {
      flushOk = false;
    }
  }
  if (!flushOk) {
    const ok = await confirmDialog(
      'The last save did not complete. Exit anyway? The live session stays open while this page remains open.'
    );
    if (!ok) return;
  }
  // Keep the live emulator running while the home screen is shown, so
  // returning to the IDE does not discard unsaved editor buffers.
  setState('home');
  await renderRecent();
  await refreshStorageUsage();
  toast('Exited. Your session is preserved.', 'ok');
}

async function restartIde() {
  if (state.booting || !state.props) return;
  const info = await getInstallInfo();
  if (!info) return;
  if (!(await confirmDialog('Restarting closes the current Turbo C++ session. Save all editor buffers with F2 first. Continue?'))) return;
  state.booting = true;
  showLoading('Restarting emulator…', 20);
  try {
    await syncFromEmulator();
    await stopEmulator(state.props);
    state.props = null;
    $('emu-mount').innerHTML = '';
    await bootIde(info);
    toast('Emulator restarted.', 'ok');
  } catch (err) {
    showError(err.message || String(err));
  } finally {
    state.booting = false;
  }
}

// ---------- virtual keyboard ----------
function applyVkbVisibility() {
  const show = state.vkbPref === 'on' || (state.vkbPref === 'auto' && isTouchDevice());
  state.vkbVisible = show;
  $('vkb-dock').hidden = !show;
  $('vkb-toggle-btn').setAttribute('aria-pressed', String(show));
}

function setVkbPreference(pref) {
  state.vkbPref = pref;
  $('settings-vkb').value = pref;
  if (pref === 'off') state.vkb?.releaseSticky();
  applyVkbVisibility();
  setMeta('vkbPref', pref).catch(() => toast('Keyboard preference could not be saved.', 'err'));
}

// ---------- install panel ----------
async function handleInstallFiles(fileList) {
  const status = $('install-status');
  const progress = $('install-progress');
  status.dataset.kind = '';
  status.textContent = 'Reading files…';
  progress.hidden = false;
  progress.value = 0;
  try {
    const info = await installTurboCpp(fileList, (done, total) => {
      progress.value = total ? Math.round((done / total) * 80) : 0;
    });
    progress.value = 100;
    status.dataset.kind = 'ok';
    status.textContent = `Installed ${info.count} files (${formatBytes(info.bytes)}). Starting Turbo C++…`;
    await requestPersistence();
    await refreshTcInfo();
    setTimeout(async () => {
      try {
        await bootIde(info);
      } catch (err) {
        showError(err.message || String(err));
      }
    }, 400);
  } catch (err) {
    status.dataset.kind = 'err';
    status.textContent = err.message || String(err);
    progress.hidden = true;
  }
}

async function refreshTcInfo() {
  const info = await getInstallInfo();
  $('settings-tcinfo').textContent = info
    ? `Installed ${info.count} files (${formatBytes(info.bytes)}) on ${formatDate(info.installedAt)}.`
    : 'Not installed yet.';
}

// ---------- init ----------
async function init() {
  state.theme = await loadTheme();
  applyTheme(state.theme);
  await loadOs();
  try {
    const vkb = await getMeta('vkbPref');
    if (['auto', 'on', 'off'].includes(vkb)) state.vkbPref = vkb;
  } catch {
    /* ignore */
  }
  $('settings-vkb').value = state.vkbPref;

  renderShortcuts($('shortcut-sections'), '');
  $('shortcut-count').textContent = 'Showing all sections.';
  renderShortcuts($('help-content'), '');
  await renderRecent();
  await refreshStorageUsage();
  await refreshTcInfo();

  // Header
  $('os-select').addEventListener('change', (e) => saveOs(e.target.value));
  $('theme-toggle').addEventListener('click', () => { state.theme = state.theme === 'dark' ? 'light' : 'dark'; saveTheme(state.theme); });
  $('settings-btn').addEventListener('click', () => $('settings-dialog').showModal());
  $('help-btn').addEventListener('click', () => $('help-dialog').showModal());

  // Hero
  $('open-ide-btn').addEventListener('click', openIde);
  $('new-file-btn').addEventListener('click', createFile);
  $('empty-new-file-btn').addEventListener('click', createFile);
  $('import-btn-home').addEventListener('click', () => $('home-file-input').click());
  $('home-file-input').addEventListener('change', (e) => {
    importFiles(e.target.files);
    e.target.value = '';
  });

  // Recent tools
  $('recent-search').addEventListener('input', renderRecent);
  $('recent-sort').addEventListener('change', renderRecent);
  $('recent-all-toggle').addEventListener('click', () => {
    state.showAllFiles = !state.showAllFiles;
    renderRecent();
  });

  // Shortcut filter
  $('shortcut-search').addEventListener('input', (e) => {
    const n = renderShortcuts($('shortcut-sections'), e.target.value);
    $('shortcut-count').textContent = e.target.value
      ? `${n} matching shortcut${n === 1 ? '' : 's'}.`
      : 'Showing all sections.';
  });
  $('help-search').addEventListener('input', (e) => renderShortcuts($('help-content'), e.target.value));

  // IDE toolbar
  $('exit-btn').addEventListener('click', exitIde);
  $('save-now-btn').addEventListener('click', saveNow);
  $('recent-btn').addEventListener('click', exitIde);
  $('import-btn').addEventListener('click', () => $('ide-file-input').click());
  $('ide-file-input').addEventListener('change', (e) => {
    importFiles(e.target.files);
    e.target.value = '';
  });
  $('export-btn').addEventListener('click', exportProjectZip);
  $('vkb-toggle-btn').addEventListener('click', () => {
    setVkbPreference(state.vkbVisible ? 'off' : 'on');
    if (state.vkbVisible) setTimeout(focusEmulator, 200);
  });
  $('fullscreen-btn').addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await $('app-ide').requestFullscreen();
    } catch {
      toast('Fullscreen is not available here. On iOS, use “Add to Home Screen” and the browser fullscreen control.', 'err');
    }
  });
  $('scale-select').addEventListener('change', (e) => {
    if (state.props && state.props.setRenderAspect) {
      state.props.setRenderAspect(e.target.value);
      toast(`Display scaling: ${e.target.value}`, 'ok');
    }
  });
  $('restart-btn').addEventListener('click', restartIde);
  $('ide-settings-btn').addEventListener('click', () => $('settings-dialog').showModal());
  $('ide-help-btn').addEventListener('click', () => $('help-dialog').showModal());

  // Virtual keyboard + physical-key routing (installed once)
  state.vkb = createVirtualKeyboard($('vkb-keys'));
  $('vkb-close-btn').addEventListener('click', () => {
    setVkbPreference('off');
    focusEmulator();
  });
  installKeyRouting({ onWrapperSave: () => saveNow() });

  // Install panel
  const drop = $('install-dropzone');
  drop.addEventListener('click', () => $('install-file-input').click());
  drop.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      $('install-file-input').click();
    }
  });
  $('install-file-input').addEventListener('change', (e) => {
    handleInstallFiles(e.target.files);
    e.target.value = '';
  });
  $('install-folder-btn').addEventListener('click', () => {
    const input = $('install-folder-input');
    if (!('webkitdirectory' in input)) {
      toast('Folder selection is not supported by this browser. Choose a ZIP instead.', 'err');
      return;
    }
    input.click();
  });
  $('install-folder-input').addEventListener('change', (e) => {
    handleInstallFiles(e.target.files);
    e.target.value = '';
  });
  drop.addEventListener('dragover', (e) => {
    e.preventDefault();
    drop.classList.add('dragging');
  });
  drop.addEventListener('dragleave', () => drop.classList.remove('dragging'));
  drop.addEventListener('drop', (e) => {
    e.preventDefault();
    drop.classList.remove('dragging');
    if (e.dataTransfer && e.dataTransfer.files.length) handleInstallFiles(e.dataTransfer.files);
  });
  $('install-back-btn').addEventListener('click', () => {
    $('install-panel').hidden = true;
    setState('home');
  });

  // Error panel
  $('ide-error-retry').addEventListener('click', () => {
    hideError();
    openIde();
  });
  $('ide-error-home').addEventListener('click', () => {
    hideError();
    setState('home');
  });

  // Settings
  $('settings-theme').addEventListener('change', (e) => { state.theme = e.target.value; saveTheme(state.theme); });
  $('settings-os').addEventListener('change', (e) => saveOs(e.target.value));
  $('settings-vkb').addEventListener('change', (e) => setVkbPreference(e.target.value));
  $('settings-backup').addEventListener('click', downloadBackup);
  $('settings-restore').addEventListener('click', () => $('restore-file-input').click());
  $('restore-file-input').addEventListener('change', (e) => {
    restoreBackup(e.target.files[0]);
    e.target.value = '';
  });
  $('settings-reinstall').addEventListener('click', async () => {
    $('settings-dialog').close();
    if (state.props) {
      if (!(await confirmDialog('Replacing the installation closes the current session. Save all editor buffers with F2 first. Continue?'))) return;
      try {
        await syncFromEmulator();
        stopAutosave();
        await stopEmulator(state.props);
        state.props = null;
        $('emu-mount').innerHTML = '';
      } catch (err) {
        toast(`Could not sync before replacing: ${err.message}`, 'err');
        return;
      }
    }
    setState('ide');
    $('install-panel').hidden = false;
    $('install-status').textContent = 'Choose a new Turbo C++ installation to replace the current one.';
  });
  $('settings-remove-tc').addEventListener('click', async () => {
    const ok = await confirmDialog('Remove the Turbo C++ installation from this browser? Your source files are kept.');
    if (!ok) return;
    await removeInstall();
    await refreshTcInfo();
    toast('Installation removed.', 'ok');
  });
  $('settings-wipe').addEventListener('click', async () => {
    const ok = await confirmDialog('Delete ALL local files, projects and settings from this browser? This cannot be undone.');
    if (!ok) return;
    await wipeAll();
    location.reload();
  });

  // Online status
  const updateOnline = () => {
    $('online-status').textContent = navigator.onLine ? 'Online' : 'Offline — local files still available';
  };
  window.addEventListener('online', updateOnline);
  window.addEventListener('offline', updateOnline);
  updateOnline();

  // PWA service worker
  if ('serviceWorker' in navigator) {
    try {
      await navigator.serviceWorker.register('/sw.js');
    } catch {
      /* SW unavailable (e.g. dev) — app still works */
    }
  }
}

init().catch((err) => {
  console.error(err);
  toast(`Failed to start: ${err.message}`, 'err');
});
