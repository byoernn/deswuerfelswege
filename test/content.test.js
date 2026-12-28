import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STORIES } from '../src/content/index.js';
import { INTENTS, EFFECTS, NODE_TYPES, TRAITS, RELIC_TYPES, HARD_TYPES, EVENT_EFFECTS } from '../src/rules/rules.js';

const de = JSON.parse(readFileSync(new URL('../src/i18n/de.json', import.meta.url)));

for (const [id, c] of Object.entries(STORIES)) {
  test(`${id}: Inhalte passen zusammen`, () => {
    const { story, enemies, chapters, roles, faces } = c;
    assert.equal(story.id, id);
    for (const k of ['dice', 'faces', 'columns', 'rerolls', 'pouchMax', 'moveFar', 'startColumn', 'healSkip', 'sandTo']) assert.ok(Number.isInteger(story[k]) && story[k] >= 0, k);
    assert.ok(story.startColumn < story.columns);
    for (const t of Object.keys(story.map.weights)) assert.ok(NODE_TYPES.includes(t), t);
    const ids = new Set();
    for (const e of enemies) {
      assert.ok(!ids.has(e.id), `doppelt: ${e.id}`);
      ids.add(e.id);
      assert.ok(e.hp > 0 && e.width >= 1 && e.width <= story.columns, e.id);
      assert.ok(e.pattern.length > 0, e.id);
      for (const p of e.pattern) {
        assert.ok(INTENTS.includes(p.k), `${e.id}: ${p.k}`);
        if (['strike', 'aim', 'sweep', 'side', 'armor', 'swipe'].includes(p.k)) assert.ok(p.n > 0, `${e.id}: ${p.k} ohne Zahl`);
        // Ein Hieb lässt mindestens eine Spalte frei, sonst wäre er ein Fegen.
        if (p.k === 'swipe') assert.ok(p.cols.length && p.cols.length < e.width && p.cols.every((x) => x >= 0 && x < e.width), e.id);
      }
    }
    const group = (g, where) => {
      const cols = new Set();
      assert.ok(g.length > 0, where);
      for (const e of g) {
        const d = enemies.find((x) => x.id === e.id);
        assert.ok(d, `${where}: ${e.id} fehlt`);
        for (let k = e.col; k < e.col + d.width; k++) {
          assert.ok(k >= 0 && k < story.columns && !cols.has(k), `${where}: Spalte ${k}`);
          cols.add(k);
        }
      }
    };
    for (const ch of chapters) {
      assert.equal(ch.sections.length, 3, ch.id);
      for (const sec of ch.sections) {
        assert.ok(sec.scale >= 1, sec.id);
        sec.fights.forEach((g, i) => group(g, `${sec.id} Kampf ${i}`));
        sec.elites.forEach((g, i) => group(g, `${sec.id} Elite ${i}`));
        group(sec.guardian, `${sec.id} Wächter`);
        assert.ok(sec.guardian.every((g) => enemies.find((x) => x.id === g.id).guardian), `${sec.id}: Wächter`);
      }
    }
    for (const o of faces.offers) {
      assert.ok(faces.kinds.includes(o.k), o.k);
      assert.ok(o.p >= 1 && o.p <= 6 && o.w > 0, `${o.k} ${o.p}`);
    }
    for (const r of roles) {
      assert.equal(r.dice.length, story.dice, r.id);
      assert.ok(TRAITS.includes(r.trait.type), `${r.id}: ${r.trait.type}`);
      for (const d of r.dice) {
        assert.equal(d.length, story.faces, r.id);
        for (const f of d) assert.ok(typeof f === 'number' || faces.kinds.includes(f.k), `${r.id}: ${JSON.stringify(f)}`);
      }
      for (const t of r.tricks) {
        assert.ok(EFFECTS.includes(t.effect.type), t.id);
        assert.ok(t.cost > 0 && t.cost <= story.pouchMax, t.id);
      }
    }
    const relicIds = new Set();
    for (const r of c.relics) {
      assert.ok(!relicIds.has(r.id), `doppelt: ${r.id}`);
      relicIds.add(r.id);
      assert.ok(RELIC_TYPES.includes(r.type), `${r.id}: ${r.type}`);
      assert.ok(typeof r.n === 'number', r.id);
      if (r.type === 'kindBonus') assert.ok(faces.kinds.includes(r.kind), `${r.id}: ${r.kind}`);
    }
    for (const ev of c.events) {
      assert.ok(ev.options.length >= 2, ev.id);
      for (const o of ev.options) for (const fx of o.effects) assert.ok(EVENT_EFFECTS.includes(fx.type), `${ev.id}.${o.id}: ${fx.type}`);
    }
    for (const ch of chapters) for (const id of ch.events) assert.ok(c.events.some((e) => e.id === id), `${ch.id}: ${id}`);
    assert.deepEqual(c.difficulty.map((d) => d.level), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    for (const d of c.difficulty) assert.ok(HARD_TYPES.includes(d.type), d.type);
    for (const t of story.relicAfter) assert.ok(NODE_TYPES.includes(t), t);
  });

  test(`${id}: Jeder Name hat einen Text`, () => {
    for (const e of c.enemies) assert.ok(`enemy.${e.id}` in de, e.id);
    for (const r of c.roles) {
      assert.ok(`role.${r.id}` in de, r.id);
      for (const t of r.tricks) assert.ok(`trick.${t.id}` in de && `trick.${t.id}.desc` in de, t.id);
    }
    for (const k of INTENTS) assert.ok(`intent.${k}` in de, k);
    for (const k of c.faces.kinds) assert.ok(`face.${k}` in de && `face.${k}.desc` in de, k);
    for (const ch of c.chapters) {
      assert.ok(`chapter.${ch.id}` in de, ch.id);
      for (const sec of ch.sections) assert.ok(`section.${sec.id}` in de, sec.id);
    }
    for (const t of NODE_TYPES) assert.ok(`node.${t}` in de, t);
    for (const r of c.roles) assert.ok(`trait.${r.trait.type}` in de, r.trait.type);
    for (const r of c.relics) assert.ok(`relic.${r.id}` in de && `relic.${r.id}.desc` in de, r.id);
    for (const ev of c.events) {
      assert.ok(`event.${ev.id}` in de && `event.${ev.id}.text` in de, ev.id);
      for (const o of ev.options) assert.ok(`event.${ev.id}.${o.id}` in de && `event.${ev.id}.${o.id}.desc` in de, `${ev.id}.${o.id}`);
    }
    for (const d of c.difficulty) assert.ok(`hard.${d.type}` in de, d.type);
    for (const e of c.enemies) if (e.keepsake) assert.ok(`keepsake.${e.keepsake}` in de && `keepsake.${e.keepsake}.desc` in de, e.keepsake);
  });
}
