# Änderungen

## 0.16.1 – 31.12.2026

- Behoben: Mit zwei offenen Fenstern konnte ein altes Fenster einen laufenden Streifzug mit seinem älteren Stand überschreiben. Jetzt übernimmt das Fenster den neueren Stand und sagt es.

## 0.16.0 – 31.12.2026

- Neun gemalte Kampfplätze, neue Illustrationen für Pips vier Rollen und 27 Gegner sowie ein übersichtlicheres Würfelbrett.

## 0.15.0 – 29.12.2026

- Vier neue Seitenarten reagieren auf deinen Aufbau: Schwarm, Stachel, Sud und Fährte.
- Sieben neue Fundstücke ändern die Spielweise: Schnalle, Honiglöffel, Lederriemen, Kreisel, Pfeifenkopf, Glöckchen und Reißzwecke.
- In einer Auswahl kommt keine Seitenart mehr doppelt vor. Arten aus der letzten Auswahl sind seltener, passende zu deinen Würfeln häufiger.
- Fundstücke für eine Seitenart kommen nur noch, wenn du die Art auf deinen Würfeln hast.
- Laufende Streifzüge gehen weiter. Die neue Beute gibt es dort ab dem nächsten Kampf.

## 0.14.1 – 28.12.2026

- Das Siegbild zeigt links eine Garnrolle. Vorher lag dort ein unscharfes dunkelrotes Rechteck.

## 0.14.0 – 28.12.2026

- Der tägliche Streifzug ist leichter: Schwierigkeit 0 statt 2, dazu 3 Leben mehr als Proviant. Das gilt für alle gleich und steht auf der Seite des Tages.
- Ein schon begonnener täglicher Streifzug geht unverändert weiter.

## 0.13.0 – 28.12.2026

- Das Logbuch zeigt alle 18 Erfolge: erreichte mit Datum, offene mit Zwischenstand.
- Am Ende eines Streifzugs stehen die neu erreichten Erfolge.
- Langes Drücken auf einen Kniff, ein Feld oder einen Gegner öffnet eine Karte mit der Erklärung. Auf der Tastatur geht das mit I.
- Reicht der Beutel für einen Kniff nicht, nennt der Hinweis das lange Drücken.
- Vor jedem Release laufen jetzt der Build und alle Regel-Tests.

## 0.12.0 – 28.12.2026

- Neue Absicht „Hieb“: Er trifft nur einzelne Spalten. Punkte am Zeichen und rote Bahnen zeigen, welche.
- Mauz, Bello und die alte Kröte schlagen jetzt mit Hieben zu. Ausweichen lohnt sich damit auch im Endkampf.
- Der Krämerladen ist in allen Abschnitten leichter, die Kanalisation in Abschnitt 2 und 3.
- Lauern zeigt den verdoppelten Schaden mit einer Sanduhr statt mit „×2“, und nur noch bei Angriffen.
- Laufende Streifzüge gehen genau am gespeicherten Stand weiter. Für die nächsten Kämpfe gelten die neuen Werte.

## 0.11.0 – 28.12.2026

- „Spielen“ steht ganz oben im Lager. Neue Spieler sind nach einem Tipp im ersten Kampf, die Geschichte folgt danach. Alle anderen starten mit ihrer letzten Wahl.
- Im ersten Kampf eines Streifzugs steht immer ein Gegner vor Pip.
- Der erste Hinweis verdeckt weder Gegner noch Würfel. Er verschwindet, sobald ein Würfel liegt.
- Wer ein Kapitel schon gespielt hat, sieht die beiden Karten am Anfang nicht mehr.
- Das Ende beginnt oben beim Bild. Ein Sieg zeigt das Andenken groß, dazu Konfetti und „Neuer Bestwert!“.
- Nach dem Endwächter ist der Streifzug sofort gewonnen. Die Wahl einer Seite, die nie mehr gewürfelt wird, entfällt.
- Im Querformat stehen Lager und Ende zweispaltig, die Knöpfe sind ohne Scrollen da.
- Laufende Streifzüge aus früheren Versionen gehen nach ihren alten Regeln weiter.

## 0.10.0 – 28.12.2026

