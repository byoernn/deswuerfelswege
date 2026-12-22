// Kampf: Würfel, Seitenarten, Felder, Kniffe, Absichten und Gegnerzug.
// Alle Funktionen arbeiten auf einem bereits kopierten Stand `s` und schreiben Ereignisse in `events`.
import { stream, pick } from './random.js';

export const FIELDS = ['atk', 'def', 'mov', 'trick'];
export const INTENTS = ['strike', 'aim', 'sweep', 'side', 'armor', 'lurk', 'web'];
export const ATTACKS = ['strike', 'aim', 'sweep', 'side'];
export const EFFECTS = ['damage', 'heal', 'mult'];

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

/** Kampf beginnen. group: [{ id, col }], scale: Faktor für Leben und Schaden (Wächter: 1). */
export function startFight(c, s, group, scale) {
  const r = stream(s.master, 'fight', s.fightNo);
  s.fight = {
    turn: 0,
    col: c.story.startColumn,
    block: 0,
    anchor: 0,
    pouch: 0,
    mult: 1,
    rerolls: 0,
    rollNo: 0,
    web: false,
    dice: [],
    enemies: group.map((g, i) => {
      const d = enemyDef(c, g.id);
      const k = d.guardian ? 1 : scale;
      const hp = Math.round(d.hp * k);
      return { uid: i, id: d.id, col: g.col, w: d.width, hp, max: hp, block: 0, step: pick(r, d.pattern.length), scale: k, intent: null, lurk: false, poison: 0 };
    }),
  };
  startTurn(c, s);
}

