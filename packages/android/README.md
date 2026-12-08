# Laviya Bug Reporter — Android

Maven repository in [`maven/`](maven/): `app.laviya:bug-reporter` (AAR, no sources jar). See [CHANGELOG](CHANGELOG.md). All start options, shake / `show()` and who gets the reporter: [CONFIGURATION](../CONFIGURATION.md).

```kotlin
// settings.gradle.kts
dependencyResolutionManagement {
    repositories {
        google()
        mavenCentral()
        maven("https://raw.githubusercontent.com/kartegagithub/laviya-agent-skills/main/packages/android/maven") {
            content { includeGroup("app.laviya") }
        }
    }
}

// app/build.gradle.kts (minSdk 26 or higher)
dependencies {
    implementation("app.laviya:bug-reporter:0.1.0")
}
```

Start it in tester builds only, with the app's Android Mobile App Key (Laviya → Settings → App Keys → Mobile App Keys):

```kotlin
LaviyaBugReporter.start(this, LaviyaConfig(keyId = BuildConfig.LAVIYA_KEY_ID, secret = BuildConfig.LAVIYA_SECRET))
```
