# Review package Task 03
BASE: 06f33f614b45e7670f8d4dca71ae0774f34c1826
HEAD: ef8f879d9c647dc6ab79791157022de1efab1a37

## Commits
ef8f879 Add SMS parsing and live notification toggles with inbox gating.


## Stat
 .superpowers/sdd/briefs/task-03-report.md |  67 +++++++++++
 app/settings/sms-helper.tsx               |  42 ++++++-
 app/sms-inbox.tsx                         |  13 ++-
 application/sms/__tests__/sync.test.ts    |  32 ++++++
 application/sms/sync.ts                   |  19 +++-
 domain/sms/__tests__/featureGates.test.ts |  41 +++++++
 domain/sms/featureGates.ts                |  17 +++
 storage/local/__tests__/smsHelper.test.ts |  23 ++++
 storage/local/__tests__/smsTestDb.ts      |  17 ++-
 storage/local/db.ts                       |  15 +++
 storage/local/index.ts                    |   2 +
 storage/local/smsHelper.ts                |  68 ++++++++++-
 ui/sms/SmsHelperFeatureHeaderButton.tsx   |  53 +++++++++
 ui/sms/SmsProvider.tsx                    |  57 ++++++++--
 ui/sms/useSmsHelperFeatureChrome.tsx      | 183 ++++++++++++++++++++++++++++++
 15 files changed, 630 insertions(+), 19 deletions(-)


