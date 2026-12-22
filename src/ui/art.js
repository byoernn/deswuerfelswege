// Einfache SVG-Grafik für den Prototyp: Figur, Gegner, Würfel, Symbole der Absichten.
// Nur Formen, kein Text. Texte kommen aus src/i18n.

const svg = (viewBox, body, cls = '') => `<svg class="${cls}" viewBox="${viewBox}" aria-hidden="true" focusable="false">${body}</svg>`;

export function pip() {
  return svg('-48 -36 96 60', `
    <ellipse cx="0" cy="18" rx="26" ry="5" fill="#000" opacity=".35"/>
    <path d="M14 10 C30 14 40 4 44 -6" stroke="#d99a8a" stroke-width="3" fill="none" stroke-linecap="round"/>
    <ellipse cx="2" cy="4" rx="18" ry="13" fill="#8c8076"/>
    <path d="M-10 -2 C-18 -6 -26 -2 -30 4 C-24 8 -16 8 -10 6Z" fill="#a09488"/><circle cx="-30" cy="4" r="2.5" fill="#d99a8a"/>
    <circle cx="-8" cy="-10" r="7" fill="#a09488"/><circle cx="-8" cy="-10" r="4" fill="#d99a8a"/><circle cx="-18" cy="-1" r="2" fill="#1a100a"/>
    <path d="M6 -4 L34 -30" stroke="#d8dde2" stroke-width="2.5" stroke-linecap="round"/><circle cx="8" cy="-6" r="3" fill="none" stroke="#d8dde2" stroke-width="1.5"/>`, 'pip');
}

const ENEMIES = {
  kakerlake: `
    <ellipse cx="0" cy="26" rx="30" ry="5" fill="#000" opacity=".3"/>
    <g stroke="#3a2010" stroke-width="3" stroke-linecap="round" fill="none">
      <path d="M-10 4 L-28 -6 M-12 12 L-30 14 M-10 18 L-26 28 M10 4 L28 -6 M12 12 L30 14 M10 18 L26 28"/>
      <path d="M-4 -20 C-10 -34 -20 -38 -28 -36 M4 -20 C10 -34 20 -38 28 -36" stroke-width="2"/>
    </g>
    <ellipse cx="0" cy="8" rx="15" ry="20" fill="#7a3f1d"/>
    <path d="M0 -10 V27" stroke="#4e2610" stroke-width="2"/>
    <ellipse cx="0" cy="-14" rx="9" ry="7" fill="#5a2e14"/>
    <circle cx="-4" cy="-16" r="2" fill="#f6ead6"/><circle cx="4" cy="-16" r="2" fill="#f6ead6"/>`,
  kellerspinne: `
    <path d="M0 -44 V-14" stroke="#e9dcc4" stroke-width="1.5"/>
    <g stroke="#1a100a" stroke-width="4" stroke-linecap="round" fill="none"><path d="M-8 0 C-24 -14 -32 -6 -38 8M-8 4 C-26 0 -34 12 -36 22M8 0 C24 -14 32 -6 38 8M8 4 C26 0 34 12 36 22"/></g>
    <ellipse cx="0" cy="2" rx="16" ry="14" fill="#3b2a3f"/><ellipse cx="0" cy="-12" rx="10" ry="8" fill="#4d3752"/>
    <circle cx="-4" cy="-13" r="2.6" fill="#fff"/><circle cx="4" cy="-13" r="2.6" fill="#fff"/>`,
  mausefalle: `
    <ellipse cx="0" cy="26" rx="38" ry="5" fill="#000" opacity=".3"/>
    <rect x="-36" y="6" width="72" height="18" rx="3" fill="#c08a4e" stroke="#7a5228" stroke-width="2"/>
    <path d="M-26 10 C-26 -24 26 -24 26 10" stroke="#c9cfd4" stroke-width="3.5" fill="none"/>
    <circle cx="-26" cy="10" r="4" fill="#9aa1a7"/><circle cx="26" cy="10" r="4" fill="#9aa1a7"/>
    <path d="M6 14 l14 -4 l2 6z" fill="#f3d36b"/>
    <path d="M-30 18 h60" stroke="#7a5228" stroke-width="1.5" opacity=".6"/>`,
  holzwurm: `
    <ellipse cx="0" cy="26" rx="34" ry="5" fill="#000" opacity=".3"/>
    <g fill="#e8d6ae" stroke="#a88d5c" stroke-width="2">
      <circle cx="24" cy="16" r="8"/><circle cx="12" cy="12" r="10"/><circle cx="-2" cy="8" r="11"/><circle cx="-16" cy="2" r="12"/>
    </g>
    <circle cx="-22" cy="-2" r="2.4" fill="#1a100a"/><circle cx="-14" cy="-4" r="2.4" fill="#1a100a"/>
    <path d="M-24 6 q4 3 8 0" stroke="#7a5228" stroke-width="2" fill="none"/>
    <circle cx="20" cy="-14" r="2" fill="#c08a4e"/><circle cx="28" cy="-6" r="1.6" fill="#c08a4e"/><circle cx="14" cy="-22" r="1.4" fill="#c08a4e"/>`,
};

