# Laviya Bug Reporter — React Native

`@laviya/react-native-bug-reporter`, a TurboModule over the Android and iOS SDKs (React Native 0.80+, New
Architecture). See [CHANGELOG](CHANGELOG.md). All start options, shake / `show()` and who gets the reporter: [CONFIGURATION](../CONFIGURATION.md).

```sh
npm install https://raw.githubusercontent.com/kartegagithub/laviya-agent-skills/main/packages/react-native/laviya-react-native-bug-reporter-0.1.0.tgz
```

The native SDKs come from the sibling folders:

- **Android**: add `https://raw.githubusercontent.com/kartegagithub/laviya-agent-skills/main/packages/android/maven`
  to the app's repositories; minSdk 26.
- **iOS**: in the Podfile,
  `pod 'LaviyaBugReporter', :podspec => 'https://raw.githubusercontent.com/kartegagithub/laviya-agent-skills/main/packages/ios/0.1.0/LaviyaBugReporter.podspec'`
  (available once the XCFramework is built, see [ios](../ios/)).

Expo (CNG) apps add both with a config plugin instead of editing `android/` and `ios/`.

```ts
import LaviyaBugReporter from '@laviya/react-native-bug-reporter';

LaviyaBugReporter.start({
  android: { keyId: 'lmk_…', secret: 'lms_…' },
  ios: { keyId: 'lmk_…', secret: 'lms_…' },
  environment: 'staging',
});
```
