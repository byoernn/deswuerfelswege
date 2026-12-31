// Einstieg der Web-App (M5): Lager, Stadtkarte, Aufbruch, täglicher Streifzug, Logbuch, Anleitung, Info, Streifzug.
// Ein Streifzug ist eine lokale Partie über den TrueGames-Kern (LocalRoom, 1 Sitz „Hier“).
// Der Bildschirm im Streifzug folgt der Phase des Stands: Weg, Kampf, Beute, Werkbank, Ereignis, Ende.
import { t, setCatalog, pickLang, currentLang } from '../i18n/i18n.js';
import { createCore, createDiag, createNavigation, openFile, saveFile } from '../../vendor/truegames-core/client/index.js';
import plugin from '../plugin/index.js';
import {
  contentOf, chapterOf, placeError, trickError, enemyAt, threatAt, roleTricks, nextChoices, pips, fieldBonus, trickCost, eventOptionError, RULES, ATTACKS,
} from '../rules/rules.js';
import { STORIES, DEFAULT_STORY } from '../content/index.js';
import { fieldArt, pip, enemy as enemyArt, die as dieArt, icon, storeroom } from './art.js';
import * as scenes from './scenes.js';
const { sectionScene, eventScene, portrait, backdrop, endScene } = scenes;
import { store } from './store.js';
import { h, raw, patch } from './dom.js';
import { playEvents, isPlaying, skip, stopFx, places, keepFleeing, settle, rollDice, pulseField } from './fightfx.js';
import { BACKUP_KIND, BACKUP_VERSION, cleanProfile, cleanSettings, cleanTips, cleanSetout, cleanDaily, looksLikeRun, soundState, parseBackup } from './savegame.js';
import { stampAchievements, progressOf, writeProgress } from './progress.js';
import { play, unlock, setSoundEnabled } from './sound.js';
import { dailySeed, dailyPlan, todayUTC } from '../rules/daily.js';

const app = document.getElementById('app');
const live = document.getElementById('live');
const core = createCore({ plugin });
// Diagnose (truegames-core/docs/diagnose.md): standardmäßig aus, nur die Person schaltet sie ein.
// Nie an diag.log() geben: Spielstände, Eingaben, Namen.
const diag = createDiag({ service: 'deswuerfelswege', version: plugin.version });
const HOLD_MS = 400;
const NODE_ICON = { fight: 'fight', elite: 'elite', bench: 'hammer', supply: 'bread', event: 'event', guardian: 'crown' };
const NODE_LIST = ['fight', 'elite', 'bench', 'supply', 'event', 'guardian'];
const ROUTE = { map: '#/zug/weg', fight: '#/zug/kampf', reward: '#/zug/knoten', bench: '#/zug/knoten', event: '#/zug/knoten', won: '#/zug/ende', lost: '#/zug/ende', abandoned: '#/zug/ende' };
const STORY = STORIES[DEFAULT_STORY];

let settings = cleanSettings(store.get('settings', null));
setSoundEnabled(settings.sound);
let room = null;
// Zustand der Oberfläche, nicht des Spiels.
const ui = { sel: null, targeting: null, msg: '', prev: null, menu: false, showSet: false, pickFace: null, benchOp: 'up', benchSel: [], joker: null, stories: [] };
let setout = cleanSetout(store.get('setout', null), STORY);

// ---------- Hilfen ----------

function bar(value, max, cls) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (100 * value) / max)) : 0;
  return h('div', { class: `bar ${cls}` }, h('div', { class: 'fill', style: `width:${pct}%` }));
}

function announce(text) {
  live.textContent = '';
  setTimeout(() => { live.textContent = text; }, 20);
}

/** Faktor für Wartezeiten: „schnell“ halbiert sie. */
const pace = () => (settings.fast ? 0.5 : 1);

function saveSettings(patch) {
  settings = { ...settings, ...patch };
  store.set('settings', settings);
  setSoundEnabled(settings.sound);
  applySettings();
}

function applySettings() {
  document.body.classList.toggle('lefty', !!settings.lefty);
  document.body.classList.toggle('fast', !!settings.fast);
}

/** Klänge zu einem Zug außerhalb des Kampfs: höchstens 2, der zweite leicht versetzt. Im Kampf klingt jeder Treffer (fightfx.js). */
function sounds(move, events, before, after) {
  const out = [];
  const has = (name) => events.some((e) => e.e === name);
  if (has('won')) out.push('victory');
  else if (has('lost')) out.push('defeat');
  else if (after.phase === 'fight' && before?.phase !== 'fight') out.push(after.node?.type === 'guardian' ? 'guardian' : 'roll');
  else if (move.k === 'path') out.push('step');
  else {
    if (has('hurt')) out.push(events.some((e) => e.e === 'hurt' && e.via === 'venom') ? 'poison' : 'hurt');
    else if (has('heal') && events.some((e) => e.e === 'heal' && e.n > 0)) out.push('heal');
    if (after.phase === 'reward' && before?.phase !== 'reward') out.push('reward');
    if (move.k === 'pick' || move.k === 'bench' || move.k === 'event') out.push('click');
  }
  out.slice(0, 2).forEach((name, i) => (i ? setTimeout(() => play(name), 140 * pace()) : play(name)));
}

function vibrate(pattern = 10) {
  if (settings.vibrate && navigator.vibrate) navigator.vibrate(pattern);
}

const enemyName = (id) => t(`enemy.${id}`);
const faceName = (f) => (STORY.faces.fixed.includes(f.k) ? t(`face.${f.k}`) : t('face.label', { name: t(`face.${f.k}`), p: f.p }));
const errText = (code) => {
  const key = `err.${code}`;
  const text = t(key);
  return text === key ? t('err.other') : text;
};

function setMsg(text) {
  ui.msg = text;
  const el = document.getElementById('msg');
  if (el) el.textContent = text;
}

/** Eine Würfelseite als Knopf oder Bild. */
function faceTile(f, attrs = {}) {
  // Ohne Klick ist die Seite ein Bild mit Namen (role img), sonst ein Knopf.
  return h(attrs.onclick ? 'button' : 'span', { class: 'face', role: attrs.onclick ? null : 'img', 'aria-label': `${faceName(f)}. ${t(`face.${f.k}.desc`)}`, title: t(`face.${f.k}.desc`), ...attrs }, raw(dieArt(f.p, { kind: f.k })));
}

function profile() {
  return cleanProfile(store.get('profile', null));
}

// ---------- Sprache und Routen ----------

async function loadLang(code) {
  const res = await fetch(new URL(`../i18n/${code}.json`, import.meta.url));
  setCatalog(code, await res.json());
  document.documentElement.lang = code;
  document.title = t('app.title');
}

// Zurück-Taste: Verlauf vom Startbildschirm zur aktuellen Ansicht
const nav = createNavigation({ parent: (hash) => (hash === '#/aufbruch' ? '#/karte' : '#/') });
// Fenster über einer Ansicht liegen auch im Verlauf: „Zurück“ schließt das oberste.
{
  const open = document.getElementsByClassName('overlay');
  const check = nav.watch(app, {
    isOpen: () => open.length > 0,
    onBack: () => {
      if (ui.joker) ui.joker = null;
      else if (ui.dieInfo != null) ui.dieInfo = null;
      else if (ui.info) ui.info = null;
      else if (ui.showSet) ui.showSet = false;
      else if (ui.menu) ui.menu = false;
      else ui.stories.shift();
      if (location.hash.startsWith('#/zug')) renderRun(); // sonst zeichnet gleich die neue Ansicht
    },
  });
  new MutationObserver(check).observe(app, { childList: true, subtree: true });
}

function go(hash) {
  if (location.hash === hash) render();
  else nav.go(hash);
}

function render() {
  renderRoute();
  if (!ui.route.startsWith('#/zug')) focusScreen(ui.route); // Streifzug: renderRun setzt den Fokus
}

function renderRoute() {
  const route = location.hash || '#/';
  if (room && !room.result && elsewhere()) dropRoom(); // inzwischen hat ein anderes Fenster weitergespielt
  if (!room) known = store.raw('run');
  stopFx();
  renderDiagBand();
  document.body.classList.toggle('in-fight', route === '#/zug/kampf');
  if (route !== ui.route) {
    window.scrollTo(0, 0);
    ui.importAsk = null;
  }
  ui.route = route;
  if (route === '#/anleitung') return renderRules();
  if (route === '#/aufbruch') return renderSetout();
  if (route === '#/logbuch') return renderLogbook();
  if (route === '#/karte') return renderCity();
  if (route === '#/tag') return renderDaily();
  if (route === '#/info') return renderInfo();
  if (route.startsWith('#/zug')) {
    if (!room && !restore()) return go('#/');
    return renderRun();
  }
  return renderStart();
}

// Nach einem Wechsel des Bildschirms steht der Fokus auf der Hauptüberschrift. So sagen Screenreader
// den neuen Bildschirm an, und Tab beginnt oben. Ein Element mit autofocus hat Vorrang.
function focusScreen(key) {
  if (key === ui.focused) return;
  ui.focused = key;
  const a = document.activeElement;
  if (a && a !== document.body && document.contains(a)) return;
  const h1 = app.querySelector('h1');
  if (!h1) return;
  h1.tabIndex = -1;
  h1.focus({ preventScroll: true });
}

/** Bildschirm passend zur Phase; die Route folgt ohne neuen Eintrag im Verlauf. */
function renderRun() {
  if (isPlaying()) stopFx();
  const s = room.state;
  const want = ROUTE[s.phase] || '#/zug/weg';
  if (location.hash !== want) { history.replaceState(history.state, '', want); nav.sync(); }
  document.body.classList.toggle('in-fight', want === '#/zug/kampf');
  const screen = { map: renderMap, reward: renderReward, bench: renderBench, event: renderEvent, fight: renderFight }[s.phase] || renderEnd;
  screen();
  if (!app.querySelector('h1')) app.firstElementChild.prepend(runHeading(s));
  focusScreen(`run:${s.phase}:${s.section}:${s.pos?.row}:${s.pos?.i}:${ui.stories.length}`);
  if (s.phase === 'fight') return; // renderFight setzt Karten und Hinweise selbst
  if (ui.stories.length) {
    app.firstElementChild.append(storyOverlay());
    app.querySelector('.story [autofocus]')?.focus();
  } else {
    const tip = tipBox(s);
    if (tip && tip.classList.contains('tip-inline')) app.firstElementChild.prepend(tip);
    else if (tip) app.firstElementChild.append(tip);
  }
}

/** Jede Seite braucht eine Hauptüberschrift; im Streifzug ist sie unsichtbar (Ort des Kapitels). */
function runHeading(s) {
  return h('h1', { class: 'sr-only', tabindex: '-1' }, `${t('app.title')}: ${t(`chapter.${chapterOf(s).id}`)}`);
}

// ---------- Hinweise (Anleitung) ----------

// Hinweise, die unten stehen: Gegner, Schale und die Felder der ersten Reihe bleiben frei. Alle anderen stehen oben.
const TIPS_BOTTOM = new Set(['place', 'intent', 'def']);
// Auf Seiten zum Scrollen steht der Hinweis am Seitenanfang und schiebt den Inhalt nach unten.
const TIPS_INLINE = new Set(['reward', 'bench', 'event']);

function tips() {
  return cleanTips(store.get('tips', null));
}

/** Nächster Hinweis zum Stand, oder null. Jeder Hinweis erscheint einmal. */
function tipFor(s) {
  const tp = tips();
  if (!tp.on || ui.menu || ui.showSet || ui.joker || ui.info || ui.dieInfo != null) return null;
  const want = (id) => (tp.seen.includes(id) ? null : id);
  const f = s.fight;
  if (s.phase === 'map') return want('map');
  if (s.phase === 'reward') return want('reward');
  if (s.phase === 'bench') return want('bench');
  if (s.phase === 'event') return want('event');
  if (s.phase !== 'fight' || !f) return null;
  const used = f.dice.filter((d) => d.at !== null).length;
  // Erst ablegen, dann lesen: Der erste Würfel braucht kein „Verstanden“.
  if (f.turn === 1 && used === 0) return want('place');
  if (f.turn === 1 && used < f.dice.length) return want('intent') || want('def');
  if (used === f.dice.length) return want('end');
  if (f.turn >= 2) return want('move') || want('trick') || want('reroll');
  return null;
}

