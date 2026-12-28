// Fundstücke und Schwierigkeit: Summen der Werte aus den Inhalten.
// Der Code kennt nur die Arten (`type`), die Werte stehen in relics.json und difficulty.json.

export const RELIC_TYPES = [
  'rerolls', 'noWeb', 'kindBonus', 'firstMoveBlock', 'startPouch', 'startBlock', 'firstAtk', 'healAfterFight', 'maxHp',
  'supplyHeal', 'startPoison', 'trickDiscount', 'offers', 'lowBonus', 'moveBlock', 'killPouch', 'killHeal', 'lowLifeDef',
  'guardianAtk', 'poisonBonus', 'pouchMax', 'benchExtra',
  'atkBlock', 'overheal', 'pouchKeep', 'thirdDie', 'poisonSpread', 'cleanPouch', 'thorns',
];
export const HARD_TYPES = ['enemyHp', 'supplyHeal', 'guardianHp', 'enemyDmg', 'maxHp', 'emptyFace', 'offers', 'guardianHeal'];

/** Summe aller Fundstücke der Art `type` (und der Seitenart `kind`). */
export function relic(c, s, type, kind) {
  let sum = 0;
  const hit = (r) => r && r.type === type && (kind === undefined || r.kind === kind);
  for (const id of s.relics || []) {
    const r = c.relics.find((x) => x.id === id);
    if (hit(r)) sum += r.n;
  }
  // Regel des Tages im täglichen Streifzug: wirkt wie ein Fundstück.
  if (s.daily?.rule) {
    const r = c.dailies?.rules.find((x) => x.id === s.daily.rule);
    if (hit(r)) sum += r.n;
  }
  return sum;
}

/** Summe aller Erschwernisse der Art `type` bis zur gewählten Schwierigkeit. */
export function hard(c, s, type) {
  let sum = 0;
  for (const d of c.difficulty) if (d.level <= (s.difficulty || 0) && d.type === type) sum += d.n;
  return sum;
}

/** Eigenschaft der Rolle, falls sie vom Typ `type` ist. */
export function trait(c, s, type) {
  const r = c.roles.find((x) => x.id === s.role);
  return r?.trait?.type === type ? r.trait : null;
}
