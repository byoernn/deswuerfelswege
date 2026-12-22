// Kampf: Würfel, Seitenarten, Felder, Kniffe, Eigenschaften der Rollen, Absichten und Gegnerzug.
// Alle Funktionen arbeiten auf einem bereits kopierten Stand `s` und schreiben Ereignisse in `events`.
import { stream, pick } from './random.js';
import { relic, hard, trait } from './mods.js';

export const FIELDS = ['atk', 'def', 'mov', 'trick'];
export const INTENTS = ['strike', 'aim', 'sweep', 'side', 'armor', 'lurk', 'web'];
export const ATTACKS = ['strike', 'aim', 'sweep', 'side'];
export const EFFECTS = ['damage', 'heal', 'mult', 'bash', 'guard', 'lure', 'pepper', 'whirl', 'shadow', 'nettle', 'chamomile', 'bittertea'];
export const TRAITS = ['none', 'keepBlock', 'moveBlock', 'poisonSlow'];

export class RuleError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}
export const fail = (code) => { throw new RuleError(code); };

export function roleOf(c, id) {
  return c.roles.find((r) => r.id === id) || fail('bad_role');
}

export function enemyDef(c, id) {
  return c.enemies.find((e) => e.id === id) || fail('bad_enemy');
}

/** Seite aus den Inhalten in die Form des Stands bringen: Zahl → Zahlseite. */
export function face(f) {
  return typeof f === 'number' ? { k: 'num', p: f } : { k: f.k, p: f.p };
}

/** Kampf beginnen. group: [{ id, col }], scale: Faktor des Abschnitts (Wächter: 1). */
export function startFight(c, s, group, scale) {
  const r = stream(s.master, 'fight', s.fightNo);
  const dmg = 1 + hard(c, s, 'enemyDmg');
  s.fight = {
    turn: 0,
    col: c.story.startColumn,
    block: relic(c, s, 'startBlock'),
    anchor: 0,
    pouch: 0,
    pouchMax: c.story.pouchMax + relic(c, s, 'pouchMax'),
    mult: 1,
    rerolls: 0,
    rollNo: 0,
    web: false,
    firstAtk: relic(c, s, 'firstAtk'),
    dodge: false,
    dice: [],
    enemies: group.map((g, i) => {
      const d = enemyDef(c, g.id);
      const k = d.guardian ? 1 : scale;
      const hpK = 1 + hard(c, s, 'enemyHp') + (d.guardian ? hard(c, s, 'guardianHp') : 0);
      const hp = Math.round(d.hp * k * hpK);
      return { uid: i, id: d.id, col: g.col, w: d.width, hp, max: hp, block: 0, step: pick(r, d.pattern.length), scale: k * dmg, intent: null, lurk: false, poison: relic(c, s, 'startPoison') };
    }),
  };
  s.fight.pouch = Math.min(s.fight.pouchMax, relic(c, s, 'startPouch'));
  startTurn(c, s);
}

function startTurn(c, s) {
  const f = s.fight;
  f.turn += 1;
  f.rollNo = 0;
  f.rerolls = c.story.rerolls + relic(c, s, 'rerolls');
  Object.assign(f, { chain: 0, last: null, visited: [f.col], pepper: 0, lure: null, moved: false });
  f.dice = s.set.map(() => ({ face: 0, k: 'num', p: 0, at: null, trapped: false, echoed: false }));
  if (f.web) {
    f.dice[pick(stream(s.master, 'web', s.fightNo, f.turn), f.dice.length)].trapped = true;
    f.web = false;
  }
  for (const e of f.enemies) {
    const d = enemyDef(c, e.id);
    const p = d.pattern[e.step % d.pattern.length];
    e.intent = p.n != null ? { k: p.k, n: Math.round(p.n * e.scale) } : { k: p.k };
    e.step += 1;
  }
  roll(s);
}

function setFace(s, i, idx) {
  const d = s.fight.dice[i];
  d.face = idx;
  d.k = s.set[i][idx].k;
  d.p = s.set[i][idx].p;
}

export function roll(s) {
  const f = s.fight;
  const r = stream(s.master, 'roll', s.fightNo, f.turn, f.rollNo);
  f.dice.forEach((d, i) => {
    const idx = pick(r, s.set[i].length);
    if (d.at === null) setFace(s, i, idx);
  });
  f.rollNo += 1;
}

