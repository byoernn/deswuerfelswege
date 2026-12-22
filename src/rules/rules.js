// Regelmodul: Stand eines Streifzugs und alle Züge. Rein und ohne Oberfläche.
// Bot, Simulation, Plugin und Oberfläche nutzen dieselben Funktionen.
// Werte kommen aus den Inhalten (src/content), nie aus dem Code.
import { STORIES } from '../content/index.js';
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
const fail = (code) => { throw new RuleError(code); };

export function contentOf(state) {
  return STORIES[state.story];
}

function roleOf(c, id) {
  return c.roles.find((r) => r.id === id) || fail('bad_role');
}

function enemyDef(c, id) {
  return c.enemies.find((e) => e.id === id) || fail('bad_enemy');
}

/** Seite aus den Inhalten in die Form des Stands bringen: Zahl → Zahlseite. */
function face(f) {
  return typeof f === 'number' ? { k: 'num', p: f } : { k: f.k, p: f.p };
}

/** Neuer Streifzug. options: { story, role, difficulty, practice, daily }, master: 32-Bit-Startwert. */
export function newRun(options, master) {
  const c = STORIES[options.story] || fail('bad_story');
  const role = roleOf(c, options.role);
  const s = {
    v: 1,
    story: options.story,
    role: role.id,
    difficulty: options.difficulty,
    practice: options.practice,
    daily: options.daily,
    master: master >>> 0,
    hp: role.hp,
    maxHp: role.hp,
    set: role.dice.map((d) => d.map(face)),
    fights: [...c.story.practice],
    fightNo: 0,
    phase: 'fight',
    score: 0,
    turns: 0,
    fight: null,
  };
  startFight(c, s);
  return s;
}

