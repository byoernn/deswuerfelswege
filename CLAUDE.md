# Hinweise für Claude

- Spiel: `docs/spiel.md`. Architektur: `docs/architektur.md`. Offene Punkte: `docs/README.md`.
- Das Spiel nutzt aus `byoernn/truegames-core` (v0.14.0) nur die Client-Bibliothek (`LocalRoom`, `createDiag`, `createNavigation`, `saveFile`, `openFile`) und das Testkit. Kein Spiel-Server, keine Anmeldung, keine Rangliste. Der Worker hat nur die Route `/api/v1/diag` (`handleDiag` aus dem Kern).
- Diagnose: nie Spielstände, Eingaben oder Namen an `diag.log()` geben.
- Keine freispielbaren Inhalte: alle Rollen, Seiten, Fundstücke und Kapitel sind von Anfang an da.
- Committen, pushen und Cloudflare ändern nur auf ausdrückliche Anweisung des Inhabers. Geheimnisse nie ins Repo.
- Online unter https://deswuerfelswege.byoernn.workers.dev/. Jeder Push auf `main` geht über Workers Builds live. Deploy und Katalog-Eintrag nur auf Anweisung (`docs/betrieb.md`).
- Nach Änderungen an Dateien der App `npm run assets` ausführen (Liste im Service Worker und `modulepreload` in `index.html`).
- Mechaniken dürfen bekannt sein. Name, Figuren, Aussehen und Inhalte müssen eigen sein. Kein Nachbau eines bestehenden Spiels, auch nicht von „Ratten!“.
- Werte für Gegner, Seiten und Rollen stehen nur in JSON-Dateien, nie im Code (`src/content/<geschichte>/*.json`). Im Code steht kein sichtbarer Text: alles über `src/i18n/*.json`.
- Tests: `npm test` und `npm run e2e` müssen vor jedem Commit grün sein. Nach Änderungen an Gegnern oder Rollen `npm run sim` laufen lassen.
- Neue Version: `version.txt`, `package.json`, `src/plugin/index.js`, `public/sw.js` und `CHANGELOG.md` anheben, `npm run release:check`. Die Action legt den Tag an. Keine Tags von Hand.
- Nach Änderungen an Oberfläche oder Texten: `npm run fuzz` (einige Minuten, `-- --quick` für eine Kurzfassung).
