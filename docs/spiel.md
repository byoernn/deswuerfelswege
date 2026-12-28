# Des Würfels Wege: Kleiner Wurf – Spielbeschreibung

Stand: 22.12.2026 · Status: abgenommen (M0) am 22.12.2026; M1 bis M4 gebaut; Markenrecherche offen · Schreibregeln: [schreibregeln.md](schreibregeln.md)

„Des Würfels Wege“ ist eine App für rundenbasierte Würfel-Abenteuer. Die erste Geschichte heißt „Kleiner Wurf“. Sie ist ein Würfel-Abenteuer für eine Hand im Hochformat. Du spielst ein kleines Tier, das im Lager einer Schenke wohnt und auf Streifzüge durch eine mittelalterliche Stadt geht. In jedem Zug würfelst du fünf Würfel und ziehst jeden mit dem Daumen auf ein Aktionsfeld. Gegner zeigen vorher, was sie vorhaben. Ein Streifzug dauert 10 bis 15 Minuten.

Das Spiel ist ein offline spielbares Web-Spiel ohne Werbung, ohne Käufe, ohne Tracking und ohne Server. Alle Inhalte sind von Anfang an spielbar.

Diese Datei beschreibt das Spiel. Die Architektur steht in [architektur.md](architektur.md).

Quellen: Ideen-Dokument „TrueGames Spielideen“ (Abschnitt D), Antworten des Inhabers vom 22.12.2026, Repo `truegames-core`, Repo `kaesekaestchen` als Vorbild, Kuratierungsregeln in `truegames-catalog/CONTRIBUTING.md`.

### Entscheidungen des Inhabers vom 22.12.2026

| Frage | Entscheidung |
| --- | --- |
| Thema | Ein kleines Tier in einer mittelalterlichen Stadt. Kapitel an verschiedenen Orten: Laden, Jahrmarkt, Uhrturm, Kanalisation, Schloss, Schatzkammer und mehr. Zuhause ist ein Lager in einer Schenke. |
| Rangliste | Keine. Das Spiel braucht keinen Server und keine Anmeldung. |
| Freischalten | Keine freispielbaren Inhalte. Alle Rollen, Seiten, Fundstücke und Kapitel sind von Anfang an da. |
| Figur | Eine junge Ratte namens „Pip“ |
| Umfang Version 1 | Kapitel 1 bis 3, 4 Rollen, 16 Seitenarten, 37 Fundstücke |
| Weitere Vorschläge | Am 22.12.2026 alle angenommen: Schreibweise, „Kniff“ statt „Zauber“, täglicher Streifzug ohne Rangliste, Rückgängig im normalen Streifzug, erzeugte Klänge ohne Musik, deutscher Name auch im Englischen |
| Name | App „Des Würfels Wege“, erste Geschichte „Kleiner Wurf“. Später kommen weitere Geschichten mit demselben Spielprinzip in die App. Der erste Vorschlag „Diceventure“ ist verworfen, weil „DiceVenture Dungeon“ angekündigt ist. |

## 1. Thema, Name und Ton

### Die Welt

Eine kleine Stadt im Mittelalter, aus der Sicht eines Tiers so groß wie ein Daumen. Ein Fass ist ein Turm, eine Treppe ist ein Gebirge, eine Katze ist ein Ungeheuer. Menschen sind nur Schuhe, Schürzen und Stimmen. Die Figur kämpft nie gegen Menschen, sondern gegen Tiere, Ungeziefer und Mechanik: Fallen, Zahnräder, Aufziehfiguren.

**Zuhause: das Lager der Schenke „Zum Krummen Krug“.** Zwischen Säcken und Fässern hat die Figur ihr Nest. Von hier startet jeder Streifzug. Das Lager zeigt die Stadtkarte, das Logbuch und ein Regal mit Andenken von besiegten Wächtern.

**Die Figur:** eine junge Ratte namens „Pip“ (entschieden am 22.12.2026). Im Englischen heißt „pip“ auch das Auge eines Würfels.

### Kapitel

Ein Kapitel ist ein Ort der Stadt mit eigenen Gegnern, eigener Farbe und einem Endwächter. Jedes Kapitel hat 3 Abschnitte. Ein Streifzug führt durch genau ein Kapitel.

| Nr. | Kapitel | Abschnitte | Endwächter | Version |
| --- | --- | --- | --- | --- |
| 1 | Die Schenke | Lager, Küche, Schankraum | Mauz, die Schankkatze | 1 |
| 2 | Der Krämerladen | Hinterhof, Regale, Ladentisch | Der Wachhund | 1 |
| 3 | Die Kanalisation | Abfluss, Tunnel, Zisterne | Die alte Kröte | 1 |
| 4 | Der Jahrmarkt | Wiese, Zelte, Bühne | Der Gaukler-Affe | später |
| 5 | Der Uhrturm | Treppe, Uhrwerk, Glockenstube | Der Turmfalke | später |
| 6 | Das Schloss | Mauer, Küche, Rittersaal | Der Schlosshund | später |
| 7 | Die Schatzkammer | Gewölbe, Truhen, Thron | Die Elster | später |

Kapitel 1 ist die Einführung. Alle Kapitel sind sofort wählbar. Die Stadtkarte zeigt die empfohlene Reihenfolge und wie schwer jedes Kapitel ist.

Beim Jahrmarkt gilt: keine Glücksbuden mit Einsatz, keine Lose, keine Spielautomaten. Die USK berücksichtigt glücksspielähnliche Elemente bei der Einstufung (prüfen). Würfel sind im Spiel Werkzeuge, keine Wetten.

### Ton und Grenzen

- Märchenhaft und leicht komisch, nie düster. Gegner werden nicht getötet: Sie fliehen, schlafen ein oder bleiben in ihrer eigenen Falle hängen. Kein Blut.
- Humor über kleine Szenen, zum Beispiel eine Spinne, die nach dem Kampf beleidigt ihr Netz neu webt.
- Abgrenzung: Das Pen-and-Paper-Rollenspiel „Ratten!“ hat ein ähnliches Grundbild (kleine Tiere in der Menschenwelt). Das Spiel übernimmt daraus keine Namen, Figuren, Orte, Texte oder Regeln.

### Verworfener Name „Diceventure“: Prüfung

Websuche vom 22.12.2026. Sie ersetzt keine Markenrecherche. Vor der Veröffentlichung muss der Inhaber den Namen im DPMAregister und bei der EUIPO (eSearch plus) in den Klassen 9 und 41 prüfen (prüfen).

| Fund | Art | Bewertung |
| --- | --- | --- |
| „DiceVenture Dungeon“ auf Steam | Roguelike mit Würfelaufbau, angekündigt für Q3 2026 | **Hohes Risiko:** gleiche Gattung, fast gleicher Name. Wenn dafür eine Marke angemeldet ist, ist „Diceventure“ kaum nutzbar. |
| „Diceventure“ auf itch.io | Kostenloses Spiel aus einer Game Jam 2024, Brettspiel und Laufsimulation | Geringes Risiko, aber gleicher Name |
| „Dice Ventures“ auf itch.io | Kleines Würfelspiel | Ähnlicher Name |
| „Dice Adventures Roguelike Game“ im App Store | Roguelike mit Karten und Würfeln | Ähnlicher Name, gleiche Gattung |

