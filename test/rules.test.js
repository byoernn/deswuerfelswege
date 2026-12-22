import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newRun, applyMove, legalMoves, threatAt, reachable, contentOf, enemyAt } from '../src/rules/rules.js';
import { startFight } from '../src/rules/fight.js';

const OPTS = { story: 'kleiner-wurf', chapter: 'schenke', role: 'nadelfechter', difficulty: 0, practice: false, daily: null };

/** Stand mitten im Kampf mit festen Würfeln und Gegnern für gezielte Tests. */
function fixture({ dice = [1, 2, 3, 4, 6], enemies, col = 1, kinds = [] } = {}) {
  const s = newRun(OPTS, 42);
  startFight(contentOf(s), s, [{ id: 'kakerlake', col: 1 }], 1);
  s.phase = 'fight';
  s.node = { type: 'fight', row: 0, i: 0 };
  s.pos = { row: 0, i: 0 };
  const f = s.fight;
  f.col = col;
  f.dice = dice.map((p, i) => ({ face: 0, k: kinds[i] || 'num', p, at: null, trapped: false }));
  if (enemies) f.enemies = enemies.map((e, uid) => ({ uid, w: 1, block: 0, lurk: false, poison: 0, step: 0, max: e.hp, ...e }));
  return s;
}
const enemy = (col, intent, hp = 10, id = 'kakerlake') => ({ id, col, hp, intent });
const move = (s, m) => applyMove(s, m);

/** Neuer Streifzug und erster Kampfknoten. */
function firstFight(seed) {
  return applyMove(newRun(OPTS, seed), { k: 'path', n: 0 }).state;
}

test('Neuer Streifzug beginnt auf dem Weg, erster Knoten ist ein Kampf', () => {
  const s = newRun(OPTS, 1);
  assert.equal(s.phase, 'map');
  assert.equal(s.hp, 32);
  assert.deepEqual(legalMoves(s), [{ k: 'path', n: 0 }, { k: 'path', n: 1 }, { k: 'path', n: 2 }]);
  const a = firstFight(1);
  assert.equal(a.phase, 'fight');
  assert.equal(a.fight.dice.length, 5);
  assert.equal(a.fight.col, 1);
  for (const d of a.fight.dice) assert.ok(d.p >= 1 && d.p <= 6);
  for (const e of a.fight.enemies) assert.ok(e.intent?.k);
});

test('Gleicher Startwert ergibt denselben Stand', () => {
  assert.deepEqual(firstFight(7), firstFight(7));
  assert.notDeepEqual(firstFight(7).fight.dice, firstFight(8).fight.dice);
});

test('Angriff: Schaden am Gegner in der eigenen Spalte, Deckung des Gegners zuerst', () => {
  const s = fixture({ enemies: [{ ...enemy(1, { k: 'strike', n: 3 }, 10), block: 2 }] });
  const { state, events } = move(s, { k: 'place', d: 4, f: 'atk' });
  assert.equal(state.fight.enemies[0].hp, 6);
  assert.equal(state.fight.enemies[0].block, 0);
  assert.equal(state.fight.dice[4].at, 'atk');
  assert.ok(events.some((e) => e.e === 'hit' && e.blocked === 2));
  assert.equal(s.fight.enemies[0].hp, 10, 'Eingabestand bleibt unverändert');
});

test('Angriff ohne Gegner in der Spalte ist ungültig', () => {
  const s = fixture({ enemies: [enemy(0, { k: 'strike', n: 3 })] });
  assert.throws(() => move(s, { k: 'place', d: 0, f: 'atk' }), { code: 'no_target' });
});

test('Ein abgelegter Würfel lässt sich nicht noch einmal ablegen', () => {
  const s = fixture({ enemies: [enemy(1, { k: 'strike', n: 3 }, 50)] });
  const a = move(s, { k: 'place', d: 0, f: 'def' }).state;
  assert.throws(() => move(a, { k: 'place', d: 0, f: 'def' }), { code: 'die_used' });
});

