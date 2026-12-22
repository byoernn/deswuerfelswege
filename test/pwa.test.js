// Offline-Betrieb (M6): Liste im Service Worker, Manifest, Version.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { listAssets, assetsInSw } from '../tools/assets.mjs';
import plugin from '../src/plugin/index.js';

const read = (p) => readFile(new URL(`../${p}`, import.meta.url), 'utf8');

test('Service Worker speichert genau die Dateien der App (sonst: npm run assets)', async () => {
  assert.deepEqual(await assetsInSw(), await listAssets());
});

test('Version im Service Worker passt zur Version des Spiels', async () => {
  const sw = await read('public/sw.js');
  assert.match(sw, new RegExp(`const VERSION = '${plugin.version.replace(/\./g, '\\.')}'`));
  assert.equal(JSON.parse(await read('package.json')).version, plugin.version);
});

test('Manifest: Name, Start, Symbole vorhanden', async () => {
  const m = JSON.parse(await read('public/manifest.webmanifest'));
  assert.equal(m.start_url, './');
  assert.equal(m.display, 'standalone');
  assert.ok(m.icons.some((i) => i.purpose === 'maskable'));
  for (const i of m.icons) await access(new URL(`../public/${i.src}`, import.meta.url));
});
