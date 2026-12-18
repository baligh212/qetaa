# QETAA Android app

This is a native Android shell for the existing QETAA web platform.

- Application ID: `com.qetaa.app`
- Minimum Android: 6.0 (API 23)
- Target Android: API 35
- Production web app: https://qetaa-web-production.up.railway.app
- The app requires an internet connection and uses the existing QETAA website and Supabase backend.

## Build a debug APK

Requirements: JDK 17, Android SDK Platform 35, and Gradle 8.9.

From the repository root:

```bash
gradle --no-daemon -p android assembleDebug
```

APK output:

`android/app/build/outputs/apk/debug/app-debug.apk`

## Automated build

GitHub Actions builds the APK when changes are pushed to the `android-apk` branch, or when the workflow is manually started. Download the generated APK from the workflow run's Artifacts section.

The initial workflow produces a debug-signed APK for testing and direct installation. A Play Store release requires a separately managed signing key and release process; do not commit signing credentials to the repository.
