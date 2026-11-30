import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('hidden app panels stay hidden despite component display rules', async () => {
  const css = await readFile(new URL('../src/style.css', import.meta.url), 'utf8');
  assert.match(css, /\[hidden\]\s*\{\s*display:\s*none\s*!important\s*;\s*\}/);
});

test('keyboard has a separate close button outside the generated key container', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /id="vkb-dock"[^>]*hidden/);
  assert.match(html, /id="vkb-close-btn"/);
  assert.match(html, /id="vkb-keys"/);
});