const SPIDER_BIG = `
    <path d="M0 -44 V-18" stroke="#c9cfd4" stroke-width="2"/>
    <g stroke="#2a1a20" stroke-width="5" stroke-linecap="round" fill="none"><path d="M-10 0 C-28 -18 -38 -8 -44 10M-10 6 C-30 2 -40 16 -42 28M10 0 C28 -18 38 -8 44 10M10 6 C30 2 40 16 42 28"/></g>
    <ellipse cx="0" cy="4" rx="20" ry="17" fill="#5b4a52"/><ellipse cx="0" cy="-14" rx="12" ry="9" fill="#6e5a63"/>
    <path d="M-12 -2 q12 10 24 0" stroke="#8c7a82" stroke-width="2" fill="none"/>
    <circle cx="-5" cy="-15" r="3" fill="#ffd27a"/><circle cx="5" cy="-15" r="3" fill="#ffd27a"/><circle cx="0" cy="-20" r="2" fill="#ffd27a"/>`;

ENEMIES.weinfliegen = `
    <g fill="#3a2a30"><ellipse cx="-18" cy="-8" rx="6" ry="4"/><ellipse cx="14" cy="-16" rx="6" ry="4"/><ellipse cx="4" cy="10" rx="6" ry="4"/><ellipse cx="-24" cy="16" rx="5" ry="3.5"/><ellipse cx="24" cy="6" rx="5" ry="3.5"/></g>
    <g fill="#d9e6f2" opacity=".75"><ellipse cx="-20" cy="-14" rx="4" ry="6"/><ellipse cx="12" cy="-22" rx="4" ry="6"/><ellipse cx="2" cy="4" rx="4" ry="6"/><ellipse cx="-26" cy="11" rx="3" ry="5"/><ellipse cx="22" cy="1" rx="3" ry="5"/></g>
    <g fill="#c62828"><circle cx="-22" cy="-9" r="1.5"/><circle cx="10" cy="-17" r="1.5"/><circle cx="0" cy="9" r="1.5"/></g>
    <path d="M-30 26 q10 -6 20 0 t20 0 t20 0" stroke="#7a2a3a" stroke-width="2" fill="none" opacity=".6"/>`;
