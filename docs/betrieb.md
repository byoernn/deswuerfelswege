# Betrieb „Des Würfels Wege“

Stand: 22.12.2026 · Gliederung: kurz, ergänzt `architektur.md` Kapitel 7 · Schreibregeln: [schreibregeln.md](schreibregeln.md)

## Hosting

| Punkt | Wert |
| --- | --- |
| Adresse | https://deswuerfelswege.byoernn.workers.dev/ |
| Dienst | Cloudflare Workers, Free-Plan, Worker `deswuerfelswege` |
| Inhalt | Nur statische Dateien, eingebettet in den Worker. Kein Speicher, keine Datenbank, keine Geheimnisse, keine Protokolle eigener Art. |
| Erster Deploy | 22.12.2026, Version 0.6.0, auf Anweisung des Inhabers |

## Aufbau

- `npm run build` baut `dist/` (Ordnung wie der Entwicklungs-Server: `public/` als Wurzel, `src/`, `vendor/truegames-core/`).
- Daraus entsteht `dist-worker/worker.js`. Jede Datei ist ein Daten-Modul. Der Worker liefert sie mit Typ, ETag (Version), CSP und Sicherheits-Kopfzeilen aus.
- `index.html` und `sw.js` haben `Cache-Control: no-cache`, alle anderen Dateien `max-age=3600`. Den Offline-Betrieb übernimmt der Service Worker mit einem Speicher pro Version.
- Grund für Daten-Module statt Cloudflare-„Assets“: Der Upload von Assets braucht ein eigenes Upload-Token. Der Proxy der Cloud-Umgebung ersetzt dieses Token durch den API-Schlüssel, dann kommt 401.
- `dist/` und `dist-worker/` liegen nicht im Repo.

## Deploy

Nur auf ausdrückliche Anweisung des Inhabers.

1. `npm test` und `npm run e2e` müssen grün sein.
2. Bei geänderten Dateien: `npm run assets` und Version erhöhen (`package.json`, `src/plugin/index.js`, `public/sw.js`).
3. `CLOUDFLARE_API_TOKEN` und `CLOUDFLARE_ACCOUNT_ID` setzen. In der Cloud-Umgebung „TrueGames“ setzt der Proxy den Schlüssel für `api.cloudflare.com` ein; als Wert reicht ein Platzhalter.
4. `npm run deploy`.
5. Prüfen: Startseite, `sw.js`, eine Schrift, `manifest.webmanifest` liefern 200; eine unbekannte Adresse liefert 404.

## Grenzen (Free-Plan)

- 100.000 Anfragen pro Tag. Nach dem ersten Start lädt der Service Worker alles aus dem Speicher; ein Spieler braucht danach nur wenige Anfragen pro Tag.
- Worker-Größe höchstens 3 MB (gzip). Stand 0.6.0: 572 KB.