- Neue Arena: Die Szenen sind heller, der Boden reicht bis nach vorn, ein Lichtkegel liegt auf dem Kampfplatz.
- Jedes Kapitel hat seine Farbe: Schenke warm, Krämerladen kräutergrün, Kanalisation schiefergrau mit Moos.
- Gegner und Pip sind deutlich größer und richten sich nach dem Platz. Pip schaut zum Gegner hinauf.
- Der Schaden je Spalte steht als Schild auf dem Boden, bedrohte Bahnen leuchten rot. Name und Leben der Gegner stehen auf einem dunklen Schild.
- Fehler behoben: Mehrere Heilungen auf einmal lagen übereinander. Jetzt stehen die Zahlen nebeneinander und verdecken den Gegner nicht.
- „… flieht!“ steht lesbar über der Figur statt auf ihr.

## 0.9.0 – 28.12.2026

- Der Kampf bewegt sich: Würfel rollen, Pip sticht zu, Gegner springen vor und zucken, Balken sinken, Besiegte fliehen aus dem Bild. Wächter bekommen einen eigenen Abgang.
- Der Gegnerzug läuft Gegner für Gegner ab. Ein Tipp oder eine Taste überspringt ihn. „Schnelle Kämpfe“ halbiert die Zeiten.
- Klang und Vibration zu jedem Treffer. Aufnehmen eines Würfels klingt.
- Bei reduzierter Bewegung bleiben Zahlen, Balken und Klang, die Figuren stehen still.
- Der Kampf-Bildschirm baut sich nicht mehr bei jedem Zug neu auf. Der Fokus bleibt beim Bedienen mit Tastatur und Screenreader erhalten.

## 0.8.3 – 28.12.2026

- Fehler behoben: Eine beschädigte Sicherung löschte den ganzen Spielstand. Das Spiel prüft die Datei jetzt vollständig, bevor es etwas ändert, und fragt vor dem Ersetzen nach.
- Rückfallkopie: Nach dem Einspielen lässt sich der vorherige Stand unter Info zurückholen.
- Meldungen nach dem Sichern unterscheiden Übergabe an die App, Herunterladen und Fehler.
- Ein Streifzug, der nicht zur Version passt, verschwindet nicht mehr still. Das Lager erklärt es.
- Fehler behoben: Das Spiel startete nicht, wenn im Speicher `null` oder ein falscher Typ stand.
- Hinweistexte berichtigt: Absichten (kein Pfeil), Neu würfeln (pro Zug), Bewegen (Zielen trifft überall), Sprung (zählt seine Augen).
- `npm run fuzz` prüft seine Ansichten gleichzeitig.

## 0.8.2 – 28.12.2026

- Fehler behoben: Direkt nach dem schnellen Ziehen eines Würfels reagierte der nächste Tipp nicht, zum Beispiel auf „Zurück“.

## 0.8.1 – 28.12.2026

- Kern auf truegames-core 0.14.0 angehoben.

## 0.8.0 – 26.12.2026

- Zurück-Taste des Handys: Sie schließt jetzt zuerst ein offenes Fenster, zum Beispiel Menü, Würfelsatz oder Geschichte. Danach führt sie eine Ebene höher.
- Spielstand speichern und laden geht jetzt auch in der TrueGames-App. Nach dem Speichern erscheint eine Meldung.
- Kern auf truegames-core 0.13.0 angehoben.

## 0.7.13 – 26.12.2026

- Zurück-Taste des Handys: Sie führt von jeder Seite eine Ebene höher. Auf der Startseite landet sie nicht mehr auf einer alten Seite. In der TrueGames-App erscheint dort „Weiterspielen oder beenden“.

## 0.7.12 – 23.12.2026

- Seite hat eine Beschreibung für Suchmaschinen und geteilte Links. Lighthouse (Handy): Leistung 98, Barrierefreiheit 100, bewährte Verfahren 100, SEO 91 → 100.

## 0.7.11 – 23.12.2026

- Kniffe überarbeitet: Ausfall 10, Topfdeckel 9, Köder 4, Pfefferkorn 5 mit −3, Wirbel 7, Schattensprung 9, Brennnessel 7, Kamille 7, Bittertee 6.
- Bot „Planer“ wählt Kniffe nach Nutzen statt nach festen Regeln.

## 0.7.10 – 23.12.2026

- Huscher: 28 statt 26 Leben. Bellos stärkster Angriff wirft ihn nicht mehr aus vollem Leben mit einem Treffer.

## 0.7.9 – 23.12.2026

- Englisch: Die Geschichte heißt „Little Roll“. Der Name der App bleibt „Des Würfels Wege“.

## 0.7.8 – 23.12.2026

