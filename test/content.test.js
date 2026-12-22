import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STORIES } from '../src/content/index.js';
import { INTENTS, EFFECTS } from '../src/rules/rules.js';

const de = JSON.parse(readFileSync(new URL('../src/i18n/de.json', import.meta.url)));

for (const [id, c] of Object.entries(STORIES)) {
  test(`${id}: Inhalte passen zusammen`, () => {
    const { story, enemies, fights, roles } = c;
    assert.equal(story.id, id);
    for (const k of ['dice', 'faces', 'columns', 'rerolls', 'pouchMax', 'moveFar', 'startColumn']) assert.ok(Number.isInteger(story[k]) && story[k] >= 0, k);
    assert.ok(story.startColumn < story.columns);
    const ids = new Set();
    for (const e of enemies) {
      assert.ok(!ids.has(e.id), `doppelt: ${e.id}`);
      ids.add(e.id);
      assert.ok(e.hp > 0 && e.width >= 1 && e.width <= story.columns, e.id);
      assert.ok(e.pattern.length > 0, e.id);
      for (const p of e.pattern) {
        assert.ok(INTENTS.includes(p.k), `${e.id}: ${p.k}`);
        if (['strike', 'aim', 'sweep', 'side', 'armor'].includes(p.k)) assert.ok(p.n > 0, `${e.id}: ${p.k} ohne Zahl`);
      }
    }
    for (const f of fights) {
      const cols = new Set();
      for (const e of f.enemies) {
        const d = enemies.find((x) => x.id === e.id);
        assert.ok(d, `${f.id}: ${e.id} fehlt`);
        for (let k = e.col; k < e.col + d.width; k++) {
          assert.ok(k >= 0 && k < story.columns && !cols.has(k), `${f.id}: Spalte ${k}`);
          cols.add(k);
        }
      }
    }
    for (const fid of story.practice) assert.ok(fights.some((f) => f.id === fid), fid);
    for (const r of roles) {
      assert.equal(r.dice.length, story.dice, r.id);
      for (const d of r.dice) assert.equal(d.length, story.faces, r.id);
      for (const t of r.tricks) {
        assert.ok(EFFECTS.includes(t.effect.type), t.id);
        assert.ok(t.cost > 0 && t.cost <= story.pouchMax, t.id);
      }
    }
  });

  test(`${id}: Jeder Name hat einen Text`, () => {
    for (const e of c.enemies) assert.ok(`enemy.${e.id}` in de, e.id);
    for (const r of c.roles) {
      assert.ok(`role.${r.id}` in de, r.id);
      for (const t of r.tricks) assert.ok(`trick.${t.id}` in de && `trick.${t.id}.desc` in de, t.id);
    }
    for (const k of INTENTS) assert.ok(`intent.${k}` in de, k);
  });
}
