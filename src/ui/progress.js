// Fortschritt für die TrueGames-App: localStorage['truegames.progress'] im Format v1
// (Repo truegames-catalog, docs/progress.md). Nur eine Kopie des Profils, das Spiel liest sie nie.
// Titel stehen in beiden Sprachen in der Datei, deshalb lädt dieses Modul beide Kataloge.
import de from '../i18n/de.json' with { type: 'json' };
import en from '../i18n/en.json' with { type: 'json' };

export const ACHIEVEMENT_TYPES = ['chapterWon', 'roleWon', 'allRolesWon', 'difficultyWon', 'keepsakes', 'dailyWon', 'seenEnemies', 'seenRelics', 'runs'];
export const STATS = ['bestScore', 'runs', 'won', 'hardest', 'keepsakes', 'dailyWon'];

const text = (key) => ({ de: de[key], en: en[key] });

/** Ist der Erfolg nach dem Profil erreicht? c: Inhalte der Geschichte. */
export function reached(a, p, c) {
  const keepsakes = Object.keys(p.keepsakes || {}).length;
  switch (a.type) {
    case 'chapterWon': return (p.hardest?.[a.chapter] ?? -1) >= 0;
    case 'roleWon': return (p.roleWins?.[a.role] || 0) > 0;
    case 'allRolesWon': return c.roles.every((r) => (p.roleWins?.[r.id] || 0) > 0);
    case 'difficultyWon': return Math.max(-1, ...Object.values(p.hardest || {})) >= a.n;
    case 'keepsakes': return keepsakes >= a.n;
    case 'dailyWon': return (p.dailyWon || 0) >= a.n;
    case 'seenEnemies': return c.enemies.every((e) => p.seen?.enemies?.[e.id]);
    case 'seenRelics': return c.relics.every((r) => p.seen?.relics?.[r.id]);
    case 'runs': return (p.runs || 0) >= a.n;
    default: return false;
  }
}

/** Zwischenstand { n, total } für Erfolge, die zählen, sonst null. */
export function progressOf(a, p, c) {
  const of = (n, total) => ({ n: Math.min(n, total), total });
  switch (a.type) {
    case 'allRolesWon': return of(c.roles.filter((r) => (p.roleWins?.[r.id] || 0) > 0).length, c.roles.length);
    case 'keepsakes': return a.n > 1 ? of(Object.keys(p.keepsakes || {}).length, a.n) : null;
    case 'dailyWon': return a.n > 1 ? of(p.dailyWon || 0, a.n) : null;
    case 'seenEnemies': return of(c.enemies.filter((e) => p.seen?.enemies?.[e.id]).length, c.enemies.length);
    case 'seenRelics': return of(c.relics.filter((r) => p.seen?.relics?.[r.id]).length, c.relics.length);
    case 'runs': return of(p.runs || 0, a.n);
    default: return null;
  }
}

/** Neu erreichte Erfolge mit Zeitpunkt ins Profil schreiben. Liefert ihre Kennungen. */
export function stampAchievements(p, c, now = new Date()) {
  const fresh = [];
  p.achieved ||= {};
  for (const a of c.achievements) {
    if (!p.achieved[a.id] && reached(a, p, c)) {
      p.achieved[a.id] = now.toISOString().replace(/\.\d{3}Z$/, 'Z');
      fresh.push(a.id);
    }
  }
  return fresh;
}

/** Datei im Format v1 aus dem Profil. */
export function buildProgress(p, c, now = new Date()) {
  const value = {
    bestScore: Math.max(0, ...Object.values(p.best || {})),
    runs: p.runs || 0,
    won: p.won || 0,
    hardest: Math.max(0, ...Object.values(p.hardest || {})),
    keepsakes: Object.values(p.keepsakes || {}).reduce((a, b) => a + b, 0),
    dailyWon: p.dailyWon || 0,
  };
  return {
    v: 1,
    updatedAt: now.toISOString().replace(/\.\d{3}Z$/, 'Z'),
    achievements: c.achievements.map((a) => ({ id: a.id, title: text(`achievement.${a.id}`), unlockedAt: p.achieved?.[a.id] || null })),
    stats: Object.fromEntries(STATS.map((k) => [k, { label: text(`stat.${k}`), value: value[k] }])),
  };
}

/** Datei ganz neu schreiben. Ohne Speicher passiert nichts. */
export function writeProgress(p, c) {
  try {
    localStorage.setItem('truegames.progress', JSON.stringify(buildProgress(p, c)));
  } catch { /* kein Speicher, kein Problem */ }
}
