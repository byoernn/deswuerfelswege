// Regeln aus M4: Rufen, Wechseln, Kleben, Stibitzen, Gift auf Pip; Kapitel 2 und 3.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newRun, applyMove, contentOf } from '../src/rules/rules.js';
import { startFight } from '../src/rules/fight.js';

const OPTS = { story: 'kleiner-wurf', chapter: 'kraemerladen', role: 'nadelfechter', difficulty: 0, practice: false, daily: null };
const move = (s, m) => applyMove(s, m);

/** Kampf mit festen Gegnern und Absichten; Würfel bleiben in der Schale. */
function fixture(enemies, { col = 1, role = 'nadelfechter' } = {}) {
  const s = newRun({ ...OPTS, role }, 42);
  startFight(contentOf(s), s, enemies.map((e) => ({ id: e.id, col: e.col })), 1);
  Object.assign(s, { phase: 'fight', node: { type: 'fight', row: 0, i: 0 }, pos: { row: 0, i: 0 } });
  s.fight.col = col;
  s.fight.enemies.forEach((e, i) => Object.assign(e, { hp: 30, max: 30, intent: enemies[i].intent }));
  return s;
}

test('Rufen: neuer Gegner in einer freien Spalte, ohne Platz passiert nichts', () => {
  const s = fixture([{ id: 'zinnritter', col: 1, intent: { k: 'summon', id: 'aufziehsoldat' } }]);
  const { state, events } = move(s, { k: 'end' });
  assert.equal(state.fight.enemies.length, 2);
  const n = state.fight.enemies[1];
  assert.equal(n.id, 'aufziehsoldat');
  assert.ok([0, 2].includes(n.col));
  assert.ok(n.intent?.k, 'neuer Gegner hat eine Absicht');
  assert.ok(events.some((e) => e.e === 'summon'));
  const full = fixture([{ id: 'wachhund', col: 0, intent: { k: 'summon', id: 'motte' } }]);
  assert.equal(move(full, { k: 'end' }).state.fight.enemies.length, 1);
});

test('Wechseln: rückt auf Pip zu und tauscht mit dem Nachbarn', () => {
  const s = fixture([{ id: 'silberfischchen', col: 0, intent: { k: 'swap' } }, { id: 'motte', col: 1, intent: { k: 'armor', n: 1 } }], { col: 2 });
  const f = move(s, { k: 'end' }).state.fight;
  assert.deepEqual(f.enemies.map((e) => [e.id, e.col]), [['silberfischchen', 1], ['motte', 0]]);
});

test('Kleben: eine Seite zählt bis Kampfende als Leer', () => {
  const s = fixture([{ id: 'schnecke', col: 1, intent: { k: 'stick' } }]);
  const { state, events } = move(s, { k: 'end' });
  assert.equal(state.fight.stuck.length, 1);
  const ev = events.find((e) => e.e === 'stick');
  const [i, j] = state.fight.stuck[0].split(':').map(Number);
  assert.deepEqual([ev.die, ev.face], [i, j]);
  const d = state.fight.dice[i];
  if (d.face === j) assert.equal(d.k, 'empty');
  assert.notEqual(state.set[i][j].k, 'empty', 'Würfelsatz bleibt unverändert');
});

test('Stibitzen: Beutel verliert N, nie unter 0', () => {
  const s = fixture([{ id: 'motte', col: 1, intent: { k: 'steal', n: 4 } }]);
  s.fight.pouch = 6;
  assert.equal(move(s, { k: 'end' }).state.fight.pouch, 2);
  const t = fixture([{ id: 'motte', col: 1, intent: { k: 'steal', n: 4 } }]);
  t.fight.pouch = 1;
  assert.equal(move(t, { k: 'end' }).state.fight.pouch, 0);
});

test('Gift auf Pip: Schaden durch die Deckung, sinkt um 1; Kamille heilt es', () => {
  const s = fixture([{ id: 'egel', col: 1, intent: { k: 'venom', n: 3 } }]);
  s.fight.block = 10;
  const hp = s.hp;
  const a = move(s, { k: 'end' }).state;
  assert.equal(a.hp, hp - 3);
  assert.equal(a.fight.venom, 2);
  const k = fixture([{ id: 'egel', col: 1, intent: { k: 'armor', n: 1 } }], { role: 'kraeuterkundler' });
  k.fight.venom = 4;
  k.fight.pouch = 20;
  assert.equal(move(k, { k: 'trick', t: 'kamille' }).state.fight.venom, 0);
});

test('Kapitel 2 und 3: Bots spielen ohne Fehler zu Ende', async () => {
  const { default: plugin } = await import('../src/plugin/index.js');
  const { mulberry32 } = await import('../src/rules/random.js');
  for (const chapter of ['kraemerladen', 'kanalisation']) {
    for (const level of [1, 2]) {
      let s = plugin.setup({ options: plugin.options({ chapter, role: 'huscher' }), rng: mulberry32(level + 7) });
      assert.equal(s.chapter, chapter);
      let n = 0;
      while (plugin.activeSeats(s).length && n++ < 6000) {
        const out = plugin.move(s, 0, plugin.ai.choose(s, 0, level));
        assert.ok(!out.error, `${chapter} ${level}: ${out.error}`);
        s = out.state;
      }
      assert.ok(['won', 'lost'].includes(s.phase), `${chapter} ${level}: ${s.phase}`);
    }
  }
});