export function enemyAt(f, col) {
  return f.enemies.find((e) => col >= e.col && col < e.col + e.w) || null;
}

/**
 * Augen eines Würfels beim Ablegen: Joker nach Wahl, Spiegel wie der letzte Würfel,
 * dazu Kette, Kiesel und Fundstücke für die Seitenart. Ohne Boni der Felder.
 */
export function pips(c, s, d, m = {}) {
  if (d.k === 'empty') return 0;
  const f = s.fight;
  let n = d.k === 'joker' ? (m.joker ?? 6) : d.k === 'mirror' ? (f.last ?? d.p) : d.p;
  if (n <= 2) n += relic(c, s, 'lowBonus');
  return n + f.chain + relic(c, s, 'kindBonus', d.k);
}

/** Spalten, die ein Würfel mit `p` Augen von `from` aus erreicht. Sprung erreicht jede Spalte. */
export function reachable(c, from, p, k = 'num') {
  const far = k === 'jump' ? c.story.columns : p >= c.story.moveFar ? 2 : 1;
  const out = [];
  for (let col = 0; col < c.story.columns; col++) if (col !== from && Math.abs(col - from) <= far) out.push(col);
  return out;
}

export function hitEnemy(c, s, e, n, events, via) {
  const f = s.fight;
  // Gift geht durch die Deckung des Gegners.
  const blocked = via === 'poison' ? 0 : Math.min(e.block, n);
  e.block -= blocked;
  e.hp = Math.max(0, e.hp - (n - blocked));
  events.push({ e: 'hit', uid: e.uid, id: e.id, col: e.col, n, blocked, hp: e.hp, via });
  if (e.hp === 0) {
    f.enemies = f.enemies.filter((x) => x !== e);
    events.push({ e: 'flee', uid: e.uid, id: e.id, col: e.col });
    const p = relic(c, s, 'killPouch');
    if (p) addPouch(f, p, events);
    const h = relic(c, s, 'killHeal');
    if (h) heal(s, h, events);
  }
}

function addPouch(f, n, events) {
  const before = f.pouch;
  f.pouch = Math.min(f.pouchMax, f.pouch + n);
  events.push({ e: 'pouch', n: f.pouch - before, pouch: f.pouch });
}

function addBlock(f, n, events, anchor = false) {
  f.block += n;
  if (anchor) f.anchor += n;
  events.push({ e: 'block', n, block: f.block, anchor });
}

function poisonEnemy(e, n, events) {
  e.poison += n;
  events.push({ e: 'poison', uid: e.uid, id: e.id, col: e.col, n, poison: e.poison });
}

function hurt(s, n, events, uid) {
  const f = s.fight;
  const blocked = Math.min(f.block, n);
  f.block -= blocked;
  s.hp = Math.max(0, s.hp - (n - blocked));
  events.push({ e: 'hurt', uid, n, blocked, hp: s.hp });
}

export function heal(s, n, events) {
  const got = Math.max(0, Math.min(n, s.maxHp - s.hp));
  s.hp += got;
  events.push({ e: 'heal', n: got, hp: s.hp });
  return got;
}

/** Kann der Würfel auf das Feld? Liefert einen Fehlercode oder null. */
export function placeError(c, s, m) {
  const f = s.fight;
  if (!f) return 'bad_phase';
  const d = f.dice[m.d];
  if (!d) return 'bad_die';
  if (d.at !== null) return 'die_used';
  if (!FIELDS.includes(m.f)) return 'bad_field';
  if (d.trapped && m.f !== 'mov') return 'die_trapped';
  if (d.k === 'empty' && m.f !== 'mov' && m.f !== 'trick') return 'die_empty';
  if (d.k === 'joker' && !(Number.isInteger(m.joker) && m.joker >= 1 && m.joker <= 6)) return 'need_joker';
  if (m.f === 'atk' && (d.k === 'sweep' ? f.enemies.length === 0 : !enemyAt(f, f.col))) return 'no_target';
  if (m.f === 'mov' && !reachable(c, f.col, pips(c, s, d, m), d.k).includes(m.to)) return 'bad_column';
  return null;
}

/** Kosten eines Kniffs nach Fundstücken, mindestens 1. */
export function trickCost(c, s, t) {
  return Math.max(1, t.cost - relic(c, s, 'trickDiscount'));
}

