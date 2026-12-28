// Paket 5: Hieb trifft nur einzelne Spalten, Bewegen zählt im Endkampf, Einsteiger scheitern in Kapitel 2 nicht mehr fast immer.
// Die Startwerte sind fest, die Quoten also bei jedem Lauf gleich.
import test from 'node:test';
import assert from 'node:assert/strict';
import plugin from '../src/plugin/index.js';
import { LocalRoom } from '../node_modules/truegames-core/src/client/local-room.js';
import { threatAt, RULES } from '../src/rules/rules.js';
import { dailySeed } from '../src/rules/daily.js';
import { mulberry32 } from '../src/rules/random.js';
import { STORIES, DEFAULT_STORY } from '../src/content/index.js';

const C = STORIES[DEFAULT_STORY];
const foe = (over) => ({ uid: 0, id: 'mauz', col: 0, w: 3, hp: 9, max: 9, block: 0, step: 0, scale: 1, lurk: false, poison: 0, ...over });
const dangers = (e) => [0, 1, 2].map((col) => threatAt({ enemies: [e], lure: null, pepper: 0 }, col));

test('Hieb trifft nur seine Spalten, Lauern verdoppelt ihn', () => {
  assert.deepEqual(dangers(foe({ intent: { k: 'swipe', n: 10, cols: [0, 1] } })), [10, 10, 0]);
  assert.deepEqual(dangers(foe({ intent: { k: 'swipe', n: 10, cols: [0, 2] }, lurk: true })), [20, 0, 20]);
  assert.deepEqual(dangers(foe({ intent: { k: 'swipe', n: 10, cols: [1] }, col: 1, w: 2 })), [0, 0, 10]);
});

test('Jeder Endwächter hat zwei verschiedene Hiebe', () => {
  for (const ch of C.chapters) {
    const g = C.enemies.find((e) => e.id === ch.sections.at(-1).guardian[0].id);
    const swipes = g.pattern.filter((p) => p.k === 'swipe').map((p) => String(p.cols));
    assert.ok(new Set(swipes).size >= 2, g.id);
  }
});

/** Quote und Anteil Bewegung im Endkampf. */
function run(chapter, role, level, runs) {
  const options = plugin.options({ chapter, role, rules: RULES });
  let won = 0;
  let placed = 0;
  let moved = 0;
  for (let i = 1; i <= runs; i++) {
    let s = plugin.setup({ options, rng: mulberry32(i) });
    while (plugin.activeSeats(s).length) {
      const m = plugin.ai.choose(s, 0, level);
      if (s.phase === 'fight' && s.section === 2 && s.node.type === 'guardian' && m.k === 'place') {
        placed++;
        if (m.f === 'mov') moved++;
      }
      s = plugin.move(s, 0, m).state;
    }
    if (s.phase === 'won') won++;
  }
  return { rate: won / runs, moves: moved / placed };
}

test('Einsteiger-Bot: Kapitel 2 und 3 sind schwerer als Kapitel 1, aber zu schaffen', () => {
  const mean = (chapter) => C.roles.reduce((sum, r) => sum + run(chapter, r.id, 1, 60).rate, 0) / C.roles.length;
  const [one, two, three] = C.chapters.map((ch) => mean(ch.id));
  assert.ok(one >= 0.2 && one <= 0.4, `Kapitel 1: ${one}`);
  for (const [n, x] of [[2, two], [3, three]]) assert.ok(x >= 0.07 && x < one, `Kapitel ${n}: ${x}`);
});

test('Planer-Bot bewegt sich im Endkampf', () => {
  for (const ch of C.chapters) {
    const { moves } = run(ch.id, 'nadelfechter', 2, 6);
    assert.ok(moves >= 0.04, `${ch.id}: ${moves}`);
  }
});

test('Spielstand einer anderen Version geht genau am gespeicherten Stand weiter', () => {
  const room = LocalRoom.create(plugin, { options: { chapter: 'schenke' }, seats: [{ kind: 'here', name: 'Pip' }], seed: 3 }, {});
  while (room.state.phase !== 'fight') room.move(0, plugin.ai.choose(room.state, 0, 2));
  const snap = JSON.parse(JSON.stringify(room.snapshot()));
  snap.plugin.version = '0.11.0';
  // Als hätte der Gegner damals andere Werte und noch einen Begleiter gehabt.
  snap.state.fight.enemies = [{ ...snap.state.fight.enemies[0], hp: 77, max: 99 }, { ...snap.state.fight.enemies[0], uid: 9, col: 0 }];
  const back = LocalRoom.restore(plugin, snap, {});
  assert.deepEqual(back.state, snap.state);
  for (let i = 0; i < 40 && !back.result; i++) {
    assert.ok(!back.move(0, plugin.ai.choose(back.state, 0, 2)));
    if (i % 5 === 0) assert.deepEqual(LocalRoom.restore(plugin, JSON.parse(JSON.stringify(back.snapshot())), {}).state, back.state);
  }
});

test('Täglicher Streifzug: Einsteiger-Bot schafft 20 bis 40 %', () => {
  let won = 0;
  const days = 240;
  for (let i = 0; i < days; i++) {
    const date = new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10);
    let s = plugin.setup({ options: plugin.options({ daily: { date, seed: dailySeed(date) }, rules: RULES }), rng: mulberry32(1) });
    while (plugin.activeSeats(s).length) s = plugin.move(s, 0, plugin.ai.choose(s, 0, 1)).state;
    if (s.phase === 'won') won++;
  }
  assert.ok(won / days >= 0.2 && won / days <= 0.4, `${won} von ${days}`);
});
