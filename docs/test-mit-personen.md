# Test mit Personen

Stand: 23.12.2026, Version 0.7.12. Dieser Leitfaden gilt für den offenen Punkt „Testen: 3 bis 5 Personen spielen Kapitel 1 auf dem Handy“ (`docs/README.md`).

## Ziel

Der Test beantwortet 4 Fragen, die keine Simulation beantwortet:

1. Versteht eine neue Person das Spiel ohne Hilfe?
2. Machen Ziehen und Planen mit einer Hand Spaß?
3. Welche Kniffe setzen Personen ein, und welche nicht?
4. Wie gut gelingen Kapitel 1 und Kapitel 2 mit jeder Rolle?

## Vorbereitung

- Jede Person nutzt ihr eigenes Handy. Mindestens ein Android-Gerät öffnet das Spiel in der TrueGames-App.
- Die Person öffnet https://deswuerfelswege.byoernn.workers.dev/ oder das Spiel im Katalog der App.
- Die Hinweise bleiben an. Die Person bekommt keine Erklärung vor dem Spiel.
- Optional: „Info und Einstellungen“ → Knopf „Diagnose (zur Fehlersuche)“. Danach steht die Lauf-ID im Band oben („Diagnose aktiv · …“). Die Diagnose sendet keine Spielstände und keine Namen.

## Ablauf (etwa 30 Minuten pro Person)

| Schritt | Aufgabe für die Person | Du beobachtest |
| --- | --- | --- |
| 1 | „Spiel einen Streifzug in der Schenke.“ (Rolle frei) | Wo zögert die Person? Wo tippt sie falsch? Liest sie die Hinweise? |
| 2 | „Spiel noch einen Streifzug mit einer anderen Rolle.“ | Nutzt sie Kniffe? Spart sie den Beutel an? |
| 3 | Wenn Zeit bleibt: „Versuch den Krämerladen.“ | Wo scheitert sie? An welchem Gegner? |

Greif nicht ein. Wenn die Person nach 1 Minute nicht weiterkommt, darfst du helfen. Notiere die Stelle.

## Fragen nach dem Spiel

1. Was hat dir Spaß gemacht? Was hat genervt?
2. Hast du verstanden, was die Gegner im nächsten Zug tun?
3. Ziehen oder Tippen: Was hast du benutzt? War etwas zu klein?
4. Welche Kniffe hast du benutzt? Gab es einen Kniff, der sich nie gelohnt hat?
5. War der Beutel zu langsam, zu schnell oder richtig?
6. War ein Kampf zu lang oder unfair?
7. Würdest du morgen den täglichen Streifzug spielen?

## Bogen pro Person

| Feld | Eintrag |
| --- | --- |
| Gerät und Browser oder App | |
| Erfahrung mit Spielen (keine / etwas / viel) | |
| Streifzug 1: Rolle, Ergebnis, Abschnitt beim Ende | |
| Streifzug 2: Rolle, Ergebnis, Abschnitt beim Ende | |
| Benutzte Kniffe | |
| Stellen mit Zögern oder Fehlbedienung | |
| Antworten auf die Fragen 1 bis 7 | |
| Lauf-ID der Diagnose (falls an) | |

## Auswertung

Schick die Bögen und die Lauf-IDs an Claude. Claude wertet sie mit den Diagnose-Daten aus und schlägt Änderungen vor. Diese Punkte warten auf das Ergebnis (`docs/README.md`, Punkt „Balance“):

- Huscher im Krämerladen: Simulation 53 %, andere Rollen 67 bis 73 %.
- Ausfall (10), Schattensprung (9) und Bittertee (6): Lohnen sie sich?
- Kamille (7) und Brotkrume (10): Sind sie zu stark?
- Knopfträger in der Schenke: Simulation 87 %, Ziel höchstens 85 %.
