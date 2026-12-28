// Simulation: Ein Bot spielt viele Streifzüge. Ausgabe: Erfolgsquote, Züge, Wahlquote der Seiten.
//   node tools/sim.mjs [anzahl] [einsteiger|planer] [kapitel] [rolle|alle] [schwierigkeit]
//   Als Modul: simulate({ runs, bot, chapter, role, difficulty }) → Bericht
import plugin from '../src/plugin/index.js';
import { RULES } from '../src/rules/rules.js';
import { mulberry32 } from '../src/rules/random.js';
import { STORIES, DEFAULT_STORY } from '../src/content/index.js';

const median = (a) => {
  if (!a.length) return null;
  const s = [...a].sort((x, y) => x - y);
  return s[Math.floor(s.length / 2)];
};

export function simulate({ runs = 2000, bot = 'planer', chapter, role, difficulty = 0, seed = 1 } = {}) {
  const level = bot === 'planer' ? 2 : 1;
  const options = plugin.options({ chapter, role, difficulty, rules: RULES });
  const rep = { runs, bot, chapter: options.chapter, role: options.role, won: 0, runTurns: [], fightTurns: [], guardianTurns: [], endSection: [0, 0, 0], picks: {}, offered: {} };
  for (let i = 0; i < runs; i++) {
    let s = plugin.setup({ options, rng: mulberry32(seed + i) });
    let steps = 0;
    let start = null;
    while (plugin.activeSeats(s).length && steps < 20000) {
      const prev = s;
      const move = plugin.ai.choose(s, 0, level);
      const out = plugin.move(s, 0, move);
      if (out.error) throw new Error(`${out.error} in Lauf ${i}: ${JSON.stringify(move)}`);
      s = out.state;
      steps++;
      if (prev.phase !== 'fight' && s.phase === 'fight') start = s.turns;
      if (prev.phase === 'fight' && s.phase !== 'fight' && start !== null) {
        const n = s.turns - start + 1;
        (prev.node.type === 'guardian' ? rep.guardianTurns : rep.fightTurns).push(n);
      }
      if (prev.phase === 'reward' && prev.reward.chosen === null && s.phase === 'reward') {
        for (const o of prev.reward.offers) rep.offered[o.k] = (rep.offered[o.k] || 0) + 1;
      }
      if (move.k === 'stick') { const o = prev.reward.offers[prev.reward.chosen]; rep.picks[o.k] = (rep.picks[o.k] || 0) + 1; }
    }
    rep.endSection[s.section] += 1;
    if (s.phase === 'won') { rep.won++; rep.runTurns.push(s.turns); }
  }
  rep.rate = rep.won / runs;
  rep.medRun = median(rep.runTurns);
  rep.medFight = median(rep.fightTurns);
  rep.medGuardian = median(rep.guardianTurns);
  rep.pickRate = Object.fromEntries(Object.keys(rep.offered).map((k) => [k, (rep.picks[k] || 0) / rep.offered[k]]));
  return rep;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [runs = '2000', bot = 'planer', chapter, role = 'alle', difficulty = '0'] = process.argv.slice(2);
  const roles = role === 'alle' ? STORIES[DEFAULT_STORY].roles.map((r) => r.id) : [role];
  for (const r0 of roles) {
    const t0 = Date.now();
    const r = simulate({ runs: Number(runs), bot, chapter, role: r0, difficulty: Number(difficulty) });
    console.log(`${r.bot}, ${r.chapter}, ${r.role}, Schwierigkeit ${difficulty}, ${r.runs} Läufe (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
    console.log(`  Erfolgsquote: ${(100 * r.rate).toFixed(1)} %`);
    console.log(`  Ende im Abschnitt: ${r.endSection.join(' / ')}`);
    console.log(`  Median Züge: Streifzug ${r.medRun}, Kampf ${r.medFight}, Wächter ${r.medGuardian}`);
    console.log(`  Wahlquote: ${Object.entries(r.pickRate).map(([k, v]) => `${k} ${(100 * v).toFixed(0)} %`).join(', ')}`);
  }
}
