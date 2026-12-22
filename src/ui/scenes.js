// Szenenbilder: Abschnitte, Ereignisse, Wächter-Auftritte und Pip in jeder Rolle.
// Nur Formen, kein Text. Texte kommen aus src/i18n. Bildformat 360 × 200.
import { storeroom } from './art.js';

const svg = (body, cls = 'scene') => `<svg class="${cls}" viewBox="0 0 360 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${body}</svg>`;

// Pip klein, nach links schauend, Mitte unten bei (0, 0). Zubehör je Rolle.
const GEAR = {
  nadelfechter: '<path d="M6 -4 L34 -30" stroke="#d8dde2" stroke-width="2.5" stroke-linecap="round"/><circle cx="8" cy="-6" r="3" fill="none" stroke="#d8dde2" stroke-width="1.5"/>',
  knopftraeger: '<circle cx="-2" cy="4" r="12" fill="#b0623a" stroke="#7a3f1d" stroke-width="2"/><g fill="#7a3f1d"><circle cx="-5" cy="1" r="1.8"/><circle cx="1" cy="1" r="1.8"/><circle cx="-5" cy="7" r="1.8"/><circle cx="1" cy="7" r="1.8"/></g>',
  huscher: '<path d="M-12 -4 C-4 2 6 2 12 -4 L28 -8 L22 -2 L30 0 L12 2 C4 8 -6 6 -12 -4Z" fill="#3f7a8c"/>',
  kraeuterkundler: '<path d="M14 -2 L20 18 L6 18Z" fill="#8a6a3e"/><path d="M12 -2 q4 -10 10 -12 M14 -2 q-2 -8 2 -14" stroke="#7fb069" stroke-width="2.5" fill="none" stroke-linecap="round"/><circle cx="22" cy="-14" r="3" fill="#7fb069"/>',
};

