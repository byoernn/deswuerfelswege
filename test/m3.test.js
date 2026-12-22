// Regeln aus M3: neue Seitenarten, Rollen, Fundstücke, Ereignisse, Schwierigkeit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newRun, applyMove, legalMoves, contentOf, threatAt } from '../src/rules/rules.js';
import { startFight } from '../src/rules/fight.js';

const OPTS = { story: 'kleiner-wurf', chapter: 'schenke', role: 'nadelfechter', difficulty: 0, practice: false, daily: null };
const move = (s, m) => applyMove(s, m).state;
const enemy = (col, intent, hp = 30, id = 'kakerlake') => ({ id, col, hp, intent });

/** Stand mitten im Kampf mit festen Würfeln, Gegnern, Rolle und Fundstücken. */
function fixture({ dice = [1, 2, 3, 4, 6], kinds = [], enemies, col = 1, role = 'nadelfechter', relics = [], difficulty = 0 } = {}) {
  const s = newRun({ ...OPTS, role, difficulty }, 42);
  s.relics = relics;
  startFight(contentOf(s), s, [{ id: 'kakerlake', col: 1 }], 1);
  s.phase = 'fight';
  s.node = { type: 'fight', row: 0, i: 0 };
  s.pos = { row: 0, i: 0 };
  const f = s.fight;
  f.col = col;
  f.dice = dice.map((p, i) => ({ face: 0, k: kinds[i] || 'num', p, at: null, trapped: false, echoed: false }));
  if (enemies) f.enemies = enemies.map((e, uid) => ({ uid, w: 1, block: 0, lurk: false, poison: 0, step: 0, max: e.hp, scale: 1, ...e }));
  return s;
}

test('Spiegel übernimmt den letzten Würfel, als erster zählt er 1', () => {
  let s = fixture({ dice: [1, 5, 1, 1, 1], kinds: ['mirror', 'num', 'mirror'], enemies: [enemy(1, { k: 'strike', n: 1 })] });
  s = move(s, { k: 'place', d: 0, f: 'trick' });
  assert.equal(s.fight.pouch, 1);
  s = move(s, { k: 'place', d: 1, f: 'trick' });
  s = move(s, { k: 'place', d: 2, f: 'atk' });
  assert.equal(s.fight.enemies[0].hp, 25);
});

test('Kette hebt jeden weiteren Würfel im Zug um 1', () => {
  let s = fixture({ dice: [2, 3, 4, 1, 1], kinds: ['chain', 'chain'], enemies: [enemy(1, { k: 'strike', n: 1 })] });
  s = move(s, { k: 'place', d: 0, f: 'atk' });
  s = move(s, { k: 'place', d: 1, f: 'atk' });
  s = move(s, { k: 'place', d: 2, f: 'atk' });
  assert.equal(s.fight.enemies[0].hp, 30 - 2 - 4 - 6);
});

test('Joker: Augen nach Wahl, ohne Wahl kein Zug', () => {
  const s = fixture({ dice: [6, 1, 1, 1, 1], kinds: ['joker'], enemies: [enemy(1, { k: 'strike', n: 1 })] });
  assert.throws(() => move(s, { k: 'place', d: 0, f: 'atk' }), { code: 'need_joker' });
  assert.equal(move(s, { k: 'place', d: 0, f: 'atk', joker: 4 }).fight.enemies[0].hp, 26);
  assert.ok(legalMoves(s).some((m) => m.d === 0 && m.joker === 6));
});

test('Echo kommt einmal neu gewürfelt zurück', () => {
  const s = fixture({ dice: [3, 1, 1, 1, 1], kinds: ['echo'], enemies: [enemy(1, { k: 'strike', n: 1 })] });
  const { state, events } = applyMove(s, { k: 'place', d: 0, f: 'trick' });
  assert.equal(state.fight.pouch, 3);
  assert.equal(state.fight.dice[0].at, null);
  assert.equal(state.fight.dice[0].echoed, true);
  assert.ok(events.some((e) => e.e === 'echo'));
  const again = move(state, { k: 'place', d: 0, f: 'trick' });
  assert.equal(again.fight.dice[0].at, 'trick', 'Echo wirkt nur einmal pro Zug');
});

test('Knopfträger: ein Viertel der Deckung bleibt, Rempeln schadet in Höhe der Deckung', () => {
  let s = fixture({ role: 'knopftraeger', dice: [6, 6, 4, 1, 1], enemies: [enemy(1, { k: 'armor', n: 1 })] });
  s.fight.pouch = 20;
  s = move(s, { k: 'place', d: 0, f: 'def' });
  s = move(s, { k: 'place', d: 1, f: 'def' });
  s = move(s, { k: 'trick', t: 'rempeln' });
  assert.equal(s.fight.enemies[0].hp, 18);
  s = move(s, { k: 'end' });
  assert.equal(s.fight.block, 3);
});

