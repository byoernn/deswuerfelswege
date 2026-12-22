# Hinweise für Claude

- Antworte auf Deutsch.
- Doku nach arc42 auf Deutsch, Schreibregeln in `truegames-core/docs/schreibregeln.md`. Spiel: `docs/spiel.md`. Architektur: `docs/architektur.md`. Neue Fachbegriffe zuerst ins Glossar (`docs/architektur.md`, Kapitel 12).
- Das Spiel nutzt aus `byoernn/truegames-core` nur die Client-Bibliothek (`LocalRoom`) und das Testkit. Kein Server, keine Anmeldung, keine Rangliste.
- Keine freispielbaren Inhalte: alle Rollen, Seiten, Fundstücke und Kapitel sind von Anfang an da.
- Committen, pushen und Cloudflare ändern nur auf ausdrückliche Anweisung des Inhabers. Geheimnisse nie ins Repo.
- Status: M5 täglicher Streifzug, Ton, Anleitung und Info gebaut am 22.12.2026. Nächster Schritt: Test mit Personen, dann M6 (katalogreif: PWA offline, `truegames.progress`). App „Des Würfels Wege“, erste Geschichte „Kleiner Wurf“ mit der Ratte Pip.
- Mechaniken dürfen bekannt sein. Name, Figuren, Aussehen und Inhalte müssen eigen sein. Kein Nachbau eines bestehenden Spiels, auch nicht von „Ratten!“.
- Werte für Gegner, Seiten und Rollen stehen nur in JSON-Dateien, nie im Code (`src/content/<geschichte>/*.json`). Im Code steht kein sichtbarer Text: alles über `src/i18n/*.json`.
- Tests: `npm test` und `npm run e2e` müssen vor jedem Commit grün sein. Nach Änderungen an Gegnern oder Rollen `npm run sim` laufen lassen.
