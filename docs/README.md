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
- M1 Kampf-Prototyp, M2 Kapitel 1, M3 Inhalte, M4 Kapitel 2 und 3 und M5 täglicher Streifzug, Ton, Anleitung und Info, M6 katalogreif gebaut (22.12.2026).
- Der Inhaber hat die Festlegungen aus M3 bis M6 am 23.12.2026 bestätigt (spiel.md).

## Offene Punkte

- [ ] Testen: 3 bis 5 Personen spielen Kapitel 1 auf dem Handy. Leitfaden und Bogen: `test-mit-personen.md`.
- [ ] Balance (Stand 0.12.0, Zahlen in spiel.md): Einsteiger mit dem Huscher in der Schenke bei 52 % (andere 18–23 %). Knopfträger beim Planer in Schenke und Krämerladen bei 88–89 % (Ziel in Kapitel 1 bis 85 %). Stufe 10 in Kapitel 2 und 3 unter 5 %. Ausfall setzt der Planer fast nie ein. Nach Tests mit Personen erneut prüfen.
- [x] Hosting unter https://deswuerfelswege.byoernn.workers.dev/ (22.12.2026, siehe betrieb.md).
- [x] Katalog-Eintrag: PR #6 an `truegames-catalog`, gemergt am 23.12.2026.
- [ ] Klänge auf echten Geräten anhören (Lautstärke, Wirkung).
- [x] Diagnosemodus aus `truegames-core` eingebaut (0.7.0, siehe betrieb.md).

- [ ] Markenrecherche für „Des Würfels Wege“ und „Kleiner Wurf“ bei DPMA und EUIPO (Klassen 9 und 41) durch den Inhaber.
- [x] Ideen-Dokument ohne Rangliste angepasst (Freigabe des Inhabers, umgesetzt von der Eltern-Session am 23.12.2026).

Später zu prüfen:

