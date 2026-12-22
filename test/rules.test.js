import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newRun, applyMove, legalMoves, threatAt, reachable, contentOf, enemyAt } from '../src/rules/rules.js';

const OPTS = { story: 'kleiner-wurf', role: 'nadelfechter', difficulty: 0, practice: true, daily: null };

/** Stand mit festen Würfeln und Gegnern für gezielte Tests. */
function fixture({ dice = [1, 2, 3, 4, 6], enemies, col = 1 } = {}) {
  const s = newRun(OPTS, 42);
  const f = s.fight;
  f.col = col;
  f.dice = dice.map((p) => ({ face: 0, k: 'num', p, at: null, trapped: false }));
  if (enemies) f.enemies = enemies.map((e, uid) => ({ uid, w: 1, block: 0, lurk: false, poison: 0, step: 0, max: e.hp, ...e }));
  return s;
}
const enemy = (col, intent, hp = 10, id = 'kakerlake') => ({ id, col, hp, intent });
const move = (s, m) => applyMove(s, m);

test('Neuer Streifzug: 5 Würfel, Figur in der Mitte, Absichten gesetzt', () => {
  const s = newRun(OPTS, 1);
  assert.equal(s.fight.dice.length, 5);
  assert.equal(s.fight.col, 1);
  assert.equal(s.hp, 32);
  for (const d of s.fight.dice) assert.ok(d.p >= 1 && d.p <= 6);
  for (const e of s.fight.enemies) assert.ok(e.intent?.k);
});

test('Gleicher Startwert ergibt denselben Stand', () => {
  assert.deepEqual(newRun(OPTS, 7), newRun(OPTS, 7));
  assert.notDeepEqual(newRun(OPTS, 7).fight.dice, newRun(OPTS, 8).fight.dice);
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
  const s = newRun(OPTS, 3);
  const a = move(s, { k: 'place', d: 0, f: 'trick' }).state;
  const b = move(a, { k: 'reroll' }).state;
  assert.equal(b.fight.dice[0].p, a.fight.dice[0].p);
  assert.equal(b.fight.dice[0].at, 'trick');
  assert.throws(() => move(b, { k: 'reroll' }), { code: 'no_reroll' });
});

test('Würfe hängen nicht von den Zügen davor ab', () => {
  const s = newRun(OPTS, 5);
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

test('Kampf gewonnen: Heilung, dann nächster Kampf mit „next“', () => {
  const s = fixture({ dice: [6, 6, 6, 6, 6], enemies: [enemy(1, { k: 'strike', n: 3 }, 6)] });
  s.hp = 10;
  const { state, events } = move(s, { k: 'place', d: 0, f: 'atk' });
  assert.equal(state.phase, 'cleared');
  assert.ok(events.some((e) => e.e === 'cleared' && e.heal === 10));
  assert.throws(() => move(state, { k: 'end' }), { code: 'bad_phase' });
  const next = move(state, { k: 'next' }).state;
  assert.equal(next.fightNo, 1);
  assert.equal(next.phase, 'fight');
  assert.equal(next.fight.enemies.length, 2);
});

test('Letzter Kampf gewonnen: Streifzug gewonnen mit Punkten', () => {
  const s = fixture({ dice: [6, 6, 6, 6, 6], enemies: [enemy(1, { k: 'strike', n: 3 }, 6)] });
  s.fightNo = 3;
  const { state } = move(s, { k: 'place', d: 0, f: 'atk' });
  assert.equal(state.phase, 'won');
  assert.equal(state.score, 100 + 500 + 32 * 10);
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
    const s = newRun(OPTS, seed);
    for (const m of legalMoves(s)) assert.doesNotThrow(() => move(s, m), JSON.stringify(m));
    assert.ok(enemyAt(s.fight, 1) || legalMoves(s).every((m) => m.f !== 'atk'));
  }
});
