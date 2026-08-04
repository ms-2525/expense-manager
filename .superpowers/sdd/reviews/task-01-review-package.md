# Review package Task 01
BASE: 50e063a40e96f6697db8649b73caa806731756af
HEAD: 6d617d697d0614eaf95ed23a2fa17e3b8511918c

## Commits
6d617d6 Parse SMS time after comma or semicolon separator


## Stat
 domain/sms/__tests__/extractDate.test.ts | 30 ++++++++++++++++++++++++++++++
 domain/sms/extractDate.ts                |  4 ++--
 domain/sms/supportedDateFormats.ts       | 17 +++++++++++++++++
 3 files changed, 49 insertions(+), 2 deletions(-)


## Diff
```diff
diff --git a/domain/sms/__tests__/extractDate.test.ts b/domain/sms/__tests__/extractDate.test.ts
index 8bf168e..e44b10d 100644
--- a/domain/sms/__tests__/extractDate.test.ts
+++ b/domain/sms/__tests__/extractDate.test.ts
@@ -102,20 +102,50 @@ describe('extractTransactionDate', () => {
 
     it('parses 12h HH:mmpm without space', () => {
       fromMessage('txn 31-Jul-26 02:30pm', '2026-07-31', '14:30');
     });
 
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
         receivedAt,
       );
       expect(result).toEqual({
         transactionDate: '2026-08-01',
         transactionTime: '14:30',
diff --git a/domain/sms/extractDate.ts b/domain/sms/extractDate.ts
index 7da6bf3..ea0af3f 100644
--- a/domain/sms/extractDate.ts
+++ b/domain/sms/extractDate.ts
@@ -19,23 +19,23 @@ import { format, isValid, parse, parseISO } from 'date-fns';
 import {
   assertIsoDate,
   pad2,
   partsToIso,
   type CalendarParts,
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
   transactionDate: string;
   transactionTime: string | null;
 };
 
 type DateStrategy = {
diff --git a/domain/sms/supportedDateFormats.ts b/domain/sms/supportedDateFormats.ts
index 8fb87d9..1709436 100644
--- a/domain/sms/supportedDateFormats.ts
+++ b/domain/sms/supportedDateFormats.ts
@@ -27,20 +27,22 @@ export const SMS_DATE_FORMAT_GROUPS: readonly SmsDateFormatGroup[] = [
     ],
   },
   {
     title: 'Year first (4-digit year only)',
     examples: ['2026-01-01', '2026/01/01', '2026.01.01'],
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
 
 /**
  * Full format catalog (1 Jan 2026) ΓÇö used by tests to ensure YYYY-MM-DD output.
  * Only list patterns the parser accepts.
  */
@@ -75,20 +77,35 @@ export const SMS_DATE_FORMAT_CATALOG: readonly {
   { format: 'dd.MMM.yy', example: '01.Jan.26' },
   { format: 'dd.MMM.yyyy', example: '01.Jan.2026' },
   { format: 'dd/MMM/yy', example: '01/Jan/26' },
   { format: 'dd/MMM/yyyy', example: '01/Jan/2026' },
   { format: 'ddMMMyy', example: '01Jan26' },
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
   { format: 'yyyy-MM-dd HH:mm', example: '2026-01-01 14:30', expectTime: '14:30' },
   { format: "yyyy-MM-dd'T'HH:mm", example: '2026-01-01T14:30', expectTime: '14:30' },
   {
     format: "yyyy-MM-dd'T'HH:mm:ss",
     example: '2026-01-01T14:30:45',

```
