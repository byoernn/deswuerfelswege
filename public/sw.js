// Service Worker: Das Spiel läuft nach dem ersten Start ohne Netz.
// Beim Installieren speichert er alle Dateien der App. Danach liefert er sie aus dem Speicher.
// Eine neue Version (VERSION) legt einen neuen Speicher an und löscht den alten.
const VERSION = '0.16.0';
const CACHE = `dww-${VERSION}`;
// <assets>
const FILES = [
  "./",
  "./abfluss.webp",
  "./fonts/OFL-AtkinsonHyperlegible.txt",
  "./fonts/OFL-Fredoka.txt",
  "./fonts/atkinson-hyperlegible-latin-400-italic.woff2",
  "./fonts/atkinson-hyperlegible-latin-400-normal.woff2",
  "./fonts/atkinson-hyperlegible-latin-700-normal.woff2",
  "./fonts/atkinson-hyperlegible-latin-ext-400-italic.woff2",
  "./fonts/atkinson-hyperlegible-latin-ext-400-normal.woff2",
  "./fonts/atkinson-hyperlegible-latin-ext-700-normal.woff2",
  "./fonts/fredoka-latin-600-normal.woff2",
  "./fonts/fredoka-latin-ext-600-normal.woff2",
  "./hinterhof.webp",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./icon.svg",
  "./kueche.webp",
  "./ladentisch.webp",
  "./lager.webp",
  "./manifest.webmanifest",
  "./pip.webp",
  "./regale.webp",
  "./rollen.webp",
  "./schankraum.webp",
  "./src/bot/common.js",
  "./src/bot/einsteiger.js",
  "./src/bot/planer.js",
  "./src/content/index.js",
  "./src/content/kleiner-wurf/achievements.json",
  "./src/content/kleiner-wurf/chapters.json",
  "./src/content/kleiner-wurf/dailies.json",
  "./src/content/kleiner-wurf/difficulty.json",
  "./src/content/kleiner-wurf/enemies.json",
  "./src/content/kleiner-wurf/events.json",
  "./src/content/kleiner-wurf/faces.json",
  "./src/content/kleiner-wurf/index.js",
  "./src/content/kleiner-wurf/relics.json",
  "./src/content/kleiner-wurf/roles.json",
  "./src/content/kleiner-wurf/story.json",
  "./src/i18n/de.json",
  "./src/i18n/en.json",
  "./src/i18n/i18n.js",
  "./src/plugin/index.js",
  "./src/rules/daily.js",
  "./src/rules/fight.js",
  "./src/rules/map.js",
  "./src/rules/mods.js",
  "./src/rules/random.js",
  "./src/rules/rules.js",
  "./src/ui/app.js",
  "./src/ui/art.js",
  "./src/ui/dom.js",
  "./src/ui/fightfx.js",
  "./src/ui/progress.js",
  "./src/ui/savegame.js",
  "./src/ui/scenes.js",
  "./src/ui/sound.js",
  "./src/ui/store.js",
  "./src/ui/timeline.js",
  "./styles.css",
  "./tiere.webp",
  "./tunnel.webp",
  "./vendor/truegames-core/client/ai-worker.js",
  "./vendor/truegames-core/client/ai.js",
  "./vendor/truegames-core/client/auth.js",
  "./vendor/truegames-core/client/diag.js",
  "./vendor/truegames-core/client/emitter.js",
  "./vendor/truegames-core/client/files.js",
  "./vendor/truegames-core/client/index.js",
  "./vendor/truegames-core/client/local-room.js",
  "./vendor/truegames-core/client/navigation.js",
  "./vendor/truegames-core/client/remote-room.js",
  "./vendor/truegames-core/client/store.js",
  "./vendor/truegames-core/shared/crypto.js",
  "./vendor/truegames-core/shared/diag.js",
  "./vendor/truegames-core/shared/engine.js",
  "./vendor/truegames-core/shared/names.js",
  "./vendor/truegames-core/shared/protocol.js",
  "./vendor/truegames-core/shared/rng.js",
  "./wasser.webp",
  "./zisterne.webp"
];
// </assets>
// Fingerabdrücke der Dateien, tools/build.mjs und tools/serve.mjs füllen sie
const HASHES = {};

// Kurz nach einem Deploy liefert Cloudflare einzelne Dateien noch in der alten Fassung. Darum zählt nur eine Datei mit
// passendem Fingerabdruck. Passt sie nach drei Versuchen nicht, scheitert die Installation, und die bisherige Version bleibt.
// Der Browser versucht es beim nächsten Prüfen auf Updates neu.
async function load(file, tries = 3) {
  // cache: 'reload' umgeht den Browser-Cache
  const res = await fetch(new Request(file, { cache: 'reload' }));
  if (res.ok) {
    const sum = await crypto.subtle.digest('SHA-256', await res.clone().arrayBuffer());
    const hex = [...new Uint8Array(sum)].map((b) => b.toString(16).padStart(2, '0')).join('');
    if (HASHES[file] && hex.startsWith(HASHES[file])) return res;
  }
  if (tries <= 1) throw new Error('Falsche Fassung: ' + file);
  await new Promise((r) => setTimeout(r, 1500));
  return load(file, tries - 1);
}

// Erst alle Dateien prüfen, dann speichern
self.addEventListener('install', (ev) => {
  ev.waitUntil(Promise.all(FILES.map(async (f) => [f, await load(f)]))
    .then((list) => caches.open(CACHE).then((c) => Promise.all(list.map(([f, res]) => c.put(f, res)))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (ev) => {
  ev.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('dww-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (ev) => {
  const req = ev.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // Seitenaufrufe (auch mit #/route) liefern immer die gespeicherte Startseite.
  const key = req.mode === 'navigate' ? './' : req;
  ev.respondWith(caches.open(CACHE).then(async (c) => (await c.match(key, { ignoreSearch: true })) || fetch(req)));
});
