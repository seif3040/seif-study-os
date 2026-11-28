# Seif Study Android

A small Trusted Web Activity launcher for https://seif-study-os.vercel.app/.
Uses the user's installed browser engine and existing site, including cookies, media, files, service worker, and web updates. It does not copy the site into an outdated native UI. A compatible browser is required; until Digital Asset Links is deployed or verified, the browser can show its address toolbar.

## Cloud build only

GitHub Actions workflow: Android APK. No Android Studio or Android SDK is required on the owner's laptop.
Set repository Actions secret ANDROID_SIGNING_PASSWORD to at least 32 cryptographically random characters, keep a password-manager backup, then run the workflow.
First run creates a private RSA signing key on the runner and commits only an AES-256 encrypted backup to mobile-signing/. Future runs restore that exact signing key. Never delete the encrypted file or change the secret without a planned signing migration.

The signed APK and SHA-256 checksum are published at the android-latest GitHub Release.
The workflow publishes the signing certificate at client/public/.well-known/assetlinks.json; Vercel must deploy that commit so the browser can verify ownership.
Incrementing workflow run_number supplies a monotonic APK version. Rerunning the same run retains its versionCode.
No private website data or authentication tokens are packaged in the APK.

## Verification

The cloud build runs Android lint and apksigner verification before publishing.
On a physical Android device verify launch, full screen after domain verification, existing login, navigation/back, file upload/download, microphone/voice, offline pages, and the website update button.
