// Gemeinsame Teile der Bots: Wert einer Seite, Weg, Belohnung, Werkbank, Ereignis.
// Die Gewichte gehören zum Bot, nicht zum Spiel. Darum stehen sie hier im Code.
import { contentOf, nextChoices, legalMoves } from '../rules/rules.js';

const FACTOR = { num: 1, poison: 1.5, spark: 1.2, anchor: 1.25, patch: 1.2, double: 1.55, sweep: 1.2 };
const FLAT = { empty: 0.5, mirror: 5.2, joker: 5.5 };
const PLUS = { chain: 1.7, echo: 3, jump: 0.6, swarm: 0.4, thorn: 0.2, brew: 0.2, trail: 0.4 };
// Arten, die mehr wert sind, wenn der Würfelsatz dazu passt: je passender Seite, höchstens SYNERGY_MAX.
const SYNERGY = { swarm: ['swarm', 1], thorn: ['anchor', 0.1], brew: ['poison', 0.2], trail: ['jump', 0.2] };
const SYNERGY_MAX = 3;

/** Grobe Nützlichkeit einer Seite im Kampf, mit `set` samt passender Seiten auf den Würfeln. */
export function faceValue(f, set) {
  if (FLAT[f.k] !== undefined) return FLAT[f.k];
  let v = f.p * (FACTOR[f.k] ?? 1) + (PLUS[f.k] ?? 0);
  const [kind, each] = (set && SYNERGY[f.k]) || [];
  if (kind) v += Math.min(SYNERGY_MAX, each * set.flat().filter((x) => x.k === kind && x !== f).length);
  return v;
}

/** Schwächste Seite des Würfelsatzes: [Würfel, Seite]. */
export function weakestFace(set) {
  let best = [0, 0];
  set.forEach((d, i) => d.forEach((f, j) => {
    if (faceValue(f, set) < faceValue(set[best[0]][best[1]], set)) best = [i, j];
  }));
  return best;
}

export function simplePath(state, { careful }) {
  const choices = nextChoices(state.map, state.pos);
  const row = state.map.rows[state.pos ? state.pos.row + 1 : 0];
  const life = state.hp / state.maxHp;
  if (!careful) {
    const supply = choices.find((n) => row[n].type === 'supply');
    return { k: 'path', n: life < 0.4 && supply !== undefined ? supply : choices[0] };
  }
  const score = (type) => ({
    supply: (1 - life) * 3 - 0.3,
    bench: 0.6,
    event: 0.65,
    fight: 0.7,
    elite: life > 0.65 ? 1.1 : -1,
    guardian: 0,
  })[type];
  let best = choices[0];
  for (const n of choices) if (score(row[n].type) > score(row[best].type)) best = n;
  return { k: 'path', n: best };
}

export function simpleReward(state, { careful }) {
  const r = state.reward;
  const [die, face] = weakestFace(state.set);
  const low = state.hp / state.maxHp;
  if (!careful) {
    if (low < 0.25) return { k: 'skip' };
    if (r.chosen === null) {
      // Einfache Regel: die Seite mit den meisten Augen.
      let most = 0;
      r.offers.forEach((o, i) => { if (o.p > r.offers[most].p) most = i; });
      return { k: 'pick', i: most };
    }
    return { k: 'stick', die, face };
  }
  const weakest = faceValue(state.set[die][face], state.set);
  let best = 0;
  r.offers.forEach((o, i) => { if (faceValue(o, state.set) > faceValue(r.offers[best], state.set)) best = i; });
  if (faceValue(r.offers[best], state.set) - weakest < 0.5 || low < 0.3) return { k: 'skip' };
  if (r.chosen !== best) return { k: 'pick', i: best };
  return { k: 'stick', die, face };
}

export function simpleBench(state, { careful }) {
  const c = contentOf(state);
  const ok = (m) => legalMoves(state).some((x) => JSON.stringify(x) === JSON.stringify(m));
  const [die, face] = weakestFace(state.set);
  const weak = state.set[die][face];
  if (!careful) {
    const m = { k: 'bench', op: 'up', die, face };
    return weak.p < 6 && ok(m) ? m : { k: 'bench', op: 'leave' };
  }
  const sandGain = faceValue({ k: 'num', p: c.story.sandTo }) - faceValue(weak);
  // Seite, die vom Verbessern am meisten hat.
  let up = null;
  let upGain = 0;
  state.set.forEach((d, i) => d.forEach((f, j) => {
    if (f.p >= 6 || c.faces.fixed.includes(f.k) || f.k === 'jump') return;
    const g = faceValue({ k: f.k, p: f.p + 1 }) - faceValue(f);
    if (g > upGain) { upGain = g; up = [i, j]; }
  }));
  if (sandGain >= upGain && sandGain > 0) return { k: 'bench', op: 'sand', die, face };
  if (up) return { k: 'bench', op: 'up', die: up[0], face: up[1] };
  return { k: 'bench', op: 'leave' };
}

/** Wert einer Wahl im Ereignis, grob in „Leben“ gemessen. */
function optionValue(state, o) {
  const life = state.hp / state.maxHp;
  let v = 0;
  for (const fx of o.effects) {
    if (fx.type === 'hp') v += fx.n < 0 ? fx.n * (life < 0.5 ? 2.5 : 1) : Math.min(fx.n, state.maxHp - state.hp);
    else if (fx.type === 'healPct') v += Math.min(Math.ceil(state.maxHp * fx.n), state.maxHp - state.hp);
    else if (fx.type === 'maxHp') v += fx.n * 1.2;
    else if (fx.type === 'relic') v += fx.n * 7;
    else if (fx.type === 'loseRelic') v -= fx.n * 6;
    else if (fx.type === 'face') v += 5;
    else if (fx.type === 'upgrade') v += fx.n * 2;
    else if (fx.type === 'convert') v += fx.n * 1.5;
    else if (fx.type === 'fight') v += life > 0.6 ? 3 : -8;
  }
  return v;
}

export function simpleEvent(state, { careful }) {
  const c = contentOf(state);
  const ev = c.events.find((x) => x.id === state.event.id);
  const legal = legalMoves(state);
  if (!careful) return legal[0];
  let best = legal[0];
  for (const m of legal) if (optionValue(state, ev.options[m.i]) > optionValue(state, ev.options[best.i])) best = m;
  return best;
}