function startTurn(c, s) {
  const f = s.fight;
  f.turn += 1;
  f.rollNo = 0;
  f.rerolls = c.story.rerolls;
  f.dice = s.set.map(() => ({ face: 0, k: 'num', p: 0, at: null, trapped: false }));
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

export function roll(s) {
  const f = s.fight;
  const r = stream(s.master, 'roll', s.fightNo, f.turn, f.rollNo);
  f.dice.forEach((d, i) => {
    const idx = pick(r, s.set[i].length);
    if (d.at !== null) return;
    d.face = idx;
    d.k = s.set[i][idx].k;
    d.p = s.set[i][idx].p;
  });
  f.rollNo += 1;
}

export function enemyAt(f, col) {
  return f.enemies.find((e) => col >= e.col && col < e.col + e.w) || null;
}

/** Spalten, die ein Würfel von `from` aus erreicht. Sprung erreicht jede Spalte. */
export function reachable(c, from, p, k = 'num') {
  const far = k === 'jump' ? c.story.columns : p >= c.story.moveFar ? 2 : 1;
  const out = [];
  for (let col = 0; col < c.story.columns; col++) if (col !== from && Math.abs(col - from) <= far) out.push(col);
  return out;
}

export function hitEnemy(f, e, n, events, via) {
  const blocked = Math.min(e.block, n);
  e.block -= blocked;
  e.hp = Math.max(0, e.hp - (n - blocked));
  events.push({ e: 'hit', uid: e.uid, id: e.id, col: e.col, n, blocked, hp: e.hp, via });
  if (e.hp === 0) {
    f.enemies = f.enemies.filter((x) => x !== e);
    events.push({ e: 'flee', uid: e.uid, id: e.id, col: e.col });
  }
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
  if (m.f === 'atk' && (d.k === 'sweep' ? f.enemies.length === 0 : !enemyAt(f, f.col))) return 'no_target';
  if (m.f === 'mov' && !reachable(c, f.col, d.p, d.k).includes(m.to)) return 'bad_column';
  return null;
}

/** Kann der Kniff `t` jetzt ausgelöst werden? */
export function trickError(c, s, m) {
  const f = s.fight;
  if (!f) return 'bad_phase';
  const t = roleOf(c, s.role).tricks.find((x) => x.id === m.t);
  if (!t) return 'bad_trick';
  if (f.pouch < t.cost) return 'pouch_low';
  if (t.effect.target === 'column' && !(Number.isInteger(m.col) && enemyAt(f, m.col))) return 'no_target';
  if (t.effect.type === 'mult' && f.mult > 1) return 'already_active';
  if (t.effect.type === 'heal' && s.hp >= s.maxHp) return 'full_life';
  return null;
}

function attack(f, d, events) {
  const n = d.p * f.mult;
  f.mult = 1;
  if (d.k === 'sweep') {
    for (const e of [...f.enemies]) hitEnemy(f, e, Math.ceil(n / 2), events, 'sweep');
    return;
  }
  const e = enemyAt(f, f.col);
  if (!e) return; // Doppelt: Das Ziel ist nach dem ersten Treffer schon geflohen.
  hitEnemy(f, e, n, events, 'atk');
  if (d.k === 'poison' && e.hp > 0) {
    e.poison += d.p;
    events.push({ e: 'poison', uid: e.uid, id: e.id, col: e.col, n: d.p, poison: e.poison });
  }
}

export function place(c, s, m, events) {
  const err = placeError(c, s, m);
  if (err) fail(err);
  const f = s.fight;
  const d = f.dice[m.d];
  d.at = m.f;
  const times = d.k === 'double' ? 2 : 1;
  if (m.f === 'mov') {
    events.push({ e: 'move', from: f.col, to: m.to });
    f.col = m.to;
    return;
  }
  for (let i = 0; i < times; i++) {
    if (m.f === 'atk') attack(f, d, events);
    else if (m.f === 'def') {
      if (d.k === 'patch') heal(s, d.p, events);
      else {
        f.block += d.p;
        if (d.k === 'anchor') f.anchor += d.p;
        events.push({ e: 'block', n: d.p, block: f.block, anchor: d.k === 'anchor' });
      }
    } else {
      const before = f.pouch;
      f.pouch = Math.min(c.story.pouchMax, f.pouch + d.p * (d.k === 'spark' ? 2 : 1));
      events.push({ e: 'pouch', n: f.pouch - before, pouch: f.pouch });
    }
  }
}

export function trick(c, s, m, events) {
  const err = trickError(c, s, m);
  if (err) fail(err);
  const f = s.fight;
  const t = roleOf(c, s.role).tricks.find((x) => x.id === m.t);
  f.pouch -= t.cost;
  events.push({ e: 'trick', t: t.id, pouch: f.pouch });
  const fx = t.effect;
  if (fx.type === 'damage') hitEnemy(f, enemyAt(f, m.col), fx.n, events, 'trick');
  else if (fx.type === 'heal') heal(s, fx.n, events);
  else if (fx.type === 'mult') f.mult = fx.n;
}

export function reroll(c, s, events) {
  const f = s.fight;
  if (f.rerolls < 1) fail('no_reroll');
  if (!f.dice.some((d) => d.at === null)) fail('tray_empty');
  f.rerolls -= 1;
  roll(s);
  events.push({ e: 'reroll' });
}

function hits(e, col) {
  const { k } = e.intent;
  if (k === 'strike') return col >= e.col && col < e.col + e.w;
  if (k === 'side') return col === e.col - 1 || col === e.col + e.w;
  return k === 'aim' || k === 'sweep';
}

/** Schaden, den eine Absicht in Spalte `col` macht. */
export function threat(e, col) {
  if (!ATTACKS.includes(e.intent.k) || !hits(e, col)) return 0;
  return e.intent.n * (e.lurk ? 2 : 1);
}

/** Gefahr: Schaden aller Absichten zusammen in Spalte `col`. */
export function threatAt(f, col) {
  return f.enemies.reduce((sum, e) => sum + threat(e, col), 0);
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
      const dmg = threat(e, f.col);
      e.lurk = false;
      if (dmg > 0) hurt(s, dmg, events, e.uid);
      else events.push({ e: 'miss', uid: e.uid, id: e.id, col: e.col });
    } else if (k === 'armor') e.block = n;
    else if (k === 'lurk') e.lurk = true;
    else if (k === 'web') f.web = true;
    if (s.hp === 0) return false;
  }
  for (const e of [...f.enemies]) {
    if (e.poison > 0) {
      hitEnemy(f, e, e.poison, events, 'poison');
      e.poison -= 1;
    }
  }
  f.block = f.anchor;
  f.anchor = 0;
  s.turns += 1;
  if (f.enemies.length > 0) {
    startTurn(c, s);
    events.push({ e: 'turn', turn: f.turn });
  }
  return true;
}
