#!/usr/bin/env bash
set -euo pipefail

APP_NAME="FoodSnap"
APP_ID="com.janagalo242.foodsnap"
WEB_DIR="dist"
MANIFEST="android/app/src/main/AndroidManifest.xml"

# 1. Install dependencies & build web bundle
bun install
bun run build

# 2. Install & initialize Capacitor Android if not already set up
bun add @capacitor/core @capacitor/cli @capacitor/android
if [ ! -d "android" ]; then
  bunx cap init "$APP_NAME" "$APP_ID" --web-dir="$WEB_DIR"
  bunx cap add android
fi

# 3. Write capacitor.config.ts
cat <<EOF > capacitor.config.ts
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: '$APP_ID',
  appName: '$APP_NAME',
  webDir: '$WEB_DIR',
  server: {
    androidScheme: 'https',
  },
};

export default config;
EOF

# 4. Add required Android permissions if missing
if [ -f "$MANIFEST" ]; then
  for perm in \
    '<uses-permission android:name="android.permission.INTERNET" />' \
    '<uses-permission android:name="android.permission.CAMERA" />' \
    '<uses-permission android:name="android.permission.READ_MEDIA_IMAGES" />' \
    '<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />'
  do
    if ! grep -qF "$perm" "$MANIFEST"; then
      sed -i "s|<manifest[^>]*>|&\n    $perm|" "$MANIFEST"
    fi
  done
fi

# 5. Sync web assets & compile debug APK
bunx cap sync android
cd android
if [ -f "./gradlew" ]; then
  chmod +x ./gradlew
  ./gradlew assembleDebug
else
  gradle assembleDebug
fi

echo "APK built at: android/app/build/outputs/apk/debug/app-debug.apk"