function seenTip(id) {
  const tp = tips();
  store.set('tips', { ...tp, seen: [...tp.seen, id] });
}

// Wer tut, was der Hinweis erklärt, hat ihn verstanden: Zug → Hinweis.
const TIP_DONE = { path: 'map', place: 'place', end: 'end', reroll: 'reroll' };

function tipBox(s) {
  const id = tipFor(s);
  ui.tip = id;
  if (!id) return null;
  const done = () => { seenTip(id); renderRun(); };
  const off = () => { store.set('tips', { ...tips(), on: false }); renderRun(); };
  return h('div', { key: `tip:${id}`, class: `tip ${TIPS_INLINE.has(id) ? 'tip-inline' : TIPS_BOTTOM.has(id) ? 'tip-bottom' : 'tip-top'}`, role: 'note', 'aria-label': t('tip.title') },
    h('p', {}, h('b', {}, t(`tip.${id}.title`)), ' ', t(`tip.${id}`)),
    h('div', { class: 'row' },
      h('button', { class: 'btn small primary', onclick: done }, t('tip.ok')),
      h('button', { class: 'btn small', onclick: off }, t('tip.off'))));
}

/** Geführter Übungs-Streifzug aus der Anleitung: Schenke, Nadelfechter, alle Hinweise neu. */
function startGuided() {
  store.set('tips', { on: true, seen: [] });
  setout = { ...setout, chapter: STORY.chapters[0].id, role: STORY.roles[0].id, difficulty: 0, practice: true };
  startRun();
}

// ---------- Geschichte ----------

/** Szene des aktuellen Abschnitts, Pip mit dem Zubehör der Rolle. */
function sceneOf(s) {
  return sectionScene(chapterOf(s).sections[s.section].id, s.role);
}

function queueStory(card) {
  ui.stories.push(card);
}

function storyOverlay() {
  const card = ui.stories[0];
  return h('div', { key: 'story', class: 'overlay story' }, h('div', { class: 'card wide', role: 'dialog', 'aria-modal': 'true', 'aria-label': card.title },
    h('div', { class: `story-art${card.enemy ? ' foe' : ''}` }, raw(card.art)),
    h('h2', {}, card.title),
    h('p', { class: 'story-text' }, card.text),
    h('button', { class: 'btn primary', autofocus: true, onclick: () => { ui.stories.shift(); renderRun(); } }, t('story.next'))));
}

// ---------- Streifzug ----------

// Zwei Fenster teilen sich einen Speicher (Muster aus Letzter Befehl). known: Text des Streifzugs, den dieses Fenster zuletzt gelesen oder geschrieben hat.
let known = null;
/** Liegt ein anderer Streifzug im Speicher? Gelöscht heißt: hier weiterspielen. */
function elsewhere() {
  const raw = store.raw('run');
  if (raw === null) known = null;
  return raw !== known;
}

/** Hat ein anderes Fenster geschrieben, gilt dessen Stand. */
function save() {
  if (!room || elsewhere()) return;
  if (room.result) store.remove('run');
  else store.set('run', room.snapshot());
  known = store.raw('run');
}

function dropRoom() {
  room?.close();
  room = null;
  ui.stories = [];
  ui.later = null;
}

/** Ein anderes Fenster hat weitergespielt: dessen Streifzug zeigen, nie den eigenen älteren darüberschreiben. Liefert, ob der Stand gewechselt hat. */
function follow() {
  if (!elsewhere()) return false;
  dropRoom();
  if (restore()) {
    ui.msg = t('run.other');
    announce(ui.msg);
    go('#/zug/weg');
  } else go('#/');
  return true;
}

/** Beim Zurückkehren: im Streifzug den neueren Stand zeigen, im Lager die Knöpfe auffrischen. */
function comeBack() {
  if (document.hidden || isPlaying() || !elsewhere()) return;
  if (ui.route?.startsWith('#/zug')) { if (room && !room.result) follow(); } else if (ui.route === '#/') render();
}
document.addEventListener('visibilitychange', comeBack);
window.addEventListener('focus', comeBack);
window.addEventListener('storage', (e) => { if ((e.key === null || e.key === 'dww.v1.run') && document.hasFocus()) comeBack(); });

/** Zahlen am Ende eines Streifzugs. Übungen zählen nicht. */
function recordResult() {
  const s = room.state;
  if (s.practice) return;
  if (s.daily) recordDaily(s);
  const p = profile();
  p.runs += 1;
  if (s.phase === 'won') {
    p.won += 1;
    p.roleWins = { ...p.roleWins, [s.role]: (p.roleWins?.[s.role] || 0) + 1 };
    p.hardest[s.chapter] = Math.max(p.hardest[s.chapter] ?? -1, s.difficulty);
  }
  ui.record = s.phase === 'won' && s.score > (p.best[s.chapter] || 0);
  p.best[s.chapter] = Math.max(p.best[s.chapter] || 0, s.score);
  saveProfile(p);
}

/** Profil sichern, neue Erfolge stempeln, Kopie für die TrueGames-App schreiben. */
function saveProfile(p) {
  // `fresh`: seit dem letzten Aufbruch erreicht. Das Ende und das Logbuch heben sie hervor.
  p.fresh.push(...stampAchievements(p, STORY));
  store.set('profile', p);
  writeProgress(p, STORY);
}

/** Logbuch und Andenken: was Pip in diesem Zug begegnet ist. */
function track(s, events) {
  const p = profile();
  let changed = false;
  const mark = (group, id) => {
    if (!p.seen[group][id]) { p.seen[group][id] = 1; changed = true; }
  };
  for (const e of s.fight?.enemies || []) mark('enemies', e.id);
  for (const o of s.reward?.offers || []) mark('faces', o.k);
  for (const d of s.set) for (const f of d) if (f.k !== 'num') mark('faces', f.k);
  for (const id of s.relics) mark('relics', id);
  for (const e of events) {
    if (e.e !== 'cleared' || e.type !== 'guardian' || s.practice) continue;
    for (const g of chapterOf(s).sections[s.section].guardian) {
      const k = contentOf(s).enemies.find((x) => x.id === g.id).keepsake;
      if (k) { p.keepsakes[k] = (p.keepsakes[k] || 0) + 1; changed = true; }
    }
  }
  if (changed) saveProfile(p);
}

function attach(r) {
  room?.close();
  room = r;
  Object.assign(ui, { sel: null, targeting: null, msg: '', menu: false, showSet: false, pickFace: null, benchSel: [], joker: null, dieInfo: null, info: null });
  room.on('moved', onMoved);
  room.on('undone', () => {
    ui.sel = null;
    save();
    renderRun();
  });
  room.on('resigned', () => {
    recordResult();
    save();
    renderRun();
  });
}

async function startRun(daily = null) {
  if (follow()) return;
  store.remove('run');
  const old = profile();
  if (old.fresh.length) saveProfile({ ...old, fresh: [] });
  if (!daily) store.set('setout', setout);
  const options = { ...(daily ? { daily } : { chapter: STORY.chapters[0].id, ...setout }), rules: RULES };
  attach(await core.createRoom({ options, seats: [{ kind: 'here', name: 'Pip' }] }));
  track(room.state, []);
  save();
  const s = room.state;
  const sec = chapterOf(s).sections[0].id;
  ui.later = null;
  // Wer das Kapitel schon einmal gespielt hat, kennt den Anfang.
  ui.stories = profile().best[s.chapter] != null ? [] : [
    { art: portrait(s.role), title: t(`story.${s.chapter}.start.title`), text: t(`story.${s.chapter}.start`) },
    { art: sceneOf(s), title: t(`story.section.${sec}.title`), text: t(`story.section.${sec}`) },
  ];
  go('#/zug/weg');
}

/** Noch nie gekämpft: kein Gegner im Logbuch. */
const isNew = () => !Object.keys(profile().seen.enemies).length;

/** „Spielen“: mit der letzten Wahl auf den Weg. Beim allerersten Mal direkt in den ersten Kampf, die Geschichte folgt danach. */
async function startNow() {
  if (follow()) return;
  if (!isNew()) {
    setout = { ...setout, practice: false };
    return startRun();
  }
  setout = { ...setout, chapter: STORY.chapters[0].id, role: STORY.roles[0].id, difficulty: 0, practice: false };
  store.set('setout', setout);
  const r = await core.createRoom({ options: { ...setout, rules: RULES }, seats: [{ kind: 'here', name: 'Pip' }] });
  r.move(0, { k: 'path', n: Math.floor(r.state.map.rows[0].length / 2) });
  attach(r);
  track(r.state, []);
  save();
  ui.stories = [];
  ui.later = { art: portrait(r.state.role), title: t('story.first.title'), text: t('story.first') };
  play('roll');
  go('#/zug/kampf');
  setTimeout(announceTurn, 600 * pace());
}

/** Baut den Streifzug aus dem Schnappschuss auf. Passt er nicht zu dieser Version, liefert sie null. */
function tryRestore(snap) {
  try {
    if (!looksLikeRun(snap)) return null;
    const r = core.restoreRoom(snap);
    if (soundState(r.state, STORY)) return r;
    r.close();
    return null;
  } catch {
    return null;
  }
}

function canRestore(snap) {
  const r = tryRestore(snap);
  r?.close();
  return !!r;
}

/** Gespeicherter Streifzug: 'none', 'ok' oder 'lost' (nicht fortsetzbar, zum Beispiel nach einer Regeländerung). */
let runCheck = { key: null, state: 'none' };
function runState() {
  const snap = store.get('run', null);
  if (snap === null) return 'none';
  if (room && !room.result) return 'ok';
  const key = `${snap.seed}:${snap.seq}`;
  if (runCheck.key !== key) {
    runCheck = { key, state: canRestore(snap) ? 'ok' : 'lost' };
    if (runCheck.state === 'lost') diag.log('WARN', 'run.restore_failed', 'run.restore_failed');
  }
  return runCheck.state;
}

/** Der Schnappschuss bleibt liegen, wenn er nicht passt. Das Lager erklärt es dann (lostRunBox). */
function restore() {
  known = store.raw('run');
  const r = tryRestore(store.get('run', null));
  if (r) attach(r);
  return !!r;
}

function lostRunBox() {
  return h('div', { class: 'report lostrun', role: 'group', 'aria-labelledby': 'lostrun-title' },
    h('h2', { id: 'lostrun-title' }, t('start.lost.title')),
    h('p', {}, t('start.lost.text')),
    h('button', { class: 'btn small', onclick: () => { store.remove('run'); render(); } }, t('start.lost.ok')));
}

function act(move) {
  if (!room || room.result || isPlaying() || follow()) return;
  ui.prev = room.state;
  const err = room.move(0, move);
  if (err) setMsg(errText(err));
}

function onMoved({ move, events }) {
  ui.sel = null;
  ui.targeting = null;
  if (ui.tip && TIP_DONE[move.k] === ui.tip) seenTip(ui.tip);
  if (move.k !== 'pick') ui.pickFace = null;
  if (move.k === 'bench') ui.benchSel = [];
  track(room.state, events);
  if (events.some((e) => e.e === 'won' || e.e === 'lost')) recordResult();
  const st = room.state;
  if (events.some((e) => e.e === 'section')) {
    const sec = chapterOf(st).sections[st.section].id;
    queueStory({ art: sceneOf(st), title: t(`story.section.${sec}.title`), text: t(`story.section.${sec}`) });
  }
  if (st.phase === 'fight' && ui.prev?.phase !== 'fight' && st.node?.type === 'guardian') {
    const g = st.fight.enemies[0];
    queueStory({ art: enemyArt(g.id, g.w), enemy: true, title: t(`enemy.${g.id}`), text: t(`story.guardian.${g.id}`) });
  }
  if (ui.later && st.phase === 'map') {
    queueStory(ui.later);
    ui.later = null;
  }
  save();
  if (move.k === 'place') vibrate();
  const lines = events.map(logLine).filter(Boolean);
  ui.msg = lines.slice(-4).join(' · ');
  if (ui.prev?.phase === 'fight' && app.querySelector('.fight')) playFight(move, events, ui.prev, st);
  else {
    sounds(move, events, ui.prev, st);
    renderRun();
    if (st.phase === 'fight') rollDice(st.fight.dice.map((_, i) => i), pace());
  }
  if (lines.length) announce(lines.join('. '));
  if (events.some((e) => e.e === 'turn') || (st.phase === 'fight' && ui.prev?.phase !== 'fight')) setTimeout(announceTurn, 600 * pace());
}

