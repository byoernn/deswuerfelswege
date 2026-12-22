// Prüft das Versions-Schema (truegames-core/docs/versionen.md). Ohne Abhängigkeiten.
// version.txt = X.Y.Z; package.json, Plugin und Service Worker tragen dieselbe Version; CHANGELOG.md hat "## X.Y.Z".
import { readFileSync } from 'node:fs';

const fail = (m) => { console.error(`check-version: ${m}`); process.exit(1); };
const v = readFileSync('version.txt', 'utf8').trim();
if (!/^\d+\.\d+\.\d+$/.test(v)) fail(`version.txt muss die Form 1.2.3 haben, ist: ${v}`);
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
if (pkg.version !== v) fail(`package.json hat ${pkg.version}, version.txt hat ${v}`);
if (!new RegExp(`^## ${v.replace(/\./g, '\\.')}( |$)`, 'm').test(readFileSync('CHANGELOG.md', 'utf8'))) fail(`CHANGELOG.md hat keinen Abschnitt "## ${v}"`);
if (!readFileSync('public/sw.js', 'utf8').includes(`VERSION = '${v}'`)) fail(`public/sw.js: VERSION ist nicht '${v}'`);
if (!readFileSync('src/plugin/index.js', 'utf8').includes(`'${v}'`)) fail(`src/plugin/index.js: Version ist nicht '${v}'`);
console.log(`check-version: ${v} ok`);
