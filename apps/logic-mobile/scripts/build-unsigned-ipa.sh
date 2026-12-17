#!/usr/bin/env bash
set -euo pipefail

OUT_IPA="${1:-Logic-Super-Intelligence-iOS-Unsigned.ipa}"
ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
IOS_DIR="$ROOT_DIR/ios/App"
BUILD_DIR="$ROOT_DIR/build/ios-unsigned"

rm -rf "$BUILD_DIR"
mkdir -p "$BUILD_DIR/Payload"

xcodebuild \
  -workspace "$IOS_DIR/App.xcworkspace" \
  -scheme App \
  -configuration Release \
  -sdk iphoneos \
  -derivedDataPath "$BUILD_DIR/DerivedData" \
  CODE_SIGNING_ALLOWED=NO \
  CODE_SIGNING_REQUIRED=NO \
  CODE_SIGN_IDENTITY="" \
  IPHONEOS_DEPLOYMENT_TARGET=15.0 \
  build

APP_PATH=$(find "$BUILD_DIR/DerivedData/Build/Products/Release-iphoneos" -maxdepth 1 -name "*.app" | head -n 1)
if [ -z "$APP_PATH" ] || [ ! -d "$APP_PATH" ]; then
  echo "Failed to locate compiled .app bundle" >&2
  exit 1
fi

cp -R "$APP_PATH" "$BUILD_DIR/Payload/App.app"
OUT_ABS=$(python3 -c 'import os,sys; print(os.path.abspath(sys.argv[1]))' "$OUT_IPA")
(cd "$BUILD_DIR" && zip -qry "$OUT_ABS" Payload)

echo "Built unsigned IPA cleanly: $OUT_ABS"
