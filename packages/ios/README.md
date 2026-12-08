# Laviya Bug Reporter — iOS

One folder per version with the SDK as a **binary XCFramework** (device + simulator, no Swift source) and a podspec
that vendors it. See [CHANGELOG](CHANGELOG.md). All start options, shake / `show()` and who gets the reporter: [CONFIGURATION](../CONFIGURATION.md).

```ruby
# Podfile (iOS 15.0+)
pod 'LaviyaBugReporter', :podspec => 'https://raw.githubusercontent.com/kartegagithub/laviya-agent-skills/main/packages/ios/<version>/LaviyaBugReporter.podspec'
```

Swift Package Manager: wrap the zip in a `binaryTarget(url:checksum:)` of your own package; the checksum is in
`LaviyaBugReporter-<version>.xcframework.zip.sha256`.

Releases are built on a Mac with `Laviya_Mobile_SDK/ios/scripts/build-xcframework.sh --packages <this folder>/..`
(Xcode 15+, `brew install xcodegen`).

Start it with the app's iOS Mobile App Key (Laviya → Settings → App Keys → Mobile App Keys):

```swift
LaviyaBugReporter.start(LaviyaConfig(keyId: "lmk_…", secret: "lms_…"))
```
