#!/usr/bin/env bash
set -euo pipefail
mkdir -p "$GITHUB_WORKSPACE/native-smoke"
adb install -r "$GITHUB_WORKSPACE/mobile/seif-study-native.apk"
adb shell dumpsys package com.seifstudy.os | grep android.permission.REQUEST_INSTALL_PACKAGES
adb logcat -c
adb shell am start -W -n com.seifstudy.os/.MainActivity
for attempt in $(seq 1 30); do
  adb shell uiautomator dump /sdcard/native-ui.xml >/dev/null 2>&1 || true
  adb pull /sdcard/native-ui.xml "$GITHUB_WORKSPACE/native-smoke/login.xml" >/dev/null 2>&1 || true
  if grep -q 'تسجيل الدخول' "$GITHUB_WORKSPACE/native-smoke/login.xml" 2>/dev/null; then break; fi
  sleep 2
done
adb shell screencap -p /sdcard/native-login.png
adb pull /sdcard/native-login.png "$GITHUB_WORKSPACE/native-smoke/login.png"
adb logcat -d > "$GITHUB_WORKSPACE/native-smoke/logcat.txt"
grep -q 'تسجيل الدخول' "$GITHUB_WORKSPACE/native-smoke/login.xml"
if grep -q 'android.webkit.WebView' "$GITHUB_WORKSPACE/native-smoke/login.xml"; then
  echo "Native sign-in must not be a WebView"; exit 1
fi
adb shell dumpsys activity activities > "$GITHUB_WORKSPACE/native-smoke/activities.txt"
grep -E 'mResumedActivity.*com.seifstudy.os|topResumedActivity.*com.seifstudy.os' "$GITHUB_WORKSPACE/native-smoke/activities.txt"
if grep -E 'FATAL EXCEPTION|com.facebook.react.common.JavascriptException' "$GITHUB_WORKSPACE/native-smoke/logcat.txt"; then exit 1; fi
grep -q 'شعار Seif Study' "$GITHUB_WORKSPACE/native-smoke/login.xml"
echo "Native login rendered successfully without opening an external browser."
