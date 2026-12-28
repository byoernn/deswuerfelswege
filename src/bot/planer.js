// Bot „Planer“: prüft für jede Ziel- und Angriffsspalte alle Verteilungen der Würfel
// auf Angriff, Deckung und Kniff und bewertet den Ausgang des Gegnerzugs.
// Zustandslos: Jeder Aufruf plant neu und liefert den ersten Zug des besten Plans.
// Spiegel, Kette und Fundstücke schätzt er grob; nach jedem Zug plant er mit den echten Werten neu.
import {
  contentOf, enemyAt, enemyDef, threat, threatAt, reachable, roleTricks, trickError, trickCost, pips, relic, trait, whirlTargets, whirlHits, applyMove,
} from '../rules/rules.js';
import { simplePath, simpleReward, simpleBench, simpleEvent } from './common.js';

const W = { dealt: 1, kill: 6, taken: 1.6, heal: 1, poison: 1.2, pouch: 0.3, anchor: 0.5 };

/** Zug „Würfel ablegen“; ein Joker zeigt immer 6. */
const put = (d, f, to) => ({ k: 'place', d: d.i, f, ...(to !== undefined ? { to } : {}), ...(d.k === 'joker' ? { joker: 6 } : {}) });

const minThreat = (c, f) => Math.min(...[...Array(c.story.columns).keys()].map((col) => threatAt(f, col)));

// Wert eines Beutel-Punkts, der für einen Kniff ausgegeben wird (entgangene spätere Kniffe).
const POUCH = 0.3;

/** Erwarteter Schaden durch Gift p über die nächsten Züge (sinkt um 1 pro Zug; langsam: jeden 2. Zug). */
const poisonTotal = (p, slow) => (slow ? p * (p + 1) : (p * (p + 1)) / 2);

/** Was ein Kniff sofort ändert und bestPlan nicht sieht: Leben, Schaden, besiegte Gegner, Gift. */
function directGain(c, s, s2) {
  const f = s.fight;
  const f2 = s2.fight;
  const danger = s.hp < s.maxHp * 0.4 ? 1.6 : 1;
  let g = Math.max(0, s2.hp - s.hp) * W.heal * danger;
  if (f2) g += Math.max(0, f.venom - f2.venom) * W.heal * 1.5;
  const slow = !!trait(c, s, 'poisonSlow');
  for (const e of f.enemies) {
    const e2 = f2?.enemies.find((x) => x.uid === e.uid);
    if (!e2) { g += W.kill + e.hp * W.dealt; continue; }
    g += (e.hp - e2.hp) * W.dealt;
    const before = Math.min(e.hp, poisonTotal(e.poison, slow));
    const after = Math.min(e2.hp, poisonTotal(e2.poison, slow));
    g += Math.max(0, after - before) * W.dealt * 0.8;
  }
  return g;
}

/**
 * Kniff nach Nutzen: Der Bot spielt jeden möglichen Kniff im Kopf durch, plant danach die Würfel
 * und vergleicht mit dem Plan ohne Kniff. Er wählt den Kniff mit dem größten Gewinn nach Abzug der Kosten.
 */
function chooseTrick(c, state) {
  const f = state.fight;
  const tricks = roleTricks(state).filter((t) => f.pouch >= trickCost(c, state, t));
  if (!tricks.length) return null;
  const base = bestPlan(c, state)?.score ?? 0;
  let best = null;
  for (const t of tricks) {
    const cols = t.effect.target === 'column' ? [...new Set(f.enemies.map((e) => e.col))] : [undefined];
    for (const col of cols) {
      const m = col === undefined ? { k: 'trick', t: t.id } : { k: 'trick', t: t.id, col };
      if (trickError(c, state, m)) continue;
      let s2;
      try { s2 = applyMove(state, m).state; } catch { continue; }
      const after = s2.phase === 'fight' ? (bestPlan(c, s2)?.score ?? 0) : 40;
      const gain = after + directGain(c, state, s2) - base - trickCost(c, state, t) * POUCH;
      if (gain > 0.5 && (!best || gain > best.gain)) best = { m, gain };
    }
  }
  return best ? best.m : null;
}

/** Würfel, der von `from` nach `to` bringt, möglichst ohne Wert für anderes. */
function moverFor(c, dice, from, to, used) {
  let best = null;
  let cost = Infinity;
  for (const d of dice) {
    if (used.has(d.i) || !reachable(c, from, d.real, d.k).includes(to)) continue;
    const v = d.trapped ? -1 : d.k === 'empty' ? 0 : d.k === 'jump' ? 0.5 : d.v;
    if (v < cost) { cost = v; best = d; }
  }
  return best;
}

