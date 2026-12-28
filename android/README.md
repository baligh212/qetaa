# QETAA Android app

A lightweight Android application for the QETAA spare-parts marketplace.

## App details

- Application ID: `com.qetaa.app`
- Version: `1.0.6` (versionCode 7)
- Minimum Android: 6.0 (API 23)
- Target Android: API 35
- Production web app: https://qetaa-web-production.up.railway.app
- Requires an internet connection; uses the existing QETAA website and Supabase backend.

## Native Android features

- WebView-based access to the live marketplace, account, seller and checkout pages.
- Persistent WebView cookies and local storage for authentication and site preferences.
- Native file picker for selecting product photos and documents from the device.
- Runtime microphone permission bridge for recording voice descriptions in WebView.
- Native camera capture handoff through a scoped FileProvider URI for part photos.
- Native Download Manager for supported file downloads.
- External handling for telephone, email and off-site web links.
- HTTPS-only trusted in-app host; external hosts are opened outside the app.
- Safe Browsing where supported, SSL error rejection, and a simple connection retry screen.
- Android back navigation and WebView state restoration.

## Build a debug APK

Requirements: JDK 17, Android SDK Platform 35, and Gradle 8.9.

From the repository root:

```bash
gradle --no-daemon -p android assembleDebug
```

APK output:

`android/app/build/outputs/apk/debug/app-debug.apk`

## Automated build

GitHub Actions builds the APK when Android files change on the `android-apk` branch, or when the workflow is manually started. Download the generated APK from the workflow run's Artifacts section. The workflow artifact is named `qetaa-android-debug-apk` and is retained for 30 days.

The workflow creates a debug-signed APK for testing and direct installation. A Google Play release requires a separately managed release signing key, store listing, privacy disclosures, and release validation. Never commit signing credentials to the repository.

## Current limitations

This first version is an Android client shell around the responsive QETAA web platform; it is not a fully native Kotlin/Java rewrite. Marketplace business logic, accounts, catalog and orders continue to run on the existing QETAA backend. Live payment gateway and courier integrations are not part of this Android wrapper.