test('Bewegung: 1 Spalte, ab 5 Augen 2 Spalten', () => {
  const c = contentOf(newRun(OPTS, 1));
  assert.deepEqual(reachable(c, 0, 4), [1]);
  assert.deepEqual(reachable(c, 0, 5), [1, 2]);
  assert.deepEqual(reachable(c, 1, 1), [0, 2]);
  const s = fixture({ col: 0, enemies: [enemy(2, { k: 'strike', n: 3 })] });
  assert.throws(() => move(s, { k: 'place', d: 0, f: 'mov', to: 2 }), { code: 'bad_column' });
  assert.equal(move(s, { k: 'place', d: 4, f: 'mov', to: 2 }).state.fight.col, 2);
});

test('Ausweichen: Schlag trifft nur die eigene Spalte, Zielen trifft überall', () => {
  const f = fixture({ enemies: [enemy(0, { k: 'strike', n: 5 }), enemy(2, { k: 'aim', n: 3 })] }).fight;
  assert.equal(threatAt(f, 0), 8);
  assert.equal(threatAt(f, 1), 3);
  const s = fixture({ col: 0, enemies: [enemy(0, { k: 'strike', n: 5 }), enemy(2, { k: 'aim', n: 3 })] });
  const a = move(s, { k: 'place', d: 0, f: 'mov', to: 1 }).state;
  const b = move(a, { k: 'end' }).state;
  assert.equal(b.hp, 32 - 3);
});

test('Deckung fängt Schaden ab und verfällt am Zugende', () => {
  const s = fixture({ enemies: [enemy(1, { k: 'strike', n: 5 }, 50)] });
  const a = move(s, { k: 'place', d: 3, f: 'def' }).state;
  assert.equal(a.fight.block, 4);
  const b = move(a, { k: 'end' }).state;
  assert.equal(b.hp, 31);
  assert.equal(b.fight.block, 0);
});

test('Seitenhieb trifft die Nachbarspalten, nicht die eigene', () => {
  const f = fixture({ enemies: [enemy(1, { k: 'side', n: 4 })] }).fight;
  assert.deepEqual([0, 1, 2].map((c) => threatAt(f, c)), [4, 0, 4]);
});

test('Fegen trifft alle Spalten', () => {
  const f = fixture({ enemies: [enemy(0, { k: 'sweep', n: 2 })] }).fight;
  assert.deepEqual([0, 1, 2].map((c) => threatAt(f, c)), [2, 2, 2]);
});

test('Lauern verdoppelt den nächsten Angriff', () => {
  const s = fixture({ enemies: [enemy(1, { k: 'lurk' }, 50, 'mausefalle')] });
  const a = move(s, { k: 'end' }).state;
  assert.equal(a.fight.enemies[0].lurk, true);
  a.fight.enemies[0].intent = { k: 'strike', n: 4 };
  assert.equal(threatAt(a.fight, 1), 8);
  const b = move(a, { k: 'end' }).state;
  assert.equal(b.hp, 32 - 8);
  assert.equal(b.fight.enemies[0].lurk, false);
});

test('Panzern gibt dem Gegner Deckung bis zu seinem nächsten Zug', () => {
  const s = fixture({ enemies: [enemy(1, { k: 'armor', n: 6 }, 50, 'holzwurm')] });
  const a = move(s, { k: 'end' }).state;
  assert.equal(a.fight.enemies[0].block, 6);
  a.fight.dice[4].p = 6;
  const b = move(a, { k: 'place', d: 4, f: 'atk' }).state;
  assert.equal(b.fight.enemies[0].hp, 50);
});

test('Netz: im nächsten Zug ist ein Würfel gefangen und nur auf Bewegung nutzbar', () => {
  const s = fixture({ enemies: [enemy(1, { k: 'web' }, 50, 'kellerspinne')] });
  const a = move(s, { k: 'end' }).state;
  const i = a.fight.dice.findIndex((d) => d.trapped);
  assert.ok(i >= 0);
  assert.throws(() => move(a, { k: 'place', d: i, f: 'def' }), { code: 'die_trapped' });
  assert.equal(move(a, { k: 'place', d: i, f: 'mov', to: 0 }).state.fight.col, 0);
});

