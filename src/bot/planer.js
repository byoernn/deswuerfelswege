// Bot „Planer“: prüft für jede Ziel- und Angriffsspalte alle Verteilungen der Würfel
// auf Angriff, Deckung und Kniff und bewertet den Ausgang des Gegnerzugs.
// Zustandslos: Jeder Aufruf plant neu und liefert den ersten Zug des besten Plans.
import { contentOf, enemyAt, threat, reachable, roleTricks, trickError } from '../rules/rules.js';
import { simplePath, simpleReward, simpleBench } from './common.js';

const W = { dealt: 1, kill: 6, taken: 1.6, heal: 1, poison: 1.2, pouch: 0.3, anchor: 0.5 };

function chooseTrick(c, state) {
  const f = state.fight;
  for (const t of roleTricks(state)) {
    const fx = t.effect;
    if (fx.target === 'column') {
      // Nadelstich: wenn er einen Gegner verscheucht, oder wenn der Beutel fast voll ist.
      for (const e of f.enemies) {
        if (!trickError(c, state, { t: t.id, col: e.col }) && (e.hp + e.block <= fx.n || f.pouch >= c.story.pouchMax - 2)) return { k: 'trick', t: t.id, col: e.col };
      }
    } else if (fx.type === 'heal') {
      if (!trickError(c, state, { t: t.id }) && state.maxHp - state.hp >= fx.n && state.hp < state.maxHp * 0.6) return { k: 'trick', t: t.id };
    } else if (fx.type === 'mult') {
      const big = f.dice.some((d) => d.at === null && !d.trapped && d.p >= 5);
      const e = enemyAt(f, f.col);
      if (!trickError(c, state, { t: t.id }) && big && e && e.hp >= 12) return { k: 'trick', t: t.id };
    }
  }
  return null;
}

/** Würfel, der von `from` nach `to` bringt, möglichst ohne Wert für anderes. */
function moverFor(c, dice, from, to, used) {
  let best = null;
  let cost = Infinity;
  for (const d of dice) {
    if (used.has(d.i) || !reachable(c, from, d.p, d.k).includes(to)) continue;
    const v = d.trapped ? -1 : d.k === 'empty' ? 0 : d.k === 'jump' ? 0.5 : d.p;
    if (v < cost) { cost = v; best = d; }
  }
  return best;
}

function evaluate(c, state, a, b, assign, rest) {
  const f = state.fight;
  let mult = f.mult;
  const foes = f.enemies.map((e) => ({ e, hp: e.hp, block: e.block, poison: 0 }));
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
  const atk = rest.filter((_, j) => assign[j] === 0).sort((x, y) => y.p - x.p);
  for (const d of atk) {
    const times = d.k === 'double' ? 2 : 1;
    for (let t = 0; t < times; t++) {
      const n = d.p * mult;
      mult = 1;
      if (d.k === 'sweep') { for (const foe of foes) if (foe.hp > 0) hit(foe, Math.ceil(n / 2)); continue; }
      const foe = foes.find((x) => x.hp > 0 && a >= x.e.col && a < x.e.col + x.e.w);
      if (!foe) continue;
      hit(foe, n);
      if (d.k === 'poison' && foe.hp > 0) { foe.poison += d.p; poison += d.p; }
    }
  }
  rest.forEach((d, j) => {
    const times = d.k === 'double' ? 2 : 1;
    if (assign[j] === 1) {
      if (d.k === 'patch') heal += d.p * times;
      else { block += d.p * times; if (d.k === 'anchor') anchor += d.p * times; }
    } else if (assign[j] === 2) pouch += d.p * times * (d.k === 'spark' ? 2 : 1);
  });
  const alive = foes.filter((x) => x.hp > 0);
  const kills = foes.length - alive.length;
  const incoming = alive.reduce((sum, x) => sum + threat(x.e, b), 0);
  const healed = Math.min(heal, state.maxHp - state.hp);
  const taken = Math.max(0, incoming - block);
  const hpAfter = state.hp + healed - taken;
  const danger = state.hp < state.maxHp * 0.4 ? 1.6 : 1;
  pouch = Math.min(pouch, c.story.pouchMax - f.pouch);
  let score = dealt * W.dealt + kills * W.kill - taken * W.taken * danger + healed * W.heal + poison * W.poison + pouch * W.pouch + Math.min(anchor, 10) * W.anchor;
  if (alive.length === 0) score += 20 + taken * W.taken * danger; // Kampf gewonnen: Gegnerzug fällt aus.
  if (hpAfter <= 0 && alive.length > 0) score -= 1000;
  return score;
}

function bestPlan(c, state) {
  const f = state.fight;
  const tray = f.dice.map((d, i) => ({ ...d, i })).filter((d) => d.at === null);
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
          const score = evaluate(c, state, a, b, assign, rest);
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

export function choosePlaner(state) {
  if (state.phase === 'map') return simplePath(state, { careful: true });
  if (state.phase === 'reward') return simpleReward(state, { careful: true });
  if (state.phase === 'bench') return simpleBench(state, { careful: true });
  const c = contentOf(state);
  const f = state.fight;
  const tr = chooseTrick(c, state);
  if (tr) return tr;
  const tray = f.dice.filter((d) => d.at === null);
  if (tray.length === 0) return { k: 'end' };
  if (f.rerolls > 0 && tray.length === f.dice.length && tray.reduce((sum, d) => sum + d.p, 0) < 14) return { k: 'reroll' };
  const plan = bestPlan(c, state);
  if (!plan) return { k: 'end' };
  // Reihenfolge: zur Angriffsspalte, angreifen, zur Zielspalte, dann Deckung und Beutel.
  const toA = plan.moves.find((m) => m.to === plan.a && plan.a !== f.col);
  if (toA && f.col !== plan.a) return { k: 'place', d: toA.d.i, f: 'mov', to: plan.a };
  const atk = plan.rest.map((d, j) => ({ d, o: plan.assign[j] })).filter((x) => x.o === 0).sort((x, y) => y.d.p - x.d.p);
  if (atk.length) return { k: 'place', d: atk[0].d.i, f: 'atk' };
  const toB = plan.moves.find((m) => m.to === plan.b);
  if (toB && f.col !== plan.b) return { k: 'place', d: toB.d.i, f: 'mov', to: plan.b };
  const other = plan.rest.map((d, j) => ({ d, o: plan.assign[j] })).find((x) => x.o === 1 || x.o === 2);
  if (other) return { k: 'place', d: other.d.i, f: other.o === 1 ? 'def' : 'trick' };
  return { k: 'end' };
}
