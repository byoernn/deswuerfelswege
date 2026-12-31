# Des Würfels Wege – Architektur

Stand: 22.12.2026 · Status: M6 katalogreif (offline, Fortschritt, Katalog-Unterlagen) gebaut am 22.12.2026 · Gliederung: arc42 · Schreibregeln: [schreibregeln.md](schreibregeln.md)

„Des Würfels Wege“ ist eine Einzelspieler-App ohne Server für Würfel-Abenteuer in mehreren Geschichten. Die erste Geschichte heißt „Kleiner Wurf“. Es nutzt aus dem TrueGames CoreService nur die Client-Bibliothek mit `LocalRoom`, um einen Streifzug zu speichern und fortzusetzen. Regeln, Bildschirme und Inhalte stehen in [spiel.md](spiel.md). Die [Architektur von truegames-core](https://github.com/byoernn/truegames-core/blob/main/docs/architektur.md) beschreibt den Kern.

## 1. Einführung und Ziele

Ein rundenbasiertes Würfel-Abenteuer für eine Hand im Hochformat, voll offline.

| Priorität | Ziel |
| --- | --- |
| 1 | Sicher ab 13, kein Tracking, keine Fremd-Hosts, keine Käufe |
| 2 | Läuft voll offline als PWA, ohne Server und ohne Anmeldung |
| 3 | Mit einer Hand im Hochformat spielbar, ab 360 × 640 CSS-Pixel |
| 4 | Bestimmt: Startwert und Zugliste ergeben immer denselben Streifzug. Darauf beruhen Fortsetzen und täglicher Streifzug. |
| 5 | Deutsch und Englisch ab Version 1 |

## 2. Randbedingungen

- Die Grundsätze von `truegames-core` gelten: ab 13, kein Tracking, keine Fremd-Hosts, Schriften lokal, Deutsch und Englisch.
- Das Spiel bindet eine feste Kernversion per Git-Tag ein: `"truegames-core": "github:byoernn/truegames-core#v0.14.0"`. Es nutzt `src/shared`, `src/client` (`LocalRoom`, `createDiag`, `createNavigation`, `saveFile`, `openFile`) und im Worker `handleDiag` aus `src/server/worker.js`.
- Kein Build-Schritt, ES-Module direkt im Browser, wie Käsekästchen (dort Entscheidung K6).
- Katalog: eigener Host, Kuratierung nach `truegames-catalog/CONTRIBUTING.md`.
- Unabhängig von der TrueGames-App. Das Spiel läuft im normalen Browser.

## 3. Kontextabgrenzung

| Nachbar | Schnittstelle |
| --- | --- |
| `truegames-core` | Plugin-API 1, Client-Bibliothek (`createCore`, `createRoom`, `restoreRoom`), Testkit |
| TrueGames-App | Zeigt das Spiel in der WebView, liest `truegames.progress` |
| `truegames-catalog` | Katalog-Eintrag |

Nicht Teil des Spiels: Server, Anmeldung, Rangliste, Mehrspieler, Chat.

## 4. Lösungsstrategie

| Ziel | Lösung |
| --- | --- |
| Eine Quelle für die Regeln | Ein reines Regelmodul (`src/rules`) dient Oberfläche, Bot und Simulation. |
| Offline und Fortsetzen | Ein Streifzug ist eine lokale Partie mit einem Sitz „Hier“ über `createRoom`. Der Schnappschuss (Startwert plus Zugliste) liegt nach jedem Zug im `localStorage`. |
| Gleicher Tagesstreifzug für alle | Das Plugin leitet eigene Zufallsströme aus einem Haupt-Startwert ab, getrennt nach Weg, Kampf, Zug und Wurf. So hängen Würfe nicht von der Zahl der Züge ab. |
| Inhalte ohne Code-Änderung | Kapitel, Gegner, Seiten, Fundstücke, Rollen als JSON mit Schema |
| Balancing messbar | Bot und Simulation in Node, Grenzen als Test in der CI |

## 5. Bausteinsicht

| Baustein | Ordner | Aufgabe |
| --- | --- | --- |
| Regelmodul | `src/rules/` | Stand eines Streifzugs, Züge, Kampf, Absichten, Seiten, Weg, Punkte, Zufallsströme |
| Inhalte | `src/content/<geschichte>/` | JSON-Daten und Schema, ein Ordner pro Geschichte, darin pro Kapitel |
| Plugin | `src/plugin/` | Plugin für den Kern, verpackt das Regelmodul |
| Bot | `src/bot/` | Einsteiger und Planer |
| Oberfläche | `src/ui/` | Lager, Stadtkarte, Weg, Kampf, Ziehen, SVG-Grafik |
| Texte | `src/i18n/` | `de.json`, `en.json` |
| Simulation | `tools/sim.mjs` | Balancing-Läufe und Bericht |
| Assets | `public/` | Schrift (WOFF2), Icons, Service Worker |

### Plugin

```js
export default {
  id: 'deswuerfelswege',
  version: '1.0.0',            // Regelversion, steht im Schnappschuss
  api: 1,
  mode: 'turn',
  players: { min: 1, max: 1 },

  options(raw) { return { chapter, role, difficulty, practice, daily /* 'JJJJ-MM-TT' oder null */ } },
  setup({ options, rng }) { return state },     // Haupt-Startwert: bei daily aus dem Datum, sonst aus rng
  activeSeats(state) { return state.over ? [] : [0] },
  move(state, 0, move) { return { state, events } | { error } },
  undo(state, history) { return count },        // 0 bei daily; sonst letzter Würfel im Zug
  removeSeat(state) { return { ...state, over: 'abandoned' } },
  result(state) { return null | { ranking: [[0]], scores: { 0: points }, reason } },
};
```

### Züge

| Zug | Felder | Bedeutung |
| --- | --- | --- |
| `path` | `n` | Nächsten Knoten auf dem Weg wählen |
| `place` | `d` (0–4), `f` (`atk`, `def`, `mov`, `trick`), `to?` (Zielspalte bei `mov`), `joker?` (1–6, Pflicht bei Joker) | Würfel ablegen |
| `reroll` | – | Würfel in der Schale neu würfeln |
| `trick` | `t`, `col?` | Kniff auslösen |
| `end` | – | Zug beenden, Gegner handeln |
| `pick` | `i` | Belohnung wählen; vor dem Aufkleben wechselbar |
| `skip` | – | Belohnung liegen lassen, 3 Leben heilen |
| `stick` | `die`, `face` | Gewählte Seite aufkleben |
| `bench` | `op` (`up`, `sand`, `swap`, `leave`), `die`, `face` oder `a`, `b` (je `[Würfel, Seite]`) | Werkbank-Aktion |
| `event` | `i` | Wahl im Ereignis |

Ein Streifzug hat etwa 300 bis 500 Züge. Der Schnappschuss bleibt damit unter 30 KB.

### Zufallsströme

```
master   = daily ? sha256("daily:" + datum)[0..4] : rng() * 2^32
weg      = stream(master, "map")
kampf k  = stream(master, "fight", k)            // Gegner, Absichten
wurf     = stream(master, "roll", k, zug, wurfNr) // Seitenindex je Würfel
beute k  = stream(master, "loot", k)
```

`stream` ist ein Hash aus den Teilen, der einen `mulberry32`-Generator startet, wie `stepRng` im Kern. Der Kern übergibt weiterhin seinen Generator. Das Plugin nutzt ihn nur in `setup` für den Haupt-Startwert eines normalen Streifzugs (Entscheidung D3).

### Stand M6 im Code

| Datei | Inhalt |
| --- | --- |
| `src/rules/random.js` | `mulberry32`, benannte Zufallsströme `stream(master, ...teile)` |
| `src/rules/fight.js` | Kampf: Gegner aufstellen, Würfe, 16 Seitenarten, Kniffe aller Rollen, Eigenschaften, Absichten, Gefahr, Gegnerzug, Gift, breite Gegner |
| `src/rules/map.js` | Weg eines Abschnitts: Reihen, Knotentypen nach Gewicht, Verbindungen |
| `src/rules/daily.js` | Täglicher Streifzug: SHA-256 ohne Web Crypto, `dailySeed(datum)`, `todayUTC()`, `dailyPlan(inhalte, startwert)` |
| `src/rules/mods.js` | Summen der Fundstücke und Erschwernisse, Eigenschaft der Rolle |
| `src/rules/rules.js` | Stand des Streifzugs, Phasen, alle Züge, Belohnung, Fundstücke, Ereignisse, Werkbank, Schwierigkeit, Abschnittswechsel, Punkte, `legalMoves` |
| `src/content/index.js` | Verzeichnis der Geschichten; `kleiner-wurf/*.json` mit `story`, `chapters`, `enemies`, `faces`, `roles`, `relics`, `events`, `difficulty`, `dailies` |
| `src/plugin/index.js` | Plugin `deswuerfelswege` (API 1), 2 KI-Stufen, Rückgängig nur für `place` und `trick` im laufenden Zug |
| `src/bot/` | `common.js` (Weg, Belohnung, Werkbank), `einsteiger.js` (Stufe 1), `planer.js` (Stufe 2) |
| `src/ui/` | `app.js` (Lager, Aufbruch, Logbuch, Anleitung, Weg, Kampf, Belohnung, Werkbank, Ereignis, Ende, Ziehen, Joker-Wahl, Tastatur), `art.js` (SVG-Figuren mit Gelenken: `bone()` setzt den Drehpunkt, CSS in `styles.css` dreht; nur `transform` und `opacity`), `scenes.js` (Szenenbilder 360 × 200: Abschnitte, Ereignisse, Pip in jeder Rolle; `backdrop()` baut daraus die Arena 360 × 366 mit längerem Boden und der Farbe des Kapitels, einmal je Abschnitt), `store.js` (mit `dump`, `replace` und `clear` für Sichern, Einspielen und Löschen), `savegame.js` (prüft gespeicherte Werte und Sicherungen, ohne DOM), `sound.js` (Klänge mit der Web Audio API, ohne Audiodateien) |
| `src/ui/dom.js` | `h()` baut Elemente, `patch()` gleicht den stehenden Kampf-Bildschirm an den neuen Stand an |
| `src/ui/timeline.js`, `src/ui/fightfx.js` | Ablauf im Kampf: Zeitplan aus den Ereignissen (ohne DOM) und seine Darstellung |
| `src/ui/progress.js` | Erfolge stempeln, `truegames.progress` v1 bauen und schreiben |
| `public/sw.js`, `public/manifest.webmanifest` | Service Worker (Offline), Manifest |
| `tools/serve.mjs`, `tools/sim.mjs`, `tools/assets.mjs` | Entwicklungs-Server, Simulation mit Bericht, Liste der Dateien für den Service Worker |

Der Stand hat eine **Phase**: `map` (Weg), `fight` (Kampf), `reward` (Belohnung), `bench` (Werkbank), `event` (Ereignis), `won`, `lost` oder `abandoned`. Jede Phase erlaubt nur ihre Züge, sonst kommt der Fehlercode `bad_phase`. Die Oberfläche zeigt den Bildschirm zur Phase. Die Route folgt mit `history.replaceState`: `#/zug/weg`, `#/zug/kampf`, `#/zug/knoten`, `#/zug/ende`.

Der **Planer** prüft für jede Zielspalte jede Verteilung der übrigen Würfel auf Angriff, Deckung und Kniff (höchstens 3⁴ Fälle). Er bewertet den Stand nach dem Gegnerzug: Schaden an Gegnern, besiegte Gegner, verlorene Leben, Gift, Beutel. Seine Gewichte stehen im Code, weil sie zum Bot gehören und nicht zum Spiel. Kniffe wählt er nach Nutzen: Er spielt jeden möglichen Kniff im Kopf durch, plant danach die Würfel neu und vergleicht mit dem Plan ohne Kniff. Den Beutel spart er nicht an.

Fundstücke und Erschwernisse sind Daten mit einer Art (`type`) und einem Wert (`n`). Der Code kennt nur die Arten (`RELIC_TYPES`, `HARD_TYPES` in `mods.js`). Neue Fundstücke einer bekannten Art brauchen keinen Code. Dasselbe gilt für Kniffe (`EFFECTS`), Eigenschaften (`TRAITS`) und Wirkungen in Ereignissen (`EVENT_EFFECTS`).

Neue Absichten in M4: `summon` (Rufen, Feld `id` im Muster), `swap`, `stick` (Liste `fight.stuck` mit `Würfel:Seite`), `steal`, `venom` (Gift auf der Figur in `fight.venom`). Neue Zufallsströme in M4: `summon` und `stick`. Kapitel haben ein Feld `level` (1 bis 3) für die Stadtkarte.

Täglicher Streifzug (M5): Das Gerät rechnet Datum (UTC) und Startwert und übergibt `{ daily: { date, seed } }`. `options` leitet daraus Kapitel, Rolle, Regel des Tages und Start-Fundstück ab (Strom `daily`), dazu Schwierigkeit und Proviant aus `dailies.json`. `setup` nutzt den Startwert statt des Generators des Kerns. Die Regel des Tages ist ein Datensatz in `dailies.json` mit einer Art aus `RELIC_TYPES`; `relic()` zählt sie wie ein Fundstück. Der Stand führt `route`, die Knotentypen in der Reihenfolge des Streifzugs, für die Symbolzeile im Tagesbericht. Den ersten Versuch hält `dww.v1.daily` fest.

Einstellungen (M5) liegen in `dww.v1.settings`: `sound`, `vibrate`, `lefty`, `fast`. Hinweise der Anleitung liegen in `dww.v1.tips` (`on`, `seen`). „Spielstand sichern“ schreibt alle Schlüssel `dww.v1.*` außer der Rückfallkopie `previous` in eine JSON-Datei mit `kind: "deswuerfelswege-backup"`, `v: 1`. Beim Einspielen prüft `parseBackup` die ganze Datei, bevor `store.replace` etwas schreibt. Schriften liegen lokal unter `public/fonts/` (WOFF2, OFL).

Neue Zufallsströme in M3: `start` (leere Seiten der Schwierigkeit), `relic` (Fundstück nach Kampf `k`), `event` (Ereignis an einem Knoten), `eventfx` (Zufall in der Wirkung einer Wahl), `echo` (Neuwurf eines Echo-Würfels).

Das Profil `dww.v1.profile` hält Streifzüge, geschaffte Kapitel, beste Punkte, höchste geschaffte Schwierigkeit, Andenken und das Logbuch (`seen.enemies`, `seen.faces`, `seen.relics`). Übungen zählen nicht für Zahlen und Andenken.

Ein breiter Gegner belegt `width` Spalten ab `col`. Die Figur trifft ihn aus jeder belegten Spalte. Seine Schläge treffen alle belegten Spalten.

Die Inhalte laden als JSON-Module (`import … with { type: 'json' }`). Der Browser braucht dafür Import-Attribute.

## 6. Laufzeitsicht

### 6.1 Ein Würfel wird abgelegt

1. Der Finger lässt einen Würfel über einem Feld los.
2. Die Oberfläche ruft `room.move(0, { k: 'place', d, f, dir })`.
3. Das Regelmodul prüft und führt den Zug aus.
4. Das Spiel speichert den Schnappschuss im `localStorage`. Erst danach beginnt der Ablauf. Wer ihn abbricht oder die Seite schließt, verliert nichts.
5. `timeline()` macht aus den Ereignissen einen Zeitplan, `playEvents()` spielt ihn ab. `patch()` gleicht den Bildschirm an den neuen Stand an.

### 6.2 Fortsetzen

1. Beim Start liest das Spiel `dww.v1.run`.
2. `core.restoreRoom(snapshot)` baut den Stand aus Startwert und Zugliste neu auf.
3. Das Spiel zeigt den Bildschirm, der zum Stand passt.
4. Schlägt Schritt 2 fehl, bleibt der Schnappschuss liegen. Das Lager erklärt es und löscht ihn erst nach der Bestätigung. Läuft die Diagnose, schreibt sie `run.restore_failed` ohne weitere Angaben.
5. Zwei Fenster: `known` in `src/ui/app.js` hält den gespeicherten Text, den dieses Fenster zuletzt gelesen oder geschrieben hat. Weicht der Speicher davon ab, hat ein anderes Fenster gespeichert. Dann schreibt dieses Fenster nicht. Es übernimmt den neueren Streifzug und sagt es. Prüfung: `test/e2e/fenster.mjs`.

### 6.3 Streifzug endet

1. `result` meldet das Ende.
2. Das Spiel trägt Punkte, Andenken, Logbuch und Zahlen in `dww.v1.profile` ein und stempelt neue Erfolge.
3. Es schreibt `truegames.progress` neu und löscht `dww.v1.run`.

## 7. Verteilungssicht

- Nur statische Dateien. Hosting seit 22.12.2026 als Worker `deswuerfelswege` unter https://deswuerfelswege.byoernn.workers.dev/. Die Dateien sind als Daten-Module in den Worker eingebettet. Einzelheiten und Deploy in [betrieb.md](betrieb.md).
- Seit 0.7.0 hat der Worker eine Route `POST /api/v1/diag`. Sie ruft `handleDiag()` aus dem Kern auf und leitet Diagnose-Einträge per Service Binding `DIAG` an `truegames-diag` weiter und setzt `service.name` immer auf `deswuerfelswege` (`truegames-core/docs/diagnose.md`, Kapitel 6.1).
- Kein Durable Object, keine Geheimnisse, keine Datenbank.
- Achtung: Deploy und Cloudflare-Änderungen nur auf ausdrückliche Anweisung des Inhabers.

## 8. Querschnittliche Konzepte

- Sprachen: wie in `truegames-core`, Kapitel 8.2. Alle Texte in `de.json` und `en.json`.
- Datenschutz: Das Spiel sendet nach dem ersten Laden keine Anfrage. Alle Daten bleiben im `localStorage`. Ausnahme ist die Diagnose: Nur wenn die Person sie einschaltet, sendet das Spiel technische Einträge an `/api/v1/diag`. Den Text dazu zeigt die Info-Seite.
- Diagnose: `createDiag()` aus dem Kern, standardmäßig aus. Schalter auf der Info-Seite oder `?diag=1`. Solange sie läuft, zeigt das Spiel oben ein Band mit der Lauf-ID, „Datei speichern“ und „Beenden“. Das Spiel gibt an `diag.log()` keine Spielstände, Eingaben oder Namen weiter.
- Ab 13: keine Namen anderer Personen, kein Austausch. Der Name der Figur bleibt auf dem Gerät und erscheint nur im eigenen Tagesbericht.
- Touch und Barrierefreiheit: [spiel.md](spiel.md), Kapitel 10.
- Zurück-Taste: `createNavigation()` aus dem Kern (Kapitel 8.12). Ansichten wechseln nur über `nav.go()` oder `go()`, nie über `location.hash = …`. Fenster mit der Klasse `overlay` liegen auch im Verlauf, „Zurück“ schließt sie. Test: `test/e2e/back.mjs`.
- Spielstand als Datei: `saveFile()` und `openFile()` aus dem Kern, damit es auch in der TrueGames-App geht.
- Speichern und Fortschritt für die TrueGames-App: [spiel.md](spiel.md), Kapitel 11.
- Regelversionen: Der Schnappschuss nennt die Regelversion. Wenn ein Update die Regeln ändert, läuft ein alter Streifzug mit dem alten Regelmodul zu Ende, solange es im Spiel liegt. Sonst endet er mit dem Hinweis „Nach dem Update neu begonnen“.
- Regelnummer (`RULES` in `src/rules/rules.js`, ab 0.11.0): Neue Streifzüge tragen `rules` in den Optionen und `v` im Stand. Eine Änderung am Ablauf gilt erst ab der neuen Nummer. Streifzüge ohne Nummer behalten die Regeln 3. So bleibt die Zugliste eines alten Streifzugs gültig.
- Neue Werte (`migrate` im Plugin, ab 0.12.0): Ändern sich Gegner oder Abschnitte, lässt sich die alte Zugliste nicht nachspielen. Der Streifzug geht dann am gespeicherten Stand weiter. „Rückgängig“ reicht nur bis dorthin zurück.

## 9. Architekturentscheidungen

| Nr. | Datum | Entscheidung | Begründung | Verworfen |
| --- | --- | --- | --- | --- |
| D1 | 22.12.2026 | Keine Rangliste, kein Server, keine Anmeldung | Entscheidung des Inhabers | Tagesrangliste über einen neuen Kern-Baustein |
| D2 | 22.12.2026 | Keine freispielbaren Inhalte | Entscheidung des Inhabers; Wiederkehr über Würfelaufbau, Kapitel, Schwierigkeit und täglichen Streifzug | Freischalten von Rollen und Seiten |
| D3 | 22.12.2026 | Eigene Zufallsströme im Plugin, abgeleitet aus einem Haupt-Startwert | Gleicher Tag ergibt gleiche Würfe an gleicher Stelle, unabhängig von der Zahl der Züge | Generator des Kerns pro Zug |
| D4 | 22.12.2026 | Ein Streifzug ist eine lokale Partie mit 1 Sitz über `LocalRoom` | Speichern, Fortsetzen und Rückgängig gibt es im Kern schon | Eigener Speicher und eigener Ablauf |
| D5 | 22.12.2026 | DOM und SVG statt Canvas | Wenige Objekte, barrierefrei, Ziehen mit Pointer Events | Canvas 2D |
| D7 | 22.12.2026 | App-Name „Des Würfels Wege“, erste Geschichte „Kleiner Wurf“ | Neutraler App-Name für weitere Geschichten mit demselben Spielprinzip | „Diceventure“ (Nähe zu „DiceVenture Dungeon“ auf Steam) |
| D8 | 22.12.2026 | Gemeinsame Diagnose aus `truegames-core` 0.6.0, Route im eigenen Worker | Standard für alle TrueGames-Spiele, vom Inhaber freigegeben | Eigene Diagnose; nur Datei-Export ohne Versand |
| D6 | 22.12.2026 | Kein Build-Schritt | Wie Käsekästchen; Regelmodul läuft unverändert in Browser und Node | Bundler |

## 10. Qualitätsanforderungen

| Szenario | Erwartung | Test |
| --- | --- | --- |
| Gleicher Startwert, gleiche Zugliste | Gleicher Stand | `node --test` |
| Zwei Personen, gleicher Tag, verschieden viele Züge bis Kampf 3 | Gleiche Seitenindizes im ersten Wurf von Kampf 3 | `node --test` |
| Seite schließen mitten im Kampf | Nach dem Neuladen gleicher Stand | Playwright |
| Bedienung mit einer Hand | Alle Ziele in den unteren 60 %, mindestens 48 × 48 px, Würfel mindestens 56 px | Playwright auf 360 × 640 |
| Balancing | Zielspannen aus [spiel.md](spiel.md), Kapitel 8 | `tools/sim.mjs` |
| Offline | Start und täglicher Streifzug ohne Netz | Playwright |
| Kein Netzverkehr | Nach dem ersten Laden keine Anfrage | Playwright-Netzwerkprüfung |

## 11. Risiken und technische Schulden

| Risiko | Folge | Gegenmaßnahme |
| --- | --- | --- |
| Name „Des Würfels Wege“ oder „Kleiner Wurf“ ist als Marke eingetragen | Umbenennen nach dem Start | Markenrecherche bei DPMA und EUIPO vor M1 |
| Ziehen mit dem Daumen ist mühsam | Kernidee trägt nicht | M1 als Prototyp mit Testpersonen. Tippen als Alternative. |
| Glück überwiegt Planung | Frust | Neu würfeln, Bewegung für niedrige Würfel, Absichten vorher sichtbar. Simulation misst den Abstand zwischen Einsteiger und Planer. |
| Zu wenig Anreiz ohne Freischalten | Kurze Spieldauer | Würfelaufbau, 3 Kapitel, 4 Rollen, 11 Schwierigkeitsstufen, täglicher Streifzug, Andenken |
| Grafikaufwand für viele Kapitel | Verzögerung | Version 1 mit 3 Kapiteln; weitere als Updates |

## 12. Glossar

Allgemeine Begriffe stehen im Glossar von `truegames-core`.

| Begriff | Bedeutung |
| --- | --- |
| Geschichte | Eigene Welt mit Figur, Zuhause, Kapiteln und Inhalten; alle Geschichten nutzen dieselben Regeln |
| Figur | Die Spielfigur einer Geschichte, in „Kleiner Wurf“ die Ratte Pip |
| Lager | Zuhause der Figur im Lager der Schenke; Startbildschirm |
| Stadtkarte | Übersicht der Kapitel im Lager |
| Kapitel | Ort der Stadt mit eigenen Gegnern, 3 Abschnitten und einem Endwächter |
| Streifzug | Ein Durchgang durch ein Kapitel bis zum Endwächter oder bis die Leben auf 0 fallen. Technisch eine lokale Partie mit 1 Sitz. |
| Abschnitt | Teil eines Kapitels mit 4 Knoten und 1 Wächter |
| Weg | Die Knoten eines Abschnitts mit Abzweigungen |
| Knoten | Ein Ort auf dem Weg: Kampf, Elite-Kampf, Werkbank, Vorratsstelle, Ereignis, Wächter |
| Kampf | Folge von Zügen gegen 1 bis 3 Gegner |
| Zug | Würfeln, Würfel ablegen, einmal neu würfeln, Zug beenden. Danach handeln die Gegner. |
| Würfel | Einer von 5 Würfeln mit je 6 Seiten |
| Würfelsatz | Die 5 Würfel mit allen 30 Seiten |
| Seite | Eine Fläche eines Würfels mit Augen und optional einer Seitenart |
| Seitenart | Besondere Wirkung einer Seite, zum Beispiel Gift, Doppelt, Spiegel |
| Augen | Zahlwert einer Seite, 0 bis 6 |
| Würfelschale | Bereich mit den Würfeln, die noch nicht abgelegt sind |
| Aktionsfeld | Angriff, Deckung, Bewegung oder Kniff |
| Neu würfeln | Einmal pro Zug alle Würfel in der Schale neu würfeln |
| Spalte | Eine von 3 Positionen in der Arena |
| Absicht | Was ein Gegner im nächsten Gegnerzug tut, vorher sichtbar |
| Muster | Regel, nach der ein Gegner seine Absichten wählt |
| Leben | Lebenspunkte der Figur und der Gegner |
| Deckung | Fängt Schaden ab, verfällt nach dem Gegnerzug |
| Gift | Schaden am Ende des Gegnerzugs, sinkt danach um 1; geht durch die Deckung des Gegners |
| Beutel | Gesammelte Augen auf dem Feld Kniff, höchstens 20 |
| Kniff | Fähigkeit einer Rolle mit festen Kosten in Augen; ersetzt „Zauber“ |
| Rolle | Ausrüstung der Figur mit Leben, Start-Würfelsatz, Eigenschaft und 3 Kniffen |
| Fundstück | Dauerhafter Vorteil für einen Streifzug |
| Wächter | Starker Gegner am Ende eines Abschnitts |
| Endwächter | Wächter am Ende des dritten Abschnitts eines Kapitels |
| Elite-Kampf | Kampf gegen eine stärkere Variante mit Fundstück als Belohnung |
| Werkbank | Knoten zum Verbessern, Abschleifen oder Tauschen von Seiten |
| Schwierigkeit | Stufe 0 bis 10, vor jedem Streifzug frei wählbar |
| Täglicher Streifzug | Streifzug mit Startwert aus dem Datum, auf allen Geräten gleich |
| Übung | Streifzug mit Rückgängig, zählt für nichts |
| Diagnose | Freiwilliges Erfassen technischer Einträge zur Fehlersuche, Standard aus `truegames-core/docs/diagnose.md` |
| Erfolg | Ziel im Spiel, das die TrueGames-App aus `truegames.progress` anzeigt; einmal erreicht, bleibt es erreicht |
| Regel des Tages | Vorteil im täglichen Streifzug, für alle gleich; wirkt wie ein Fundstück |
| Tagesbericht | Text zum Teilen am Ende des ersten täglichen Versuchs: Datum, Kapitel, Knoten, Punkte, Symbolzeile |
| Ablauf | Bewegte Folge der Ereignisse eines Zugs im Kampf; ein Tipp überspringt sie |
| Rückfallkopie | Der Spielstand vor dem letzten Einspielen, auf dem Gerät aufgehoben |
| Hinweis | Kurzer Text der Anleitung, der einmal an passender Stelle im Streifzug erscheint |
| Geführter Übungs-Streifzug | Übung in der Schenke mit Nadelfechter, alle Hinweise neu; Start aus der Anleitung |
| Aufbruch | Bildschirm vor dem Streifzug: Rolle, Schwierigkeit, Übung |
| Eigenschaft | Dauerhafte Regel einer Rolle, zum Beispiel „Jede Bewegung gibt 2 Deckung“ |
| Erschwernis | Regel einer Stufe der Schwierigkeit, zum Beispiel „Gegner haben 10 % mehr Leben“ |
| Stadtkarte | Bildschirm `#/karte`: Wahl des Kapitels mit Stand, Schwierigkeit und besten Punkten |
| Ereignis | Knoten mit 2 oder 3 Wahlen; eine Wahl ändert Leben, Seiten oder Fundstücke |
| Gelenk (Bone) | Gruppe in einer Figur mit eigenem Drehpunkt; eine CSS-Animation dreht oder verschiebt sie |
| Geschichtskarte | Bild mit kurzem Text vor dem Streifzug, bei jedem neuen Abschnitt und vor jedem Wächter |
| Übungs-Streifzug | Prototyp M1: 4 feste Kämpfe im Lager der Schenke, ohne Weg und Belohnung. In M2 ersetzt. |
| Vorratsstelle | Knoten, an dem die Figur 30 % ihrer Leben heilt |
| Starker Gegner | Text in der Oberfläche für den Elite-Kampf |
| Belohnung | Seiten zur Wahl nach einem Kampf; die Oberfläche nennt sie „Beute“ |
| Aufkleben | Eine Seite des Würfelsatzes durch die gewählte Belohnung ersetzen |
| Liegenlassen | Auf die Belohnung verzichten und 3 Leben heilen |
| Breiter Gegner | Gegner, der 2 oder 3 Spalten belegt, zum Beispiel ein Wächter |
| Phase | Abschnitt des Ablaufs im Stand: Weg, Kampf, Belohnung, Werkbank, Ende |
| Einsteiger | Bot-Stufe 1: legt Würfel nach einfachen Regeln |
| Planer | Bot-Stufe 2: prüft alle Verteilungen der Würfel und bewertet den Gegnerzug |
| Gefahr | Schaden, den alle Absichten zusammen in einer Spalte machen. Die Arena zeigt ihn unter jeder Spalte. |
| Tagesbericht | Kurzer Text mit Ergebnis des täglichen Streifzugs zum Teilen |
| Andenken | Schmuck im Lager für einen besiegten Wächter, ohne Spielvorteil |
| Haupt-Startwert | 32-Bit-Zahl, aus der das Plugin alle Zufallsströme ableitet |
| Zufallsstrom | Generator für einen Zweck, zum Beispiel Würfe in Kampf 3, Zug 2 |
| Logbuch | Sammlung aller begegneten Gegner, Seiten und Fundstücke |
| Bot | Programm, das mit den Regeln des Spiels spielt, für Simulation und Tests |