/**
 * Zug im Kampf zeigen. Der Stand ist hier schon gespeichert.
 * Eigene Züge: sofort der neue Stand, die Bewegung läuft daneben. Gegnerzug und Ende des Kampfs: erst der Ablauf, dann der neue Stand.
 */
function playFight(move, events, prev, next) {
  const speed = pace();
  const guardians = new Set(contentOf(prev).enemies.filter((e) => e.guardian).map((e) => e.id));
  const maxLife = new Map(prev.fight.enemies.map((e) => [e.uid, e.max]));
  const hold = move.k === 'end' || next.phase !== 'fight';
  const ctx = {
    hold,
    pace: speed,
    guard: prev.fight.block,
    maxHp: prev.maxHp,
    maxOf: (uid) => maxLife.get(uid) ?? 0,
    isGuardian: (id) => guardians.has(id),
    fleeText: (e) => t('log.flee', { name: enemyName(e.id) }),
    line: (e) => { if (hold) { const text = logLine(e); if (text) setMsg(text); } },
    sound: play,
    vibrate,
  };
  if (hold) {
    ctx.done = () => {
      const before = places();
      renderRun();
      if (next.phase === 'fight') {
        settle(before, speed);
        play('roll');
        rollDice(next.fight.dice.map((_, i) => i), speed);
      } else play({ won: 'victory', lost: 'defeat', reward: 'reward' }[next.phase] || 'click');
    };
    ui.sel = null;
    if (move.k === 'place') app.querySelector(`.die[data-die="${move.d}"]`)?.classList.add('used');
    playEvents(events.filter((e) => e.e !== 'turn'), ctx);
    return;
  }
  const before = places();
  renderRun();
  keepFleeing(events.filter((e) => e.e === 'flee').map((e) => e.uid), before);
  settle(before, speed);
  if (move.k === 'place') pulseField(move, speed);
  if (move.k === 'reroll') {
    play('reroll');
    rollDice(next.fight.dice.flatMap((d, i) => (d.at === null ? [i] : [])), speed);
  }
  const echo = events.find((e) => e.e === 'echo');
  if (echo) rollDice([echo.d], speed);
  playEvents(events, ctx);
}

// Ein Tipp während eines Ablaufs überspringt ihn. Er löst sonst nichts aus, sonst träfe er Knöpfe des neuen Stands.
{
  let swallow = false;
  document.addEventListener('pointerdown', (ev) => {
    swallow = isPlaying();
    if (!swallow) return;
    ev.preventDefault();
    ev.stopPropagation();
    skip();
  }, true);
  document.addEventListener('click', (ev) => {
    if (!swallow || ev.detail === 0) return;
    swallow = false;
    ev.preventDefault();
    ev.stopPropagation();
  }, true);
}

function announceTurn() {
  const f = room?.state.fight;
  if (!f || room.state.phase !== 'fight') return;
  announce(t('log.turn', { n: f.turn, dice: f.dice.map((d) => d.p).join(', ') }));
}

function logLine(e) {
  const name = e.id ? enemyName(e.id) : '';
  switch (e.e) {
    case 'hit': return e.blocked && e.n === e.blocked ? t('log.blocked', { name, n: e.blocked }) : t('log.hit', { name, n: e.n - e.blocked });
    case 'flee': return t('log.flee', { name });
    case 'hurt': if (e.via === 'venom') return t('log.venomHurt', { n: e.n });
      return e.n - e.blocked > 0 ? t('log.hurt', { n: e.n - e.blocked }) : t('log.saved', { n: e.blocked });
    case 'miss': return t('log.miss', { name });
    case 'heal': return e.n > 0 ? t('log.heal', { n: e.n }) : null;
    case 'block': return t('log.block', { n: e.n });
    case 'pouch': return t('log.pouch', { n: e.n });
    case 'poison': return t('log.poison', { name, n: e.n });
    case 'act': return e.k === 'armor' ? t('log.armor', { name }) : e.k === 'lurk' ? t('log.lurk', { name }) : e.k === 'web' ? t('log.web', { name }) : null;
    case 'trick': return t(`trick.${e.t}`);
    case 'section': return t('log.section', { section: t(`section.${chapterOf(room.state).sections[e.section].id}`) });
    case 'relic': return t('log.relic', { name: t(`relic.${e.id}`) });
    case 'loseRelic': return t('log.loseRelic', { name: t(`relic.${e.id}`) });
    case 'echo': return t('log.echo', { n: e.d + 1 });
    case 'dodge': return t('log.dodge', { name });
    case 'upgrade': return t('log.upgrade', { p: e.p });
    case 'convert': return t('log.convert', { name: t(`face.${e.k}`) });
    case 'maxHp': return t('log.maxHp', { n: e.maxHp });
    case 'summon': return t('log.summon', { name: enemyName(e.by) });
    case 'swap': return t('log.swap', { name });
    case 'stick': return t('log.stick', { name });
    case 'steal': return t('log.steal', { name, n: e.n });
    case 'venom': return t('log.venom', { name, n: e.n });
    case 'cure': return t('log.cure', { n: e.n });
    default: return null;
  }
}

// ---------- Lager (Start) und Anleitung ----------

function shelf(p) {
  const all = STORY.enemies.filter((e) => e.keepsake);
  const got = all.filter((e) => p.keepsakes[e.keepsake]);
  if (!got.length) return h('p', { class: 'shelf-empty' }, t('start.shelf.empty'));
  return h('div', { class: 'shelf', role: 'list', 'aria-label': t('start.shelf') }, got.map((e) => h('div', {
    class: 'keepsake', role: 'listitem', title: t(`keepsake.${e.keepsake}.desc`),
  }, raw(icon(e.keepsake)), h('span', {}, t(`keepsake.${e.keepsake}`), p.keepsakes[e.keepsake] > 1 ? ` ×${p.keepsakes[e.keepsake]}` : ''))));
}

function renderStart() {
  const run = runState();
  const saved = run === 'ok';
  const p = profile();
  app.replaceChildren(h('div', { class: 'start' },
    h('div', { class: 'scene-wrap' }, raw(storeroom())),
    h('h1', {}, t('app.title')),
    h('p', { class: 'story' }, t('app.story')),
    h('p', { class: 'tag' }, t('app.tagline')),
    run === 'lost' ? lostRunBox() : null,
    h('div', { class: 'menu first' },
      saved ? h('button', { class: 'btn primary', onclick: () => go('#/zug/weg') }, t('start.continue'))
        : h('button', { class: 'btn primary play', onclick: startNow }, h('b', {}, t('start.play')),
          isNew() ? null : h('small', {}, t(setout.difficulty ? 'start.play.hard' : 'start.play.with', { chapter: t(`chapter.${setout.chapter}`), role: t(`role.${setout.role}`), n: setout.difficulty }))),
      h('a', { class: 'btn', href: '#/karte' }, t('start.new'))),
    h('p', { class: 'intro' }, t('start.intro')),
    p.runs ? h('p', { class: 'best' }, t('start.best', { n: Math.max(0, ...Object.values(p.best)) }), h('br', {}), t('start.runs', { n: p.runs, won: p.won })) : null,
    shelf(p),
    h('div', { class: 'menu' },
      h('a', { class: 'btn', href: '#/tag' }, t('start.daily')),
      h('div', { class: 'row' },
        h('a', { class: 'btn', href: '#/logbuch' }, t('start.logbook')),
        h('a', { class: 'btn', href: '#/anleitung' }, t('start.rules'))),
      h('a', { class: 'btn small', href: '#/info' }, t('start.info'))),
    h('p', { class: 'proto' }, t('app.proto'))));
}

/** Text einer Erschwernis mit Zahl in Prozent oder Stück. */
function hardText(d) {
  const n = Math.abs(d.n) < 1 ? Math.round(Math.abs(d.n) * 100) : Math.abs(d.n);
  return t(`hard.${d.type}`, { n });
}

function traitText(role) {
  return t(`trait.${role.trait.type}`, { n: role.trait.n });
}

// ---------- Stadtkarte ----------

const SPOT_FALLBACK = { schenke: { x: 80, y: 220 }, kraemerladen: { x: 190, y: 140 }, kanalisation: { x: 285, y: 70 } };

function renderCity() {
  const p = profile();
  const spots = scenes.CITY_SPOTS || SPOT_FALLBACK;
  const pick = (id) => { setout = { ...setout, chapter: id }; store.set('setout', setout); go('#/aufbruch'); };
  const status = (ch) => (p.hardest[ch.id] != null ? t('map.city.done', { n: p.hardest[ch.id] }) : t('map.city.open'));
  app.replaceChildren(h('div', { class: 'page city' },
    h('h1', {}, t('map.city')),
    h('div', { class: 'citymap' },
      scenes.cityMap ? raw(scenes.cityMap()) : null,
      STORY.chapters.map((ch, i) => {
        const at = spots[ch.id] || { x: 60 + i * 110, y: 150 };
        return h('button', {
          class: `spot${p.hardest[ch.id] != null ? ' done' : ''}${setout.chapter === ch.id ? ' sel' : ''}`,
          style: `left:${(at.x / 360) * 100}%;top:${(at.y / 300) * 100}%`,
          'aria-label': `${i + 1}. ${t(`chapter.${ch.id}`)}. ${status(ch)}`,
          onclick: () => pick(ch.id),
        }, String(i + 1));
      })),
    h('p', { class: 'tag' }, t('map.city.recommended')),
    h('ul', { class: 'places' }, STORY.chapters.map((ch, i) => h('li', {}, h('button', { class: `place${setout.chapter === ch.id ? ' sel' : ''}`, onclick: () => pick(ch.id) },
      h('span', { class: 'num' }, String(i + 1)),
      h('span', {}, h('b', {}, t(`chapter.${ch.id}`)), h('br', {}),
        h('small', {}, ch.sections.map((sec) => t(`section.${sec.id}`)).join(' · ')), h('br', {}),
        h('small', {}, `${t('map.city.level', { n: t(`map.city.level.${ch.level}`) })} · ${status(ch)}${p.best[ch.id] ? ` · ${t('map.city.best', { n: p.best[ch.id] })}` : ''}`)))))),
    h('a', { class: 'btn', href: '#/' }, t('setout.back'))));
}

function renderSetout() {
  const role = STORY.roles.find((r) => r.id === setout.role) || STORY.roles[0];
  const level = setout.difficulty;
  const update = (patch) => { setout = { ...setout, ...patch }; store.set('setout', setout); renderSetout(); };
  app.replaceChildren(h('div', { class: 'page setout' },
    h('h1', {}, t('setout.title')),
    h('a', { class: 'btn small chosen', href: '#/karte' }, `${t('setout.chapter')}: ${t(`chapter.${setout.chapter}`)}`),
    h('div', { class: 'scene-wrap' }, raw(portrait(role.id))),
    h('h2', {}, t('setout.role')),
    h('div', { class: 'roles', role: 'radiogroup', 'aria-label': t('setout.role') }, STORY.roles.map((r) => h('button', {
      class: `rolecard${r.id === role.id ? ' sel' : ''}`, role: 'radio', 'aria-checked': r.id === role.id ? 'true' : 'false',
      onclick: () => update({ role: r.id }),
    }, h('b', {}, t(`role.${r.id}`)), h('small', {}, t('setout.hp', { n: r.hp }))))),
    h('div', { class: 'roleinfo' },
      h('p', {}, h('b', {}, t('setout.trait'), ': '), traitText(role)),
      h('p', {}, h('b', {}, t('setout.tricks'), ':')),
      h('ul', { class: 'tricklist' }, role.tricks.map((tr) => h('li', {}, h('b', {}, `${t(`trick.${tr.id}`)} (${tr.cost})`), ' ', t(`trick.${tr.id}.desc`)))),
      h('p', {}, h('b', {}, t('setout.dice'), ':')),
      setGrid(role.dice.map((d) => d.map((f) => (typeof f === 'number' ? { k: 'num', p: f } : f))))),
    h('h2', {}, t('setout.difficulty', { n: level })),
    h('div', { class: 'row2' },
      h('button', { class: 'btn', disabled: level <= 0, onclick: () => update({ difficulty: level - 1 }) }, t('setout.less')),
      h('button', { class: 'btn', disabled: level >= 10, onclick: () => update({ difficulty: level + 1 }) }, t('setout.more'))),
    h('ol', { class: 'hardlist' }, level === 0 ? h('li', { class: 'none' }, t('setout.difficulty.none'))
      : STORY.difficulty.filter((d) => d.level <= level).map((d) => h('li', { value: d.level }, hardText(d)))),
    h('button', { class: 'btn', 'aria-pressed': setout.practice ? 'true' : 'false', onclick: () => update({ practice: !setout.practice }) },
      t('setout.practice', { state: t(setout.practice ? 'setout.on' : 'setout.off') })),
    h('p', { class: 'tag' }, t('setout.practice.desc')),
    h('button', { class: 'btn primary', onclick: () => startRun() }, t('setout.go')),
    h('a', { class: 'btn', href: '#/' }, t('setout.back'))));
}

