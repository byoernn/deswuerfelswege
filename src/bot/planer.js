// Bot „Planer“: prüft für jede Ziel- und Angriffsspalte alle Verteilungen der Würfel
// auf Angriff, Deckung und Kniff und bewertet den Ausgang des Gegnerzugs.
// Zustandslos: Jeder Aufruf plant neu und liefert den ersten Zug des besten Plans.
// Spiegel, Kette und Fundstücke schätzt er grob; nach jedem Zug plant er mit den echten Werten neu.
import {
  contentOf, enemyAt, enemyDef, threat, threatAt, reachable, roleTricks, trickError, pips, relic, trait, whirlTargets, whirlHits,
} from '../rules/rules.js';
import { simplePath, simpleReward, simpleBench, simpleEvent } from './common.js';

const W = { dealt: 1, kill: 6, taken: 1.6, heal: 1, poison: 1.2, pouch: 0.3, anchor: 0.5 };

/** Zug „Würfel ablegen“; ein Joker zeigt immer 6. */
const put = (d, f, to) => ({ k: 'place', d: d.i, f, ...(to !== undefined ? { to } : {}), ...(d.k === 'joker' ? { joker: 6 } : {}) });

const minThreat = (c, f) => Math.min(...[...Array(c.story.columns).keys()].map((col) => threatAt(f, col)));

function chooseTrick(c, state) {
  const f = state.fight;
  const ok = (m) => !trickError(c, state, m);
  const big = f.dice.some((d) => d.at === null && !d.trapped && d.p >= 5);
  const full = f.pouch >= f.pouchMax - 2;
  for (const t of roleTricks(state)) {
    const fx = t.effect;
    const m = { k: 'trick', t: t.id };
    switch (fx.type) {
      case 'damage':
        for (const e of f.enemies) {
          if (ok({ ...m, col: e.col }) && (e.hp + e.block <= fx.n || full)) return { ...m, col: e.col };
        }
        break;
      case 'heal':
        if (ok(m) && state.maxHp - state.hp >= fx.n && state.hp < state.maxHp * 0.6) return m;
        break;
      case 'chamomile':
        if (ok(m) && ((state.maxHp - state.hp >= fx.n && state.hp < state.maxHp * 0.7) || f.dice.some((d) => d.trapped && d.at === null))) return m;
        break;
      case 'mult': {
        const e = enemyAt(f, f.col);
        if (ok(m) && big && e && e.hp >= 12) return m;
        break;
      }
      case 'bash': {
        const e = enemyAt(f, f.col);
        if (ok(m) && e && (f.block >= e.hp + e.block || f.block >= 8 || (full && f.block >= 4))) return m;
        break;
      }
      case 'guard':
        if (ok(m) && minThreat(c, f) >= 7) return m;
        break;
      case 'lure': {
        const aim = f.enemies.filter((e) => e.intent.k === 'aim').reduce((sum, e) => sum + threat(e, 0, f), 0);
        if (ok(m) && aim >= 5) return m;
        break;
      }
      case 'pepper': {
        const attackers = f.enemies.filter((e) => threat(e, f.col, f) > 0 || e.intent.k === 'aim').length;
        if (ok(m) && f.pepper === 0 && (attackers >= 2 || minThreat(c, f) >= 6)) return m;
        break;
      }
      case 'whirl': {
        const targets = ok(m) ? whirlTargets(f) : [];
        const hits = targets.reduce((sum, e) => sum + whirlHits(f, e), 0);
        if (targets.some((e) => e.hp + e.block <= fx.n * whirlHits(f, e)) || hits >= 2 || (targets.length && full)) return m;
        break;
      }
      case 'shadow':
        if (ok(m) && minThreat(c, f) >= 8) return m;
        break;
      case 'nettle':
        if (ok(m) && f.enemies.reduce((sum, e) => sum + e.hp, 0) >= 12) return m;
        break;
      case 'bittertea':
        if (ok(m) && f.enemies.reduce((sum, e) => sum + e.poison, 0) >= 4) return m;
        break;
      default:
    }
  }
  return null;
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
  // Angriffe: größter Würfel bekommt den Ausfall.
  const atk = rest.filter((_, j) => assign[j] === 0).sort((x, y) => val(y) - val(x));
  for (const d of atk) {
    const times = d.k === 'double' ? 2 : 1;
    for (let t = 0; t < times; t++) {
      const n = val(d) * mult + first;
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
      else { block += (val(d) + lowDef) * times; if (d.k === 'anchor') anchor += val(d) * times; }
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
const rank = (d) => (d.k === 'chain' ? -1 : d.k === 'mirror' ? 1 : 0);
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
  if (atk.length) return put(atk[0].d, 'atk');
  const toB = plan.moves.find((m) => m.to === plan.b);
  if (toB && f.col !== plan.b) return put(toB.d, 'mov', plan.b);
  const other = all.filter((x) => x.o === 1 || x.o === 2).sort(order)[0];
  if (other) return put(other.d, other.o === 1 ? 'def' : 'trick');
  return { k: 'end' };
}
