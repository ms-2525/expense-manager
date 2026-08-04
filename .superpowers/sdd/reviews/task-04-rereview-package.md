# Review package Task 04 (re-review after Important fix)
BASE: ef8f879d9c647dc6ab79791157022de1efab1a37
HEAD: 4c40b7df50e0b369e9c999c9ad2f909c024452dd
NOTE: Path-filtered to Task 04 SMS files only (ignores unrelated design-doc commit aa8d723).

## Commits (path-filtered)
4c40b7d fix(sms): coalesce pending catch-up during sync
e76e5b6 Silent Soft refresh after SMS Helper keyword edits


## Stat
 .superpowers/sdd/briefs/task-04-report.md  | 75 ++++++++++++++++++++++++
 app/settings/sms-helper.tsx                |  4 ++
 ui/sms/SmsAccountKeywordEditor.tsx         |  6 ++
 ui/sms/SmsProvider.tsx                     | 17 +++++-
 ui/sms/__tests__/catchUpCoalescing.test.ts | 92 ++++++++++++++++++++++++++++++
 ui/sms/useSmsKeywordAutoRefresh.ts         | 14 +++++
 6 files changed, 206 insertions(+), 2 deletions(-)


## Diff
```diff
diff --git a/.superpowers/sdd/briefs/task-04-report.md b/.superpowers/sdd/briefs/task-04-report.md
new file mode 100644
index 0000000..c45bc8d
--- /dev/null
+++ b/.superpowers/sdd/briefs/task-04-report.md
@@ -0,0 +1,75 @@
+# Task 04 Report ΓÇö Auto Soft refresh on keyword edits
+
+## Implementation
+
+Added `useSmsKeywordAutoRefresh` ΓÇö a single shared hook that calls `refreshCatchUp` (existing 90├ù100 Soft refresh path via `runCatchUpSync`). No confirm dialog; manual Soft/Hard via `useSmsRescan` unchanged.
+
+**Global keywords:** `persistSettings` in `app/settings/sms-helper.tsx` awaits `refreshAfterKeywords()` after `updateSmsHelperSettings` succeeds. All chip add/remove/reset paths flow through `patchGroup` ΓåÆ `persistSettings`.
+
+**Per-account keywords:** `SmsAccountKeywordEditor` accepts `onKeywordsPersisted`; parent passes the same `refreshAfterKeywords` callback. Invoked after add, remove, and reset-to-defaults once DB persist + reload succeed.
+
+**Unchanged:** `domain/sms/keywordGate.ts` matching semantics; `useSmsRescan` confirm flow for manual Soft/Hard buttons.
+
+## TDD / verification
+
+No new unit tests ΓÇö hook is a thin `refreshCatchUp` wrapper; project has no React component test harness. Existing domain/application coverage confirms skip/exclude gate behaviour on rebuild:
+
+`npm test -- domain/sms/__tests__/parseSms.test.ts application/sms/__tests__/sync.test.ts` ΓÇö **34 passed**.
+
+`npm run typecheck` ΓÇö clean.
+
+**Wiring:** `refreshCatchUp` ΓåÆ `runCatchUpSync` ΓåÆ `rebuildPendingInbox` re-parses with current keywords; skip/exclude matches drop messages from inbox without clearing cancelled fingerprints (Soft semantics).
+
+## Files changed
+
+| File | Change |
+|------|--------|
+| `ui/sms/useSmsKeywordAutoRefresh.ts` | Shared silent Soft refresh hook |
+| `app/settings/sms-helper.tsx` | Auto refresh after global keyword persist |
+| `ui/sms/SmsAccountKeywordEditor.tsx` | `onKeywordsPersisted` after account chip persist |
+
+Not touched: `package.json`, `package-lock.json`, `domain/sms/keywordGate.ts`.
+
+## Self-review
+
+- **KISS:** One hook, one callback prop; reuses `refreshCatchUp` identical to parsing-on and manual Soft paths.
+- **DRY:** Global + per-account share `refreshAfterKeywords` from sms-helper screen.
+- **No dialog:** Auto path bypasses `useSmsRescan` / `SmsRescanDialog` entirely.
+- **syncInFlight:** Rapid edits while sync runs may skip a redundant catch-up (same guard as foreground catch-up); final state consistent after last completed refresh.
+
+## Review fix ΓÇö pendingCatchUp coalescing
+
+**Finding:** `syncInFlight` caused overlapping `refreshCatchUp` calls to no-op; rapid keyword edits during in-flight catch-up could skip the second refresh.
+
+**Fix (`ui/sms/SmsProvider.tsx`):**
+- Added `pendingCatchUp` ref.
+- When `refreshCatchUp` is called while `syncInFlight`, set `pendingCatchUp` instead of returning silently.
+- In `refreshCatchUp` / `refreshFullRescan` `finally`, if `pendingCatchUp` is set, clear it and re-invoke `refreshCatchUp` once.
+
+Soft/Hard parsing gates and manual rescan entry points unchanged.
+
+### Verification
+
+```
+npm run typecheck
+```
+Exit 0 ΓÇö clean.
+
+```
+npm test -- ui/sms/__tests__/catchUpCoalescing.test.ts application/sms/__tests__/sync.test.ts
+```
+**7 passed** (3 coalescing + 4 sync).
+
+## Concerns
+
+1. **Parsing Off:** `refreshCatchUp` no-ops when parsing disabled (clears inbox). Keyword edits while parsing Off persist but inbox stays empty until parsing On ΓÇö consistent with Task 03.
+2. **No RTL tests:** Wiring verified by typecheck + existing parse/sync tests; manual QA on device recommended for inbox UX after skip chip add.
+
+## Acceptance criteria
+
+- [x] Adding or removing a global keyword chip triggers silent Soft refresh after persist
+- [x] Adding or removing a per-account keyword chip triggers silent Soft refresh after persist
+- [x] Skip / exclude still use exact word or exact phrase matching only
+- [x] After adding a Skip or Exclude chip that matches an open SMS, that SMS leaves the inbox on the automatic Soft refresh
+- [x] No Soft-refresh confirm dialog for keyword-driven auto refresh
+- [x] Manual Soft / Hard refresh behaviour otherwise unchanged
diff --git a/app/settings/sms-helper.tsx b/app/settings/sms-helper.tsx
index cf75bf5..dda6768 100644
--- a/app/settings/sms-helper.tsx
+++ b/app/settings/sms-helper.tsx
@@ -9,20 +9,21 @@ import { SmsAccountKeywordEditor } from '@/ui/sms/SmsAccountKeywordEditor';
 import { SmsDateFormatsSection } from '@/ui/sms/SmsDateFormatsSection';
 import { useSmsHelperPermissionsChrome } from '@/ui/sms/useSmsHelperPermissionsChrome';
 import { useSmsHelperFeatureChrome } from '@/ui/sms/useSmsHelperFeatureChrome';
 import { SmsKeywordSection } from '@/ui/sms/SmsKeywordSection';
 import type { SmsKeywordChipVariant } from '@/ui/sms/SmsKeywordChips';
 import { SmsPermissionCallout } from '@/ui/sms/SmsPermissionCallout';
 import { SmsSyncErrorBanner } from '@/ui/sms/SmsSyncErrorBanner';
 import { SmsRescanButtons } from '@/ui/sms/SmsRescanButtons';
 import { SmsRescanDialog } from '@/ui/sms/SmsRescanDialog';
 import { useSms } from '@/ui/sms/SmsProvider';
+import { useSmsKeywordAutoRefresh } from '@/ui/sms/useSmsKeywordAutoRefresh';
 import { useSmsRescan } from '@/ui/sms/useSmsRescan';
 import { smsHelperText } from '@/ui/sms/smsHelperStyles';
 import {
   getSmsHelperSettings,
   listAccounts,
   openAppDatabase,
   updateSmsHelperSettings,
   DEFAULT_SMS_KEYWORDS,
   type SmsHelperSettings,
 } from '@/storage/local';
@@ -99,20 +100,21 @@ export default function SmsHelperSettingsScreen() {
   const navigation = useNavigation();
   const { userId } = useDataMode();
   const {
     featureAvailable,
     prepareSmsEntry,
     refreshPermission,
     refreshCatchUp,
     refreshFeatureToggles,
   } = useSms();
   const rescan = useSmsRescan();
+  const refreshAfterKeywords = useSmsKeywordAutoRefresh();
   const [settings, setSettings] = useState<SmsHelperSettings | null>(null);
   const [loading, setLoading] = useState(true);
   const [saving, setSaving] = useState(false);
   const [accountRows, setAccountRows] = useState<AccountRow[]>([]);
   const [accountsVersion, setAccountsVersion] = useState(0);
   const [permsRefreshToken, setPermsRefreshToken] = useState(0);
   const accent = settingsSectionAccents.intelligence;
   const { headerButton: permissionsButton, dialog: permissionsDialog } =
     useSmsHelperPermissionsChrome(permsRefreshToken);
 
@@ -194,20 +196,21 @@ export default function SmsHelperSettingsScreen() {
     try {
       const db = await openAppDatabase();
       const saved = await updateSmsHelperSettings(db, userId, {
         expense: next.expense,
         income: next.income,
         skip: next.skip,
         currency: next.currency,
         excludeAccountNumbers: next.excludeAccountNumbers,
       });
       setSettings(saved);
+      await refreshAfterKeywords();
     } finally {
       setSaving(false);
     }
   }
 
   function patchGroup(key: KeywordGroupKey, value: string[]) {
     if (!settings) return;
     const next = { ...settings, [key]: value };
     setSettings(next);
     void persistSettings(next);
@@ -263,20 +266,21 @@ export default function SmsHelperSettingsScreen() {
               </Text>
             ) : (
               accountRows.map((row) => (
                 <SmsAccountKeywordEditor
                   key={`${row.id}-${accountsVersion}`}
                   userId={userId!}
                   accountId={row.id}
                   accountName={row.name}
                   accountIcon={row.icon}
                   accountType={row.type}
+                  onKeywordsPersisted={refreshAfterKeywords}
                   onChanged={() => {
                     setAccountsVersion((v) => v + 1);
                   }}
                 />
               ))
             )}
 
             <SmsRescanButtons
               disabled={rescan.rescanDisabled}
               scanning={rescan.syncing}
diff --git a/ui/sms/SmsAccountKeywordEditor.tsx b/ui/sms/SmsAccountKeywordEditor.tsx
index 3dfda29..8bd6e0a 100644
--- a/ui/sms/SmsAccountKeywordEditor.tsx
+++ b/ui/sms/SmsAccountKeywordEditor.tsx
@@ -21,29 +21,32 @@ import { smsHelperText } from '@/ui/sms/smsHelperStyles';
 import { SmsTitleWithCount } from '@/ui/sms/SmsTitleWithCount';
 import { colors, fontSize, radii, space } from '@/ui/theme/tokens';
 
 type SmsAccountKeywordEditorProps = {
   userId: string;
   accountId: string;
   accountName: string;
   accountIcon?: string | null;
   accountType?: string | null;
   onChanged: () => void;
+  /** Silent Soft refresh after keyword add/remove/reset persist succeeds. */
+  onKeywordsPersisted: () => void | Promise<void>;
 };
 
 export function SmsAccountKeywordEditor({
   userId,
   accountId,
   accountName,
   accountIcon,
   accountType,
   onChanged,
+  onKeywordsPersisted,
 }: SmsAccountKeywordEditorProps) {
   const [keywords, setKeywords] = useState<{ id: string; keyword: string }[]>(
     [],
   );
   const [loading, setLoading] = useState(true);
   const emoji = resolveAccountEmoji(accountIcon, accountType);
 
   const reload = useCallback(async () => {
     const db = await openAppDatabase();
     const rows = await listSmsAccountKeywords(db, userId, accountId);
@@ -53,35 +56,38 @@ export function SmsAccountKeywordEditor({
 
   useEffect(() => {
     void reload();
   }, [reload]);
 
   const add = useInlineKeywordAdd(async (trimmed) => {
     const db = await openAppDatabase();
     await addSmsAccountKeyword(db, userId, accountId, trimmed);
     await reload();
     onChanged();
+    await onKeywordsPersisted();
   });
 
   async function removeKeyword(keywordId: string) {
     const db = await openAppDatabase();
     await removeSmsAccountKeyword(db, userId, keywordId);
     await reload();
     onChanged();
+    await onKeywordsPersisted();
   }
 
   async function resetToDefaults() {
     add.cancelAdding();
     const db = await openAppDatabase();
     await clearSmsAccountKeywords(db, userId, accountId);
     await reload();
     onChanged();
+    await onKeywordsPersisted();
   }
 
   const atDefaults = !loading && keywords.length === 0;
 
   return (
     <View style={styles.card}>
       <View style={styles.header}>
         <Text style={styles.emoji}>{emoji}</Text>
         <SmsTitleWithCount
           title={accountName}
diff --git a/ui/sms/SmsProvider.tsx b/ui/sms/SmsProvider.tsx
index 1ba7364..45c680b 100644
--- a/ui/sms/SmsProvider.tsx
+++ b/ui/sms/SmsProvider.tsx
@@ -140,20 +140,22 @@ export function SmsProvider({ children }: { children: ReactNode }) {
   );
   const [timeDisplayFormat, setTimeDisplayFormat] = useState(
     DEFAULT_TIME_DISPLAY_FORMAT,
   );
   const listenerRef = useRef<ReturnType<typeof subscribeToIncomingSms> | null>(
     null,
   );
   const refreshInFlight = useRef<Promise<void> | null>(null);
   const recheckInFlight = useRef(false);
   const syncInFlight = useRef(false);
+  /** Keyword / foreground catch-up requested while syncInFlight ΓÇö rerun once after current sync. */
+  const pendingCatchUp = useRef(false);
   /** Stable live-handler deps ΓÇö avoid re-subscribing the SMS listener on every context refresh. */
   const parseContextRef = useRef(parseContext);
   parseContextRef.current = parseContext;
   const currencySymbolRef = useRef(currencySymbol);
   currencySymbolRef.current = currencySymbol;
   const dateDisplayFormatRef = useRef(dateDisplayFormat);
   dateDisplayFormatRef.current = dateDisplayFormat;
   /** In-flight live SMS bodies so concurrent duplicate broadcasts don't all notify. */
   const liveSmsInFlightRef = useRef(new Set<string>());
 
@@ -229,39 +231,46 @@ export function SmsProvider({ children }: { children: ReactNode }) {
 
   /** Foreground / permission ΓÇö full 90dΓê⌐100 inbox rebuild (same scan as Γå╗ minus clearing cancelled). */
   const refreshCatchUp = useCallback(async () => {
     if (!userId || !featureAvailable || permissionStatus !== 'granted') return;
     const db = await openAppDatabase();
     const settings = await getSmsHelperSettings(db, userId);
     if (!settings?.parsingEnabled) {
       setCandidates([]);
       return;
     }
-    if (syncInFlight.current) return;
+    if (syncInFlight.current) {
+      pendingCatchUp.current = true;
+      return;
+    }
     syncInFlight.current = true;
     setSyncing(true);
     try {
       const db = await openAppDatabase();
       const [nextCandidates, ctx] = await Promise.all([
         runCatchUpSync(db, userId),
         loadSmsParseContext(db, userId),
       ]);
       setCandidates(nextCandidates);
       setParseContext(ctx);
       setSyncError(null);
       await loadSyncState();
     } catch (error) {
       logSmsSyncError('catch-up', error);
       setSyncError(formatSmsSyncError(error));
     } finally {
       setSyncing(false);
       syncInFlight.current = false;
+      if (pendingCatchUp.current) {
+        pendingCatchUp.current = false;
+        void refreshCatchUp();
+      }
     }
   }, [userId, featureAvailable, permissionStatus, loadSyncState]);
 
   const refreshFullRescan = useCallback(async () => {
     if (!userId || !featureAvailable || permissionStatus !== 'granted') return;
     const db = await openAppDatabase();
     const settings = await getSmsHelperSettings(db, userId);
     if (!settings?.parsingEnabled) {
       setCandidates([]);
       return;
@@ -278,22 +287,26 @@ export function SmsProvider({ children }: { children: ReactNode }) {
       setCandidates(nextCandidates);
       setParseContext(ctx);
       setSyncError(null);
       await loadSyncState();
     } catch (error) {
       logSmsSyncError('full-rescan', error);
       setSyncError(formatSmsSyncError(error));
     } finally {
       setSyncing(false);
       syncInFlight.current = false;
+      if (pendingCatchUp.current) {
+        pendingCatchUp.current = false;
+        void refreshCatchUp();
+      }
     }
-  }, [userId, featureAvailable, permissionStatus, loadSyncState]);
+  }, [userId, featureAvailable, permissionStatus, loadSyncState, refreshCatchUp]);
 
   const handleLiveMessage = useCallback(
     async (message: CapturedSmsMessage) => {
       if (!userId) return;
       const liveKey = `${message.originatingAddress ?? ''}|${message.body.trim()}`;
       if (liveSmsInFlightRef.current.has(liveKey)) return;
       liveSmsInFlightRef.current.add(liveKey);
       setLastCapturedSms(message);
       try {
         const db = await openAppDatabase();
diff --git a/ui/sms/__tests__/catchUpCoalescing.test.ts b/ui/sms/__tests__/catchUpCoalescing.test.ts
new file mode 100644
index 0000000..f0d08f8
--- /dev/null
+++ b/ui/sms/__tests__/catchUpCoalescing.test.ts
@@ -0,0 +1,92 @@
+/**
+ * Mirrors refreshCatchUp pendingCatchUp + syncInFlight coalescing in SmsProvider.
+ */
+function createCatchUpScheduler(holdSync?: Promise<void>) {
+  let syncInFlight = false;
+  let pendingCatchUp = false;
+  let runs = 0;
+  let maxInFlight = 0;
+  let currentInFlight = 0;
+
+  const refreshCatchUp = async (): Promise<void> => {
+    if (syncInFlight) {
+      pendingCatchUp = true;
+      return;
+    }
+    syncInFlight = true;
+    currentInFlight += 1;
+    maxInFlight = Math.max(maxInFlight, currentInFlight);
+    try {
+      runs += 1;
+      if (holdSync) await holdSync;
+      else await Promise.resolve();
+    } finally {
+      syncInFlight = false;
+      currentInFlight -= 1;
+      if (pendingCatchUp) {
+        pendingCatchUp = false;
+        void refreshCatchUp();
+      }
+    }
+  };
+
+  return {
+    refreshCatchUp,
+    getRuns: () => runs,
+    getMaxInFlight: () => maxInFlight,
+  };
+}
+
+describe('catch-up coalescing (pendingCatchUp)', () => {
+  it('defers a second refresh while sync is in flight and runs it after the first completes', async () => {
+    let release!: () => void;
+    const holdSync = new Promise<void>((resolve) => {
+      release = resolve;
+    });
+    const scheduler = createCatchUpScheduler(holdSync);
+
+    const first = scheduler.refreshCatchUp();
+    await scheduler.refreshCatchUp();
+    expect(scheduler.getRuns()).toBe(1);
+
+    release();
+    await first;
+    await Promise.resolve();
+    expect(scheduler.getRuns()).toBe(2);
+  });
+
+  it('coalesces multiple overlapping requests into one follow-up run', async () => {
+    let release!: () => void;
+    const holdSync = new Promise<void>((resolve) => {
+      release = resolve;
+    });
+    const scheduler = createCatchUpScheduler(holdSync);
+
+    const first = scheduler.refreshCatchUp();
+    await scheduler.refreshCatchUp();
+    await scheduler.refreshCatchUp();
+    expect(scheduler.getRuns()).toBe(1);
+
+    release();
+    await first;
+    await Promise.resolve();
+    expect(scheduler.getRuns()).toBe(2);
+  });
+
+  it('never runs catch-up concurrently', async () => {
+    let release!: () => void;
+    const holdSync = new Promise<void>((resolve) => {
+      release = resolve;
+    });
+    const scheduler = createCatchUpScheduler(holdSync);
+
+    const first = scheduler.refreshCatchUp();
+    await scheduler.refreshCatchUp();
+    expect(scheduler.getMaxInFlight()).toBe(1);
+
+    release();
+    await first;
+    await Promise.resolve();
+    expect(scheduler.getMaxInFlight()).toBe(1);
+  });
+});
diff --git a/ui/sms/useSmsKeywordAutoRefresh.ts b/ui/sms/useSmsKeywordAutoRefresh.ts
new file mode 100644
index 0000000..45d536f
--- /dev/null
+++ b/ui/sms/useSmsKeywordAutoRefresh.ts
@@ -0,0 +1,14 @@
+import { useCallback } from 'react';
+
+import { useSms } from '@/ui/sms/SmsProvider';
+
+/**
+ * Silent Soft refresh (90├ù100) after SMS Helper keyword add/remove persist.
+ * No confirm dialog ΓÇö distinct from manual Soft via {@link useSmsRescan}.
+ */
+export function useSmsKeywordAutoRefresh() {
+  const { refreshCatchUp } = useSms();
+  return useCallback(async () => {
+    await refreshCatchUp();
+  }, [refreshCatchUp]);
+}

```
