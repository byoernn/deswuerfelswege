# Kuratierung „Des Würfels Wege“ (geprüft am 22.12.2026 mit Version 0.6.0, Bilder vom 28.12.2026 mit Version 0.14.0)

Prüfung nach `truegames-catalog/CONTRIBUTING.md`. Die Dateien in diesem Ordner gehören in den Katalog: `eintrag.json` nach `entries/deswuerfelswege.json`, die Bilder nach `assets/deswuerfelswege/`. Den PR an den Katalog stellt nur der Inhaber oder eine Session mit seiner Anweisung.

Hosting läuft seit 22.12.2026 unter `web.url` (offline geprüft). Vor dem PR offen: Datum in `iapCheckedAt` und `addedAt`, Durchspielen auf einem echten Android-Gerät.

## Aufnahmekriterien

**Ohne Käufe**
- [x] Kein Echtgeld, keine Abos, keine kaufbare Währung, keine Spenden-Wall. Das Spiel hat keinen Zahlweg.
- [x] Spielwährung nur erspielbar: Krümel im Beutel entstehen nur im Kampf.

**Ohne Demo**
- [x] Vollständiges Spiel: alle 3 Kapitel, 4 Rollen und Stufen 0 bis 10 sind von Anfang an offen. Kein Zeitlimit, kein Hinweis auf eine Vollversion.
- [x] `hasDemoOrLite: false`.

**Ohne Werbung und Tracking**
- [x] Keine Werbung.
- [x] Kein Analytics, kein Tracking. Der e2e-Test prüft, dass keine Anfrage an einen fremden Host geht.
- [x] Schriften und Skripte nur vom eigenen Host (CSP `default-src 'self'`).

**Technik**
- [x] Touch: Ziehen und Tippen, Mindestgröße der Ziele 44 px. Geprüft in der Chrome-Emulation (360 × 640, Touch). Test auf einem Android-Gerät steht aus.
- [x] `offline: true`: Der Service Worker speichert alle Dateien beim ersten Start. Der e2e-Test lädt das Spiel danach ohne Netz.
- [x] `orientation: "portrait"`, `durationMin: 15` (Streifzug durch ein Kapitel 10 bis 20 Minuten).
- [x] `saveInfo` stimmt: Spielstand nur im Browser, sicherbar und löschbar unter Info.
- [x] `truegamesProgress: true`: Eine echte Datei aus dem Spiel besteht `npm run check-progress` („gültig, 3/18 Erfolge, 6 Werte“).

**Inhalt und Recht**
- [x] `ageRating.usk: 6` (Vorschlag, eigene Einstufung). Comic-Kämpfe gegen Tiere und Spielzeug, kein Blut.
- [x] Hinweis im Spiel unter Info: „Altersfreigabe: USK 6 (eigene Einstufung)“ mit Beschreibung der Inhalte.
- [x] Eigener Titel (`isOwnTitle: true`). Schriften unter OFL 1.1, Lizenzen unter `public/fonts/`.
- [ ] Keine fremden Marken: Markenrecherche für „Des Würfels Wege“ und „Kleiner Wurf“ durch den Inhaber steht aus.
- [x] Kein HTML5-Portal, kein Ad-SDK.

## Bilder

| Datei | Größe | Regel |
| --- | --- | --- |
| `icon-512.webp` | 512 × 512, 18 KB | höchstens 100 KB |
| `cover.webp` | 1280 × 720, 88 KB | 16:9, ab 960 px, höchstens 300 KB |
| `1.webp` bis `4.webp` | 720 × 1280, 48 bis 73 KB | kurze Seite ab 720 px, höchstens 400 KB |

Bildschirmfotos: 1 Endkampf gegen die alte Kröte, 2 Kampf gegen drei Gegner im Krämerladen, 3 Stadtkarte, 4 Ereignis „Honigtopf“. `npm run katalog` nimmt sie neu auf.

Das Titelbild zeigt seit 28.12.2026 Mauz, wie sie im Spiel aussieht. Vorher stand dort eine schwarze Katze, die es im Spiel nicht gibt.