test('Neu würfeln: einmal pro Zug, abgelegte Würfel bleiben', () => {
  const s = firstFight(3);
  const a = move(s, { k: 'place', d: 0, f: 'trick' }).state;
  const b = move(a, { k: 'reroll' }).state;
  assert.equal(b.fight.dice[0].p, a.fight.dice[0].p);
  assert.equal(b.fight.dice[0].at, 'trick');
  assert.throws(() => move(b, { k: 'reroll' }), { code: 'no_reroll' });
});

test('Würfe hängen nicht von den Zügen davor ab', () => {
  const s = firstFight(5);
  const viaPouch = move(move(s, { k: 'place', d: 0, f: 'trick' }).state, { k: 'end' }).state;
  const direct = move(s, { k: 'end' }).state;
  assert.deepEqual(viaPouch.fight.dice.map((d) => d.p), direct.fight.dice.map((d) => d.p));
});

test('Beutel und Kniffe des Nadelfechters', () => {
  let s = fixture({ dice: [6, 6, 6, 6, 6], enemies: [enemy(0, { k: 'strike', n: 1 }, 20), enemy(1, { k: 'strike', n: 1 }, 30)] });
  assert.throws(() => move(s, { k: 'trick', t: 'nadelstich', col: 0 }), { code: 'pouch_low' });
  for (let d = 0; d < 4; d++) s = move(s, { k: 'place', d, f: 'trick' }).state;
  assert.equal(s.fight.pouch, 20, 'Beutel höchstens 20');
  s = move(s, { k: 'trick', t: 'nadelstich', col: 0 }).state;
  assert.equal(s.fight.enemies.find((e) => e.col === 0).hp, 12);
  assert.equal(s.fight.pouch, 13);
  assert.throws(() => move(s, { k: 'trick', t: 'brotkrume' }), { code: 'full_life' });
  assert.throws(() => move(s, { k: 'trick', t: 'nadelstich', col: 2 }), { code: 'no_target' });
  s = { ...s, fight: { ...s.fight, pouch: 14 } };
  s = move(s, { k: 'trick', t: 'ausfall' }).state;
  s = move(s, { k: 'place', d: 4, f: 'atk' }).state;
  assert.equal(s.fight.enemies.find((e) => e.col === 1).hp, 30 - 18);
  assert.equal(s.fight.mult, 1);
});

test('Kampf gewonnen: Belohnung wählen und aufkleben', () => {
  const s = fixture({ dice: [6, 6, 6, 6, 6], enemies: [enemy(1, { k: 'strike', n: 3 }, 6)] });
  const { state, events } = move(s, { k: 'place', d: 0, f: 'atk' });
  assert.equal(state.phase, 'reward');
  assert.ok(events.some((e) => e.e === 'cleared'));
  assert.equal(state.reward.offers.length, 3);
  assert.throws(() => move(state, { k: 'stick', die: 0, face: 0 }), { code: 'no_offer' });
  const picked = move(state, { k: 'pick', i: 1 }).state;
  const done = move(picked, { k: 'stick', die: 2, face: 0 }).state;
  assert.deepEqual(done.set[2][0], state.reward.offers[1]);
  assert.equal(done.phase, 'map');
  assert.equal(done.reward, null);
});

test('Belohnung liegen lassen heilt 3 Leben', () => {
  const s = fixture({ dice: [6, 6, 6, 6, 6], enemies: [enemy(1, { k: 'strike', n: 3 }, 6)] });
  s.hp = 20;
  const r = move(s, { k: 'place', d: 0, f: 'atk' }).state;
  const done = move(r, { k: 'skip' }).state;
  assert.equal(done.hp, 23);
  assert.equal(done.phase, 'map');
});

