// Copies js-dos player + emulator deployment files into public/ so Vercel
// serves them same-origin (required for COOP/COEP + offline PWA caching).
// Runs on postinstall and before build. Debug/JSPI WASM variants and
// source maps are skipped to keep the deployment small.
import { cpSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const jsdosDist = join(root, 'node_modules', 'js-dos', 'dist');

function copy(src, dest) {
  if (!existsSync(src)) {
    console.warn(`[copy-emulators] missing: ${src}`);
    return;
  }
  mkdirSync(dirname(dest), { recursive: true });
  cpSync(src, dest, { recursive: true });
  console.log(`[copy-emulators] ${src} -> ${dest}`);
}

// Player bundle (exposes window.Dos) + its stylesheet.
copy(join(jsdosDist, 'js-dos.js'), join(root, 'public', 'js-dos', 'js-dos.js'));
copy(join(jsdosDist, 'js-dos.css'), join(root, 'public', 'js-dos', 'js-dos.css'));

// Emulator deployment files (wdosbox.js/.wasm, workers, etc.).
// pathPrefix "/emulators/" is passed to Dos() at runtime.
const emuSrc = join(jsdosDist, 'emulators');
const emuDest = join(root, 'public', 'emulators');
if (existsSync(emuDest)) rmSync(emuDest, { recursive: true, force: true });
mkdirSync(emuDest, { recursive: true });

const SKIP = new Set([
  'wdosbox-x-dbg.js',
  'wdosbox-x-dbg.wasm',
  'wdosbox-x-jspi.js',
  'wdosbox-x-jspi.wasm',
  'wdosbox-x-jspi.js.symbols',
  'types',
  'emulators.js.map',
  'sockdrive.js.map',
]);

import { readdirSync } from 'node:fs';
for (const name of readdirSync(emuSrc)) {
  if (SKIP.has(name)) continue;
  copy(join(emuSrc, name), join(emuDest, name));
}