/** Alle Erfolge: erreichte mit Datum, offene mit Zwischenstand. */
function achievementList(p) {
  const done = STORY.achievements.filter((a) => p.achieved[a.id]);
  const row = (a) => {
    const at = p.achieved[a.id];
    const step = at ? null : progressOf(a, p, STORY);
    const isFresh = p.fresh.includes(a.id);
    return h('li', { class: at ? 'done' : null }, raw(icon(at ? 'crown' : 'lurk')),
      h('span', {}, h('b', {}, t(`achievement.${a.id}`)), isFresh ? h('span', { class: 'record' }, t('achievements.new')) : null, h('br', {}),
        h('small', {}, at ? t('achievements.done', { date: dayText(at) }) : t('achievements.open'), step ? ` · ${t('logbook.count', step)}` : ''),
        step ? h('span', { class: 'abar', 'aria-hidden': 'true' }, h('i', { style: `width:${Math.round(100 * step.n / step.total)}%` })) : null));
  };
  return [h('h2', {}, t('achievements.title'), ' ', h('small', {}, t('logbook.count', { n: done.length, total: STORY.achievements.length }))),
    h('ul', { class: 'achievements' }, [...done, ...STORY.achievements.filter((a) => !p.achieved[a.id])].map(row))];
}

/** Zeitpunkt eines Erfolgs als Datum in der Zeitzone des Geräts. */
function dayText(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : new Intl.DateTimeFormat(currentLang(), { day: 'numeric', month: 'numeric', year: 'numeric' }).format(d);
}

/** Erfolge aus diesem Streifzug: die Zahl steht über den Knöpfen, die Namen darunter. */
const freshIds = () => profile().fresh.filter((id) => STORY.achievements.some((a) => a.id === id));
function freshTitle() {
  const n = freshIds().length;
  return n ? t(n === 1 ? 'achievements.one' : 'achievements.many', { n }) : null;
}
function freshList() {
  return h('ul', { class: 'achievements fresh' }, freshIds().map((id) => h('li', { class: 'done' }, raw(icon('crown')), h('b', {}, t(`achievement.${id}`)))));
}

function renderLogbook() {
  const p = profile();
  const section = (title, list, row) => {
    const known = list.filter((x) => row(x).known).length;
    return [h('h2', {}, title, ' ', h('small', {}, t('logbook.count', { n: known, total: list.length }))),
      h('ul', { class: 'logbook' }, list.filter((x) => row(x).known).map((x) => {
        const r = row(x);
        return h('li', {}, r.art || null, h('span', {}, h('b', {}, r.name), h('br', {}), r.desc));
      })),
      known < list.length ? h('p', { class: 'tag' }, t('logbook.missing', { n: list.length - known })) : null];
  };
  const pattern = (e) => e.pattern.map((x) => intentText(x, e)).join(' → ');
  app.replaceChildren(h('div', { class: 'page' },
    h('h1', {}, t('logbook.title')),
    h('h2', {}, t('logbook.numbers')),
    h('ul', { class: 'numbers' },
      h('li', {}, t('logbook.runs', { n: p.runs })),
      h('li', {}, t('logbook.won', { n: p.won })),
      STORY.chapters.map((ch) => h('li', {}, h('b', {}, t(`chapter.${ch.id}`)), ': ', t('logbook.best', { n: p.best[ch.id] || 0 }),
        p.hardest[ch.id] != null ? ` · ${t('logbook.hardest', { n: p.hardest[ch.id] })}` : ''))),
    shelf(p),
    achievementList(p),
    section(t('logbook.enemies'), STORY.enemies, (e) => ({
      known: !!p.seen.enemies[e.id], name: t(`enemy.${e.id}`), desc: `${e.guardian ? `${t('logbook.guardian')} · ` : ''}${e.hp} · ${pattern(e)}`,
      art: p.seen.enemies[e.id] ? h('span', { class: 'lb-art' }, raw(enemyArt(e.id, e.width))) : null,
    })),
    section(t('logbook.faces'), STORY.faces.kinds.filter((k) => k !== 'num'), (k) => ({
      known: !!p.seen.faces[k], name: t(`face.${k}`), desc: t(`face.${k}.desc`), art: p.seen.faces[k] ? faceTile({ k, p: 3 }) : null,
    })),
    section(t('logbook.relics'), STORY.relics, (r) => ({ known: !!p.seen.relics[r.id], name: t(`relic.${r.id}`), desc: t(`relic.${r.id}.desc`) })),
    section(t('logbook.roles'), STORY.roles, (r) => ({ known: true, name: `${t(`role.${r.id}`)} · ${t('setout.hp', { n: r.hp })}`, desc: traitText(r) })),
    h('a', { class: 'btn primary', href: '#/' }, t('rules.back'))));
}



function renderRules() {
  app.replaceChildren(h('div', { class: 'page' },
    h('h1', {}, t('rules.title')),
    h('p', {}, t('rules.guided.text')),
    h('button', { class: 'btn primary', onclick: startGuided }, t('rules.guided')),
    h('ol', {}, [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => h('li', {}, t(`rules.${n}`)))),
    h('p', { class: 'keys' }, t('rules.keys')),
    h('h2', {}, t('map.title')),
    h('ul', { class: 'intents' }, NODE_LIST.map((k) => h('li', {}, raw(icon(NODE_ICON[k])), h('b', {}, t(`node.${k}`)), ' ', t(`node.desc.${k}`)))),
    h('h2', {}, t('intent.strike'), ' · ', t('intent.aim'), ' · …'),
    h('ul', { class: 'intents' }, ['strike', 'aim', 'sweep', 'side', 'armor', 'lurk', 'web', 'summon', 'swap', 'stick', 'steal', 'venom', 'swipe'].map((k) => h('li', {}, raw(icon(k)), h('b', {}, t(`intent.${k}`)), ' ', t(`intent.desc.${k}`)))),
    h('h2', {}, t('set.title')),
    h('ul', { class: 'faces-legend' }, STORY.faces.kinds.filter((k) => k !== 'num').map((k) => h('li', {}, faceTile({ k, p: 3 }), h('span', {}, h('b', {}, t(`face.${k}`)), ' ', t(`face.${k}.desc`))))),
    h('a', { class: 'btn primary', href: '#/' }, t('rules.back'))));
}

// ---------- Täglicher Streifzug ----------

function dailyRecord(date) {
  const rec = cleanDaily(store.get('daily', null));
  return rec && rec.date === date ? rec : { date, tries: 0, result: null };
}

function savedDaily() {
  const snap = store.get('run', null);
  return snap?.options?.daily?.date || null;
}

/** Nur der erste Versuch des Tages zählt. Ein abgebrochener erster Versuch zählt als aufgegeben. */
async function startDaily() {
  if (follow()) return;
  const date = todayUTC();
  const rec = dailyRecord(date);
  if (rec.tries > 0 && !rec.result) rec.result = { phase: 'abandoned', score: 0, nodes: 0, total: 0, route: [] };
  rec.tries += 1;
  store.set('daily', rec);
  await startRun({ date, seed: dailySeed(date) });
}

function recordDaily(s) {
  const rec = dailyRecord(s.daily.date);
  if (rec.result || rec.tries !== 1) return;
  const total = s.map.rows.length * chapterOf(s).sections.length;
  rec.result = { phase: s.phase, score: s.score, nodes: s.nodes, total, route: s.route || [] };
  store.set('daily', rec);
  if (s.phase === 'won') {
    const p = profile();
    p.dailyWon = (p.dailyWon || 0) + 1;
    saveProfile(p);
  }
}

function dateText(date) {
  return new Intl.DateTimeFormat(currentLang(), { timeZone: 'UTC', day: 'numeric', month: 'numeric', year: 'numeric' }).format(new Date(`${date}T00:00:00Z`));
}

function shareText(date, r) {
  const plan = dailyPlan(STORY, dailySeed(date));
  const line = r.route.map((k) => t(`daily.sym.${k}`)).join('') + t(`daily.sym.${r.phase}`);
  return `${t('daily.share', { date: dateText(date), chapter: t(`chapter.${plan.chapter}`), nodes: r.nodes, total: r.total, score: r.score.toLocaleString(currentLang()) })}\n${line}`;
}

async function share(text) {
  try {
    if (navigator.share) { await navigator.share({ text }); return; }
    await navigator.clipboard.writeText(text);
    const el = document.getElementById('sharemsg');
    if (el) el.textContent = t('daily.copied');
  } catch { /* abgebrochen oder nicht erlaubt */ }
}

/** Tagesbericht mit Teilen-Knopf; im Übungsversuch ein Hinweis. */
function dailyReport(date) {
  const rec = dailyRecord(date);
  if (!rec.result) return null;
  const text = shareText(date, rec.result);
  return h('div', { class: 'report' },
    rec.tries > 1 ? h('p', { class: 'tag' }, t('daily.practiceNote')) : null,
    h('h2', {}, t('daily.report')),
    h('pre', { class: 'sharetext' }, text),
    h('button', { class: 'btn', onclick: () => share(text) }, t('daily.shareBtn')),
    h('p', { class: 'tag', id: 'sharemsg', 'aria-live': 'polite' }));
}

function renderDaily() {
  const date = todayUTC();
  const plan = dailyPlan(STORY, dailySeed(date));
  const rec = dailyRecord(date);
  const rule = STORY.dailies.rules.find((r) => r.id === plan.rule);
  const running = savedDaily() === date && runState() === 'ok';
  const now = new Date();
  const left = Math.ceil((Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1) - now) / 3600000);
  const row = (label, value, desc) => h('li', {}, h('b', {}, label), ' ', value, desc ? h('span', { class: 'tag' }, ` · ${desc}`) : null);
  app.replaceChildren(h('div', { class: 'page daily' },
    h('h1', {}, t('daily.title')),
    h('p', { class: 'tag' }, t('daily.date', { date: dateText(date), hours: left })),
    h('div', { class: 'hero small' }, raw(portrait(plan.role))),
    h('ul', { class: 'plan' },
      row(t('daily.chapter'), t(`chapter.${plan.chapter}`)),
      row(t('daily.role'), t(`role.${plan.role}`)),
      row(t('daily.difficulty'), String(plan.difficulty)),
      row(t('daily.rule'), t(`daily.rule.${rule.id}`), t(`daily.rule.${rule.id}.desc`, { n: rule.n })),
      row(t('daily.relic'), t(`relic.${plan.relic}`), t(`relic.${plan.relic}.desc`)),
      row(t('daily.life'), t('daily.life.desc', { n: plan.life }))),
    h('p', { class: 'intro' }, t('daily.intro')),
    dailyReport(date),
    h('div', { class: 'menu' },
      running ? h('button', { class: 'btn primary', onclick: () => go('#/zug/weg') }, t('start.continue')) : null,
      h('button', { class: `btn${running ? '' : ' primary'}`, onclick: startDaily }, t(rec.tries ? 'daily.practice' : 'daily.start')),
      h('a', { class: 'btn', href: '#/' }, t('setout.back')))));
}

