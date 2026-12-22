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

export function enemy(id) {
  return svg('-48 -46 96 78', ENEMIES[id] || '<circle r="20" fill="#888"/>', 'enemy-art');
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

/** Holzwürfel mit Augen. trapped: Netz darüber. */
export function die(p, { trapped = false } = {}) {
  const dots = (PIPS[p] || []).map(([x, y]) => `<circle cx="${x * 11}" cy="${y * 11}" r="4.4"/>`).join('');
  const web = trapped ? '<g stroke="#f6ead6" stroke-width="1.4" fill="none" opacity=".9"><path d="M-22 -22 L22 22 M22 -22 L-22 22 M0 -24 V24 M-24 0 H24"/><circle r="8"/><circle r="16"/></g>' : '';
  return svg('-25 -25 50 50', `<rect x="-23" y="-23" width="46" height="46" rx="10" class="wood"/><g class="dots">${dots}</g>${web}`, 'die-art');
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
  home: '<path d="M-10 0 L0 -9 L10 0 M-7 -2 V9 H7 V-2" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  left: '<path d="M6 -8 L-4 0 L6 8" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/>',
  right: '<path d="M-6 -8 L4 0 L-6 8" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/>',
};

export function icon(name) {
  return svg('-12 -12 24 24', ICONS[name] || '', `icon icon-${name}`);
}
