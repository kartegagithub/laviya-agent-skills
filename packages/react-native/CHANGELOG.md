# Changelog — Laviya Bug Reporter React Native (`@laviya/react-native-bug-reporter`)

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versions follow [SemVer](https://semver.org/).

## [0.3.0] — 2026-12-08

Needs: Android `app.laviya:bug-reporter` 0.3.0, iOS `LaviyaBugReporter` ~> 0.3.0 ([podspec](../ios/0.3.0/LaviyaBugReporter.podspec)).

### Added
- Logs as a task attachment (`attachLogs`, default on): a text file (Laviya stores it as `log-N.txt`) with app and
  device, the crash of the previous launch and the timeline of screens, taps, network calls, errors and console output
  (last 1000 lines, at most 1 MB).
- `captureTaps` (default on): the tapped element's label / id / button text; typed text is never recorded.
- `captureCrashes` (default on): native crashes through the iOS and Android SDKs.
- `captureConsoleLogs` (default on): `log(message, level)` and `console.log/info/warn/error` (still printed as before).
- `setShakeToReport(enabled)` / `isShakeToReportEnabled`: turn shake on or off at runtime, e.g. when the app opens the
  reporter from its own button with `show()`.
- The report form remembers folder, status, assignee and tags for the next report (cleared on sign-out).

### Fixed
- A server without log attachments refuses the whole report: the report is sent again without the log instead of
  being dropped.

Log attachments need a Laviya backend that accepts attachment kind `log`; older servers get the report without it.

## [0.2.0] — 2026-12-08

Needs: Android `app.laviya:bug-reporter` 0.2.0, iOS `LaviyaBugReporter` ~> 0.2.0 ([podspec](../ios/0.2.0/LaviyaBugReporter.podspec)).
The form is native, so the new fields come with the native SDKs; the JavaScript API is unchanged.

### Added
- Report form fields of the Laviya browser extension: task type (Bug by default), status (first creatable status by
  default), assignee, tags (at most 20) and estimated effort ("1h 30m", "45m", plain number = minutes). The pickers
  load their lists from the new `GetTaskOptions` call and search Laviya for more matches.
- The last task type and priority are remembered.

Needs a Laviya backend with `plugin/mobile/GetTaskOptions`; on an older server the pickers stay empty and reports use
the server defaults. Contract `schemaVersion` stays 1 (the new fields are optional).

## [0.1.0] — 2026-12-07

First release. React Native 0.80+ with the New Architecture (TurboModule). Ships minified JavaScript with type
declarations; the only TypeScript source is the codegen spec (`src/NativeLaviyaBugReporter.ts`). The native bridge
files (Kotlin, Swift, Objective-C++) are source, as in every React Native module: the app compiles them.

Needs: Android `app.laviya:bug-reporter` 0.1.0 ([android](../android/)), iOS `LaviyaBugReporter` ~> 0.1.0
([ios](../ios/)).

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