ENEMIES['alte-kellerspinne'] = SPIDER_BIG;
ENEMIES.fassspinne = `
    <ellipse cx="0" cy="30" rx="70" ry="7" fill="#000" opacity=".3"/>
    <rect x="-58" y="-8" width="116" height="38" rx="14" fill="#8a5a2e" stroke="#5a3a1c" stroke-width="3"/>
    <path d="M-58 4 H58 M-58 18 H58" stroke="#5a3a1c" stroke-width="3"/>
    <g transform="translate(0 -16)">
      <g stroke="#1a100a" stroke-width="5" stroke-linecap="round" fill="none"><path d="M-12 0 C-34 -20 -48 -10 -56 12M-12 6 C-36 2 -50 18 -54 30M12 0 C34 -20 48 -10 56 12M12 6 C36 2 50 18 54 30"/></g>
      <ellipse cx="0" cy="2" rx="24" ry="19" fill="#3b2a3f"/><ellipse cx="0" cy="-18" rx="14" ry="11" fill="#4d3752"/>
      <circle cx="-6" cy="-20" r="3.5" fill="#fff"/><circle cx="6" cy="-20" r="3.5" fill="#fff"/><circle cx="-6" cy="-20" r="1.5" fill="#1a100a"/><circle cx="6" cy="-20" r="1.5" fill="#1a100a"/>
    </g>`;
ENEMIES.gans = `
    <ellipse cx="0" cy="30" rx="60" ry="7" fill="#000" opacity=".3"/>
    <path d="M-50 18 C-56 -10 -20 -18 10 -10 C30 -6 44 4 40 22 C20 30 -30 32 -50 18Z" fill="#f3efe6"/>
    <path d="M-40 4 C-20 -2 0 0 20 8" stroke="#cfc8b8" stroke-width="3" fill="none"/>
    <path d="M24 -6 C22 -30 30 -46 44 -46 C54 -46 56 -36 50 -30 C42 -22 38 -12 40 4" fill="#f3efe6"/>
    <path d="M50 -42 L64 -38 L50 -34Z" fill="#f29a2e"/><circle cx="46" cy="-40" r="2.4" fill="#1a100a"/>
    <path d="M-10 28 v8 M8 28 v8" stroke="#f29a2e" stroke-width="4" stroke-linecap="round"/>`;
ENEMIES.mauz = `
    <ellipse cx="0" cy="34" rx="90" ry="8" fill="#000" opacity=".3"/>
    <path d="M-80 34 C-86 -10 -50 -30 0 -30 C50 -30 86 -10 80 34Z" fill="#e08a46"/>
    <path d="M-56 -14 L-64 -52 L-34 -26Z M56 -14 L64 -52 L34 -26Z" fill="#c46a2a"/><path d="M-54 -20 L-58 -42 L-40 -26Z M54 -20 L58 -42 L40 -26Z" fill="#f3b9a0"/>
    <path d="M-40 -4 c8 -8 16 -8 22 0 M18 -4 c6 -8 14 -8 22 0" stroke="#2a170b" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M-6 10 l6 6 l6 -6z" fill="#8a3a2a"/><path d="M-30 14 h-30 M-30 22 h-28 M30 14 h30 M30 22 h28" stroke="#f6ead6" stroke-width="2"/>
    <path d="M-60 2 C-50 -2 -46 6 -50 14 M60 2 C50 -2 46 6 50 14 M-20 -22 v8 M0 -24 v8 M20 -22 v8" stroke="#a65520" stroke-width="4" fill="none" stroke-linecap="round"/>`;

/** Gegner als Bild. Breite Wächter bekommen ein breiteres Bild. */
export function enemy(id, width = 1) {
  const box = width === 3 ? '-96 -60 192 100' : width === 2 ? '-72 -56 144 92' : '-48 -46 96 78';
  return svg(box, ENEMIES[id] || '<circle r="20" fill="#888"/>', `enemy-art w${width}`);
}

