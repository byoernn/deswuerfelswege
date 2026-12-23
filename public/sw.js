// Service Worker: Das Spiel läuft nach dem ersten Start ohne Netz.
// Beim Installieren speichert er alle Dateien der App. Danach liefert er sie aus dem Speicher.
// Eine neue Version (VERSION) legt einen neuen Speicher an und löscht den alten.
const VERSION = '0.7.13';
const CACHE = `dww-${VERSION}`;
// <assets>
const ASSETS = [
  "./",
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
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./icon.svg",
  "./manifest.webmanifest",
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
  "./src/ui/progress.js",
  "./src/ui/savegame.js",
  "./src/ui/scenes.js",
  "./src/ui/sound.js",
  "./src/ui/store.js",
  "./styles.css",
  "./vendor/truegames-core/client/ai-worker.js",
  "./vendor/truegames-core/client/ai.js",
  "./vendor/truegames-core/client/auth.js",
  "./vendor/truegames-core/client/diag.js",
  "./vendor/truegames-core/client/emitter.js",
  "./vendor/truegames-core/client/files.js",
  "./vendor/truegames-core/client/index.js",
  "./vendor/truegames-core/client/local-room.js",
  "./vendor/truegames-core/client/remote-room.js",
  "./vendor/truegames-core/shared/crypto.js",
  "./vendor/truegames-core/shared/diag.js",
  "./vendor/truegames-core/shared/engine.js",
  "./vendor/truegames-core/shared/names.js",
  "./vendor/truegames-core/shared/protocol.js",
  "./vendor/truegames-core/shared/rng.js"
];
// </assets>

self.addEventListener('install', (ev) => {
  ev.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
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