test('Huscher: Bewegung gibt Deckung, Wirbel trifft besuchte Spalten, Schattensprung weicht aus', () => {
  let s = fixture({ role: 'huscher', dice: [1, 1, 3, 3, 3], enemies: [enemy(0, { k: 'aim', n: 9 }), enemy(1, { k: 'strike', n: 4 }), enemy(2, { k: 'strike', n: 4 })] });
  s.fight.pouch = 20;
  s = move(s, { k: 'place', d: 0, f: 'mov', to: 0 });
  assert.equal(s.fight.block, 2);
  s = move(s, { k: 'trick', t: 'wirbel' });
  assert.deepEqual(s.fight.enemies.map((e) => e.hp), [25, 25, 30]);
  s = move(s, { k: 'trick', t: 'pfefferkorn' });
  assert.equal(threatAt(s.fight, 0), 7);
  assert.throws(() => move(s, { k: 'trick', t: 'schattensprung' }), { code: 'pouch_low' });
  s.fight.pouch = 20;
  s = move(s, { k: 'trick', t: 'schattensprung' });
  const out = applyMove(s, { k: 'end' });
  assert.ok(out.events.some((e) => e.e === 'dodge'));
  assert.equal(out.state.hp, s.hp);
});

test('Knopfträger: Köder lenkt Zielen in die Mitte', () => {
  let s = fixture({ role: 'knopftraeger', col: 0, enemies: [enemy(2, { k: 'aim', n: 8 })] });
  s.fight.pouch = 20;
  assert.equal(threatAt(s.fight, 0), 8);
  s = move(s, { k: 'trick', t: 'koeder' });
  assert.deepEqual([0, 1, 2].map((c) => threatAt(s.fight, c)), [0, 8, 0]);
});

test('Kräuterkundler: Brennnessel, Bittertee, Gift sinkt nur in jedem zweiten Zug', () => {
  let s = fixture({ role: 'kraeuterkundler', enemies: [enemy(0, { k: 'armor', n: 1 }), enemy(2, { k: 'armor', n: 1 })] });
  s.fight.pouch = 20;
  assert.throws(() => move(s, { k: 'trick', t: 'bittertee' }), { code: 'no_poison' });
  s = move(s, { k: 'trick', t: 'brennnessel' });
  s.fight.pouch = 20;
  s = move(s, { k: 'trick', t: 'bittertee' });
  assert.deepEqual(s.fight.enemies.map((e) => e.poison), [6, 6]);
  s = move(s, { k: 'end' });
  assert.deepEqual(s.fight.enemies.map((e) => [e.hp, e.poison]), [[24, 6], [24, 6]], 'Zug 1: Gift bleibt');
  s = move(s, { k: 'end' });
  assert.deepEqual(s.fight.enemies.map((e) => [e.hp, e.poison]), [[18, 5], [18, 5]], 'Zug 2: Gift sinkt');
});

test('Fundstücke wirken: Glasperle, Giftbeere, Glasscherbe, Nadelöhr, Fingerhut', () => {
  const c = contentOf(newRun(OPTS, 1));
  const s = newRun(OPTS, 1);
  s.relics = ['glasperle', 'fingerhut', 'brotkanten'];
  startFight(c, s, [{ id: 'kakerlake', col: 1 }], 1);
  assert.equal(s.fight.rerolls, 2);
  assert.equal(s.fight.block, 4);
  assert.equal(s.fight.pouch, 5);
  let t = fixture({ dice: [3, 6, 1, 1, 1], kinds: ['poison'], relics: ['giftbeere', 'glasscherbe', 'nadeloehr'], enemies: [enemy(1, { k: 'strike', n: 1 }, 10)] });
  t = move(t, { k: 'place', d: 0, f: 'atk' });
  assert.deepEqual([t.fight.enemies[0].hp, t.fight.enemies[0].poison], [6, 4]);
  t = move(t, { k: 'place', d: 1, f: 'atk' });
  assert.equal(t.phase, 'reward', 'Gegner verscheucht');
  const u = fixture({ relics: ['nadeloehr'], enemies: [enemy(1, { k: 'strike', n: 1 })] });
  u.fight.pouch = 6;
  assert.equal(move(u, { k: 'trick', t: 'nadelstich', col: 1 }).fight.pouch, 0);
});

test('Starker Gegner und Wächter geben ein Fundstück; Hosenknopf hebt die Leben', () => {
  const s = fixture({ dice: [6, 6, 6, 6, 6], enemies: [enemy(1, { k: 'strike', n: 1 }, 5)] });
  s.node = { type: 'elite', row: 2, i: 0 };
  const r = move(s, { k: 'place', d: 0, f: 'atk' });
  assert.equal(r.relics.length, 1);
  assert.equal(r.reward.relic, r.relics[0]);
  assert.equal(r.reward.offers.length, 4);
  const plain = fixture({ dice: [6, 6, 6, 6, 6], enemies: [enemy(1, { k: 'strike', n: 1 }, 5)] });
  assert.equal(move(plain, { k: 'place', d: 0, f: 'atk' }).relics.length, 0);
});

