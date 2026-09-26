# Project, GitHub, and published app — sync verification guide

**For:** the owner of WM$G (the `expense-manager` project).
**Assumes:** no knowledge of Git or GitHub. Every command is copy-pasteable into PowerShell.
**Repository:** https://github.com/ms-2525/expense-manager

---

## 1. What this document is for

At any moment you should be able to answer these questions:

1. What version/commit is currently present in my local project folder?
2. What version/commit is currently on GitHub?
3. Are the local project and GitHub repository in sync?
4. If they are different, exactly what is different and how far apart are they?
5. What is the latest GitHub release/version?
6. What commit or version was used to create that release?
7. Does the published/released app contain the same code as the latest intended project version?
8. Is the published app actually up to date with the local project and GitHub?
9. If something is out of sync, how can I clearly identify what needs to be updated?

This document gives you one command (or one web page) per question, and explains the answer in plain English.

### The golden rule

Four different things are often all called "the latest". They are **not** automatically the same:

| Thing | What it means | Example (26 Sep 2026) |
|---|---|---|
| Latest **commit** | The newest saved change in the code history | `2af18e2` |
| Latest **version / tag** | A name you give to one specific commit, e.g. `v1.0.1` | `v1.0.1` |
| Latest **GitHub Release** | A published page with files (the APK) attached | `WM$G v1.0.1` |
| Latest **published app** | The APK file people actually install on a phone | `WMSG-v1.0.1.apk` |

A release can be built from an older commit than the newest one. The newest commit can be newer than the published app. Always verify the links in the chain:

```
Published app  →  GitHub Release  →  Tag  →  Commit  →  Source code
```

Sections 3–7 check each link. Section 8 is a one-page checklist. Section 12 is the final "all clear" procedure.

---

## 2. The words used in this guide

| Word | Plain meaning | In this project |
|---|---|---|
| **Local project / project folder** | The folder on your PC where the code lives. | `C:\Users\mayan\CascadeProjects\Expense Manager` |
| **Git** | The tool that records the history of every change to the folder. | Installed on your PC |
| **Repository (repo)** | A folder whose changes are recorded by Git. | The project folder is a repository |
| **GitHub** | A website that stores a copy of the repository online. | `github.com/ms-2525/expense-manager` |
| **Commit** | A saved snapshot of all files at one moment, with a message. Think of it as a labelled save point. | `2af18e2` — "Add Bank check, cashback suggestions, and SMS tray summary." |
| **Commit hash / ID** | The unique fingerprint of a commit. Long form `2af18e2170d5…`, short form `2af18e2`. | Both mean the same commit |
| **Branch** | A line of history you are working on. | `main` — the only branch used |
| **main** | The name of the main branch. Its latest commit is "the latest code". | `main` |
| **Version** | A number people use to talk about a release. | `1.0.0` (inside the app), `v1.0.1` (GitHub release) |
| **Tag** | A sticky name glued onto one specific commit. | `v1.0.1` glued to commit `2af18e2` |
| **GitHub Release** | A page on GitHub for one version, with notes and files (the APK) attached. | `WM$G v1.0.1` |
| **Published / released app** | The installable APK that people download and put on a phone. | `WMSG-v1.0.1.apk` (downloaded file name: `app-release.apk`) |
| **Working tree** | The current state of the files on disk, including edits not yet saved as a commit. | — |
| **Uncommitted changes** | File edits that are not yet part of any commit. | — |
| **Remote** | A nickname for the online copy of the repository. | `origin` |
| **origin** | The standard nickname for the GitHub copy. | `origin` = `github.com/ms-2525/expense-manager` |
| **Push** | Upload your commits from the PC to GitHub. | `git push origin main` |
| **Pull** | Download GitHub's commits into your folder. | `git pull` |
| **Fetch** | Only *look* at what GitHub has (download information, change nothing). | `git fetch origin` |
| **Clone** | Make a brand-new copy of the repository on a computer. | `git clone https://github.com/ms-2525/expense-manager.git` |
| **Checkout / switch** | Move the folder to a different branch or tag. | `git switch main` |
| **In sync** | The same commit on both sides, and no local edits waiting to be saved or uploaded. | `0 0` in Section 5 |

