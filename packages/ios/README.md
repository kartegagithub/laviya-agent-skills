# Laviya Bug Reporter — iOS

One folder per version: the SDK sources as a zip and a podspec that points at it. See [CHANGELOG](CHANGELOG.md).

```ruby
# Podfile (iOS 15.0+)
pod 'LaviyaBugReporter', :podspec => 'https://raw.githubusercontent.com/kartegagithub/laviya-agent-skills/main/packages/ios/0.1.0/LaviyaBugReporter.podspec'
```

Swift Package Manager needs the SDK's git repository (or a binary XCFramework, not built yet), so this folder serves
CocoaPods only.

Start it in tester builds only, with the app's iOS Mobile App Key (Laviya → Settings → App Keys → Mobile App Keys):

```swift
LaviyaBugReporter.start(LaviyaConfig(keyId: "lmk_…", secret: "lms_…"))
```
