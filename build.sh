#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
bt="${BUILD_TOOLS:-$sdk/build-tools/35.0.0}"
jar="${ANDROID_JAR:-$sdk/platforms/android-35/android.jar}"
key="${BAG_KEYSTORE:-$PWD/.bag-dev.p12}"
mkdir -p build/classes build/dex
find build/classes build/dex -type f -delete
"$bt/aapt2" compile --dir res -o build/res.zip
"$bt/aapt2" link --java build -I "$jar" --manifest AndroidManifest.xml -A assets -o build/unsigned.apk build/res.zip
javac --release 8 -encoding UTF-8 -cp "$jar" -d build/classes src/*.java ads-off/src/*.java build/art/calcifer/vsevzyala/R.java
"$bt/d8" --min-api 26 --lib "$jar" --output build/dex $(find build/classes -name '*.class')
(cd build/dex; zip -q -j ../unsigned.apk classes.dex)
"$bt/zipalign" -f 4 build/unsigned.apk build/aligned.apk
if [[ "${UNSIGNED_ONLY:-0}" == 1 ]]; then exit 0; fi
if [[ ! -f "$key" ]]; then keytool -genkeypair -keystore "$key" -storepass android -alias bag -keyalg RSA -keysize 2048 -validity 3650 -dname "CN=Vse Vzyala Development" </dev/null; fi
"$bt/apksigner" sign --ks "$key" --ks-pass pass:android --out build/Vse-Zabyl-1.0-test-offline.apk build/aligned.apk
"$bt/apksigner" verify --verbose build/Vse-Zabyl-1.0-test-offline.apk