---

## 3. Check the local project folder

Open **PowerShell**, then go to the project folder:

```powershell
cd "C:\Users\mayan\CascadeProjects\Expense Manager"
```

(If `npm` is blocked by policy on your PC, use `npm.cmd` instead of `npm`.)

### 3.1 Which branch, and is it linked to GitHub?

```powershell
git status -sb
```

**Example output:**

```text
## main...origin/main
```

**What it means:**

- `main` — you are on the `main` branch.
- `origin/main` — your branch is linked to GitHub's `main`.
- **No** `[ahead …]` or `[behind …]` — local and GitHub are at the **same commit**. This is the healthy state.

If it instead shows:

- `## main...origin/main [ahead 2]` — you have **2 commits on this PC that GitHub does not have**. They are not backed up yet.
- `## main...origin/main [behind 1]` — GitHub has **1 commit this PC does not have**.
- `## main...origin/main [ahead 1, behind 2]` — **both** sides have commits the other does not. Do not guess; see Section 5.

### 3.2 The latest local commit (hash, date, message)

```powershell
git log -1 --pretty=format:"%H%n%h%n%ad%n%s" --date=iso
```

**Example output:**

```text
2af18e2170d558c4336f66319aa71aba61275158
2af18e2
2026-09-26 11:47:07 +0530
Add Bank check, cashback suggestions, and SMS tray summary.
```

**What it means:**

- Line 1 — the full commit hash (the unique fingerprint).
- Line 2 — the short hash (the same commit, shorter).
- Line 3 — when the commit was made.
- Line 4 — the commit message.

### 3.3 Is this branch linked to GitHub?

```powershell
git branch -vv
```

**Example output:**

```text
* main 2af18e2 [origin/main] Add Bank check, cashback suggestions, and SMS tray summary.
```

**What it means:** the `*` marks the branch you are on; `[origin/main]` says it is linked to GitHub's `main`; `2af18e2` is the local commit on that branch.

### 3.4 Uncommitted changes (files edited but not saved to history)

```powershell
git status --short
```

**Empty output = clean** — every file is saved in a commit.

**If it shows lines**, the first two characters are a code:

| Code | Meaning |
|---|---|
| ` M file` | File was modified locally and not committed |
| `?? file` | New file that Git is not tracking yet |
| ` D file` | File was deleted locally and not committed |
| `A  file` | New file added, ready to commit |
| `R  file` | File renamed |

### 3.5 Commits on this PC that GitHub does not have

```powershell
git log origin/main..main --oneline
```

**Empty output = nothing waiting to be pushed.** If it lists lines, each line is a commit that exists only on this PC.

### 3.6 Version numbers used by the project

```powershell
(Get-Content package.json | ConvertFrom-Json).version
(Get-Content app.json | ConvertFrom-Json).expo.version
```

**Example output:**

```text
1.0.0
1.0.0
```

**What it means:** these are the numbers written *inside* the project. The app on the phone shows the `app.json` number. The GitHub release has its own name (`v1.0.1`) chosen by you. **They do not have to match, but it is much easier to follow when they do** (Section 9 explains how).

---

## 4. Check the GitHub repository

### 4.1 On the website (no commands)

1. Open https://github.com/ms-2525/expense-manager
2. The **branch button** near the top left shows `main` — that is the current branch.
3. The file list shows the **latest commit message and short hash** (for example `2af18e2`) on the right.
4. The right sidebar has **Releases** — that is where published versions live.

### 4.2 From your PC

```powershell
git fetch origin
```

**What it does:** downloads GitHub's latest information and tags. It changes **nothing** in your files — it is a safe look.

**Example output:**

```text
From https://github.com/ms-2525/expense-manager
 * [new tag]         v1.0.1     -> v1.0.1
```

