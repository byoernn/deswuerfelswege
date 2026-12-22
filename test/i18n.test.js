import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { setCatalog, t, pickLang } from '../src/i18n/i18n.js';

const de = JSON.parse(readFileSync(new URL('../src/i18n/de.json', import.meta.url)));
const en = JSON.parse(readFileSync(new URL('../src/i18n/en.json', import.meta.url)));

test('Deutsch und Englisch haben dieselben Schlüssel', () => {
  assert.deepEqual(Object.keys(de).sort(), Object.keys(en).sort());
  for (const k of Object.keys(de)) assert.equal(typeof de[k], typeof en[k], k);
});

test('Jeder im UI-Code benutzte Schlüssel steht im Katalog', () => {
  const dir = new URL('../src/ui/', import.meta.url);
  for (const f of readdirSync(dir)) {
    const src = readFileSync(new URL(f, dir), 'utf8');
    for (const m of src.matchAll(/\bt\('([a-z][\w.]+)'/g)) assert.ok(m[1] in de, `${f}: ${m[1]}`);
  }
});

test('Platzhalter', () => {
  setCatalog('en', en);
  assert.equal(t('fight.no', { n: 2, total: 4 }), 'Fight 2/4');
  setCatalog('de', de);
  assert.equal(t('preview.def', { from: 0, to: 6 }), 'Deckung 0 → 6');
});

test('Sprachwahl', () => {
  assert.equal(pickLang(null, ['en-US', 'de']), 'en');
  assert.equal(pickLang('de', ['en']), 'de');
  assert.equal(pickLang(undefined, ['fr']), 'de');
});
