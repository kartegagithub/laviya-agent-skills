# Laviya Bug Reporter packages

Release builds of the Laviya Bug Reporter SDK, served straight from this repository until they are on Maven Central,
CocoaPods trunk and npm. Source: `kartegagithub/Laviya_Mobile_SDK` (private). This repository is public, so the
packages carry no SDK source: an AAR without sources jar, a binary XCFramework, minified JavaScript (only the React
Native bridge files and the codegen spec are source, as React Native requires).

Testers shake the device (or the app calls `show()`) to turn what they see into a Bug task in Laviya: screenshot with
annotations and redaction, app / platform / version, device details, recent events, errors and failed requests.

| Platform | Folder | Current | Changelog |
|---|---|---|---|
| Android (Kotlin, minSdk 26) | [`android/`](android/) | 0.3.0 | [CHANGELOG](android/CHANGELOG.md) |
| iOS (Swift, iOS 15+) | [`ios/`](ios/) | 0.3.0 | [CHANGELOG](ios/CHANGELOG.md) |
| React Native (0.80+, New Architecture) | [`react-native/`](react-native/) | 0.3.0 | [CHANGELOG](react-native/CHANGELOG.md) |

All `start` options, how the reporter opens (shake / own button) and who gets it: [CONFIGURATION.md](CONFIGURATION.md).

Each platform has its own version and changelog. The React Native package needs the Android and iOS packages of a
compatible version (see its changelog).

## Compatibility

| SDK | Contract (`schemaVersion`) | Signing | Server |
|---|---|---|---|
| 0.1.0 | 1 | LAVIYA-HMAC-SHA256 v1 | Laviya with Mobile App Keys (migration `AddMobileBugReporter`) |
| 0.2.0 | 1 (optional task fields) | LAVIYA-HMAC-SHA256 v1 | Laviya with `plugin/mobile/GetTaskOptions` |
| 0.3.0 | 1 (log attachments) | LAVIYA-HMAC-SHA256 v1 | Laviya accepting attachment kind `log` (older servers: report without the log) |

## Adding a release

1. Bump the version in `Laviya_Mobile_SDK` (see its `docs/release.md`) and run its tests.
2. Android: from `Laviya_Mobile_SDK/android`
   `./gradlew :bug-reporter:publishReleasePublicationToLaviyaPackagesRepository -PLAVIYA_PACKAGES_REPO=<this repo>/packages/android/maven`
3. iOS, on a Mac: `Laviya_Mobile_SDK/ios/scripts/build-xcframework.sh --packages <this repo>/packages --test`
   (writes `ios/<version>/` with the XCFramework zip, its sha256 and the podspec).
4. React Native: from `Laviya_Mobile_SDK/react-native` `npm test && npm pack --pack-destination <this repo>/packages/react-native`
   (`prepack` builds and minifies `lib/`).
5. Never add SDK source here (no sources jar, no Swift or TypeScript beyond the React Native bridge and codegen spec).
6. Add an entry to each changed platform's `CHANGELOG.md`. Never overwrite a released file: a change is a new version.