`[new tag]` means GitHub had a tag your PC did not have yet.

Now look at GitHub's latest commit as of that fetch:

```powershell
git log -1 origin/main --pretty=format:"%H%n%h%n%ad%n%s" --date=iso
```

For a **live** check that does not depend on the last fetch:

```powershell
git ls-remote origin refs/heads/main
```

**Example output:**

```text
2af18e2170d558c4336f66319aa71aba61275158	refs/heads/main
```

That is GitHub's `main` commit, straight from the server.

Which branch is the default one on GitHub?

```powershell
git ls-remote --symref origin HEAD
```

**Example output:**

```text
ref: refs/heads/main	HEAD
2af18e2170d558c4336f66319aa71aba61275158	HEAD
```

The first line says the default branch is `main`.

### 4.3 The exact difference (not just "they are different")

```powershell
git rev-list --left-right --count main...origin/main
```

**Example output (healthy):**

```text
0	0
```

The two numbers are `local-only commits` and `GitHub-only commits`.

| Output | Meaning |
|---|---|
| `0	0` | Exactly the same commit. Nothing to do. |
| `2	0` | Local has 2 commits GitHub does not. |
| `0	1` | GitHub has 1 commit local does not. |
| `3	2` | Both sides have different commits (3 local-only, 2 GitHub-only). |

To see the **actual commits** on each side:

```powershell
git log origin/main..main --oneline
git log main..origin/main --oneline
```

The first lists local-only commits; the second lists GitHub-only commits. This is how you answer "exactly what is different" instead of just "different".

---

## 5. Are the local project and GitHub in sync?

### 5.1 The one-line test

```powershell
git fetch origin
git status -sb
```

If the output is exactly `## main...origin/main` (no `[ahead]`, no `[behind]`), and `git status --short` is empty, then **local and GitHub are in sync**.

### 5.2 The five situations

| Situation | What you see | Plain meaning | What to do |
|---|---|---|---|
| **Exactly the same** | `## main...origin/main` and `0 0` | Perfect sync | Nothing |
| **Local has new commits** | `[ahead 2]` and `2 0` | You saved work on this PC but did not upload it | `git push origin main` |
| **GitHub has new commits** | `[behind 1]` and `0 1` | Work was uploaded from somewhere else and this PC does not have it | `git pull` |
| **Both have different commits** | `[ahead 1, behind 2]` and `1 2` | The two histories moved apart | Stop. Do not force anything. Ask for help, or pull first and review |
| **Uncommitted changes** | `git status --short` shows files | Files are edited but not saved into history | Commit when ready: `git add -A` then `git commit -m "message"` |
| **Same files, different history** | Files look identical, but the commit hashes differ | The content may look the same, but the recorded history is not | Compare hashes (Section 3.2 vs Section 4.2). "Looks the same" is not proof |

**What "in sync" should mean:** the local `main` and GitHub `main` point at the **same commit hash**, and there are no uncommitted edits you care about. File names and sizes are not proof; hashes are.

### 5.3 If GitHub has commits you do not have

```powershell
git pull
```

This downloads GitHub's commits and combines them into your folder. If both sides changed the same file, Git may ask you to resolve a conflict. If that happens, stop and get help rather than choosing randomly.

---

## 6. GitHub Release vs project code

A **Release** is a page on GitHub with a name, notes, and files (here: the APK). It is usually tied to a **tag**, and the tag points to one **commit**.

### 6.1 What is the latest release?

```powershell
gh release list --repo ms-2525/expense-manager
```

**Example output:**

```text
WM$G v1.0.1	Latest	v1.0.1	2026-09-26T06:35:10Z
```

Columns: release title, `Latest` marker, tag name, publish date.