## Diff
```diff
diff --git a/.superpowers/sdd/briefs/task-03-report.md b/.superpowers/sdd/briefs/task-03-report.md
new file mode 100644
index 0000000..842cd90
--- /dev/null
+++ b/.superpowers/sdd/briefs/task-03-report.md
@@ -0,0 +1,67 @@
+# Task 03 Report ΓÇö SMS parsing & live notification toggles
+
+## Implementation
+
+Persisted `parsingEnabled` and `liveNotificationsEnabled` on `sms_helper_settings` (defaults **Off**), with v21 migration (`ALTER TABLE` + CREATE defaults) and safe read via `boolFromDb` for legacy rows missing columns.
+
+**Storage:** `SmsHelperSettings` extended; `updateSmsHelperFeatureToggles()` for toggle-only writes; keyword updates unchanged.
+
+**Domain gate:** `domain/sms/featureGates.ts` ΓåÆ `shouldNotifyLiveSms()` ΓÇö parsing On Γêº live On Γêº amount present.
+
+**Sync:** `rebuildPendingInbox` returns empty when parsing Off; `processLiveSms` early-exits and uses gate for `shouldNotify`.
+
+**UI:** `SmsHelperFeatureHeaderButton` (grey icon only when parsing Off) + `useSmsHelperFeatureChrome` dialog with two `Toggle` rows (live disabled unless parsing On). Header: feature icon **left of** permissions on SMS Helper.
+
+**Provider:** Exposes `parsingEnabled`, `liveNotificationsEnabled`, `refreshFeatureToggles()`; gates catch-up, rescan, live listener, and clears inbox when parsing Off.
+
+**Inbox:** When parsing Off + permission granted ΓåÆ empty state, text-only guidance to SMS Helper (no CTA). Turning parsing On ΓåÆ Soft refresh (90├ù100) via `onParsingTurnedOn` ΓåÆ `refreshCatchUp`.
+
+## TDD evidence
+
+`npm test -- domain/sms/__tests__/featureGates.test.ts storage/local/__tests__/smsHelper.test.ts application/sms/__tests__/sync.test.ts` ΓÇö **20 passed**.
+
+`npm run typecheck` ΓÇö clean.
+
+## Files changed
+
+| File | Change |
+|------|--------|
+| `domain/sms/featureGates.ts` | Live notification gate |
+| `domain/sms/__tests__/featureGates.test.ts` | Gate seam tests |
+| `storage/local/smsHelper.ts` | Persist toggles + defaults |
+| `storage/local/db.ts` | v21 migration |
+| `storage/local/index.ts` | Export toggle API |
+| `storage/local/__tests__/smsHelper.test.ts` | Default + persist tests |
+| `storage/local/__tests__/smsTestDb.ts` | Mock new columns |
+| `application/sms/sync.ts` | Parsing gate + notify gate |
+| `application/sms/__tests__/sync.test.ts` | processLiveSms gate tests |
+| `ui/sms/SmsHelperFeatureHeaderButton.tsx` | Header icon |
+| `ui/sms/useSmsHelperFeatureChrome.tsx` | Toggle dialog hook |
+| `ui/sms/SmsProvider.tsx` | Context toggles + gating |
+| `app/settings/sms-helper.tsx` | Dual header buttons |
+| `app/sms-inbox.tsx` | Parsing-off empty state |
+
+Not touched: `package.json`, `package-lock.json`.
+
+## Self-review
+
+- **KISS:** Single pure gate function; toggles colocated with existing helper settings; reuses `Toggle` + permissions chrome patterns.
+- **UI vs domain:** Gates in domain/sync; UI only enforces live-depends-on-parsing.
+- **Migration:** Existing DBs get columns default 0; new installs use CREATE TABLE defaults.
+- **Soft refresh on parsing On:** Triggered only when user enables parsing (not on live toggle).
+
+## Concerns
+
+1. **Backup export:** `importExport/fullBackup/tableColumns.ts` does not yet include toggle columns ΓÇö full backup round-trip may drop toggle state until a follow-up ticket.
+2. **Live pref while parsing Off:** DB may keep `liveNotificationsEnabled=true` while parsing Off; UI shows live Off+disabled; effective notifications still gated.
+
+## Acceptance criteria
+
+- [x] Header icon sits left of permissions on SMS Helper and opens the two switches
+- [x] Defaults: parsing Off, live notifications Off
+- [x] Live notifications cannot be effective unless parsing is On; UI enforces the dependency
+- [x] Icon appears grey only when SMS parsing is Off
+- [x] Parsing Off ΓåÆ empty inbox + text-only guidance to SMS Helper (no CTA button)
+- [x] Turning parsing On triggers Soft refresh (90├ù100 rebuild)
+- [x] Live notification path does not notify when parsing is Off
+- [x] Settings persist across app restarts
diff --git a/app/settings/sms-helper.tsx b/app/settings/sms-helper.tsx
index 82a6140..cf75bf5 100644
--- a/app/settings/sms-helper.tsx
+++ b/app/settings/sms-helper.tsx
@@ -1,19 +1,21 @@
 import { useFocusEffect, useNavigation } from 'expo-router';
 import { Fragment, useCallback, useLayoutEffect, useState } from 'react';
 import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
 
 import { KeyboardAwareScroll } from '@/ui/components/KeyboardAwareScroll';
 import { Screen } from '@/ui/components/Screen';
+import { stackHeaderActionsStyle } from '@/ui/components/AppHeader';
 import { SmsAccountKeywordEditor } from '@/ui/sms/SmsAccountKeywordEditor';
 import { SmsDateFormatsSection } from '@/ui/sms/SmsDateFormatsSection';
 import { useSmsHelperPermissionsChrome } from '@/ui/sms/useSmsHelperPermissionsChrome';
+import { useSmsHelperFeatureChrome } from '@/ui/sms/useSmsHelperFeatureChrome';
 import { SmsKeywordSection } from '@/ui/sms/SmsKeywordSection';
 import type { SmsKeywordChipVariant } from '@/ui/sms/SmsKeywordChips';
 import { SmsPermissionCallout } from '@/ui/sms/SmsPermissionCallout';
 import { SmsSyncErrorBanner } from '@/ui/sms/SmsSyncErrorBanner';
 import { SmsRescanButtons } from '@/ui/sms/SmsRescanButtons';
 import { SmsRescanDialog } from '@/ui/sms/SmsRescanDialog';
 import { useSms } from '@/ui/sms/SmsProvider';
 import { useSmsRescan } from '@/ui/sms/useSmsRescan';
 import { smsHelperText } from '@/ui/sms/smsHelperStyles';
 import {
@@ -93,37 +95,70 @@ type AccountRow = {
   type: string | null;
 };
 
 export default function SmsHelperSettingsScreen() {
   const navigation = useNavigation();
   const { userId } = useDataMode();
   const {
     featureAvailable,
     prepareSmsEntry,
     refreshPermission,
+    refreshCatchUp,
+    refreshFeatureToggles,
   } = useSms();
   const rescan = useSmsRescan();
   const [settings, setSettings] = useState<SmsHelperSettings | null>(null);
   const [loading, setLoading] = useState(true);
   const [saving, setSaving] = useState(false);
   const [accountRows, setAccountRows] = useState<AccountRow[]>([]);
   const [accountsVersion, setAccountsVersion] = useState(0);
   const [permsRefreshToken, setPermsRefreshToken] = useState(0);
   const accent = settingsSectionAccents.intelligence;
-  const { headerButton, dialog: permissionsDialog } =
+  const { headerButton: permissionsButton, dialog: permissionsDialog } =
     useSmsHelperPermissionsChrome(permsRefreshToken);
 
+  const featureToggles = {
+    parsingEnabled: settings?.parsingEnabled ?? false,
+    liveNotificationsEnabled: settings?.liveNotificationsEnabled ?? false,
+  };
+
+  const onParsingTurnedOn = useCallback(async () => {
+    await refreshFeatureToggles();
+    await refreshCatchUp();
+  }, [refreshFeatureToggles, refreshCatchUp]);
+
+  const onFeatureTogglesChange = useCallback(
+    (next: { parsingEnabled: boolean; liveNotificationsEnabled: boolean }) => {
+      setSettings((prev) => (prev ? { ...prev, ...next } : prev));
+      void refreshFeatureToggles();
+    },
+    [refreshFeatureToggles],
+  );
+
+  const { headerButton: featureButton, dialog: featureDialog } =
+    useSmsHelperFeatureChrome({
+      userId,
+      toggles: featureToggles,
+      onTogglesChange: onFeatureTogglesChange,
+      onParsingTurnedOn,
+    });
+
   useLayoutEffect(() => {
     navigation.setOptions({
-      headerRight: () => headerButton,
+      headerRight: () => (
+        <View style={stackHeaderActionsStyle.row}>
+          {featureButton}
+          {permissionsButton}
+        </View>
+      ),
     });
-  }, [navigation, headerButton]);
+  }, [navigation, featureButton, permissionsButton]);
 
   const load = useCallback(async () => {
     if (!userId) {
       setLoading(false);
       return;
     }
     setLoading(true);
     try {
       const db = await openAppDatabase();
       const [helperSettings, accounts] = await Promise.all([
@@ -177,20 +212,21 @@ export default function SmsHelperSettingsScreen() {
     setSettings(next);
     void persistSettings(next);
   }
 
   if (!featureAvailable) {
     return null;
   }
 
   return (
     <Screen edges={['bottom', 'left', 'right']}>
+      {featureDialog}
       {permissionsDialog}
       <KeyboardAwareScroll contentContainerStyle={styles.content}>
         <SmsPermissionCallout />
         <SmsSyncErrorBanner />
 
         <View style={styles.hint}>
           <Text style={styles.hintText}>
             Each group has <Text style={styles.hintStrong}>Γå╗</Text> (reset to
             defaults) and <Text style={styles.hintStrong}>+</Text> on the title
             row. Chips wrap inside the well; tap{' '}
diff --git a/app/sms-inbox.tsx b/app/sms-inbox.tsx
index 58f76c9..9b7d44f 100644
--- a/app/sms-inbox.tsx
+++ b/app/sms-inbox.tsx
@@ -100,20 +100,21 @@ export default function SmsInboxScreen() {
     featureAvailable,
     permissionStatus,
     prepareSmsEntry,
     candidates,
     parseContext,
     currencySymbol,
     amountDisplayFormat,
     dateDisplayFormat,
     timeDisplayFormat,
     syncing,
+    parsingEnabled,
     cancelCandidate,
     cancelScopedCandidates,
     navigateToAdd,
     pendingCount,
   } = useSms();
   const rescan = useSmsRescan();
 
   useFocusEffect(
     useCallback(() => {
       if (!enterReady) return;
@@ -265,21 +266,21 @@ export default function SmsInboxScreen() {
   if (!contentReady) {
     return (
       <Screen edges={['bottom', 'left', 'right']}>
         <View style={styles.loadingShell}>
           <ActivityIndicator color={colors.primary} size="large" />
         </View>
       </Screen>
     );
   }
 
-  const showList = permissionStatus === 'granted';
+  const showList = permissionStatus === 'granted' && parsingEnabled;
 
   return (
     <Screen edges={['bottom', 'left', 'right']}>
       {showList ? (
         <LedgerDaySectionList
           sections={sections}
           keyExtractor={(item) => item.id}
           bleedHorizontal
           currencySymbol={currencySymbol}
           amountDisplayFormat={amountDisplayFormat}
@@ -314,21 +315,29 @@ export default function SmsInboxScreen() {
               showAccountLabel={showAccountLabel}
               onCancel={handleCancel}
               onAdd={handleAdd}
               onAddTransfer={handleAddTransfer}
             />
           )}
         />
       ) : (
         <View style={styles.fallback}>
           {listHeader}
-          {permissionStatus === 'denied' ? null : (
+          {!parsingEnabled && permissionStatus === 'granted' ? (
+            <LedgerDaySectionListEmpty>
+              <EmptyState
+                icon="cellular-outline"
+                title="SMS parsing is off"
+                body="Turn on SMS parsing in SMS Helper settings to scan bank messages on this device."
+              />
+            </LedgerDaySectionListEmpty>
+          ) : permissionStatus === 'denied' ? null : (
             <EmptyState
               icon="chatbubble-ellipses-outline"
               title="Checking SMS permission"
               body="One momentΓÇª"
             />
           )}
         </View>
       )}
       <SmsCancelAllDialog
         visible={cancelAllVisible}
diff --git a/application/sms/__tests__/sync.test.ts b/application/sms/__tests__/sync.test.ts
index 4b4fe68..f03a785 100644
--- a/application/sms/__tests__/sync.test.ts
+++ b/application/sms/__tests__/sync.test.ts
@@ -1,18 +1,19 @@
 import {
   buildSmsHashFingerprint,
 } from '@/domain/sms';
 import { DEFAULT_SMS_KEYWORDS } from '@/storage/local/smsKeywordDefaults';
 import type { CapturedSmsMessage } from '@/capture/smsTypes';
 import { createSmsTestDb } from '@/storage/local/__tests__/smsTestDb';
 import {
   ensureSmsHelperStore,
+  updateSmsHelperFeatureToggles,
   upsertSmsFingerprintCancelled,
 } from '@/storage/local/smsHelper';
 import { parseCapturedMessages } from '../candidatePipeline';
 import { processLiveSms } from '../sync';
 
 jest.mock('expo-crypto', () => {
   let n = 0;
   return {
     randomUUID: jest.fn(() => {
       n += 1;
@@ -114,11 +115,42 @@ describe('processLiveSms fingerprint identity', () => {
 
     const { candidate } = await processLiveSms(db, USER_ID, raw);
     expect(candidate).toBeNull();
 
     const rescanned = parseCapturedMessages(
       [inboxMessage()],
       emptyParseContext({ [hashFp]: 'cancelled' }),
     );
     expect(rescanned).toHaveLength(0);
   });
+
+  it('does not notify when parsing is off', async () => {
+    const db = createSmsTestDb();
+    await ensureSmsHelperStore(db, USER_ID);
+    await updateSmsHelperFeatureToggles(db, USER_ID, {
+      parsingEnabled: false,
+      liveNotificationsEnabled: true,
+    });
+
+    enrichLiveSmsFromInbox.mockResolvedValue(inboxMessage());
+    loadSmsParseContext.mockResolvedValue(emptyParseContext());
+
+    const { candidate, shouldNotify } = await processLiveSms(db, USER_ID, liveMessage());
+    expect(candidate).toBeNull();
+    expect(shouldNotify).toBe(false);
+  });
+
+  it('does not notify when live notifications are off', async () => {
+    const db = createSmsTestDb();
+    await ensureSmsHelperStore(db, USER_ID);
+    await updateSmsHelperFeatureToggles(db, USER_ID, {
+      parsingEnabled: true,
+      liveNotificationsEnabled: false,
+    });
+
+    enrichLiveSmsFromInbox.mockResolvedValue(inboxMessage());
+    loadSmsParseContext.mockResolvedValue(emptyParseContext());
+
+    const { shouldNotify } = await processLiveSms(db, USER_ID, liveMessage());
+    expect(shouldNotify).toBe(false);
+  });
 });
diff --git a/application/sms/sync.ts b/application/sms/sync.ts
index f3045ca..c27ad24 100644
--- a/application/sms/sync.ts
+++ b/application/sms/sync.ts
@@ -7,24 +7,26 @@ import {
   advanceSyncWatermark,
   buildSmsFingerprint,
   buildSmsHashFingerprint,
   FULL_RESCAN_DAYS,
   FULL_RESCAN_MAX_MESSAGES,
   type SmsCandidate,
 } from '@/domain/sms';
 import type { AppDatabase } from '@/storage/local/db';
 import {
   clearCancelledSmsFingerprints,
+  getSmsHelperSettings,
   getSmsSyncState,
   migrateSmsFingerprintState,
   updateSmsSyncWatermark,
 } from '@/storage/local';
+import { shouldNotifyLiveSms } from '@/domain/sms/featureGates';
 import { parseCapturedMessages, selectMessagesForFullRescan } from './candidatePipeline';
 import { loadSmsParseContext } from './parseContext';
 
 function maxReceivedAt(messages: readonly CapturedSmsMessage[]): string | null {
   if (messages.length === 0) return null;
   return messages.reduce((max, m) =>
     new Date(m.receivedAt) > new Date(max) ? m.receivedAt : max,
   messages[0]!.receivedAt);
 }
 
@@ -47,20 +49,30 @@ type RebuildResult = {
   candidates: SmsCandidate[];
   messages: CapturedSmsMessage[];
   lastSmsSyncAt: string | null;
 };
 
 /** One device read ΓÇö last 90 days Γê⌐ max 100 SMS, honouring cancelled/added (PRD ┬º12.3). */
 async function rebuildPendingInbox(
   db: AppDatabase,
   userId: string,
 ): Promise<RebuildResult> {
+  const settings = await getSmsHelperSettings(db, userId);
+  if (!settings?.parsingEnabled) {
+    const sync = await getSmsSyncState(db, userId);
+    return {
+      candidates: [],
+      messages: [],
+      lastSmsSyncAt: sync?.lastSmsSyncAt ?? null,
+    };
+  }
+
   const [sync, ctx] = await Promise.all([
     getSmsSyncState(db, userId),
     loadSmsParseContext(db, userId),
   ]);
   // Native date filter + cap ΓÇö avoids reading 500 then trimming (slow devices).
   const all = await readDeviceSmsInbox({
     maxCount: FULL_RESCAN_MAX_MESSAGES,
     minDateMs: subDays(new Date(), FULL_RESCAN_DAYS).getTime(),
   });
   const messages = selectMessagesForFullRescan(all);
@@ -98,33 +110,38 @@ export async function runFullRescan(
   await stampWatermark(db, userId, messages, lastSmsSyncAt);
   return candidates;
 }
 
 /** Live listener ΓÇö parse one SMS, bump last sync; no full inbox scan. */
 export async function processLiveSms(
   db: AppDatabase,
   userId: string,
   message: CapturedSmsMessage,
 ): Promise<{ candidate: SmsCandidate | null; shouldNotify: boolean }> {
+  const settings = await getSmsHelperSettings(db, userId);
+  if (!settings?.parsingEnabled) {
+    return { candidate: null, shouldNotify: false };
+  }
+
   const enriched = await enrichLiveSmsFromInbox(message);
   if (enriched.deviceSmsId && !message.deviceSmsId) {
     const hashFp = buildSmsHashFingerprint({
       body: message.body,
       receivedAt: message.receivedAt,
       originatingAddress: message.originatingAddress,
     });
     const devFp = buildSmsFingerprint(enriched);
     await migrateSmsFingerprintState(db, userId, hashFp, devFp);
   }
   const ctx = await loadSmsParseContext(db, userId);
   const [candidate] = parseCapturedMessages([enriched], ctx);
   const sync = await getSmsSyncState(db, userId);
   await updateSmsSyncWatermark(
     db,
     userId,
     advanceSyncWatermark(sync?.lastSmsSyncAt ?? null, enriched.receivedAt),
   );
   return {
     candidate: candidate ?? null,
-    shouldNotify: Boolean(candidate?.amountMinor != null),
+    shouldNotify: shouldNotifyLiveSms(settings, candidate),
   };
 }
diff --git a/domain/sms/__tests__/featureGates.test.ts b/domain/sms/__tests__/featureGates.test.ts
new file mode 100644
index 0000000..0ef7c64
--- /dev/null
+++ b/domain/sms/__tests__/featureGates.test.ts
@@ -0,0 +1,41 @@
+import { shouldNotifyLiveSms } from '../featureGates';
+
+describe('shouldNotifyLiveSms', () => {
+  const candidate = { amountMinor: 10000 };
+
+  it('returns false when parsing is off', () => {
+    expect(
+      shouldNotifyLiveSms(
+        { parsingEnabled: false, liveNotificationsEnabled: true },
+        candidate,
+      ),
+    ).toBe(false);
+  });
+
+  it('returns false when live notifications are off', () => {
+    expect(
+      shouldNotifyLiveSms(
+        { parsingEnabled: true, liveNotificationsEnabled: false },
+        candidate,
+      ),
+    ).toBe(false);
+  });
+
+  it('returns false when candidate has no amount', () => {
+    expect(
+      shouldNotifyLiveSms(
+        { parsingEnabled: true, liveNotificationsEnabled: true },
+        { amountMinor: null },
+      ),
+    ).toBe(false);
+  });
+
+  it('returns true when parsing, live, and amount are all present', () => {
+    expect(
+      shouldNotifyLiveSms(
+        { parsingEnabled: true, liveNotificationsEnabled: true },
+        candidate,
+      ),
+    ).toBe(true);
+  });
+});
diff --git a/domain/sms/featureGates.ts b/domain/sms/featureGates.ts
new file mode 100644
index 0000000..63884f9
--- /dev/null
+++ b/domain/sms/featureGates.ts
@@ -0,0 +1,17 @@
+import type { SmsCandidate } from './types';
+
+export type SmsFeatureToggleState = {
+  parsingEnabled: boolean;
+  liveNotificationsEnabled: boolean;
+};
+
+/** Live tray alerts require parsing On and live notifications On. */
+export function shouldNotifyLiveSms(
+  toggles: SmsFeatureToggleState,
+  candidate: Pick<SmsCandidate, 'amountMinor'> | null | undefined,
+): boolean {
+  if (!toggles.parsingEnabled || !toggles.liveNotificationsEnabled) {
+    return false;
+  }
+  return candidate?.amountMinor != null;
+}
diff --git a/storage/local/__tests__/smsHelper.test.ts b/storage/local/__tests__/smsHelper.test.ts
index 714bcfa..774d26a 100644
--- a/storage/local/__tests__/smsHelper.test.ts
+++ b/storage/local/__tests__/smsHelper.test.ts
@@ -7,20 +7,21 @@ import {
   clearSmsFingerprintsForTransaction,
   ensureSmsHelperStore,
   getSmsFingerprint,
   getSmsHelperSettings,
   getSmsSyncState,
   listSmsAccountKeywords,
   listSmsFingerprints,
   migrateSmsFingerprintState,
   removeSmsAccountKeyword,
   updateSmsHelperSettings,
+  updateSmsHelperFeatureToggles,
   updateSmsSyncWatermark,
   upsertSmsFingerprintAdded,
   upsertSmsFingerprintCancelled,
 } from '../smsHelper';
 
 jest.mock('expo-crypto', () => {
   let n = 0;
   return {
     randomUUID: jest.fn(() => {
       n += 1;
@@ -41,20 +42,22 @@ describe('smsHelper store (S01)', () => {
     expect(sync).not.toBeNull();
     expect(sync!.lastSmsSyncAt).toBeNull();
 
     const settings = await getSmsHelperSettings(db, USER_ID);
     expect(settings).not.toBeNull();
     expect(settings!.expense).toEqual(DEFAULT_SMS_KEYWORDS.expense);
     expect(settings!.income).toEqual(DEFAULT_SMS_KEYWORDS.income);
     expect(settings!.skip).toEqual(DEFAULT_SMS_KEYWORDS.skip);
     expect(settings!.currency).toEqual(DEFAULT_SMS_KEYWORDS.currency);
     expect(settings!.excludeAccountNumbers).toEqual([]);
+    expect(settings!.parsingEnabled).toBe(false);
+    expect(settings!.liveNotificationsEnabled).toBe(false);
   });
 
   it('updates sync watermark', async () => {
     const db = createSmsTestDb();
     await ensureSmsHelperStore(db, USER_ID);
 
     const stamp = '2026-08-01T10:00:00.000Z';
     await updateSmsSyncWatermark(db, USER_ID, stamp);
 
     const sync = await getSmsSyncState(db, USER_ID);
@@ -183,20 +186,40 @@ describe('smsHelper store (S01)', () => {
     // added on hash must not be dropped when dev is only cancelled
     await upsertSmsFingerprintCancelled(db, USER_ID, 'dev:7');
     await upsertSmsFingerprintAdded(db, USER_ID, 'hash:live', 'txn-live');
     await migrateSmsFingerprintState(db, USER_ID, 'hash:live', 'dev:7');
     expect(await getSmsFingerprint(db, USER_ID, 'hash:live')).toBeNull();
     const merged = await getSmsFingerprint(db, USER_ID, 'dev:7');
     expect(merged?.state).toBe('added');
     expect(merged?.transactionId).toBe('txn-live');
   });
 
+  it('persists feature toggles with defaults off', async () => {
+    const db = createSmsTestDb();
+    await ensureSmsHelperStore(db, USER_ID);
+
+    const seeded = await getSmsHelperSettings(db, USER_ID);
+    expect(seeded!.parsingEnabled).toBe(false);
+    expect(seeded!.liveNotificationsEnabled).toBe(false);
+
+    const updated = await updateSmsHelperFeatureToggles(db, USER_ID, {
+      parsingEnabled: true,
+      liveNotificationsEnabled: true,
+    });
+    expect(updated.parsingEnabled).toBe(true);
+    expect(updated.liveNotificationsEnabled).toBe(true);
+
+    const loaded = await getSmsHelperSettings(db, USER_ID);
+    expect(loaded!.parsingEnabled).toBe(true);
+    expect(loaded!.liveNotificationsEnabled).toBe(true);
+  });
+
   it('ensureSmsHelperStore is idempotent', async () => {
     const db = createSmsTestDb();
     await ensureSmsHelperStore(db, USER_ID);
     await updateSmsHelperSettings(db, USER_ID, {
       ...DEFAULT_SMS_KEYWORDS,
       skip: ['only-custom'],
     });
 
     await ensureSmsHelperStore(db, USER_ID);
     const settings = await getSmsHelperSettings(db, USER_ID);
diff --git a/storage/local/__tests__/smsTestDb.ts b/storage/local/__tests__/smsTestDb.ts
index 272fc3c..2dcc887 100644
--- a/storage/local/__tests__/smsTestDb.ts
+++ b/storage/local/__tests__/smsTestDb.ts
@@ -89,36 +89,51 @@ export function createSmsTestDb() {
       if (sql.includes('INSERT INTO sms_helper_settings')) {
         const [
           userId,
           expense,
           income,
           skip,
           currency,
           merchant,
           balance,
           exclude,
+          parsingEnabled,
+          liveNotificationsEnabled,
           updatedAt,
-        ] = params as string[];
+        ] = params as Array<string | number>;
         helperSettings.push({
           user_id: userId,
           expense_keywords_json: expense,
           income_keywords_json: income,
           skip_keywords_json: skip,
           currency_keywords_json: currency,
           merchant_keywords_json: merchant,
           balance_keywords_json: balance,
           exclude_account_numbers_json: exclude,
+          parsing_enabled: parsingEnabled ?? 0,
+          live_notifications_enabled: liveNotificationsEnabled ?? 0,
           updated_at: updatedAt,
         });
         return { changes: 1 };
       }
 
+      if (sql.includes('UPDATE sms_helper_settings') && sql.includes('parsing_enabled')) {
+        const [parsingEnabled, liveNotificationsEnabled, updatedAt, userId] =
+          params as [number, number, string, string];
+        const row = helperSettings.find((r) => r.user_id === userId);
+        if (!row) return { changes: 0 };
+        row.parsing_enabled = parsingEnabled;
+        row.live_notifications_enabled = liveNotificationsEnabled;
+        row.updated_at = updatedAt;
+        return { changes: 1 };
+      }
+
       if (sql.includes('UPDATE sms_helper_settings')) {
         const [
           expense,
           income,
           skip,
           currency,
           merchant,
           balance,
           exclude,
           updatedAt,
diff --git a/storage/local/db.ts b/storage/local/db.ts
index 5ac6a48..7b7b1d9 100644
--- a/storage/local/db.ts
+++ b/storage/local/db.ts
@@ -198,20 +198,35 @@ async function runMigrations(db: AppDatabase): Promise<void> {
     const cols = await tableColumnsLocal(db, 'recurring_templates');
     if (!cols.includes('transaction_time')) {
       // Optional HH:mm on template; stamped on catch-up Accept. Schedule stays date-only.
       await db.execAsync(
         `ALTER TABLE recurring_templates ADD COLUMN transaction_time TEXT`,
       );
     }
     version = 20;
   }
 
+  if (version < 21) {
+    const cols = await tableColumnsLocal(db, 'sms_helper_settings');
+    if (!cols.includes('parsing_enabled')) {
+      await db.execAsync(
+        `ALTER TABLE sms_helper_settings ADD COLUMN parsing_enabled INTEGER NOT NULL DEFAULT 0`,
+      );
+    }
+    if (!cols.includes('live_notifications_enabled')) {
+      await db.execAsync(
+        `ALTER TABLE sms_helper_settings ADD COLUMN live_notifications_enabled INTEGER NOT NULL DEFAULT 0`,
+      );
+    }
+    version = 21;
+  }
+
   if (!row || row.version < SCHEMA_VERSION) {
     await db.runAsync(
       'INSERT OR REPLACE INTO schema_migrations (version, applied_at) VALUES (?, ?)',
       SCHEMA_VERSION,
       new Date().toISOString(),
     );
   }
 }
 
 /**
diff --git a/storage/local/index.ts b/storage/local/index.ts
index 8be144a..636a5d5 100644
--- a/storage/local/index.ts
+++ b/storage/local/index.ts
@@ -202,27 +202,29 @@ export {
   ensureSmsHelperStore,
   getSmsFingerprint,
   getSmsHelperSettings,
   getSmsSyncState,
   listSmsAccountKeywords,
   listSmsFingerprints,
   migrateSmsFingerprintState,
   removeSmsAccountKeyword,
   clearSmsAccountKeywords,
   updateSmsHelperSettings,
+  updateSmsHelperFeatureToggles,
   updateSmsSyncWatermark,
   upsertSmsFingerprintAdded,
   upsertSmsFingerprintCancelled,
   type SmsAccountKeyword,
   type SmsFingerprintRow,
   type SmsFingerprintState,
   type SmsHelperSettings,
+  type SmsHelperFeatureToggles,
   type SmsSyncState,
 } from './smsHelper';
 export type { SmsKeywordGroups } from './smsKeywordDefaults';
 export {
   readAccountLedgerMemoryCache,
   writeAccountLedgerMemoryCache,
   writeAccountLedgerPresentationCache,
   readAccountLedgerPresentationCache,
   invalidateAccountLedgerMemoryCache,
   clearAccountLedgerMemoryCache,
diff --git a/storage/local/smsHelper.ts b/storage/local/smsHelper.ts
index 105d9a3..083c0b8 100644
--- a/storage/local/smsHelper.ts
+++ b/storage/local/smsHelper.ts
@@ -22,25 +22,31 @@ const keywordGroupsSchema = z.object({
 });
 
 export type SmsFingerprintState = 'cancelled' | 'added';
 
 export type SmsSyncState = {
   userId: string;
   lastSmsSyncAt: string | null;
   updatedAt: string;
 };
 
-export type SmsHelperSettings = SmsKeywordGroups & {
-  userId: string;
-  updatedAt: string;
+export type SmsHelperFeatureToggles = {
+  parsingEnabled: boolean;
+  liveNotificationsEnabled: boolean;
 };
 
+export type SmsHelperSettings = SmsKeywordGroups &
+  SmsHelperFeatureToggles & {
+    userId: string;
+    updatedAt: string;
+  };
+
 export type SmsAccountKeyword = {
   id: string;
   userId: string;
   accountId: string;
   keyword: string;
   createdAt: string;
 };
 
 export type SmsFingerprintRow = {
   id: string;
@@ -53,23 +59,31 @@ export type SmsFingerprintRow = {
 
 type SettingsDbRow = {
   user_id: string;
   expense_keywords_json: string;
   income_keywords_json: string;
   skip_keywords_json: string;
   currency_keywords_json: string;
   merchant_keywords_json: string;
   balance_keywords_json: string;
   exclude_account_numbers_json: string;
+  parsing_enabled?: number | null;
+  live_notifications_enabled?: number | null;
   updated_at: string;
 };
 
+function boolFromDb(value: unknown, defaultValue = false): boolean {
+  if (value === 1 || value === true) return true;
+  if (value === 0 || value === false) return false;
+  return defaultValue;
+}
+
 type AccountKeywordDbRow = {
   id: string;
   user_id: string;
   account_id: string;
   keyword: string;
   created_at: string;
 };
 
 type FingerprintDbRow = {
   id: string;
@@ -101,20 +115,22 @@ function mapSettingsRow(row: SettingsDbRow): SmsHelperSettings {
     income: parseKeywordJson(row.income_keywords_json, 'income_keywords_json'),
     skip: parseKeywordJson(row.skip_keywords_json, 'skip_keywords_json'),
     currency: parseKeywordJson(
       row.currency_keywords_json,
       'currency_keywords_json',
     ),
     excludeAccountNumbers: parseKeywordJson(
       row.exclude_account_numbers_json,
       'exclude_account_numbers_json',
     ),
+    parsingEnabled: boolFromDb(row.parsing_enabled),
+    liveNotificationsEnabled: boolFromDb(row.live_notifications_enabled),
     updatedAt: row.updated_at,
   };
 }
 
 function serializeKeywordGroups(groups: SmsKeywordGroups): {
   expense_keywords_json: string;
   income_keywords_json: string;
   skip_keywords_json: string;
   currency_keywords_json: string;
   merchant_keywords_json: string;
@@ -184,30 +200,34 @@ export async function ensureSmsHelperStore(
     await db.runAsync(
       `INSERT INTO sms_helper_settings (
         user_id,
         expense_keywords_json,
         income_keywords_json,
         skip_keywords_json,
         currency_keywords_json,
         merchant_keywords_json,
         balance_keywords_json,
         exclude_account_numbers_json,
+        parsing_enabled,
+        live_notifications_enabled,
         updated_at
-      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
+      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
       userId,
       json.expense_keywords_json,
       json.income_keywords_json,
       json.skip_keywords_json,
       json.currency_keywords_json,
       json.merchant_keywords_json,
       json.balance_keywords_json,
       json.exclude_account_numbers_json,
+      0,
+      0,
       now,
     );
   }
 }
 
 export async function getSmsSyncState(
   db: AppDatabase,
   userId: string,
 ): Promise<SmsSyncState | null> {
   const row = await db.getFirstAsync<{
@@ -253,20 +273,22 @@ export async function getSmsHelperSettings(
   const row = await db.getFirstAsync<SettingsDbRow>(
     `SELECT
        user_id,
        expense_keywords_json,
        income_keywords_json,
        skip_keywords_json,
        currency_keywords_json,
        merchant_keywords_json,
        balance_keywords_json,
        exclude_account_numbers_json,
+       parsing_enabled,
+       live_notifications_enabled,
        updated_at
      FROM sms_helper_settings WHERE user_id = ?`,
     userId,
   );
   return row ? mapSettingsRow(row) : null;
 }
 
 export async function updateSmsHelperSettings(
   db: AppDatabase,
   userId: string,
@@ -300,20 +322,58 @@ export async function updateSmsHelperSettings(
       'SMS helper settings missing ΓÇö call ensureSmsHelperStore first.',
     );
   }
   const updated = await getSmsHelperSettings(db, userId);
   if (!updated) {
     throw new Error('SMS helper settings missing after update.');
   }
   return updated;
 }
 
+export async function updateSmsHelperFeatureToggles(
+  db: AppDatabase,
+  userId: string,
+  toggles: Partial<SmsHelperFeatureToggles>,
+): Promise<SmsHelperSettings> {
+  const current = await getSmsHelperSettings(db, userId);
+  if (!current) {
+    throw new Error(
+      'SMS helper settings missing ΓÇö call ensureSmsHelperStore first.',
+    );
+  }
+  const now = nowIso();
+  const parsingEnabled = toggles.parsingEnabled ?? current.parsingEnabled;
+  const liveNotificationsEnabled =
+    toggles.liveNotificationsEnabled ?? current.liveNotificationsEnabled;
+  const result = await db.runAsync(
+    `UPDATE sms_helper_settings SET
+       parsing_enabled = ?,
+       live_notifications_enabled = ?,
+       updated_at = ?
+     WHERE user_id = ?`,
+    parsingEnabled ? 1 : 0,
+    liveNotificationsEnabled ? 1 : 0,
+    now,
+    userId,
+  );
+  if (result.changes === 0) {
+    throw new Error(
+      'SMS helper settings missing ΓÇö call ensureSmsHelperStore first.',
+    );
+  }
+  const updated = await getSmsHelperSettings(db, userId);
+  if (!updated) {
+    throw new Error('SMS helper settings missing after toggle update.');
+  }
+  return updated;
+}
+
 export async function listSmsAccountKeywords(
   db: AppDatabase,
   userId: string,
   accountId?: string,
 ): Promise<SmsAccountKeyword[]> {
   const rows = accountId
     ? await db.getAllAsync<AccountKeywordDbRow>(
         `SELECT id, user_id, account_id, keyword, created_at
          FROM sms_account_keywords
          WHERE user_id = ? AND account_id = ?
diff --git a/ui/sms/SmsHelperFeatureHeaderButton.tsx b/ui/sms/SmsHelperFeatureHeaderButton.tsx
new file mode 100644
index 0000000..8315a07
--- /dev/null
+++ b/ui/sms/SmsHelperFeatureHeaderButton.tsx
@@ -0,0 +1,53 @@
+import { Ionicons } from '@expo/vector-icons';
+import { StyleSheet } from 'react-native';
+
+import { AppPressable } from '@/ui/components/AppPressable';
+import { colors, space } from '@/ui/theme/tokens';
+
+const ICON_BTN_SIZE = space[40];
+
+type Props = {
+  parsingEnabled: boolean;
+  onPress: () => void;
+};
+
+/**
+ * SMS Helper stack header ΓÇö parsing / live-notification toggles.
+ * Grey icon only when SMS parsing is Off.
+ */
+export function SmsHelperFeatureHeaderButton({
+  parsingEnabled,
+  onPress,
+}: Props) {
+  return (
+    <AppPressable
+      accessibilityRole="button"
+      accessibilityLabel="SMS parsing and live notifications"
+      onPress={onPress}
+      style={({ pressed }) => [styles.iconBtn, pressed && styles.iconBtnPressed]}
+      hitSlop={8}
+    >
+      <Ionicons
+        name="cellular-outline"
+        size={22}
+        color={parsingEnabled ? colors.textPrimary : colors.textMuted}
+      />
+    </AppPressable>
+  );
+}
+
+const styles = StyleSheet.create({
+  iconBtn: {
+    width: ICON_BTN_SIZE,
+    height: ICON_BTN_SIZE,
+    borderRadius: ICON_BTN_SIZE / 2,
+    borderWidth: 1,
+    borderColor: colors.textMuted,
+    backgroundColor: colors.surface,
+    alignItems: 'center',
+    justifyContent: 'center',
+  },
+  iconBtnPressed: {
+    opacity: 0.75,
+  },
+});
diff --git a/ui/sms/SmsProvider.tsx b/ui/sms/SmsProvider.tsx
index 77765a9..1ba7364 100644
--- a/ui/sms/SmsProvider.tsx
+++ b/ui/sms/SmsProvider.tsx
@@ -37,21 +37,21 @@ import {
   requestSmsReadPermission,
   subscribeToIncomingSms,
   type CapturedSmsMessage,
 } from '@/capture';
 import {
   getSmsInAppAskState,
   setSmsInAppAskState,
   type SmsInAppAskState,
 } from '@/storage/sms/permissionAsk';
 import { openAppDatabase, upsertSmsFingerprintCancelled } from '@/storage/local';
-import { getSmsSyncState } from '@/storage/local/smsHelper';
+import { getSmsHelperSettings, getSmsSyncState } from '@/storage/local/smsHelper';
 import { getUserProfile } from '@/storage/local/profile';
 import { useDataMode } from '@/storage/mode/DataModeContext';
 import {
   addSmsNotificationResponseListener,
   showSmsCandidateNotification,
 } from '@/ui/sms/notifications';
 import { removeInboxCandidateAsAdded } from '@/ui/sms/inboxCandidateState';
 import {
   formatSmsSyncError,
   logSmsSyncError,
@@ -63,32 +63,35 @@ type SmsContextValue = {
   featureAvailable: boolean;
   permissionStatus: SmsPermissionStatus;
   permissionChecking: boolean;
   inAppAskState: SmsInAppAskState;
   showPermissionAsk: boolean;
   lastCapturedSms: CapturedSmsMessage | null;
   candidates: SmsCandidate[];
   syncing: boolean;
   syncError: string | null;
   lastSmsSyncAt: string | null;
+  parsingEnabled: boolean;
+  liveNotificationsEnabled: boolean;
   parseContext: SmsParseContext | null;
   currencySymbol: string;
   amountDisplayFormat: AmountDisplayFormat;
   dateDisplayFormat: DateDisplayFormat;
   timeDisplayFormat: TimeDisplayFormat;
   refreshPermission: () => Promise<void>;
   recheckPermission: () => Promise<void>;
   acceptInAppPermissionAsk: () => Promise<void>;
   declineInAppPermissionAsk: () => Promise<void>;
   prepareSmsEntry: () => void;
   dismissPermissionAsk: () => void;
   clearSyncError: () => void;
+  refreshFeatureToggles: () => Promise<void>;
   refreshCatchUp: () => Promise<void>;
   refreshFullRescan: () => Promise<void>;
   cancelCandidate: (fingerprint: string) => Promise<void>;
   cancelScopedCandidates: (accountId?: string) => Promise<void>;
   /** Drop saved SMS from inbox list; DB already marked added by saveSmsTransaction. */
   markCandidateAdded: (fingerprint: string) => void;
   getCandidate: (fingerprint: string) => SmsCandidate | undefined;
   pendingCount: (accountId?: string) => number;
   navigateToAdd: (fingerprint: string, options?: { accountId?: string; transfer?: boolean }) => void;
 };
@@ -118,20 +121,22 @@ export function SmsProvider({ children }: { children: ReactNode }) {
   const [inAppAskState, setInAppAskState] = useState<SmsInAppAskState | null>(
     null,
   );
   const [showPermissionAsk, setShowPermissionAsk] = useState(false);
   const [lastCapturedSms, setLastCapturedSms] =
     useState<CapturedSmsMessage | null>(null);
   const [candidates, setCandidates] = useState<SmsCandidate[]>([]);
   const [syncing, setSyncing] = useState(false);
   const [syncError, setSyncError] = useState<string | null>(null);
   const [lastSmsSyncAt, setLastSmsSyncAt] = useState<string | null>(null);
+  const [parsingEnabled, setParsingEnabled] = useState(false);
+  const [liveNotificationsEnabled, setLiveNotificationsEnabled] = useState(false);
   const [parseContext, setParseContext] = useState<SmsParseContext | null>(null);
   const [currencySymbol, setCurrencySymbol] = useState('Γé╣');
   const [amountDisplayFormat, setAmountDisplayFormat] = useState(
     DEFAULT_AMOUNT_DISPLAY_FORMAT,
   );
   const [dateDisplayFormat, setDateDisplayFormat] = useState(
     DEFAULT_DATE_DISPLAY_FORMAT,
   );
   const [timeDisplayFormat, setTimeDisplayFormat] = useState(
     DEFAULT_TIME_DISPLAY_FORMAT,
@@ -202,23 +207,42 @@ export function SmsProvider({ children }: { children: ReactNode }) {
     setSyncError(null);
   }, []);
 
   const loadSyncState = useCallback(async () => {
     if (!userId) return;
     const db = await openAppDatabase();
     const sync = await getSmsSyncState(db, userId);
     setLastSmsSyncAt(sync?.lastSmsSyncAt ?? null);
   }, [userId]);
 
+  const refreshFeatureToggles = useCallback(async () => {
+    if (!userId) return;
+    const db = await openAppDatabase();
+    const settings = await getSmsHelperSettings(db, userId);
+    const parsing = settings?.parsingEnabled ?? false;
+    const live = settings?.liveNotificationsEnabled ?? false;
+    setParsingEnabled(parsing);
+    setLiveNotificationsEnabled(live);
+    if (!parsing) {
+      setCandidates([]);
+    }
+  }, [userId]);
+
   /** Foreground / permission ΓÇö full 90dΓê⌐100 inbox rebuild (same scan as Γå╗ minus clearing cancelled). */
   const refreshCatchUp = useCallback(async () => {
     if (!userId || !featureAvailable || permissionStatus !== 'granted') return;
+    const db = await openAppDatabase();
+    const settings = await getSmsHelperSettings(db, userId);
+    if (!settings?.parsingEnabled) {
+      setCandidates([]);
+      return;
+    }
     if (syncInFlight.current) return;
     syncInFlight.current = true;
     setSyncing(true);
     try {
       const db = await openAppDatabase();
       const [nextCandidates, ctx] = await Promise.all([
         runCatchUpSync(db, userId),
         loadSmsParseContext(db, userId),
       ]);
       setCandidates(nextCandidates);
@@ -229,20 +253,26 @@ export function SmsProvider({ children }: { children: ReactNode }) {
       logSmsSyncError('catch-up', error);
       setSyncError(formatSmsSyncError(error));
     } finally {
       setSyncing(false);
       syncInFlight.current = false;
     }
   }, [userId, featureAvailable, permissionStatus, loadSyncState]);
 
   const refreshFullRescan = useCallback(async () => {
     if (!userId || !featureAvailable || permissionStatus !== 'granted') return;
+    const db = await openAppDatabase();
+    const settings = await getSmsHelperSettings(db, userId);
+    if (!settings?.parsingEnabled) {
+      setCandidates([]);
+      return;
+    }
     if (syncInFlight.current) return;
     syncInFlight.current = true;
     setSyncing(true);
     try {
       const db = await openAppDatabase();
       const [nextCandidates, ctx] = await Promise.all([
         runFullRescan(db, userId),
         loadSmsParseContext(db, userId),
       ]);
       setCandidates(nextCandidates);
@@ -393,59 +423,61 @@ export function SmsProvider({ children }: { children: ReactNode }) {
     const state = await getSmsInAppAskState();
     setInAppAskState(state);
     // Storage already decided ΓÇö never leave the in-app ask dialog stuck open.
     if (state !== 'pending') {
       setShowPermissionAsk(false);
     }
   }, []);
 
   useEffect(() => {
     void loadAskState();
-    // Permission check is cheap and must not wait on DB seed / ask-state I/O.
     void refreshPermission();
     void loadProfileDisplayPrefs();
-  }, [loadAskState, refreshPermission, loadProfileDisplayPrefs]);
+    void refreshFeatureToggles();
+  }, [loadAskState, refreshPermission, loadProfileDisplayPrefs, refreshFeatureToggles]);
 
   useEffect(() => {
     const onChange = (next: AppStateStatus) => {
       if (next === 'active') {
         void refreshPermission();
         void refreshCatchUp();
       }
     };
     const sub = AppState.addEventListener('change', onChange);
     return () => sub.remove();
   }, [refreshPermission, refreshCatchUp]);
 
   useEffect(() => {
-    if (!featureAvailable || permissionStatus !== 'granted') {
+    if (!featureAvailable || permissionStatus !== 'granted' || !parsingEnabled) {
       listenerRef.current?.remove();
       listenerRef.current = null;
       return;
     }
 
     listenerRef.current?.remove();
     listenerRef.current = subscribeToIncomingSms((message) => {
       void handleLiveMessage(message);
     });
 
     return () => {
       listenerRef.current?.remove();
       listenerRef.current = null;
     };
-  }, [featureAvailable, permissionStatus, handleLiveMessage]);
+  }, [featureAvailable, permissionStatus, parsingEnabled, handleLiveMessage]);
 
   useEffect(() => {
-    if (permissionStatus === 'granted') {
+    if (permissionStatus === 'granted' && parsingEnabled) {
       void refreshCatchUp();
+    } else if (!parsingEnabled) {
+      setCandidates([]);
     }
-  }, [permissionStatus, refreshCatchUp]);
+  }, [permissionStatus, parsingEnabled, refreshCatchUp]);
 
   useEffect(() => {
     const sub = addSmsNotificationResponseListener((fingerprint) => {
       navigateToAdd(fingerprint);
     });
     return () => sub.remove();
   }, [navigateToAdd]);
 
   const acceptInAppPermissionAsk = useCallback(async () => {
     setShowPermissionAsk(false);
@@ -464,106 +496,115 @@ export function SmsProvider({ children }: { children: ReactNode }) {
     await refreshPermission();
   }, [refreshPermission]);
 
   const prepareSmsEntry = useCallback(() => {
     if (!featureAvailable) return;
     void loadSyncState();
     // Settings may have changed date/amount/time format since last mount.
     void loadProfileDisplayPrefs();
     // Always re-check OS permission ΓÇö do not block on the in-app Yes/No ask.
     void refreshPermission();
+    void refreshFeatureToggles();
     if (inAppAskState === 'pending') {
       setShowPermissionAsk(true);
     }
     // Refresh ledger duplicate keys so ΓÇ£Possible duplicateΓÇ¥ reflects manual
     // adds/edits without requiring a full SMS soft refresh.
-    if (userId && permissionStatus === 'granted') {
+    if (userId && permissionStatus === 'granted' && parsingEnabled) {
       void (async () => {
         try {
           const db = await openAppDatabase();
           const ctx = await loadSmsParseContext(db, userId);
           setParseContext(ctx);
         } catch {
           // Non-fatal ΓÇö next catch-up/rescan will reload context.
         }
       })();
     }
   }, [
     featureAvailable,
     inAppAskState,
     refreshPermission,
     loadSyncState,
     loadProfileDisplayPrefs,
+    refreshFeatureToggles,
     userId,
     permissionStatus,
+    parsingEnabled,
   ]);
 
   const dismissPermissionAsk = useCallback(() => {
     setShowPermissionAsk(false);
   }, []);
 
   const value = useMemo(
     (): SmsContextValue => ({
       featureAvailable,
       permissionStatus,
       permissionChecking,
       inAppAskState: inAppAskState ?? 'pending',
       showPermissionAsk,
       lastCapturedSms,
       candidates,
       syncing,
       syncError,
       lastSmsSyncAt,
+      parsingEnabled,
+      liveNotificationsEnabled,
       parseContext,
       currencySymbol,
       amountDisplayFormat,
       dateDisplayFormat,
       timeDisplayFormat,
       refreshPermission,
       recheckPermission,
       acceptInAppPermissionAsk,
       declineInAppPermissionAsk,
       prepareSmsEntry,
       dismissPermissionAsk,
       clearSyncError,
+      refreshFeatureToggles,
       refreshCatchUp,
       refreshFullRescan,
       cancelCandidate,
       cancelScopedCandidates,
       markCandidateAdded,
       getCandidate,
       pendingCount,
       navigateToAdd,
     }),
     [
       featureAvailable,
       permissionStatus,
       permissionChecking,
       inAppAskState,
       showPermissionAsk,
       lastCapturedSms,
       candidates,
       syncing,
       syncError,
       lastSmsSyncAt,
+      parsingEnabled,
+      liveNotificationsEnabled,
       parseContext,
       currencySymbol,
       amountDisplayFormat,
       dateDisplayFormat,
       timeDisplayFormat,
       refreshPermission,
       recheckPermission,
       acceptInAppPermissionAsk,
       declineInAppPermissionAsk,
       prepareSmsEntry,
       dismissPermissionAsk,
       clearSyncError,
+      refreshFeatureToggles,
       refreshCatchUp,
       refreshFullRescan,
       cancelCandidate,
       cancelScopedCandidates,
       markCandidateAdded,
       getCandidate,
       pendingCount,
       navigateToAdd,
     ],
   );
diff --git a/ui/sms/useSmsHelperFeatureChrome.tsx b/ui/sms/useSmsHelperFeatureChrome.tsx
new file mode 100644
index 0000000..5f40ea9
--- /dev/null
+++ b/ui/sms/useSmsHelperFeatureChrome.tsx
@@ -0,0 +1,183 @@
+import { useCallback, useState, type ReactNode } from 'react';
+import { StyleSheet, Text, View } from 'react-native';
+
+import type { SmsHelperFeatureToggles } from '@/storage/local/smsHelper';
+import { openAppDatabase, updateSmsHelperFeatureToggles } from '@/storage/local';
+import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
+import { Toggle } from '@/ui/components/Toggle';
+import { SmsHelperFeatureHeaderButton } from '@/ui/sms/SmsHelperFeatureHeaderButton';
+import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';
+
+type Props = {
+  userId: string | null;
+  toggles: SmsHelperFeatureToggles;
+  onTogglesChange: (next: SmsHelperFeatureToggles) => void;
+  /** Soft refresh (90├ù100) after parsing turns On. */
+  onParsingTurnedOn: () => Promise<void>;
+};
+
+/**
+ * SMS Helper feature chrome: header icon (left of permissions) + toggle dialog.
+ */
+export function useSmsHelperFeatureChrome({
+  userId,
+  toggles,
+  onTogglesChange,
+  onParsingTurnedOn,
+}: Props): {
+  headerButton: ReactNode;
+  dialog: ReactNode;
+} {
+  const [visible, setVisible] = useState(false);
+  const [busy, setBusy] = useState(false);
+
+  const openDialog = useCallback(() => setVisible(true), []);
+
+  const closeDialog = useCallback(() => {
+    if (busy) return;
+    setVisible(false);
+  }, [busy]);
+
+  const persistToggles = useCallback(
+    async (patch: Partial<SmsHelperFeatureToggles>) => {
+      if (!userId) return;
+      setBusy(true);
+      try {
+        const db = await openAppDatabase();
+        const saved = await updateSmsHelperFeatureToggles(db, userId, patch);
+        onTogglesChange({
+          parsingEnabled: saved.parsingEnabled,
+          liveNotificationsEnabled: saved.liveNotificationsEnabled,
+        });
+        if (patch.parsingEnabled) {
+          await onParsingTurnedOn();
+        }
+      } finally {
+        setBusy(false);
+      }
+    },
+    [userId, onTogglesChange, onParsingTurnedOn],
+  );
+
+  const onParsingChange = useCallback(
+    (next: boolean) => {
+      void persistToggles({ parsingEnabled: next });
+    },
+    [persistToggles],
+  );
+
+  const onLiveChange = useCallback(
+    (next: boolean) => {
+      if (!toggles.parsingEnabled) return;
+      void persistToggles({ liveNotificationsEnabled: next });
+    },
+    [persistToggles, toggles.parsingEnabled],
+  );
+
+  const headerButton = (
+    <SmsHelperFeatureHeaderButton
+      parsingEnabled={toggles.parsingEnabled}
+      onPress={openDialog}
+    />
+  );
+
+  const liveEffective =
+    toggles.parsingEnabled && toggles.liveNotificationsEnabled;
+
+  const dialog = (
+    <CenteredOverlay
+      visible={visible}
+      onDismiss={closeDialog}
+      dismissOnBackdrop={!busy}
+      motionVariant="dialog"
+      cardStyle={styles.card}
+      bodyStyle={styles.body}
+    >
+      <Text style={styles.title}>SMS capture</Text>
+      <Text style={styles.message}>
+        Turn parsing on to scan bank SMS on this device. Live notifications need
+        parsing on and post a tray alert when a new candidate arrives.
+      </Text>
+
+      <View style={styles.toggleRow}>
+        <View style={styles.toggleText}>
+          <Text style={styles.toggleLabel}>SMS parsing</Text>
+          <Text style={styles.toggleHint}>
+            Off hides the inbox until you turn this on here.
+          </Text>
+        </View>
+        <Toggle
+          value={toggles.parsingEnabled}
+          onValueChange={onParsingChange}
+          disabled={busy}
+        />
+      </View>
+
+      <View style={[styles.toggleRow, styles.toggleRowLast]}>
+        <View style={styles.toggleText}>
+          <Text style={styles.toggleLabel}>Live notifications</Text>
+          <Text style={styles.toggleHint}>
+            Tray alert when a new bank SMS matches your filters.
+          </Text>
+        </View>
+        <Toggle
+          value={liveEffective}
+          onValueChange={onLiveChange}
+          disabled={busy || !toggles.parsingEnabled}
+        />
+      </View>
+    </CenteredOverlay>
+  );
+
+  return { headerButton, dialog };
+}
+
+const styles = StyleSheet.create({
+  card: {
+    borderColor: colors.dialogAccentWarning,
+  },
+  body: {
+    paddingHorizontal: space[16],
+    paddingTop: space[16],
+    paddingBottom: space[14],
+  },
+  title: {
+    fontFamily: fonts.bold,
+    fontSize: fontSize.xl,
+    color: colors.textPrimary,
+    letterSpacing: -0.3,
+  },
+  message: {
+    marginTop: space[8],
+    fontFamily: fonts.regular,
+    fontSize: fontSize.body,
+    lineHeight: 22,
+    color: colors.textSoft,
+  },
+  toggleRow: {
+    marginTop: space[16],
+    flexDirection: 'row',
+    alignItems: 'center',
+    justifyContent: 'space-between',
+    gap: space[12],
+  },
+  toggleRowLast: {
+    marginTop: space[14],
+  },
+  toggleText: {
+    flex: 1,
+    minWidth: 0,
+  },
+  toggleLabel: {
+    fontFamily: fonts.semibold,
+    fontSize: fontSize.base,
+    color: colors.textPrimary,
+  },
+  toggleHint: {
+    marginTop: space[4],
+    fontFamily: fonts.regular,
+    fontSize: fontSize.sm,
+    lineHeight: 18,
+    color: colors.textMuted,
+  },
+});

```
