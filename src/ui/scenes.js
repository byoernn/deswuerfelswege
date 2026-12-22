// Szenenbilder: Abschnitte, Ereignisse, Pip in jeder Rolle und das Ende.
// Stil: Bilderbuch bei Kerzenlicht, Schichten Hintergrund, Mittelgrund, Vordergrund.
// Nur Formen, kein Text. Bildformat 360 × 200. Animationen: public/styles.css, Block „Animationen der Grafik“.
import {
  storeroom, pipRig, mauzRig, fly, uid, bone, lin, rad, rnd, shadow, twinkle, candle, barrel, sack, motes,
  vignette, lightPool, plankWall, floorBoards, cornerWeb, jar, foreground, mausefalle,
} from './art.js';

const svg = (body, cls = 'scene') => `<svg class="${cls}" viewBox="0 0 360 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${body}</svg>`;
const f1 = (n) => Math.round(n * 10) / 10;

/** Pip steht mit den Füßen auf (x, y), Maßstab s. o.flip: schaut nach rechts. gear === null: kein Pip. */
function pipAt(x, y, s = 1, gear = 'nadelfechter', o = {}) {
  if (gear === null) return '';
  return `<g transform="translate(${x} ${f1(y - 18 * s)}) scale(${o.flip ? -s : s} ${s})">${pipRig(gear, o)}</g>`;
}

// ---------- Bausteine ----------

/** Mauerwerk aus Steinen mit Fugen. */
function bricks(k, x0, y0, x1, y1, { seed = 4, h = 12, w = 26, tones = ['#5a3e2c', '#4a3224', '#664834', '#3e2a1e'] } = {}) {
  const r = rnd(seed);
  let out = '';
  for (let y = y0, row = 0; y < y1; y += h, row++) {
    if (y1 - y < 3) break;
    for (let x = x0 - (row % 2 ? w / 2 : 0); x < x1; x += w) {
      const xa = Math.max(x, x0), xb = Math.min(x + w, x1);
      if (xb - xa < 3) continue;
      out += `<rect x="${f1(xa + 0.8)}" y="${f1(y + 0.8)}" width="${f1(xb - xa - 1.6)}" height="${f1(Math.min(h, y1 - y) - 1.6)}" rx="2" fill="${tones[Math.floor(r() * tones.length)]}"/>`;
    }
  }
  return `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="#21140c"/>${out}<defs>${lin(`${k}bk${x0}`, 0, 0, 0, 1, [[0, '#fff', 0.08], [1, '#000', 0.25]])}</defs><rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="url(#${k}bk${x0})"/>`;
}