- Fehler behoben: Beim Huscher war die Zeile der Kniffe auf schmalen Handys breiter als der Bildschirm („Schattensprung“ brach nicht um). Die Kniffe haben jetzt gleich breite Spalten, lange Namen brechen an weichen Trennzeichen um.
- Neues Werkzeug `npm run fuzz`: Der Bot spielt alle Kapitel mit allen Rollen; ein Browser prüft rund 450 Spielstände auf Deutsch, Englisch und im Querformat auf Fehler und Überlauf.

## 0.7.7 – 23.12.2026

- Schnellerer erster Start: `index.html` kündigt alle 31 JS-Module der Startseite mit `modulepreload` an. `npm run assets` erzeugt die Liste, ein Test prüft sie. Gemessen mit 150 ms Verzögerung: Median 1717 statt 1842 ms.

## 0.7.6 – 22.12.2026

- Tastatur und Screenreader: Nach jedem Wechsel des Bildschirms steht der Fokus auf der Hauptüberschrift. Vorher lag er auf dem Seitenkörper, und Screenreader sagten den neuen Bildschirm nicht an.

## 0.7.5 – 22.12.2026

- Barrierefreiheit nach Prüfung mit axe-core: Würfelseiten als Bild mit Namen, vorgelesene Namen beginnen mit dem sichtbaren Text (Bewegen, Stadtkarte, Kniffe), mehr Kontrast bei nicht nutzbaren Kniffen, unsichtbare Hauptüberschrift im Streifzug.

## 0.7.4 – 22.12.2026

- Kampf im Querformat auf dem Handy: Kampfbild links, Würfel und Felder rechts. Vorher lag das Kampfbild außerhalb des Bildschirms.

## 0.7.3 – 22.12.2026

- Hinweise bei Beute, Werkbank und Ereignis stehen am Seitenanfang und schieben den Inhalt nach unten. Sie verdecken keine Angebote und Reiter mehr.

## 0.7.2 – 22.12.2026

- Hinweise stehen oben und verdecken nicht mehr die Knoten, Felder und Knöpfe, die sie erklären. Nur der Hinweis zu den Gegnern steht unten.

## 0.7.1 – 22.12.2026

- Diagnose-Route im Worker über `handleDiag()` aus `truegames-core` 0.6.1 statt eigenem Nachbau.
- Versions-Schema nach `truegames-core/docs/versionen.md`: `version.txt`, `npm run release:check` (prüft die Version), Action legt Tag und Release an.

## 0.7.0 – 22.12.2026

- Diagnose nach `truegames-core/docs/diagnose.md`: Schalter auf der Info-Seite und `?diag=1`, Band mit Lauf-ID, Datei speichern, Übergabe an die TrueGames-App, Datenschutztext.
- Worker: Route `POST /api/v1/diag` mit Service Binding an `truegames-diag`.
- Kern auf `truegames-core` 0.6.0.

## 0.6.1 – 22.12.2026

- Huscher: Jede Bewegung schüttelt 1 Gift ab. Der Wirbel trifft breite Gegner pro besuchter Spalte.

## 0.6.0 – 22.12.2026

- M6: Offline als PWA (Service Worker, Manifest, App-Icon mit Pip).
- Fortschritt für die TrueGames-App (`truegames.progress` v1) mit 18 Erfolgen und 6 Werten.
- Altershinweis unter Info (USK 6, eigene Einstufung).
- Katalog-Unterlagen in `docs/katalog/`: Eintrag, Icon, Cover, Bildschirmfotos, Checkliste.
- Fehler behoben: „Los geht's“ im Aufbruch ignorierte Kapitel, Rolle und Schwierigkeit.
- Alte Testbilder aus dem Repo entfernt.
- Hosting auf Cloudflare Workers (`npm run deploy`, `docs/betrieb.md`).

## 0.5.0 (unveröffentlicht)

- M5: Täglicher Streifzug `#/tag` mit Startwert aus dem Datum, Regel des Tages, Start-Fundstück, Schwierigkeit 2 und Tagesbericht zum Teilen.
- Info und Einstellungen `#/info`: Sprache, Ton, Vibration, Linkshänder, schnelle Kämpfe, Hinweise, Spielstand sichern und laden, Datenschutz, Lizenzen, Daten löschen.
- Ton: 17 Klänge, im Browser erzeugt.
- Anleitung: geführter Übungs-Streifzug mit Hinweisen; Regelseite mit allen 12 Absichten.
- Langes Drücken auf einen Würfel (oder Taste I) zeigt seine 6 Seiten.
- Schriften Atkinson Hyperlegible und Fredoka lokal.

## 0.4.0 (unveröffentlicht)

