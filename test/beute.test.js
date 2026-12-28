// Beute: Seiten, die auf den Würfelsatz reagieren, Fundstücke mit eigener Spielweise, Angebot ohne Wiederholung.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import plugin from '../src/plugin/index.js';
import { newRun, applyMove, contentOf, pips, trickError, RULES } from '../src/rules/rules.js';
import { startFight } from '../src/rules/fight.js';
import { dailySeed, dailyPlan } from '../src/rules/daily.js';
import { mulberry32 } from '../src/rules/random.js';
import { STORIES } from '../src/content/index.js';

const C = STORIES['kleiner-wurf'];
const OPTS = { story: 'kleiner-wurf', chapter: 'schenke', role: 'nadelfechter', difficulty: 0, practice: false, daily: null, rules: RULES };
const move = (s, m) => applyMove(s, m).state;
const place = (d, f, more) => ({ k: 'place', d, f, ...more });

function fixture({ dice, kinds = [], enemies = [{ col: 1 }], relics = [], role = 'nadelfechter' }) {
  const s = newRun({ ...OPTS, role }, 42);
  s.relics = relics;
  startFight(contentOf(s), s, [{ id: 'kakerlake', col: 1 }], 1);
  Object.assign(s, { phase: 'fight', node: { type: 'fight', row: 0, i: 0 }, pos: { row: 0, i: 0 } });
  s.fight.dice = dice.map((p, i) => ({ face: 0, k: kinds[i] || 'num', p, at: null, trapped: false, echoed: false }));
  s.fight.enemies = enemies.map((e, uid) => ({ uid, id: 'kakerlake', w: 1, block: 0, lurk: false, poison: 0, step: 0, hp: 40, max: 40, scale: 1, intent: { k: 'strike', n: 5 }, ...e }));
  return s;
}
const hp = (s, i = 0) => s.fight.enemies[i].hp;

test('Schwarm zählt jede weitere Schwarm-Seite im Würfelsatz, mit Grenze', () => {
  const s = fixture({ dice: [4, 1, 1, 1, 1], kinds: ['swarm'] });
  const { max } = C.faces.values.swarm;
  for (let n = 1; n <= max + 3; n++) {
    s.set[Math.floor((n - 1) / 6)][(n - 1) % 6] = { k: 'swarm', p: 4 };
    assert.equal(pips(C, s, s.fight.dice[0]), 4 + Math.min(max, n - 1), `${n} Seiten`);
  }
});

test('Stachel nimmt die halbe Deckung in den Angriff mit, die Deckung bleibt', () => {
  let s = fixture({ dice: [6, 4, 1, 1, 1], kinds: ['num', 'thorn'] });
  s = move(s, place(0, 'def'));
  s = move(s, place(1, 'atk'));
  assert.equal(hp(s), 40 - 4 - 3);
  assert.equal(s.fight.block, 6);
  assert.equal(move(fixture({ dice: [4, 1, 1, 1, 1], kinds: ['thorn'] }), place(0, 'def')).fight.block, 4);
});

test('Sud zählt das Gift des Ziels bis zur Grenze', () => {
  for (const [poison, plus] of [[0, 0], [3, 3], [50, C.faces.values.brew.max]]) {
    assert.equal(hp(move(fixture({ dice: [4, 1, 1, 1, 1], kinds: ['brew'], enemies: [{ col: 1, poison }] }), place(0, 'atk'))), 36 - plus);
  }
});

test('Fährte zählt besuchte Spalten auf Angriff und Deckung, nicht auf Kniff', () => {
  const start = () => fixture({ dice: [1, 1, 4, 4, 4], kinds: ['num', 'num', 'trail', 'trail', 'trail'] });
  let s = move(move(start(), place(0, 'mov', { to: 0 })), place(1, 'mov', { to: 1 }));
  s = move(move(move(s, place(2, 'atk')), place(3, 'def')), place(4, 'trick'));
  assert.deepEqual([hp(s), s.fight.block, s.fight.pouch], [34, 6, 4]);
  assert.equal(hp(move(start(), place(2, 'atk'))), 36);
});

