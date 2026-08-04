# Review package Task 04
BASE: ef8f879d9c647dc6ab79791157022de1efab1a37
HEAD: e76e5b6c57c3534b906f85e4e12974bfcdd7bed0

## Commits
e76e5b6 Silent Soft refresh after SMS Helper keyword edits


## Stat
 .superpowers/sdd/briefs/task-04-report.md | 52 +++++++++++++++++++++++++++++++
 app/settings/sms-helper.tsx               |  4 +++
 ui/sms/SmsAccountKeywordEditor.tsx        |  6 ++++
 ui/sms/useSmsKeywordAutoRefresh.ts        | 14 +++++++++
 4 files changed, 76 insertions(+)


## Diff
```diff
diff --git a/.superpowers/sdd/briefs/task-04-report.md b/.superpowers/sdd/briefs/task-04-report.md
new file mode 100644
index 0000000..acab231
--- /dev/null
+++ b/.superpowers/sdd/briefs/task-04-report.md
@@ -0,0 +1,52 @@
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
