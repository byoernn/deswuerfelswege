// Liste aller Dateien, die der Service Worker für den Offline-Betrieb vorab speichert.
// Aufruf `npm run assets` schreibt die Liste in public/sw.js (zwischen den Markierungen)
// und die JS-Module der Startseite als <link rel="modulepreload"> in public/index.html.
// Tests prüfen, dass beide Listen zum Stand auf der Platte passen.
import { readFileSync } from 'node:fs';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative, sep, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stamp } from './sw-hashes.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const SKIP = new Set(['sw.js']);

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}

const url = (base, file, prefix) => prefix + relative(base, file).split(sep).join('/');

/** URLs relativ zur Wurzel der App, sortiert. Die Seite selbst ist „./“. */
export async function listAssets() {
  const pub = join(root, 'public');
  const core = join(root, 'node_modules/truegames-core/src');
  const files = [
    ...(await walk(pub)).filter((f) => !SKIP.has(relative(pub, f)) && !f.endsWith('index.html')).map((f) => url(pub, f, './')),
    ...(await walk(join(root, 'src'))).map((f) => url(root, f, './')),
    ...(await walk(core)).filter((f) => !f.includes(`${sep}server${sep}`)).map((f) => url(core, f, './vendor/truegames-core/')),
  ];
  return ['./', ...files.sort()];
}

export const SW_FILE = join(root, 'public/sw.js');
const START = '// <assets>';
const END = '// </assets>';

/** Liste aus sw.js lesen. */
export async function assetsInSw() {
  const text = await readFile(SW_FILE, 'utf8');
  const block = text.slice(text.indexOf(START) + START.length, text.indexOf(END));
  return JSON.parse(block.replace(/^\s*const FILES = /, '').replace(/;\s*$/, ''));
}

// URL in der App → Datei auf der Platte (wie tools/serve.mjs).
function fileOf(u) {
  if (u === 'index.html') return INDEX_FILE;
  if (u.startsWith('./vendor/truegames-core/')) return join(root, 'node_modules/truegames-core/src', u.slice('./vendor/truegames-core/'.length));
  if (u.startsWith('./src/')) return join(root, u.slice(2));
  return join(root, 'public', u.slice(2));
}
const urlOf = (file) => {
  const core = join(root, 'node_modules/truegames-core/src');
  if (file.startsWith(core + sep)) return url(core, file, './vendor/truegames-core/');
  return url(root, file, './');
};

/** sw.js mit Fingerabdrücken aller Dateien, für Build und Entwicklungs-Server (truegames-core/docs/versionen.md). */
export const stampedSw = async () => stamp(await readFile(SW_FILE, 'utf8'), (u) => readFileSync(fileOf(u)));

/** Alle JS-Module, die die Startseite statisch lädt (ohne app.js selbst), sortiert. */
export async function moduleGraph(entry = './src/ui/app.js') {
  const seen = new Set();
  const todo = [entry];
  while (todo.length) {
    const u = todo.pop();
    if (seen.has(u)) continue;
    seen.add(u);
    const file = fileOf(u);
    const text = await readFile(file, 'utf8');
    for (const m of text.matchAll(/^\s*(?:import|export)\s[^'"]*?from\s*['"](\.{1,2}\/[^'"]+\.js)['"]|^\s*import\s*['"](\.{1,2}\/[^'"]+\.js)['"]/gm)) {
      const dep = resolve(dirname(file), m[1] || m[2]);
      // Pfade in den Kern: die App lädt sie unter /vendor/truegames-core/
      const real = dep.replace(join(root, 'vendor/truegames-core'), join(root, 'node_modules/truegames-core/src'));
      todo.push(urlOf(real));
    }
  }
  seen.delete(entry);
  return [...seen].sort();
}

export const INDEX_FILE = join(root, 'public/index.html');
const PSTART = '<!-- <preload> -->';
const PEND = '<!-- </preload> -->';

/** Liste der modulepreload-Links aus index.html lesen. */
export async function preloadsInIndex() {
  const text = await readFile(INDEX_FILE, 'utf8');
  const block = text.slice(text.indexOf(PSTART) + PSTART.length, text.indexOf(PEND));
  return [...block.matchAll(/href="([^"]+)"/g)].map((m) => `./${m[1]}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const text = await readFile(SW_FILE, 'utf8');
  const list = await listAssets();
  const block = `${START}\nconst FILES = ${JSON.stringify(list, null, 2)};\n${END}`;
  await writeFile(SW_FILE, text.slice(0, text.indexOf(START)) + block + text.slice(text.indexOf(END) + END.length));
  console.log(`${list.length} Dateien in public/sw.js`);
  const mods = await moduleGraph();
  const html = await readFile(INDEX_FILE, 'utf8');
  const links = mods.map((m) => `<link rel="modulepreload" href="${m.slice(2)}">`).join('\n');
  await writeFile(INDEX_FILE, html.slice(0, html.indexOf(PSTART)) + `${PSTART}\n${links}\n${PEND}` + html.slice(html.indexOf(PEND) + PEND.length));
  console.log(`${mods.length} Module in public/index.html`);
}
