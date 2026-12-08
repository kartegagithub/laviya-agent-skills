# Changelog — Laviya Bug Reporter Android (`app.laviya:bug-reporter`)

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versions follow [SemVer](https://semver.org/).

## [0.3.0] — 2026-12-08

### Added
- Logs as a task attachment (`attachLogs`, default on): a text file (Laviya stores it as `log-N.txt`) with app and
  device, the crash of the previous launch and the timeline of screens, taps, network calls, errors and console output
  (last 1000 lines, at most 1 MB).
- `captureTaps` (default on): the tapped element's label / id / button text; typed text is never recorded.
- `captureCrashes` (default on): uncaught exceptions and, on Android 11+, native crashes and ANRs from the system exit records.
- `captureConsoleLogs` (default on): `log(message, level)`.
- `setShakeToReport(enabled)` / `isShakeToReportEnabled`: turn shake on or off at runtime, e.g. when the app opens the
  reporter from its own button with `show()`.
- The report form remembers folder, status, assignee and tags for the next report (cleared on sign-out).

### Fixed
- A server without log attachments refuses the whole report: the report is sent again without the log instead of
  being dropped.

Log attachments need a Laviya backend that accepts attachment kind `log`; older servers get the report without it.

## [0.2.0] — 2026-12-08

### Added
- Report form fields of the Laviya browser extension: task type (Bug by default), status (first creatable status by
  default), assignee, tags (at most 20) and estimated effort ("1h 30m", "45m", plain number = minutes). The pickers
  load their lists from the new `GetTaskOptions` call and search Laviya for more matches.
- The last task type and priority are remembered.

Needs a Laviya backend with `plugin/mobile/GetTaskOptions`; on an older server the pickers stay empty and reports use
the server defaults. Contract `schemaVersion` stays 1 (the new fields are optional).

## [0.1.0] — 2026-12-07

First release. Android 8.0+ (API 26), compile/target SDK 36, Kotlin, Java 17. AAR only (no sources jar).

### Added
- `LaviyaBugReporter.start(application, LaviyaConfig)` with a Mobile App Key (`lmk_…` / `lms_…`); `environment`, custom
  `baseUrl`, `packageName` override, shake and screenshot switches.
- Tester sign-in through device linking: the app shows a short code, the tester approves it on laviya.app; the
  `lvb_` token is kept encrypted with an Android Keystore key. `signOut()`.
- Reporter opened by shaking the device or `show(activity)`: screenshot, annotation editor (pen, box, hide — hidden pixels are removed from the saved file),
  title, description, folder choice.
- Automatic black boxes over password fields, `markSensitive(view)` for other views.
- Device and app details, current screen, recent breadcrumbs, network calls and errors; crash of the previous
  launch attached to the next report.
- `identifyUser`, `setCustomValue` (sensitive keys redacted), `addBreadcrumb`, `recordError`, `setScreen`,
  `setTestContext`, `unmarkSensitive`, `setListener` (submitted / failed), `pendingReportCount`.
- Offline queue sent with WorkManager; retries are idempotent (one task per report).
- Every request signed with LAVIYA-HMAC-SHA256 v1 (contract `schemaVersion` 1).
- `stop()` turns the SDK off until the next `start` (e.g. on the app's sign-out); `start` may be called at any time
  after launch, so the app can give the reporter only to users it chose.
- `LaviyaWrapper` so wrapper SDKs (React Native) report their own name and version.
- Turkish and English UI.

### Known limitations
- The report form and a real submission have not yet been verified against a live server; only pairing (offline
  state), masking and the annotation editor were tried on an emulator.