function pipAt(x, y, s = 1, gear = 'nadelfechter') {
  if (gear === null) return '';
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <ellipse cx="0" cy="18" rx="26" ry="5" fill="#000" opacity=".35"/>
    <path d="M14 10 C30 14 40 4 44 -6" stroke="#d99a8a" stroke-width="3" fill="none" stroke-linecap="round"/>
    <ellipse cx="2" cy="4" rx="18" ry="13" fill="#8c8076"/>
    <path d="M-10 -2 C-18 -6 -26 -2 -30 4 C-24 8 -16 8 -10 6Z" fill="#a09488"/><circle cx="-30" cy="4" r="2.5" fill="#d99a8a"/>
    <circle cx="-8" cy="-10" r="7" fill="#a09488"/><circle cx="-8" cy="-10" r="4" fill="#d99a8a"/><circle cx="-18" cy="-1" r="2" fill="#1a100a"/>
    ${GEAR[gear] || ''}</g>`;
}

const glow = (id, cx, cy, color = '#ffd27a', o = 0.5) => `<defs><radialGradient id="${id}" cx="${cx}" cy="${cy}" r=".75"><stop offset="0" stop-color="${color}" stop-opacity="${o}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient></defs>`;

const candle = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-5" y="0" width="10" height="26" rx="3" fill="#f3e3c0"/><path d="M0 -12 C5 -5 4 0 0 2 C-4 0 -5 -5 0 -12Z" fill="#ffcf4a"/></g>`;

const barrel = (x, y, w, hgt) => `<g><rect x="${x}" y="${y}" width="${w}" height="${hgt}" rx="${w / 4}" fill="#8a5a2e" stroke="#5a3a1c" stroke-width="3"/><path d="M${x} ${y + hgt * 0.28}h${w}M${x} ${y + hgt * 0.72}h${w}" stroke="#5a3a1c" stroke-width="3"/></g>`;

// ---------- Abschnitte ----------

function kitchen(gear) {
  return svg(`${glow('sk-fire', '.22', '.75', '#ff8a3a', 0.6)}
    <rect width="360" height="200" fill="#5a3420"/>
    <g fill="#4a2a18"><rect x="0" y="0" width="360" height="14"/><rect x="60" y="14" width="10" height="120"/><rect x="290" y="14" width="10" height="120"/></g>
    <path d="M10 200 V96 Q10 64 44 64 H120 Q154 64 154 96 V200Z" fill="#3a2212" stroke="#2a170b" stroke-width="4"/>
    <path d="M30 200 V110 Q30 86 56 86 H108 Q134 86 134 110 V200Z" fill="#1a0e08"/>
    <g fill="#ff9a3a"><path d="M52 196 C48 176 62 168 60 150 C74 164 70 176 82 170 C84 182 96 178 98 162 C110 178 108 192 104 196Z"/></g>
    <g fill="#ffd27a"><path d="M66 196 C64 184 72 180 72 170 C80 180 78 188 86 184 C88 190 88 194 86 196Z"/></g>
    <rect width="360" height="200" fill="url(#sk-fire)"/>
    <ellipse cx="82" cy="134" rx="30" ry="8" fill="#2a2a2a"/><path d="M52 134 Q52 160 82 160 Q112 160 112 134Z" fill="#3a3a3a"/>
    <path d="M70 120 q4 -8 0 -14 M86 118 q4 -8 0 -14" stroke="#e9dcc4" stroke-width="2" fill="none" opacity=".5"/>
    <path d="M170 20 H340" stroke="#2a170b" stroke-width="3"/>
    <g fill="#7fb069"><path d="M190 20 l-6 26 l6 -6 l6 6z"/><path d="M226 20 l-8 30 l8 -8 l8 8z"/></g>
    <g fill="#d9a441"><ellipse cx="270" cy="38" rx="7" ry="14"/><ellipse cx="282" cy="40" rx="6" ry="12"/></g>
    <path d="M310 20 v18" stroke="#2a170b" stroke-width="2"/><path d="M300 38 h20 l-4 26 h-12z" fill="#9aa1a7"/>
    <rect x="170" y="140" width="190" height="14" fill="#7a5228"/><rect x="180" y="154" width="10" height="46" fill="#5a3a1c"/><rect x="340" y="154" width="10" height="46" fill="#5a3a1c"/>
    <g><ellipse cx="220" cy="136" rx="22" ry="6" fill="#c9cfd4"/><path d="M198 136 q22 14 44 0" fill="#9aa1a7"/></g>
    <path d="M262 140 c4 -26 34 -26 38 0z" fill="#e8c98a"/><path d="M270 128 l20 -4 M268 134 l26 -4" stroke="#c49a5a" stroke-width="2"/>
    <g transform="translate(320 118)"><path d="M-18 22 C-22 2 -6 -6 8 -4 C18 -2 22 8 20 22Z" fill="#f3efe6" opacity=".95"/><path d="M10 -2 C10 -16 14 -24 22 -24 C28 -24 28 -18 26 -14 C22 -10 20 -6 20 2" fill="#f3efe6"/><path d="M26 -22 L34 -20 L26 -17Z" fill="#f29a2e"/><circle cx="23" cy="-21" r="1.4" fill="#1a100a"/></g>
    ${pipAt(196, 182, 0.9, gear)}`);
}

function taproom(gear) {
  return svg(`${glow('st-glow', '.5', '.35', '#ffd27a', 0.45)}
    <rect width="360" height="200" fill="#3e2414"/>
    <g fill="#2e1a0e"><rect x="0" y="0" width="360" height="22"/><rect x="40" y="22" width="14" height="140"/><rect x="306" y="22" width="14" height="140"/></g>
    <rect width="360" height="200" fill="url(#st-glow)"/>
    <path d="M100 22 V40 M260 22 V40" stroke="#2a170b" stroke-width="2"/>
    <path d="M70 40 H290" stroke="#2a170b" stroke-width="4"/>
    ${candle(110, 44, 0.8)}${candle(180, 44, 0.8)}${candle(250, 44, 0.8)}
    <rect x="0" y="120" width="360" height="16" fill="#7a5228"/>
    <g fill="#5a3a1c"><rect x="20" y="136" width="12" height="64"/><rect x="328" y="136" width="12" height="64"/><rect x="170" y="136" width="12" height="64"/></g>
    <g><rect x="40" y="96" width="22" height="26" rx="3" fill="#b9c4cc" opacity=".85"/><path d="M62 102 q10 0 10 8 q0 8 -10 8" stroke="#b9c4cc" stroke-width="3" fill="none"/><ellipse cx="51" cy="96" rx="11" ry="4" fill="#f6ead6"/></g>
    <g><rect x="250" y="100" width="18" height="22" rx="3" fill="#b9c4cc" opacity=".85"/><ellipse cx="259" cy="100" rx="9" ry="3" fill="#f6ead6"/></g>
    <path d="M120 120 q20 -14 40 0z" fill="#e8c98a"/>
    <g transform="translate(210 76)">
      <path d="M-70 44 C-74 6 -40 -14 0 -14 C40 -14 74 6 70 44Z" fill="#e08a46"/>
      <path d="M-48 -2 L-56 -34 L-30 -12Z M48 -2 L56 -34 L30 -12Z" fill="#c46a2a"/>
      <ellipse cx="-20" cy="6" rx="8" ry="5" fill="#d8f27a"/><ellipse cx="20" cy="6" rx="8" ry="5" fill="#d8f27a"/>
      <ellipse cx="-20" cy="6" rx="2" ry="5" fill="#1a100a"/><ellipse cx="20" cy="6" rx="2" ry="5" fill="#1a100a"/>
      <path d="M-4 18 l4 4 l4 -4z" fill="#8a3a2a"/><path d="M-26 22 h-26 M26 22 h26" stroke="#f6ead6" stroke-width="1.5"/>
    </g>
    <rect x="0" y="110" width="360" height="10" fill="#3e2414" opacity=".4"/>
    ${pipAt(80, 186, 0.8, gear)}`);
}

export function sectionScene(id, gear = 'nadelfechter') {
  if (id === 'kueche') return kitchen(gear);
  if (id === 'schankraum') return taproom(gear);
  return storeroom({ withPip: gear !== null }).replace('<svg ', '<svg preserveAspectRatio="xMidYMid slice" ');
}

/** Hintergrund für den Kampf: Szene des Abschnitts ohne Pip. */
export function backdrop(id) {
  return sectionScene(id, null).replace('class="scene"', 'class="scene backdrop"');
}

// ---------- Ende ----------

const nest = `<path d="M70 196 C60 150 120 128 180 128 C240 128 300 150 290 196Z" fill="#6b4a2c"/>
  <g stroke="#c9b08a" stroke-width="3" fill="none" stroke-linecap="round"><path d="M80 170 q40 -20 90 -6 q50 -14 100 6"/><path d="M90 186 q50 -16 90 -4 q40 -12 90 4"/><path d="M100 150 q30 -10 60 -2"/><path d="M200 148 q30 -8 60 2"/></g>`;

/** Bild am Ende: Pip im Nest mit Beute (`won`) oder verbunden bei Mondlicht (`lost`). */
export function endScene(kind, gear = 'nadelfechter') {
  if (kind === 'won') {
    return svg(`${glow('se-won', '.5', '.45', '#ffd27a', 0.6)}<rect width="360" height="200" fill="#4a2c16"/><rect width="360" height="200" fill="url(#se-won)"/>
      ${candle(300, 40, 1)}${nest}
      <g fill="#8fbf5a"><circle cx="120" cy="140" r="7"/><circle cx="132" cy="146" r="7"/><circle cx="114" cy="152" r="7"/></g>
      <path d="M220 150 C222 126 262 126 266 150Z" fill="#e8c98a"/><path d="M228 138 l26 -4" stroke="#c49a5a" stroke-width="2"/>
      <path d="M150 154 L176 136 L184 156Z" fill="#f2d16b"/><circle cx="168" cy="150" r="2.5" fill="#d9a441"/>
      ${pipAt(196, 150, 1.3, gear)}
      <g fill="#ffd27a">${[[60, 40], [110, 24], [250, 30], [330, 100]].map(([x, y]) => `<path d="M${x} ${y - 6} L${x + 2} ${y - 2} L${x + 6} ${y} L${x + 2} ${y + 2} L${x} ${y + 6} L${x - 2} ${y + 2} L${x - 6} ${y} L${x - 2} ${y - 2}Z"/>`).join('')}</g>`);
  }
  return svg(`<rect width="360" height="200" fill="#20140c"/>
    <rect x="250" y="20" width="70" height="60" rx="6" fill="#1a2a40" stroke="#3a2212" stroke-width="5"/><path d="M285 20 V80 M250 50 H320" stroke="#3a2212" stroke-width="4"/>
    <circle cx="300" cy="38" r="10" fill="#f3efe6"/><circle cx="296" cy="35" r="9" fill="#1a2a40"/>
    <path d="M260 80 L200 200 H360 V80Z" fill="#c9d6e8" opacity=".08"/>
    ${nest}
    ${pipAt(180, 156, 1.3, gear)}
    <path d="M168 146 h26" stroke="#f3efe6" stroke-width="5" stroke-linecap="round" opacity=".9"/>
    <path d="M150 120 q-4 -8 2 -12 M140 124 q-6 -6 -2 -12" stroke="#c9d6e8" stroke-width="2" fill="none" opacity=".5"/>`);
}

// ---------- Ereignisse ----------

const EVENTS = {
  kruemelspur: () => `<rect width="360" height="200" fill="#4a2c16"/>
    ${barrel(220, 60, 90, 130)}
    <g fill="#e8c98a">${[30, 62, 92, 120, 146, 170, 192, 210].map((x, i) => `<circle cx="${x}" cy="${180 - i * 4 + (i % 2) * 6}" r="${3 + (i % 3)}"/>`).join('')}</g>
    <g transform="translate(316 170)"><path d="M0 -10 L3 -3 L10 -2 L5 3 L6 10 L0 6 L-6 10 L-5 3 L-10 -2 L-3 -3Z" fill="#ffd27a"/></g>
    <path d="M300 172 h40" stroke="#9aa1a7" stroke-width="3"/><path d="M304 172 C304 150 336 150 336 172" stroke="#c9cfd4" stroke-width="3" fill="none"/>
    ${pipAt(40, 160, 0.9)}`,
  weinfass: () => `<rect width="360" height="200" fill="#4a2c16"/>
    ${barrel(120, 30, 130, 150)}
    <rect x="178" y="120" width="14" height="10" fill="#5a3a1c"/>
    <g fill="#8a2a3a"><path d="M185 130 C181 140 189 140 185 130Z"/><ellipse cx="185" cy="190" rx="34" ry="6"/></g>
    <g fill="#3a2a30">${[[150, 60], [240, 70], [220, 40], [160, 96], [260, 100]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="3"/><ellipse cx="${x - 2}" cy="${y - 4}" rx="3" ry="4" fill="#d9e6f2" opacity=".7"/>`).join('')}</g>
    ${pipAt(70, 170, 0.9)}`,
  knechtwuerfel: () => `<rect width="360" height="200" fill="#3e2414"/>
    <rect x="0" y="0" width="360" height="70" fill="#7a5228"/><rect x="40" y="70" width="14" height="130" fill="#5a3a1c"/><rect x="300" y="70" width="14" height="130" fill="#5a3a1c"/>
    <g fill="#2a1a10"><path d="M100 200 v-50 q0 -10 14 -10 h20 q6 0 6 10 v50z"/><path d="M220 200 v-60 q0 -10 14 -10 h20 q6 0 6 10 v60z"/><path d="M90 200 h50 v-12 h-50z M210 200 h50 v-12 h-50z"/></g>
    <g transform="translate(180 176) rotate(18)"><rect x="-14" y="-14" width="28" height="28" rx="6" fill="#f3e3c0"/><g fill="#2a170b"><circle cx="-6" cy="-6" r="3"/><circle cx="6" cy="6" r="3"/><circle r="3"/></g></g>
    ${pipAt(300, 180, 0.8)}`,
  kerzenwachs: () => `${glow('se-c', '.5', '.35', '#ffd27a', 0.55)}<rect width="360" height="200" fill="#4a2c16"/><rect width="360" height="200" fill="url(#se-c)"/>
    <rect x="40" y="120" width="280" height="12" fill="#7a5228"/>
    <g transform="translate(180 64)"><path d="M-22 56 C-26 30 -20 10 -14 4 H14 C20 10 26 30 22 56Z" fill="#f3e3c0"/><path d="M-14 4 C-16 20 -10 24 -12 40" stroke="#e8d0a0" stroke-width="5" fill="none"/><path d="M0 4 V-10" stroke="#2a170b" stroke-width="2"/><path d="M0 -34 C10 -20 8 -12 0 -8 C-8 -12 -10 -20 0 -34Z" fill="#ffcf4a"/></g>
    ${pipAt(270, 108, 0.75)}`,
  mauseloch: () => `<rect width="360" height="200" fill="#5a3420"/>
    <g stroke="#3a2212" stroke-width="2" opacity=".6"><path d="M0 50h360M0 110h360M0 170h360M80 0v50M200 50v60M120 110v60M260 110v60"/></g>
    <path d="M150 200 V120 Q150 80 190 80 Q230 80 230 120 V200Z" fill="#140a05"/>
    <g transform="translate(200 160)"><ellipse cx="0" cy="6" rx="16" ry="11" fill="#b0a89a"/><circle cx="-8" cy="-8" r="6" fill="#c4bcae"/><circle cx="-8" cy="-8" r="3.5" fill="#e8b0a0"/><circle cx="-16" cy="0" r="1.8" fill="#1a100a"/><path d="M-22 4 h-6" stroke="#e8b0a0" stroke-width="2"/><circle cx="-16" cy="-3" r="4" fill="none" stroke="#d8dde2" stroke-width="1.2"/></g>
    <g fill="#ffd27a"><circle cx="238" cy="190" r="4"/><rect x="246" y="186" width="10" height="6" rx="2" fill="#c9cfd4"/></g>
    ${pipAt(80, 176, 0.9)}`,
};

export function eventScene(id) {
  return svg(EVENTS[id] ? EVENTS[id]() : '<rect width="360" height="200" fill="#4a2c16"/>');
}

// ---------- Pip in jeder Rolle ----------

export function portrait(role) {
  return svg(`${glow(`pr-${role}`, '.5', '.4', '#ffd27a', 0.35)}<rect width="360" height="200" fill="#4a2c16"/><rect width="360" height="200" fill="url(#pr-${role})"/>
    <ellipse cx="180" cy="176" rx="90" ry="12" fill="#6b4a2c"/>${pipAt(180, 140, 2.4, role)}`, 'scene portrait');
}