// ---------- Info ----------

function toggle(key, label) {
  const on = !!settings[key];
  return h('button', { class: `btn small toggle${on ? ' on' : ''}`, 'aria-pressed': String(on), onclick: () => { saveSettings({ [key]: !on }); render(); } },
    t(label), ': ', t(on ? 'info.on' : 'info.off'));
}

function infoMsg(key) {
  const el = document.getElementById('infomsg');
  if (el) el.textContent = key ? t(key) : '';
}

async function exportSave() {
  const data = JSON.stringify({ kind: BACKUP_KIND, v: BACKUP_VERSION, data: store.dump() });
  infoMsg(null);
  // In der TrueGames-App übergibt der Kern die Datei an die App, im Browser lädt er sie herunter.
  const result = await saveFile({ name: `deswuerfelswege-${todayUTC()}.json`, mime: 'application/json', data }).catch(() => 'error');
  if (result !== 'cancelled') infoMsg({ saved: 'info.export.saved', shared: 'info.export.saved', sent: 'info.export.saved', download: 'info.export.download' }[result] || 'info.export.failed');
}

/** Datei wählen und prüfen. Gespeichert wird erst nach der Antwort auf die Nachfrage. */
async function importSave() {
  infoMsg(null);
  const file = await openFile({ accept: 'application/json,.json' });
  if (!file || ui.route !== '#/info') return;
  const res = parseBackup(file.data, { story: STORY, canRestore });
  if (res.error) return infoMsg(res.error === 'newer' ? 'info.importNewer' : 'info.importBad');
  askReplace({ from: 'file', data: res.data, runLost: res.runLost });
}

function askReplace(ask) {
  ui.importAsk = ask;
  render();
  app.querySelector('.importask h3')?.focus({ preventScroll: true });
  app.querySelector('.importask')?.scrollIntoView({ block: 'center' });
}

function replaceSave() {
  const { data } = ui.importAsk;
  ui.importAsk = null;
  if (!store.replace(data)) {
    render();
    return infoMsg('info.importFull');
  }
  history.replaceState(history.state, '', '#/');
  location.reload();
}

/** Nachfrage vor dem Ersetzen: beide Stände in Zahlen. */
function importAskBox() {
  const { from, data, runLost } = ui.importAsk;
  const line = (key, p, run) => h('p', {}, h('b', {}, t(key)), ' ', t('start.runs', { n: p.runs, won: p.won }), run ? ` · ${t('info.replace.run')}` : null);
  return h('div', { class: 'report importask', role: 'group', 'aria-labelledby': 'importask-title' },
    h('h3', { id: 'importask-title', tabindex: '-1' }, t('info.replace.title')),
    line('info.replace.now', profile(), runState() === 'ok'),
    line(from === 'file' ? 'info.replace.file' : 'info.replace.previous', cleanProfile(data.profile), !!data.run),
    runLost ? h('p', {}, t('info.replace.runLost')) : null,
    h('p', { class: 'tag' }, t('info.replace.keep')),
    h('div', { class: 'row' },
      h('button', { class: 'btn small danger', onclick: replaceSave }, t('info.replace.yes')),
      h('button', { class: 'btn small', onclick: () => { ui.importAsk = null; render(); } }, t('info.replace.no'))));
}

function renderInfo() {
  const sel = (code, label) => h('button', { class: `btn small${currentLang() === code ? ' on' : ''}`, 'aria-pressed': String(currentLang() === code), onclick: () => setLang(code) }, label);
  const previous = store.previous();
  app.replaceChildren(h('div', { class: 'page info' },
    h('h1', {}, t('info.title')),
    h('h2', {}, t('info.lang')),
    h('div', { class: 'row' }, sel('de', 'Deutsch'), sel('en', 'English')),
    h('h2', {}, t('info.play')),
    h('div', { class: 'toggles' }, toggle('sound', 'info.sound'), toggle('vibrate', 'info.vibrate'), toggle('lefty', 'info.lefty'), toggle('fast', 'info.fast'),
      h('button', { class: `btn small toggle${tips().on ? ' on' : ''}`, 'aria-pressed': String(tips().on), onclick: () => { store.set('tips', tips().on ? { ...tips(), on: false } : { on: true, seen: [] }); render(); } },
        t('info.tips'), ': ', t(tips().on ? 'info.on' : 'info.off'))),
    h('h2', {}, t('info.save')),
    h('p', {}, t('info.save.text')),
    h('div', { class: 'row' },
      h('button', { class: 'btn small', onclick: exportSave }, t('info.export')),
      h('button', { class: 'btn small', onclick: importSave }, t('info.import')),
      previous ? h('button', { class: 'btn small', onclick: () => askReplace({ from: 'previous', data: previous }) }, t('info.previous')) : null),
    ui.importAsk ? importAskBox() : null,
    h('p', { class: 'tag', id: 'infomsg', 'aria-live': 'polite' }),
    h('h2', {}, t('info.privacy')),
    h('p', {}, t('info.privacy.text')),
    h('h2', {}, t('diag.title')),
    h('button', { id: 'diag-toggle', class: `btn small toggle${diag.active ? ' on' : ''}`, 'aria-pressed': String(diag.active), onclick: () => { if (diag.active) diag.stop(); else diag.start(); } },
      t('diag.toggle'), ': ', t(diag.active ? 'info.on' : 'info.off')),
    h('p', { class: 'tag' }, t('diag.hint')),
    h('p', {}, t('info.privacy.diag')),
    h('h2', {}, t('info.age')),
    h('p', {}, t('info.age.text')),
    h('h2', {}, t('info.licenses')),
    h('p', {}, t('info.licenses.text')),
    h('p', { class: 'tag' }, t('info.version', { v: plugin.version })),
    h('h2', {}, t('info.delete')),
    ui.confirmDelete
      ? h('div', { class: 'row' },
        h('button', { class: 'btn small danger', onclick: () => { store.clear(); ui.confirmDelete = false; history.replaceState(history.state, '', '#/'); location.reload(); } }, t('info.delete.yes')),
        h('button', { class: 'btn small', onclick: () => { ui.confirmDelete = false; render(); } }, t('info.delete.no')))
      : h('button', { class: 'btn small danger', onclick: () => { ui.confirmDelete = true; render(); } }, t('info.delete.btn')),
    h('a', { class: 'btn primary', href: '#/' }, t('rules.back'))));
}

async function setLang(code) {
  store.set('lang', code);
  await loadLang(code);
  render();
}

// ---------- Kopfzeile, Menü, Würfelsatz ----------

function topbar(s, extra = null) {
  const sec = chapterOf(s).sections[s.section];
  const life = h('div', { class: 'stat life', role: 'img', 'aria-label': t('fight.life', { hp: s.hp, max: s.maxHp }) }, raw(icon('heart')), h('b', {}, `${s.hp}/${s.maxHp}`), bar(s.hp, s.maxHp, 'hp'));
  const where = h('div', { class: 'stat where' }, t('run.where', { section: t(`section.${sec.id}`), n: s.section + 1, total: chapterOf(s).sections.length }), extra ? h('br', {}) : null, extra);
  const home = h('button', { class: 'iconbtn', 'aria-label': t('fight.home'), onclick: () => { ui.menu = true; renderRun(); } }, raw(icon('home')));
  return { life, where, home };
}

function menuOverlay() {
  if (!ui.menu || room.result) return null;
  return h('div', { class: 'overlay' }, h('div', { class: 'card', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('menu.title') },
    h('h2', {}, t('menu.title')),
    h('button', { class: 'btn primary', autofocus: true, onclick: () => { ui.menu = false; renderRun(); } }, t('menu.resume')),
    h('button', { class: 'btn', onclick: () => { ui.menu = false; go('#/'); } }, t('menu.home')),
    h('button', { class: 'btn danger', onclick: () => { ui.menu = false; if (!follow()) room.resign(0); } }, t('menu.abandon'))));
}

/** Würfelsatz als Raster: 5 Würfel, je 6 Seiten. onFace: (Würfel, Seite) → Klick; mark: (Würfel, Seite) → Klasse. */
function setGrid(set, { onFace, mark } = {}) {
  return h('div', { class: 'setgrid', role: onFace ? 'group' : null }, set.map((d, i) => h('div', { class: 'setrow' },
    h('span', { class: 'setlabel' }, String(i + 1)),
    d.map((f, j) => faceTile(f, {
      class: `face${mark ? ` ${mark(i, j)}` : ''}`,
      onclick: onFace ? () => onFace(i, j) : null,
      'aria-label': `${t('set.die', { n: i + 1 })}: ${faceName(f)}. ${t(`face.${f.k}.desc`)}`,
    })))));
}

function setOverlay(s) {
  if (!ui.showSet) return null;
  return h('div', { class: 'overlay' }, h('div', { class: 'card wide', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('set.title') },
    h('h2', {}, t('set.title')),
    setGrid(s.set),
    h('h2', {}, t('relic.title')),
    relicList(s.relics),
    h('button', { class: 'btn primary', autofocus: true, onclick: () => { ui.showSet = false; renderRun(); } }, t('map.close'))));
}

function relicList(ids) {
  if (!ids.length) return h('p', { class: 'tag' }, t('relic.none'));
  return h('ul', { class: 'relics' }, ids.map((id) => h('li', {}, raw(icon('relic')), h('span', {}, h('b', {}, t(`relic.${id}`)), ' ', t(`relic.${id}.desc`)))));
}

// ---------- Weg ----------