function evaluate(c, state, a, b, moves, assign, rest) {
  const f = state.fight;
  let mult = f.mult;
  let first = f.firstAtk;
  const foes = f.enemies.map((e) => ({ e, hp: e.hp, block: e.block, guard: enemyDef(c, e.id).guardian }));
  const guardBonus = relic(c, state, 'guardianAtk');
  // Kette: jede Kette auf einem Feld hebt die übrigen Würfel um 1.
  const chains = rest.filter((d, j) => d.k === 'chain' && assign[j] !== 3).length;
  const val = (d) => d.v + (d.k === 'chain' ? 0 : chains);
  let dealt = 0;
  let poison = 0;
  let block = f.block;
  let heal = 0;
  let anchor = 0;
  let pouch = 0;
  const hit = (foe, n) => {
    const blocked = Math.min(foe.block, n);
    foe.block -= blocked;
    const real = Math.min(foe.hp, n - blocked);
    foe.hp -= real;
    dealt += real;
  };
  const fv = c.faces.values;
  const seen = new Set([...f.visited, a]).size - 1;
  const seenB = new Set([...f.visited, a, b]).size - 1;
  // Deckung, die vor einem Stachel-Angriff schon liegt.
  const wall = f.block + rest.reduce((sum, d, j) => sum + (assign[j] === 1 && d.k !== 'patch' ? val(d) : 0), 0);
  const atkExtra = (d, foe) => {
    if (d.k === 'thorn') return Math.min(fv.thorn.max, Math.floor(wall * fv.thorn.n));
    if (d.k === 'brew') return Math.min(fv.brew.max, ((foe?.e.poison || 0) + poison) * fv.brew.n);
    return d.k === 'trail' ? seen * fv.trail.n : 0;
  };
  // Angriffe: größter Würfel bekommt den Ausfall.
  const atk = rest.filter((_, j) => assign[j] === 0).sort((x, y) => (x.k === 'brew') - (y.k === 'brew') || val(y) - val(x));
  block += atk.length * relic(c, state, 'atkBlock');
  for (const d of atk) {
    const times = d.k === 'double' ? 2 : 1;
    const target = foes.find((x) => x.hp > 0 && a >= x.e.col && a < x.e.col + x.e.w);
    const extra = atkExtra(d, target);
    for (let t = 0; t < times; t++) {
      const n = (val(d) + extra) * mult + first;
      mult = 1;
      first = 0;
      if (d.k === 'sweep') { for (const foe of foes) if (foe.hp > 0) hit(foe, Math.ceil(n / 2) + (foe.guard ? guardBonus : 0)); continue; }
      const foe = foes.find((x) => x.hp > 0 && a >= x.e.col && a < x.e.col + x.e.w);
      if (!foe) continue;
      hit(foe, n + (foe.guard ? guardBonus : 0));
      if (d.k === 'poison' && foe.hp > 0) poison += val(d);
    }
  }
  const lowDef = state.hp < state.maxHp / 2 ? relic(c, state, 'lowLifeDef') : 0;
  rest.forEach((d, j) => {
    const times = d.k === 'double' ? 2 : 1;
    if (assign[j] === 1) {
      if (d.k === 'patch') heal += (val(d) + lowDef) * times;
      else { block += (val(d) + lowDef + (d.k === 'trail' ? seenB * fv.trail.n : 0)) * times; if (d.k === 'anchor') anchor += val(d) * times; }
    } else if (assign[j] === 2) pouch += val(d) * times * (d.k === 'spark' ? 2 : 1);
  });
  if (moves.length) {
    block += moves.length * ((trait(c, state, 'moveBlock')?.n || 0) + relic(c, state, 'moveBlock'));
    if (!f.moved) block += relic(c, state, 'firstMoveBlock');
  }
  const alive = foes.filter((x) => x.hp > 0);
  const kills = foes.length - alive.length;
  const hitsOnB = alive.map((x) => threat(x.e, b, f)).filter((n) => n > 0);
  let incoming = hitsOnB.reduce((sum, n) => sum + n, 0);
  if (f.dodge && hitsOnB.length) incoming -= hitsOnB[0];
  const healed = Math.min(heal, state.maxHp - state.hp);
  const taken = Math.max(0, incoming - block);
  const hpAfter = state.hp + healed - taken;
  const danger = state.hp < state.maxHp * 0.4 ? 1.6 : 1;
  pouch = Math.min(pouch, f.pouchMax - f.pouch);
  let score = dealt * W.dealt + kills * W.kill - taken * W.taken * danger + healed * W.heal + poison * W.poison + pouch * W.pouch + Math.min(anchor, 10) * W.anchor;
  if (alive.length === 0) score += 20 + taken * W.taken * danger; // Kampf gewonnen: Gegnerzug fällt aus.
  if (hpAfter <= 0 && alive.length > 0) score -= 1000;
  return score;
}

