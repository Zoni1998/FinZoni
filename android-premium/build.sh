#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
: "${SDK_TOOLS:?path to Android build-tools 35}" "${ANDROID_JAR:?path to android-35/android.jar}"
: "${FZ_KEYSTORE:?private signing file}" "${FZ_PASS:?signing password}"
out=$(mktemp -d)
mkdir -p "$out/java" "$out/classes" "$out/dex"
"$SDK_TOOLS/aapt2" compile --dir res -o "$out/resources.zip"
"$SDK_TOOLS/aapt2" link -o "$out/resources.apk" --manifest AndroidManifest.xml -I "$ANDROID_JAR" -A assets --java "$out/java" "$out/resources.zip"
sources=(src/*.java "$out/java/com/finzoni/premium/R.java")
if [[ -n "${ECJ:-}" ]]; then
  java -jar "$ECJ" -proc:none -8 -encoding UTF-8 -bootclasspath "$ANDROID_JAR:$SDK_TOOLS/core-lambda-stubs.jar" -d "$out/classes" "${sources[@]}"
else
  javac -source 8 -target 8 -encoding UTF-8 -bootclasspath "$ANDROID_JAR:$SDK_TOOLS/core-lambda-stubs.jar" -d "$out/classes" "${sources[@]}"
fi
"$SDK_TOOLS/d8" --release --min-api 26 --lib "$ANDROID_JAR" --output "$out/dex" "$out/classes"/com/finzoni/premium/*.class
python3 - "$out" <<'PY'
import sys,zipfile
from pathlib import Path
root=Path(sys.argv[1])
with zipfile.ZipFile(root/'resources.apk','a') as apk:
    apk.write(root/'dex/classes.dex','classes.dex')
PY
"$SDK_TOOLS/zipalign" -f 4 "$out/resources.apk" "$out/aligned.apk"
apk="${FZ_OUTPUT:-$out/FinZoni.apk}"
"$SDK_TOOLS/apksigner" sign --ks "$FZ_KEYSTORE" --ks-pass env:FZ_PASS --v4-signing-enabled false --out "$apk" "$out/aligned.apk"
"$SDK_TOOLS/apksigner" verify --verbose --print-certs "$apk"
"$SDK_TOOLS/zipalign" -c 4 "$apk"
sha256sum "$apk"