function startFight(c, s) {
  const def = c.fights.find((f) => f.id === s.fights[s.fightNo]) || fail('bad_fight');
  const r = stream(s.master, 'fight', s.fightNo);
  s.fight = {
    turn: 0,
    col: c.story.startColumn,
    block: 0,
    pouch: 0,
    mult: 1,
    rerolls: 0,
    rollNo: 0,
    web: false,
    dice: [],
    enemies: def.enemies.map((e, i) => {
      const d = enemyDef(c, e.id);
      return { uid: i, id: d.id, col: e.col, w: d.width, hp: d.hp, max: d.hp, block: 0, step: pick(r, d.pattern.length), intent: null, lurk: false, poison: 0 };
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
    e.intent = { ...d.pattern[e.step % d.pattern.length] };
    e.step += 1;
  }
  roll(s);
}

function roll(s) {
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

/** Spalten, die ein Würfel mit `p` Augen von `from` aus erreicht. */
export function reachable(c, from, p) {
  const far = p >= c.story.moveFar ? 2 : 1;
  const out = [];
  for (let col = 0; col < c.story.columns; col++) if (col !== from && Math.abs(col - from) <= far) out.push(col);
  return out;
}

function hitEnemy(f, e, n, events, via) {
  const blocked = Math.min(e.block, n);
  e.block -= blocked;
  e.hp = Math.max(0, e.hp - (n - blocked));
  events.push({ e: 'hit', uid: e.uid, col: e.col, n, blocked, hp: e.hp, via });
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

/** Nach jedem Zug: Ist der Kampf gewonnen? */
function checkCleared(c, s, events) {
  if (s.fight.enemies.length > 0) return;
  s.score += c.story.score.fight;
  if (s.fightNo + 1 >= s.fights.length) {
    s.phase = 'won';
    s.score += c.story.score.won + s.hp * c.story.score.life;
    events.push({ e: 'won', score: s.score });
  } else {
    const heal = Math.min(s.maxHp - s.hp, Math.ceil(s.maxHp * c.story.healAfterFight));
    s.hp += heal;
    s.phase = 'cleared';
    events.push({ e: 'cleared', heal, hp: s.hp });
  }
}

/** Kann der Würfel `d` auf das Feld? Liefert einen Fehlercode oder null. */
export function placeError(c, s, m) {
  const f = s.fight;
  const d = f.dice[m.d];
  if (!d) return 'bad_die';
  if (d.at !== null) return 'die_used';
  if (!FIELDS.includes(m.f)) return 'bad_field';
  if (d.trapped && m.f !== 'mov') return 'die_trapped';
  if (d.k === 'empty' && m.f !== 'mov' && m.f !== 'trick') return 'die_empty';
  if (m.f === 'atk' && !enemyAt(f, f.col)) return 'no_target';
  if (m.f === 'mov' && !reachable(c, f.col, d.p).includes(m.to)) return 'bad_column';
  return null;
}

/** Kann der Kniff `t` jetzt ausgelöst werden? */
export function trickError(c, s, m) {
  const f = s.fight;
  const t = roleOf(c, s.role).tricks.find((x) => x.id === m.t);
  if (!t) return 'bad_trick';
  if (f.pouch < t.cost) return 'pouch_low';
  if (t.effect.target === 'column' && !(Number.isInteger(m.col) && enemyAt(f, m.col))) return 'no_target';
  if (t.effect.type === 'mult' && f.mult > 1) return 'already_active';
  if (t.effect.type === 'heal' && s.hp >= s.maxHp) return 'full_life';
  return null;
}

function place(c, s, m, events) {
  const err = placeError(c, s, m);
  if (err) fail(err);
  const f = s.fight;
  const d = f.dice[m.d];
  d.at = m.f;
  if (m.f === 'atk') {
    const n = d.p * f.mult;
    f.mult = 1;
    hitEnemy(f, enemyAt(f, f.col), n, events, 'atk');
  } else if (m.f === 'def') {
    f.block += d.p;
    events.push({ e: 'block', n: d.p, block: f.block });
  } else if (m.f === 'mov') {
    events.push({ e: 'move', from: f.col, to: m.to });
    f.col = m.to;
  } else {
    const before = f.pouch;
    f.pouch = Math.min(c.story.pouchMax, f.pouch + d.p);
    events.push({ e: 'pouch', n: f.pouch - before, pouch: f.pouch });
  }
}

function trick(c, s, m, events) {
  const err = trickError(c, s, m);
  if (err) fail(err);
  const f = s.fight;
  const t = roleOf(c, s.role).tricks.find((x) => x.id === m.t);
  f.pouch -= t.cost;
  events.push({ e: 'trick', t: t.id, pouch: f.pouch });
  const fx = t.effect;
  if (fx.type === 'damage') hitEnemy(f, enemyAt(f, m.col), fx.n, events, 'trick');
  else if (fx.type === 'heal') {
    const n = Math.min(fx.n, s.maxHp - s.hp);
    s.hp += n;
    events.push({ e: 'heal', n, hp: s.hp });
  } else if (fx.type === 'mult') f.mult = fx.n;
}

function hits(e, col) {
  const { k } = e.intent;
  if (k === 'strike') return col >= e.col && col < e.col + e.w;
  if (k === 'side') return col === e.col - 1 || col === e.col + e.w;
  return k === 'aim' || k === 'sweep';
}

/** Schaden, den eine Absicht in Spalte `col` macht (für Vorschau, Bot und Gegnerzug). */
export function threat(e, col) {
  if (!ATTACKS.includes(e.intent.k) || !hits(e, col)) return 0;
  return e.intent.n * (e.lurk ? 2 : 1);
}

/** Gesamter Schaden aller Absichten in Spalte `col`. */
export function threatAt(f, col) {
  return f.enemies.reduce((sum, e) => sum + threat(e, col), 0);
}

function endTurn(c, s, events) {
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
    if (s.hp === 0) {
      s.phase = 'lost';
      events.push({ e: 'lost', score: s.score });
      return;
    }
  }
  for (const e of [...f.enemies]) {
    if (e.poison > 0) {
      hitEnemy(f, e, e.poison, events, 'poison');
      e.poison -= 1;
    }
  }
  f.block = 0;
  s.turns += 1;
  checkCleared(c, s, events);
  if (s.phase === 'fight') {
    startTurn(c, s);
    events.push({ e: 'turn', turn: f.turn });
  }
}

/**
 * Einen Zug ausführen. Ändert den Eingabestand nicht.
 * Liefert { state, events } oder wirft RuleError.
 */
export function applyMove(state, m) {
  if (!m || typeof m !== 'object') fail('bad_move');
  const c = contentOf(state);
  const s = structuredClone(state);
  const events = [];
  if (s.phase === 'cleared') {
    if (m.k !== 'next') fail('bad_phase');
    s.fightNo += 1;
    s.phase = 'fight';
    startFight(c, s);
    events.push({ e: 'fight', no: s.fightNo });
    return { state: s, events };
  }
  if (s.phase !== 'fight') fail('game_over');
  switch (m.k) {
    case 'place': place(c, s, m, events); break;
    case 'trick': trick(c, s, m, events); break;
    case 'reroll':
      if (s.fight.rerolls < 1) fail('no_reroll');
      if (!s.fight.dice.some((d) => d.at === null)) fail('tray_empty');
      s.fight.rerolls -= 1;
      roll(s);
      events.push({ e: 'reroll' });
      break;
    case 'end': endTurn(c, s, events); break;
    default: fail('bad_move');
  }
  if (s.phase === 'fight' && m.k !== 'end') checkCleared(c, s, events);
  return { state: s, events };
}

/** Alle gültigen Züge im aktuellen Stand (für Bot, Tests und Vorschau). */
export function legalMoves(state) {
  const c = contentOf(state);
  if (state.phase === 'cleared') return [{ k: 'next' }];
  if (state.phase !== 'fight') return [];
  const f = state.fight;
  const out = [];
  f.dice.forEach((d, i) => {
    if (d.at !== null) return;
    for (const field of FIELDS) {
      if (field === 'mov') {
        for (const to of reachable(c, f.col, d.p)) if (!placeError(c, state, { d: i, f: field, to })) out.push({ k: 'place', d: i, f: field, to });
      } else if (!placeError(c, state, { d: i, f: field })) out.push({ k: 'place', d: i, f: field });
    }
  });
  for (const t of roleOf(c, state.role).tricks) {
    if (t.effect.target === 'column') {
      for (let col = 0; col < c.story.columns; col++) if (!trickError(c, state, { t: t.id, col })) out.push({ k: 'trick', t: t.id, col });
    } else if (!trickError(c, state, { t: t.id })) out.push({ k: 'trick', t: t.id });
  }
  if (f.rerolls > 0 && f.dice.some((d) => d.at === null)) out.push({ k: 'reroll' });
  out.push({ k: 'end' });
  return out;
}

export function roleTricks(state) {
  return roleOf(contentOf(state), state.role).tricks;
}
