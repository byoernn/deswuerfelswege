// Prüfung der gespeicherten Werte. Ohne DOM, damit Node-Tests sie direkt aufrufen.
// Beim Laden gilt: Ein beschädigter Wert wird durch den Standard ersetzt, der Rest bleibt.
// Beim Einspielen einer Sicherung gilt: Ist das Profil oder der Tag beschädigt, wird die ganze Datei abgelehnt.
import { DATE_RE } from '../rules/daily.js';
import { LANGS } from '../i18n/i18n.js';

export const BACKUP_KIND = 'deswuerfelswege-backup';
export const BACKUP_VERSION = 1;
/** Größte Sicherung in Zeichen. Eine echte Datei hat höchstens einige 10 KB. */
export const BACKUP_LIMIT = 5e6;

const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const obj = (x) => (isObj(x) ? x : {});
const isNum = (x) => Number.isFinite(x) && x >= 0;
const num = (x) => (isNum(x) ? x : 0);
const pickBy = (x, ok) => Object.fromEntries(Object.entries(obj(x)).filter(([, v]) => ok(v)));
const strings = (x) => (Array.isArray(x) ? x.filter((v) => typeof v === 'string') : []);

/** Profil mit allen Feldern. Unbekannte Felder bleiben erhalten. */
export function cleanProfile(raw) {
  const p = obj(raw);
  const seen = obj(p.seen);
  return {
    ...p,
    best: pickBy(p.best, isNum),
    hardest: pickBy(p.hardest, isNum),
    runs: num(p.runs),
    won: num(p.won),
    dailyWon: num(p.dailyWon),
    roleWins: pickBy(p.roleWins, isNum),
    keepsakes: pickBy(p.keepsakes, isNum),
    achieved: pickBy(p.achieved, (v) => typeof v === 'string'),
    fresh: strings(p.fresh),
    seen: { ...seen, enemies: pickBy(seen.enemies, isNum), faces: pickBy(seen.faces, isNum), relics: pickBy(seen.relics, isNum) },
  };
}

export function cleanSettings(raw) {
  return { vibrate: true, sound: true, lefty: false, fast: false, ...pickBy(raw, (v) => typeof v === 'boolean') };
}

export function cleanTips(raw) {
  const o = obj(raw);
  return { on: o.on !== false, seen: strings(o.seen) };
}

/** Letzte Wahl im Aufbruch. Unbekannte Rollen und Kapitel fallen auf die ersten zurück. */
export function cleanSetout(raw, story) {
  const o = obj(raw);
  const known = (list, id) => (list.some((x) => x.id === id) ? id : list[0].id);
  return {
    role: known(story.roles, o.role),
    chapter: known(story.chapters, o.chapter),
    difficulty: Number.isInteger(o.difficulty) ? Math.min(10, Math.max(0, o.difficulty)) : 0,
    practice: o.practice === true,
  };
}

/** Eintrag des täglichen Streifzugs oder null. */
export function cleanDaily(raw) {
  const o = obj(raw);
  if (typeof o.date !== 'string' || !DATE_RE.test(o.date) || !Number.isInteger(o.tries) || o.tries < 0) return null;
  const r = o.result ?? null;
  if (r === null) return { date: o.date, tries: o.tries, result: null };
  if (!isObj(r) || !['won', 'lost', 'abandoned'].includes(r.phase) || ![r.score, r.nodes, r.total].every(isNum)) return null;
  if (!Array.isArray(r.route) || strings(r.route).length !== r.route.length) return null;
  return { date: o.date, tries: o.tries, result: { phase: r.phase, score: r.score, nodes: r.nodes, total: r.total, route: r.route } };
}

/** Hat die Prüfung nichts verworfen? Ergänzte Felder zählen nicht. */
function covers(raw, clean) {
  if (!isObj(raw)) return JSON.stringify(raw) === JSON.stringify(clean);
  return isObj(clean) && Object.keys(raw).every((k) => Object.hasOwn(clean, k) && covers(raw[k], clean[k]));
}

