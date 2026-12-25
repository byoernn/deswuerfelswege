# Des Würfels Wege: Kleiner Wurf

Eine App für Würfel-Abenteuer, später mit mehreren Geschichten. Die erste Geschichte „Kleiner Wurf“ ist ein rundenbasiertes Würfel-Abenteuer für eine Hand im Hochformat. Die junge Ratte Pip wohnt im Lager einer Schenke und geht auf Streifzüge durch eine mittelalterliche Stadt. Pro Zug fünf Würfel, jeden mit dem Daumen auf Angriff, Deckung, Bewegung oder Kniff ziehen, einmal neu würfeln. Gegner zeigen vorher, was sie vorhaben. Ein Streifzug dauert 10 bis 15 Minuten. Voll offline, ohne Server, ohne Werbung, ohne Käufe, ohne Tracking.

Spielen: https://deswuerfelswege.byoernn.workers.dev/

Status: M6 (katalogreif, offline): 3 Kapitel (Schenke, Krämerladen, Kanalisation) mit Stadtkarte, 4 Rollen, 12 Seitenarten, 30 Fundstücken, 13 Ereignissen, Schwierigkeit 0 bis 10, Logbuch und Andenken. Dazu (M5) täglicher Streifzug, Ton, Anleitung mit Hinweisen und Info-Seite. Nächster Schritt: Test mit 3 bis 5 Personen, dann M6. Die Markenrecherche für den Namen steht noch aus.

## Starten

```sh
npm install        # holt truegames-core v0.1.0 von GitHub
npm start          # http://localhost:8080/ (Handy-Ansicht im Browser: 360 × 640)
npm test           # Regeln, Inhalte, Plugin (Testkit des Kerns), Texte, grobes Balancing
npm run e2e        # Playwright auf 360 × 640 mit Touch
npm run sim        # Bot spielt 2.000 Streifzüge je Rolle: node tools/sim.mjs 2000 planer|einsteiger schenke alle 0
```

- Kern für Speichern und Fortsetzen: [truegames-core](https://github.com/byoernn/truegames-core)
- Doku: [docs/README.md](docs/README.md)

## Lizenz

© 2026 byoernn. Der Code und die eigenen Inhalte stehen unter der [GNU General Public License 3.0](LICENSE). Ausgenommen sind die Schriften in `public/fonts/`: Atkinson Hyperlegible und Fredoka, SIL Open Font License 1.1.
