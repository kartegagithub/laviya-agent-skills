# Laviya Bug Reporter — Configuration

Every setting of the SDK that can be turned on or off, how the reporter opens and who gets it. SDK version **0.3.0**
(Android, iOS, React Native). For installation see the platform READMEs: [android](android/), [ios](ios/),
[react-native](react-native/).

## 1. Start options

Options are passed to `start`. Anything left out keeps its default; **every capture feature is on by default**.

| Option | Android (`LaviyaConfig`) | iOS (`LaviyaConfig`) | React Native (`start({...})`) | Default | What it does |
|---|---|---|---|---|---|
| Key ID | `keyId` | `keyId` | `android.keyId` / `ios.keyId` | — (required) | Mobile App Key ID, starts with `lmk_` |
| Secret | `secret` | `secret` | `android.secret` / `ios.secret` | — (required) | Mobile App Key secret, starts with `lms_` |
| API root | `baseUrl` | `baseURL` | `baseUrl` | `https://api.laviya.app/api/` | Ends with `/api/`; must be https (except localhost / `10.0.2.2`) |
| Environment label | `environment` | `environment` | `environment` | none | Free label shown in the task, e.g. `staging` |
| App identifier | `packageName` | `bundleIdentifier` | `android.packageName` / `ios.bundleIdentifier` | the build's applicationId / bundle ID | The app the key was created for, e.g. so a variant with an `applicationIdSuffix` reports with the main app's key |
| Shake to report | `shakeToReport` | `shakeToReport` | `shakeToReport` | `true` | Shaking the device opens the reporter |
| Screenshot | `captureScreenshot` | `captureScreenshot` | `captureScreenshot` | `true` | New reports get a screenshot of the current screen (sensitive views masked) |
| Taps | `captureTaps` | `captureTaps` | `captureTaps` | `true` | Label / id / button text of the tapped element; typed text is **never** recorded |
| Crashes | `captureCrashes` | `captureCrashes` | `captureCrashes` | `true` | A crash is attached to the next report (Android 11+: native crashes and ANRs; iOS: Swift traps, signals, MetricKit) |
| Console logs | `captureConsoleLogs` | `captureConsoleLogs` | `captureConsoleLogs` | `true` | `log(message, level)`; on React Native also `console.log/info/warn/error` (still printed as before) |
| Log attachment | `attachLogs` | `attachLogs` | `attachLogs` | `true` | The timeline (screens, taps, network, errors, console, previous crash) is attached to the task as `log-N.txt`; last 1000 lines, at most 1 MB |
| JS errors | — | — | `captureJsErrors` | `true` | Uncaught JavaScript errors are recorded, then passed on to React Native's own handler |
| Network calls | — (manual: `recordNetworkRequest`) | — (manual) | `captureNetwork` | `true` | `fetch` / `XMLHttpRequest` / axios: method, URL without query string, status, duration, failure kind. Metro's own calls are skipped |
| Wrapper | `wrapper` | `wrapper` | (automatic) | none | Only for Laviya's cross-platform packages; apps leave it empty |

> The log attachment needs a Laviya server that accepts attachment kind `log`. On older servers the report is sent
> again without the log instead of being dropped.

### Examples

Android — everything on except shake:

```kotlin
LaviyaBugReporter.start(
    this,
    LaviyaConfig(
        keyId = BuildConfig.LAVIYA_KEY_ID,
        secret = BuildConfig.LAVIYA_SECRET,
        environment = "staging",
        shakeToReport = false,
    ),
)
```

iOS — no screenshot and no log attachment:

```swift
LaviyaBugReporter.start(LaviyaConfig(
    keyId: "lmk_…", secret: "lms_…",
    environment: "staging",
    captureScreenshot: false,
    attachLogs: false
))
```

React Native — no network or console recording:

```ts
await LaviyaBugReporter.start({
  android: { keyId: 'lmk_…', secret: 'lms_…' },
  ios: { keyId: 'lmk_…', secret: 'lms_…' },
  environment: 'staging',
  captureNetwork: false,
  captureConsoleLogs: false,
});
```

On React Native, a platform without a key keeps the SDK off on that platform and `start` resolves `false`. An invalid
key or a non-https `baseUrl` logs a warning and also resolves `false`. In the native SDKs an invalid key fails at
`start` (Android throws `IllegalArgumentException`).

## 2. How the reporter opens

