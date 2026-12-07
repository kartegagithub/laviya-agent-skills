# Changelog — Laviya Bug Reporter React Native (`@laviya/react-native-bug-reporter`)

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versions follow [SemVer](https://semver.org/).

## [0.1.0] — 2026-12-07

First release. React Native 0.80+ with the New Architecture (TurboModule). Ships minified JavaScript with type
declarations; the only TypeScript source is the codegen spec (`src/NativeLaviyaBugReporter.ts`). The native bridge
files (Kotlin, Swift, Objective-C++) are source, as in every React Native module: the app compiles them.

Needs: Android `app.laviya:bug-reporter` 0.1.0 ([android](../android/)), iOS `LaviyaBugReporter` ~> 0.1.0
([ios](../ios/), not built yet: iOS builds of the app wait for it).

### Added
- `start({ android, ios, baseUrl, environment, … })` with one Mobile App Key per platform; resolves `false` and
  stays off when the platform has no key.
- `show`, `identifyUser`, `setCustomValue`, `addBreadcrumb`, `recordError`, `setScreen`, `setTestContext`,
  `markSensitive(ref)`, `onReportSubmitted` / `onReportFailed`, `getPendingReportCount`, `signOut`.
- `stop()` turns the reporter off (native SDK, error handler, network recording) until the next `start`; with a
  late `start` the app can give the reporter only to users it chose.
- Uncaught JavaScript errors recorded automatically, then passed on to React Native's handler (`captureJsErrors`).
- `fetch` / `XMLHttpRequest` / axios calls recorded (method, URL without query string, status, duration, failure
  kind); Metro's own calls skipped (`captureNetwork`).
- `navigationHandlers(ref)` for React Navigation screen names.
- Reports show the SDK as `react-native 0.1.0 (android 0.1.0)` / `(ios 0.1.0)`.

### Known limitations
- JavaScript part unit-tested and the Android module compiled; the iOS module (Swift + Objective-C++) has not been
  built on Xcode and nothing has run in a real app yet.