test('Schnalle, Honiglöffel und Kreisel wirken beim Ablegen', () => {
  assert.equal(move(fixture({ dice: [4, 1, 1, 1, 1], relics: ['schnalle'] }), place(0, 'atk')).fight.block, 1);
  let s = fixture({ dice: [5, 1, 1, 1, 1], kinds: ['patch'], relics: ['honigloeffel'] });
  s.hp = s.maxHp - 2;
  s.fight.pouch = 20;
  s = move(s, place(0, 'def'));
  assert.deepEqual([s.hp, s.fight.block], [s.maxHp, 3]);
  assert.equal(trickError(C, s, { t: 'brotkrume' }), null);
  assert.equal(move(s, { k: 'trick', t: 'brotkrume' }).fight.block, 11);
  s = fixture({ dice: [2, 2, 2, 2, 2], relics: ['kreisel'] });
  const pouch = [0, 1, 2, 3].map((d) => { s = move(s, place(d, 'trick')); return s.fight.pouch; });
  assert.deepEqual(pouch, [2, 4, 9, 11]);
});

test('Lederriemen: die Hälfte des Beutels kommt mit in den nächsten Kampf', () => {
  for (const [relics, next] of [[[], 0], [['lederriemen'], 4]]) {
    let s = fixture({ dice: [6, 1, 1, 1, 1], relics, enemies: [{ col: 1, hp: 3 }] });
    s.fight.pouch = 9;
    s = move(s, place(0, 'atk'));
    assert.equal(s.phase, 'reward');
    startFight(C, s, [{ id: 'kakerlake', col: 1 }], 1);
    assert.equal(s.fight.pouch, next);
  }
});

test('Pfeifenkopf: Gift zieht zum nächsten Gegner', () => {
  const s = move(fixture({ dice: [6, 1, 1, 1, 1], relics: ['pfeifenkopf'], enemies: [{ col: 1, hp: 3, poison: 4 }, { col: 2, poison: 1 }] }), place(0, 'atk'));
  assert.deepEqual(s.fight.enemies.map((e) => e.poison), [5]);
});

test('Glöckchen und Reißzwecke wirken im Gegnerzug', () => {
  const end = (relics, block, enemies) => {
    const s = fixture({ dice: [1, 1, 1, 1, 1], relics, enemies });
    s.fight.block = block;
    return move(s, { k: 'end' });
  };
  assert.equal(end(['gloeckchen'], 5).fight.pouch, 2);
  assert.equal(end(['gloeckchen'], 4).fight.pouch, 0);
  assert.equal(hp(end(['reisszwecke'], 0)), 37);
  assert.equal(hp(end(['reisszwecke'], 0, [{ col: 0 }])), 40, 'ein Schlag daneben sticht nicht');
  assert.equal(end(['reisszwecke'], 0, [{ col: 1, hp: 2 }]).phase, 'reward', 'der letzte Angreifer flieht im eigenen Zug');
});

test('Angebot: keine Art doppelt, selten wie zuletzt, Fundstücke passen zum Würfelsatz', () => {
  let pairs = 0;
  let again = 0;
  for (const role of C.roles) {
    for (let seed = 1; seed <= 12; seed++) {
      let s = plugin.setup({ options: plugin.options({ chapter: 'schenke', role: role.id, rules: RULES }), rng: mulberry32(seed) });
      let last = null;
      while (plugin.activeSeats(s).length) {
        const before = s;
        s = plugin.move(s, 0, plugin.ai.choose(s, 0, 2)).state;
        if (s.phase !== 'reward' || before.phase === 'reward') continue;
        const kinds = s.reward.offers.map((o) => o.k);
        assert.equal(new Set(kinds).size, kinds.length, `${role.id} ${seed}: ${kinds}`);
        if (last) { pairs++; if (kinds.some((k) => last.includes(k))) again++; }
        last = kinds;
        const found = C.relics.find((r) => r.id === s.reward.relic);
        if (found?.kind) assert.ok(s.set.flat().some((f) => f.k === found.kind), `${role.id} ${seed}: ${found.id}`);
      }
    }
  }
  assert.ok(pairs > 100 && again / pairs < 0.4, `${again} von ${pairs}`);
});

test('Start-Fundstück des Tages nützt der Rolle des Tages', () => {
  for (let i = 0; i < 400; i++) {
    const plan = dailyPlan(C, dailySeed(new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10)));
    const { kind } = C.relics.find((r) => r.id === plan.relic);
    if (kind) assert.ok(C.roles.find((r) => r.id === plan.role).dice.flat().some((f) => f.k === kind), `${i}: ${plan.relic}`);
  }
});

test('Ein Stand ohne die neuen Felder läuft weiter', () => {
  let s = fixture({ dice: [6, 1, 1, 1, 1], relics: ['lederriemen'], enemies: [{ col: 1, hp: 3 }] });
  delete s.lootLast;
  delete s.pouchLeft;
  s = move(s, place(0, 'atk'));
  assert.equal(s.reward.offers.length, 3);
});