- M4: Kapitel 2 „Der Krämerladen“ (Hinterhof, Regale, Ladentisch) und Kapitel 3 „Die Kanalisation“ (Abfluss, Tunnel, Zisterne), je 5 Gegner, 1 Elite, 3 Wächter, 4 Ereignisse, Andenken und Geschichtstexte.
- Neue Absichten: Rufen, Wechseln, Kleben, Stibitzen, Gift auf Pip. Kamille heilt das Gift.
- Stadtkarte `#/karte` zur Wahl des Kapitels mit Stand und besten Punkten; Logbuch und Ende je Kapitel.
- Huscher: 26 Leben.
- Neuer Cartoon-Stil der Grafik mit Tinte, Fell, Glanzaugen und Texturen.

## 0.3.0 (unveröffentlicht)

- Grafik neu: Pip, alle Gegner und alle Szenen mit mehr Detail, Licht und Schatten. Figuren mit Gelenken (Bones) und Dauerschleifen: Atmen, Blinzeln, Schwanz, Flammen, Dampf, Staub. Bei „Bewegung reduzieren“ ruhen alle Animationen.
- Pip trägt im Kampf das Zubehör der Rolle; große Wächter verdecken Pip nicht mehr.
- Zweiter Grafik-Durchgang: Pips Arm mit Ellbogen und Pfote, Haarsträhnen, Pip eingerollt im Bild „verloren“, mehr Detail in Küche, Schankraum und Krümelspur.

- M3 Inhalte: Rollen Knopfträger, Huscher und Kräuterkundler mit Eigenschaft und je 3 Kniffen.
- 12 Seitenarten: neu Spiegel, Kette, Echo, Joker (mit Wahl der Augen).
- 30 Fundstücke nach starken Gegnern, Wächtern und aus Ereignissen.
- 5 Ereignisse im Kapitel 1 als neuer Knoten auf dem Weg.
- Schwierigkeit 0 bis 10 mit 10 Erschwernissen, Bildschirm „Aufbruch“ mit Rolle, Schwierigkeit und Übung.
- Logbuch mit Gegnern, Seitenarten, Fundstücken, Rollen und Zahlen; Andenken der Wächter im Lager.
- Geschichtskarten mit Bild und Text zu Beginn, bei jedem Abschnitt und vor jedem Wächter; Szenenbilder für Küche, Schankraum und Ereignisse; Pip im Aufbruch mit dem Zubehör der Rolle; Szene des Abschnitts als Hintergrund im Kampf; Ende mit Bild (Pip im Nest mit Beute oder verbunden bei Mondlicht).
- Gift geht durch die Deckung der Gegner.
- Bots kennen alle Rollen, Seitenarten, Fundstücke und Ereignisse; Simulation je Rolle und Schwierigkeit.

## 0.2.0 (unveröffentlicht)

- M2 Kapitel 1 „Die Schenke“: Lager als Startbildschirm, Weg mit Abzweigungen, 3 Abschnitte (Lager, Küche, Schankraum).
- Knoten: Kampf, starker Gegner, Werkbank, Vorratsstelle, Wächter.
- Belohnung nach jedem Kampf: Seite wählen und aufkleben oder liegen lassen (+3 Leben).
- Werkbank: verbessern, abschleifen, tauschen.
- 7 Seitenarten: Gift, Funke, Anker, Sprung, Flicken, Doppelt, Fegen. Kennzeichen auf den Würfeln.
- Neue Gegner: Weinfliegen, alte Kellerspinne. Wächter Fassspinne, Gans (je 2 Spalten) und Mauz (3 Spalten).
- Punkte und beste Punkte im Lager.
- Bot „Planer“, Simulation mit Bericht, Balancing auf die Zielspannen für Kapitel 1.

## 0.1.0 (unveröffentlicht)

- M1 Kampf-Prototyp: Regelmodul Kampf mit 5 Würfeln, 4 Feldern und 3 Spalten.
- 4 Gegner der Schenke: Kakerlake, Kellerspinne, Mausefalle, Holzwurm. Absichten Schlag, Zielen, Seitenhieb, Panzern, Lauern, Netz.
- Rolle Nadelfechter mit den Kniffen Nadelstich, Brotkrume, Ausfall.
- Übungs-Streifzug mit 4 Kämpfen, Speichern und Fortsetzen über LocalRoom des Kerns.
- Oberfläche: Ziehen und Tippen, Vorschau, Gefahr pro Spalte, Halten zum Zugende, Rückgängig, Tastatur, Deutsch und Englisch.
- Bot „Einsteiger“, Simulation, Tests mit dem Testkit des Kerns, End-to-End-Test.
