// Ton (M5): Modul lädt ohne Browser, play() wirft nie, Liste der Klänge vollständig.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SOUNDS, play, unlock, setSoundEnabled, soundEnabled } from '../src/ui/sound.js';

const EXPECTED = ['roll', 'place', 'pick', 'attack', 'hit', 'block', 'hurt', 'heal', 'coin', 'step', 'click', 'reward', 'victory', 'defeat', 'guardian', 'poison', 'reroll'];

test('Modul lädt ohne window und ohne AudioContext', () => {
  assert.equal(typeof globalThis.window, 'undefined');
  assert.equal(typeof play, 'function');
  assert.doesNotThrow(() => unlock());
});

test('SOUNDS ist vollständig und jeder Klang hat ein Rezept', () => {
  assert.deepEqual([...SOUNDS].sort(), [...EXPECTED].sort());
  assert.equal(new Set(SOUNDS).size, SOUNDS.length);
  const src = readFileSync(new URL('../src/ui/sound.js', import.meta.url), 'utf8');
  for (const n of SOUNDS) assert.match(src, new RegExp(`\\n  ${n}\\(c, out, t, r\\)`), n);
});

test('play() wirft nie: bekannte, unbekannte und kaputte Namen, an und aus', () => {
  for (const on of [true, false]) {
    setSoundEnabled(on);
    assert.equal(soundEnabled(), on);
    for (const n of [...SOUNDS, 'gibtsnicht', '', undefined, null, 42, '__proto__', 'constructor', 'toString']) {
      assert.doesNotThrow(() => play(n), String(n));
    }
  }
  setSoundEnabled(true);
});

test('play() wirft nie, auch wenn der AudioContext selbst Fehler wirft', async () => {
  const mod = await import('../src/ui/sound.js?kaputt');
  globalThis.window = { AudioContext: class { constructor() { throw new Error('kaputt'); } } };
  try {
    assert.doesNotThrow(() => mod.unlock());
    for (const n of mod.SOUNDS) assert.doesNotThrow(() => mod.play(n));
  } finally {
    delete globalThis.window;
  }
});
