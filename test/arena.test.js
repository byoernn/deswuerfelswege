// Arena-Hintergründe: jeder Abschnitt, durchgehender Boden, eigene Farbe je Kapitel.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { backdrop, sectionScene } from '../src/ui/scenes.js';
import { depth, isLite } from '../src/ui/art.js';

const { chapters } = JSON.parse(`{"chapters":${readFileSync(new URL('../src/content/kleiner-wurf/chapters.json', import.meta.url), 'utf8')}}`);
const list = Array.isArray(chapters) ? chapters : chapters.chapters;

/** Mittlere Farbe aller festen Farbwerte: [Rot, Grün, Blau]. */
function mean(svg) {
  const all = svg.match(/#[0-9a-f]{6}/g);
  return [1, 3, 5].map((i) => all.reduce((n, c) => n + parseInt(c.slice(i, i + 2), 16), 0) / all.length);
}

test('jeder Abschnitt hat eine Arena mit Boden bis nach vorn', () => {
  for (const c of list) for (const s of c.sections) {
    const svg = backdrop(s.id);
    assert.match(svg, /viewBox="0 0 360 366"/, s.id);
    assert.doesNotMatch(svg, /NaN|undefined/, s.id);
    assert.equal(backdrop(s.id), svg, 'nur einmal gebaut');
  }
});

test('Szenen außerhalb des Kampfs bleiben, wie sie sind', () => {
  backdrop('kueche');
  assert.equal(depth(), 200);
  assert.equal(isLite(), false);
  assert.match(sectionScene('kueche'), /viewBox="0 0 360 200"/);
});

test('Arena ist heller als die Szene, Kanalisation kühler als die Schenke', () => {
  const sum = (c) => c.reduce((a, b) => a + b);
  for (const id of ['schankraum', 'regale', 'tunnel']) assert.ok(sum(mean(backdrop(id))) > sum(mean(sectionScene(id, null))) * 1.15, id);
  const [r1, , b1] = mean(backdrop('schankraum'));
  const [r2, , b2] = mean(backdrop('tunnel'));
  assert.ok(r1 - b1 > 20 && r2 - b2 < 0, `Schenke ${Math.round(r1 - b1)}, Tunnel ${Math.round(r2 - b2)}`);
});
