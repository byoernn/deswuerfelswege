// Plugin für den TrueGames-Kern (API 1, Zugmodus, 1 Sitz).
// Verpackt das Regelmodul. Ein Streifzug ist eine lokale Partie über LocalRoom.
import { newRun, applyMove, RuleError, RULES } from '../rules/rules.js';
import { dailyPlan, DATE_RE } from '../rules/daily.js';
import { STORIES, DEFAULT_STORY } from '../content/index.js';
import { chooseEinsteiger } from '../bot/einsteiger.js';
import { choosePlaner } from '../bot/planer.js';

export const BOTS = ['einsteiger', 'planer'];
const ACTIVE = ['map', 'fight', 'reward', 'bench', 'event'];

const UNDOABLE = ['place', 'trick'];

export default {
  id: 'deswuerfelswege',
  version: '0.16.1',
  api: 1,
  mode: 'turn',
  players: { min: 1, max: 1 },

  options(raw = {}) {
    const story = STORIES[raw.story] ? raw.story : DEFAULT_STORY;
    const roles = STORIES[story].roles.map((r) => r.id);
    const chapters = STORIES[story].chapters.map((ch) => ch.id);
    const difficulty = Number.isInteger(raw.difficulty) ? Math.min(10, Math.max(0, raw.difficulty)) : 0;
    // Täglicher Streifzug: Datum und Startwert vom Gerät, alles andere folgt aus dem Startwert.
    const d = raw.daily;
    // Ohne Nummer gelten die alten Regeln: So bleiben Streifzüge früherer Versionen, wie sie waren.
    const rules = Number.isInteger(raw.rules) && raw.rules >= 4 && raw.rules <= RULES ? { rules: raw.rules } : {};
    if (d && typeof d.date === 'string' && DATE_RE.test(d.date) && Number.isInteger(d.seed) && d.seed >= 0 && d.seed < 2 ** 32) {
      const plan = dailyPlan(STORIES[story], d.seed);
      return {
        story, chapter: plan.chapter, role: plan.role, difficulty: plan.difficulty, practice: false,
        daily: { date: d.date, seed: d.seed, rule: plan.rule, relic: plan.relic, life: plan.life },
        ...rules,
      };
    }
    return {
      story,
      chapter: chapters.includes(raw.chapter) ? raw.chapter : chapters[0],
      role: roles.includes(raw.role) ? raw.role : roles[0],
      difficulty,
      practice: raw.practice === true,
      daily: null,
      ...rules,
    };
  },

  /**
   * Streifzug aus einer anderen Version: am gespeicherten Stand weiterspielen. Neue Werte der Gegner passen nicht zur alten Zugliste.
   * Der laufende Kampf behält Leben und angezeigte Absichten, danach gelten die neuen Werte.
   */
  migrate({ state, options }) {
    return { state, options };
  },

  setup({ options, rng }) {
    return newRun(options, options.daily ? options.daily.seed : Math.floor(rng() * 2 ** 32));
  },

  activeSeats(state) {
    return ACTIVE.includes(state.phase) ? [0] : [];
  },

  move(state, seat, move) {
    try {
      return applyMove(state, move);
    } catch (e) {
      if (e instanceof RuleError) return { error: e.code };
      throw e;
    }
  },

  /** Rückgängig: nur der letzte Würfel oder Kniff im laufenden Zug, nie im täglichen Streifzug. */
  undo(state, history) {
    if (state.daily || state.phase !== 'fight') return 0;
    const last = history.at(-1);
    return last && !last.resign && UNDOABLE.includes(last.move?.k) ? 1 : 0;
  },

  removeSeat(state) {
    return { ...state, phase: 'abandoned' };
  },

  result(state) {
    if (!['won', 'lost', 'abandoned'].includes(state.phase)) return null;
    return { ranking: [[0]], scores: { 0: state.score }, reason: state.phase };
  },

  view(state) {
    return state;
  },

  ai: {
    levels: 2,
    choose(state, seat, level) {
      return level === 2 ? choosePlaner(state) : chooseEinsteiger(state);
    },
  },
};