function bestPlan(c, state) {
  const f = state.fight;
  const tray = f.dice.map((d, i) => {
    const real = pips(c, state, d, { joker: 6 });
    return { ...d, i, real, v: real };
  }).filter((d) => d.at === null);
  // Kreisel: Der Bonus gilt nur für den nächsten Würfel, nicht für alle in der Schale.
  if (tray.length > 1 && f.dice.length - tray.length === 2) {
    const third = relic(c, state, 'thirdDie');
    for (const d of tray) if (d.k !== 'empty') d.v = Math.max(0, d.v - third);
  }
  // Spiegel: Er kommt zuletzt und übernimmt den größten anderen Würfel.
  const top = Math.max(0, ...tray.filter((d) => d.k !== 'mirror').map((d) => d.v));
  for (const d of tray) if (d.k === 'mirror' && f.last === null) d.v = Math.max(d.v, top);
  let best = null;
  for (let b = 0; b < c.story.columns; b++) {
    for (const a of new Set([f.col, b])) {
      const used = new Set();
      const moves = [];
      let ok = true;
      for (const [from, to] of [[f.col, a], [a, b]]) {
        if (from === to) continue;
        const m = moverFor(c, tray, from, to, used);
        if (!m) { ok = false; break; }
        used.add(m.i);
        moves.push({ d: m, to });
      }
      if (!ok) continue;
      const rest = tray.filter((d) => !used.has(d.i));
      const canAtk = (d) => !d.trapped && d.k !== 'empty' && (d.k === 'sweep' ? f.enemies.length > 0 : !!enemyAt(f, a));
      const opts = rest.map((d) => (d.trapped ? [3] : d.k === 'empty' ? [2] : canAtk(d) ? [0, 1, 2] : [1, 2]));
      const assign = opts.map((o) => o[0]);
      const walk = (j) => {
        if (j === rest.length) {
          const score = evaluate(c, state, a, b, moves, assign, rest);
          if (!best || score > best.score) best = { score, a, b, moves, assign: [...assign], rest };
          return;
        }
        for (const o of opts[j]) { assign[j] = o; walk(j + 1); }
      };
      walk(0);
    }
  }
  return best;
}

/** Reihenfolge im Plan: Kette zuerst, Spiegel zuletzt, sonst große Würfel zuerst. */
const rank = (d) => (d.k === 'chain' ? -1 : d.k === 'mirror' ? 2 : d.k === 'brew' ? 1 : 0);
const order = (x, y) => rank(x.d) - rank(y.d) || y.d.v - x.d.v;

export function choosePlaner(state) {
  if (state.phase === 'map') return simplePath(state, { careful: true });
  if (state.phase === 'reward') return simpleReward(state, { careful: true });
  if (state.phase === 'bench') return simpleBench(state, { careful: true });
  if (state.phase === 'event') return simpleEvent(state, { careful: true });
  const c = contentOf(state);
  const f = state.fight;
  const tr = chooseTrick(c, state);
  if (tr) return tr;
  const tray = f.dice.filter((d) => d.at === null);
  if (tray.length === 0) return { k: 'end' };
  if (f.rerolls > 0 && tray.length === f.dice.length && tray.reduce((sum, d) => sum + pips(c, state, d, { joker: 6 }), 0) < 14) return { k: 'reroll' };
  const plan = bestPlan(c, state);
  if (!plan) return { k: 'end' };
  // Reihenfolge: zur Angriffsspalte, Kette, angreifen, zur Zielspalte, dann Deckung und Beutel.
  const toA = plan.moves.find((m) => m.to === plan.a && plan.a !== f.col);
  if (toA && f.col !== plan.a) return put(toA.d, 'mov', plan.a);
  const all = plan.rest.map((d, j) => ({ d, o: plan.assign[j] }));
  const chain = all.find((x) => x.d.k === 'chain' && x.o !== 3);
  if (chain) return put(chain.d, ['atk', 'def', 'trick'][chain.o]);
  const atk = all.filter((x) => x.o === 0).sort(order);
  // Stachel braucht die Deckung vorher.
  const wall = atk.some((x) => x.d.k === 'thorn') ? all.find((x) => x.o === 1 && x.d.k !== 'patch' && x.d.k !== 'mirror') : null;
  if (wall) return put(wall.d, 'def');
  if (atk.length) return put(atk[0].d, 'atk');
  const toB = plan.moves.find((m) => m.to === plan.b);
  if (toB && f.col !== plan.b) return put(toB.d, 'mov', plan.b);
  const other = all.filter((x) => x.o === 1 || x.o === 2).sort(order)[0];
  if (other) return put(other.d, other.o === 1 ? 'def' : 'trick');
  return { k: 'end' };
}
