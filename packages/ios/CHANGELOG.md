# Changelog — Laviya Bug Reporter iOS (`LaviyaBugReporter` pod)

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versions follow [SemVer](https://semver.org/).

## [0.3.0] — 2026-12-08

XCFramework zip sha256 `2f11a20aadb0cfaf0cee6634faad4dab786ab91ffb12038a9f9c7807ba67e9f3`. Built on Xcode 27.2; 25 unit tests pass on the iOS simulator.

### Added
- Logs as a task attachment (`attachLogs`, default on): a text file (Laviya stores it as `log-N.txt`) with app and
  device, the crash of the previous launch and the timeline of screens, taps, network calls, errors and console output
  (last 1000 lines, at most 1 MB).
- `captureTaps` (default on): the tapped element's label / id / button text; typed text is never recorded.
- `captureCrashes` (default on): uncaught exceptions, Swift traps and fatal signals with their backtrace, MetricKit crash diagnostics.
- `captureConsoleLogs` (default on): `log(message, level)`.
- `setShakeToReport(enabled)` / `isShakeToReportEnabled`: turn shake on or off at runtime, e.g. when the app opens the
  reporter from its own button with `show()`.
- The report form remembers folder, status, assignee and tags for the next report (cleared on sign-out).

### Fixed
- The screenshot editor opens full screen: draw, hide and box no longer stop when the form sheet takes the drag.
- A server without log attachments refuses the whole report: the report is sent again without the log instead of
  being dropped.

Log attachments need a Laviya backend that accepts attachment kind `log`; older servers get the report without it.

## [0.2.0] — 2026-12-08

XCFramework zip sha256 `b36382cc105bbafdc830fc79055e6f4f38c45259517f478ea6a5d118623cc097`. Built on Xcode 27.2; 22 unit tests pass on the iOS simulator.

### Added
- Report form fields of the Laviya browser extension: task type (Bug by default), status (first creatable status by
  default), assignee, tags (at most 20) and estimated effort ("1h 30m", "45m", plain number = minutes). The pickers
  load their lists from the new `GetTaskOptions` call and search Laviya for more matches.
- The last task type and priority are remembered.

Needs a Laviya backend with `plugin/mobile/GetTaskOptions`; on an older server the pickers stay empty and reports use
the server defaults. Contract `schemaVersion` stays 1 (the new fields are optional).

## [0.1.0] — 2026-12-07

First release. iOS 15.0+, Swift 5.9, UIKit. Delivered as a binary XCFramework with a podspec (`0.1.0/`), built on a
Mac with `ios/scripts/build-xcframework.sh` (Xcode 27.2; 18 unit tests pass on the iOS simulator).
XCFramework zip sha256 `8bceb2b0efb9ed77e714a411a4bc5acc99c1cfd171e98dc192f9803ff846cf76`.

### Added
- `LaviyaBugReporter.start(LaviyaConfig)` with a Mobile App Key (`lmk_…` / `lms_…`); `environment`, custom `baseUrl`,
  `bundleIdentifier` override, shake and screenshot switches.
- Tester sign-in through device linking (short code approved on laviya.app); the `lvb_` token is kept in the
  Keychain (this device only, never synced). `signOut()`.
- Reporter opened by shaking the device or `show(from:)`: screenshot, annotation editor, title, description, folder
  choice.
- Automatic black boxes over secure text fields, `markSensitive(view)` for other views.
- Device and app details, current screen, breadcrumbs, network calls and errors; crash of the previous launch
  attached to the next report.
- `identifyUser`, `setCustomValue` (sensitive keys redacted), `addBreadcrumb`, `recordError`, `setScreen`,
  `setTestContext`, `unmarkSensitive`, `onReportSubmitted` / `onReportFailed`, `pendingReportCount`.
- Offline queue with background upload; retries are idempotent (one task per report).
- Every request signed with LAVIYA-HMAC-SHA256 v1 (contract `schemaVersion` 1).
- `stop()` turns the SDK off until the next `start` (e.g. on the app's sign-out); `start` may be called at any time
  after launch, so the app can give the reporter only to users it chose.
- `LaviyaWrapper` for wrapper SDKs (React Native).
- Turkish and English UI.

