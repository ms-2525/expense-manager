# Android release signing (local secrets)

The unique release key lives in two **gitignored** files:

- `credentials/wmsg-release.keystore` (this folder)
- `credentials.json` at the **project root** (passwords + alias)

Copy **both** to a USB stick or password manager. If they are lost, you cannot update the same `com.wmsgmanager.app` install. Google’s SHA-256 must stay this key.

Debug / **WM$G - Dev** still uses `android/app/debug.keystore`. Do not register that debug fingerprint.

Print the SHA-256 to paste into Android Developer Console:

```bat
npm.cmd run android:release-sha256
```