By default **shaking the device** opens the reporter. Three ways to change that:

1. **Off from the start:** `shakeToReport = false`.
2. **On or off at runtime:** `setShakeToReport(enabled)`; the current state is `isShakeToReportEnabled` (`false`
   before `start`).
3. **From your own button:** `show()` — takes the screenshot first, then opens the form.
   Android `show(activity)`, iOS `show(from:)`, React Native `show()`.

`show()` works with shake turned off, e.g. a "Report a bug" item in the app's settings menu instead of shaking.

```tsx
LaviyaBugReporter.setShakeToReport(false);
<Button title="Report a bug" onPress={() => LaviyaBugReporter.show()} />
```

## 3. Who gets the reporter

The SDK has no targeting rules of its own: **the reporter runs only after `start`**, and the app decides when to call it.

| Scenario | How |
|---|---|
| Test builds only | Call `start` only in the debug / staging / internal variant; never put the key in the store build |
| Everyone using the build | Call `start` in `Application.onCreate` / `didFinishLaunching` / the app's entry point |
| Chosen users | `start` may be called **at any time** after launch, e.g. after the app's own sign-in, based on user role, email domain, feature flag / remote config, beta group |
| Turn it off when the user signs out | `stop()` — shake stops, an open reporter closes, recording stops (on React Native also JS error and network recording). Queued reports stay on the device and are sent after the next `start` |
| End the tester session too | `signOut()` before `stop()` — the tester's Laviya token is revoked (when online) and remembered form choices are cleared |

Check the state with `isStarted` (iOS and React Native).

```ts
// Example: only company users, and only while a remote config flag is on
if (user.email.endsWith('@example.com') && remoteConfig.bugReporterEnabled) {
  await LaviyaBugReporter.start({ android: {...}, ios: {...} });
}
// On sign-out
LaviyaBugReporter.signOut();
LaviyaBugReporter.stop();
```

**Important:** even with the reporter running, creating a task needs the person to connect **their own Laviya
account** (the app shows a short code, the tester approves it on laviya.app). The app key only identifies the app;
someone without a Laviya account cannot send reports.

### Server-side control

In Laviya → Settings → App Keys → Mobile App Keys a key can be **disabled** or revoked. Reports sent with a disabled
key are refused and stay queued on the device (`onReportFailed` with `kept = true`). Each platform has its own key, so
Android and iOS can be turned off separately.

## 4. Runtime information

These are not settings but calls that add to reports; all are optional.

| Call | What it does |
|---|---|
| `identifyUser(id, name, email)` | The user of the app under test (not a Laviya account); call without an id to clear |
| `setCustomValue(key, value)` | A value added to every report; sensitive keys such as `token` or `password` become `[redacted]`; `null` removes it |
| `setScreen(name)` | Screen name shown in the task. React Native + React Navigation: `navigationHandlers(navigationRef)` |
| `addBreadcrumb(category, message, data)` | An entry in the recent-events list |
| `recordError(...)` | Adds a handled error to the next report |
| `recordNetworkRequest(...)` | An HTTP call that is not recorded automatically |
| `log(message, level)` | A console line (when `captureConsoleLogs` is on) |
| `setTestContext(testCaseId, testRunId, label)` | Links reports to a Laviya test case / test run; call without arguments to clear |
| `markSensitive(view)` / `unmarkSensitive(view)` | The view is painted black in every screenshot. Password fields are masked automatically |

## 5. Callbacks and queue

| Call | What it does |
|---|---|
| `onReportSubmitted` (Android `setListener`) | Laviya accepted a report: task id, code, URL |
| `onReportFailed` | A report failed; with `kept = true` it stays queued and is sent later |
| `pendingReportCount` / React Native `getPendingReportCount()` | Reports waiting to be sent (offline, or the tester has to connect again) |

Reports are queued offline and retried automatically; retries create one task per report (idempotent).

## 6. What the tester sets in the report form

In the form the tester picks: title, description, folder, task type (Bug by default), status (first creatable status
by default), assignee, tags (at most 20), estimated effort (`1h 30m`, `45m`, plain number = minutes) and priority. The
screenshot editor has pen, box and hide tools; hidden pixels are removed from the saved file. Folder, status, assignee
and tags are remembered for the next report, task type and priority as the last choice (cleared by `signOut`). The UI
is in Turkish and English.

The app cannot prefill these fields; their option lists come from the server (`GetTaskOptions`).