(If `gh` is not installed on a computer, open the Releases page on the GitHub website instead. Install it later from https://cli.github.com and run `gh auth login`.)

### 6.2 Which commit does the release's tag point to?

```powershell
git fetch --tags
git show -s --format=%H v1.0.1
```

**Example output:**

```text
2af18e2170d558c4336f66319aa71aba61275158
```

You can also read it live from GitHub without fetching:

```powershell
git ls-remote --tags origin
```

**Example output:**

```text
2af18e2170d558c4336f66319aa71aba61275158	refs/tags/v1.0.1
```

### 6.3 Is the release commit the same as the latest `main` commit?

```powershell
git ls-remote origin refs/heads/main
git show -s --format=%H v1.0.1
```

Compare the two hashes.

- **Same hash** — the release contains the latest code on `main`.
- **Different hash** — the release was built from an older commit.

How far behind is the release?

```powershell
git rev-list --count v1.0.1..origin/main
```

**Example output:**

```text
0
```

- `0` — nothing newer than the release; it includes the latest code.
- `5` — `main` has 5 commits newer than the release; the release is 5 commits behind.

### 6.4 Warning about the word "target"

```powershell
gh release view v1.0.1 --repo ms-2525/expense-manager
```

The output includes a line like `targetCommitish: main`. This is the **branch the release was created from**, not proof of which commit is inside. The tag's commit (Section 6.2) is the proof.

### 6.5 Current example (26 Sep 2026)

| Question | Answer |
|---|---|
| Latest release | `WM$G v1.0.1` |
| Its tag | `v1.0.1` |
| The commit the tag points to | `2af18e2` |
| Latest `main` commit on GitHub | `2af18e2` |
| Commits on `main` after the release | `0` |
| Verdict | The release includes the latest code |

---

## 7. Published app vs GitHub / local project

### 7.1 What "published" means here

This project publishes the installable APK as a file on a **GitHub Release**. People download it and sideload it on the phone. (There is also a Google Play bundle command, `bundleRelease`, but GitHub Releases is the current channel.)

### 7.2 Check A — the version inside the installed app

On the phone: **Settings → Apps → WM$G → App info**. The version shown comes from `app.json` in the project.

**Current value:** `1.0.0`.

This is the number the phone itself reports. It is **not** the release tag.

### 7.3 Check B — what the release says it was built from

```powershell
gh release view v1.0.1 --repo ms-2525/expense-manager
```

**Example output (shortened):**

```text
title:	WM$G v1.0.1
tag:	v1.0.1
asset:	app-release.apk
--
Signed WM$G release APK (com.wmsgmanager.app). Built from 2af18e2 on 2026-09-26.
Uninstall any older WM$G install before sideloading this APK.
```

The notes record the commit the APK was built from. Compare it with the tag's commit (Section 6.2) and with the latest `main` commit (Section 4.2).

- Notes commit = tag commit = latest `main` commit → the published app matches the current code.
- Any difference → the published app is older than the project.

### 7.4 Check C — the file itself (SHA-256)

A SHA-256 is a long fingerprint of a file. If two files have the same SHA-256, they are byte-for-byte identical.

Download the APK from the release page, then:

```powershell
Get-FileHash "$HOME\Downloads\WMSG-v1.0.1.apk" -Algorithm SHA256
```

**Example output:**

```text
Hash
----
9AB32FE0C23DA1F2AF3D7A747A176C0B58283E40FEA7CD92539B3E7B29D2DF17
```

Compare it with the fingerprint GitHub stored for the published file:

```powershell
(gh release view v1.0.1 --repo ms-2525/expense-manager --json assets | ConvertFrom-Json).assets | Select-Object label,name,size,digest
```

**Example output:**

```text
label           name             size      digest
-----           ----             ----      ------
WMSG-v1.0.1.apk app-release.apk  120464627 sha256:9ab32fe0c23da1f2af3d7a747a176c0b58283e40fea7cd92539b3e7b29d2df17
```

If the two hashes match, the file you have is exactly the published file. Note the page label is `WMSG-v1.0.1.apk` while the downloaded file is named `app-release.apk` — same file.

### 7.5 Check D — the signing key (once per computer)

```powershell
npm.cmd run android:release-sha256
```

**Example output:**

```text
09:4E:6D:E0:AC:8C:B4:C7:24:50:81:CA:E6:5F:85:2F:72:1C:50:E7:B1:63:37:6E:B6:95:24:78:25:DC:87:3C
```

This proves the computer has the correct release **signing key** (`credentials\wmsg-release.keystore`). It is not the APK's file hash. Keep this fingerprint written down: any future APK for `com.wmsgmanager.app` must be signed with the same key, or phones will refuse to update.

### 7.6 How to know the published app is older than the project

Run:

```powershell
git rev-list --count v1.0.1..origin/main
```

- `0` → the release includes the latest code.
- More than `0` → GitHub has newer commits; the published app is older. Build and publish a new release when you want those changes on the phone.

### 7.7 What to record for every release

| Item | Example |
|---|---|
| Release title | `WM$G v1.0.1` |
| Tag | `v1.0.1` |
| App version inside (`app.json`) | `1.0.0` (should match the tag — see Section 9) |
| Commit built from | `2af18e2` |
| Build date | `2026-09-26` |
| APK asset name | `WMSG-v1.0.1.apk` |
| SHA-256 | `9AB32FE0…D2DF17` |
| Signing key fingerprint (once) | `09:4E:6D:…:87:3C` |

---

## 8. The source-of-truth checklist

Fill this in whenever you want to know the true state. "Expected" means the value that *should* be there for a healthy, in-sync project.

| Item | Current value | Expected value | Same? |
|---|---|---|---|
| Local branch | | `main` | |
| Local commit | | same as GitHub commit | |
| GitHub branch | | `main` | |
| GitHub commit | | same as local commit | |
| Latest version/tag | | the tag you intend to be current | |
| Latest GitHub Release | | that same tag | |
| Release commit | | the latest GitHub commit | |
| Published app version | | the release version (see note) | |
| Published app build/commit | | the release commit | |

### How to fill it in

| Row | Where the value comes from |
|---|---|
| Local branch | Section 3.1 — first word after `##` |
| Local commit | Section 3.2 — short hash |
| GitHub branch | Section 4.1 website, or `git ls-remote --symref origin HEAD` |
| GitHub commit | Section 4.2 — short hash from `git ls-remote origin refs/heads/main` |
| Latest version/tag | Section 6.1 — tag column |
| Latest GitHub Release | Section 6.1 — title column |
| Release commit | Section 6.2 — `git show -s --format=%H v1.0.1` |
| Published app version | Section 7.2 — phone Settings, or `app.json` version |
| Published app build/commit | Section 7.3 — the commit written in the release notes |

### Filled-in example (26 Sep 2026)

| Item | Current value | Expected value | Same? |
|---|---|---|---|
| Local branch | `main` | `main` | Yes |
| Local commit | `2af18e2` | `2af18e2` | Yes |
| GitHub branch | `main` | `main` | Yes |
| GitHub commit | `2af18e2` | `2af18e2` | Yes |
| Latest version/tag | `v1.0.1` | `v1.0.1` | Yes |
| Latest GitHub Release | `WM$G v1.0.1` | `v1.0.1` | Yes |
| Release commit | `2af18e2` | `2af18e2` | Yes |
| Published app version | `1.0.0` | `1.0.1` | **No** |
| Published app build/commit | `2af18e2` | `2af18e2` | Yes |

**About the one "No":** the APK was built from the correct code (`2af18e2`), and the release is current — but the version number *inside* the app (`app.json` → `1.0.0`) was not bumped when the `v1.0.1` release was made. Nothing is broken; the code is right. It just means the phone reports `1.0.0` while GitHub says `v1.0.1`. Section 9 shows how to keep them equal from the next release onward.

---

## 9. Recommended release/version tracking

Keep this chain true for every release:

```
Published app  →  Release/Version  →  Git tag  →  Git commit  →  Exact source code
```

### Simple rules

1. **Before building a release**, edit `app.json` and change `"version"` to the new number (for example `1.0.2`). Optionally do the same in `package.json`.
2. **Commit and push** that change: `git add -A`, `git commit -m "Version 1.0.2"`, `git push origin main`.
3. **Build** the APK from that commit.
4. **Create the GitHub release** with the same name: tag `v1.0.2`, title `WM$G v1.0.2`.
5. **Paste this template into the release notes** every time:

```text
Signed WM$G release APK (com.wmsgmanager.app).
Version: v1.0.2
App version in app.json: 1.0.2
Built from commit: <short hash>
Build date: YYYY-MM-DD
APK asset: WMSG-v1.0.2.apk
SHA-256: <paste from Get-FileHash>
Uninstall any older WM$G install before sideloading this APK.
```

6. **Never move or reuse a published tag.** If a release was wrong, make a new version (`v1.0.3`). Tags are permanent markers.
7. **Never delete a tag for a version people may still have installed** — it is the only way to trace their app back to source.

Where to keep this information:

- The **release notes** on GitHub (primary).
- Optionally a plain `RELEASES.md` file in the project with one line per release:

```text
v1.0.1 | app 1.0.0 | commit 2af18e2 | 2026-09-26 | WMSG-v1.0.1.apk | 9AB32FE0…D2DF17
```

---

## 10. How to restore the project if the local folder is deleted

GitHub holds every committed file, so the project can be rebuilt from scratch. Plan for 30–60 minutes plus tool installation.

### Step 1 — Install the tools (only on a new computer)

- **Git** — https://git-scm.com/downloads
- **Node.js** (LTS version)
- **JDK 17** and **Android Studio / Android SDK** (needed to build the Android app)
- Optional: **GitHub CLI** (`gh`) — https://cli.github.com — then `gh auth login`

### Step 2 — Copy the repository down (clone)

```powershell
cd C:\Users\<you>\CascadeProjects
git clone https://github.com/ms-2525/expense-manager.git
cd expense-manager
```

### Step 3 — Make sure you are on `main`

```powershell
git switch main
git status -sb
```

Expected: `## main...origin/main` (healthy).

### Step 4 — (Only if you must rebuild an exact old release) check out its tag

```powershell
git fetch --tags
git checkout v1.0.1
```

You are now looking at the exact code of that release. This is a temporary "detached" state — fine for building, not for new work. Return to normal with:

```powershell
git switch main
```

### Step 5 — Restore dependencies

```powershell
npm install
```

This also re-applies the three tracked patches (`patches\` folder) automatically.

### Step 6 — Recreate the Android folder

The `android\` folder is not stored on GitHub; it is generated:

```powershell
npx expo prebuild --platform android
```

This recreates the native project and re-applies all config plugins (SMS code, tray icons, release signing wiring).

### Step 7 — Restore the secret files (only needed for release builds)

Copy from your offline backup into the project folder:

- `credentials.json`
- `credentials\wmsg-release.keystore`

These are **never** on GitHub. Without them you can still develop and make debug builds, but you cannot sign a release for `com.wmsgmanager.app`.

### Step 8 — Verify the restore

```powershell
git status -sb
npm test
npm run typecheck
npm run verify:android-sms
```

Expected: clean status, all tests pass, typecheck clean, `verify-android-sms: OK`.

### Step 9 — Build and run

- Debug/dev app on a phone: `npm run android`
- Release APK: from the `android` folder, `.\gradlew.bat assembleRelease`

### Step 10 — Continue development and push

```powershell
git add -A
git commit -m "Describe what changed"
git push origin main
```

### What GitHub can and cannot restore

| GitHub **can** restore | GitHub **cannot** restore |
|---|---|
| All committed code, tests, docs | `credentials.json` and the release keystore |
| Config: `app.json`, plugins, `package.json`, `package-lock.json`, patches | The `android\` build folder (regenerate with `npx expo prebuild`) |
| All history, tags, releases, and the APK files on releases | `node_modules\` (regenerate with `npm install`) |
| | The ledger data inside the phone's app (SQLite) |
| | Local backups (`.embackup`, attachments zips) |
| | Editor settings (`.vscode\`) and loose scratch files |
| | Anything that was never committed |

---

## 11. Disaster recovery — what to back up

If the computer is lost, you need more than the code. Keep the items below.

| What | Where it lives | What to do |
|---|---|---|
| Code + full history | GitHub repository | Keep your GitHub account safe (strong password, 2FA, recovery codes stored offline) |
| Tags + releases + APK files | GitHub Releases | Do not delete tags of published versions |
| Dependencies | `package-lock.json` in the repo | `npm install` rebuilds them |
| Build toolchain | This computer | Write down the Node, JDK, and Android SDK versions; install fresh on the new PC |
| **Secrets** | `credentials.json`, `credentials\wmsg-release.keystore` | Copy to a USB drive **and** a cloud folder. Never into Git. Losing them = cannot update `com.wmsgmanager.app` |
| Build instructions | `COMMANDS.md`, this document | Already in the repo |
| External services | None required — the app is offline-first | Only the GitHub account matters |
| App data | SQLite on the phone | Use the app's **full backup** (`.embackup`) + attachments backup + Excel export; keep copies off the phone |
| Release log | Release notes (and optional `RELEASES.md`) | Update at every release |

A simple routine:

1. After every release, confirm the tag, commit, and SHA-256 are recorded in the release notes.
2. Keep one offline copy of the two secret files (USB + cloud).
3. Once, deliberately test a restore on a spare folder to prove the backup works.

---

## 12. Final verification procedure

Follow these steps in order. Stop at the first unexpected result and fix it before continuing.

| # | Command / action | Expected result | If not |
|---|---|---|---|
| 1 | `cd "C:\Users\mayan\CascadeProjects\Expense Manager"` | You are in the project folder | Fix the path |
| 2 | `git status -sb` | `## main...origin/main` (no ahead/behind) | See Section 5.2 |
| 3 | `git status --short` | Empty | Commit or discard your edits |
| 4 | `git fetch origin` | Downloads info, changes nothing | Check internet / GitHub access |
| 5 | `git rev-list --left-right --count main...origin/main` | `0	0` | See Section 5.2 |
| 6 | `git log -1 --pretty=format:"%H%n%h%n%ad%n%s" --date=iso` | Note the short hash | — |
| 7 | `git ls-remote origin refs/heads/main` | Same hash as step 6 | Local and GitHub differ |
| 8 | `gh release list --repo ms-2525/expense-manager` | Note the latest tag | No releases yet, or `gh` not installed |
| 9 | `git show -s --format=%H v1.0.1` (use the tag from step 8) | Note the commit | Tag missing — run `git fetch --tags` |
| 10 | Compare step 7 hash and step 9 hash | Same hash | The release is older than the latest code |
| 11 | `git rev-list --count v1.0.1..origin/main` | `0` | The release is that many commits behind |
| 12 | `gh release view v1.0.1 --repo ms-2525/expense-manager` | Notes record the same commit as step 9 | Notes are stale — the app may not match the code |
| 13 | On the phone: Settings → Apps → WM$G | Version matches the release version | The version number was not bumped (Section 8 note) |
| 14 | Fill the checklist in Section 8 | Every "Same?" is Yes (or the known version-number gap is understood) | Fix the failing link |

When steps 1–14 pass, you can say:

> **The local project, GitHub repository, and published app are all synchronized, and the published app is based on the intended source code.**

If any step fails, the failing row tells you exactly what to update:

- **Local ahead** → push.
- **GitHub ahead** → pull.
- **Both different** → get help before doing anything.
- **Release commit older than `main`** → build and publish a new release when you want those changes on the phone.
- **Published app version ≠ release version** → bump `app.json` before the next release (Section 9).

---

*Last reviewed: 26 Sep 2026. Update the example values in Sections 3, 4, 6, 7, and 8 whenever a new release is published.*