function renderMap() {
  const s = room.state;
  const c = contentOf(s);
  const { life, where, home } = topbar(s);
  const rows = s.map.rows;
  const lanes = c.story.map.lanes;
  const choices = new Set(nextChoices(s.map, s.pos));
  const nextRow = s.pos ? s.pos.row + 1 : 0;
  const pos = (row, lane) => ({ x: ((lane + 0.5) / lanes) * 100, y: 100 - ((row + 0.5) / rows.length) * 100 });
  const onTrail = (row, i) => s.trail[row] === i;
  // Linien als SVG; Knoten als Knöpfe darüber.
  let lines = '';
  rows.forEach((nodes, row) => nodes.forEach((n, i) => {
    for (const j of n.next) {
      const a = pos(row, n.lane);
      const b = pos(row + 1, rows[row + 1][j].lane);
      const walked = onTrail(row, i) && onTrail(row + 1, j);
      const open = onTrail(row, i) && row + 1 === nextRow;
      lines += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="${walked ? 'walked' : open ? 'open' : ''}"/>`;
    }
  }));
  const nodes = [];
  rows.forEach((row, r) => row.forEach((n, i) => {
    const p = pos(r, n.lane);
    const can = r === nextRow && choices.has(i);
    const state = onTrail(r, i) ? 'done' : can ? 'can' : r < nextRow ? 'past' : 'later';
    nodes.push(h('button', {
      class: `node t-${n.type} ${state}`,
      'data-row': r,
      'data-n': i,
      style: `left:${p.x}%;top:${p.y}%`,
      disabled: !can,
      'aria-label': `${t(`node.${n.type}`)}. ${t(`node.desc.${n.type}`)}`,
      title: t(`node.desc.${n.type}`),
      onclick: can ? () => act({ k: 'path', n: i }) : null,
    }, raw(icon(NODE_ICON[n.type]))));
  }));
  const legend = h('ul', { class: 'legend' }, NODE_LIST.map((k) => h('li', {}, h('span', { class: `dot t-${k}` }, raw(icon(NODE_ICON[k]))), t(`node.${k}`))));
  app.replaceChildren(h('div', { class: 'run map-screen' },
    h('header', { class: 'top' }, life, where, home),
    h('div', { class: 'banner' }, raw(sceneOf(s).replace('xMidYMid', 'xMidYMax'))),
    h('h2', { class: 'title' }, t('map.title')),
    h('div', { class: 'msg', id: 'msg', 'aria-hidden': 'true' }, ui.msg || t('map.pick')),
    h('div', { class: 'mapbox' }, raw(`<svg class="maplines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>`), nodes),
    legend,
    h('button', { class: 'btn small', onclick: () => { ui.showSet = true; renderRun(); } }, raw(icon('dice')), ' ', t('map.set'), s.relics.length ? ` (${s.relics.length})` : ''),
    setOverlay(s),
    menuOverlay()));
  ui.msg = '';
  app.querySelector('[autofocus]')?.focus();
}

// ---------- Beute ----------

function renderReward() {
  const s = room.state;
  const c = contentOf(s);
  const r = s.reward;
  const { life, where, home } = topbar(s);
  let body;
  if (r.chosen === null || ui.pickFace === 'offers') {
    body = [
      h('h2', { class: 'title' }, t('reward.title')),
      r.relic ? h('div', { class: 'gained' }, raw(icon('relic')), h('span', {}, t('reward.relic'), ' ', h('b', {}, t(`relic.${r.relic}`)), h('br', {}), t(`relic.${r.relic}.desc`))) : null,
      h('p', { class: 'lead' }, t('reward.text')),
      h('div', { class: 'offers' }, r.offers.map((o, i) => h('button', { class: `offer${r.chosen === i ? ' sel' : ''}`, onclick: () => { ui.pickFace = null; act({ k: 'pick', i }); } },
        raw(dieArt(o.p, { kind: o.k })),
        h('b', {}, faceName(o)),
        h('small', {}, t(`face.${o.k}.desc`))))),
      h('button', { class: 'btn', onclick: () => act({ k: 'skip' }) }, t('reward.skip', { n: c.story.healSkip })),
    ];
  } else {
    const o = r.offers[r.chosen];
    const target = Array.isArray(ui.pickFace) ? ui.pickFace : null;
    const from = target ? s.set[target[0]][target[1]] : null;
    body = [
      h('h2', { class: 'title' }, t('reward.where')),
      h('div', { class: 'chosen' }, faceTile(o), h('span', {}, h('b', {}, faceName(o)), h('br', {}), t(`face.${o.k}.desc`))),
      h('p', { class: 'lead', id: 'msg' }, target ? t('reward.preview', { from: faceName(from), to: faceName(o) }) : t('reward.where.text')),
      setGrid(s.set, {
        onFace: (die, f) => { ui.pickFace = [die, f]; renderRun(); },
        mark: (die, f) => (target && target[0] === die && target[1] === f ? 'sel' : ''),
      }),
      h('div', { class: 'row2' },
        h('button', { class: 'btn', onclick: () => { ui.pickFace = 'offers'; renderRun(); } }, t('reward.back')),
        h('button', { class: 'btn primary', disabled: !target, onclick: () => act({ k: 'stick', die: target[0], face: target[1] }) }, t('reward.stick'))),
    ];
  }
  app.replaceChildren(h('div', { class: 'run reward-screen' }, h('header', { class: 'top' }, life, where, home), body, menuOverlay()));
}

// ---------- Werkbank ----------

function renderBench() {
  const s = room.state;
  const c = contentOf(s);
  const { life, where, home } = topbar(s);
  const op = ui.benchOp;
  const sel = ui.benchSel;
  const need = op === 'swap' ? 2 : 1;
  const ready = sel.length === need;
  const pickFace = (die, f) => {
    const i = sel.findIndex(([d, x]) => d === die && x === f);
    if (i >= 0) sel.splice(i, 1);
    else if (op === 'swap') {
      if (sel.length === 2) sel.shift();
      sel.push([die, f]);
    } else sel.splice(0, sel.length, [die, f]);
    renderRun();
  };
  const run = () => {
    if (op === 'swap') act({ k: 'bench', op, a: sel[0], b: sel[1] });
    else act({ k: 'bench', op, die: sel[0][0], face: sel[0][1] });
  };
  let preview = '';
  if (ready && op !== 'swap') {
    const f = s.set[sel[0][0]][sel[0][1]];
    const to = op === 'up' ? { k: f.k === 'empty' ? 'num' : f.k, p: Math.min(6, f.p + 1) } : { k: 'num', p: c.story.sandTo };
    preview = t('reward.preview', { from: faceName(f), to: faceName(to) });
  }
  app.replaceChildren(h('div', { class: 'run bench-screen' },
    h('header', { class: 'top' }, life, where, home),
    h('h2', { class: 'title' }, raw(icon('hammer')), ' ', t('bench.title')),
    h('p', { class: 'lead' }, s.benchLeft > 1 ? t('bench.left', { n: s.benchLeft }) : t('bench.text')),
    h('div', { class: 'tabs', role: 'tablist' }, ['up', 'sand', 'swap'].map((k) => h('button', {
      class: `tab${op === k ? ' sel' : ''}`, role: 'tab', 'aria-selected': op === k ? 'true' : 'false',
      onclick: () => { ui.benchOp = k; ui.benchSel = []; renderRun(); },
    }, t(`bench.${k}`)))),
    h('p', { class: 'lead small', id: 'msg' }, ui.msg || preview || t(`bench.${op}.desc`, { n: c.story.sandTo })),
    setGrid(s.set, { onFace: pickFace, mark: (die, f) => (sel.some(([d, x]) => d === die && x === f) ? 'sel' : '') }),
    h('button', { class: 'btn primary', disabled: !ready, onclick: run }, t('bench.do')),
    h('button', { class: 'btn', onclick: () => act({ k: 'bench', op: 'leave' }) }, t('bench.leave')),
    menuOverlay()));
  ui.msg = '';
}

// ---------- Ereignis ----------

function renderEvent() {
  const s = room.state;
  const c = contentOf(s);
  const ev = c.events.find((x) => x.id === s.event.id);
  const { life, where, home } = topbar(s);
  app.replaceChildren(h('div', { class: 'run event-screen' },
    h('header', { class: 'top' }, life, where, home),
    h('div', { class: 'banner tall' }, raw(eventScene(ev.id))),
    h('h2', { class: 'title' }, raw(icon('event')), ' ', t(`event.${ev.id}`)),
    h('p', { class: 'lead story-text' }, t(`event.${ev.id}.text`)),
    h('div', { class: 'offers' }, ev.options.map((o, i) => {
      const err = eventOptionError(c, s, i);
      return h('button', { class: 'offer choice', disabled: !!err, onclick: () => act({ k: 'event', i }) },
        h('b', {}, t(`event.${ev.id}.${o.id}`)),
        h('small', {}, err ? errText(err) : t(`event.${ev.id}.${o.id}.desc`)));
    })),
    h('p', { class: 'lead small', id: 'msg' }, ui.msg),
    menuOverlay()));
  ui.msg = '';
}

// ---------- Ende ----------

/** Andenken des Endwächters, groß. Eine Übung bringt keins. */
function trophy(s) {
  if (s.phase !== 'won' || s.practice) return null;
  const id = contentOf(s).enemies.find((e) => e.id === chapterOf(s).sections[s.section].guardian[0].id).keepsake;
  return h('div', { class: 'trophy' },
    h('div', { class: 'medal' }, raw(icon(id))),
    h('p', {}, h('small', {}, t('over.keepsake')), h('b', {}, t(`keepsake.${id}`)), h('span', {}, t(`keepsake.${id}.desc`))));
}

/** Ende des Streifzugs. Bild und Überschrift stehen oben, den Fokus setzt focusScreen auf die Überschrift. */
function renderEnd() {
  const s = room.state;
  const won = s.phase === 'won';
  const key = { won: 'over.won', lost: 'over.lost', abandoned: 'over.abandoned' }[s.phase];
  const home = () => { room.close(); room = null; };
  const fresh = freshTitle();
  app.replaceChildren(h('div', { class: `start over-screen ${s.phase}` },
    s.phase === 'abandoned' ? h('div', { class: 'hero small' }, raw(pip())) : h('div', { class: 'scene-wrap' }, raw(endScene(s.phase, s.role))),
    won ? h('div', { class: 'confetti', 'aria-hidden': 'true' }, Array.from({ length: 24 }, () => h('i', {}))) : null,
    h('h1', {}, t(key)),
    s.phase !== 'abandoned' ? h('h2', { class: 'story-title' }, t(`story.${s.phase}.title`)) : null,
    trophy(s),
    h('p', { class: 'score' }, t('over.score', { n: s.score }), won && ui.record && !s.practice ? h('span', { class: 'record' }, t('over.record')) : null),
    h('p', { class: 'tag' }, t('over.stats', { nodes: s.nodes, guardians: s.guardians, turns: s.turns })),
    fresh ? h('p', { class: 'fresh-count' }, h('span', { class: 'record' }, fresh)) : null,
    h('div', { class: 'menu' },
      s.daily
        ? h('button', { class: 'btn primary', onclick: () => { home(); go('#/tag'); } }, t('daily.back'))
        : h('button', { class: 'btn primary', onclick: () => startRun() }, t('over.again')),
      h('button', { class: 'btn', onclick: () => { home(); go('#/'); } }, t('over.home'))),
    fresh ? freshList() : null,
    s.phase !== 'abandoned' ? h('p', { class: 'intro' }, t(won ? `over.won.text.${s.chapter}` : `${key}.text`)) : null,
    s.daily ? dailyReport(s.daily.date) : null,
    setGrid(s.set),
    s.relics.length ? relicList(s.relics) : null));
  if (ui.ended !== room) window.scrollTo(0, 0);
  ui.ended = room;
}

// ---------- Kampf ----------

function intentChip(e) {
  const { k, n } = e.intent;
  const twice = e.lurk && ATTACKS.includes(k);
  const value = n != null ? n * (twice ? 2 : 1) : null;
  const where = k === 'swipe' ? ` ${e.intent.cols.map((i) => t(`col.${e.col + i}`)).join(', ')}.` : '';
  const label = `${t(`intent.${k}`)}${value != null ? ` ${value}` : ''}. ${t(`intent.desc.${k}`)}${where}${twice ? ` ${t('intent.lurking')}.` : ''}`;
  return h('div', { class: `intent k-${k}${e.lurk ? ' lurking' : ''}`, role: 'img', 'aria-label': label },
    raw(icon(k)), value != null ? h('b', {}, String(value)) : null,
    k === 'swipe' ? h('span', { class: 'hitcols' }, Array.from({ length: e.w }, (_, i) => h('i', { class: e.intent.cols.includes(i) ? 'on' : null }))) : null,
    twice ? h('span', { class: 'twice' }, raw(icon('lurk'))) : null);
}

/** Absicht als Text. Ein Hieb zeigt seine Spalten als Punkte, von links nach rechts. */
function intentText(p, def, scale = 1) {
  const cols = p.cols ? ` ${Array.from({ length: def.width }, (_, i) => (p.cols.includes(i) ? '●' : '○')).join('')}` : '';
  return `${t(`intent.${p.k}`)}${p.n != null ? ` ${Math.round(p.n * scale)}` : ''}${cols}`;
}

function enemyInfo(e) {
  const def = contentOf(room.state).enemies.find((x) => x.id === e.id);
  const pattern = def.pattern.map((p) => intentText(p, def, e.scale)).join(' → ');
  setMsg(t('enemy.info', { name: enemyName(e.id), hp: e.hp, max: e.max, pattern }));
}

function renderArena(s, c, f) {
  const cells = [];
  for (let col = 0; col < c.story.columns; col++) {
    const e = enemyAt(f, col);
    const targetable = ui.targeting && e;
    cells.push(h('div', {
      class: `col${f.col === col ? ' here' : ''}${threatAt(f, col) > 0 ? ' hot' : ''}${targetable ? ' target' : ''}`,
      'data-col': col,
      style: `grid-column:${col + 1};grid-row:1 / 4`,
      onclick: targetable ? () => act({ k: 'trick', t: ui.targeting, col }) : null,
      role: targetable ? 'button' : null,
      tabindex: targetable ? '0' : null,
      'aria-label': targetable ? `${t(`col.${col}`)}: ${enemyName(e.id)}` : null,
    }));
    const danger = threatAt(f, col);
    cells.push(h('div', { class: `danger${danger > 0 ? ' on' : ''}${f.col === col ? ' own' : ''}`, style: `grid-column:${col + 1};grid-row:3`, 'aria-label': `${t(`col.${col}`)}: −${danger}` }, danger > 0 ? `−${danger}` : '·'));
    cells.push(h('div', { class: 'pipslot', 'data-col': col, style: `grid-column:${col + 1};grid-row:2` }, f.col === col ? raw(pip(s.role, { up: true })) : null));
  }
  for (const e of f.enemies) {
    cells.push(h('div', { key: `foe:${e.uid}`, 'data-uid': e.uid, 'data-info': `foe:${e.uid}`, class: `foe w${e.w}`, style: `grid-column:${e.col + 1} / span ${e.w};grid-row:1` },
      intentChip(e),
      h('button', {
        class: 'enemy',
        onclick: (ev) => {
          ev.stopPropagation();
          if (ui.targeting) act({ k: 'trick', t: ui.targeting, col: e.col });
          else enemyInfo(e);
        },
      },
      raw(enemyArt(e.id, e.w)),
      h('span', { class: 'eplate' },
        h('span', { class: 'ename' }, enemyName(e.id)),
        bar(e.hp, e.max, 'ehp'),
        h('span', { class: 'enum' }, `${e.hp}/${e.max}`),
        h('span', { class: 'emarks' },
          e.block > 0 ? h('span', { class: 'eblock' }, raw(icon('shield')), String(e.block)) : null,
          e.poison > 0 ? h('span', { class: 'epoison' }, '☠', String(e.poison)) : null)))));
  }
  const room = chapterOf(s).sections[s.section].id;
  const bg = h('div', { class: 'arena-bg', 'aria-hidden': 'true' }, raw(backdrop(room)),
    h('img', { class:'painted-room', src: `./${room}.webp`, alt:'' }));
  return h('section', { class: 'arena', 'aria-label': t(`node.${s.node.type}`) }, bg, cells, h('div', { key: 'fx', keep: true, class: 'fx', 'aria-hidden': 'true' }));
}

function renderTray(f) {
  const dice = f.dice.map((d, i) => {
    const used = d.at !== null;
    const label = used ? t('die.used', { i: i + 1, field: t(`field.${d.at}`) }) : `${t(d.trapped ? 'die.trapped' : 'die.label', { i: i + 1, p: d.p })}${d.k !== 'num' ? `, ${t(`face.${d.k}`)}` : ''}`;
    return h('button', {
      class: `die${used ? ' used' : ''}${ui.sel === i ? ' sel' : ''}${d.trapped ? ' trapped' : ''}`,
      'data-die': i,
      'aria-label': label,
      'aria-pressed': ui.sel === i ? 'true' : 'false',
      disabled: used,
      onpointerdown: used ? null : (ev) => onDiePointer(ev, i),
      // Der Browser deutet schnelles Ziehen sonst als eigene Geste und verschluckt den nächsten Tipp, zum Beispiel auf „Zurück“.
      ontouchstart: used ? null : (ev) => { if (ev.cancelable) ev.preventDefault(); },
      onkeydown: (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); select(ui.sel === i ? null : i); } },
    }, raw(dieArt(d.p, { trapped: d.trapped, kind: d.k })));
  });
  const trayLeft = f.dice.some((d) => d.at === null);
  return h('section', { class: 'tray', 'aria-label': t('tray.label') },
    h('div', { class: 'dice' }, dice),
    h('div', { class: 'tools' },
      h('button', { class: 'tool', disabled: !(f.rerolls > 0 && trayLeft), onclick: () => act({ k: 'reroll' }), 'aria-label': t('tray.reroll', { n: f.rerolls }) }, raw(icon('reroll')), h('span', {}, t('tray.reroll', { n: f.rerolls }))),
      h('button', { class: 'tool', disabled: !room.canUndo(), onclick: () => follow() || room.undo(), 'aria-label': t('tray.undo') }, raw(icon('undo')), h('span', {}, t('tray.undo')))));
}