/** Gegner in den Spalten, die die Figur in diesem Zug besucht hat (Wirbel). */
export function whirlTargets(f) {
  return f.enemies.filter((e) => f.visited.some((col) => col >= e.col && col < e.col + e.w));
}

/** Kann der Kniff `t` jetzt ausgelöst werden? */
export function trickError(c, s, m) {
  const f = s.fight;
  if (!f) return 'bad_phase';
  const t = roleOf(c, s.role).tricks.find((x) => x.id === m.t);
  if (!t) return 'bad_trick';
  if (f.pouch < trickCost(c, s, t)) return 'pouch_low';
  const fx = t.effect;
  switch (fx.type) {
    case 'damage': return fx.target === 'column' && !(Number.isInteger(m.col) && enemyAt(f, m.col)) ? 'no_target' : null;
    case 'heal': return s.hp >= s.maxHp ? 'full_life' : null;
    case 'mult': return f.mult > 1 ? 'already_active' : null;
    case 'bash': return !enemyAt(f, f.col) ? 'no_target' : f.block < 1 ? 'no_block' : null;
    case 'lure': return f.lure !== null ? 'already_active' : null;
    case 'whirl': return whirlTargets(f).length === 0 ? 'no_target' : null;
    case 'shadow': return f.dodge ? 'already_active' : null;
    case 'chamomile': return s.hp >= s.maxHp && !f.dice.some((d) => d.trapped && d.at === null) ? 'full_life' : null;
    case 'bittertea': return !f.enemies.some((e) => e.poison > 0) ? 'no_poison' : null;
    default: return null;
  }
}

function attack(c, s, d, n, events) {
  const f = s.fight;
  const dmg = n * f.mult + f.firstAtk;
  f.mult = 1;
  f.firstAtk = 0;
  const vsGuard = (e) => (enemyDef(c, e.id).guardian ? relic(c, s, 'guardianAtk') : 0);
  if (d.k === 'sweep') {
    for (const e of [...f.enemies]) hitEnemy(c, s, e, Math.ceil(dmg / 2) + vsGuard(e), events, 'sweep');
    return;
  }
  const e = enemyAt(f, f.col);
  if (!e) return; // Doppelt: Das Ziel ist nach dem ersten Treffer schon geflohen.
  hitEnemy(c, s, e, dmg + vsGuard(e), events, 'atk');
  if (d.k === 'poison' && e.hp > 0) poisonEnemy(e, n, events);
}

export function place(c, s, m, events) {
  const err = placeError(c, s, m);
  if (err) fail(err);
  const f = s.fight;
  const i = m.d;
  const d = f.dice[i];
  const n = pips(c, s, d, m);
  d.at = m.f;
  f.last = n;
  const times = d.k === 'double' ? 2 : 1;
  if (m.f === 'mov') {
    events.push({ e: 'move', from: f.col, to: m.to });
    f.col = m.to;
    if (!f.visited.includes(m.to)) f.visited.push(m.to);
    const extra = (trait(c, s, 'moveBlock')?.n || 0) + relic(c, s, 'moveBlock') + (f.moved ? 0 : relic(c, s, 'firstMoveBlock'));
    f.moved = true;
    if (extra) addBlock(f, extra, events);
  } else {
    for (let t = 0; t < times; t++) {
      if (m.f === 'atk') attack(c, s, d, n, events);
      else if (m.f === 'def') {
        const low = s.hp < s.maxHp / 2 ? relic(c, s, 'lowLifeDef') : 0;
        if (d.k === 'patch') heal(s, n + low, events);
        else addBlock(f, n + low, events, d.k === 'anchor');
      } else addPouch(f, n * (d.k === 'spark' ? 2 : 1), events);
    }
  }
  if (d.k === 'chain') f.chain += 1;
  if (d.k === 'echo' && !d.echoed) {
    d.echoed = true;
    d.at = null;
    setFace(s, i, pick(stream(s.master, 'echo', s.fightNo, f.turn, i), s.set[i].length));
    events.push({ e: 'echo', d: i, p: d.p, k: d.k });
  }
}

