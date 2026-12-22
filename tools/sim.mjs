// Simulation: Der Bot „Einsteiger“ spielt viele Übungs-Streifzüge. Ausgabe: Gewinnrate, Züge, Leben.
//   node tools/sim.mjs [anzahl] [rolle]
import plugin from '../src/plugin/index.js';
import { mulberry32 } from '../src/rules/random.js';

const runs = Number(process.argv[2] || 2000);
const role = process.argv[3];
const opts = plugin.options({ role });
let won = 0;
let turns = 0;
let lifeLeft = 0;
const reached = [];
for (let i = 0; i < runs; i++) {
  let s = plugin.setup({ options: opts, rng: mulberry32(i + 1) });
  let steps = 0;
  while (plugin.activeSeats(s).length && steps < 5000) {
    const out = plugin.move(s, 0, plugin.ai.choose(s));
    if (out.error) throw new Error(`${out.error} in Lauf ${i}`);
    s = out.state;
    steps++;
  }
  reached[s.fightNo] = (reached[s.fightNo] || 0) + 1;
  turns += s.turns;
  if (s.phase === 'won') { won++; lifeLeft += s.hp; }
}
console.log(`Rolle ${opts.role}, ${runs} Läufe`);
console.log(`gewonnen: ${(100 * won / runs).toFixed(1)} %`);
console.log(`Züge im Schnitt: ${(turns / runs).toFixed(1)}`);
console.log(`Leben am Ende (gewonnen): ${won ? (lifeLeft / won).toFixed(1) : '-'}`);
console.log(`Ende in Kampf: ${reached.map((n, k) => `${k + 1}: ${n || 0}`).join(', ')}`);
