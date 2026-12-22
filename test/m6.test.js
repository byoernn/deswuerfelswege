// Nach M6: Huscher schüttelt Gift ab, Wirbel trifft breite Gegner pro Spalte.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newRun, applyMove, contentOf } from '../src/rules/rules.js';
import { startFight } from '../src/rules/fight.js';

const OPTS = { story: 'kleiner-wurf', chapter: 'kanalisation', role: 'huscher', difficulty: 0, practice: false, daily: null };

function fixture(enemies, { col = 1, role = 'huscher' } = {}) {
  const s = newRun({ ...OPTS, role }, 42);
  startFight(contentOf(s), s, enemies.map((e) => ({ id: e.id, col: e.col })), 1);
  Object.assign(s, { phase: 'fight', node: { type: 'fight', row: 0, i: 0 }, pos: { row: 0, i: 0 } });
  s.fight.col = col;
  s.fight.enemies.forEach((e, i) => Object.assign(e, { hp: 60, max: 60, intent: enemies[i].intent }));
  s.fight.dice.forEach((d) => Object.assign(d, { p: 3, k: 'num', at: null }));
  return s;
}

test('Huscher: Bewegung senkt Gift auf der Figur um 1, andere Rollen nicht', () => {
  let s = fixture([{ id: 'egel', col: 0, intent: { k: 'strike', n: 1 } }]);
  s.fight.venom = 3;
  s = applyMove(s, { k: 'place', d: 0, f: 'mov', to: 2 }).state;
  assert.equal(s.fight.venom, 2);
  let n = fixture([{ id: 'egel', col: 0, intent: { k: 'strike', n: 1 } }], { role: 'nadelfechter' });
  n.fight.venom = 3;
  n = applyMove(n, { k: 'place', d: 0, f: 'mov', to: 2 }).state;
  assert.equal(n.fight.venom, 3);
});

test('Wirbel: breiter Gegner nimmt Schaden pro besuchter Spalte', () => {
  let s = fixture([{ id: 'krebs', col: 0, intent: { k: 'strike', n: 1 } }]);
  s.fight.pouch = 20;
  s = applyMove(s, { k: 'place', d: 0, f: 'mov', to: 0 }).state;
  assert.deepEqual([...s.fight.visited].sort(), [0, 1]);
  const before = s.fight.enemies[0].hp;
  s = applyMove(s, { k: 'trick', t: 'wirbel' }).state;
  assert.equal(before - s.fight.enemies[0].hp, 10);
});