function fieldButton(name, extra = null) {
  return h('button', { class: `field f-${name}`, 'data-f': name, 'data-info': `field:${name}`, onclick: (ev) => onFieldTap(ev.currentTarget) },
    raw(fieldArt(name)), h('span', { class: 'fname' }, t(`field.${name}`)), extra);
}

function renderFields(s, c, f) {
  const movs = [];
  for (let col = 0; col < c.story.columns; col++) {
    movs.push(h('button', {
      class: `field f-mov${col === f.col ? ' here' : ''}`, 'data-f': 'mov', 'data-to': col, 'data-info': 'field:mov',
      // Der vorgelesene Name beginnt mit dem sichtbaren Text (WCAG 2.5.3).
      'aria-label': `${col === f.col ? t('mov.here') : t(`col.${col}`)}: ${t('field.mov')}`,
      disabled: col === f.col,
      onclick: (ev) => onFieldTap(ev.currentTarget),
    }, col < f.col ? raw(icon('left')) : col > f.col ? raw(icon('right')) : raw(icon('paws')), h('span', { class: 'fname' }, col === f.col ? t('mov.here') : t(`col.${col}`))));
  }
  return h('section', { class: 'fields' },
    fieldButton('atk', f.mult > 1 ? h('small', { class: 'mult' }, `×${f.mult}`) : null),
    fieldButton('def', f.anchor > 0 ? h('small', { class: 'mult' }, `⚓ ${f.anchor}`) : null),
    fieldButton('trick', h('span', { class: 'pouch' }, bar(f.pouch, f.pouchMax, 'pbar'), h('small', {}, t('field.pouch', { n: f.pouch, max: f.pouchMax })))),
    h('div', { class: 'movrow', role: 'group', 'aria-label': t('field.mov') }, movs));
}

function renderTricks(s, f) {
  return h('section', { class: 'tricks' }, roleTricks(s).map((tr) => {
    const c = contentOf(s);
    const cost = trickCost(c, s, tr);
    const err = trickError(c, s, { t: tr.id, col: tr.effect.target === 'column' ? -1 : undefined });
    const ok = !err || (err === 'no_target' && tr.effect.target === 'column' && f.pouch >= cost && f.enemies.length > 0);
    return h('button', {
      class: `trick${ok ? ' ready' : ''}${ui.targeting === tr.id ? ' active' : ''}`,
      'data-info': `trick:${tr.id}`,
      onclick: () => onTrick(tr, err, cost),
    }, h('b', {}, t(`trick.${tr.id}`)), h('span', { class: 'cost' }, raw(icon('pouch')), String(cost)),
    // Name = sichtbarer Text plus Beschreibung (WCAG 2.5.3)
    h('span', { class: 'sr-only' }, `: ${t(`trick.${tr.id}.desc`)}`));
  }));
}

/** Laufende Haltezeit auf „Zug beenden“. */
let endHold = null;

function renderEndButton() {
  const trayLeft = () => room.state.fight?.dice.some((d) => d.at === null);
  const cancel = (ev) => {
    if (!endHold) return;
    clearTimeout(endHold);
    endHold = null;
    ev.currentTarget.classList.remove('holding');
    setMsg(t('end.hold'));
  };
  return h('button', {
    class: 'end',
    onpointerdown: (ev) => {
      if (!trayLeft()) return;
      const btn = ev.currentTarget;
      btn.classList.add('holding');
      clearTimeout(endHold);
      endHold = setTimeout(() => { endHold = null; btn.classList.remove('holding'); act({ k: 'end' }); }, HOLD_MS);
    },
    onpointerup: cancel,
    onpointerleave: cancel,
    onpointercancel: cancel,
    onclick: (ev) => { if (ev.detail === 0 || !trayLeft()) act({ k: 'end' }); },
  }, h('span', { class: 'holdfill' }), h('span', { class: 'label' }, t('end')));
}

function renderFight() {
  if (isPlaying()) stopFx();
  const s = room.state;
  const c = contentOf(s);
  const f = s.fight;
  const guard = h('div', { class: `stat guard${f.block ? ' on' : ''}`, role: 'img', 'aria-label': t('fight.block', { n: f.block }) }, raw(icon('shield')), h('b', {}, String(f.block)));
  const { life, where, home } = topbar(s, t('fight.turn', { n: f.turn }));
  const status = [
    f.mult > 1 ? t('trick.active', { n: f.mult }) : null,
    f.lure !== null ? t('trick.lure') : null,
    f.pepper ? t('trick.pepper', { n: f.pepper }) : null,
    f.dodge ? t('trick.dodge') : null,
    f.venom ? t('fight.venom', { n: f.venom }) : null,
  ].filter(Boolean).join(' · ');
  const msg = ui.targeting ? t('trick.pick', { name: t(`trick.${ui.targeting}`) }) : ui.msg || status;
  const story = ui.stories.length ? storyOverlay() : null;
  const next = h('div', { key: 'fight', class: 'fight' },
    runHeading(s),
    h('header', { class: 'top' }, life, guard, where, home),
    renderArena(s, c, f),
    h('div', { class: 'msg', id: 'msg', 'aria-hidden': 'true' }, msg),
    renderTray(f),
    renderFields(s, c, f),
    renderTricks(s, f),
    renderEndButton(),
    jokerOverlay(),
    dieInfoOverlay(),
    infoOverlay(s, c, f),
    menuOverlay(),
    story || tipBox(s));
  // Der Kampf bleibt stehen und gleicht sich an. Nur beim Betreten entsteht er neu.
  const old = app.firstElementChild;
  if (old?._key === 'fight') patch(old, next);
  else app.replaceChildren(next);
  ui.msg = '';
  if (ui.sel !== null) markFields(ui.sel);
  app.querySelector('[autofocus]')?.focus();
}

// ---------- Würfel wählen, ziehen, ablegen ----------

/** Zug für Würfel `i` auf Feld `el`. Ein Joker zählt für Prüfung und Vorschau 6. */
function moveFor(i, el, withJoker = true) {
  const m = { k: 'place', d: i, f: el.dataset.f };
  if (m.f === 'mov') m.to = Number(el.dataset.to);
  if (withJoker && room.state.fight.dice[i]?.k === 'joker') m.joker = 6;
  return m;
}

/** Würfel ablegen; beim Joker zuerst die Augen wählen. */
function placeMove(m) {
  const c = contentOf(room.state);
  const d = room.state.fight.dice[m.d];
  if (d?.k === 'joker' && m.joker === undefined) {
    const err = placeError(c, room.state, { ...m, joker: 6 });
    if (err) return setMsg(errText(err));
    ui.joker = m;
    renderFight();
    return;
  }
  act(m);
}

/** Langes Drücken auf einen Würfel: seine 6 Seiten. */
function dieInfoOverlay() {
  if (ui.dieInfo == null) return null;
  const i = ui.dieInfo;
  const close = () => { ui.dieInfo = null; renderFight(); };
  return h('div', { class: 'overlay', onclick: (ev) => { if (ev.target === ev.currentTarget) close(); } },
    h('div', { class: 'card', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('set.die', { n: i + 1 }) },
      h('h2', {}, t('set.die', { n: i + 1 })),
      h('div', { class: 'setgrid' }, h('div', { class: 'setrow' }, h('span', { class: 'setlabel' }, String(i + 1)), room.state.set[i].map((f) => faceTile(f)))),
      h('ul', { class: 'facelist' }, [...new Set(room.state.set[i].map((f) => f.k))].map((k) => h('li', {}, h('b', {}, t(`face.${k}`)), ' ', t(`face.${k}.desc`)))),
      h('button', { class: 'btn primary', autofocus: true, onclick: close }, t('map.close'))));
}

// ---------- Erklärkarten ----------

function openInfo(el) {
  const [kind, id] = el.dataset.info.split(':');
  ui.info = { kind, id };
  renderFight();
}

function closeInfo() {
  ui.info = null;
  renderFight();
}

