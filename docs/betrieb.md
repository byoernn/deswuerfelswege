# Betrieb „Des Würfels Wege“

Stand: 22.12.2026 · Gliederung: kurz, ergänzt `architektur.md` Kapitel 7 · Schreibregeln: [schreibregeln.md](schreibregeln.md)

## Hosting

| Punkt | Wert |
| --- | --- |
| Adresse | https://deswuerfelswege.byoernn.workers.dev/ |
| Dienst | Cloudflare Workers, Free-Plan, Worker `deswuerfelswege` |
| Inhalt | Statische Dateien, eingebettet in den Worker, und die Route `POST /api/v1/diag`. Kein Speicher, keine Datenbank, keine Protokolle eigener Art. |
| Erster Deploy | 22.12.2026, Version 0.6.0, auf Anweisung des Inhabers |

## Aufbau

- `npm run build` baut `dist/` (Ordnung wie der Entwicklungs-Server: `public/` als Wurzel, `src/`, `vendor/truegames-core/`).
- Daraus entsteht `dist-worker/worker.js`. Jede Datei ist ein Daten-Modul. Der Worker liefert sie mit Typ, ETag (Fingerabdruck der Datei), CSP und Sicherheits-Kopfzeilen aus.
- Alle Dateien haben `Cache-Control: no-cache` (`tools/worker-files.js`): Der Browser fragt bei jedem Laden nach und bekommt für unveränderte Dateien nur 304. Grund: Am 28.12.2026 kamen direkt nach einem Deploy alte und neue Dateien gemischt an. Mit einer Haltezeit bliebe die Mischung bis zu einer Stunde im Browser. Den Offline-Betrieb übernimmt der Service Worker mit einem Speicher pro Version.
- Der Service Worker übernimmt eine Version nur, wenn jede Datei zu ihrem Fingerabdruck passt (gekürzte SHA-256-Prüfsumme, `HASHES` in `dist/sw.js`, geschrieben von `tools/build.mjs`). Sonst bleibt die bisherige Version. Er lädt am Browser-Cache vorbei, sonst kämen wegen `max-age=3600` alte Dateien in den neuen Speicher. Regel: `truegames-core/docs/versionen.md`.
- Grund für Daten-Module statt Cloudflare-„Assets“: Der Upload von Assets braucht ein eigenes Upload-Token. Der Proxy der Cloud-Umgebung ersetzt dieses Token durch den API-Schlüssel, dann kommt 401.
- `dist/` und `dist-worker/` liegen nicht im Repo.

## Diagnose

- Route `POST /api/v1/diag` im Worker über `handleDiag()` aus `truegames-core` (ab 0.6.1): nur `application/json` bis 64 KB, `service.name` immer `deswuerfelswege`.
- Weitergabe per Service Binding `DIAG` an den Worker `truegames-diag` (Entrypoint `DiagService`). Ohne Binding antwortet die Route mit `404 diag_disabled`, und das Spiel bietet nur den Datei-Export an.
- `truegames-diag` nimmt nur Spiele aus seiner Liste `SERVICES` an (`truegames-core/diag/wrangler.toml`). Dort muss `deswuerfelswege` stehen.
- Geheimnis `TG_SALT`: Salz für den Hash der IP-Adresse (Ratenbegrenzung im Collector). Es liegt nur als Worker-Secret vor (`wrangler secret put TG_SALT`), nie im Repo.
- Auswerten: eine Cloud-Session mit der Lauf-ID aus dem Band, über die Workers Observability API (siehe `truegames-core/docs/diagnose.md`).

## Deploy

Nur auf ausdrückliche Anweisung des Inhabers. Jeder Push auf `main` geht live.

1. `npm test` und `npm run e2e` müssen grün sein. Nach Änderungen an Oberfläche oder Texten auch `npm run fuzz`.
2. Bei geänderten Dateien: `npm run assets` und Version erhöhen (`version.txt`, `package.json`, `src/plugin/index.js`, `public/sw.js`, Abschnitt in `CHANGELOG.md`). `npm run release:check` prüft Version, Build, Fingerabdrücke in `dist/sw.js` und alle Regel-Tests (`npm test`). Dieselbe Prüfung läuft in der Release-Action. Schlägt sie fehl, gibt es weder Tag noch Release. Die Touch-Tests (`npm run e2e`) brauchen einen Browser und laufen nur vor dem Commit.
3. Push auf `main`. Cloudflare baut und veröffentlicht dann selbst (Workers Builds seit 26.12.2026, Build `npm run build`, Deploy `npx wrangler deploy`). `npm run build` führt zuerst alle Regel-Tests aus. Schlägt einer fehl, bricht der Build ab und die alte Version bleibt online.
4. Von Hand nur im Notfall: `npm run deploy` mit `CLOUDFLARE_API_TOKEN` und `CLOUDFLARE_ACCOUNT_ID`.
5. Prüfen: Startseite, `sw.js`, eine Schrift, `manifest.webmanifest` liefern 200; eine unbekannte Adresse liefert 404. Danach `node tools/sw-hashes.mjs --live https://deswuerfelswege.byoernn.workers.dev/ dist/sw.js`.

## Versionen

- Schema nach `truegames-core/docs/versionen.md`. Die Version steht in `version.txt`.
- Nach dem Push auf `main` legt die Action `.github/workflows/release.yml` den Tag `vX.Y.Z` und das GitHub-Release an. Niemand legt Tags von Hand an.
- Die Versionen 0.6.0 bis 0.7.0 haben keinen Tag. Der erste Tag ist `v0.7.1`.

## Grenzen (Free-Plan)

- 100.000 Anfragen pro Tag. Nach dem ersten Start lädt der Service Worker alles aus dem Speicher; ein Spieler braucht danach nur wenige Anfragen pro Tag.
- Worker-Größe höchstens 3 MB (gzip). Stand 0.6.0: 572 KB.
