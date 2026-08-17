import type { SmsAccountChip, SmsKeywordGroups } from './types';

export const FIXTURE_KEYWORDS: SmsKeywordGroups = {
  expense: ['debited', 'Dr', 'spent', 'paid'],
  income: ['credited', 'Cr', 'received', 'salary'],
  skip: ['otp', 'minimum due', 'statement'],
  currency: ['INR', '₹', 'Rs', 'Rs.'],
  excludeAccountNumbers: ['XX0000'],
};

export const FIXTURE_ACCOUNTS: SmsAccountChip[] = [
  {
    accountId: 'acct-hdfc',
    accountName: 'HDFC Savings',
    keywords: ['HDFC', '4821', '**4821'],
  },
  {
    accountId: 'acct-sbi',
    accountName: 'SBI Credit Card',
    keywords: ['SBI', 'SBICARD', '9012'],
  },
  {
    accountId: 'acct-cash',
    accountName: 'Cash',
    keywords: [],
  },
];

export const FIXTURE_SMS = {
  hdfcDebit:
    'INR 1,299.00 debited from A/c **4821 on 31-Jul-26. Info: UPI/AMAZON PAY INDIA.',
  hdfcDebitNoAmount: 'HDFC Bank: Debited from A/c **4821. UPI txn successful.',
  sbiCredit:
    'INR 5,000.00 credited to A/c XX9012 on 01-Aug-26. NEFT Cr from ACME CORP.',
  dualKeyword:
    'INR 200.00 debited and salary credited to A/c **4821 on 31-Jul-26.',
  otpSkip: 'Your OTP for HDFC Bank transaction is 839201. Do not share.',
  excludeNumber: 'Alert: txn on account XX0000 declined.',
  unmappedExpense:
    'INR 450.00 debited on 30-Jul-26. UPI/DR to MERCHANT.',
  /** Account number sits inside the INR lookback window — must not beat 42,000. */
  saraswatCredit:
    'Your A/c no. 0111074 is credited with INR 42,000.00 on 14-08-2026 towards TRF FROM KABRA POOJA PRAKASH. Current Bal is INR 67,272.16 CR. - Saraswat Co-op Bank Ltd.',
} as const;
