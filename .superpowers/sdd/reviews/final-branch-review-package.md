# Final whole-branch review — SMS Helper fixes
MERGE_BASE (pre-work): 50e063a40e96f6697db8649b73caa806731756af
HEAD: 2fc96a7e9f6f68862e397ebbce43467a612046c9

## Commits (SMS-related paths)
2fc96a7 fix(sms): repair parsing_enabled via schema v22 for DBs stamped at v21 without ALTER
4c40b7d fix(sms): coalesce pending catch-up during sync
e76e5b6 Silent Soft refresh after SMS Helper keyword edits
ef8f879 Add SMS parsing and live notification toggles with inbox gating.
06f33f6 Rewrite SMS possible-duplicate rules for date window, direction, and account match
6d617d6 Parse SMS time after comma or semicolon separator


## Full commit list on main since base
2fc96a7 fix(sms): repair parsing_enabled via schema v22 for DBs stamped at v21 without ALTER
4c40b7d fix(sms): coalesce pending catch-up during sync
aa8d723 Document design for grouping Account-wise master account pickers by type.
e76e5b6 Silent Soft refresh after SMS Helper keyword edits
ef8f879 Add SMS parsing and live notification toggles with inbox gating.
06f33f6 Rewrite SMS possible-duplicate rules for date window, direction, and account match
6d617d6 Parse SMS time after comma or semicolon separator


## Stat (SMS paths)
 app/settings/sms-helper.tsx                    |  46 +++-
 app/sms-inbox.tsx                              |  13 +-
 application/sms/__tests__/parseContext.test.ts |   3 +
 application/sms/__tests__/sync.test.ts         |  32 +++
 application/sms/candidatePipeline.ts           |   1 +
 application/sms/parseContext.ts                |   5 +-
 application/sms/sync.ts                        |  19 +-
 domain/sms/__tests__/duplicate.test.ts         | 364 +++++++++++++++++++++++++
 domain/sms/__tests__/extractDate.test.ts       |  30 ++
 domain/sms/__tests__/featureGates.test.ts      |  41 +++
 domain/sms/__tests__/parseSms.test.ts          |  14 +-
 domain/sms/duplicate.ts                        | 174 ++++++++----
 domain/sms/extractDate.ts                      |   4 +-
 domain/sms/featureGates.ts                     |  17 ++
 domain/sms/parseSms.ts                         |   1 +
 domain/sms/supportedDateFormats.ts             |  17 ++
 domain/sms/types.ts                            |   3 +
 storage/local/__tests__/smsHelper.test.ts      |  23 ++
 storage/local/__tests__/smsTestDb.ts           |  17 +-
 storage/local/db.ts                            |  32 +++
 storage/local/index.ts                         |   2 +
 storage/local/schema.ts                        |   4 +-
 storage/local/smsHelper.ts                     |  68 ++++-
 ui/sms/SmsAccountKeywordEditor.tsx             |   6 +
 ui/sms/SmsHelperFeatureHeaderButton.tsx        |  53 ++++
 ui/sms/SmsProvider.tsx                         |  74 ++++-
 ui/sms/__tests__/catchUpCoalescing.test.ts     |  92 +++++++
 ui/sms/useSmsHelperFeatureChrome.tsx           | 183 +++++++++++++
 ui/sms/useSmsKeywordAutoRefresh.ts             |  14 +
 29 files changed, 1265 insertions(+), 87 deletions(-)


