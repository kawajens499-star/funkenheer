# Rammbock

Mittelalterlicher Armee-Runner fürs Handy im Hochformat. Three.js, TypeScript, Vite. Der frühere Name Funkenheer steckt noch in Repo- und Paketnamen, daran hängen Spielstand und Updates.

- `npm install`, `npm run dev`: Entwicklung. `npm run build`: eine einzige `dist/index.html`.
- `src/feldzug.ts` sechs Orte mit je zehn Leveln, `src/hand.ts` Bausteine daraus, `src/gen.ts` weitere Bausteine, `src/config.ts` alle Werte, `tools/render/` Blender-Skripte für die Grafik.
- `src/plan.json` und `src/haerte.json` sind gemessen (Armeegröße je Schritt, Härte je Level), `src/hand.ts` liest sie. Neu messen: `node tools/messen.ts LEVEL`.
- Quellen und Lizenzen: `QUELLEN.md`.

## Neue Version auf die Handys bringen
1. `node tools/version.mjs` baut das Spiel und legt `app/spiel-N.gz` und `app/version.json` an.
2. Committen und auf `main` pushen.

Die App schaut beim Öffnen nach, lädt die neue Version im Hintergrund und startet sie beim nächsten Mal. Startet eine Version nicht, nimmt die App sie von selbst zurück. Dafür muss das Repo öffentlich sein.

## Android-App
`tools/apk.sh BASISADRESSE AUSGABE.apk` baut die Hülle in `android/`. Nur nötig, wenn sich die Hülle selbst ändert. Der Signaturschlüssel liegt nicht im Repo.

## Spieldaten
Einstellungen im Hauptmenü → „Spieldaten teilen“ packt alle noch nicht geteilten Läufe in einen Text, die letzten 14 mit Lenkspur, Torwahl und Verlustorten. Nichts wird von selbst verschickt. Auswerten: `node tools/spieldaten.ts DATEI`.

## Prüfen
`node tests/stehen.ts LEVEL` prüft, dass Stehenbleiben nicht gewinnt, `node tests/seiten.mjs ORDNER` klickt alle Menüseiten durch.
`node tests/quote.ts LEVEL` (Siegquote der Testspieler), `node tests/spuren.ts` (jede Spur erreichbar), `node tests/touch.mjs ORDNER` (Bedienung).
Nachladen: `javac -d /tmp/t android/java/de/funkenheer/spiel/Update.java tests/UpdateTest.java && java -cp /tmp/t de.funkenheer.spiel.UpdateTest`

## Web-Fassung (iPhone)
Liegt im Zweig `gh-pages` und läuft über GitHub Pages. Nach `node tools/version.mjs`: `node tools/netz.mjs ORDNER` erzeugt die Seite, der Inhalt kommt als einziger Commit nach `gh-pages`.
Beim ersten Öffnen lädt die Seite das Spiel einmal in den Speicher des Geräts, danach startet es auch ohne Netz. Neue Versionen lädt sie selbst.
