# Funkenheer

Mittelalterlicher Armee-Runner fürs Handy im Hochformat. Three.js, TypeScript, Vite.

- `npm install`, `npm run dev`: Entwicklung. `npm run build`: eine einzige `dist/index.html`.
- `src/hand.ts` handgebaute Level, `src/gen.ts` Generator, `src/config.ts` alle Werte, `tools/render/` Blender-Skripte für die Grafik.
- Quellen und Lizenzen: `QUELLEN.md`.

## Neue Version auf die Handys bringen
1. `node tools/version.mjs` baut das Spiel und legt `app/spiel-N.gz` und `app/version.json` an.
2. Committen und auf `main` pushen.

Die App schaut beim Öffnen nach, lädt die neue Version im Hintergrund und startet sie beim nächsten Mal. Startet eine Version nicht, nimmt die App sie von selbst zurück. Dafür muss das Repo öffentlich sein.

## Android-App
`tools/apk.sh BASISADRESSE AUSGABE.apk` baut die Hülle in `android/`. Nur nötig, wenn sich die Hülle selbst ändert. Der Signaturschlüssel liegt nicht im Repo.

## Prüfen
`node tests/hand.ts` und `npm run balance` (Testspieler), `node tests/touch.mjs ORDNER` (Bedienung).
Nachladen: `javac -d /tmp/t android/java/de/funkenheer/spiel/Update.java tests/UpdateTest.java && java -cp /tmp/t de.funkenheer.spiel.UpdateTest`
