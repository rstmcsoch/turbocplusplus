import { test } from 'node:test';
import assert from 'node:assert/strict';
import 'fake-indexeddb/auto';
import { replaceTcInstallation, listTcFiles, getMeta, putFile, wipeAll } from '../src/db.js';
import { validateTcEntries, buildInitFs, buildDosboxConf, toDos83, readInstallFiles } from '../src/install.js';
import JSZip from 'jszip';

const data = new Uint8Array([1, 2]).buffer;
test('installation validation rejects unsafe, duplicate and reserved paths', () => {
  const entry = (path) => ({ path, data });
  assert.equal(validateTcEntries([entry('TC/BIN/TC.EXE')]).ok, true);
  for (const paths of [['../TC.EXE'], ['TC.EXE', 'tc.exe'], ['TC.EXE', 'work/main.cpp'], ['TC.COM']]) {
    assert.equal(validateTcEntries(paths.map(entry)).ok, false);
  }
});
test('ZIP traversal is rejected even if the ZIP library normalizes it', async () => {
  const zip = new JSZip(); zip.file('../TC.EXE', 'test');
  const bytes = await zip.generateAsync({ type: 'uint8array' });
  const file = { name: 'install.zip', arrayBuffer: async () => bytes.buffer };
  await assert.rejects(readInstallFiles([file]), /Unsafe path/);
});
test('installation replacement is atomic and user files get distinct DOS names', async () => {
  await replaceTcInstallation([{ path: 'TC.EXE', data }], { exe: 'TC.EXE' });
  await assert.rejects(replaceTcInstallation([{ data }], { exe: 'bad' }));
  assert.equal((await getMeta('tcInstalled')).exe, 'TC.EXE');
  assert.equal((await listTcFiles())[0].path, 'TC.EXE');
  await putFile({ id: '1', name: 'example-long.cpp', content: 'one' });
  await putFile({ id: '2', name: 'example-later.cpp', content: 'two' });
  const { initFs, dosMap } = await buildInitFs();
  assert.equal(new Set(dosMap.map(x => x.dosPath)).size, 2);
  assert.equal(initFs.length, 3);
  assert.equal(toDos83('hello.cpp'), 'HELLO.CPP');
  assert.match(buildDosboxConf({exe:'TC/BIN/TC.EXE',dir:'TC/BIN'}, dosMap[0].dosPath), /TC\.EXE \\WORK\\/);
  await wipeAll();
});

test('nested GitHub-style installations are mapped to a DOS-friendly TC directory', async () => {
  const { normalizeInstallation } = await import('../src/install.js');
  const entries = [
    { path: 'project/prebuilts/turbocpp/BIN/TC.EXE', data },
    { path: 'project/prebuilts/turbocpp/INCLUDE/STDIO.H', data },
    { path: 'project/README.md', data },
  ];
  const normalized = normalizeInstallation(entries);
  assert.deepEqual(normalized.map(e => e.path), ['TC/BIN/TC.EXE', 'TC/INCLUDE/STDIO.H']);
  assert.equal(validateTcEntries(normalized).exe, 'TC/BIN/TC.EXE');
  assert.throws(() => normalizeInstallation([...entries, {path: 'other/BIN/TC.EXE', data}]), /More than one/);
});

test('folder selection preserves relative paths', async () => {
  const entries = await readInstallFiles([{name:'TC.EXE', webkitRelativePath:'Turbo/BIN/TC.EXE', arrayBuffer:async () => data}]);
  assert.equal(entries[0].path, 'Turbo/BIN/TC.EXE');
});