export function trick(c, s, m, events) {
  const err = trickError(c, s, m);
  if (err) fail(err);
  const f = s.fight;
  const t = roleOf(c, s.role).tricks.find((x) => x.id === m.t);
  f.pouch -= trickCost(c, s, t);
  events.push({ e: 'trick', t: t.id, pouch: f.pouch });
  const fx = t.effect;
  switch (fx.type) {
    case 'damage': hitEnemy(c, s, enemyAt(f, m.col), fx.n, events, 'trick'); break;
    case 'heal': heal(s, fx.n, events); break;
    case 'mult': f.mult = fx.n; break;
    case 'bash': hitEnemy(c, s, enemyAt(f, f.col), f.block, events, 'trick'); break;
    case 'guard': addBlock(f, fx.n, events, true); break;
    case 'lure': f.lure = fx.col; break;
    case 'pepper': f.pepper += fx.n; break;
    case 'whirl': for (const e of whirlTargets(f)) hitEnemy(c, s, e, fx.n, events, 'trick'); break;
    case 'shadow': f.dodge = true; break;
    case 'nettle': for (const e of f.enemies) poisonEnemy(e, fx.n, events); break;
    case 'chamomile':
      heal(s, fx.n, events);
      for (const d of f.dice) d.trapped = false;
      break;
    case 'bittertea': for (const e of f.enemies) if (e.poison > 0) poisonEnemy(e, e.poison, events); break;
    default: fail('bad_trick');
  }
}

export function reroll(c, s, events) {
  const f = s.fight;
  if (f.rerolls < 1) fail('no_reroll');
  if (!f.dice.some((d) => d.at === null)) fail('tray_empty');
  f.rerolls -= 1;
  roll(s);
  events.push({ e: 'reroll' });
}

function hits(e, col, f) {
  const { k } = e.intent;
  if (k === 'strike') return col >= e.col && col < e.col + e.w;
  if (k === 'side') return col === e.col - 1 || col === e.col + e.w;
  if (k === 'aim') return f?.lure == null || col === f.lure;
  return k === 'sweep';
}

/** Schaden, den eine Absicht in Spalte `col` macht. Köder und Pfeffer aus `f` zählen mit. */
export function threat(e, col, f) {
  if (!ATTACKS.includes(e.intent.k) || !hits(e, col, f)) return 0;
  return Math.max(0, e.intent.n * (e.lurk ? 2 : 1) - (f?.pepper || 0));
}

/** Gefahr: Schaden aller Absichten zusammen in Spalte `col`. */
export function threatAt(f, col) {
  return f.enemies.reduce((sum, e) => sum + threat(e, col, f), 0);
}

/** Gegnerzug, Gift, neue Runde. Liefert true, wenn die Figur noch steht. */
export function endTurn(c, s, events) {
  const f = s.fight;
  const order = [...f.enemies].sort((a, b) => a.col - b.col);
  for (const e of order) {
    e.block = 0;
    const { k, n } = e.intent;
    events.push({ e: 'act', uid: e.uid, id: e.id, col: e.col, k, n });
    if (ATTACKS.includes(k)) {
      const dmg = threat(e, f.col, f);
      e.lurk = false;
      if (dmg > 0 && f.dodge) {
        f.dodge = false;
        events.push({ e: 'dodge', uid: e.uid, id: e.id, col: e.col });
      } else if (dmg > 0) hurt(s, dmg, events, e.uid);
      else events.push({ e: 'miss', uid: e.uid, id: e.id, col: e.col });
    } else if (k === 'armor') e.block = n;
    else if (k === 'lurk') e.lurk = true;
    else if (k === 'web' && !relic(c, s, 'noWeb')) f.web = true;
    if (s.hp === 0) return false;
  }
  // Kräuterkundler: Gift sinkt nur in jedem zweiten Zug.
  const slow = trait(c, s, 'poisonSlow') && f.turn % 2 === 1;
  for (const e of [...f.enemies]) {
    if (e.poison > 0) {
      const p = e.poison;
      if (!slow) e.poison -= 1;
      hitEnemy(c, s, e, p + relic(c, s, 'poisonBonus'), events, 'poison');
    }
  }
  const keep = trait(c, s, 'keepBlock');
  f.block = f.anchor + (keep ? Math.floor(f.block * keep.n) : 0);
  f.anchor = 0;
  s.turns += 1;
  if (f.enemies.length > 0) {
    startTurn(c, s);
    events.push({ e: 'turn', turn: f.turn });
  }
  return true;
}
