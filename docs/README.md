# Dokumentation

Stand: 22.12.2026

| Datei | Inhalt |
| --- | --- |
| [spiel.md](spiel.md) | Welt und Name, Kernschleife, Kampf, Würfel und Seiten, Gegner, Rollen, Wiederkehr, Balancing, täglicher Streifzug, Bildschirme, Speichern, Grafik, Tests, Meilensteine |
| [architektur.md](architektur.md) | Architektur des Spiels nach arc42 |
| [schreibregeln.md](schreibregeln.md) | Verweis auf die Schreibregeln in `truegames-core` |

## Entschieden am 22.12.2026

- Thema: kleines Tier in einer mittelalterlichen Stadt, Zuhause im Lager einer Schenke, Kapitel an Orten der Stadt.
- Name: App „Des Würfels Wege“, erste Geschichte „Kleiner Wurf“. Weitere Geschichten folgen in derselben App.
- Keine Rangliste, kein Server.
- Keine freispielbaren Inhalte.
- Figur: junge Ratte „Pip“.
- Umfang Version 1: Kapitel 1 bis 3 (Schenke, Krämerladen, Kanalisation), 4 Rollen, 12 Seitenarten, etwa 30 Fundstücke.

- Weitere Vorschläge angenommen: Schreibweise „Des Würfels Wege“ (Logo „DesWürfelsWege“), „Kniff“ statt „Zauber“, täglicher Streifzug ohne Rangliste, Rückgängig im normalen Streifzug, erzeugte Klänge ohne Musik.
- M0 ist damit abgenommen.
- Repo `byoernn/deswuerfelswege` privat angelegt (22.12.2026). Der Inhaber schaltet es öffentlich.
- M1 Kampf-Prototyp und M2 Kapitel 1 gebaut (22.12.2026).

## Offene Punkte

- [ ] Testen: 3 bis 5 Personen spielen Kapitel 1 auf dem Handy. Fragen in spiel.md, Kapitel 15 (M1).
- [ ] Wahlquote der Seitenarten: Fegen und Doppelt zu stark, Sprung und Flicken zu schwach (spiel.md, Stand M2). Anpassen in M3.
- [ ] Hosting für den Test: Deploy auf Cloudflare nur auf Anweisung des Inhabers. Bis dahin lokal mit `npm start`.

- [ ] Markenrecherche für „Des Würfels Wege“ und „Kleiner Wurf“ bei DPMA und EUIPO (Klassen 9 und 41) durch den Inhaber.
- [ ] Ideen-Dokument: Abschnitt D und Tabelle „Wer was braucht“ anpassen (keine Rangliste mehr). Nur nach Freigabe des Inhabers.

Später zu prüfen:

- [ ] USK-Einstufung (Vorschlag USK 6) und Hinweis im Spiel.
- [ ] Format `truegames.progress` v1: Dateien im Repo `truegames-catalog` noch nicht gepusht.
- [ ] Schrift mit Buchcharakter unter OFL (Auswahl in M5).
