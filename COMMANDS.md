# Important commands (CMD + PowerShell)

Project root (always `cd` here first unless a step says otherwise):

`C:\Users\mayan\CascadeProjects\Expense Manager`

**Legend**
- **Both** — works the same in **CMD** and **PowerShell**
- **CMD** — Command Prompt only (or different syntax)
- **PowerShell** — PowerShell only (or different syntax)

Most `npm` / `npx` / `node` commands are **Both**. Gradle needs the `.bat` form on Windows.

---

## 0. Go to project folder

**CMD**
```bat
cd /d "C:\Users\mayan\CascadeProjects\Expense Manager"
```

**PowerShell**
```powershell
cd "C:\Users\mayan\CascadeProjects\Expense Manager"
```

---

## 1. Development server (daily)

| Purpose | Shell | Command |
|--------|--------|---------|
| Start Metro (default port) | Both | `npm start` |
| Start Metro, clear cache, port **8082** (your usual test) | Both | `npx expo start -c --port 8082` |
| Same, if PowerShell blocks `npm` | PowerShell | `npm.cmd start` |
| Stop Metro | Both | `Ctrl+C` |

Open the **dev client** on the phone (QR / recently used). Use a **development build**, not Expo Go, for SMS features.

---

## 2. Native Android (device / emulator)

Phone: USB debugging on, or start an emulator first.

| Purpose | Shell | Command |
|--------|--------|---------|
| Build + install **debug** app on device | Both | `npm run android` |
| Same, extra Expo flags | Both | `npm run android -- --device` (or `--no-bundler`) |
| Check SMS / notification / battery permissions in `android/` | Both | `npm run verify:android-sms` |
| Same without npm script | Both | `node scripts/verify-android-sms.js` |

Debug install is a **separate app** from the release APK: home-screen name **WM$G - Dev**, Android id `com.wmsgmanager.app.dev`. Release stays **WM$G** / `com.wmsgmanager.app`. They do not share the same books. Metro reload does not change the name or id — rebuild + reinstall.

`npm run android` passes `--app-id com.wmsgmanager.app.dev` (see `scripts/run-android-dev.js`). A bare `npx expo run:android` installs Dev, then Expo looks for the **release** id and errors `No development build (com.wmsgmanager.app)`. If that happens: open **WM$G - Dev** on the phone, or re-run `npm run android`.

If you see `No Android connected device found` → plug in a phone or start an emulator, then retry.

---

## 3. Production APK / AAB (local Gradle)

Run from the **`android`** folder.

**CMD**
```bat
cd /d "C:\Users\mayan\CascadeProjects\Expense Manager\android"
gradlew.bat assembleRelease
```

**PowerShell**
```powershell
cd "C:\Users\mayan\CascadeProjects\Expense Manager\android"
.\gradlew.bat assembleRelease
```

| Purpose | Shell | Command (from `android\`) |
|--------|--------|---------------------------|
| **Release APK** | CMD | `gradlew.bat assembleRelease` |
| **Release APK** | PowerShell | `.\gradlew.bat assembleRelease` |
| **Release SHA-256** (Developer Console) | Both | `npm run android:release-sha256` |
| **Play Store AAB** | CMD | `gradlew.bat bundleRelease` |
| **Play Store AAB** | PowerShell | `.\gradlew.bat bundleRelease` |
| Clean then APK | CMD | `gradlew.bat clean assembleRelease` |
| Clean then APK | PowerShell | `.\gradlew.bat clean assembleRelease` |

Release APKs are signed with the **unique** keystore in gitignored `credentials/wmsg-release.keystore` (passwords in gitignored `credentials.json`). Debug / **WM$G - Dev** still uses `debug.keystore`. Copy **both** secret files off this PC. Losing them means you cannot update `com.wmsgmanager.app`.

**Outputs**
- APK: `android\app\build\outputs\apk\release\app-release.apk`
- AAB: `android\app\build\outputs\bundle\release\app-release.aab`

First release build: often **12–25 min**. Later builds: often **3–8 min**.

Optional (release JS bundle tip) — set env then build:

**CMD**
```bat
set NODE_ENV=production
gradlew.bat assembleRelease
```

**PowerShell**
```powershell
$env:NODE_ENV = "production"
.\gradlew.bat assembleRelease
```

---

## 4. Tests & typecheck

| Purpose | Shell | Command |
|--------|--------|---------|
| All unit tests | Both | `npm test` |
| One test file | Both | `npx jest ui/sms/__tests__/smsOsPermissions.test.ts --no-coverage` |
| TypeScript check | Both | `npm run typecheck` |
| TypeScript check (direct) | Both | `npx tsc --noEmit` |

---

## 5. Install / fix deps

| Purpose | Shell | Command |
|--------|--------|---------|
| Install packages | Both | `npm install` |
| Re-apply patches (`postinstall`) | Both | `npm install` |
| Add Expo-compatible package | Both | `npx expo install <package-name>` |

---

## 6. Git (quick)

| Purpose | Shell | Command |
|--------|--------|---------|
| Status | Both | `git status` |
| Short status | Both | `git status -sb` |
| Recent commits | Both | `git log -5 --oneline` |

---

## 7. Typical workflows

### A. Day-to-day coding (JS only)

1. Device already has a recent **dev** build.
2. **Both:** `npx expo start -c --port 8082`
3. Open app → reload.

### B. After native / permission / plugin changes

1. Phone or emulator connected.
2. **Both:** `npm run verify:android-sms`
3. **Both:** `npm run android`
4. Then **Both:** `npx expo start -c --port 8082` (if Metro is not already running).

### C. Share / install a release APK

1. **PowerShell** (or CMD equivalent above): `cd android` → `.\gradlew.bat assembleRelease`
2. Copy `app-release.apk` to the phone and install (may need “install unknown apps”).

---

## 8. CMD vs PowerShell gotchas

| Topic | CMD | PowerShell |
|-------|-----|------------|
| Path with spaces | `cd /d "C:\...\Expense Manager"` | `cd "C:\...\Expense Manager"` |
| Chain commands | `cmd1 && cmd2` | `cmd1; cmd2` (or `&&` on PS 7+) |
| Gradle wrapper | `gradlew.bat ...` | `.\gradlew.bat ...` |
| Env var for one session | `set NAME=value` | `$env:NAME = "value"` |
| `npm` blocked by policy | use `npm.cmd ...` | use `npm.cmd ...` |

---

## 9. Do not confuse these

| Command | What it is |
|---------|------------|
| `npx expo start ...` | Dev **Metro** server only (no new native APK) |
| `npm run android` | **Debug** native build + install **WM$G - Dev** (`--app-id` `.dev`) |
| `gradlew.bat assembleRelease` | **Release APK** file for sideload / sharing |
| `gradlew.bat bundleRelease` | **AAB** for Google Play |