test('Wächter besiegt: Heilung, nächster Abschnitt mit neuem Weg', () => {
  const s = fixture({ dice: [6, 6, 6, 6, 6], enemies: [enemy(1, { k: 'strike', n: 3 }, 6, 'fassspinne')] });
  s.node = { type: 'guardian', row: 4, i: 0 };
  s.pos = { row: 4, i: 0 };
  s.hp = 10;
  const r = move(s, { k: 'place', d: 0, f: 'atk' }).state;
  assert.equal(r.guardians, 1);
  assert.equal(r.hp, 20);
  const next = move(r, { k: 'skip' }).state;
  assert.equal(next.section, 1);
  assert.equal(next.pos, null);
  assert.equal(next.phase, 'map');
  assert.notDeepEqual(next.map, s.map);
});

test('Letzter Wächter besiegt: Streifzug gewonnen mit Punkten', () => {
  const s = fixture({ dice: [6, 6, 6, 6, 6], enemies: [enemy(1, { k: 'strike', n: 3 }, 6, 'mauz')] });
  s.node = { type: 'guardian', row: 4, i: 0 };
  s.section = 2;
  s.score = 0;
  s.turns = 60;
  const r = move(s, { k: 'place', d: 0, f: 'atk' }).state;
  const won = move(r, { k: 'skip' }).state;
  assert.equal(won.phase, 'won');
  assert.equal(won.score, 500 + 1000 + 32 * 10 + 10 * 5);
  assert.deepEqual(legalMoves(won), []);
});

test('Weg: 4 Reihen und Wächter, jeder Knoten erreichbar und mit Nachfolger', () => {
  for (let seed = 1; seed < 40; seed++) {
    const { map } = newRun(OPTS, seed);
    assert.equal(map.rows.length, 5);
    assert.equal(map.rows[4][0].type, 'guardian');
    assert.ok(map.rows[0].every((n) => n.type === 'fight'));
    assert.ok(map.rows[1].every((n) => n.type !== 'elite'));
    for (let r = 0; r < 4; r++) {
      for (const n of map.rows[r]) assert.ok(n.next.length > 0 && n.next.every((j) => map.rows[r + 1][j]));
      map.rows[r + 1].forEach((_, j) => assert.ok(map.rows[r].some((n) => n.next.includes(j)), `Reihe ${r + 1}, Knoten ${j}`));
    }
  }
});

test('Weg: nur verbundene Knoten wählbar; Vorratsstelle heilt', () => {
  let s = newRun(OPTS, 11);
  assert.throws(() => move(s, { k: 'path', n: 9 }), { code: 'bad_node' });
  s = { ...s, phase: 'map', pos: { row: 0, i: 0 }, hp: 10, map: { rows: [[{ lane: 0, type: 'fight', next: [0] }], [{ lane: 0, type: 'supply', next: [0] }, { lane: 2, type: 'bench', next: [0] }], ...s.map.rows.slice(2)] } };
  assert.throws(() => move(s, { k: 'path', n: 1 }), { code: 'bad_node' });
  const t = move(s, { k: 'path', n: 0 }).state;
  assert.equal(t.hp, 20);
  assert.equal(t.phase, 'map');
  assert.equal(t.nodes, 1);
});

test('Werkbank: verbessern, abschleifen, tauschen, weitergehen', () => {
  const s = { ...newRun(OPTS, 3), phase: 'bench' };
  assert.equal(move(s, { k: 'bench', op: 'up', die: 0, face: 0 }).state.set[0][0].p, 2);
  assert.throws(() => move(s, { k: 'bench', op: 'up', die: 0, face: 5 }), { code: 'face_max' });
  assert.deepEqual(move(s, { k: 'bench', op: 'sand', die: 0, face: 5 }).state.set[0][5], { k: 'num', p: 3 });
  const sw = move(s, { k: 'bench', op: 'swap', a: [0, 0], b: [1, 5] }).state;
  assert.equal(sw.set[0][0].p, 6);
  assert.equal(sw.set[1][5].p, 1);
  assert.throws(() => move(s, { k: 'bench', op: 'swap', a: [0, 0], b: [0, 5] }), { code: 'bad_face' });
  assert.equal(move(s, { k: 'bench', op: 'leave' }).state.phase, 'map');
});