/** Das Lager der Schenke als Bild für den Startbildschirm. */
export function storeroom({ withPip = true } = {}) {
  return svg('0 0 360 200', `
    <defs><radialGradient id="sr-glow" cx=".78" cy=".2" r=".7"><stop offset="0" stop-color="#ffd27a" stop-opacity=".5"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient></defs>
    <rect width="360" height="200" fill="#4a2c16"/>
    <g stroke="#2a170b" stroke-width="2" opacity=".5"><path d="M0 50h360M0 110h360"/><path d="M90 0v50M230 50v60M140 110v90"/></g>
    <rect width="360" height="200" fill="url(#sr-glow)"/>
    <g transform="translate(290 34)"><rect x="-5" y="0" width="10" height="26" rx="3" fill="#f3e3c0"/><path d="M0 -12 C5 -5 4 0 0 2 C-4 0 -5 -5 0 -12Z" fill="#ffcf4a"/></g>
    <g fill="#8a5a2e" stroke="#5a3a1c" stroke-width="3"><rect x="20" y="96" width="70" height="88" rx="20"/><rect x="96" y="120" width="56" height="64" rx="16"/></g>
    <path d="M20 120h70M20 160h70M96 140h56M96 166h56" stroke="#5a3a1c" stroke-width="3"/>
    <g fill="#c9b08a" stroke="#8a7350" stroke-width="2"><path d="M250 184 C240 140 262 118 290 118 C318 118 336 140 326 184Z"/><path d="M200 184 C196 156 210 140 230 140 C250 140 262 156 256 184Z"/></g>
    <path d="M276 122 q14 -10 28 0" stroke="#8a7350" stroke-width="3" fill="none"/>
    <ellipse cx="180" cy="186" rx="60" ry="10" fill="#6b4a2c"/>
    <path d="M140 184 q20 -14 40 -4 q20 -12 40 4" stroke="#c9b08a" stroke-width="3" fill="none"/>
    ${withPip ? '' : '<!--'}<g transform="translate(180 168) scale(1.1)">
      <path d="M14 10 C30 14 40 4 44 -6" stroke="#d99a8a" stroke-width="3" fill="none" stroke-linecap="round"/>
      <ellipse cx="2" cy="4" rx="18" ry="13" fill="#8c7076"/>
      <path d="M-10 -2 C-18 -6 -26 -2 -30 4 C-24 8 -16 8 -10 6Z" fill="#a09488"/><circle cx="-30" cy="4" r="2.5" fill="#d99a8a"/>
      <circle cx="-8" cy="-10" r="7" fill="#a09488"/><circle cx="-8" cy="-10" r="4" fill="#d99a8a"/><circle cx="-18" cy="-1" r="2" fill="#1a100a"/>
    </g>${withPip ? '' : '-->'}`, 'scene');
}

const PIPS = {
  0: [],
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};

// Seitenarten: Farbe des Plättchens und kleines Zeichen in der Ecke (nie nur Farbe).
const KINDS = {
  poison: { fill: '#9fcf7a', mark: '<path d="M0 -5 C4 0 4 4 0 5 C-4 4 -4 0 0 -5Z"/>' },
  spark: { fill: '#f7d27a', mark: '<path d="M0 -6 L1.6 -1.6 L6 0 L1.6 1.6 L0 6 L-1.6 1.6 L-6 0 L-1.6 -1.6Z"/>' },
  anchor: { fill: '#b9c4cc', mark: '<path d="M0 -5 V5 M-4 2 Q0 7 4 2 M-2.5 -3 H2.5" stroke="#2a170b" stroke-width="1.6" fill="none"/>' },
  jump: { fill: '#cfe5b8', mark: '<path d="M-5 3 Q0 -8 5 3 M3 0 L5 3 L2 4" stroke="#2a170b" stroke-width="1.6" fill="none"/>' },
  patch: { fill: '#f3b9a0', mark: '<path d="M-1.6 -5 H1.6 V-1.6 H5 V1.6 H1.6 V5 H-1.6 V1.6 H-5 V-1.6 H-1.6Z"/>' },
  double: { fill: '#e8cdf5', mark: '<rect x="-5" y="-5" width="6" height="6" rx="1"/><rect x="-1" y="-1" width="6" height="6" rx="1" fill="none" stroke="#2a170b" stroke-width="1.4"/>' },
  sweep: { fill: '#f5b39a', mark: '<path d="M-5 1 q2.5 -4 5 0 t5 0" stroke="#2a170b" stroke-width="1.6" fill="none"/>' },
  mirror: { fill: '#d7e3ea', mark: '<path d="M-4 -5 L4 -5 L4 5 L-4 5Z" fill="none" stroke="#2a170b" stroke-width="1.4"/><path d="M-2 3 L2 -3" stroke="#2a170b" stroke-width="1.4"/>' },
  chain: { fill: '#e6d29a', mark: '<g fill="none" stroke="#2a170b" stroke-width="1.6"><ellipse cx="-2.4" cy="0" rx="3.2" ry="2.2"/><ellipse cx="2.4" cy="0" rx="3.2" ry="2.2"/></g>' },
  echo: { fill: '#bfe0dc', mark: '<g fill="none" stroke="#2a170b" stroke-width="1.4"><path d="M-3 -4 A5 5 0 0 1 -3 4"/><path d="M0 -5.5 A7 7 0 0 1 0 5.5"/></g><circle cx="-5" r="1.4"/>' },
  joker: { fill: '#f2c9e0', mark: '<path d="M-2.5 -2.5 Q-2.5 -5.5 0 -5.5 Q2.6 -5.5 2.6 -3 Q2.6 -1 0 0 V1.6" fill="none" stroke="#2a170b" stroke-width="1.6"/><circle cy="4" r="1.2"/>' },
  empty: { fill: '#8a7a66', mark: '' },
};

