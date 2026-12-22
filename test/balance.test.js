// Grober Balancing-Test mit wenigen Läufen. Die genauen Zielwerte prüft `npm run sim` (2000 Läufe).
import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate } from '../tools/sim.mjs';

test('Planer gewinnt oft, Einsteiger selten, kein Lauf bricht ab', () => {
  const planer = simulate({ runs: 120, bot: 'planer', seed: 1 });
  const einsteiger = simulate({ runs: 120, bot: 'einsteiger', seed: 1 });
  assert.ok(planer.rate >= 0.6 && planer.rate <= 0.95, `Planer ${planer.rate}`);
  assert.ok(einsteiger.rate >= 0.08 && einsteiger.rate <= 0.5, `Einsteiger ${einsteiger.rate}`);
});
