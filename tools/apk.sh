#!/bin/bash
# Baut die Android-App: tools/apk.sh BASISADRESSE AUSGABE.apk
# Braucht SDK_BT (build-tools), SDK_PF (platform mit android.jar), KEYSTORE und KEYPASS als Umgebungsvariablen. Der Schlüssel gehört nie ins Repo.
set -euo pipefail
cd "$(dirname "$0")/.."; BASE="$1"; OUT="$2"; W=$(mktemp -d); trap 'rm -rf "$W"' EXIT
V=$(node -p "JSON.parse(require('fs').readFileSync('app/version.json','utf8')).v")
N=$(node -p "const v=JSON.parse(require('fs').readFileSync('app/version.json','utf8'));v.name??v.v"); FERN=$(node -p "JSON.parse(require('fs').readFileSync('src/fern.json','utf8')).url")
mkdir -p "$W/gen/de/funkenheer/spiel" "$W/cls" "$W/dex" "$W/assets"; cp "app/spiel-$V.gz" "$W/assets/spiel.bin"
echo "package de.funkenheer.spiel; final class Adresse { static final String BASIS = \"$BASE\"; static final int VERSION = $V; static final String FERN = \"$FERN\"; }" > "$W/gen/de/funkenheer/spiel/Adresse.java"
"$SDK_BT/aapt2" compile --dir android/res -o "$W/res.zip"
"$SDK_BT/aapt2" link -I "$SDK_PF/android.jar" --manifest android/AndroidManifest.xml --version-code "$V" --version-name "$N" --replace-version -A "$W/assets" -0 .bin -o "$W/a.apk" "$W/res.zip"
javac -nowarn -encoding UTF-8 --release 17 -classpath "$SDK_PF/android.jar" -d "$W/cls" android/java/de/funkenheer/spiel/*.java "$W/gen/de/funkenheer/spiel/Adresse.java"
"$SDK_BT/d8" --release --min-api 26 --lib "$SDK_PF/android.jar" --output "$W/dex" $(find "$W/cls" -name '*.class')
(cd "$W/dex" && zip -q "$W/a.apk" classes.dex); "$SDK_BT/zipalign" -f 4 "$W/a.apk" "$W/b.apk"
"$SDK_BT/apksigner" sign --ks "$KEYSTORE" --ks-pass env:KEYPASS --out "$OUT" "$W/b.apk"; rm -f "$OUT.idsig"