test('Seitenarten: Gift, Funke, Anker, Sprung, Flicken, Doppelt, Fegen', () => {
  const foes = () => [enemy(0, { k: 'strike', n: 1 }, 30), enemy(1, { k: 'strike', n: 1 }, 30)];
  let s = fixture({ dice: [3, 4, 4, 3, 5], kinds: ['poison', 'spark', 'anchor', 'jump', 'sweep'], enemies: foes() });
  s = move(s, { k: 'place', d: 0, f: 'atk' }).state;
  assert.equal(s.fight.enemies[1].poison, 3);
  s = move(s, { k: 'place', d: 1, f: 'trick' }).state;
  assert.equal(s.fight.pouch, 8, 'Funke zählt doppelt');
  s = move(s, { k: 'place', d: 2, f: 'def' }).state;
  assert.equal(s.fight.anchor, 4);
  s = move(s, { k: 'place', d: 4, f: 'atk' }).state;
  assert.deepEqual(s.fight.enemies.map((e) => e.hp), [27, 24], 'Fegen trifft alle mit halben Augen');
  s = move(s, { k: 'place', d: 3, f: 'mov', to: 0 }).state;
  assert.equal(s.fight.col, 0);
  const after = move(s, { k: 'end' }).state;
  assert.equal(after.fight.block, 4, 'Anker: Deckung bleibt einen Zug länger');
  assert.equal(after.fight.enemies[1].hp, 21, 'Gift wirkt am Ende des Gegnerzugs');
  assert.equal(after.fight.enemies[1].poison, 2);

  let j = fixture({ col: 0, dice: [3, 3, 4, 1, 1], kinds: ['jump', 'patch', 'double'], enemies: [enemy(2, { k: 'strike', n: 1 }, 30)] });
  j.hp = 20;
  j = move(j, { k: 'place', d: 0, f: 'mov', to: 2 }).state;
  assert.equal(j.fight.col, 2, 'Sprung erreicht jede Spalte');
  j = move(j, { k: 'place', d: 1, f: 'def' }).state;
  assert.equal(j.hp, 23, 'Flicken heilt statt Deckung');
  assert.equal(j.fight.block, 0);
  j = move(j, { k: 'place', d: 2, f: 'atk' }).state;
  assert.equal(j.fight.enemies[0].hp, 22, 'Doppelt wirkt zweimal');
});

test('Breiter Wächter: Angriff aus jeder belegten Spalte, Schlag trifft alle belegten Spalten', () => {
  const s = fixture({ enemies: [{ ...enemy(0, { k: 'strike', n: 5 }, 50, 'fassspinne'), w: 2 }] });
  assert.ok(enemyAt(s.fight, 1));
  assert.deepEqual([0, 1, 2].map((c) => threatAt(s.fight, c)), [5, 5, 0]);
  assert.equal(move(s, { k: 'place', d: 4, f: 'atk' }).state.fight.enemies[0].hp, 44);
});

test('Leben auf 0: Streifzug verloren', () => {
  const s = fixture({ enemies: [enemy(1, { k: 'strike', n: 99 }, 50)] });
  const { state } = move(s, { k: 'end' });
  assert.equal(state.phase, 'lost');
  assert.equal(state.hp, 0);
  assert.deepEqual(legalMoves(state), []);
});

test('legalMoves liefert nur gültige Züge', () => {
  for (let seed = 1; seed < 30; seed++) {
    const s = firstFight(seed);
    for (const m of legalMoves(s)) assert.doesNotThrow(() => move(s, m), JSON.stringify(m));
    assert.ok(enemyAt(s.fight, 1) || legalMoves(s).every((m) => m.f !== 'atk'));
  }
});
