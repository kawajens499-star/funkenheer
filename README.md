# Heerbert

Mittelalterlicher Armee-Runner fürs Handy im Hochformat. Three.js, TypeScript, Vite. Der frühere Name Funkenheer steckt noch in Repo- und Paketnamen, daran hängen Spielstand und Updates.

- `npm install`, `npm run dev`: Entwicklung. `npm run build`: eine einzige `dist/index.html`.
- `src/feldzug.ts` sechs Orte mit je zehn Leveln, `src/hand.ts` Bausteine daraus, `src/gen.ts` weitere Bausteine, `src/config.ts` alle Werte, `tools/render/` Blender-Skripte für die Grafik.
- `src/plan.json` und `src/haerte.json` sind gemessen (Armeegröße je Schritt, Härte je Level), `src/hand.ts` liest sie. Neu messen: `node tools/messen.ts LEVEL`.
- `heer(n)` in `src/feldzug.ts` legt fest, wie groß das Heer in Level n wird. `mass()` in `src/hand.ts` hält Tore, Fässer und Fahnen daran.
- Nach `tools/render/pack.py` einmal `tools/render/mischen.py QUELLE ZIEL` für `src/gfx/fx.webp`: dämpft die Zauberfarben.
- Jeder Ort hat eigene Gegner: Figuren in `tools/render/orte.py`, rendern mit `bake_fig.py ORT_ROLLE`, packen mit `pack_orte.py OUT src/gfx` (`gegner-ORT.webp`), Bilder für „Neuer Gegner“ mit `port_orte.py`.
- Der besondere Gegner je Ort (`bes`) hat sein Verhalten in `besTut`, `besTot` und `mutig` in `src/game.ts`, Werte in `CFG.bes`, Texte in `BES` in `src/main.ts`. `besondere()` in `src/hand.ts` setzt ihn in die Level.
- Licht auf den Figuren (Laternen, Herberts Lampe, Explosionen) rechnet der Eckpunkt-Shader in `src/sprites.ts`. Straßenfarbe und Schwebeteilchen je Ort stehen in `WEG` in `src/view.ts`.
- `mehr()` passt Horden dem Heer an, nach oben und nach unten. Werte in `CFG.crowd`.
- Quellen und Lizenzen: `QUELLEN.md`.

## Neue Version auf die Handys bringen
1. `node tools/version.mjs gross|klein|fix` zählt den Namen hoch (`24.1.2` = groß.klein.fix), baut das Spiel und legt `app/spiel-N.gz` und `app/version.json` an.
2. Committen und auf `main` pushen.

Die App schaut beim Öffnen nach, lädt die neue Version im Hintergrund und meldet sie im Hauptmenü und startet dann neu. Startet eine Version nicht, nimmt die App sie von selbst zurück. Dafür muss das Repo öffentlich sein.

## Android-App
`tools/apk.sh BASISADRESSE AUSGABE.apk` baut die Hülle in `android/`. Nur nötig, wenn sich die Hülle selbst ändert. Der Signaturschlüssel liegt nicht im Repo.

## Spieldaten
Einstellungen im Hauptmenü → „Spieldaten teilen“ packt alle noch nicht geteilten Läufe in einen Text, die letzten 14 mit Lenkspur, Torwahl und Verlustorten. Auswerten: `node tools/spieldaten.ts DATEI`.

Von selbst verschickt das Spiel nur etwas, wenn der Spieler die Frage beim ersten Start mit Ja beantwortet hat (`src/senden.ts`), und nur aus App und iPhone-Fassung. Ziel ist ein eigener Speicher bei Cloudflare (`speicher/`), der nur ablegen und löschen kann. Es liegt dort eine Zufallsnummer mit Läufen, Spielstand und Bildgröße, höchstens 180 Tage. Ausschalten in den Einstellungen löscht alles. Einrichten: `node tools/speicher.mjs`, ansehen: `node tools/daten.mjs TAGE`, prüfen: `node tests/senden.mjs PFAD_ZU_MINIFLARE`.

## Prüfen
`node tests/stehen.ts LEVEL` prüft, dass Stehenbleiben nicht gewinnt, `node tests/seiten.mjs ORDNER` klickt alle Menüseiten durch.
`node tests/quote.ts LEVEL` (Siegquote der Testspieler), `node tests/spuren.ts` (jede Spur erreichbar), `node tests/touch.mjs ORDNER` (Bedienung).
Nachladen: `javac -d /tmp/t android/java/de/funkenheer/spiel/Update.java tests/UpdateTest.java && java -cp /tmp/t de.funkenheer.spiel.UpdateTest`

## Web-Fassung (iPhone)
Liegt im Zweig `gh-pages` und läuft über GitHub Pages. Nach `node tools/version.mjs`: `node tools/netz.mjs ORDNER` erzeugt die Seite, der Inhalt kommt als einziger Commit nach `gh-pages`.
Beim ersten Öffnen lädt die Seite das Spiel einmal in den Speicher des Geräts, danach startet es auch ohne Netz. Neue Versionen lädt sie selbst.
- Level 1 bis 10 sind Schritt für Schritt von Hand gesetzt (`src/stufen.ts`), Level 11 bis 60 stehen noch in `src/feldzug.ts` und `src/hand.ts`.