## Diff (SMS paths)
```diff
diff --git a/app/settings/sms-helper.tsx b/app/settings/sms-helper.tsx
index 82a6140..dda6768 100644
--- a/app/settings/sms-helper.tsx
+++ b/app/settings/sms-helper.tsx
@@ -2,20 +2,23 @@ import { useFocusEffect, useNavigation } from 'expo-router';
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
+import { useSmsKeywordAutoRefresh } from '@/ui/sms/useSmsKeywordAutoRefresh';
 import { useSmsRescan } from '@/ui/sms/useSmsRescan';
 import { smsHelperText } from '@/ui/sms/smsHelperStyles';
 import {
   getSmsHelperSettings,
   listAccounts,
@@ -98,27 +101,61 @@ export default function SmsHelperSettingsScreen() {
   const { userId } = useDataMode();
   const {
     featureAvailable,
     prepareSmsEntry,
     refreshPermission,
+    refreshCatchUp,
+    refreshFeatureToggles,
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
@@ -164,10 +201,11 @@ export default function SmsHelperSettingsScreen() {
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
 
@@ -182,10 +220,11 @@ export default function SmsHelperSettingsScreen() {
     return null;
   }
 
   return (
     <Screen edges={['bottom', 'left', 'right']}>
+      {featureDialog}
       {permissionsDialog}
       <KeyboardAwareScroll contentContainerStyle={styles.content}>
         <SmsPermissionCallout />
         <SmsSyncErrorBanner />
 
@@ -232,10 +271,11 @@ export default function SmsHelperSettingsScreen() {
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
diff --git a/app/sms-inbox.tsx b/app/sms-inbox.tsx
index 58f76c9..9b7d44f 100644
--- a/app/sms-inbox.tsx
+++ b/app/sms-inbox.tsx
@@ -105,10 +105,11 @@ export default function SmsInboxScreen() {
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
@@ -270,11 +271,11 @@ export default function SmsInboxScreen() {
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
@@ -319,11 +320,19 @@ export default function SmsInboxScreen() {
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
diff --git a/application/sms/__tests__/parseContext.test.ts b/application/sms/__tests__/parseContext.test.ts
index 029f027..eddba44 100644
--- a/application/sms/__tests__/parseContext.test.ts
+++ b/application/sms/__tests__/parseContext.test.ts
@@ -40,10 +40,11 @@ function baseTxn(overrides: Partial<Transaction> = {}): Transaction {
 describe('toLedgerDuplicateRow', () => {
   it('uses expense primary amount and outflow account', () => {
     expect(toLedgerDuplicateRow(baseTxn())).toEqual({
       transactionDate: '2026-07-31',
       amountMinor: 129900,
+      type: 'expense',
       accountId: 'acct-hdfc',
       accountIds: ['acct-hdfc'],
     });
   });
 
@@ -59,10 +60,11 @@ describe('toLedgerDuplicateRow', () => {
         }),
       ),
     ).toEqual({
       transactionDate: '2026-07-31',
       amountMinor: 500000,
+      type: 'income',
       accountId: 'acct-hdfc',
       accountIds: ['acct-hdfc'],
     });
   });
 
@@ -78,10 +80,11 @@ describe('toLedgerDuplicateRow', () => {
         }),
       ),
     ).toEqual({
       transactionDate: '2026-07-31',
       amountMinor: 10000,
+      type: 'transfer',
       accountId: 'acct-hdfc',
       accountIds: ['acct-hdfc', 'acct-cash'],
     });
   });
 
diff --git a/application/sms/__tests__/sync.test.ts b/application/sms/__tests__/sync.test.ts
index 4b4fe68..f03a785 100644
--- a/application/sms/__tests__/sync.test.ts
+++ b/application/sms/__tests__/sync.test.ts
@@ -4,10 +4,11 @@ import {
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
 
@@ -119,6 +120,37 @@ describe('processLiveSms fingerprint identity', () => {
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
diff --git a/application/sms/candidatePipeline.ts b/application/sms/candidatePipeline.ts
index d1f568f..dfe1b28 100644
--- a/application/sms/candidatePipeline.ts
+++ b/application/sms/candidatePipeline.ts
@@ -61,10 +61,11 @@ export function parseCapturedMessages(
 
     openCandidates.push(candidate);
     openDuplicateRows.push({
       transactionDate: candidate.transactionDate,
       amountMinor: candidate.amountMinor,
+      typeGuess: candidate.typeGuess,
       accountMatch: candidate.accountMatch,
       inboxAccountId,
     });
     const existing = byFingerprint.get(candidate.fingerprint);
     if (
diff --git a/application/sms/parseContext.ts b/application/sms/parseContext.ts
index 5a4d9b2..aa3f85d 100644
--- a/application/sms/parseContext.ts
+++ b/application/sms/parseContext.ts
@@ -37,20 +37,19 @@ type DuplicateTxnSlice = Pick<
   | 'inflowAccountId'
 >;
 
 /** Map a ledger transaction into one duplicate-compare row (PRD ┬º6.7). */
 export function toLedgerDuplicateRow(txn: DuplicateTxnSlice): DuplicateLedgerRow {
-  const amountMinor = Math.abs(
-    Number(transactionPrimaryAmountMinor(txn)) || 0,
-  );
+  const amountMinor = Number(transactionPrimaryAmountMinor(txn)) || 0;
   const accountIds = [
     txn.outflowAccountId,
     txn.inflowAccountId,
   ].filter((id): id is string => !!id);
   return {
     transactionDate: txn.transactionDate,
     amountMinor,
+    type: txn.type,
     accountId: accountIds[0] ?? null,
     accountIds,
   };
 }
 
diff --git a/application/sms/sync.ts b/application/sms/sync.ts
index f3045ca..c27ad24 100644
--- a/application/sms/sync.ts
+++ b/application/sms/sync.ts
@@ -12,14 +12,16 @@ import {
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
@@ -52,10 +54,20 @@ type RebuildResult = {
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
@@ -103,10 +115,15 @@ export async function runFullRescan(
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
@@ -123,8 +140,8 @@ export async function processLiveSms(
     userId,
     advanceSyncWatermark(sync?.lastSmsSyncAt ?? null, enriched.receivedAt),
   );
   return {
     candidate: candidate ?? null,
-    shouldNotify: Boolean(candidate?.amountMinor != null),
+    shouldNotify: shouldNotifyLiveSms(settings, candidate),
   };
 }
diff --git a/domain/sms/__tests__/duplicate.test.ts b/domain/sms/__tests__/duplicate.test.ts
new file mode 100644
index 0000000..95895ae
--- /dev/null
+++ b/domain/sms/__tests__/duplicate.test.ts
@@ -0,0 +1,364 @@
+import {
+  isPossibleDuplicate,
+  withPossibleDuplicateFlags,
+  type DuplicateCheckInput,
+} from '../duplicate';
+import type { DuplicateLedgerRow, SmsCandidate } from '../types';
+
+function candidateInput(
+  overrides: Partial<DuplicateCheckInput> = {},
+): DuplicateCheckInput {
+  return {
+    transactionDate: '2026-07-31',
+    amountMinor: 129900,
+    accountMatch: { kind: 'unique', matchedAccountIds: ['acct-hdfc'] },
+    typeGuess: 'expense',
+    ...overrides,
+  };
+}
+
+function ledgerRow(
+  overrides: Partial<DuplicateLedgerRow> = {},
+): DuplicateLedgerRow {
+  return {
+    transactionDate: '2026-07-31',
+    amountMinor: 129900,
+    accountId: 'acct-hdfc',
+    accountIds: ['acct-hdfc'],
+    type: 'expense',
+    ...overrides,
+  };
+}
+
+describe('isPossibleDuplicate', () => {
+  describe('date window ┬▒1 calendar day', () => {
+    it('matches ledger one calendar day earlier', () => {
+      expect(
+        isPossibleDuplicate(
+          candidateInput({ transactionDate: '2026-07-31' }),
+          [ledgerRow({ transactionDate: '2026-07-30' })],
+          [],
+        ),
+      ).toBe(true);
+    });
+
+    it('matches ledger one calendar day later', () => {
+      expect(
+        isPossibleDuplicate(
+          candidateInput({ transactionDate: '2026-07-31' }),
+          [ledgerRow({ transactionDate: '2026-08-01' })],
+          [],
+        ),
+      ).toBe(true);
+    });
+
+    it('does not match ledger two calendar days apart', () => {
+      expect(
+        isPossibleDuplicate(
+          candidateInput({ transactionDate: '2026-07-31' }),
+          [ledgerRow({ transactionDate: '2026-07-29' })],
+          [],
+        ),
+      ).toBe(false);
+    });
+  });
+
+  describe('direction-aware non-transfer amounts', () => {
+    it('matches expense outflow to expense spend', () => {
+      expect(
+        isPossibleDuplicate(
+          candidateInput({ typeGuess: 'expense', amountMinor: 500000 }),
+          [
+            ledgerRow({
+              type: 'expense',
+              amountMinor: 500000,
+            }),
+          ],
+          [],
+        ),
+      ).toBe(true);
+    });
+
+    it('does not match expense SMS to income ledger same abs amount', () => {
+      expect(
+        isPossibleDuplicate(
+          candidateInput({ typeGuess: 'expense', amountMinor: 500000 }),
+          [
+            ledgerRow({
+              type: 'income',
+              amountMinor: 500000,
+            }),
+          ],
+          [],
+        ),
+      ).toBe(false);
+    });
+
+    it('matches negative expense refund ledger to income SMS (same inflow direction)', () => {
+      expect(
+        isPossibleDuplicate(
+          candidateInput({ typeGuess: 'income', amountMinor: 500000 }),
+          [
+            ledgerRow({
+              type: 'expense',
+              amountMinor: -500000,
+            }),
+          ],
+          [],
+        ),
+      ).toBe(true);
+    });
+
+    it('matches negative income ledger to expense SMS (same outflow direction)', () => {
+      expect(
+        isPossibleDuplicate(
+          candidateInput({ typeGuess: 'expense', amountMinor: 200000 }),
+          [
+            ledgerRow({
+              type: 'income',
+              amountMinor: -200000,
+            }),
+          ],
+          [],
+        ),
+      ).toBe(true);
+    });
+  });
+
+  describe('saved transfer abs-only amount', () => {
+    it('matches expense SMS to transfer on abs amount', () => {
+      expect(
+        isPossibleDuplicate(
+          candidateInput({ typeGuess: 'expense', amountMinor: 10000 }),
+          [
+            ledgerRow({
+              type: 'transfer',
+              amountMinor: 10000,
+              accountId: 'acct-hdfc',
+              accountIds: ['acct-hdfc', 'acct-cash'],
+            }),
+          ],
+          [],
+        ),
+      ).toBe(true);
+    });
+
+    it('matches income SMS to transfer on abs amount despite direction difference', () => {
+      expect(
+        isPossibleDuplicate(
+          candidateInput({ typeGuess: 'income', amountMinor: 10000 }),
+          [
+            ledgerRow({
+              type: 'transfer',
+              amountMinor: 10000,
+              accountId: 'acct-hdfc',
+              accountIds: ['acct-hdfc'],
+            }),
+          ],
+          [],
+        ),
+      ).toBe(true);
+    });
+  });
+
+  describe('account required', () => {
+    it('does not flag when candidate has no account match', () => {
+      expect(
+        isPossibleDuplicate(
+          candidateInput({
+            accountMatch: { kind: 'none', matchedAccountIds: [] },
+          }),
+          [ledgerRow()],
+          [],
+        ),
+      ).toBe(false);
+    });
+
+    it('does not flag unknown account on date+amount-only fallback', () => {
+      expect(
+        isPossibleDuplicate(
+          candidateInput({
+            accountMatch: { kind: 'none', matchedAccountIds: [] },
+            transactionDate: '2026-07-30',
+            amountMinor: 45000,
+          }),
+          [
+            ledgerRow({
+              transactionDate: '2026-07-30',
+              amountMinor: 45000,
+              accountId: 'acct-other',
+              accountIds: ['acct-other'],
+            }),
+          ],
+          [],
+        ),
+      ).toBe(false);
+    });
+
+    it('matches when unique account differs from ledger accounts', () => {
+      expect(
+        isPossibleDuplicate(
+          candidateInput({
+            accountMatch: {
+              kind: 'unique',
+              matchedAccountIds: ['acct-hdfc'],
+            },
+          }),
+          [
+            ledgerRow({
+              accountId: 'acct-other',
+              accountIds: ['acct-other'],
+            }),
+          ],
+          [],
+        ),
+      ).toBe(false);
+    });
+  });
+
+  describe('multiple matched accounts', () => {
+    it('matches when any candidate account intersects ledger accounts', () => {
+      expect(
+        isPossibleDuplicate(
+          candidateInput({
+            accountMatch: {
+              kind: 'multiple',
+              matchedAccountIds: ['acct-hdfc', 'acct-sbi'],
+            },
+          }),
+          [
+            ledgerRow({
+              accountId: 'acct-sbi',
+              accountIds: ['acct-sbi'],
+            }),
+          ],
+          [],
+        ),
+      ).toBe(true);
+    });
+
+    it('matches transfer inflow leg via multiple account chips', () => {
+      expect(
+        isPossibleDuplicate(
+          candidateInput({
+            amountMinor: 10000,
+            accountMatch: {
+              kind: 'unique',
+              matchedAccountIds: ['acct-cash'],
+            },
+          }),
+          [
+            ledgerRow({
+              type: 'transfer',
+              amountMinor: 10000,
+              accountId: 'acct-hdfc',
+              accountIds: ['acct-hdfc', 'acct-cash'],
+            }),
+          ],
+          [],
+        ),
+      ).toBe(true);
+    });
+
+    it('uses inbox account when opened from account doorway', () => {
+      expect(
+        isPossibleDuplicate(
+          candidateInput({
+            accountMatch: { kind: 'none', matchedAccountIds: [] },
+            inboxAccountId: 'acct-hdfc',
+          }),
+          [ledgerRow()],
+          [],
+        ),
+      ).toBe(true);
+    });
+  });
+
+  describe('open SMS candidates', () => {
+    it('flags against a matching open candidate', () => {
+      expect(
+        isPossibleDuplicate(
+          candidateInput(),
+          [],
+          [
+            {
+              transactionDate: '2026-07-31',
+              amountMinor: 129900,
+              accountMatch: {
+                kind: 'unique',
+                matchedAccountIds: ['acct-hdfc'],
+              },
+              typeGuess: 'expense',
+            },
+          ],
+        ),
+      ).toBe(true);
+    });
+
+    it('does not match open candidate with opposite money direction', () => {
+      expect(
+        isPossibleDuplicate(
+          candidateInput({ typeGuess: 'expense' }),
+          [],
+          [
+            {
+              transactionDate: '2026-07-31',
+              amountMinor: 129900,
+              accountMatch: {
+                kind: 'unique',
+                matchedAccountIds: ['acct-hdfc'],
+              },
+              typeGuess: 'income',
+            },
+          ],
+        ),
+      ).toBe(false);
+    });
+  });
+});
+
+describe('withPossibleDuplicateFlags', () => {
+  function smsCandidate(
+    fingerprint: string,
+    overrides: Partial<SmsCandidate> = {},
+  ): SmsCandidate {
+    return {
+      fingerprint,
+      typeGuess: 'expense',
+      amountMinor: 129900,
+      transactionDate: '2026-07-31',
+      transactionTime: null,
+      dateSource: 'message',
+      accountMatch: { kind: 'unique', matchedAccountIds: ['acct-hdfc'] },
+      body: 'test',
+      receivedAt: '2026-08-01T10:00:00.000Z',
+      possibleDuplicate: false,
+      ...overrides,
+    };
+  }
+
+  it('flags both matching open SMS mutually', () => {
+    const candidates = [
+      smsCandidate('fp-a'),
+      smsCandidate('fp-b', { receivedAt: '2026-08-01T09:00:00.000Z' }),
+    ];
+    const flagged = withPossibleDuplicateFlags(candidates, []);
+    expect(flagged[0].possibleDuplicate).toBe(true);
+    expect(flagged[1].possibleDuplicate).toBe(true);
+  });
+
+  it('does not flag either when accounts do not match', () => {
+    const candidates = [
+      smsCandidate('fp-a'),
+      smsCandidate('fp-b', {
+        accountMatch: {
+          kind: 'unique',
+          matchedAccountIds: ['acct-other'],
+        },
+      }),
+    ];
+    const flagged = withPossibleDuplicateFlags(candidates, []);
+    expect(flagged[0].possibleDuplicate).toBe(false);
+    expect(flagged[1].possibleDuplicate).toBe(false);
+  });
+});
diff --git a/domain/sms/__tests__/extractDate.test.ts b/domain/sms/__tests__/extractDate.test.ts
index 8bf168e..e44b10d 100644
--- a/domain/sms/__tests__/extractDate.test.ts
+++ b/domain/sms/__tests__/extractDate.test.ts
@@ -107,10 +107,40 @@ describe('extractTransactionDate', () => {
     it('returns null time when only date present', () => {
       fromMessage('txn 08-07-2026 debited', '2026-07-08', null);
     });
   });
 
+  describe('comma or semicolon before time', () => {
+    it('parses dd-MM-yy, HH:mm:ss with comma', () => {
+      fromMessage('txn 02-08-26, 22:44:58 debited', '2026-08-02', '22:44');
+    });
+
+    it('parses dd-MM-yy; HH:mm:ss with semicolon', () => {
+      fromMessage('txn 02-08-26; 22:44:58 debited', '2026-08-02', '22:44');
+    });
+
+    it('parses spaced comma separator', () => {
+      fromMessage('txn 02-08-26 , 22:44:58 debited', '2026-08-02', '22:44');
+    });
+
+    it('parses spaced semicolon separator', () => {
+      fromMessage('txn 02-08-26 ; 22:44:58 debited', '2026-08-02', '22:44');
+    });
+
+    it('parses 12h after comma', () => {
+      fromMessage('txn 02-08-26, 10:44 PM debited', '2026-08-02', '22:44');
+    });
+
+    it('parses 12h after semicolon', () => {
+      fromMessage('txn 02-08-26; 10:44 PM debited', '2026-08-02', '22:44');
+    });
+
+    it('leaves time blank when date has no parseable time (no received backfill)', () => {
+      fromMessage('txn 02-08-26 debited', '2026-08-02', null);
+    });
+  });
+
   describe('fallback to receivedAt', () => {
     it('uses received local date and time when no date in SMS', () => {
       const receivedAt = localReceivedIso('2026-08-01', '14:30');
       const result = extractTransactionDate(
         'INR 100 debited. No date here.',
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
diff --git a/domain/sms/__tests__/parseSms.test.ts b/domain/sms/__tests__/parseSms.test.ts
index 41cbc3a..58fca28 100644
--- a/domain/sms/__tests__/parseSms.test.ts
+++ b/domain/sms/__tests__/parseSms.test.ts
@@ -256,39 +256,41 @@ describe('parseSmsMessage pipeline', () => {
       },
       ledgerDuplicates: [
         {
           transactionDate: '2026-07-31',
           amountMinor: 129900,
+          type: 'expense',
           accountId: 'acct-hdfc',
           accountIds: ['acct-hdfc'],
         },
       ],
     });
     expect(outcome.kind).toBe('candidate');
     if (outcome.kind !== 'candidate') return;
     expect(outcome.candidate.possibleDuplicate).toBe(true);
   });
 
-  it('duplicate uses amount + date only when account unknown', () => {
+  it('does not flag duplicate when account unknown', () => {
     const outcome = parseSmsMessage({
       ...baseInput,
       message: {
         body: FIXTURE_SMS.unmappedExpense,
         receivedAt: '2026-08-01T10:00:00.000Z',
       },
       ledgerDuplicates: [
         {
           transactionDate: '2026-07-30',
           amountMinor: 45000,
+          type: 'expense',
           accountId: 'acct-other',
           accountIds: ['acct-other'],
         },
       ],
     });
     expect(outcome.kind).toBe('candidate');
     if (outcome.kind !== 'candidate') return;
-    expect(outcome.candidate.possibleDuplicate).toBe(true);
+    expect(outcome.candidate.possibleDuplicate).toBe(false);
   });
 });
 
 describe('inbox scope ┬º6.6', () => {
   it('account with chips shows only matching SMS', () => {
@@ -353,17 +355,19 @@ describe('duplicate helper', () => {
     expect(
       isPossibleDuplicate(
         {
           transactionDate: '2026-07-31',
           amountMinor: 129900,
+          typeGuess: 'expense',
           accountMatch: { kind: 'none', matchedAccountIds: [] },
           inboxAccountId: 'acct-hdfc',
         },
         [
           {
             transactionDate: '2026-07-31',
             amountMinor: 129900,
+            type: 'expense',
             accountId: 'acct-hdfc',
             accountIds: ['acct-hdfc'],
           },
         ],
         [],
@@ -375,19 +379,21 @@ describe('duplicate helper', () => {
     expect(
       isPossibleDuplicate(
         {
           transactionDate: '2026-07-31',
           amountMinor: 500000,
+          typeGuess: 'income',
           accountMatch: {
             kind: 'unique',
             matchedAccountIds: ['acct-hdfc'],
           },
         },
         [
           {
             transactionDate: '2026-07-31',
             amountMinor: 500000,
+            type: 'income',
             // Primary id historically outflow-first; income only has inflow.
             accountId: 'acct-hdfc',
             accountIds: ['acct-hdfc'],
           },
         ],
@@ -400,19 +406,21 @@ describe('duplicate helper', () => {
     expect(
       isPossibleDuplicate(
         {
           transactionDate: '2026-07-31',
           amountMinor: 10000,
+          typeGuess: 'expense',
           accountMatch: {
             kind: 'unique',
             matchedAccountIds: ['acct-cash'],
           },
         },
         [
           {
             transactionDate: '2026-07-31',
             amountMinor: 10000,
+            type: 'transfer',
             accountId: 'acct-hdfc',
             accountIds: ['acct-hdfc', 'acct-cash'],
           },
         ],
         [],
@@ -424,19 +432,21 @@ describe('duplicate helper', () => {
     expect(
       isPossibleDuplicate(
         {
           transactionDate: '2026-07-31',
           amountMinor: 129900,
+          typeGuess: 'expense',
           accountMatch: {
             kind: 'unique',
             matchedAccountIds: ['acct-hdfc'],
           },
         },
         [
           {
             transactionDate: '2026-07-31',
             amountMinor: 129900,
+            type: 'expense',
             accountId: 'acct-other',
             accountIds: ['acct-other'],
           },
         ],
         [],
diff --git a/domain/sms/duplicate.ts b/domain/sms/duplicate.ts
index 381553f..42d823a 100644
--- a/domain/sms/duplicate.ts
+++ b/domain/sms/duplicate.ts
@@ -1,101 +1,156 @@
+import { differenceInCalendarDays, parseISO } from 'date-fns';
+
+import { cashFlowListSignedAmountMinor } from '@/domain/transactions';
+
 import type {
   AccountMatchResult,
   DuplicateCandidateRow,
   DuplicateLedgerRow,
   SmsCandidate,
+  SmsTypeGuess,
 } from './types';
 
 export type DuplicateCheckInput = {
   transactionDate: string;
   amountMinor: number | null;
+  typeGuess: SmsTypeGuess;
   accountMatch: AccountMatchResult;
   inboxAccountId?: string;
 };
 
-function resolveCompareAccountId(input: DuplicateCheckInput): string | null {
-  if (input.inboxAccountId) return input.inboxAccountId;
-  if (input.accountMatch.kind === 'unique') {
-    return input.accountMatch.matchedAccountIds[0] ?? null;
+function candidateCompareAccountIds(
+  input: DuplicateCheckInput | DuplicateCandidateRow,
+): readonly string[] {
+  if (input.inboxAccountId) return [input.inboxAccountId];
+  if (
+    input.accountMatch.kind === 'unique' ||
+    input.accountMatch.kind === 'multiple'
+  ) {
+    return input.accountMatch.matchedAccountIds;
   }
-  return null;
+  return [];
 }
 
 function ledgerAccountIds(row: DuplicateLedgerRow): readonly (string | null)[] {
   if (row.accountIds && row.accountIds.length > 0) {
     return row.accountIds;
   }
   return [row.accountId];
 }
 
+function openCandidateAccountIds(row: DuplicateCandidateRow): readonly string[] {
+  return candidateCompareAccountIds(row);
+}
+
+function accountsIntersect(
+  candidateIds: readonly string[],
+  otherIds: readonly (string | null)[],
+): boolean {
+  if (candidateIds.length === 0) return false;
+  const known = otherIds.filter((id): id is string => !!id);
+  if (known.length === 0) return false;
+  return candidateIds.some((id) => known.includes(id));
+}
+
+function datesWithinDuplicateWindow(dateA: string, dateB: string): boolean {
+  const a = parseISO(dateA);
+  const b = parseISO(dateB);
+  return Math.abs(differenceInCalendarDays(a, b)) <= 1;
+}
+
 function amountsMatch(
+  candidateType: SmsTypeGuess,
   candidateMinor: number,
-  otherMinor: number | null | undefined,
+  otherType: SmsTypeGuess | DuplicateLedgerRow['type'],
+  otherMinor: number,
+  otherIsTransfer: boolean,
 ): boolean {
-  if (otherMinor == null) return false;
-  const a = Math.abs(Number(candidateMinor));
-  const b = Math.abs(Number(otherMinor));
-  if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
-  return a === b;
+  const aAbs = Math.abs(candidateMinor);
+  const bAbs = Math.abs(otherMinor);
+  if (!Number.isFinite(aAbs) || !Number.isFinite(bAbs)) return false;
+  if (aAbs !== bAbs) return false;
+  if (otherIsTransfer) return true;
+
+  const signedA = cashFlowListSignedAmountMinor(candidateType, candidateMinor);
+  const signedB = cashFlowListSignedAmountMinor(
+    otherType as 'expense' | 'income',
+    otherMinor,
+  );
+  if (signedA === 0 || signedB === 0) return false;
+  return Math.sign(signedA) === Math.sign(signedB);
 }
 
-function accountMatches(
-  compareAccountId: string | null,
-  rowAccountIds: readonly (string | null)[],
+function matchesLedgerRow(
+  candidate: DuplicateCheckInput,
+  row: DuplicateLedgerRow,
 ): boolean {
-  // No single account on the candidate ΓåÆ amount + date only (PRD ┬º6.7).
-  if (!compareAccountId) return true;
-  // Incomplete ledger row with no accounts ΓåÆ cannot require account match.
-  const known = rowAccountIds.filter((id): id is string => !!id);
-  if (known.length === 0) return true;
-  return known.includes(compareAccountId);
+  if (candidate.amountMinor === null) return false;
+  if (!datesWithinDuplicateWindow(candidate.transactionDate, row.transactionDate)) {
+    return false;
+  }
+  if (
+    !amountsMatch(
+      candidate.typeGuess,
+      candidate.amountMinor,
+      row.type,
+      row.amountMinor,
+      row.type === 'transfer',
+    )
+  ) {
+    return false;
+  }
+  return accountsIntersect(
+    candidateCompareAccountIds(candidate),
+    ledgerAccountIds(row),
+  );
 }
 
-function matchesDuplicateKey(
+function matchesOpenCandidate(
   candidate: DuplicateCheckInput,
-  date: string,
-  amountMinor: number | null | undefined,
-  rowAccountIds: readonly (string | null)[],
+  other: DuplicateCandidateRow,
 ): boolean {
-  if (candidate.amountMinor === null) return false;
-  if (date !== candidate.transactionDate) return false;
-  if (!amountsMatch(candidate.amountMinor, amountMinor)) return false;
-  return accountMatches(resolveCompareAccountId(candidate), rowAccountIds);
+  if (candidate.amountMinor === null || other.amountMinor === null) return false;
+  if (
+    !datesWithinDuplicateWindow(
+      candidate.transactionDate,
+      other.transactionDate,
+    )
+  ) {
+    return false;
+  }
+  if (
+    !amountsMatch(
+      candidate.typeGuess,
+      candidate.amountMinor,
+      other.typeGuess,
+      other.amountMinor,
+      false,
+    )
+  ) {
+    return false;
+  }
+  return accountsIntersect(
+    candidateCompareAccountIds(candidate),
+    openCandidateAccountIds(other),
+  );
 }
 
-/** Possible duplicate flag ΓÇö date + abs(amount) + account when known (PRD ┬º6.7). */
+/** Possible duplicate ΓÇö date ┬▒1 day, direction-aware amount, account required. */
 export function isPossibleDuplicate(
   candidate: DuplicateCheckInput,
   ledgerRows: readonly DuplicateLedgerRow[],
   openCandidates: readonly DuplicateCandidateRow[],
 ): boolean {
   if (candidate.amountMinor === null) return false;
 
   for (const row of ledgerRows) {
-    if (
-      matchesDuplicateKey(
-        candidate,
-        row.transactionDate,
-        row.amountMinor,
-        ledgerAccountIds(row),
-      )
-    ) {
-      return true;
-    }
+    if (matchesLedgerRow(candidate, row)) return true;
   }
 
   for (const other of openCandidates) {
-    if (
-      matchesDuplicateKey(
-        candidate,
-        other.transactionDate,
-        other.amountMinor,
-        [resolveCompareAccountId(other)],
-      )
-    ) {
-      return true;
-    }
+    if (matchesOpenCandidate(candidate, other)) return true;
   }
 
   return false;
 }
 
@@ -106,29 +161,32 @@ export function isPossibleDuplicate(
 export function withPossibleDuplicateFlags(
   candidates: readonly SmsCandidate[],
   ledgerRows: readonly DuplicateLedgerRow[],
   inboxAccountId?: string,
 ): SmsCandidate[] {
-  const openRows: DuplicateCandidateRow[] = [];
-  return candidates.map((candidate) => {
+  const openRows: DuplicateCandidateRow[] = candidates.map((candidate) => ({
+    transactionDate: candidate.transactionDate,
+    amountMinor: candidate.amountMinor,
+    typeGuess: candidate.typeGuess,
+    accountMatch: candidate.accountMatch,
+    inboxAccountId,
+  }));
+
+  return candidates.map((candidate, index) => {
     const input: DuplicateCheckInput = {
       transactionDate: candidate.transactionDate,
       amountMinor: candidate.amountMinor,
+      typeGuess: candidate.typeGuess,
       accountMatch: candidate.accountMatch,
       inboxAccountId,
     };
+    const otherOpen = openRows.filter((_, i) => i !== index);
     const possibleDuplicate = isPossibleDuplicate(
       input,
       ledgerRows,
-      openRows,
+      otherOpen,
     );
-    openRows.push({
-      transactionDate: candidate.transactionDate,
-      amountMinor: candidate.amountMinor,
-      accountMatch: candidate.accountMatch,
-      inboxAccountId,
-    });
     if (candidate.possibleDuplicate === possibleDuplicate) {
       return candidate;
     }
     return { ...candidate, possibleDuplicate };
   });
diff --git a/domain/sms/extractDate.ts b/domain/sms/extractDate.ts
index 7da6bf3..ea0af3f 100644
--- a/domain/sms/extractDate.ts
+++ b/domain/sms/extractDate.ts
@@ -24,13 +24,13 @@ import {
 } from '@/domain/dates/calendarDate';
 import { parseTimeToHm } from '@/domain/dates/transactionTime';
 
 const PARSE_REF = new Date(2000, 0, 1, 12, 0, 0, 0);
 
-/** Optional trailing clock time after the date token (space-separated). */
+/** Optional trailing clock time after the date token (space, comma, or semicolon). */
 const TIME_CAPTURE =
-  '(?:\\s+(' +
+  '(?:(?:\\s+|\\s*[,;]\\s*)(' +
   '\\d{1,2}:\\d{2}\\s*[AaPp]\\.?\\s*\\.?\\s*[Mm]\\.?' +
   '|\\d{1,2}:\\d{2}(?::\\d{2})?' +
   '))?';
 
 type ParsedToken = {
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
diff --git a/domain/sms/parseSms.ts b/domain/sms/parseSms.ts
index 6fac967..a422e94 100644
--- a/domain/sms/parseSms.ts
+++ b/domain/sms/parseSms.ts
@@ -68,10 +68,11 @@ export function parseSmsMessage(input: ParseSmsInput): SmsParseOutcome {
 
   const possibleDuplicate = isPossibleDuplicate(
     {
       transactionDate,
       amountMinor,
+      typeGuess: typeResult.kind,
       accountMatch,
       inboxAccountId: input.inboxAccountId,
     },
     input.ledgerDuplicates ?? [],
     input.openCandidates ?? [],
diff --git a/domain/sms/supportedDateFormats.ts b/domain/sms/supportedDateFormats.ts
index 8fb87d9..1709436 100644
--- a/domain/sms/supportedDateFormats.ts
+++ b/domain/sms/supportedDateFormats.ts
@@ -32,10 +32,12 @@ export const SMS_DATE_FORMAT_GROUPS: readonly SmsDateFormatGroup[] = [
   },
   {
     title: 'With time ΓåÆ stored as HH:mm',
     examples: [
       '01-01-2026 14:30',
+      '01-01-26, 14:30:45',
+      '01-01-26; 2:30 PM',
       '01 Jan 2026 2:30 PM',
       '2026-01-01T14:30:45+05:30',
     ],
   },
 ] as const;
@@ -80,10 +82,25 @@ export const SMS_DATE_FORMAT_CATALOG: readonly {
   { format: 'ddMMMyyyy', example: '01Jan2026' },
   { format: 'dMMMyy', example: '1Jan26' },
   { format: 'dMMMyyyy', example: '1Jan2026' },
   { format: 'dd-MM-yyyy HH:mm', example: '01-01-2026 14:30', expectTime: '14:30' },
   { format: 'dd-MM-yy HH:mm', example: '01-01-26 14:30', expectTime: '14:30' },
+  {
+    format: 'dd-MM-yy, HH:mm:ss',
+    example: '01-01-26, 14:30:45',
+    expectTime: '14:30',
+  },
+  {
+    format: 'dd-MM-yy; HH:mm:ss',
+    example: '01-01-26; 14:30:45',
+    expectTime: '14:30',
+  },
+  {
+    format: 'dd-MM-yy, h:mm a',
+    example: '01-01-26, 2:30 PM',
+    expectTime: '14:30',
+  },
   { format: 'dd/MM/yyyy HH:mm', example: '01/01/2026 14:30', expectTime: '14:30' },
   { format: 'dd.MM.yyyy HH:mm', example: '01.01.2026 14:30', expectTime: '14:30' },
   { format: 'dd-MMM-yyyy HH:mm', example: '01-Jan-2026 14:30', expectTime: '14:30' },
   { format: 'dd MMM yyyy HH:mm', example: '01 Jan 2026 14:30', expectTime: '14:30' },
   { format: 'ddMMMyyyy HH:mm', example: '01Jan2026 14:30', expectTime: '14:30' },
diff --git a/domain/sms/types.ts b/domain/sms/types.ts
index 18e273f..d29f9a9 100644
--- a/domain/sms/types.ts
+++ b/domain/sms/types.ts
@@ -66,11 +66,13 @@ export type ParseSmsInput = {
   inboxAccountId?: string;
 };
 
 export type DuplicateLedgerRow = {
   transactionDate: string;
+  /** Primary amount; signed for expense/income refunds, positive for transfer. */
   amountMinor: number;
+  type: 'expense' | 'income' | 'transfer';
   /**
    * Primary account used for compare (outflow for expense/transfer-out,
    * inflow for income/transfer-in). Prefer `accountIds` when both legs exist.
    */
   accountId: string | null;
@@ -82,8 +84,9 @@ export type DuplicateLedgerRow = {
 };
 
 export type DuplicateCandidateRow = {
   transactionDate: string;
   amountMinor: number | null;
+  typeGuess: SmsTypeGuess;
   accountMatch: AccountMatchResult;
   inboxAccountId?: string;
 };
diff --git a/storage/local/__tests__/smsHelper.test.ts b/storage/local/__tests__/smsHelper.test.ts
index 714bcfa..774d26a 100644
--- a/storage/local/__tests__/smsHelper.test.ts
+++ b/storage/local/__tests__/smsHelper.test.ts
@@ -12,10 +12,11 @@ import {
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
 
@@ -46,10 +47,12 @@ describe('smsHelper store (S01)', () => {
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
@@ -188,10 +191,30 @@ describe('smsHelper store (S01)', () => {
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
diff --git a/storage/local/__tests__/smsTestDb.ts b/storage/local/__tests__/smsTestDb.ts
index 272fc3c..2dcc887 100644
--- a/storage/local/__tests__/smsTestDb.ts
+++ b/storage/local/__tests__/smsTestDb.ts
@@ -94,26 +94,41 @@ export function createSmsTestDb() {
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
diff --git a/storage/local/db.ts b/storage/local/db.ts
index 5ac6a48..5063f88 100644
--- a/storage/local/db.ts
+++ b/storage/local/db.ts
@@ -203,19 +203,51 @@ async function runMigrations(db: AppDatabase): Promise<void> {
       );
     }
     version = 20;
   }
 
+  if (version < 21) {
+    await migrateSmsHelperFeatureToggleColumns(db);
+    version = 21;
+  }
+
+  if (version < 22) {
+    // Repair DBs that recorded schema v21 before the ALTER existed
+    // (CREATE IF NOT EXISTS does not add columns to existing tables).
+    await migrateSmsHelperFeatureToggleColumns(db);
+    version = 22;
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
 
+/**
+ * v21/v22: SMS Helper parsing + live notification toggles (default Off).
+ * Idempotent ΓÇö safe when CREATE TABLE already included the columns.
+ */
+async function migrateSmsHelperFeatureToggleColumns(
+  db: AppDatabase,
+): Promise<void> {
+  const cols = await tableColumnsLocal(db, 'sms_helper_settings');
+  if (!cols.includes('parsing_enabled')) {
+    await db.execAsync(
+      `ALTER TABLE sms_helper_settings ADD COLUMN parsing_enabled INTEGER NOT NULL DEFAULT 0`,
+    );
+  }
+  if (!cols.includes('live_notifications_enabled')) {
+    await db.execAsync(
+      `ALTER TABLE sms_helper_settings ADD COLUMN live_notifications_enabled INTEGER NOT NULL DEFAULT 0`,
+    );
+  }
+}
+
 /**
  * v17: speed master delete impact counts + category reassignment UPDATEs.
  * Without these, COUNT/UPDATE by category_id scans the whole ledger.
  */
 async function migrateToV17TransactionMasterIndexes(
diff --git a/storage/local/index.ts b/storage/local/index.ts
index 8be144a..636a5d5 100644
--- a/storage/local/index.ts
+++ b/storage/local/index.ts
@@ -207,17 +207,19 @@ export {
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
diff --git a/storage/local/schema.ts b/storage/local/schema.ts
index f7109cd..8bb4519 100644
--- a/storage/local/schema.ts
+++ b/storage/local/schema.ts
@@ -31,12 +31,14 @@ export const DATABASE_NAME = 'expense_manager.db';
  * v19: credit-card opening_balance_minor flipped to cash-flow polarity
  *     (debt negative; same signed-delta path as bank accounts)
  * v20: recurring_templates.transaction_time (optional HH:mm stamp for
  *     Accept / catch-up posts; schedule stay date-only)
  * v21: sms_helper_settings parsing_enabled + live_notifications_enabled (default Off)
+ * v22: repair ΓÇö add parsing/live columns when v21 was stamped without ALTER
+ *     (notes commit bumped SCHEMA_VERSION + CREATE only; existing DBs skipped v21)
  */
-export const SCHEMA_VERSION = 21;
+export const SCHEMA_VERSION = 22;
 
 export const PHASE_A_TABLES = [
   'user_profile',
   'device_session',
   'account_types',
diff --git a/storage/local/smsHelper.ts b/storage/local/smsHelper.ts
index 105d9a3..083c0b8 100644
--- a/storage/local/smsHelper.ts
+++ b/storage/local/smsHelper.ts
@@ -27,15 +27,21 @@ export type SmsSyncState = {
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
@@ -58,13 +64,21 @@ type SettingsDbRow = {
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
@@ -106,10 +120,12 @@ function mapSettingsRow(row: SettingsDbRow): SmsHelperSettings {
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
@@ -189,20 +205,24 @@ export async function ensureSmsHelperStore(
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
 
@@ -258,10 +278,12 @@ export async function getSmsHelperSettings(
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
@@ -305,10 +327,48 @@ export async function updateSmsHelperSettings(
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
diff --git a/ui/sms/SmsAccountKeywordEditor.tsx b/ui/sms/SmsAccountKeywordEditor.tsx
index 3dfda29..8bd6e0a 100644
--- a/ui/sms/SmsAccountKeywordEditor.tsx
+++ b/ui/sms/SmsAccountKeywordEditor.tsx
@@ -26,19 +26,22 @@ type SmsAccountKeywordEditorProps = {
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
@@ -58,25 +61,28 @@ export function SmsAccountKeywordEditor({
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
index 77765a9..45c680b 100644
--- a/ui/sms/SmsProvider.tsx
+++ b/ui/sms/SmsProvider.tsx
@@ -42,11 +42,11 @@ import {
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
@@ -68,10 +68,12 @@ type SmsContextValue = {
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
@@ -80,10 +82,11 @@ type SmsContextValue = {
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
@@ -123,10 +126,12 @@ export function SmsProvider({ children }: { children: ReactNode }) {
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
@@ -140,10 +145,12 @@ export function SmsProvider({ children }: { children: ReactNode }) {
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
@@ -207,14 +214,36 @@ export function SmsProvider({ children }: { children: ReactNode }) {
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
-    if (syncInFlight.current) return;
+    const db = await openAppDatabase();
+    const settings = await getSmsHelperSettings(db, userId);
+    if (!settings?.parsingEnabled) {
+      setCandidates([]);
+      return;
+    }
+    if (syncInFlight.current) {
+      pendingCatchUp.current = true;
+      return;
+    }
     syncInFlight.current = true;
     setSyncing(true);
     try {
       const db = await openAppDatabase();
       const [nextCandidates, ctx] = await Promise.all([
@@ -229,15 +258,25 @@ export function SmsProvider({ children }: { children: ReactNode }) {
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
@@ -253,12 +292,16 @@ export function SmsProvider({ children }: { children: ReactNode }) {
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
@@ -398,14 +441,14 @@ export function SmsProvider({ children }: { children: ReactNode }) {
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
@@ -415,11 +458,11 @@ export function SmsProvider({ children }: { children: ReactNode }) {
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
 
@@ -430,17 +473,19 @@ export function SmsProvider({ children }: { children: ReactNode }) {
 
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
@@ -469,16 +514,17 @@ export function SmsProvider({ children }: { children: ReactNode }) {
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
@@ -491,12 +537,14 @@ export function SmsProvider({ children }: { children: ReactNode }) {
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
@@ -511,10 +559,12 @@ export function SmsProvider({ children }: { children: ReactNode }) {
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
@@ -523,10 +573,11 @@ export function SmsProvider({ children }: { children: ReactNode }) {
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
@@ -543,10 +594,12 @@ export function SmsProvider({ children }: { children: ReactNode }) {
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
@@ -555,10 +608,11 @@ export function SmsProvider({ children }: { children: ReactNode }) {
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
