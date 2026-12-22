// Liste aller Dateien, die der Service Worker für den Offline-Betrieb vorab speichert.
// Aufruf `npm run assets` schreibt die Liste in public/sw.js (zwischen den Markierungen).
// Ein Test prüft, dass die Liste in sw.js zum Stand auf der Platte passt.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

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
  return JSON.parse(block.replace(/^\s*const ASSETS = /, '').replace(/;\s*$/, ''));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const text = await readFile(SW_FILE, 'utf8');
  const list = await listAssets();
  const block = `${START}\nconst ASSETS = ${JSON.stringify(list, null, 2)};\n${END}`;
  await writeFile(SW_FILE, text.slice(0, text.indexOf(START)) + block + text.slice(text.indexOf(END) + END.length));
  console.log(`${list.length} Dateien in public/sw.js`);
}
