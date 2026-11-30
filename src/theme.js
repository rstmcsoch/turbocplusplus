// Dark / light theme handling (persisted in IndexedDB meta + localStorage fallback).

import { getMeta, setMeta } from './db.js';

export async function loadTheme() {
  try {
    const v = await getMeta('theme');
    if (v === 'light' || v === 'dark') return v;
  } catch {
    /* IndexedDB unavailable — fall through */
  }
  const ls = localStorage.getItem('tc-online-theme');
  if (ls === 'light' || ls === 'dark') return ls;
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) return 'light';
  return 'dark';
}

export function applyTheme(theme) {
  document.body.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#0B0D10' : '#F7F8FA');
  const sel = document.getElementById('settings-theme');
  if (sel) sel.value = theme;
}

export async function saveTheme(theme) {
  applyTheme(theme);
  try {
    localStorage.setItem('tc-online-theme', theme);
  } catch {
    /* ignore */
  }
  try {
    await setMeta('theme', theme);
  } catch {
    /* ignore */
  }
}