test('Ereignisse: Wahl mit Voraussetzung, Leben, Seite, Kampf', () => {
  const base = newRun(OPTS, 3);
  const at = (id) => ({ ...structuredClone(base), phase: 'event', event: { id }, node: { type: 'event', row: 1, i: 0 }, pos: { row: 1, i: 0 } });
  const mouse = at('mauseloch');
  assert.deepEqual(legalMoves(mouse), [{ k: 'event', i: 1 }]);
  assert.throws(() => move(mouse, { k: 'event', i: 0 }), { code: 'need_relic' });
  const trail = move(at('kruemelspur'), { k: 'event', i: 0 });
  assert.equal(trail.hp, base.hp - 5);
  assert.equal(trail.relics.length, 1);
  assert.equal(trail.phase, 'map');
  const dice = move(at('knechtwuerfel'), { k: 'event', i: 0 });
  assert.equal(dice.phase, 'reward');
  assert.equal(dice.reward.offers.length, 3);
  const flies = move(at('weinfass'), { k: 'event', i: 1 });
  assert.equal(flies.phase, 'fight');
  const traded = move({ ...at('mauseloch'), relics: ['hosenknopf'], maxHp: 38, hp: 38 }, { k: 'event', i: 0 });
  assert.equal(traded.relics.length, 2);
  assert.ok(!traded.relics.includes('hosenknopf'));
  assert.ok(traded.hp <= traded.maxHp);
});

test('Ein Ereignis senkt die Leben nie unter 1', () => {
  const s = { ...newRun(OPTS, 3), phase: 'event', event: { id: 'kruemelspur' }, node: { type: 'event', row: 1, i: 0 }, hp: 3 };
  assert.equal(move(s, { k: 'event', i: 0 }).hp, 1);
});

test('Schwierigkeit: weniger Leben, leere Seite, stärkere Gegner, weniger Beute', () => {
  const easy = newRun(OPTS, 9);
  const hard = newRun({ ...OPTS, difficulty: 10 }, 9);
  assert.equal(hard.maxHp, easy.maxHp - 4);
  assert.equal(hard.set.flat().filter((f) => f.k === 'empty').length, 1);
  const c = contentOf(easy);
  startFight(c, easy, [{ id: 'kakerlake', col: 1 }], 1);
  startFight(c, hard, [{ id: 'kakerlake', col: 1 }], 1);
  assert.equal(hard.fight.enemies[0].hp, Math.round(easy.fight.enemies[0].hp * 1.2));
  const r = fixture({ difficulty: 7, dice: [6, 6, 6, 6, 6], enemies: [enemy(1, { k: 'strike', n: 1 }, 5)] });
  assert.equal(move(r, { k: 'place', d: 0, f: 'atk' }).reward.offers.length, 2);
});

test('Werkbank: Messingschlüssel erlaubt 2 Arbeiten, Spiegel lässt sich nicht verbessern', () => {
  const s = { ...newRun(OPTS, 3), phase: 'bench', benchLeft: 2, relics: ['messingschluessel'] };
  const a = move(s, { k: 'bench', op: 'up', die: 0, face: 0 });
  assert.equal(a.phase, 'bench');
  const b = move(a, { k: 'bench', op: 'up', die: 0, face: 0 });
  assert.equal(b.phase, 'map');
  assert.equal(b.set[0][0].p, 3);
  s.set[1][0] = { k: 'mirror', p: 1 };
  assert.throws(() => move(s, { k: 'bench', op: 'up', die: 1, face: 0 }), { code: 'no_upgrade' });
});

test('Alle 4 Rollen: Bots spielen ohne Fehler zu Ende', async () => {
  const { default: plugin } = await import('../src/plugin/index.js');
  const { mulberry32 } = await import('../src/rules/random.js');
  for (const role of ['nadelfechter', 'knopftraeger', 'huscher', 'kraeuterkundler']) {
    for (const level of [1, 2]) {
      let s = plugin.setup({ options: plugin.options({ role, difficulty: 4 }), rng: mulberry32(level) });
      let n = 0;
      while (plugin.activeSeats(s).length && n++ < 5000) {
        const out = plugin.move(s, 0, plugin.ai.choose(s, 0, level));
        assert.ok(!out.error, `${role} ${level}: ${out.error}`);
        s = out.state;
      }
      assert.ok(['won', 'lost'].includes(s.phase), `${role} ${level}: ${s.phase}`);
    }
  }
});