/** Karte zu Kniff, Feld oder Gegner. Langes Drücken öffnet sie, auf der Tastatur I. */
function infoOverlay(s, c, f) {
  if (!ui.info) return null;
  const { kind, id } = ui.info;
  let title;
  let body;
  if (kind === 'trick') {
    const tr = roleTricks(s).find((x) => x.id === id);
    title = t(`trick.${id}`);
    body = [h('p', {}, t(`trick.${id}.desc`)), h('p', { class: 'tag' }, t('info.cost', { n: trickCost(c, s, tr), have: f.pouch, max: f.pouchMax }))];
  } else if (kind === 'field') {
    title = t(`field.${id}`);
    body = [h('p', {}, t(`info.${id}`, { max: f.pouchMax }))];
  } else {
    const e = f.enemies.find((x) => String(x.uid) === id);
    if (!e) return null;
    const def = c.enemies.find((x) => x.id === e.id);
    title = enemyName(e.id);
    const rest = [...new Set(def.pattern.map((p) => p.k))].filter((k) => k !== e.intent.k);
    body = [
      h('p', { class: 'tag' }, t('info.hp', { hp: e.hp, max: e.max }), e.block > 0 ? ` · ${t('field.def')} ${e.block}` : ''),
      h('h3', {}, t('info.now')),
      h('div', { class: 'now' }, intentChip(e), h('p', {}, h('b', {}, t(`intent.${e.intent.k}`)), ' ', t(`intent.desc.${e.intent.k}`))),
      h('h3', {}, t('info.pattern')),
      h('p', { class: 'pattern' }, def.pattern.map((p) => intentText(p, def, e.scale)).join(' → ')),
      rest.length ? h('ul', { class: 'intents' }, rest.map((k) => h('li', {}, raw(icon(k)), h('span', {}, h('b', {}, t(`intent.${k}`)), ' ', t(`intent.desc.${k}`))))) : null];
  }
  return h('div', { class: 'overlay', key: 'info', onclick: (ev) => { if (ev.target === ev.currentTarget) closeInfo(); } },
    h('div', { class: 'card info', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
      h('h2', {}, title), h('div', { class: 'info-body' }, body), h('button', { class: 'btn primary', autofocus: true, onclick: closeInfo }, t('map.close'))));
}

// Langes Drücken auf alles mit `data-info`. Der Klick beim Loslassen löst danach nichts aus.
{
  let timer = null;
  let start = null;
  let held = false;
  const stop = () => { clearTimeout(timer); timer = null; };
  document.addEventListener('pointerdown', (ev) => {
    stop();
    held = false;
    const el = ev.target.closest?.('[data-info]');
    if (!el || ev.button > 0 || !ev.isPrimary || isPlaying()) return;
    start = { x: ev.clientX, y: ev.clientY };
    timer = setTimeout(() => {
      timer = null;
      if (!el.isConnected || isPlaying() || room?.state.phase !== 'fight') return;
      held = true;
      vibrate();
      openInfo(el);
    }, 500);
  });
  document.addEventListener('pointermove', (ev) => { if (timer && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) > 10) stop(); });
  for (const type of ['pointerup', 'pointercancel']) document.addEventListener(type, stop);
  document.addEventListener('contextmenu', (ev) => { if (timer || held) ev.preventDefault(); });
  document.addEventListener('click', (ev) => {
    if (!held || ev.detail === 0) return;
    held = false;
    ev.preventDefault();
    ev.stopPropagation();
  }, true);
}

function jokerOverlay() {
  if (!ui.joker) return null;
  const m = ui.joker;
  return h('div', { class: 'overlay' }, h('div', { class: 'card', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('joker.title') },
    h('h2', {}, t('joker.title')),
    h('div', { class: 'jokers' }, [1, 2, 3, 4, 5, 6].map((n) => h('button', {
      class: 'face', 'aria-label': String(n), autofocus: n === 6,
      onclick: () => { ui.joker = null; act({ ...m, joker: n }); },
    }, raw(dieArt(n))))),
    h('button', { class: 'btn', onclick: () => { ui.joker = null; renderFight(); } }, t('joker.cancel'))));
}

/** Felder einfärben: nimmt das Feld den Würfel an? Ohne neu zu zeichnen (Ziehen läuft weiter). */
function markFields(i) {
  const s = room.state;
  const c = contentOf(s);
  for (const el of app.querySelectorAll('.field')) {
    el.classList.remove('ok', 'no');
    if (i === null || el.disabled) continue;
    el.classList.add(placeError(c, s, moveFor(i, el)) ? 'no' : 'ok');
  }
  for (const el of app.querySelectorAll('.die')) el.classList.toggle('sel', Number(el.dataset.die) === i);
}

function select(i) {
  if (i !== null && i !== ui.sel) play('pick');
  ui.sel = i;
  ui.targeting = null;
  markFields(i);
  const d = i === null ? null : room.state.fight.dice[i];
  setMsg(d && d.k !== 'num' ? `${faceName(d)}: ${t(`face.${d.k}.desc`)}` : '');
}

function previewText(i, el) {
  const s = room.state;
  const c = contentOf(s);
  const f = s.fight;
  const m = moveFor(i, el);
  const err = placeError(c, s, m);
  if (err) return errText(err);
  const d = f.dice[i];
  const p = pips(c, s, d, m) + fieldBonus(c, s, d, m.f);
  const times = d.k === 'double' ? 2 : 1;
  if (m.f === 'atk') {
    const first = p * f.mult + f.firstAtk;
    if (d.k === 'sweep') return f.enemies.map((e) => t('preview.atk', { name: enemyName(e.id), from: e.hp, to: Math.max(0, e.hp - Math.max(0, Math.ceil(first / 2) + Math.ceil(p / 2) * (times - 1) - e.block)) })).join(' · ');
    const e = enemyAt(f, f.col);
    const dmg = Math.max(0, first + p * (times - 1) - e.block);
    return t('preview.atk', { name: enemyName(e.id), from: e.hp, to: Math.max(0, e.hp - dmg) });
  }
  if (m.f === 'def') {
    if (d.k === 'patch') return t('log.heal', { n: Math.min(p * times, s.maxHp - s.hp) });
    return t('preview.def', { from: f.block, to: f.block + p * times });
  }
  if (m.f === 'mov') return t('preview.mov', { col: t(`col.${m.to}`), n: threatAt(f, m.to) });
  return t('preview.trick', { from: f.pouch, to: Math.min(f.pouchMax, f.pouch + p * times * (d.k === 'spark' ? 2 : 1)) });
}

function onFieldTap(el) {
  if (ui.sel === null) return;
  placeMove(moveFor(ui.sel, el, false));
}

function fieldAt(x, y) {
  const el = document.elementFromPoint(x, y)?.closest('.field');
  return el && !el.disabled ? el : null;
}

function onDiePointer(ev, i) {
  if (ev.button > 0) return;
  const dieEl = ev.currentTarget;
  dieEl.setPointerCapture(ev.pointerId);
  const start = { x: ev.clientX, y: ev.clientY };
  let ghost = null;
  let over = null;
  let long = false;
  const timer = setTimeout(() => {
    if (ghost) return;
    long = true;
    ui.dieInfo = i;
    vibrate();
    renderFight();
  }, 500);
  const onMove = (e) => {
    if (!ghost && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8) {
      clearTimeout(timer);
      select(i);
      const d = room.state.fight.dice[i];
      ghost = h('div', { class: 'ghost' }, raw(dieArt(d.p, { trapped: d.trapped, kind: d.k })));
      document.body.append(ghost);
      dieEl.classList.add('lifted');
    }
    if (!ghost) return;
    ghost.style.transform = `translate(${e.clientX - 30}px, ${e.clientY - 30 - 40}px)`;
    const tgt = fieldAt(e.clientX, e.clientY);
    if (tgt !== over) {
      over?.classList.remove('over');
      over = tgt;
      over?.classList.add('over');
      setMsg(over ? previewText(i, over) : '');
    }
  };
  const onUp = (e) => {
    dieEl.removeEventListener('pointermove', onMove);
    dieEl.removeEventListener('pointerup', onUp);
    dieEl.removeEventListener('pointercancel', onUp);
    clearTimeout(timer);
    if (long) return;
    if (!ghost) {
      select(ui.sel === i ? null : i);
      return;
    }
    ghost.remove();
    dieEl.classList.remove('lifted');
    over?.classList.remove('over');
    const tgt = e.type === 'pointerup' ? fieldAt(e.clientX, e.clientY) : null;
    if (tgt) placeMove(moveFor(i, tgt, false));
    else select(null);
  };
  dieEl.addEventListener('pointermove', onMove);
  dieEl.addEventListener('pointerup', onUp);
  dieEl.addEventListener('pointercancel', onUp);
}

function onTrick(tr, err, cost) {
  if (ui.targeting === tr.id) {
    ui.targeting = null;
    renderFight();
    return;
  }
  if (tr.effect.target === 'column') {
    if (room.state.fight.pouch < cost) return setMsg(`${errText('pouch_low')} ${t('info.hold')}`);
    ui.sel = null;
    ui.targeting = tr.id;
    renderFight();
    return;
  }
  if (err) return setMsg(err === 'pouch_low' ? `${errText(err)} ${t('info.hold')}` : errText(err));
  act({ k: 'trick', t: tr.id });
}

// ---------- Tastatur ----------

document.addEventListener('keydown', (ev) => {
  if (isPlaying() && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
    if (ev.key !== 'Tab') ev.preventDefault();
    return ev.repeat ? undefined : skip();
  }
  if (!(location.hash || '').startsWith('#/zug/kampf') || !room || room.result || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  const f = room.state.fight;
  if (!f || room.state.phase !== 'fight' || ui.menu || ui.joker || ui.stories.length) return;
  if (ui.dieInfo != null) { if (ev.key === 'Escape') { ui.dieInfo = null; renderFight(); } return; }
  if (ui.info) { if (ev.key === 'Escape') closeInfo(); return; }
  const key = ev.key.toLowerCase();
  if (/^[1-5]$/.test(key)) {
    const i = Number(key) - 1;
    if (f.dice[i]?.at === null) select(ui.sel === i ? null : i);
    return;
  }
  const field = { a: 'atk', d: 'def', k: 'trick' }[key];
  if (field && ui.sel !== null) return placeMove({ k: 'place', d: ui.sel, f: field });
  if ((key === 'arrowleft' || key === 'arrowright') && ui.sel !== null) {
    ev.preventDefault();
    return placeMove({ k: 'place', d: ui.sel, f: 'mov', to: f.col + (key === 'arrowleft' ? -1 : 1) });
  }
  const about = document.activeElement?.closest('[data-info]');
  if (key === 'i' && about) return openInfo(about);
  if (key === 'i' && ui.sel !== null) { ui.dieInfo = ui.sel; return renderFight(); }
  if (key === 'r') return act({ k: 'reroll' });
  if (key === 'z') return follow() || room.undo();
  if (key === 'e') return act({ k: 'end' });
  if (key === 'escape') { ui.sel = null; ui.targeting = null; renderFight(); }
});

// ---------- Diagnose ----------

// Band oben, solange die Diagnose läuft: Lauf-ID, „Datei speichern“, „Beenden“.
function renderDiagBand() {
  let band = document.getElementById('diag-band');
  document.body.classList.toggle('diag-on', diag.active);
  if (!diag.active) { band?.remove(); return; }
  if (!band) { band = h('div', { id: 'diag-band', class: 'diag-band', role: 'status' }); document.body.prepend(band); }
  band.replaceChildren(
    h('span', {}, t('diag.band', { run: diag.run })),
    h('button', { type: 'button', onclick: () => { if (diag.exportFile() === 'app') announce(t('diag.toApp')); } }, t('diag.save')),
    h('button', { type: 'button', onclick: () => diag.stop() }, t('diag.stop')));
}

// ?diag=1 in der Adresse: einmal nachfragen, dann den Parameter entfernen.
function diagFromUrl() {
  const q = new URLSearchParams(location.search);
  if (q.get('diag') !== '1') return;
  if (!diag.active && confirm(t('diag.ask'))) diag.start();
  q.delete('diag');
  history.replaceState(history.state, '', location.pathname + (q.size ? `?${q}` : '') + location.hash);
}

// ---------- Start ----------

window.addEventListener('hashchange', render);
for (const type of ['pointerdown', 'keydown']) document.addEventListener(type, unlock, { once: true, capture: true });
document.addEventListener('click', (ev) => { if (ev.target.closest?.('a.btn, .page button.btn')) play('click'); });
applySettings();
{
  // Beim Laden nur nachtragen: Was früher erreicht wurde, ist nicht neu.
  const p = profile();
  stampAchievements(p, STORY);
  saveProfile(p);
}
// Offline-Betrieb: Service Worker nur über https oder auf localhost (Browser-Regel).
if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
await loadLang(pickLang(store.get('lang', null), navigator.languages || []));
render();
diag.on(() => { renderDiagBand(); if (location.hash === '#/info') render(); });
renderDiagBand();
diagFromUrl();