/** Holzwürfel mit Augen. kind: Seitenart (Plättchen mit Zeichen). trapped: Netz darüber. */
export function die(p, { trapped = false, kind = 'num' } = {}) {
  const dots = (PIPS[p] || []).map(([x, y]) => `<circle cx="${x * 11}" cy="${y * 11}" r="4.4"/>`).join('');
  const web = trapped ? '<g stroke="#f6ead6" stroke-width="1.4" fill="none" opacity=".9"><path d="M-22 -22 L22 22 M22 -22 L-22 22 M0 -24 V24 M-24 0 H24"/><circle r="8"/><circle r="16"/></g>' : '';
  const k = KINDS[kind];
  const tile = k ? `<rect x="-19" y="-19" width="38" height="38" rx="8" fill="${k.fill}"/>` : '';
  const mark = k && k.mark ? `<g transform="translate(16 -16)"><circle r="8" fill="#fff8ea" stroke="#2a170b" stroke-width="1.2"/><g fill="#2a170b">${k.mark}</g></g>` : '';
  return svg('-25 -25 50 50', `<rect x="-23" y="-23" width="46" height="46" rx="10" class="wood"/>${tile}<g class="dots">${dots}</g>${web}${mark}`, 'die-art');
}

const ICONS = {
  strike: '<path d="M-7 -8 L-2 8 M0 -9 L4 8 M7 -8 L10 6" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" fill="none"/>',
  aim: '<circle r="8" stroke="currentColor" stroke-width="2.2" fill="none"/><circle r="3" fill="currentColor"/>',
  sweep: '<path d="M-10 2 q5 -8 10 0 t10 0" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round"/>',
  side: '<path d="M-10 0 H10 M-10 0 l5 -5 M-10 0 l5 5 M10 0 l-5 -5 M10 0 l-5 5" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
  armor: '<path d="M0 -10 L9 -6 V1 C9 6 4 9 0 11 C-4 9 -9 6 -9 1 V-6Z" fill="currentColor"/>',
  lurk: '<path d="M-7 -10 H7 L0 0 L7 10 H-7 L0 0Z" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linejoin="round"/>',
  web: '<g stroke="currentColor" stroke-width="1.8" fill="none"><path d="M-10 -10 L10 10 M10 -10 L-10 10 M0 -11 V11 M-11 0 H11"/><circle r="5"/></g>',
  heart: '<path d="M0 9 C-14 0 -10 -11 -3 -9 C-1 -8 0 -6 0 -5 C0 -6 1 -8 3 -9 C10 -11 14 0 0 9Z" fill="currentColor"/>',
  shield: '<path d="M0 -10 L9 -6 V1 C9 6 4 9 0 11 C-4 9 -9 6 -9 1 V-6Z" fill="currentColor"/>',
  needle: '<path d="M-9 9 L9 -9" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><circle cx="7" cy="-7" r="3" stroke="currentColor" stroke-width="1.6" fill="none"/>',
  pouch: '<path d="M-8 -4 C-12 6 -8 11 0 11 C8 11 12 6 8 -4Z M-6 -4 L-4 -9 H4 L6 -4" fill="currentColor"/>',
  paws: '<g fill="currentColor"><ellipse cx="-5" cy="4" rx="4" ry="5"/><ellipse cx="5" cy="-3" rx="4" ry="5"/></g>',
  reroll: '<path d="M8 -3 A8 8 0 1 0 6 6" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M9 -10 V-2 H1" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
  undo: '<path d="M-6 -6 H4 A6 6 0 0 1 4 6 H-4" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M-2 -11 L-7 -6 L-2 -1" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
  event: '<path d="M-8 -9 H6 Q9 -9 9 -6 V9 H-5 Q-8 9 -8 6Z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M-2 -3 Q-2 -6 1 -6 Q4 -6 4 -3 Q4 -1 1 0 V2" stroke="currentColor" stroke-width="2" fill="none"/><circle cx="1" cy="5" r="1.3" fill="currentColor"/>',
  relic: '<path d="M0 -9 L3 -3 L9 -2 L4.5 2.5 L6 9 L0 5.5 L-6 9 L-4.5 2.5 L-9 -2 L-3 -3Z" fill="currentColor"/>',
  spinnfaden: '<path d="M0 -10 V10" stroke="currentColor" stroke-width="1.5"/><circle cy="6" r="3" fill="currentColor"/><path d="M-4 3 L4 9 M4 3 L-4 9" stroke="currentColor" stroke-width="1.2"/>',
  gaensefeder: '<path d="M-7 9 C-6 0 0 -8 8 -9 C6 -2 1 5 -7 9Z" fill="currentColor"/><path d="M-7 9 L4 -4" stroke="#2a170b" stroke-width="1"/>',
  katzenhaar: '<path d="M-8 6 C-4 -4 2 6 8 -6" stroke="currentColor" stroke-width="1.6" fill="none"/><path d="M-6 9 C-2 0 3 8 9 -2" stroke="currentColor" stroke-width="1.2" fill="none" opacity=".7"/>',
  hammer: '<path d="M-8 -6 L2 -10 L6 -4 L-4 0Z" fill="currentColor"/><path d="M0 -3 L9 10" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
  bread: '<path d="M-10 4 C-12 -6 -4 -9 0 -9 C4 -9 12 -6 10 4 C6 8 -6 8 -10 4Z" fill="currentColor"/><path d="M-4 -5 l2 4 M1 -6 l2 4 M6 -4 l1 3" stroke="#2a170b" stroke-width="1.4"/>',
  crown: '<path d="M-10 6 L-10 -6 L-5 -1 L0 -9 L5 -1 L10 -6 L10 6Z" fill="currentColor"/>',
  elite: '<path d="M-9 -8 L-4 8 M-2 -9 L2 8 M5 -8 L9 6" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" fill="none"/><circle cx="8" cy="-8" r="3" fill="currentColor"/>',
  fight: '<path d="M-9 9 L9 -9" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><circle cx="7" cy="-7" r="3" stroke="currentColor" stroke-width="1.6" fill="none"/>',
  dice: '<rect x="-9" y="-9" width="18" height="18" rx="4" stroke="currentColor" stroke-width="2" fill="none"/><circle cx="-4" cy="-4" r="1.8" fill="currentColor"/><circle cx="4" cy="4" r="1.8" fill="currentColor"/><circle r="1.8" fill="currentColor"/>',
  home: '<path d="M-10 0 L0 -9 L10 0 M-7 -2 V9 H7 V-2" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  left: '<path d="M6 -8 L-4 0 L6 8" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/>',
  right: '<path d="M-6 -8 L4 0 L-6 8" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/>',
};

export function icon(name) {
  return svg('-12 -12 24 24', ICONS[name] || '', `icon icon-${name}`);
}