/** Feuer mit Flammenzungen, Glut und Funken. (x, y) ist die Mitte der Glut. */
function fire(k, x, y, s = 1) {
  const tongue = (dx, h, w, cls, fill) => bone(cls, f1(x + dx * s), y, `<path d="M${f1(x + (dx - w) * s)} ${y} C${f1(x + (dx - w) * s)} ${f1(y - h * 0.5 * s)} ${f1(x + (dx - w * 0.2) * s)} ${f1(y - h * 0.6 * s)} ${f1(x + dx * s)} ${f1(y - h * s)} C${f1(x + (dx + w * 0.3) * s)} ${f1(y - h * 0.6 * s)} ${f1(x + (dx + w) * s)} ${f1(y - h * 0.5 * s)} ${f1(x + (dx + w) * s)} ${y}Z" fill="${fill}"/>`);
  return `<defs>${lin(`${k}fo`, 0, 1, 0, 0, [[0, '#ffcf4a'], [0.5, '#ff8a2a'], [1, '#d8401a', 0.6]])}${lin(`${k}fi`, 0, 1, 0, 0, [[0, '#fffbe0'], [0.6, '#ffd84a'], [1, '#ffb030', 0.6]])}</defs>
    ${tongue(-12, 30, 9, 'a-flame f2', `url(#${k}fo)`)}${tongue(12, 34, 9, 'a-flame f3', `url(#${k}fo)`)}${tongue(0, 46, 13, 'a-flame', `url(#${k}fo)`)}
    ${tongue(-4, 26, 7, 'a-flame f3', `url(#${k}fi)`)}${tongue(6, 22, 6, 'a-flame f2', `url(#${k}fi)`)}
    <path d="M${f1(x - 26 * s)} ${y + 2} q${f1(10 * s)} ${f1(-8 * s)} ${f1(20 * s)} ${f1(-2 * s)} q${f1(8 * s)} ${f1(-6 * s)} ${f1(18 * s)} 0 q${f1(8 * s)} ${f1(-5 * s)} ${f1(14 * s)} 2Z" fill="#3a1a0a"/>
    <path d="M${f1(x - 24 * s)} ${y + 1} l${f1(14 * s)} ${f1(-5 * s)} M${f1(x - 4 * s)} ${y} l${f1(16 * s)} ${f1(-4 * s)} M${f1(x + 8 * s)} ${y + 2} l${f1(12 * s)} ${f1(-6 * s)}" stroke="#5a3218" stroke-width="${f1(4 * s)}" stroke-linecap="round"/>
    <g fill="#ff7a2a">${[-18, -6, 6, 16].map((d, i) => `<circle cx="${f1(x + d * s)}" cy="${y + 1}" r="${f1((1.4 + (i % 2)) * s)}"/>`).join('')}</g>
    ${[-8, 4, 12, -14].map((d, i) => bone(`a-spark p${i}`, f1(x + d * s), f1(y - 30 * s), `<circle cx="${f1(x + d * s)}" cy="${f1(y - 30 * s)}" r="${f1(1.1 * s)}" fill="#ffd27a"/>`)).join('')}`;
}

/** Dampf- oder Rauchwolken, die aufsteigen. */
function steam(x, y, n = 3, color = '#efe6d6', o = 0.35, r = 7) {
  const id = uid('st');
  return `<defs>${rad(id, 0.5, 0.5, 0.5, [[0, color, o], [0.6, color, o * 0.45], [1, color, 0]])}</defs>${Array.from({ length: n }, (_, i) => bone(`a-steam r${i}`, x + (i % 2 ? 5 : -4), y, `<circle cx="${x + (i % 2 ? 5 : -4)}" cy="${y}" r="${r}" fill="url(#${id})"/>`)).join('')}`;
}

/** Hängendes Bündel (Kräuter, Zwiebeln, Knoblauch, Kelle, Pfanne). (x, y) ist der Haken. */
function hanging(x, y, kind, cls) {
  const body = {
    herbs: `<path d="M${x} ${y} V${y + 8}" stroke="#7a5228" stroke-width="1"/><path d="M${x - 2} ${y + 8} h4" stroke="#b0623a" stroke-width="2.4"/>
      <path d="M${x} ${y + 9} C${x - 8} ${y + 16} ${x - 9} ${y + 26} ${x - 5} ${y + 36} C${x - 2} ${y + 28} ${x + 2} ${y + 28} ${x + 5} ${y + 36} C${x + 9} ${y + 26} ${x + 8} ${y + 16} ${x} ${y + 9}Z" fill="#5d8f4a"/>
      <path d="M${x} ${y + 10} L${x - 4} ${y + 32} M${x} ${y + 10} L${x + 4} ${y + 32} M${x} ${y + 10} V${y + 34}" stroke="#8fc070" stroke-width=".8" opacity=".8"/>
      <path d="M${x - 6} ${y + 18} l-3 2 M${x + 6} ${y + 20} l3 1 M${x - 4} ${y + 26} l-3 3" stroke="#7fb069" stroke-width="2" stroke-linecap="round"/>`,
    onions: `<path d="M${x} ${y} C${x - 2} ${y + 16} ${x + 2} ${y + 30} ${x} ${y + 44}" stroke="#c9a060" stroke-width="2" fill="none"/>
      ${[[0, 10, 7], [-5, 20, 7.5], [5, 28, 7], [-3, 38, 6.4]].map(([dx, dy, r]) => `<ellipse cx="${x + dx}" cy="${y + dy}" rx="${r}" ry="${f1(r * 0.9)}" fill="#c98a3e"/><path d="M${f1(x + dx - r * 0.5)} ${f1(y + dy - r * 0.6)} Q${f1(x + dx - r * 0.9)} ${y + dy} ${f1(x + dx - r * 0.4)} ${f1(y + dy + r * 0.7)}" stroke="#ffd08a" stroke-width="1" fill="none" opacity=".6"/><path d="M${x + dx} ${f1(y + dy - r * 0.9)} V${f1(y + dy + r * 0.8)}" stroke="#8a5220" stroke-width=".6" opacity=".6"/>`).join('')}`,
    garlic: `<path d="M${x} ${y} V${y + 10}" stroke="#c9a060" stroke-width="1.4"/>
      ${[[-4, 16], [4, 18], [0, 24]].map(([dx, dy]) => `<path d="M${x + dx} ${y + dy - 7} C${x + dx - 7} ${y + dy - 2} ${x + dx - 6} ${y + dy + 6} ${x + dx} ${y + dy + 6} C${x + dx + 6} ${y + dy + 6} ${x + dx + 7} ${y + dy - 2} ${x + dx} ${y + dy - 7}Z" fill="#efe4d0"/><path d="M${x + dx} ${y + dy - 5} V${y + dy + 5} M${x + dx - 3} ${y + dy - 2} Q${x + dx - 4} ${y + dy + 2} ${x + dx - 2} ${y + dy + 5}" stroke="#b8a88a" stroke-width=".6" fill="none"/>`).join('')}`,
    ladle: `<path d="M${x} ${y} V${y + 30}" stroke="#8a8f94" stroke-width="2"/><path d="M${x - 7} ${y + 30} Q${x} ${y + 42} ${x + 7} ${y + 30}Z" fill="#9aa1a7"/><path d="M${x - 5} ${y + 32} Q${x - 2} ${y + 37} ${x + 2} ${y + 37}" stroke="#eef3f6" stroke-width="1" fill="none" opacity=".7"/>`,
    pan: `<path d="M${x} ${y} V${y + 8}" stroke="#2a2a2e" stroke-width="1.4"/><circle cx="${x}" cy="${y + 24}" r="15" fill="#2a2624"/><circle cx="${x}" cy="${y + 24}" r="12" fill="#3a3430"/><path d="M${x} ${y + 9} V${y - 2}" stroke="#2a2624" stroke-width="3"/><path d="M${x - 10} ${y + 18} A12 12 0 0 1 ${x - 2} ${y + 12}" stroke="#d9a060" stroke-width="1.4" fill="none" opacity=".5"/>`,
  }[kind];
  return bone(cls, x, y, body);
}

/** Schlafende Gans: Kopf auf dem Rücken, atmet. */
function sleepingGoose(x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})">${shadow(0, 2, 30, 4)}
    ${bone('a-breathe', 0, 2, `<path d="M-28 0 C-32 -14 -16 -24 2 -24 C18 -24 30 -16 32 -6 L40 -14 L38 -2 C34 4 16 4 -28 0Z" fill="#f3efe6"/>
      <path d="M-24 -6 C-14 -18 6 -20 24 -12 C20 -4 6 0 -14 0Z" fill="#e2dccf"/>
      <path d="M-18 -10 q6 4 12 0 M-6 -12 q6 4 12 0 M6 -12 q6 4 12 0 M-12 -5 q6 4 12 0 M2 -6 q6 4 12 0" stroke="#b5ad9f" stroke-width=".8" fill="none"/>
      <path d="M-26 -10 C-22 -20 -6 -26 10 -24" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".8"/>
      <path d="M-30 -8 C-36 -16 -30 -24 -22 -22 C-18 -20 -18 -14 -22 -10Z" fill="#faf7f0"/>
      <path d="M-30 -14 L-36 -12 L-30 -10Z" fill="#e8822a"/>
      <path d="M-26 -18 q2 1.4 4 0" stroke="#2a1a10" stroke-width=".9" fill="none"/>`)}
  </g>`;
}

/** Bein eines Menschen: Hosenbein mit Falten und Stiefel, stampft im Takt. (x, y) ist die Sohle. */
function boot(x, y, s, cls, tone = '#4a2e1c', cloth = '#4e5236') {
  return bone(cls, x, y, `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-17 -60 C-21 -140 -19 -220 -15 -320 H27 C29 -220 27 -140 23 -60Z" fill="${cloth}"/>
    <path d="M-17 -60 C-21 -140 -19 -220 -15 -320 H-5 C-8 -220 -9 -140 -6 -60Z" fill="#000" opacity=".25"/>
    <path d="M16 -70 C20 -140 20 -220 18 -320" stroke="#fff" stroke-width="3" fill="none" opacity=".12"/>
    <path d="M-12 -78 q10 -7 24 -2 M-14 -98 q12 -8 30 -1 M-10 -124 q8 -6 22 -2 M4 -150 q3 -24 1 -48" stroke="#000" stroke-width="2" fill="none" opacity=".3" stroke-linecap="round"/>
    <path d="M-13 -70 V-32 C-13 -22 -19 -13 -33 -9 C-41 -7 -41 0 -35 0 H15 C19 0 19 -6 19 -14 V-70Z" fill="${tone}"/>
    <path d="M-15 -72 H21 V-58 Q3 -53 -15 -58Z" fill="#7a5638"/><path d="M-15 -58 Q3 -53 21 -58" stroke="#2a1a10" stroke-width="1.6" fill="none"/>
    <path d="M-37 0 H17" stroke="#140a04" stroke-width="4" stroke-linecap="round"/>
    <path d="M-8 -52 V-30 C-10 -22 -16 -16 -29 -12" stroke="#c89a6a" stroke-width="2.4" fill="none" opacity=".45" stroke-linecap="round"/>
    <path d="M14 -66 V-18" stroke="#000" stroke-width="3" opacity=".3"/>
  </g>`);
}

// ---------- Abschnitte ----------

function kitchen(gear, calm = false) {
  const k = uid('kc');
  return svg(`<rect width="360" height="200" fill="#1e120a"/>
    <defs>${lin(`${k}w`, 0, 0, 0, 1, [[0, '#1e130b'], [0.6, '#4e3220'], [1, '#5e3e26']])}${rad(`${k}c`, 0.4, 0.3, 0.8, [[0, '#5a5654'], [0.6, '#2e2a28'], [1, '#141210']])}${lin(`${k}t`, 0, 0, 0, 1, [[0, '#a8743f'], [1, '#6e4624']])}</defs>
    <rect width="360" height="170" fill="url(#${k}w)"/>
    <g fill="#f0d0a0" opacity=".05"><ellipse cx="220" cy="60" rx="60" ry="30"/><ellipse cx="320" cy="110" rx="40" ry="24"/><ellipse cx="190" cy="118" rx="30" ry="14"/></g>
    <g fill="#000" opacity=".1"><ellipse cx="270" cy="34" rx="40" ry="12"/><ellipse cx="340" cy="140" rx="30" ry="10"/></g>
    ${bricks(k, 296, 90, 334, 117, { seed: 31, h: 9, w: 16, tones: ['#6e4a34', '#5a3a28', '#7a523a'] })}
    <path d="M296 90 Q300 86 312 89 Q326 85 334 91 L336 100 Q333 110 335 117 Q322 121 308 118 Q298 121 294 115 Q297 104 294 96Z" fill="none" stroke="#5e3e26" stroke-width="3"/>
    <path d="M238 100 l6 8 l-2 6 l7 9 M244 108 l6 -2 M200 30 l-4 10 l3 6" stroke="#1e130b" stroke-width=".8" fill="none" opacity=".6"/>
    <path d="M164 16 h8 v154 h-8Z M350 16 h10 v154 h-10Z" fill="#3a2414"/><path d="M165 16 v154 M351 16 v154" stroke="#8a5a2e" stroke-width="1" opacity=".5"/>
    <path d="M172 112 L198 132 L192 132 L172 117Z" fill="#3a2414"/>

    <path d="M0 0 H360 V16 H0Z" fill="#2e1a0e"/><path d="M0 16 H360" stroke="#7a5228" stroke-width="1"/><path d="M0 18 H360" stroke="#000" stroke-width="4" opacity=".3"/>
    ${bricks(k, 8, 52, 158, 170, { seed: 9 })}
    <path d="M4 50 H162 V60 H4Z" fill="#6e4a2e"/><path d="M4 50 H162" stroke="#c49a5a" stroke-width="1" opacity=".7"/>
    <path d="M28 170 V112 Q28 80 83 80 Q138 80 138 112 V170Z" fill="#0e0704"/>
    ${lightPool(k, 83, 150, 200, '#ff8a3a', 0.55, 'a-glow')}
    <path d="M28 170 V112 Q28 80 83 80 Q138 80 138 112 V170" stroke="#2a1a10" stroke-width="5" fill="none"/>
    ${fire(k, 83, 166, 1)}
    <path d="M83 60 V100" stroke="#2a2624" stroke-width="2" stroke-dasharray="3 2"/>
    <path d="M57 112 Q57 140 83 140 Q109 140 109 112Z" fill="url(#${k}c)"/>
    <ellipse cx="83" cy="112" rx="27" ry="6" fill="#1a1614"/><ellipse cx="83" cy="112" rx="23" ry="4.4" fill="#8a7a4a"/>
    <path d="M60 104 Q83 92 106 104" stroke="#2a2624" stroke-width="1.6" fill="none"/>
    <path d="M62 118 Q64 132 76 137" stroke="#ffb070" stroke-width="2" fill="none" opacity=".45" stroke-linecap="round"/>
    ${bone('a-bubble', 76, 110, '<circle cx="76" cy="110" r="2.4" fill="#c9b878"/>')}${bone('a-bubble u2', 90, 111, '<circle cx="90" cy="111" r="1.8" fill="#c9b878"/>')}
    ${steam(83, 98, 4, '#efe6d6', 0.3, 8)}
    ${hanging(186, 16, 'herbs', 'a-sway s5')}${hanging(206, 16, 'garlic', 'a-sway s3')}${hanging(236, 16, 'onions', 'a-sway s1')}${hanging(268, 16, 'herbs', 'a-sway s2')}
    ${hanging(310, 40, 'pan', 'a-sway s5')}${hanging(338, 40, 'ladle', 'a-sway s4')}
    <path d="M176 98 h30 v6 h-30Z" fill="#6e4a2e"/><path d="M176 98 h30" stroke="#c49a5a" stroke-width=".8" opacity=".7"/>
    ${[[181, 'spoon'], [191, 'knife'], [201, 'spoon']].map(([x, t]) => t === 'spoon' ? `<path d="M${x} 104 V114" stroke="#a87a4a" stroke-width="1.6"/><ellipse cx="${x}" cy="117" rx="2.4" ry="3.4" fill="#a87a4a"/>` : `<path d="M${x} 104 V109" stroke="#3a2212" stroke-width="2.4"/><path d="M${x - 1.4} 109 H${x + 1.6} L${x + 1} 122 L${x - 1.4} 119Z" fill="#b9c4cc"/><path d="M${x - 0.6} 110 V119" stroke="#fff" stroke-width=".5" opacity=".7"/>`).join('')}
    <path d="M176 86 H288 V91 H176Z" fill="#6e4a2e"/><path d="M176 86 H288" stroke="#c49a5a" stroke-width="1" opacity=".7"/><path d="M176 91 H288" stroke="#000" stroke-width="4" opacity=".3"/>
    ${[194, 214, 234].map((x) => `<ellipse cx="${x}" cy="74" rx="9" ry="12" fill="#d8cdb8"/><ellipse cx="${x}" cy="74" rx="6" ry="8.4" fill="none" stroke="#5d7fa0" stroke-width="1.4"/><path d="M${x - 6} 68 Q${x - 7} 74 ${x - 5} 80" stroke="#fff" stroke-width="1.2" fill="none" opacity=".6"/>`).join('')}
    <path d="M256 86 C252 76 254 66 262 64 V60 H272 V64 C280 66 282 76 278 86Z" fill="#a8603a"/><path d="M278 70 q8 2 4 12" stroke="#a8603a" stroke-width="2.4" fill="none"/><path d="M259 80 C258 72 260 68 264 66" stroke="#f0b886" stroke-width="1.4" fill="none" opacity=".6"/>
    ${floorBoards(k, 168, { near: '#4e3220', far: '#24160c' })}
    <path d="M168 132 H360 V142 H168Z" fill="url(#${k}t)"/><path d="M168 132 H360" stroke="#e0b47a" stroke-width="1" opacity=".7"/>
    <path d="M168 142 H360 V150 H168Z" fill="#3a2412"/>
    <path d="M180 150 h12 v46 h-12Z M340 150 h12 v46 h-12Z" fill="#4a2e18"/><path d="M182 150 v46" stroke="#8a5a2e" stroke-width="1.4" opacity=".6"/>
    <path d="M200 132 C198 116 214 110 228 110 C242 110 256 116 254 132Z" fill="#c98a42"/><path d="M206 120 l8 -6 M218 116 l8 -4 M232 116 l8 -2" stroke="#8a5220" stroke-width="2" stroke-linecap="round"/><path d="M204 124 C206 116 218 112 228 112" stroke="#ffe0a0" stroke-width="1.6" fill="none" opacity=".6"/>
    <path d="M258 132 L296 132 L294 128 L260 128Z" fill="#8a5a2e"/><path d="M262 128 C262 120 276 118 282 122 C288 118 292 124 290 128Z" fill="#d9a050"/>
    <g fill="#c98a3e"><ellipse cx="180" cy="128" rx="5" ry="4.4"/><ellipse cx="190" cy="129" rx="4" ry="3.6"/></g>
    ${calm ? '' : sleepingGoose(326, 130, 0.8)}
    ${calm ? '' : steam(228, 106, 2, '#fff4dc', 0.18, 5)}
    ${vignette(k)}
    ${pipAt(146, 190, 0.95, gear)}
    ${calm ? '' : foreground(k, '<path d="M300 200 L306 168 Q336 160 366 168 L366 200Z" fill="#1a100a"/><path d="M306 170 Q336 162 366 170" stroke="#6e4a2e" stroke-width="3" fill="none"/><path d="M304 182 Q336 176 366 182" stroke="#2c2622" stroke-width="4" fill="none"/><path d="M-6 200 C-2 190 14 186 30 192 L34 200Z" fill="#120a05"/>')}`);
}

function taproom(gear, calm = false) {
  const k = uid('tr');
  return svg(`<rect width="360" height="200" fill="#1a0f08"/>
    ${plankWall(k, 0, 162, { top: '#1a0f08', bottom: '#4a2c18', seed: 21, step: 28 })}
    ${bricks(k, 214, 58, 346, 162, { seed: 13 })}
    <path d="M206 50 H354 V62 H206Z" fill="#6e4a2e"/><path d="M206 50 H354" stroke="#c49a5a" stroke-width="1" opacity=".7"/>
    <path d="M236 162 V110 Q236 86 280 86 Q324 86 324 110 V162Z" fill="#0e0704"/>
    ${lightPool(k, 280, 150, 190, '#ff9a4a', 0.6, 'a-glow')}
    ${fire(k, 280, 158, 0.8)}
    ${floorBoards(k, 160, { near: '#5a3820', far: '#2a180c', vx: 200 })}
    ${calm ? '' : `<g transform="translate(270 174) scale(.5)">${mauzRig({ oneEye: true })}</g>`}
    <defs>${lin(`${k}tb`, 0, 0, 0, 1, [[0, '#7a5030'], [0.35, '#5e3c22'], [1, '#2e1a0c']])}</defs>
    <path d="M0 0 H360 V22 H0Z" fill="#22130a"/>
    <g stroke="#3a2212" stroke-width="1" opacity=".8"><path d="M0 7 H360 M0 14.6 H360"/></g>
    <path d="M36 0 H50 L58 22 H42Z M146 0 H158 L162 22 H148Z M262 0 H276 L272 22 H258Z" fill="#160b05"/><path d="M50 0 L58 22 M158 0 L162 22 M276 0 L272 22" stroke="#5a3a1c" stroke-width=".8" opacity=".6"/>
    <path d="M0 20 H360 V36 H0Z" fill="url(#${k}tb)"/>
    <path d="M0 21.4 H360" stroke="#d8a468" stroke-width="1.2" opacity=".55"/>
    <path d="M0 26 Q40 24 80 27 T170 26 T260 27 T360 25 M0 31 Q60 29 120 32 T240 30 T360 32" stroke="#2a170b" stroke-width=".7" fill="none" opacity=".6"/>
    <g fill="#2a170b" opacity=".7"><ellipse cx="118" cy="28" rx="5" ry="2.4"/><ellipse cx="300" cy="29" rx="4" ry="2"/></g><ellipse cx="118" cy="28" rx="2.4" ry="1.1" fill="#6e4a2e"/>
    ${[24, 96, 182, 250, 330].map((x) => `<circle cx="${x}" cy="28" r="1.5" fill="#1a1210"/><circle cx="${x - 0.5}" cy="27.5" r=".5" fill="#c9b8a0"/>`).join('')}
    <path d="M206 36 l6 -4 l8 4" stroke="#000" stroke-width="1" fill="none" opacity=".4"/>
    <path d="M0 36 H360" stroke="#000" stroke-width="6" opacity=".35"/>
    ${calm ? '' : `${bone('a-drip', 228, 38, '<path d="M228 35 C231 40 231 43 228 43 C225 43 225 40 228 35Z" fill="#d9a03a"/><circle cx="227.2" cy="40.4" r=".7" fill="#fff3c0"/>')}<path d="M222 36 q6 3 12 0" stroke="#d9a03a" stroke-width="2" fill="none" opacity=".8"/>`}
    <path d="M14 36 h18 v164 h-18Z M172 36 h16 v164 h-16Z" fill="#3a2212"/><path d="M16 36 v164 M174 36 v164" stroke="#8a5a2e" stroke-width="1.4" opacity=".5"/>
    <path d="M14 70 h18 M14 74 h18 M172 70 h16 M172 74 h16" stroke="#1a0e06" stroke-width="1.4" opacity=".7"/>
    ${cornerWeb(188, 36, 0.6, 'l')}
    ${calm ? '' : `${boot(66, 190, 0.95, 'a-stomp', '#4a2e1c', '#5a4a6a')}${boot(150, 184, 0.85, 'a-stomp s2', '#3e2a1c', '#4e5236')}`}
    ${[[60, 34, 0], [110, 36, 1], [148, 34, 2], [232, 36, 3]].map(([x, y, i]) => bone(`a-crumb c${i}`, x, y, `<path d="M${x} ${y} l3 -1 l1 2.4 l-3 1.2Z" fill="#e8c98a"/>`)).join('')}
    <g fill="#e8c98a"><circle cx="70" cy="192" r="2"/><circle cx="200" cy="190" r="1.6"/><path d="M150 194 l4 -1 l1 3 l-4 1Z"/></g>
    ${motes(10, 200, 60, 150, 100, 9, '#ffd8a0')}
    ${vignette(k, 0.7)}
    ${pipAt(108, 190, 0.85, gear)}
    ${calm ? '' : foreground(k, '<path d="M338 0 H356 L352 200 H332Z" fill="#140a05"/><path d="M341 0 L337 200" stroke="#5a3a1c" stroke-width="2" opacity=".6"/><path d="M200 200 C206 192 224 190 236 196 L238 200Z" fill="#140a05"/>')}`);
}

export function sectionScene(id, gear = 'nadelfechter') {
  if (id === 'kueche') return kitchen(gear, gear === null);
  if (id === 'schankraum') return taproom(gear, gear === null);
  return storeroom({ withPip: gear !== null, gear: gear || undefined }).replace('<svg ', '<svg preserveAspectRatio="xMidYMid slice" ');
}

/** Hintergrund für den Kampf: Szene des Abschnitts ohne Pip und ohne Figuren, dunkler. */
export function backdrop(id) {
  return sectionScene(id, null).replace('class="scene"', 'class="scene backdrop"').replace(/<\/svg>$/, '<rect width="360" height="200" fill="#1a0f08" opacity=".55"/></svg>');
}

// ---------- Ende ----------

/** Nest aus Stroh und Stoffresten. */
function nest(k, cx, cy, w) {
  const r = rnd(31);
  let straw = '';
  for (let i = 0; i < 26; i++) {
    const x = f1(cx - w / 2 + 8 + r() * (w - 16)), y = f1(cy - 6 + r() * 22), a = f1((r() - 0.5) * 30);
    straw += `M${x} ${y} l${a} ${f1(-4 + r() * 8)} `;
  }
  return `<defs>${rad(`${k}n`, 0.5, 0.2, 0.8, [[0, '#a8804a'], [0.7, '#6b4a2c'], [1, '#3a2614']])}</defs>
    <ellipse cx="${cx}" cy="${cy + 26}" rx="${w / 2 + 10}" ry="9" fill="#000" opacity=".4"/>
    <path d="M${cx - w / 2} ${cy + 24} C${cx - w / 2 - 6} ${cy - 10} ${cx - w / 4} ${cy - 18} ${cx} ${cy - 18} C${cx + w / 4} ${cy - 18} ${cx + w / 2 + 6} ${cy - 10} ${cx + w / 2} ${cy + 24}Z" fill="url(#${k}n)"/>
    <path d="M${cx - w / 2 + 10} ${cy + 2} C${cx - w / 4} ${cy - 10} ${cx - 10} ${cy - 4} ${cx - 20} ${cy + 12} L${cx - w / 2 + 6} ${cy + 18}Z" fill="#8a3a3a"/><path d="M${cx - w / 2 + 12} ${cy + 4} L${cx - 24} ${cy + 10}" stroke="#e8c0a0" stroke-width="1" stroke-dasharray="2 2"/>
    <path d="M${cx + w / 2 - 8} ${cy} C${cx + w / 4} ${cy - 12} ${cx + 16} ${cy - 2} ${cx + 22} ${cy + 14} L${cx + w / 2 - 2} ${cy + 18}Z" fill="#3f6a7c"/><path d="M${cx + 26} ${cy + 6} l20 -6 M${cx + 28} ${cy + 12} l20 -6" stroke="#9fd2e0" stroke-width="1" opacity=".6"/>
    <path d="${straw}" stroke="#d9b878" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".85"/>`;
}

/** Vorderer Rand des Nests, liegt vor Pip. */
function nestFront(k, cx, cy, w) {
  const r = rnd(77);
  let straw = '';
  for (let i = 0; i < 22; i++) {
    const x = f1(cx - w * 0.42 + r() * w * 0.84), y = f1(cy + 12 + r() * 10);
    straw += `M${x} ${y} l${f1((r() - 0.5) * 26)} ${f1(-3 + r() * 6)} `;
  }
  return `<path d="M${cx - w / 2 + 2} ${cy + 24} C${cx - w * 0.4} ${cy + 6} ${cx + w * 0.4} ${cy + 6} ${cx + w / 2 - 2} ${cy + 24} Q${cx} ${cy + 32} ${cx - w / 2 + 2} ${cy + 24}Z" fill="url(#${k}n)"/>
    <path d="${straw}" stroke="#e0c080" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".9"/>
    <path d="M${cx - w * 0.42} ${cy + 14} Q${cx} ${cy + 4} ${cx + w * 0.42} ${cy + 14}" stroke="#f0d49a" stroke-width="1.6" fill="none" opacity=".6"/>`;
}

// Zubehör, das beim Schlafen neben Pip im Nest liegt. Ursprung = Auflagepunkt.
const SLEEP_GEAR = {
  nadelfechter: '<path d="M-30 4 L14 -2" stroke="#59626a" stroke-width="2.2" stroke-linecap="round"/><path d="M-30 3.2 L14 -2.8" stroke="#eef3f6" stroke-width=".8"/><ellipse cx="12" cy="-2" rx="2.2" ry="1" fill="#2a2420"/><path d="M6 -1 l-1 2 M3 -.6 l-1 2" stroke="#c0392b" stroke-width="1.6"/><path d="M14 -2 q6 4 4 10" stroke="#c0392b" stroke-width=".9" fill="none"/>',
  knopftraeger: '<ellipse cx="0" cy="0" rx="15" ry="7" fill="#7a3f1d"/><ellipse cx="0" cy="-1.4" rx="15" ry="7" fill="#b0623a"/><ellipse cx="0" cy="-1.4" rx="10" ry="4.4" fill="none" stroke="#6e3418" stroke-width="1.2"/><g fill="#3a1808"><circle cx="-3" cy="-3" r="1.2"/><circle cx="3" cy="-3" r="1.2"/><circle cx="-3" cy=".4" r="1.2"/><circle cx="3" cy=".4" r="1.2"/></g><path d="M-12 -4 Q-6 -8 2 -8" stroke="#f0b886" stroke-width="1" fill="none" opacity=".7"/>',
  huscher: '<path d="M-20 2 C-12 -6 0 2 10 -4 C16 -6 20 -2 18 2 C10 8 -6 6 -20 2Z" fill="#3f7a8c"/><path d="M-14 1 C-6 -3 4 2 12 -2" stroke="#9fd2e0" stroke-width=".8" fill="none" opacity=".7"/>',
  kraeuterkundler: '<path d="M-8 2 C-10 -8 -6 -12 0 -12 C6 -12 10 -8 8 2Z" fill="#8a6a3e"/><path d="M-8 -6 C-4 -3 4 -3 8 -6 L7 -2 C3 0 -3 0 -7 -2Z" fill="#6e5030"/><path d="M-2 -12 Q-4 -18 -8 -20 M2 -12 Q4 -17 8 -18" stroke="#4a7a3a" stroke-width=".9" fill="none"/><path d="M-8 -20 C-12 -22 -12 -17 -8 -17Z M8 -18 C12 -20 12 -15 8 -15Z" fill="#7fb069"/>',
};

const pea = (x, y, r = 5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#7fb04a"/><circle cx="${f1(x - r * 0.35)}" cy="${f1(y - r * 0.35)}" r="${f1(r * 0.35)}" fill="#d8f0a0" opacity=".7"/>`;

/** Bild am Ende: Pip im Nest mit Beute (`won`), verbunden bei Mondlicht (`lost`) oder heimgekehrt (`abandoned`). */
export function endScene(kind, gear = 'nadelfechter') {
  const k = uid('en');
  if (kind === 'won') {
    return svg(`<rect width="360" height="200" fill="#1e120a"/>
      ${plankWall(k, 0, 150, { top: '#1e120a', bottom: '#4e301a', seed: 5, step: 40 })}
      ${floorBoards(k, 148, { near: '#5e3c22', far: '#2e1a0c' })}
      ${lightPool(k, 180, 110, 220, '#ffc46a', 0.55)}
      ${candle(300, 150, 1, { stub: true, halo: 60 })}
      <path d="M30 150 V90 H80 V150Z" fill="#4a2e18"/><path d="M30 90 H80" stroke="#c49a5a" stroke-width="1.2" opacity=".6"/>${jar(55, 150, 18, 30, '#d9a441')}
      ${nest(k, 180, 150, 200)}
      <g transform="translate(110 154)"><path d="M-14 6 C-16 -10 6 -16 14 -4 C18 4 8 10 -14 6Z" fill="#d9a050"/><path d="M-10 -2 C-4 -8 6 -8 10 -4" stroke="#ffe0a0" stroke-width="1.6" fill="none" opacity=".7"/><path d="M-6 0 l3 -3 M2 -1 l3 -3" stroke="#8a5220" stroke-width="1.4"/></g>
      ${pea(130, 166)}${pea(140, 170)}${pea(124, 172)}
      <g transform="translate(246 160)"><path d="M-14 6 L6 -12 L18 2 L4 8Z" fill="#f2d16b"/><path d="M-14 6 L4 8 L4 11 L-14 9Z" fill="#c8a040"/><circle cx="4" cy="-2" r="2.2" fill="#d9a441"/><circle cx="-4" cy="4" r="1.4" fill="#d9a441"/></g>
      <g transform="translate(226 170)"><rect x="-8" y="-10" width="16" height="16" rx="2" fill="#c0392b"/><rect x="-10" y="-12" width="20" height="4" rx="1" fill="#a8743f"/><rect x="-10" y="5" width="20" height="4" rx="1" fill="#a8743f"/><path d="M-8 -6 H8 M-8 -2 H8 M-8 2 H8" stroke="#8a2a20" stroke-width=".8"/></g>
      <g transform="translate(270 172)"><circle r="7" fill="#c9cfd4"/><circle r="5" fill="none" stroke="#8a9198" stroke-width="1"/><circle cx="-1.6" cy="-1.6" r="1" fill="#5a6068"/><circle cx="1.6" cy="1.6" r="1" fill="#5a6068"/><path d="M-5 -3 A6 6 0 0 1 -1 -6" stroke="#fff" stroke-width="1.2" fill="none"/></g>
      ${pipAt(184, 168, 1.6, gear, { happy: true })}${nestFront(k, 180, 150, 200)}
      ${twinkle(262, 160, 5)}${twinkle(118, 140, 4, 'a-twinkle t2')}${twinkle(232, 150, 3.4, 'a-twinkle t3')}${twinkle(150, 120, 3, 'a-twinkle t2')}
      ${motes(10, 120, 40, 200, 100, 3)}
      ${vignette(k)}
      ${foreground(k, '<rect x="-8" y="160" width="46" height="50" rx="4" fill="#3a1410"/><rect x="-12" y="156" width="54" height="8" rx="3" fill="#2a160c"/><path d="M-6 170 H36 M-6 178 H36 M-6 186 H36" stroke="#5a1e18" stroke-width="2"/>')}`);
  }
  const lost = kind === 'lost';
  return svg(`<defs>${lin(`${k}m`, 0, 0, 0, 1, [[0, '#c9d8f0', 0.35], [1, '#c9d8f0', 0]])}${rad(`${k}s`, 0.5, 0.5, 0.5, [[0, '#2a4a70'], [1, '#101c30']])}</defs>
    <rect width="360" height="200" fill="#120c0a"/>
    ${plankWall(k, 0, 150, { top: '#0e0a08', bottom: '#2a1c14', seed: 6, step: 40 })}
    ${floorBoards(k, 148, { near: '#2e2018', far: '#140e0a' })}
    <rect x="244" y="18" width="80" height="66" rx="4" fill="url(#${k}s)"/>
    ${lost ? '<circle cx="300" cy="40" r="11" fill="#f3efe6"/><circle cx="295" cy="36" r="10" fill="#22405f"/>' : '<path d="M244 70 H324 V84 H244Z" fill="#c9805a" opacity=".55"/><circle cx="270" cy="74" r="8" fill="#ffc07a" opacity=".8"/>'}
    ${twinkle(262, 30, 2.4)}${twinkle(316, 66, 2, 'a-twinkle t2')}${twinkle(256, 56, 1.6, 'a-twinkle t3')}
    <path d="M284 18 V84 M244 50 H324" stroke="#3a2212" stroke-width="5"/><rect x="244" y="18" width="80" height="66" rx="4" fill="none" stroke="#3a2212" stroke-width="7"/>
    <path d="M240 86 H328 V92 H240Z" fill="#4a2e18"/>
    <path d="M246 90 L150 200 H330 L322 90Z" fill="url(#${k}m)"/>
    ${motes(10, 200, 100, 110, 90, 8, '#dce8ff')}
    ${nest(k, 170, 152, 190)}
    ${candle(70, 152, 0.9, { stub: true, halo: 36 })}
    ${lost ? pipAt(170, 160, 1.7, gear, { curl: true, bandage: true }) : pipAt(172, 170, 1.6, gear)}${nestFront(k, 170, 152, 190)}${lost && SLEEP_GEAR[gear] ? `<g transform="translate(238 170)">${SLEEP_GEAR[gear]}</g>` : ''}
    ${lost ? `<path d="M214 168 q6 -3 12 0" stroke="#f3efe6" stroke-width="3" fill="none" stroke-linecap="round"/>${pea(120, 176, 4)}` : `${pea(120, 176, 4)}${pea(128, 180, 4)}`}
    <rect width="360" height="200" fill="#1a2a50" opacity=".18"/>
    ${vignette(k, 0.85)}`);
}

// ---------- Ereignisse ----------

const EVENTS = {
  kruemelspur: (k) => `<rect width="360" height="200" fill="#1e120a"/>
    ${plankWall(k, 0, 160, { top: '#1e120a', bottom: '#4a2c18', seed: 17, step: 32 })}
    ${floorBoards(k, 158, { near: '#5e3c22', far: '#2e1a0c' })}
    ${lightPool(k, 300, 150, 120, '#ffd27a', 0.35)}
    ${barrel(236, 176, 100, 128)}
    ${sack(342, 176, 46, 42, { tone: 1 })}
    ${lightPool(k + 't', 298, 156, 50, '#ffe08a', 0.35)}
    <g transform="translate(296 ${f1(174 - 27 * 0.74)}) scale(.74)">${mausefalle()}</g>
    <g transform="translate(252 170)"><ellipse cx="0" cy="1.6" rx="5" ry="1.6" fill="#000" opacity=".4"/><circle r="4" fill="#f2c94a"/><circle r="2.8" fill="none" stroke="#b8902a" stroke-width=".8"/><circle cx="-1.2" cy="-1.2" r="1.2" fill="#fff8d8"/></g>${twinkle(252, 168, 7)}
    <g fill="#e8c98a">${[[72, 170, 2.6], [96, 166, 2], [120, 171, 2.4], [142, 165, 1.8], [162, 169, 2.2], [182, 164, 1.6], [198, 168, 2]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/><circle cx="${f1(x - r * 0.3)}" cy="${f1(y - r * 0.3)}" r="${f1(r * 0.35)}" fill="#fff4d8"/>`).join('')}</g>
    ${cornerWeb(360, 0, 1.2, 'r')}
    ${motes(8, 220, 60, 130, 90, 13)}
    ${vignette(k)}
    ${pipAt(40, 172, 0.95, 'nadelfechter', { flip: true })}`,
  weinfass: (k) => `<rect width="360" height="200" fill="#1e120a"/>
    ${bricks(k, 0, 0, 360, 160, { seed: 2, h: 16, w: 34, tones: ['#3e2a1e', '#342418', '#46301f', '#2e1e14'] })}
    ${floorBoards(k, 158, { near: '#4e3220', far: '#24160c' })}
    ${lightPool(k, 60, 40, 140, '#ffc46a', 0.4)}
    ${candle(60, 70, 0.7, { halo: 30 })}<path d="M40 70 H80 V74 H40Z" fill="#5a3a1c"/>
    <path d="M112 182 L124 150 M252 182 L240 150" stroke="#4a2e18" stroke-width="8" stroke-linecap="round"/>
    <defs>${lin(`${k}b`, 0, 0, 0, 1, [[0, '#3a2210'], [0.3, '#a8703c'], [0.5, '#b97f46'], [0.85, '#6e4321'], [1, '#2e1a0c']])}${rad(`${k}e`, 0.45, 0.4, 0.6, [[0, '#a8743f'], [1, '#4e3018']])}</defs>
    <path d="M100 60 Q182 48 264 60 Q272 108 264 156 Q182 168 100 156 Q92 108 100 60Z" fill="url(#${k}b)"/>
    <path d="M108 72 Q182 62 256 72 M106 100 Q182 92 260 100 M106 124 Q182 120 260 124 M108 146 Q182 152 256 146" stroke="#2a170b" stroke-width="1" fill="none" opacity=".5"/>
    <path d="M128 58 Q122 108 128 158 M234 58 Q240 108 234 158" stroke="#2c2622" stroke-width="7" fill="none"/>
    <path d="M126 60 Q120 108 126 156" stroke="#8c8278" stroke-width="1.4" fill="none" opacity=".7"/>
    <ellipse cx="100" cy="108" rx="16" ry="48" fill="url(#${k}e)" stroke="#2c2622" stroke-width="5"/>
    <g stroke="#3a2412" stroke-width=".8" fill="none" opacity=".6"><path d="M90 80 V136 M100 62 V154 M110 80 V136"/></g>
    <path d="M94 116 H80 V122 H94Z" fill="#7a5228"/><path d="M80 112 V126" stroke="#5a3a1c" stroke-width="4" stroke-linecap="round"/><path d="M86 112 V108" stroke="#5a3a1c" stroke-width="3"/>
    ${bone('a-drip', 79, 128, '<path d="M79 124 C82 129 82 132 79 132 C76 132 76 129 79 124Z" fill="#9a1e2c"/>')}${bone('a-drip d2', 79, 128, '<path d="M79 124 C82 129 82 132 79 132 C76 132 76 129 79 124Z" fill="#9a1e2c"/>')}
    <defs>${rad(`${k}p`, 0.5, 0.4, 0.6, [[0, '#b0303a'], [1, '#4a0e18']])}</defs>
    <ellipse cx="80" cy="172" rx="34" ry="6" fill="url(#${k}p)"/><ellipse cx="72" cy="170.6" rx="10" ry="1.6" fill="#ff9a9a" opacity=".45"/>
    <path d="M110 64 Q160 54 220 58" stroke="#ffd9a0" stroke-width="2.4" fill="none" opacity=".35" stroke-linecap="round"/>
    ${fly(150, 90, 1.5, 0)}${fly(196, 72, 1.3, 1)}${fly(120, 60, 1.2, 2)}${fly(230, 110, 1.4, 3)}${fly(96, 150, 1.2, 4)}${fly(176, 124, 1.1, 5)}
    ${vignette(k)}
    ${pipAt(300, 172, 0.95, 'nadelfechter')}`,
  knechtwuerfel: (k) => `<rect width="360" height="200" fill="#1a0f08"/>
    ${plankWall(k, 0, 160, { top: '#140a06', bottom: '#3e2414', seed: 8, step: 30 })}
    ${floorBoards(k, 158, { near: '#5a3820', far: '#2a180c' })}
    ${lightPool(k, 190, 160, 150, '#ffc46a', 0.4)}
    <path d="M0 0 H360 V40 H0Z" fill="#3a2212"/><path d="M0 40 H360 V48 H0Z" fill="#5a3a1c"/><path d="M0 48 H360" stroke="#000" stroke-width="6" opacity=".35"/>
    <path d="M40 48 h18 v152 h-18Z M304 48 h18 v152 h-18Z" fill="#3a2212"/>
    ${boot(100, 174, 1.05, 'a-stomp s3', '#3a2414', '#5a4a3a')}${boot(262, 176, 1.1, 'a-stomp s2', '#4a2e1c', '#3e4a5e')}
    ${bone('a-tumble', 176, 164, '<g transform="translate(176 164)"><rect x="-11" y="-11" width="22" height="22" rx="5" fill="#f3e3c0"/><path d="M-11 -6 V6 Q-11 11 -6 11 H6" stroke="#b8946a" stroke-width="2" fill="none"/><g fill="#2a170b"><circle cx="-5" cy="-5" r="2.4"/><circle cx="5" cy="5" r="2.4"/><circle r="2.4"/></g></g>')}
    ${motes(8, 120, 60, 140, 100, 4)}
    ${vignette(k)}
    ${pipAt(322, 172, 0.85, 'nadelfechter')}`,
  kerzenwachs: (k) => `<rect width="360" height="200" fill="#1a0f08"/>
    ${plankWall(k, 0, 200, { top: '#140a06', bottom: '#3e2414', seed: 12, step: 36 })}
    ${lightPool(k, 170, 70, 230, '#ffc46a', 0.65)}
    <path d="M20 132 H340 V146 H20Z" fill="#7a5228"/><path d="M20 132 H340" stroke="#e0b47a" stroke-width="1.4" opacity=".8"/><path d="M20 146 H340" stroke="#000" stroke-width="8" opacity=".3"/>
    <path d="M40 146 l0 26 l16 -26Z M320 146 l0 26 l-16 -26Z" fill="#5a3a1c"/>
    ${jar(64, 132, 20, 30, '#7a2a3a')}${jar(88, 132, 14, 20, '#d9a441')}
    <g transform="translate(170 132)">
      <ellipse cx="0" cy="0" rx="34" ry="5" fill="#efe0c0"/><path d="M-30 0 C-36 4 -24 6 -18 2 M10 1 C16 6 30 6 28 1" fill="#efe0c0"/>
      <defs>${lin(`${k}c`, 0, 0, 1, 0, [[0, '#fff4dc'], [0.55, '#f0dcb2'], [1, '#b8946a']])}</defs>
      <path d="M-20 0 V-40 C-20 -46 20 -46 20 -40 V0Z" fill="url(#${k}c)"/>
      <path d="M-20 -40 C-24 -30 -18 -26 -21 -14 C-19 -10 -16 -14 -17 -24 C-16 -30 -12 -34 -12 -42" fill="#fff8e6"/>
      <path d="M8 -44 C10 -36 14 -36 13 -26 C15 -22 18 -26 17 -34 C17 -40 20 -40 20 -40" fill="#fff8e6"/>
      ${bone('a-wax', -18, -14, '<path d="M-18 -16 C-15 -12 -15 -9 -18 -9 C-21 -9 -21 -12 -18 -16Z" fill="#fff8e6"/>')}
      <path d="M-14 -36 V-6" stroke="#fff" stroke-width="2.4" opacity=".5" stroke-linecap="round"/>
      <path d="M0 -44 V-52" stroke="#2a170b" stroke-width="1.6"/>
    </g>
    ${bone('a-flame', 170, 82, '<path d="M170 50 C178 66 178 76 170 82 C162 76 162 66 170 50Z" fill="#ffcf4a"/><path d="M170 60 C174 70 174 76 170 80 C166 76 166 70 170 60Z" fill="#fffbe0"/><ellipse cx="170" cy="78" rx="2" ry="3" fill="#8ab4ff" opacity=".55"/>')}
    ${steam(170, 40, 2, '#a89a8a', 0.2, 4)}
    ${motes(12, 100, 20, 160, 100, 21)}
    ${vignette(k, 0.8)}
    ${pipAt(268, 132, 0.9, 'nadelfechter')}`,
  mauseloch: (k) => `<rect width="360" height="200" fill="#1e120a"/>
    ${bricks(k, 0, 0, 360, 168, { seed: 7, h: 14, w: 30 })}
    ${floorBoards(k, 166, { near: '#5a3820', far: '#2a180c' })}
    <defs>${rad(`${k}h`, 0.5, 0.8, 0.8, [[0, '#ffb05a'], [0.5, '#8a4a1e'], [1, '#2a1408']])}</defs>
    <path d="M150 168 V118 Q150 84 190 84 Q230 84 230 118 V168Z" fill="url(#${k}h)"/>
    <path d="M150 168 V118 Q150 84 190 84 Q230 84 230 118 V168" stroke="#2a1a10" stroke-width="4" fill="none"/>
    <path d="M168 120 h44 M172 140 h36" stroke="#5a3018" stroke-width="2"/>
    <g fill="#d9a441"><circle cx="178" cy="116" r="2.4"/><rect x="190" y="112" width="5" height="8" rx="1.4" fill="#c0392b"/><circle cx="204" cy="116" r="2.6" fill="#8fbf5a"/></g>
    ${lightPool(k, 190, 150, 130, '#ffb05a', 0.45)}
    ${candle(214, 166, 0.45, { stub: true, halo: 20 })}
    <g transform="translate(248 168)"><circle r="6" fill="#ffd27a"/><circle r="4" fill="none" stroke="#c8a040" stroke-width="1"/><circle cx="-2" cy="-2" r="1.4" fill="#fff8d8"/></g>
    <g transform="translate(264 172)"><circle r="5" fill="#b0623a"/><g fill="#5e2c14"><circle cx="-1.4" cy="-1.4" r=".9"/><circle cx="1.4" cy="-1.4" r=".9"/><circle cx="-1.4" cy="1.4" r=".9"/><circle cx="1.4" cy="1.4" r=".9"/></g></g>
    <path d="M274 172 l8 -3 l3 4 l-8 2Z" fill="#c9cfd4"/>
    ${twinkle(248, 162, 4.4)}${twinkle(283, 170, 3, 'a-twinkle t2')}
    ${pipAt(206, 168, 1.05, 'hilde', { glasses: true, fur: ['#e0c8a6', '#9a7e62', '#4e3a2a'] })}
    ${vignette(k)}
    ${pipAt(70, 174, 0.95, 'nadelfechter', { flip: true })}`,
};

export function eventScene(id) {
  const k = uid('ev');
  return svg(EVENTS[id] ? EVENTS[id](k) : '<rect width="360" height="200" fill="#4a2c16"/>');
}

// ---------- Pip in jeder Rolle ----------

const PROPS = {
  nadelfechter: () => `${bone('a-sway s5', 300, 0, '<path d="M300 0 V70" stroke="#c0392b" stroke-width="1.4"/><circle cx="300" cy="72" r="3" fill="#c0392b"/>')}
    <g transform="translate(60 150)"><ellipse cx="0" cy="0" rx="34" ry="22" fill="#a8323a"/><path d="M-30 -6 Q0 -24 30 -6" stroke="#e06a6a" stroke-width="2" fill="none" opacity=".6"/><path d="M-34 0 Q0 30 34 0" stroke="#5a1418" stroke-width="2" fill="none" opacity=".6"/>
      ${[[-14, -10, -24, -40], [0, -16, 4, -48], [14, -8, 30, -36]].map(([x, y, a, b]) => `<path d="M${x} ${y} L${a} ${b}" stroke="#c9cfd4" stroke-width="1.6"/><circle cx="${a}" cy="${b}" r="3" fill="#ffd27a"/>`).join('')}</g>
    <g transform="translate(306 160)"><rect x="-20" y="-24" width="40" height="30" rx="3" fill="#c49a5a"/><rect x="-16" y="-20" width="32" height="22" fill="#3f6a7c"/><path d="M-16 -16 H16 M-16 -12 H16 M-16 -8 H16 M-16 -4 H16" stroke="#2b4a58" stroke-width="1"/><rect x="-22" y="-28" width="44" height="5" rx="2" fill="#a8743f"/><rect x="-22" y="5" width="44" height="5" rx="2" fill="#a8743f"/></g>`,
  knopftraeger: () => `${[[50, 170, 12, '#b0623a'], [86, 182, 8, '#3f6a7c'], [300, 176, 10, '#d9a441'], [326, 158, 7, '#8a3a5a']].map(([x, y, r, c]) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="${c}"/><circle r="${f1(r * 0.7)}" fill="none" stroke="#000" stroke-width="1" opacity=".3"/><g fill="#000" opacity=".45"><circle cx="${f1(-r * 0.25)}" cy="${f1(-r * 0.25)}" r="${f1(r * 0.12)}"/><circle cx="${f1(r * 0.25)}" cy="${f1(-r * 0.25)}" r="${f1(r * 0.12)}"/><circle cx="${f1(-r * 0.25)}" cy="${f1(r * 0.25)}" r="${f1(r * 0.12)}"/><circle cx="${f1(r * 0.25)}" cy="${f1(r * 0.25)}" r="${f1(r * 0.12)}"/></g><path d="M${f1(-r * 0.8)} ${f1(-r * 0.3)} A${r} ${r} 0 0 1 ${f1(-r * 0.2)} ${f1(-r * 0.85)}" stroke="#fff" stroke-width="1.2" fill="none" opacity=".6"/></g>`).join('')}
    <g transform="translate(70 120)"><path d="M-14 20 L-11 -10 Q0 -18 11 -10 L14 20Z" fill="#c9cfd4"/><path d="M-14 20 Q0 26 14 20" stroke="#8a9198" stroke-width="2" fill="none"/>${[-6, 0, 6].map((y) => `<path d="M-12 ${y} Q0 ${y + 3} 12 ${y}" stroke="#8a9198" stroke-width=".8" fill="none" stroke-dasharray="1 1.6"/>`).join('')}<path d="M-8 -6 V16" stroke="#fff" stroke-width="2" opacity=".5"/></g>`,
  huscher: (k) => `<defs>${lin(`${k}hm`, 0, 0, 0, 1, [[0, '#9ab8e0', 0.25], [1, '#9ab8e0', 0]])}</defs>
    <path d="M250 0 H300 L250 200 H130Z" fill="url(#${k}hm)"/>
    ${bone('a-sway s3', 330, 0, '<path d="M330 0 V60" stroke="#e8e2d6" stroke-width=".7" opacity=".5"/><circle cx="330" cy="62" r="4" fill="#2a1a20"/>')}
    <g stroke="#c9d6e8" stroke-width="2" stroke-linecap="round" opacity=".3"><path d="M268 120 h30 M276 132 h36 M264 144 h24"/></g>`,
  kraeuterkundler: () => `${hanging(40, 0, 'herbs', 'a-sway s2')}${hanging(70, 0, 'herbs', 'a-sway s4')}${hanging(320, 0, 'garlic', 'a-sway s3')}
    <g transform="translate(300 170)"><path d="M-22 -14 H22 C22 4 12 12 0 12 C-12 12 -22 4 -22 -14Z" fill="#8a8f94"/><ellipse cx="0" cy="-14" rx="22" ry="5" fill="#5a6068"/><ellipse cx="0" cy="-14" rx="18" ry="3.4" fill="#5d8f4a"/><path d="M6 -12 L26 -40" stroke="#c4a070" stroke-width="5" stroke-linecap="round"/><path d="M-16 -8 Q-14 4 -4 8" stroke="#fff" stroke-width="1.6" fill="none" opacity=".4"/></g>
    <g fill="#7fb069">${[[50, 180], [70, 186], [90, 178]].map(([x, y]) => `<path d="M${x} ${y} c-6 -6 -2 -12 6 -10 c-2 6 -2 8 -6 10Z"/>`).join('')}</g>`,
};

export function portrait(role) {
  const k = uid('pr');
  const night = role === 'huscher';
  return svg(`<rect width="360" height="200" fill="${night ? '#120e12' : '#1e120a'}"/>
    ${plankWall(k, 0, 160, night ? { top: '#0e0a0c', bottom: '#2a2028', seed: 19, step: 40 } : { top: '#1e120a', bottom: '#4e301a', seed: 19, step: 40 })}
    ${floorBoards(k, 158, night ? { near: '#2e2228', far: '#140e12' } : { near: '#5e3c22', far: '#2e1a0c' })}
    ${lightPool(k, 180, 110, 200, night ? '#9ab8e0' : '#ffc46a', night ? 0.25 : 0.5)}
    ${(PROPS[role] || (() => ''))(k)}
    ${vignette(k)}
    ${pipAt(176, 186, 2, role)}`, 'scene portrait');
}