/** Schnappschuss mit genau einem Sitz „Hier“? Ob die Zugliste passt, prüft erst der Kern. */
export function looksLikeRun(snap) {
  return isObj(snap) && Array.isArray(snap.history) && Array.isArray(snap.seats) && snap.seats.length === 1 && snap.seats[0]?.kind === 'here';
}

const PHASES = ['map', 'fight', 'reward', 'bench', 'event', 'won', 'lost', 'abandoned'];

/**
 * Lässt sich der Zustand eines Streifzugs zeichnen? Der Kern übernimmt den gespeicherten Zustand,
 * wenn die Zugliste nicht mehr zu den Regeln passt. Er prüft ihn nicht, darum prüft ihn das Spiel.
 */
export function soundState(s, story) {
  if (!isObj(s) || s.story !== story.story.id || !PHASES.includes(s.phase)) return false;
  const chapter = story.chapters.find((x) => x.id === s.chapter);
  if (!story.roles.some((r) => r.id === s.role) || !chapter?.sections[s.section]) return false;
  if (![s.hp, s.maxHp, s.score, s.difficulty].every(isNum)) return false;
  const face = (f) => isObj(f) && story.faces.kinds.includes(f.k) && isNum(f.p);
  if (!Array.isArray(s.set) || s.set.length !== 5 || !s.set.every((d) => Array.isArray(d) && d.length === 6 && d.every(face))) return false;
  if (!Array.isArray(s.relics) || !s.relics.every((id) => story.relics.some((r) => r.id === id))) return false;
  if (!isObj(s.map) || !Array.isArray(s.map.rows) || !s.map.rows.every(Array.isArray)) return false;
  if (s.phase === 'reward' && !isObj(s.reward)) return false;
  if (s.phase !== 'fight') return true;
  const f = s.fight;
  return isObj(f) && isObj(s.node) && Array.isArray(f.dice) && f.dice.length === 5 && f.dice.every(face)
    && Array.isArray(f.enemies) && f.enemies.every((e) => isObj(e) && isObj(e.intent) && [e.hp, e.max, e.col, e.w].every(isNum) && story.enemies.some((x) => x.id === e.id))
    && [f.col, f.block, f.pouch, f.turn].every(isNum) && Array.isArray(f.stuck) && Array.isArray(f.visited);
}

/**
 * Sicherung vollständig prüfen, ohne etwas zu speichern.
 * canRestore(snap): Lässt sich der laufende Streifzug in dieser Version fortsetzen?
 * Ergebnis: { data, runLost } oder { error: 'bad' | 'newer' }.
 */
export function parseBackup(text, { story, canRestore }) {
  const bad = { error: 'bad' };
  if (typeof text !== 'string' || text.length > BACKUP_LIMIT) return bad;
  let file;
  try { file = JSON.parse(text); } catch { return bad; }
  if (!isObj(file) || file.kind !== BACKUP_KIND) return bad;
  if (Number.isInteger(file.v) && file.v > BACKUP_VERSION) return { error: 'newer' };
  if (file.v !== BACKUP_VERSION || !isObj(file.data)) return bad;
  const d = file.data;
  if (!isObj(d.profile)) return bad;
  const data = { profile: cleanProfile(d.profile) };
  if (!covers(d.profile, data.profile)) return bad;
  if (d.daily != null) {
    data.daily = cleanDaily(d.daily);
    if (!data.daily) return bad;
  }
  for (const [key, clean] of [['settings', cleanSettings], ['tips', cleanTips], ['setout', (x) => cleanSetout(x, story)]]) {
    if (d[key] == null) continue;
    if (!isObj(d[key])) return bad;
    data[key] = clean(d[key]);
  }
  if (LANGS.includes(d.lang)) data.lang = d.lang;
  const hasRun = d.run != null;
  if (hasRun && canRestore(d.run)) data.run = d.run;
  return { data, runLost: hasRun && !data.run };
}
