# Changelog — Laviya Bug Reporter iOS (`LaviyaBugReporter` pod)

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versions follow [SemVer](https://semver.org/).

## [0.1.0] — 2026-12-07

First release. iOS 15.0+, Swift 5.9, UIKit. Delivered as a binary XCFramework with a podspec (`0.1.0/`), built on a
Mac with `ios/scripts/build-xcframework.sh` — **not built yet**.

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

### Known limitations
- Not yet compiled on Xcode: core unit tests are written but have not run, and the UIKit layer has not been built.
  The package appears here only after `build-xcframework.sh --test` passes on a Mac.