Quellen, abgerufen am 22.12.2026: [DiceVenture Dungeon auf Steam](https://store.steampowered.com/app/4850560), [Diceventure auf itch.io](https://secresteyn.itch.io/diceventure), [Dice Ventures auf itch.io](https://vanvhaal.itch.io/dice-ventures), [Dice Adventures im App Store](https://apps.apple.com/app/id1626616965).

### Name: Des Würfels Wege · Kleiner Wurf

Entscheidung des Inhabers vom 22.12.2026: Die App heißt **„Des Würfels Wege“**, die erste Geschichte **„Kleiner Wurf“**. Vollständiger Titel: „Des Würfels Wege: Kleiner Wurf“.

- Schreibweise: „Des Würfels Wege“ mit Leerzeichen im Titel. Die Form ohne Leerzeichen („DesWürfelsWege“) dient als Logo.
- Technische Namen ohne Umlaute und Leerzeichen: Repo und `id` `deswuerfelswege`, Präfix im `localStorage` `dww`.
- Englisch: Der Name bleibt deutsch. Die Geschichte heißt auf Englisch „Little Roll“ (Entscheidung des Inhabers vom 23.12.2026, nach Websuche: „Paths of the Die“ frei, „Dicewayfarer“ und „DicePath“ ähnlich). Untertitel im Katalog: „A dice adventure“.
- Websuche vom 22.12.2026: Kein Spiel und keine App mit dem Namen „Des Würfels Wege“ gefunden. Ebenso nichts zu „Kleiner Wurf“.
- Vor der Veröffentlichung muss der Inhaber beide Namen im DPMAregister und bei der EUIPO in den Klassen 9 und 41 prüfen (prüfen).

### Untersuchte Namen für die App

Der Inhaber will später weitere Geschichten mit demselben Spielprinzip in dieser App spielbar machen. Darum braucht die App einen neutralen Namen. Die erste Geschichte mit Pip bekommt einen eigenen Titel. Muster: „<App-Name>: <Geschichte>“.

| App-Name | Idee | Ergebnis der Websuche | Bewertung |
| --- | --- | --- | --- |
| Würfelwege | Jede Geschichte ist ein Weg, jeder Streifzug folgt Wegen mit Abzweigungen | Kein Spiel und keine App gefunden | Klar, deutsch, passt zu jeder Welt |
| **Würfelsagen** | Jede Geschichte ist eine Sage | Nichts gefunden | Klingt nach Erzählung; „sagen“ ist auch ein Verb |
| **Wurfweite** | Wie weit kommst du mit deinem Wurf? | Nichts gefunden | Elegant, aber das Wort ist aus dem Sport bekannt |
| Rollventure | Nah an „Diceventure“, englisch | Kein Spiel mit genau diesem Namen; ähnlich das Jam-Spiel „GGJ26: Rolldventure“ (itch.io, Würfelkampf) | Nah an zwei anderen Titeln |
| Würfelmärchen | Märchenhafte Geschichten | Kein Spiel; „Märchenwürfel“ und Geschichtenwürfel sind verbreitete Erzählspiele | Verwechslung mit Erzählwürfeln |
| Würfelwelten | Viele Welten | Abgeraten: Brettspiel „Würfelwelten“ von Feuerland (2021) | – |
| Dicefolk | – | Abgeraten: Steam-Spiel „Dicefolk“ (2024), Würfel-Roguelike | – |
| „Pip“ im App-Namen | – | Abgeraten: „Pip My Dice“ (Roguelite mit eigenen Würfeln), „Pip - RPG Dice“ | – |
| „Tavern“ im App-Namen | – | Abgeraten: „Dice Tavern: Farkle Roguelike“ (Steam, mittelalterliche Taverne) | – |

„Kleiner Wurf“ meint einen Würfelwurf und den Wurf junger Ratten.

Quellen, abgerufen am 22.12.2026: [GGJ26: Rolldventure](https://stackedboxes.itch.io/ggj26-rolldventure), [Würfelwelten bei Feuerland](https://www.wellplayed.ch/products/wurfelwelten-de), [Dicefolk auf Steam](https://store.steampowered.com/app/1996430/), [Pip My Dice bei Rogueliker](https://rogueliker.com/pip-my-dice-impressions/), [Pip - RPG Dice](https://apps.apple.com/app/id298751953), [Tumble Tavern auf Steam](https://store.steampowered.com/app/5163190/).

### Mehrere Geschichten in einer App

- Eine **Geschichte** ist eine eigene Welt mit Figur, Zuhause, Kapiteln, Gegnern, Rollen, Seiten und Fundstücken. Die Regeln aus Kapitel 3 und 4 gelten für alle Geschichten.
- Jede Geschichte liegt als eigener Inhaltsordner vor: `src/content/<geschichte>/`. Ein Test prüft jede Geschichte gegen dasselbe Schema.
- Der Startbildschirm der App zeigt die Geschichten. Version 1 hat nur „Kleiner Wurf“ und öffnet sie direkt.
- Eine Geschichte darf eigene Seitenarten, Absichten oder Kniffe mitbringen. Sie müssen im Regelmodul als allgemeine Bausteine stehen, nicht als Sonderfall einer Geschichte.

## 2. Kernschleife

### Ein Streifzug

1. **Lager:** „Spielen“ startet mit der letzten Wahl, beim ersten Mal direkt im ersten Kampf (Schenke, Nadelfechter). Oder Kapitel, Rolle und Schwierigkeit wählen. Der Würfelsatz der Rolle ist fertig.
2. **Karte:** Ein Abschnitt zeigt einen Weg von unten nach oben mit 2 bis 3 Abzweigungen. Du wählst den nächsten Knoten.
3. **Knoten:** Kampf, Elite-Kampf, Werkbank, Vorratsstelle oder Ereignis. Im ersten Kampf steht immer ein Gegner vor der Figur.
4. **Belohnung:** Nach einem Kampf wählst du 1 von 3 Würfelseiten und klebst sie auf einen Würfel. Oder du lässt sie liegen und bekommst 3 Leben.
5. **Wächter:** Am Ende jedes Abschnitts wartet ein Wächter. Danach heilt die Figur 30 % ihrer Leben.
6. **Ende:** Nach dem Endwächter im dritten Abschnitt ist das Kapitel sofort geschafft, ohne weitere Seite zur Wahl. Wenn die Leben auf 0 fallen, flieht die Figur ins Lager. Der Streifzug ist dann vorbei.

### Umfang und Zeit

| Teil | Anzahl pro Streifzug | Zeit je Teil | Summe |
| --- | --- | --- | --- |
| Normale Kämpfe | etwa 5 | 60 bis 80 s (3 bis 5 Züge) | 6 min |
| Elite-Kampf | 0 bis 2 | 2 min | 2 min |
| Wächter | 3 | 2 min (5 bis 8 Züge) | 6 min |
| Werkbank, Vorratsstelle, Ereignis | etwa 4 | 15 bis 30 s | 1,5 min |
| **Streifzug** | 3 Abschnitte mit je 4 Knoten und 1 Wächter | | **11 bis 15 min** |

Ein Zug dauert etwa 15 s. Ziel: Median höchstens 70 Züge pro geschafftem Streifzug.

### Modi

| Modus | Startwert | Besonderheit |
| --- | --- | --- |
| Streifzug | zufällig | Kapitel, Rolle und Schwierigkeit frei wählbar |
| Täglicher Streifzug | aus dem Datum, auf allen Geräten gleich | Kapitel, Rolle und Regel des Tages fest; Tagesbericht zum Teilen |
| Übung | zufällig | Rückgängig erlaubt, zählt nicht für Zahlen und Erfolge |

## 3. Kampf

### Spielfeld

- Die Arena hat **3 Spalten**: links, Mitte, rechts.
- Jede Spalte hat höchstens einen Gegner. Ein großer Gegner belegt 2 oder 3 Spalten.
- Die Figur steht unten in einer Spalte. Sie greift immer den Gegner in ihrer Spalte an.
- Unter der Arena liegt die **Würfelschale** mit 5 Würfeln. Darunter liegen die 4 **Aktionsfelder** in der Daumenzone.

### Ablauf eines Zugs

1. Das Spiel würfelt alle 5 Würfel. Jeder Gegner zeigt seine **Absicht** für diesen Zug.
2. Du ziehst Würfel auf Aktionsfelder. Jeder Würfel wirkt sofort beim Loslassen. Die Reihenfolge zählt: erst bewegen, dann angreifen.
3. **Neu würfeln:** Einmal pro Zug würfelst du alle Würfel neu, die noch in der Schale liegen. Abgelegte Würfel bleiben liegen.
4. Du beendest den Zug. Würfel, die noch in der Schale liegen, verfallen.
5. Die Gegner handeln von links nach rechts nach ihrer Absicht.
6. Gift wirkt. Deine Deckung verfällt. Der nächste Zug beginnt.

Ein Kampf ist gewonnen, wenn kein Gegner mehr steht.

### Die vier Aktionsfelder

| Feld | Bild im Spiel | Wirkung | Wofür gut |
| --- | --- | --- | --- |
| Angriff | Nähnadel | Schaden in Höhe der Augen am Gegner in deiner Spalte. Ohne Gegner in der Spalte nimmt das Feld keinen Würfel an. | hohe Würfel |
| Deckung | Fingerhut | Deckung in Höhe der Augen. Deckung fängt Schaden ab und verfällt am Ende des Gegnerzugs. | hohe Würfel |
| Bewegung | Pfoten | Die Figur huscht 1 Spalte nach links oder rechts. Ab 5 Augen darf sie 2 Spalten weit. Das Feld hat 3 Ziele, eins pro Spalte. Das Ziel in der Spalte der Figur ist gesperrt. | niedrige Würfel |
| Kniff | Beutel | Die Augen füllen den Beutel. Ist er voll genug, tippst du einen Kniff der Rolle an. Der Inhalt bleibt bis zum Kampfende, höchstens 20. | alle Würfel, vor allem Reste |

„Kniff“ ersetzt den „Zauber“ aus dem Ideen-Dokument. Die Figur zaubert nicht, sie nutzt Tricks und Fundsachen: Pfeffer werfen, einen Krümel als Köder legen, eine Kerze umstoßen.

So hat jede Augenzahl einen Nutzen: Einsen und Zweien bewegen oder füllen den Beutel, Fünfen und Sechsen greifen an oder decken.

### Absichten der Gegner

Jeder Gegner zeigt über sich ein Symbol mit Zahl. Zwischen Gegnern und Figur steht je Spalte die Summe des Schadens, der dort droht. Die Absicht steht fest, bevor du würfelst. Das Spiel zeigt sie nie nur über Farbe.

| Absicht | Symbol | Wirkung |
| --- | --- | --- |
| Schlag N | Kralle | N Schaden in der eigenen Spalte. Ausweichen möglich. |
| Zielen N | Auge | N Schaden dort, wo die Figur am Zugende steht. Nur Deckung hilft. |
| Fegen N | Welle | N Schaden in allen Spalten. |
| Seitenhieb N | Doppelpfeil | N Schaden in den Nachbarspalten, nicht in der eigenen. |
| Hieb N | Krallenbogen | N Schaden nur in den markierten Spalten des Gegners. Ausweichen möglich. Nur Endwächter. |
| Panzern N | Schild | Der Gegner bekommt N Deckung bis zu seinem nächsten Zug. |
| Lauern | Sanduhr | Nichts. Der nächste Angriff macht doppelten Schaden. |
| Rufen | Glocke | Ein neuer Gegner erscheint in einer zufälligen freien Spalte. Ohne freie Spalte passiert nichts. |
| Wechseln | Pfeile | Der Gegner rückt 1 Spalte auf die Figur zu und tauscht mit einem schmalen Nachbarn. Breite Gegner wechseln nie. |
| Kleben | Tropfen | Eine zufällige Würfelseite zählt bis zum Kampfende als „Leer“. Der Würfelsatz selbst bleibt gleich. |
| Stibitzen N | Hand | Der Beutel verliert N. |
| Gift N | Tropfen mit Blase | Die Figur bekommt N Gift. Gift macht am Ende des Gegnerzugs Schaden durch die Deckung und sinkt dann um 1. N wächst nicht mit dem Abschnitt. Kamille heilt es. |
| Netz | Netz | Im nächsten Zug ist 1 Würfel gefangen und lässt sich nur auf Bewegung legen. |

Jeder Gegner hat ein **Muster**: eine feste Folge von Absichten oder eine gewichtete Auswahl. Der Zufall dafür kommt aus dem Startwert (Kapitel 9). Langes Drücken auf einen Gegner zeigt sein Muster als kurzen Text.

### Beispiel

Die Katze in der Mitte zeigt „Schlag 9“. Links hängt eine Spinne mit 5 Leben und „Zielen 3“. Du würfelst 1, 2, 4, 6, 6. Die 1 auf Bewegung links bringt die Figur zur Spinne. Eine 6 auf Angriff verscheucht sie. Die andere 6 auf Deckung fängt den Rest. Die 2 und die 4 füllen den Beutel. Der „Schlag 9“ der Katze geht ins Leere, weil die Figur nicht mehr in der Mitte steht.

## 4. Würfel und Würfelseiten

### Würfelsatz

- Du hast immer **5 Würfel** mit je **6 Seiten**. Zusammen sind das 30 Seiten.
- Die Seiten sind der eigentliche Aufbau. Sie ersetzen das Kartendeck anderer Roguelites.
- Jede Rolle startet mit einem eigenen Würfelsatz (Kapitel 6).
- Im Spiel sind die Würfel geschnitzte Holzwürfel. Neue Seiten sind aufgeklebte Plättchen aus Wachs, Knopf, Münze oder Siegel.
- Langes Drücken auf einen Würfel zeigt seine 6 Seiten.

### Seitenarten

Jede Seite hat eine Augenzahl von 0 bis 6 und optional eine Art. Eine Seite ohne Art ist eine Zahlseite.

| Art | Wirkung | Seltenheit |
| --- | --- | --- |
| Zahl | Nur Augen | gewöhnlich |
| Gift | Auf Angriff: Das Ziel bekommt zusätzlich Gift in Höhe der Augen. Gift macht am Ende des Gegnerzugs Schaden in seiner Höhe und sinkt dann um 1. Gift geht durch die Deckung des Gegners. | gewöhnlich |
| Doppelt | Der Würfel wirkt zweimal auf demselben Feld. | selten |
| Spiegel | Übernimmt die Augen des zuletzt abgelegten Würfels in diesem Zug. Als erster Würfel zählt er 1. | selten |
| Funke | Auf Kniff zählen die Augen doppelt. | gewöhnlich |
| Fegen | Auf Angriff trifft der Würfel alle Spalten mit der Hälfte der Augen, aufgerundet. | selten |
| Anker | Auf Deckung bleibt diese Deckung einen Zug länger. | gewöhnlich |
| Sprung | Auf Bewegung erreicht die Figur jede Spalte. Auf anderen Feldern zählt er seine Augen. | gewöhnlich |
| Flicken | Auf Deckung heilt er Leben in Höhe der Augen statt Deckung zu geben. | selten |
| Kette | Jeder weitere Würfel in diesem Zug zählt 1 Auge mehr. | besonders |
| Echo | Nach dem Ablegen kommt der Würfel einmal neu gewürfelt in die Schale zurück. | besonders |
| Joker | Beim Ablegen wählst du die Augen von 1 bis 6. | besonders |
| Schwarm | 1 Auge mehr für jede weitere Schwarm-Seite im ganzen Würfelsatz, höchstens 5. | selten |
| Stachel | Auf Angriff kommt die Hälfte der Deckung dazu, höchstens 8. Die Deckung bleibt. | selten |
| Sud | Auf Angriff kommt das Gift des Ziels dazu, höchstens 6. Das Gift bleibt. | selten |
| Fährte | Auf Angriff und Deckung 2 Augen mehr für jede weitere Spalte, in der die Figur in diesem Zug war. | selten |
| Leer | 0 Augen. Entsteht durch „Kleben“. Nur auf Bewegung oder Kniff nutzbar. | – |

Das Spiel hat 16 Seitenarten, seit 0.15.0 mit Schwarm, Stachel, Sud und Fährte. Alle sind von Anfang an im Pool. Neue Arten kommen später als Inhalt dazu, ohne die Regeln zu ändern.

### Seiten bekommen und ändern

| Ort | Möglichkeit |
| --- | --- |
| Nach einem Kampf | Wähle 1 von 3 Seiten und klebe sie auf eine Seite eines Würfels. Oder lass sie liegen und heile 3 Leben. |
| Nach einem Elite-Kampf | 4 Seiten zur Wahl, dazu ein Fundstück |
| Nach einem Wächter | 3 Seiten zur Wahl, dazu ein Fundstück. Nach dem Endwächter nur das Fundstück. |
| Werkbank | Eine Aktion: Seite um 1 Auge verbessern (höchstens 6), Seite abschleifen und durch eine Zahlseite mit 3 Augen ersetzen, oder zwei Seiten zwischen Würfeln tauschen |
| Ereignis | Kleine Entscheidungen mit Seiten, Leben oder Fundstücken |

So entsteht die Auswahl nach einem Kampf (seit 0.15.0):

- Keine Seitenart kommt in einer Auswahl doppelt vor.
- Arten aus der letzten Auswahl haben nur 0,3-faches Gewicht (`offerWeights.repeat` in `story.json`).
- Arten, die zum Würfelsatz passen, haben doppeltes Gewicht (`offerWeights.match`). Welche Arten zusammenpassen, steht in `faces.json` unter `match`, zum Beispiel Sud zu Gift und Stachel zu Anker.

### Fundstücke

Fundstücke sind dauerhafte Vorteile für einen Streifzug. Im Spiel sind es Dinge, die Menschen verloren haben. Die Figur bekommt ein zufälliges Fundstück nach jedem Elite-Kampf und nach jedem Wächter. Ereignisse geben weitere. Jedes Fundstück gibt es höchstens einmal pro Streifzug.

| Fundstück | Wirkung |
| --- | --- |
| Glasperle | Zweimal neu würfeln pro Zug. |
| Wachstropfen | Netze fangen keine Würfel. |
| Spiegelscherbe | Spiegel-Seiten zählen 1 Auge mehr. |
| Federkiel | Die erste Bewegung in jedem Zug gibt 2 Deckung. |
| Brotkanten | Der Beutel startet jeden Kampf mit 5. |
| Fingerhut | Jeder Kampf beginnt mit 4 Deckung. |
| Rostnagel | Der erste Angriff in jedem Kampf macht 4 Schaden mehr. |
| Käserinde | Nach jedem gewonnenen Kampf 3 Leben. |
| Hosenknopf | 6 Leben mehr. |
| Zuckerkrümel | Vorratsstellen heilen 20 % mehr. |
| Kerzenstummel | Jeder Gegner beginnt den Kampf mit 2 Gift. |
| Nadelöhr | Kniffe kosten 1 weniger. |
| Kupfermünze | Nach Kämpfen 1 Seite mehr zur Wahl. |
| Kieselstein | Würfel mit 1 oder 2 Augen zählen 1 mehr. |
| Giftbeere | Gift-Seiten zählen 1 Auge mehr. |
| Feuerstein | Funke-Seiten zählen 1 Auge mehr. |
| Bleilot | Anker-Seiten zählen 1 Auge mehr. |
| Heuschreckenbein | Jede Bewegung gibt 1 Deckung. |
| Zwirnsfaden | Flicken-Seiten zählen 1 Auge mehr. |
| Kettenglied | Ketten-Seiten zählen 1 Auge mehr. |
| Besenborste | Fegen-Seiten zählen 1 Auge mehr. |
| Schneckenhaus | Echo-Seiten zählen 1 Auge mehr. |
| Würfelbecher | Joker-Seiten zählen 1 Auge mehr. |
| Glasscherbe | Jeder verscheuchte Gegner gibt 3 in den Beutel. |
| Mohnkapsel | Jeder verscheuchte Gegner gibt 2 Leben. |
| Haselnuss | Unter halben Leben gibt jeder Deckungs-Würfel 2 mehr. |
| Zinnlöffel | Angriffe auf Wächter machen 2 Schaden mehr. |
| Apfelkern | Gift macht 1 Schaden mehr. |
| Garnrolle | Der Beutel fasst 5 mehr. |
| Messingschlüssel | An der Werkbank 2 Arbeiten. |
| Schnalle | Jeder Angriffs-Würfel gibt 1 Deckung. |
| Honiglöffel | Heilung über das volle Leben hinaus wird im Kampf zu Deckung. |
| Lederriemen | Die Hälfte des Beutels bleibt für den nächsten Kampf. |
| Kreisel | Der dritte Würfel, der in einem Zug abgelegt wird, zählt 3 Augen mehr. |
| Pfeifenkopf | Flieht ein vergifteter Gegner, zieht sein Gift zum nächsten weiter. |
| Glöckchen | Kostet ein Gegnerzug kein Leben, kommen 2 in den Beutel. |
| Reißzwecke | Wer die Figur angreift und trifft, bekommt 3 Schaden. |

Das Spiel hat 37 Fundstücke. Alle sind von Anfang an im Pool. Ein Fundstück für eine Seitenart, zum Beispiel die Giftbeere, kommt nur, wenn die Art im Würfelsatz ist. Die Werte stehen in `src/content/kleiner-wurf/relics.json`.

### Ereignisse

Ein Ereignis ist ein Knoten auf dem Weg mit 2 oder 3 Wahlen. Ein Ereignis senkt die Leben nie unter 1. Kapitel 1 hat 5 Ereignisse:

| Ereignis | Wahlen |
| --- | --- |
| Eine Krümelspur | Der Spur folgen: −5 Leben, 1 Fundstück · Die Krümel essen: +8 Leben |
| Ein tropfendes Weinfass | Einen Schluck trinken: +4 Leben höchstens, −4 Leben · Die Fliegen verscheuchen: Ein Kampf, danach eine Seite · Weitergehen: Nichts passiert |
| Die Knechte würfeln | Den Würfel stibitzen: −6 Leben, 1 neue Seite · Zuschauen und lernen: 2 zufällige Seiten +1 |
| Eine heruntergebrannte Kerze | Wachs auf die Würfel: 2 Zahlseiten werden Anker · Den Docht anzünden: 2 Zahlseiten werden Funken |
| Das Mauseloch | Tauschen: 1 Fundstück abgeben, 2 bekommen · Plaudern: +25 % Leben |

Die Wahl „Tauschen“ im Mauseloch braucht mindestens 1 Fundstück.

## 5. Gegner und Wächter

Jeder Gegner ist ein Datensatz: Leben, Muster, Eigenschaften, Spaltenbreite. Jedes Kapitel hat etwa 5 Gegner, eine Elite-Variante, 2 Abschnittswächter und einen Endwächter.

| Kapitel | Gegner | Wächter | Besonderheit |
| --- | --- | --- | --- |
| 1 Die Schenke | Kakerlake, Kellerspinne, Weinfliegen-Schwarm, Mausefalle, Holzwurm | Die Fassspinne (Lager), Die Gans (Küche), Mauz, die Schankkatze (3 Spalten) | Lernt Schlag, Zielen, Panzern, Netz. Die Mausefalle bewegt sich nie und „lauert“. |
| 2 Der Krämerladen | Motte, Silberfischchen, Aufziehsoldat, Wollknäuel, Schlagfalle; Elite: Zinnritter | Der Hofhahn (2 Spalten), Das Wiegegewicht (2 Spalten), Bello, der Wachhund (3 Spalten) | Rufen, Stibitzen, Wechseln |
| 3 Die Kanalisation | Egel, Flusskrebs, Schlammaal, Wasserratte, Schnecke; Elite: Panzerschnecke | Der Krebs (2 Spalten), Der Aal-Knoten (2 Spalten), Die alte Kröte (3 Spalten) | Gift auf die Figur, Kleben, Fegen |

Die drei Endwächter belegen alle 3 Spalten. Jeder hat zwei Hiebe, die je 2 Spalten treffen und eine frei lassen (Feld `cols` in `enemies.json`).

Version 1 hat 15 Gegner, 3 Elite-Varianten und 9 Wächter. Das Logbuch zeigt jeden Gegner, sobald er einmal begegnet ist. Das ist eine Sammlung, keine Freischaltung.

## 6. Rollen

Eine Rolle ist die Ausrüstung, mit der die Figur losgeht. Sie bestimmt Leben, Start-Würfelsatz, eine Eigenschaft und 3 Kniffe. Alle 4 Rollen sind von Anfang an wählbar.

| Rolle | Leben | Start-Würfelsatz | Eigenschaft | Kniffe (Kosten) |
| --- | --- | --- | --- | --- |
| Nadelfechter | 32 | 5 Würfel mit Zahlseiten 1–6 | Keine. Gut zum Lernen. | Nadelstich (7): 8 Schaden in einer wählbaren Spalte · Brotkrume (10): 8 Leben · Ausfall (10): nächster Angriff ×3 |
| Knopfträger | 34 | 5 Würfel; auf 2 davon sind die Seiten 1 und 2 Anker mit 3 Augen | 25 % der Deckung bleiben am Zugende | Rempeln (8): Schaden in Höhe der Deckung · Topfdeckel (9): 10 Deckung für 2 Züge · Köder (4): Zielen-Absichten treffen die Mitte |
| Huscher | 28 | 5 Würfel; auf 2 davon ist die Seite 1 ein Sprung | Jede Bewegung gibt 2 Deckung und senkt Gift auf der Figur um 1 | Pfefferkorn (5): alle Absichten −3 in diesem Zug · Wirbel (7): 5 Schaden pro besuchter Spalte an jedem Gegner dort; ein breiter Gegner nimmt ihn pro belegter besuchter Spalte · Schattensprung (9): der nächste Angriff auf die Figur geht daneben |
| Kräuterkundler | 30 | 5 Würfel; auf 2 davon sind die Seiten 2 und 3 Gift mit 2 und 3 Augen | Gift sinkt nur jeden zweiten Zug | Brennnessel (7): 3 Gift auf alle · Kamille (7): 6 Leben, Kleben entfernen · Bittertee (6): Gift auf allen Gegnern verdoppeln |

### Schwierigkeit

Vor jedem Streifzug wählst du eine **Schwierigkeit von 0 bis 10**. Jede Stufe fügt eine Erschwernis hinzu. Die Erschwernisse zählen zusammen. Alle Stufen sind sofort wählbar. Jede Stufe gibt am Ende eines geschafften Kapitels 200 Punkte mehr.

| Stufe | Erschwernis |
| --- | --- |
| 1 | Gegner haben 10 % mehr Leben. |
| 2 | Vorratsstellen heilen 10 % weniger. |
| 3 | Wächter haben 15 % mehr Leben. |
| 4 | Gegner machen 10 % mehr Schaden. |
| 5 | Pip startet mit 4 Leben weniger. |
| 6 | Eine Seite startet als Leer. |
| 7 | Nach Kämpfen 1 Seite weniger zur Wahl. |
| 8 | Gegner haben 10 % mehr Leben. |
| 9 | Nach Wächtern heilt Pip 15 % weniger. |
| 10 | Gegner machen 15 % mehr Schaden. |

## 7. Wiederkehr ohne Freischalten

Grundsatz des Inhabers: Das Spiel braucht keine freispielbaren Inhalte. Es gibt keine Währung, nichts zu kaufen, keine Wartezeiten und nichts Gesperrtes. Der Reiz zum Wiederkommen entsteht anders:

| Antrieb | Wie |
| --- | --- |
| Jeder Würfelsatz ist anders | Zufällige Seiten, Fundstücke und Wege ergeben in jedem Streifzug einen neuen Aufbau. |
| Kapitel | Jedes Kapitel hat eigene Gegner und Wächter. Die Stadtkarte zeigt, welche Kapitel geschafft sind und auf welcher Schwierigkeit. |
| Rollen | 4 Rollen spielen sich deutlich anders. |
| Schwierigkeit | Stufen 0 bis 10 als eigene Herausforderung |
| Täglicher Streifzug | Jeden Tag ein neuer, für alle gleicher Streifzug zum Vergleichen mit Freunden |
| Andenken | Für jeden besiegten Wächter steht ein Andenken im Regal im Lager, zum Beispiel ein Katzenhaar oder eine Gänsefeder. Nur Schmuck, kein Vorteil. |
| Logbuch | Gegner, Seiten und Fundstücke, die dir begegnet sind, mit kurzem Text |

## 8. Balancing

### Ansatz

1. **Datentabellen:** Gegner, Seiten, Fundstücke, Rollen und Schwierigkeitsstufen liegen als JSON in `src/content/`. Werte stehen nie im Code.
2. **Bot:** Ein Bot spielt mit denselben Regeln wie die Oberfläche. Er hat zwei Stufen: „Einsteiger“ (legt Würfel nach einfachen Regeln) und „Planer“ (probiert alle Reihenfolgen der 5 Würfel und bewertet den Ausgang des Gegnerzugs).
3. **Simulation:** `tools/sim.mjs` spielt in Node tausende Streifzüge und schreibt eine Tabelle: Erfolgsquote pro Kapitel, Rolle und Schwierigkeit, Züge pro Kampf, Schaden pro Gegner, Wahlquote jeder Seite.
4. **Grenzen im Test:** Die Simulation läuft in der CI mit 2.000 Streifzügen. Sie schlägt fehl, wenn ein Wert die Zielspanne verlässt.

### Zielwerte

| Messwert | Zielspanne |
| --- | --- |
| Erfolgsquote Planer, Kapitel 1, Schwierigkeit 0 | 70 % bis 85 % |
| Erfolgsquote Planer, Kapitel 3, Schwierigkeit 0 | 45 % bis 65 % |
| Erfolgsquote Einsteiger, Kapitel 1, Schwierigkeit 0 | 20 % bis 40 % |
| Erfolgsquote Planer, Schwierigkeit 10 | 5 % bis 20 % |
| Züge pro normalem Kampf (Median) | 3 bis 5 |
| Züge pro Wächter (Median) | 5 bis 8 |
| Züge pro geschafftem Streifzug (Median) | höchstens 70 |
| Wahlquote einer Seitenart | 5 % bis 40 %, sonst ist sie zu schwach oder zu stark |
| Unterschied der Erfolgsquote zwischen Rollen | höchstens 15 Prozentpunkte |

### Faustregeln

- 5 Würfel bringen im Schnitt 17,5 Augen pro Zug. Ein normaler Gegner in Kapitel 1 hat 12 bis 20 Leben und macht 4 bis 8 Schaden.
- Innerhalb eines Kapitels hebt jeder Abschnitt Leben und Schaden der Gegner um etwa 35 %.
- Spätere Kapitel starten etwa 15 % stärker als das vorige.
- Eine neue Seitenart muss in der Simulation die Zielspanne der Wahlquote erreichen, bevor sie ins Spiel kommt.

## 9. Täglicher Streifzug

- Jeden Tag gibt es einen Streifzug, der für alle gleich ist. Der Tag wechselt um 00:00 UTC.
- Startwert: die ersten 32 Bit von SHA-256 über `"daily:" + Datum` (Format `JJJJ-MM-TT`). Jedes Gerät berechnet ihn ohne Netz.
- Fest für alle: Kapitel des Tages, Rolle des Tages, Schwierigkeit 0, 3 Leben mehr als Proviant (`life` in `dailies.json`), ein Start-Fundstück und eine Regel des Tages, zum Beispiel „Rückenwind: Bewegung gibt 1 Deckung“.
- Karte, Gegner, Absichten, Belohnungen und Würfe hängen nur vom Startwert und vom Fortschritt ab, nicht von der Zahl deiner Züge. Wer im 3. Kampf im 2. Zug neu würfelt, bekommt dieselbe Seitenfolge wie alle anderen an dieser Stelle.
- Nur der erste Versuch zählt für den Tagesbericht. Weitere Versuche am selben Tag sind Übung.
- Kein Rückgängig im täglichen Streifzug.

**Tagesbericht:** Am Ende zeigt das Spiel einen kurzen Text zum Teilen, zum Beispiel „Des Würfels Wege · Kleiner Wurf · 22.12.2026 · Die Schenke · 12/15 · 4.120 Punkte“ und eine Zeile aus Symbolen für jeden Knoten. Das Teilen läuft über die Teilen-Funktion des Geräts oder die Zwischenablage. Es gibt keinen Link und keine Daten an einen Server.

### Punkte

| Teil | Punkte |
| --- | --- |
| Jeder erreichte Knoten | 100 |
| Jeder besiegte Wächter | 500 |
| Kapitel geschafft | 1.000 |
| Leben am Ende | 10 pro Punkt |
| Züge unter 70 | 5 pro Zug |

Punkte gibt es auch im normalen Streifzug. Das Lager zeigt die besten Punkte pro Kapitel.

## 10. Bildschirme und Touch-Bedienung

Das Spiel ist eine Seite mit Hash-Routen, wie Käsekästchen.

| Bildschirm | Route | Inhalt |
| --- | --- | --- |
| Lager (Start) | `#/` | Das Nest im Lager als Bild: Stadtkarte an der Wand, Logbuch, Andenken-Regal. Knöpfe: Weiter (laufender Streifzug) oder Spielen · Kapitel und Rolle wählen · Täglicher Streifzug · Anleitung · Info |
| Stadtkarte | `#/karte` | Kapitel mit Schwierigkeit, beste Punkte, geschafft auf Stufe N |
| Aufbruch | `#/aufbruch` | Rolle mit Würfelsatz und Kniffen, Schwierigkeit, Übung an oder aus |
| Weg | `#/zug/weg` | Weg des Abschnitts von unten nach oben; Knoten antippen; oben Leben, Würfelsatz, Fundstücke |
| Kampf | `#/zug/kampf` | Arena, Würfelschale, Aktionsfelder (Layout unten) |
| Belohnung | über dem Kampf | 3 Seiten zur Wahl; dann Würfel und Seite antippen zum Aufkleben, mit Vorschau |
| Werkbank, Ereignis | `#/zug/knoten` | Auswahlknöpfe, große Ziele |
| Ende | `#/zug/ende` | Beginnt oben: Bild, Überschrift, bei Sieg das Andenken; dann Punkte, Knöpfe, Würfelsatz, Fundstücke; „Teilen“ beim täglichen Streifzug |
| Täglicher Streifzug | `#/tag` | Kapitel, Rolle und Regel des Tages, Start, Tagesbericht |
| Logbuch | `#/logbuch` | Gegner, Seiten, Fundstücke, Rollen, Zahlen |
| Anleitung | `#/anleitung` | Geführter erster Kampf im Lager mit Hinweisen, danach Seite mit Regeln |
| Info | `#/info` | Sprache, Ton, Vibration, Linkshänder, Geschwindigkeit, Spielstand sichern, Datenschutz, Diagnose, Altersangabe, Lizenzen, Daten löschen |

### Layout des Kampfs (Hochformat, ab 360 × 640 CSS-Pixel)

```
┌──────────────────────────────┐
│ ♥ 24/32  Deckung 6      ⚙   │  Kopfzeile
│  [Zielen 3]  [Schlag 9]  [ ] │  Absichten über den Gegnern
│   Spinne     Katze           │  Arena, 3 Spalten (ca. 40 % der Höhe)
│   █░ 5       ███░ 14         │  Name und Leben auf einem Schild
│   ▲ Pip                      │
│   (−3)       (−12)     (−3)  │  Gefahr je Spalte, auf dem Boden
├──────────────────────────────┤
│  ⚀  ⚁  ⚃  ⚅  ⚅   [Neu 1×]   │  Würfelschale
├──────────────────────────────┤
│  ANGRIFF     │  DECKUNG      │  Aktionsfelder in der Daumenzone
│ ANGRIFF │ DECKUNG │ KNIFF ▓░ 9 │  (je mind. 72 × 60 px)
│ ◀ links │   Pip   │  rechts ▶  │  Bewegung: 3 Ziele
│     [ Zug beenden  ⟶ ]       │
└──────────────────────────────┘
```

- Alles, was du antippst oder ziehst, liegt in den unteren 60 % des Bildschirms. Die Arena oben zeigt nur an.
- Ausnahme: Kniffe mit Zielspalte. Hier tippst du eine Spalte an. Die Spalten haben dafür unten an der Arena drei große Ziele.
- Option „Linkshänder“ spiegelt die Felder und die Knöpfe.

### Gesten

- **Ziehen:** Finger auf einen Würfel, ziehen, loslassen auf einem Feld. Der Würfel schwebt 40 px über dem Finger, damit du ihn siehst.
- **Vorschau:** Über einem Feld zeigt das Spiel das Ergebnis, zum Beispiel „Katze 14 → 8“. Ein Feld, das den Würfel nicht annimmt, ist grau.
- **Abbrechen:** Loslassen außerhalb der Felder legt den Würfel zurück in die Schale.
- **Tippen als Alternative:** Würfel antippen, dann Feld antippen. Das geht ohne Ziehen und mit Schalterbedienung.
- **Langes Drücken (0,5 s):** auf Würfel zeigt 6 Seiten, auf Gegner nächste Absicht und Muster mit Erklärung, auf Feld die Regel, auf Kniff Wirkung und Kosten. Auf der Tastatur öffnet I dieselbe Karte für das Element mit Fokus. Das Loslassen löst nichts aus.
- **Zug beenden:** Wenn noch Würfel in der Schale liegen, musst du den Knopf 0,4 s halten. So endet kein Zug aus Versehen.
- **Rückgängig:** Im normalen Streifzug und in der Übung den letzten abgelegten Würfel zurücknehmen, solange du in diesem Zug nicht neu gewürfelt hast. Nicht im täglichen Streifzug.

**Technik:** Pointer Events mit `touch-action: none`, wie bei Käsekästchen. Vibration beim Ablegen (10 ms) und zu jedem Treffer, abschaltbar.

### Barrierefreiheit

- Absichten, Seitenarten und Felder haben immer Symbol und Zahl, nie nur Farbe.
- Tastatur: Ziffern 1 bis 5 wählen einen Würfel, Pfeiltasten wählen ein Feld, Enter legt ab, R würfelt neu, E beendet den Zug.
- Screenreader: Eine Live-Region sagt Würfe, Absichten und Ergebnisse an.
- `prefers-reduced-motion` schaltet Animationen ab. Im Kampf bleiben Zahlen, Balken und Klang im selben Takt. Kampfgeschwindigkeit wählbar.

## 11. Speichern

Alles liegt auf dem Gerät. Es gibt keinen Server.

Ein laufender Streifzug ist ein Schnappschuss: Optionen, Startwert, Zugliste. Das Spiel speichert ihn nach jedem Zug. Wenn du die Seite schließt, geht es beim nächsten Start an derselben Stelle weiter.

| Schlüssel | Inhalt |
| --- | --- |
| `dww.v1.run` | Laufender Streifzug (Schnappschuss) |
| `dww.v1.profile` | Streifzüge, Siege, Siege pro Rolle, tägliche Siege, Andenken, Logbuch, beste Punkte und höchste geschaffte Schwierigkeit pro Kapitel, Zeitpunkte der Erfolge (`achieved`) |
| `dww.v1.tips` | Hinweise der Anleitung: an oder aus, gesehene Hinweise |
| `dww.v1.daily` | Letzter Tag, erster Versuch gespielt, Tagesbericht |
| `dww.v1.settings` | Ton, Vibration, Linkshänder, Geschwindigkeit |
| `dww.v1.lang` | Gewählte Sprache |
| `dww.v1.previous` | Rückfallkopie: alle Werte vor dem letzten Einspielen |
| `truegames.progress` | Fortschritt für die TrueGames-App |

**Spielstand sichern:** Unter Info sicherst du den Spielstand als JSON-Datei und spielst ihn auf einem anderen Gerät wieder ein. Das läuft ohne Server.

1. Das Spiel prüft die Datei vollständig. Ist sie beschädigt, ändert es nichts und meldet das.
2. Es zeigt beide Stände in Zahlen und fragt nach.
3. Es legt den jetzigen Stand als Rückfallkopie ab und ersetzt ihn dann. Reicht der Speicher nicht, bleibt der alte Stand.
4. „Vorherigen Stand zurückholen“ tauscht den Stand mit der Rückfallkopie.

**Nicht fortsetzbarer Streifzug:** Ändert eine neue Version die Regeln, passt eine alte Zugliste manchmal nicht mehr. Dann geht es mit dem gespeicherten Zustand weiter. Fehlt er oder ist er beschädigt, erklärt das Lager es und löscht den Streifzug erst nach „Verstanden“. Das Profil bleibt.

### Fortschritt für die TrueGames-App (`truegames.progress` v1)

Das Spiel schreibt `localStorage['truegames.progress']` im Format v1 nach `truegames-catalog/docs/progress.md`. Es schreibt die Datei bei jeder Änderung des Profils ganz neu. Alle 18 Erfolge stehen von Anfang an in der Liste, gesperrte mit `unlockedAt: null`. Die Erfolge stehen in `src/content/kleiner-wurf/achievements.json`, die Titel in `src/i18n/*.json` (`achievement.*`, `stat.*`). Eine echte Datei aus dem Spiel besteht `npm run check-progress` des Katalogs.

| Erfolg (`id`) | Bedingung |
| --- | --- |
| `schenke`, `kraemerladen`, `kanalisation` | Kapitel geschafft |
| `sieg_nadelfechter`, `sieg_knopftraeger`, `sieg_huscher`, `sieg_kraeuterkundler` | Ein Kapitel mit der Rolle geschafft |
| `alle_rollen` | Mit allen 4 Rollen gewonnen |
| `stufe_3`, `stufe_6`, `stufe_10` | Ein Kapitel auf dieser Schwierigkeit geschafft |
| `erstes_andenken`, `alle_andenken` | 1 oder alle 9 Andenken |
| `tagessieg`, `tagessieg_7` | 1 oder 7 tägliche Streifzüge im ersten Versuch gewonnen |
| `alle_gegner`, `alle_fundstuecke` | Logbuch: alle Gegner, alle Fundstücke |
| `streifzuege_50` | 50 Streifzüge |

| Wert (`stats`) | Bedeutung |
| --- | --- |
| `bestScore` | Beste Punkte über alle Kapitel |
| `runs` | Streifzüge ohne Übungen |
| `won` | Geschaffte Kapitel |
| `hardest` | Höchste geschaffte Schwierigkeit |
| `keepsakes` | Andenken im Regal |
| `dailyWon` | Tägliche Siege |
| `tage` | Tägliche Streifzüge / Daily runs |
| `beste_punkte` | Beste Punkte / Best score |

Das Logbuch zeigt alle Erfolge (ab 0.13.0): erreichte mit Datum, offene mit Zwischenstand. Das Ende nennt die Erfolge aus diesem Streifzug. Das Profil merkt sie sich in `fresh`, bis der nächste Streifzug beginnt.

Streifzüge im Modus Übung zählen für keinen Erfolg und keine Zahl. Neue Kapitel bringen neue Erfolge erst mit, wenn sie im Spiel sind.

## 12. Grafik und Ton

- **Stil:** Flache Vektorgrafik als SVG, warm und handgemacht, wie ein Bilderbuch. Dicke, leicht unregelmäßige Kontur. Jede Figur besteht aus höchstens 30 Pfaden.
- **Maßstab:** Die Welt ist riesig. Hintergründe zeigen Dinge in Menschengröße angeschnitten: Fassreifen, Tischbeine, Kerzenständer.
- **Farben pro Kapitel:** Schenke in Holzbraun und Kerzengelb, Krämerladen in Leinen und Kräutergrün, Kanalisation in Schiefergrau und Moos. Alle Paare aus Text und Hintergrund haben mindestens Kontrast 4,5:1.
- **Würfel:** Holzwürfel mit eingebrannten Augen. Seitenarten sind Plättchen mit Symbol. Ein Wurf dauert 300 ms.
- **Animation:** CSS-Transformationen und Web Animations API, kein Spiel-Framework.
- **Ablauf im Kampf:** Eigene Züge zeigen sofort den neuen Stand, die Bewegung läuft daneben. Der Gegnerzug und das Ende eines Kampfs zeigen erst den Ablauf, dann den neuen Stand. Ein Gegner braucht etwa 0,4 s, ein ganzer Gegnerzug bis etwa 2 s, die Flucht eines Wächters 1,25 s. „Schnelle Kämpfe“ halbiert die Zeiten. Ein Tipp oder eine Taste überspringt den Ablauf und löst sonst nichts aus.
- **Schrift:** Fließtext in Atkinson Hyperlegible (400, 700, kursiv), Überschriften und Hauptknöpfe in Fredoka 600. Beide unter OFL, lokal als WOFF2, zusammen etwa 100 KB. Fredoka passt zum Cartoon-Stil; Atkinson ist gut lesbar.
- **Ton:** Kurze Klänge, im Browser mit der Web Audio API erzeugt: Holz klackert, Pfoten tappen. Keine Audiodateien, keine Musik in Version 1. Abschaltbar.
- **Darstellung:** DOM und SVG statt Canvas. Es gibt höchstens 5 Würfel und 3 Gegner.

## 13. Abgrenzung zu bestehenden Spielen

Die Mechaniken dürfen bekannt sein. Name, Figuren, Aussehen und Inhalte sind eigen. Bekannte Vorbilder für einzelne Mechaniken (aus eigener Kenntnis, prüfen):

| Mechanik oder Bild | Bekannt aus | Was hier anders ist |
| --- | --- | --- |
| Würfel auf Felder legen | „Dicey Dungeons“ (Würfel in Ausrüstungskarten) | 4 feste Felder statt Karten, Wirkung sofort beim Ablegen, Spalten und Bewegung |
| Würfelseiten verbessern | „Slice & Dice“ (jede Figur ist ein Würfel) | Eine Figur mit 5 Würfeln, Seiten werden aufgeklebt und getauscht |
| Würfel für Angriff, Schild und Bewegung | „Dicefolk“ (Würfel steuern ein Team von Wesen) | Eine Figur, 4 Felder, Spalten statt Teamreihenfolge |
| Absichten der Gegner zeigen | „Slay the Spire“ | Absichten zielen auf Spalten, Ausweichen durch Bewegung |
| Kleine Tiere in der Menschenwelt | Pen-and-Paper „Ratten!“ und viele Kinderbücher | Eigene Stadt, eigene Figuren, keine Übernahmen |

## 14. Repo, Katalog und Tests

### Repo `deswuerfelswege` (Vorschlag)

```
src/rules/    Regelmodul (rein): Kampf, Würfel, Seiten, Weg, Absichten, Punkte, Zufallsströme
src/content/  Kapitel, Gegner, Seiten, Fundstücke, Rollen, Schwierigkeit, Ereignisse (JSON)
src/plugin/   Plugin für LocalRoom des Kerns (API 1, 1 Sitz)
src/bot/      Bot „Einsteiger“ und „Planer“ für Simulation und Tests
src/ui/       Bildschirme, Kampf, Weg, Lager, Ziehen, Grafik
src/i18n/     de.json, en.json
public/       Schrift (WOFF2), Icons, Service Worker
tools/        sim.mjs (Balancing), serve.mjs (Entwicklung)
docs/         spiel.md (diese Datei), architektur.md (arc42)
test/         Regeln, Inhalte, Plugin, Simulation, E2E
```

### Katalog-Eintrag (Entwurf)

- `title`, `description`, `tags` und `saveInfo` auf Deutsch und Englisch.
- `type: pwa`, `orientation: portrait`, `durationMin: 15`, `offline: true`, `isOwnTitle: true`, `hasDemoOrLite: false`, `truegamesProgress: true`.
- `ageRating.usk: 6` (Vorschlag, prüfen). Ab USK 6 zeigt das Spiel unter Info einen Hinweis zu seinen Inhalten.
- `web.allowedHosts`: nur der Spiel-Host.
- `saveInfo`: „Spielstand nur auf diesem Gerät. Sicherung als Datei möglich.“
- Wenn später Kapitel 4 bis 7 dazukommen, ist das ein Update. Version 1 ist mit 3 Kapiteln vollständig.

### Tests

| Ebene | Was | Werkzeug |
| --- | --- | --- |
| Regeln | Jede Seitenart, jede Absicht, Reihenfolge, Neu würfeln, Spalten, Gift, Ende | `node --test` |
| Bestimmtheit | Gleicher Startwert und gleiche Zugliste ergeben denselben Stand. Gleicher Tag ergibt dieselbe Karte und dieselbe Seitenfolge, unabhängig von der Zahl der Züge. | `node --test` |
| Inhalte | Alle JSON-Dateien passen zum Schema, alle Verweise existieren, alle Texte haben de und en | `node --test` |
| Plugin | Konformitäts-Testkit des Kerns | `truegames-core/testkit` |
| Balancing | 2.000 Streifzüge je Kapitel und Rolle in den Zielspannen aus Kapitel 8 | `tools/sim.mjs` in der CI |
| Sprachen | Gleiche Schlüssel in `de.json` und `en.json`, kein Text im Code | `node --test` |
| End-to-End | Streifzug mit Touch-Emulation auf 360 × 640, Ziehen, Tippen, Fortsetzen nach Neuladen, Spielstand sichern und einspielen | Playwright |
| Fortschritt | `truegames.progress` besteht `tools/check-progress.mjs` | Node |
| Datenschutz und Offline | Keine Anfrage nach dem ersten Laden, keine Cookies, Start ohne Netz | Playwright |

## 15. Meilensteine

1. **M0** Design abgenommen, offene Punkte entschieden. Erledigt am 22.12.2026; die Markenrecherche durch den Inhaber steht noch aus.
2. **M1** Kampf-Prototyp (gebaut am 22.12.2026, Test mit Personen steht aus): Regelmodul Kampf, 5 Würfel, 4 Felder, 3 Spalten, 4 Gegner der Schenke, Rolle Nadelfechter, einfache Grafik. Frage: Machen Ziehen und Planen mit einer Hand Spaß? Test mit 3 bis 5 Personen.
   - Stand: Übungs-Streifzug mit 4 Kämpfen im Lager der Schenke (Kakerlake, Kellerspinne, Mausefalle, Holzwurm). Nach jedem Kampf heilt die Figur 30 %.
   - Unter jeder Spalte zeigt die Arena die **Gefahr**: den Schaden aller Absichten, wenn die Figur dort steht.
   - Bot „Einsteiger“ (2.000 Läufe): gewinnt 96 %, 4,6 Züge pro Kampf, im Schnitt 13 von 32 Leben am Ende. Werte vorläufig, Balancing in M2 und M3.
   - Fragen für den Test: Ist Ziehen oder Tippen angenehmer? Liest man die Absichten und die Gefahr auf einen Blick? Ist der Beutel zu langsam?
3. **M2** Kapitel 1 komplett: Lager als Startbildschirm, Weg, 3 Abschnitte, Belohnungen, Aufkleben, Werkbank, Wächter, Speichern und Fortsetzen. Bot und Simulation. Gebaut am 22.12.2026, Stand siehe unten.
4. **M3** Inhalte: 4 Rollen, 12 Seitenarten, etwa 30 Fundstücke, Ereignisse, Schwierigkeit 0 bis 10, Logbuch, Andenken. Balancing in den Zielspannen. Gebaut am 22.12.2026, Stand siehe unten.
5. **M4** Kapitel 2 und 3: Krämerladen und Kanalisation mit Gegnern und Wächtern. Stadtkarte. Gebaut am 22.12.2026, Stand siehe unten.
6. **M5** Täglicher Streifzug, Aussehen, Ton, Anleitung, Barrierefreiheit, Texte auf Deutsch und Englisch. Gebaut am 22.12.2026, Stand siehe unten.
7. **M6** Katalogreif (Version 1): PWA offline, Datenschutzhinweis, `truegames.progress`, Screenshots, Kuratierungs-Checkliste. Gebaut am 22.12.2026, Stand siehe unten.

### Stand M2 (22.12.2026)

Der Übungs-Streifzug aus M1 ist ersetzt. Ein Streifzug führt jetzt durch das ganze Kapitel 1 „Die Schenke“.

| Teil | Stand M2 |
| --- | --- |
| Lager | Startbildschirm mit Bild des Lagers, „Weiter“, „Streifzug: Die Schenke“, beste Punkte und Zahl der Streifzüge |
| Abschnitte | Lager, Küche, Schankraum. Gegner im Küche-Abschnitt haben 35 % mehr Leben und Schaden, im Schankraum 85 %. |
| Weg | Pro Abschnitt 4 Reihen mit 2 bis 3 Knoten, dann der Wächter. Reihe 1 hat 3 Kämpfe. Reihe 2 hat keinen starken Gegner. |
| Knoten | Kampf (50), starker Gegner (12), Werkbank (18), Vorratsstelle (20). Die Zahlen sind Gewichte für den Zufall. |
| Vorratsstelle | Heilt 30 % der Leben. Ersetzt in M2 das Ereignis. |
| Belohnung | Nach einem Kampf 3 Seiten zur Wahl, nach einem starken Gegner 4, nach einem Wächter 3. Liegenlassen heilt 3 Leben. Die gewählte Seite ersetzt eine beliebige Seite des Würfelsatzes. |
| Werkbank | Eine Aktion: verbessern, abschleifen (Zahlseite mit 3 Augen) oder tauschen. Weitergehen ohne Aktion ist erlaubt. |
| Wächter | Fassspinne (2 Spalten), Gans (2 Spalten), Mauz (3 Spalten). Nach jedem Wächter heilt Pip 30 %. |
| Seitenarten | 7 von 12: Gift, Funke, Anker, Sprung, Flicken, Doppelt, Fegen. Spiegel, Kette, Echo und Joker folgen in M3. |
| Fehlt noch | Fundstücke, Ereignisse, weitere Rollen, Schwierigkeit, Logbuch, Andenken, Stadtkarte (M3 bis M5) |
| Punkte | 100 pro Knoten, 500 pro Wächter, 1.000 für das Kapitel, 10 pro übrigem Leben, 5 pro Zug unter 70 |

Simulation mit 2.000 Streifzügen, Kapitel 1, Rolle Nadelfechter (`npm run sim`):

| Messwert | Planer | Einsteiger | Zielspanne |
| --- | --- | --- | --- |
| Erfolgsquote | 83,9 % | 20,8 % | 70–85 % / 20–40 % |
| Züge pro normalem Kampf (Median) | 3 | 6 | 3 bis 5 |
| Züge pro Wächter (Median) | 5 | 7 | 5 bis 8 |
| Züge pro geschafftem Streifzug (Median) | 50 | 77 | höchstens 70 |

Wahlquote der Seitenarten beim Planer: Fegen 72 %, Doppelt 65 %, Anker 47 %, Gift 44 %, Zahl 21 %, Funke 8 %, Flicken 3 %, Sprung 0 %. Fegen und Doppelt sind zu stark, Sprung und Flicken zu schwach. Die Wahlquote misst zurzeit auch die Bewertung des Bots. Beides prüft M3.

### Stand M3 (22.12.2026)

| Teil | Stand M3 |
| --- | --- |
| Rollen | Alle 4 Rollen mit Eigenschaft, Start-Würfelsatz und 3 Kniffen (Kapitel 6) |
| Seitenarten | Alle 12 Seitenarten. Den Joker legst du ab und wählst dann die Augen von 1 bis 6. |
| Fundstücke | 30 Fundstücke (Kapitel 4). Nach jedem Elite-Kampf und jedem Wächter eins, dazu aus Ereignissen |
| Ereignisse | 5 Ereignisse im Kapitel 1 als Knoten auf dem Weg |
| Schwierigkeit | 0 bis 10 mit 10 Erschwernissen (Kapitel 6) |
| Aufbruch | Bildschirm `#/aufbruch`: Rolle, Start-Würfelsatz, Kniffe, Schwierigkeit, Übung |
| Logbuch | Bildschirm `#/logbuch`: Zahlen, Andenken, begegnete Gegner, Seitenarten und Fundstücke, Rollen |
| Andenken | Spinnfaden (Fassspinne), Gänsefeder (Gans), Katzenhaar (Mauz) im Regal des Lagers |
| Geschichte | Geschichtskarten mit Bild und Text: Beginn des Kapitels, jeder Abschnitt, jeder Wächter. Szenenbilder für Lager, Küche, Schankraum und die 5 Ereignisse; Pip mit dem Zubehör jeder Rolle. Im Kampf steht die Szene des Abschnitts hell hinter den Figuren, ihr Boden reicht bis nach vorn (Farbe je Kapitel, siehe oben). Das Ende zeigt Pip im Nest. Die Texte stehen in `src/i18n` unter `story.*`. |
| Gegner | Leben und Schaden pro Abschnitt: Lager ×1,1, Küche ×1,5, Schankraum ×2,0 |
| Hosting | Seit 22.12.2026 unter https://deswuerfelswege.byoernn.workers.dev/ (Version 0.6.0), siehe `betrieb.md` |
| Fehlt noch | Katalog-Eintrag (nur auf Anweisung des Inhabers) |

Simulation mit 2.000 Streifzügen je Rolle, Kapitel 1 (`node tools/sim.mjs 2000 planer schenke alle 0`):

| Rolle | Planer, Stufe 0 | Planer, Stufe 10 | Einsteiger, Stufe 0 |
| --- | --- | --- | --- |
| Nadelfechter | 76,6 % | 7,4 % | 19,4 % |
| Knopfträger | 84,2 % | 9,1 % | 22,1 % |
| Huscher | 71,7 % | 5,9 % | 47,8 % |
| Kräuterkundler | 78,0 % | 8,1 % | 31,8 % |
| **Zielspanne** | 70–85 % | 5–20 % | 20–40 % |

- Unterschied zwischen den Rollen beim Planer: 12,5 Prozentpunkte (Ziel höchstens 15).
- Median beim Planer, Stufe 0: 48 bis 54 Züge pro Streifzug, 4 pro Kampf, 5 pro Wächter.
- Wahlquote beim Planer: alle Seitenarten zwischen 16 % (Kette) und 40 % (Anker).
- Abweichung: Der Einsteiger gewinnt mit dem Huscher 48 %. Er weicht in fast jedem Zug aus und bekommt dafür jedes Mal 2 Deckung. Mit dem Nadelfechter liegt er knapp unter 20 %.
- Die Wahlquote misst auch die Bewertung im Bot (`src/bot/common.js`). Sie zeigt nur grob, ob eine Seitenart zu stark oder zu schwach ist.

**Festlegungen M3.** Diese Punkte habe ich selbst festgelegt. Der Inhaber hat sie am 23.12.2026 bestätigt:

1. Fundstücke gibt es nach Elite-Kämpfen **und** nach Wächtern. Kapitel 4 nannte nur Elite-Kämpfe.
2. Der Wachstropfen schützt vor Netzen. „Kleben“ gibt es erst ab Kapitel 3.
3. Kamille befreit Würfel aus dem Netz. „Kleben entfernen“ kommt mit Kapitel 3 dazu.
4. Schattensprung wirkt gegen jeden Angriff, nicht nur gegen „Schlag“.
5. Gift geht durch die Deckung der Gegner.
6. Knopfträger hat 34 statt 36 Leben, Huscher 25 statt 26 (später 26, seit 0.7.10 28).
7. Jede Stufe der Schwierigkeit gibt am Ende 200 Punkte mehr.
8. Namen und Wirkungen der 30 Fundstücke und der 5 Ereignisse.

### Stand M4 (22.12.2026)

| Teil | Stand M4 |
| --- | --- |
| Kapitel | Die Schenke, Der Krämerladen, Die Kanalisation, je 3 Abschnitte mit Wächtern |
| Stadtkarte | Bildschirm `#/karte` mit Karte der Stadt, 3 Orten, Stand, Schwierigkeit und besten Punkten. Lager → Stadtkarte → Aufbruch |
| Gegner | 18 neue: je 5 Gegner, 1 Elite, 3 Wächter pro Kapitel (Kapitel 5) |
| Absichten | Neu: Rufen, Wechseln, Kleben, Stibitzen, Gift auf die Figur (Kapitel 3) |
| Ereignisse | Je 4 neue in Kapitel 2 und 3, insgesamt 13 |
| Texte | Geschichtskarten, Wächter-Auftritte und Ende je Kapitel |
| Grafik | Neuer Cartoon-Stil für alle Kapitel: Tinte, Fell, Glanzaugen, Texturen, Bones |
| Abschnitts-Skalen | Schenke 1,1 / 1,5 / 2,0 · Krämerladen 1,5 / 2,05 / 2,65 · Kanalisation 1,45 / 1,95 / 2,35 |

Simulation mit 600 Streifzügen je Rolle und Kapitel, Planer, Schwierigkeit 0:

| Rolle | Schenke | Krämerladen | Kanalisation |
| --- | --- | --- | --- |
| Nadelfechter | 78,7 % | 70,0 % | 65,5 % |
| Knopfträger | 85,0 % | 70,0 % | 55,7 % |
| Huscher | 74,5 % | 45,2 % | 36,8 % |
| Kräuterkundler | 79,8 % | 78,0 % | 67,0 % |
| **Ziel** | 70–85 % | zwischen 1 und 3 | 45–65 % |

- Planer, Schenke, Stufe 10: 8,3 bis 10,5 % (Ziel 5–20 %). Kanalisation, Stufe 10: 1 bis 5 %.
- Einsteiger, Schenke: Nadelfechter 18,5 %, Knopfträger 19,3 %, Kräuterkundler 31,3 %, Huscher 49,5 % (Ziel 20–40 %).
- Median Züge pro Streifzug: Schenke 48–53, Krämerladen 63–73, Kanalisation 53–59. Im Krämerladen liegen 3 Rollen knapp über 70.
- **Abweichung:** Der Huscher fällt in Kapitel 2 und 3 um 25 bis 33 Prozentpunkte ab (Ziel höchstens 15). Gift auf die Figur, Wechseln und Wächter mit 3 Spalten treffen ihn, obwohl er ausweicht.

**Festlegungen M4.** Diese Punkte habe ich selbst festgelegt. Der Inhaber hat sie am 23.12.2026 bestätigt:

1. Gift auf die Figur ist eine neue Absicht. Sie wächst nicht mit dem Abschnitt. Kamille heilt sie.
2. Wechseln rückt auf die Figur zu. Breite Gegner wechseln nie.
3. Der Wachhund heißt „Bello“.
4. Elite-Gegner: Zinnritter (Kapitel 2) und Panzerschnecke (Kapitel 3).
5. Huscher hat 26 statt 25 Leben (seit 0.7.10 28).
6. Namen und Wirkungen der 8 neuen Ereignisse und 6 Andenken.
7. Für den Huscher in Kapitel 2 und 3 gibt es 2 Möglichkeiten: ein eigener Kniff gegen Gift oder mehr Leben. Erledigt: Bewegung senkt Gift (nach M6), 28 Leben (0.7.10).

### Stand M5 (22.12.2026)

| Teil | Stand M5 |
| --- | --- |
| Täglicher Streifzug | Bildschirm `#/tag`. Startwert aus SHA-256 über `daily:` und Datum (UTC). Kapitel, Rolle, Regel des Tages und Start-Fundstück folgen aus dem Startwert, Schwierigkeit 2, kein Rückgängig. Nur der erste Versuch zählt, weitere sind Übung. |
| Regeln des Tages | 10 Regeln in `dailies.json`: Rückenwind, Vorratskammer, Dickes Fell, Schnäppchen, Kräuterduft, Glückspilz, Zahltag, Giftküche, Große Auswahl, Schildwall. Jede wirkt wie ein Fundstück. |
| Tagesbericht | Text mit Datum, Kapitel, Knoten (erreicht/alle), Punkten und einer Symbolzeile je Knoten. Teilen über die Teilen-Funktion des Geräts oder die Zwischenablage. |
| Info | Bildschirm `#/info`: Sprache, Ton, Vibration, Linkshänder, schnelle Kämpfe, Hinweise, Spielstand als Datei sichern und laden, Datenschutz, Lizenzen, Version, alle Daten löschen |
| Ton | 17 Klänge, im Browser erzeugt (Web Audio API): Würfeln, Ablegen, Angriff, Treffer, Deckung, Pip getroffen, Heilen, Krümel, Pfoten, Knopf, Beute, Sieg, Niederlage, Wächter, Gift, Neu würfeln. Abschaltbar. |
| Anleitung | Geführter Übungs-Streifzug mit 11 Hinweisen (Weg, Absichten, Ablegen, Deckung, Zug beenden, Bewegen, Kniffe, Neu würfeln, Beute, Werkbank, Ereignis). Neue Spieler sehen die Hinweise auch im ersten normalen Streifzug. Ein Hinweis gilt als gesehen, wenn die Person tut, was er erklärt. Die Regelseite zeigt alle 13 Absichten. |
| Barrierefreiheit | Langes Drücken auf einen Würfel und Taste I zeigen seine 6 Seiten. Linkshänder spiegelt Felder, Kniffe und Würfelschale. Kontrast aller Texte mindestens 4,5:1. |
| Schrift | Atkinson Hyperlegible und Fredoka, lokal |
| Simulation täglich | 120 Tage ab 1.1.2027: Planer gewinnt 68,3 % (Schenke 83 %, Krämerladen 64 %, Kanalisation 54 %), Einsteiger 19,2 % (im Krämerladen 0 von 33) |

**Festlegungen M5.** Diese Punkte habe ich selbst festgelegt. Der Inhaber hat sie am 23.12.2026 bestätigt:

1. Der tägliche Streifzug wählt das Kapitel zufällig aus allen 3, auch die Kanalisation.
2. Die Regel des Tages ist immer ein Vorteil. Regeln mit Nachteil brauchen neue Arten im Code.
3. Ein abgebrochener erster Versuch zählt als aufgegeben.
4. Symbole im Tagesbericht: ⚔️ Kampf, 💀 starker Gegner, 🔨 Werkbank, 🧀 Vorratsstelle, ❔ Ereignis, 👑 Wächter, 🏆 geschafft, 🩹 verloren, 🏳️ aufgegeben.
5. Hinweise sind für neue Spieler an und lassen sich mit „Keine Hinweise mehr“ abschalten.
6. Die Altersangabe auf der Info-Seite folgt mit dem Katalog-Eintrag (Vorschlag USK 6).

### Stand M6 (22.12.2026)

| Teil | Stand M6 |
| --- | --- |
| Offline | Service Worker `public/sw.js` speichert beim ersten Start alle 56 Dateien der App und liefert sie danach aus dem Speicher. Jede Version hat einen eigenen Speicher. Die Liste erzeugt `npm run assets`; ein Test prüft sie. |
| Installierbar | `manifest.webmanifest` mit Name, Hochformat und Symbolen (SVG, 192, 512, maskable) |
| Fortschritt | `truegames.progress` v1 mit 18 Erfolgen und 6 Werten, besteht die Prüfung des Katalogs |
| Altershinweis | Info zeigt „USK 6 (eigene Einstufung)“ mit kurzer Beschreibung der Inhalte |
| Katalog | Entwurf des Eintrags, Icon, Cover, 4 Bildschirmfotos und abgehakte Checkliste in `docs/katalog/` |
| Kniffe überarbeitet (0.7.11) | Auftrag des Inhabers vom 23.12.2026. Test: je Rolle ohne Kniffe, mit allen und mit je einem Kniff (300 Streifzüge, Krämerladen und Kanalisation). Ergebnis: Ausfall, Bittertee, Köder, Pfefferkorn und Schattensprung brachten fast nichts, Kamille und Brotkrume sehr viel. Der Planer wählt Kniffe jetzt nach Nutzen: Er spielt jeden Kniff im Kopf durch und vergleicht den besten Plan danach mit dem Plan ohne Kniff. Neue Kosten: Ausfall 14 → 10, Topfdeckel 12 → 9, Köder 6 → 4, Pfefferkorn 6 → 5 (Wirkung −2 → −3), Wirbel 9 → 7, Schattensprung 12 → 9, Brennnessel 8 → 7, Kamille 6 → 7, Bittertee 13 → 6. Planer, Stufe 0 (Nadelfechter / Knopfträger / Huscher / Kräuterkundler): Schenke 80 / 87 / 78 / 81 %, Krämerladen 67 / 73 / 53 / 72 %, Kanalisation 62 / 58 / 58 / 65 %. Stufe 10, Schenke: 9 bis 11 %. Einsteiger, Schenke: 20 / 24 / 56 / 23 %. Offen: Ausfall setzt der Planer weiter fast nie ein, weil er den Beutel nicht ansparen kann. Das zeigen erst Tests mit Personen. |
| Beute abwechslungsreicher (0.15.0) | Auftrag des Inhabers vom 29.12.2026. Gemessen über 3 Kapitel und 4 Rollen: Auswahlen mit einer Art aus der letzten Auswahl 68 → 22 %, mit doppelter Art 9 → 0 %. Planer im Mittel (150 Streifzüge je Rolle): Schenke 79 → 79 %, Krämerladen 83 → 77 %, Kanalisation 61 → 66 %. Einsteiger bleibt überall innerhalb von 3 Punkten. Stärkste neue Fundstücke als Start-Geschenk: Glöckchen und Reißzwecke. |
| Huscher 28 Leben (0.7.10) | Entscheidung des Inhabers vom 23.12.2026. Grund: Bellos Angriff (26) warf den Huscher mit 26 Leben aus vollem Leben mit einem Treffer. Planer: Krämerladen 45 → 52 %, Kanalisation 47 → 55 %, Schenke 76 → 78 %; Einsteiger in der Schenke 50 → 54 %. |
| Huscher (nach M6) | Bewegung senkt Gift auf der Figur um 1. Der Wirbel trifft breite Gegner pro besuchter Spalte. Planer, Huscher: Kanalisation 36,8 % → 47,5 %, Krämerladen 45 % (unverändert, Bello mit 3 Spalten), Schenke 76 %, Einsteiger Schenke 50 %. |
| Fehler behoben | Der Knopf „Los geht's“ im Aufbruch übergab das Klick-Ereignis als Option. Seit M5 startete dadurch jeder normale Streifzug in der Schenke mit Nadelfechter auf Stufe 0. Der e2e-Test prüft jetzt die Wahl. |

### Stand Balancing (0.12.0, 28.12.2026)

Anlass: Der Einsteiger-Bot fiel nach Kapitel 1 von 31 % auf 1 %. In den Endkämpfen half Bewegen nicht.

Erfolgsquote in Prozent, Reihenfolge Nadelfechter / Knopfträger / Huscher / Kräuterkundler. Stufe 0 mit je 300 Läufen, Stufe 5 und 10 mit je 80 Läufen (Fehler dort bis etwa ±11 Punkte).

| Bot, Stufe | Kapitel | Vorher | Nachher |
| --- | --- | --- | --- |
| Planer, 0 | Schenke | 80 / 87 / 79 / 81 | 80 / 88 / 75 / 78 |
| Planer, 0 | Krämerladen | 65 / 73 / 54 / 72 | 80 / 89 / 73 / 88 |
| Planer, 0 | Kanalisation | 62 / 58 / 57 / 63 | 60 / 63 / 60 / 62 |
| Einsteiger, 0 | Schenke | 21 / 23 / 57 / 24 | 18 / 23 / 52 / 23 |
| Einsteiger, 0 | Krämerladen | 1 / 2 / 0 / 1 | 7 / 13 / 10 / 11 |
| Einsteiger, 0 | Kanalisation | 7 / 9 / 11 / 10 | 9 / 15 / 22 / 15 |
| Planer, 5 | Krämerladen | 8 / 13 / 5 / 18 | 23 / 34 / 14 / 28 |
| Planer, 10 | Krämerladen | 0 / 3 / 1 / 3 | 1 / 11 / 0 / 6 |

- Bewegen im Endkampf: 5 bis 6 % der Würfel beim Planer, vorher 0 bis 3 %.
- Faktoren der Abschnitte: Krämerladen 1,5 / 2,05 / 2,65 → 1,3 / 1,4 / 1,65. Kanalisation 1,45 / 1,95 / 2,35 → 1,45 / 1,85 / 2,1.
- Leben: Bello 280 → 300, alte Kröte 210 → 225.
- **Abweichung:** Der Planer gewinnt den Krämerladen auf Stufe 0 etwas öfter als die Schenke. Ihn bremst nur Bello. Ein härterer Bello trifft Einsteiger stärker als den Planer.
- **Abweichung:** Stufe 10 bleibt in Kapitel 2 und 3 unter dem Ziel von 5 %.

### Stand täglicher Streifzug (0.14.0, 28.12.2026)

Ziel: Einsteiger-Bot 20–40 % in jedem Kapitel. 720 Tage ab 1.1.2027, für jede Variante dieselben Tage (Fehler je Kapitel etwa ±6 Punkte).

| Bot | Variante | Gesamt | Schenke | Krämerladen | Kanalisation |
| --- | --- | --- | --- | --- | --- |
| Einsteiger | Stufe 2 (vorher) | 18 % | 31 % | 11 % | 14 % |
| Einsteiger | Stufe 0 | 23 % | 33 % | 16 % | 21 % |
| Einsteiger | **Stufe 0, 3 Leben mehr** | 31 % | 38 % | 25 % | 29 % |
| Planer | Stufe 2 (vorher) | 74 % | 78 % | 84 % | 61 % |
| Planer | **Stufe 0, 3 Leben mehr** | 85 % | 84 % | 94 % | 78 % |

- **Abweichung:** Gute Spieler schaffen den täglichen Streifzug jetzt meistens. Der Vergleich untereinander läuft über die Punkte.
- Ein laufender Streifzug aus einer früheren Version behält Schwierigkeit und Leben.

**Festlegungen M6.** Der Inhaber hat sie am 23.12.2026 bestätigt:

1. Altersfreigabe USK 6 (eigene Einstufung), Hinweis unter „Info“.
2. Spieldauer im Katalog `durationMin: 15`, Kategorien `strategie` und `abenteuer`.
3. Host `deswuerfelswege.byoernn.workers.dev` (wie Käsekästchen), seit 22.12.2026 online.
4. Englischer Titel bleibt „Des Würfels Wege“, die Geschichte heißt „Little Roll“ (0.7.9).

Danach als Updates: Jahrmarkt, Uhrturm, Schloss, Schatzkammer, weitere Rollen und Seitenarten. Danach weitere Geschichten in anderen Welten in derselben App.
