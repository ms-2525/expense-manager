# Review package Task 02
BASE: 6d617d697d0614eaf95ed23a2fa17e3b8511918c
HEAD: 06f33f614b45e7670f8d4dca71ae0774f34c1826

## Commits
06f33f6 Rewrite SMS possible-duplicate rules for date window, direction, and account match


## Stat
 application/sms/__tests__/parseContext.test.ts |   3 +
 application/sms/candidatePipeline.ts           |   1 +
 application/sms/parseContext.ts                |   5 +-
 domain/sms/__tests__/duplicate.test.ts         | 364 +++++++++++++++++++++++++
 domain/sms/__tests__/parseSms.test.ts          |  14 +-
 domain/sms/duplicate.ts                        | 174 ++++++++----
 domain/sms/parseSms.ts                         |   1 +
 domain/sms/types.ts                            |   3 +
 8 files changed, 502 insertions(+), 63 deletions(-)


## Diff
```diff
diff --git a/application/sms/__tests__/parseContext.test.ts b/application/sms/__tests__/parseContext.test.ts
index 029f027..eddba44 100644
--- a/application/sms/__tests__/parseContext.test.ts
+++ b/application/sms/__tests__/parseContext.test.ts
@@ -35,58 +35,61 @@ function baseTxn(overrides: Partial<Transaction> = {}): Transaction {
     tagIds: [],
     ...overrides,
   };
 }
 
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
 
   it('uses income primary amount and inflow account (not outflow-first only)', () => {
     expect(
       toLedgerDuplicateRow(
         baseTxn({
           type: 'income',
           incomeAmountMinor: 500000,
           expenseAmountMinor: 0,
           outflowAccountId: null,
           inflowAccountId: 'acct-hdfc',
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
 
   it('keeps both transfer legs so either side can match SMS', () => {
     expect(
       toLedgerDuplicateRow(
         baseTxn({
           type: 'transfer',
           expenseAmountMinor: 0,
           transferAmountMinor: 10000,
           outflowAccountId: 'acct-hdfc',
           inflowAccountId: 'acct-cash',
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
 
   it('uses type primary amount even if another amount column is non-zero', () => {
     // Guards against the old `income || expense || transfer` short-circuit.
     expect(
       toLedgerDuplicateRow(
         baseTxn({
diff --git a/application/sms/candidatePipeline.ts b/application/sms/candidatePipeline.ts
index d1f568f..dfe1b28 100644
--- a/application/sms/candidatePipeline.ts
+++ b/application/sms/candidatePipeline.ts
@@ -56,20 +56,21 @@ export function parseCapturedMessages(
     });
 
     if (outcome.kind !== 'candidate') continue;
     const candidate = outcome.candidate;
     if (!scopeFilter(candidate, inboxAccountId, ctx)) continue;
 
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
       !existing ||
       new Date(candidate.receivedAt) > new Date(existing.receivedAt)
     ) {
       byFingerprint.set(candidate.fingerprint, candidate);
     }
diff --git a/application/sms/parseContext.ts b/application/sms/parseContext.ts
index 5a4d9b2..aa3f85d 100644
--- a/application/sms/parseContext.ts
+++ b/application/sms/parseContext.ts
@@ -32,30 +32,29 @@ type DuplicateTxnSlice = Pick<
   | 'type'
   | 'incomeAmountMinor'
   | 'expenseAmountMinor'
   | 'transferAmountMinor'
   | 'outflowAccountId'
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
 
 /** Inclusive calendar start for SMS full-rescan / dupe window (90 days). */
 export function smsDuplicateLookbackStartIso(now: Date = new Date()): string {
   return format(subDays(now, FULL_RESCAN_DAYS), 'yyyy-MM-dd');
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
diff --git a/domain/sms/__tests__/parseSms.test.ts b/domain/sms/__tests__/parseSms.test.ts
index 41cbc3a..58fca28 100644
--- a/domain/sms/__tests__/parseSms.test.ts
+++ b/domain/sms/__tests__/parseSms.test.ts
@@ -251,49 +251,51 @@ describe('parseSmsMessage pipeline', () => {
     const outcome = parseSmsMessage({
       ...baseInput,
       message: {
         body: FIXTURE_SMS.hdfcDebit,
         receivedAt: '2026-08-01T10:00:00.000Z',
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
     const match = { kind: 'unique' as const, matchedAccountIds: ['acct-hdfc'] };
     expect(matchesAccountInboxScope(match, 'acct-hdfc', 3)).toBe(true);
     expect(matchesAccountInboxScope(match, 'acct-sbi', 2)).toBe(false);
   });
 
@@ -348,99 +350,107 @@ describe('sync window helpers', () => {
   });
 });
 
 describe('duplicate helper', () => {
   it('uses inbox account when opened from account doorway', () => {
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
       ),
     ).toBe(true);
   });
 
   it('matches income on inflow account when unique chip is that account', () => {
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
         [],
       ),
     ).toBe(true);
   });
 
   it('matches transfer when candidate account is the inflow leg', () => {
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
       ),
     ).toBe(true);
   });
 
   it('does not flag when unique account differs from ledger accounts', () => {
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
       ),
     ).toBe(false);
   });
 });
diff --git a/domain/sms/duplicate.ts b/domain/sms/duplicate.ts
index 381553f..42d823a 100644
--- a/domain/sms/duplicate.ts
+++ b/domain/sms/duplicate.ts
@@ -1,135 +1,193 @@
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
 
 /**
  * Recompute `possibleDuplicate` for an open inbox list (e.g. after ledger
  * changes, or when the account doorway supplies `inboxAccountId`).
  */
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
 }
diff --git a/domain/sms/parseSms.ts b/domain/sms/parseSms.ts
index 6fac967..a422e94 100644
--- a/domain/sms/parseSms.ts
+++ b/domain/sms/parseSms.ts
@@ -63,20 +63,21 @@ export function parseSmsMessage(input: ParseSmsInput): SmsParseOutcome {
     dateSource,
     accountMatch,
     body: message.body,
     receivedAt: message.receivedAt,
   };
 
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
   );
 
   return {
     kind: 'candidate',
     candidate: { ...candidateBase, possibleDuplicate },
diff --git a/domain/sms/types.ts b/domain/sms/types.ts
index 18e273f..d29f9a9 100644
--- a/domain/sms/types.ts
+++ b/domain/sms/types.ts
@@ -61,29 +61,32 @@ export type ParseSmsInput = {
   keywords: SmsKeywordGroups;
   accounts: SmsAccountChip[];
   fingerprintStates?: Record<string, SmsFingerprintState>;
   ledgerDuplicates?: DuplicateLedgerRow[];
   openCandidates?: DuplicateCandidateRow[];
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
   /**
    * Every account that touches the ledger row (outflow + inflow when set).
    * Duplicate match succeeds if the candidateΓÇÖs compare account is any of these.
    */
   accountIds?: readonly string[];
 };
 
 export type DuplicateCandidateRow = {
   transactionDate: string;
   amountMinor: number | null;
+  typeGuess: SmsTypeGuess;
   accountMatch: AccountMatchResult;
   inboxAccountId?: string;
 };

```
